import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Cpu, Layers, Maximize2, Pause, Play, RotateCcw } from 'lucide-react';
import {
  PERFORMANCE_MODE_EVENT,
  applyPerformanceMode,
  getStoredPerformanceMode,
  type SystemPerformanceMode,
} from '../../utils/performanceMode';
import {
  SYSTEM_TINT_EVENT,
  SYSTEM_TINT_PRESETS,
  applySystemTint,
  getStoredSystemTintId,
  getSystemTintPreset,
  type SystemTintId,
  type SystemTintPreset,
} from '../../utils/systemThemeTint';

type CameraPresetId = 'orbital' | 'core' | 'top';

interface SovereignOrbitalEngine3DProps {
  heightClass?: string;
}

const CAMERA_PRESETS: Record<CameraPresetId, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  orbital: { pos: [4.2, 2.5, 4.9], target: [0, 0.35, 0], label: 'Orbital' },
  core: { pos: [2.2, 1.15, 2.6], target: [0, 0.55, 0], label: 'Close Core' },
  top: { pos: [0.2, 6.2, 1.8], target: [0, 0.35, 0], label: 'Zenith' },
};

// Reusable math helpers outside animation loop (Zero GC)
const _targetCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _curveVec = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function createProceduralGridTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#090B12';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    [96, 176, 232].forEach((r) => {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function SovereignOrbitalEngine3D({
  heightClass = 'h-[360px] sm:h-[400px]',
}: SovereignOrbitalEngine3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeCamera, setActiveCamera] = useState<CameraPresetId>('orbital');
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [perfMode, setPerfMode] = useState<SystemPerformanceMode>(() => getStoredPerformanceMode());
  const [tintId, setTintId] = useState<SystemTintId>(() => getStoredSystemTintId());
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  const cameraPresetRef = useRef<CameraPresetId>('orbital');
  const cameraTransitionActiveRef = useRef<boolean>(false);
  const explodeTargetRef = useRef<number>(0);
  const autoSpinRef = useRef<boolean>(true);
  const perfModeRef = useRef<SystemPerformanceMode>(perfMode);
  const isInViewportRef = useRef<boolean>(true);
  const tintPresetRef = useRef<SystemTintPreset>(getSystemTintPreset(tintId));
  const sceneSyncRef = useRef<((preset: SystemTintPreset) => void) | null>(null);
  const perfSyncRef = useRef<((mode: SystemPerformanceMode) => void) | null>(null);
  const scheduleResumeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    cameraPresetRef.current = activeCamera;
    cameraTransitionActiveRef.current = true;
  }, [activeCamera]);

  useEffect(() => {
    explodeTargetRef.current = explodeFactor;
  }, [explodeFactor]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    const onTint = (ev: Event) => {
      const detail = (ev as CustomEvent<SystemTintPreset>).detail;
      if (detail) {
        setTintId(detail.id);
        tintPresetRef.current = detail;
        sceneSyncRef.current?.(detail);
      }
    };
    const onPerf = (ev: Event) => {
      const detail = (ev as CustomEvent<{ mode: SystemPerformanceMode }>).detail;
      if (detail?.mode) {
        setPerfMode(detail.mode);
        perfModeRef.current = detail.mode;
        perfSyncRef.current?.(detail.mode);
      }
    };
    window.addEventListener(SYSTEM_TINT_EVENT, onTint);
    window.addEventListener(PERFORMANCE_MODE_EVENT, onPerf);
    return () => {
      window.removeEventListener(SYSTEM_TINT_EVENT, onTint);
      window.removeEventListener(PERFORMANCE_MODE_EVENT, onPerf);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return undefined;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);
    const applyRendererPixelRatio = (mode: SystemPerformanceMode) => {
      if (isSoftwareGl) {
        renderer.setPixelRatio(1);
      } else {
        const cap = mode === 'eco' ? 1.25 : 2;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
      }
    };

    renderer.setSize(width, height, false);
    applyRendererPixelRatio(perfModeRef.current);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isSoftwareGl && perfModeRef.current === 'hyper';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const initialTint = tintPresetRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialTint.threeFogHex);
    scene.fog = new THREE.FogExp2(initialTint.threeFogHex, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.orbital.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.orbital.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.1;
    controls.maxDistance = 9.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.addEventListener('start', () => {
      cameraTransitionActiveRef.current = false;
    });

    // Studio 3-point warm/cool lighting rig (<= 1 shadow caster)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x09090b, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7b3, 2.3);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 4.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(initialTint.threeRimHex, 8, 16, 1.6);
    rimLight.position.set(-3.5, 3.2, -3.5);
    scene.add(rimLight);

    const coreGlowLight = new THREE.PointLight(initialTint.threeCrystalHex, 6, 10, 1.8);
    coreGlowLight.position.set(0, 0.75, 0);
    scene.add(coreGlowLight);

    // Materials library (distinct metalness & roughness across parts)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const gridTex = createProceduralGridTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();

    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4af37,
      metalness: 0.96,
      roughness: 0.16,
      anisotropy: 0.85,
      clearcoat: 0.65,
      clearcoatRoughness: 0.12,
    });
    const pearlPlatinumMat = new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.6,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
    });
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x11131a,
      metalness: 0.45,
      roughness: 0.55,
    });
    const plinthTopMat = new THREE.MeshStandardMaterial({
      map: gridTex,
      metalness: 0.35,
      roughness: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: initialTint.threeCrystalHex,
      emissive: initialTint.threeCrystalHex,
      emissiveIntensity: 0.55,
      metalness: 0.1,
      roughness: 0.12,
      clearcoat: 1.0,
      ior: 1.65,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: isSoftwareGl,
      opacity: isSoftwareGl ? 0.68 : 1.0,
      thickness: 1.1,
    });

    // Contact shadow plane at y = 0.002
    const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.002;
    scene.add(shadowPlane);

    // 1. Grounded Octagonal Plinth Base Group
    const baseGroup = new THREE.Group();
    const plinthLower = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.22, 8), obsidianMat);
    plinthLower.position.y = 0.11;
    plinthLower.receiveShadow = true;
    plinthLower.castShadow = true;
    baseGroup.add(plinthLower);

    const plinthPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.9, 0.04, 32), plinthTopMat);
    plinthPlate.position.y = 0.24;
    plinthPlate.receiveShadow = true;
    baseGroup.add(plinthPlate);

    const plinthBezel = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.038, 16, 48), goldMat);
    plinthBezel.rotation.x = Math.PI / 2;
    plinthBezel.position.y = 0.24;
    baseGroup.add(plinthBezel);

    // Sculpted Spire Pedestal Neck (LatheGeometry)
    const lathePts = [
      new THREE.Vector2(0.55, 0),
      new THREE.Vector2(0.45, 0.12),
      new THREE.Vector2(0.24, 0.28),
      new THREE.Vector2(0.32, 0.42),
      new THREE.Vector2(0.16, 0.48),
    ];
    const pedestalNeck = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 24), obsidianMat);
    pedestalNeck.position.y = 0.26;
    pedestalNeck.castShadow = true;
    baseGroup.add(pedestalNeck);

    scene.add(baseGroup);

    // 2. Central Sovereign Quantum Core Group
    const coreGroup = new THREE.Group();
    const coreBaseY = 1.05;
    coreGroup.position.y = coreBaseY;

    const crystalMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), crystalMat);
    crystalMesh.castShadow = !isSoftwareGl;
    coreGroup.add(crystalMesh);

    const innerSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), pearlPlatinumMat);
    coreGroup.add(innerSphere);

    // Beveled crown fin collar (ExtrudeGeometry)
    const finShape = new THREE.Shape();
    finShape.moveTo(0, -0.14);
    finShape.lineTo(0.22, -0.08);
    finShape.lineTo(0.26, 0.08);
    finShape.lineTo(0, 0.14);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    for (let i = 0; i < 6; i++) {
      const fin = new THREE.Mesh(finGeo, goldMat);
      const angle = (i / 6) * Math.PI * 2;
      fin.position.set(Math.cos(angle) * 0.44, 0, Math.sin(angle) * 0.44);
      fin.rotation.y = -angle;
      coreGroup.add(fin);
    }
    scene.add(coreGroup);

    // 3. Articulated Counter-Rotating Telemetry Gimbal Rings
    const ringOuterGroup = new THREE.Group();
    ringOuterGroup.position.y = coreBaseY;
    const outerTorus = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.048, 18, 64), goldMat);
    outerTorus.castShadow = !isSoftwareGl;
    ringOuterGroup.add(outerTorus);

    // 24 Instanced Pin Nodes along outer ring
    const pinGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8);
    const pinInstances = new THREE.InstancedMesh(pinGeo, pearlPlatinumMat, 24);
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      _dummy.position.set(Math.cos(ang) * 1.42, Math.sin(ang) * 1.42, 0);
      _dummy.rotation.set(0, 0, ang + Math.PI / 2);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      pinInstances.setMatrixAt(i, _dummy.matrix);
    }
    pinInstances.instanceMatrix.needsUpdate = true;
    pinInstances.computeBoundingSphere();
    ringOuterGroup.add(pinInstances);
    scene.add(ringOuterGroup);

    const ringMidGroup = new THREE.Group();
    ringMidGroup.position.y = coreBaseY;
    const midTorus = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.036, 16, 56), pearlPlatinumMat);
    ringMidGroup.add(midTorus);
    scene.add(ringMidGroup);

    const ringInnerGroup = new THREE.Group();
    ringInnerGroup.position.y = coreBaseY;
    const innerTorus = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.028, 14, 48), goldMat);
    ringInnerGroup.add(innerTorus);
    scene.add(ringInnerGroup);

    // 4. Orbiting Division Relay Satellites (4 multi-part 3D satellites)
    const satellitesGroup = new THREE.Group();
    satellitesGroup.position.y = coreBaseY;
    const satNodes: THREE.Group[] = [];
    const satBodyGeo = new THREE.OctahedronGeometry(0.09, 0);
    const satWingGeo = new THREE.BoxGeometry(0.32, 0.015, 0.08);
    const satCollarGeo = new THREE.TorusGeometry(0.11, 0.014, 8, 24);

    for (let i = 0; i < 4; i++) {
      const sat = new THREE.Group();
      const body = new THREE.Mesh(satBodyGeo, crystalMat);
      const wing = new THREE.Mesh(satWingGeo, obsidianMat);
      const collar = new THREE.Mesh(satCollarGeo, goldMat);
      collar.rotation.x = Math.PI / 2;
      sat.add(body, wing, collar);
      satellitesGroup.add(sat);
      satNodes.push(sat);
    }
    scene.add(satellitesGroup);

    // 5. Instanced Atmospheric Gold-White Dust Motes
    const moteCount = 120;
    const moteGeo = new THREE.OctahedronGeometry(0.022, 0);
    const moteMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.72 });
    const motesMesh = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const moteSeeds: { radius: number; height: number; speed: number; phase: number }[] = [];
    for (let i = 0; i < moteCount; i++) {
      moteSeeds.push({
        radius: 1.5 + (i % 15) * 0.22,
        height: 0.25 + ((i * 7) % 24) * 0.11,
        speed: 0.18 + (i % 5) * 0.05,
        phase: (i / moteCount) * Math.PI * 2,
      });
    }
    motesMesh.frustumCulled = false;
    scene.add(motesMesh);

    // 6. Volumetric GLSL Fresnel Quantum Shield around core (hardware GPU enhancement)
    const fresnelMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(initialTint.threeCrystalHex) },
      },
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          float fresnel = pow(1.0 - max(dot(vNormalW, vViewDir), 0.0), 2.6);
          float pulse = 0.72 + 0.28 * sin(uTime * 2.2);
          gl_FragColor = vec4(uColor * (1.25 * pulse), fresnel * 0.42);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const fresnelDome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.76, 2), fresnelMat);
    fresnelDome.visible = !isSoftwareGl && perfModeRef.current === 'hyper';
    coreGroup.add(fresnelDome);

    // 7. Orthogonal Data Conduit Arcs + High-Speed Pulse Packets
    const conduitGroup = new THREE.Group();
    const conduitCurves: THREE.CatmullRomCurve3[] = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.82, 0.26, 0),
        new THREE.Vector3(-1.25, 1.75, 0.55),
        new THREE.Vector3(0, 2.28, 0),
        new THREE.Vector3(1.25, 1.75, -0.55),
        new THREE.Vector3(1.82, 0.26, 0),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.26, -1.82),
        new THREE.Vector3(-0.55, 1.75, -1.25),
        new THREE.Vector3(0, 2.28, 0),
        new THREE.Vector3(0.55, 1.75, 1.25),
        new THREE.Vector3(0, 0.26, 1.82),
      ]),
    ];
    const conduitMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.28,
      transparent: true,
      opacity: 0.65,
    });
    const pulsePackets: { mesh: THREE.Mesh; curveIndex: number; offset: number; speed: number }[] = [];
    const packetGeo = new THREE.SphereGeometry(0.042, 10, 10);
    const packetMat = new THREE.MeshBasicMaterial({ color: initialTint.threeRimHex });

    conduitCurves.forEach((curve, curveIndex) => {
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.011, 8, false), conduitMat);
      conduitGroup.add(tube);
      for (let p = 0; p < 2; p++) {
        const packet = new THREE.Mesh(packetGeo, packetMat);
        conduitGroup.add(packet);
        pulsePackets.push({
          mesh: packet,
          curveIndex,
          offset: p * 0.5 + curveIndex * 0.25,
          speed: 0.34,
        });
      }
    });
    scene.add(conduitGroup);

    sceneSyncRef.current = (preset: SystemTintPreset) => {
      scene.background = new THREE.Color(preset.threeFogHex);
      scene.fog = new THREE.FogExp2(preset.threeFogHex, 0.045);
      crystalMat.color.setHex(preset.threeCrystalHex);
      crystalMat.emissive.setHex(preset.threeCrystalHex);
      rimLight.color.setHex(preset.threeRimHex);
      coreGlowLight.color.setHex(preset.threeCrystalHex);
      fresnelMat.uniforms.uColor.value.setHex(preset.threeCrystalHex);
      packetMat.color.setHex(preset.threeRimHex);
    };

    perfSyncRef.current = (mode: SystemPerformanceMode) => {
      applyRendererPixelRatio(mode);
      const isUltra = !isSoftwareGl && mode === 'hyper';
      renderer.shadowMap.enabled = isUltra;
      fresnelDome.visible = isUltra;
      motesMesh.count = mode === 'eco' ? 40 : moteCount;
    };
    perfSyncRef.current(perfModeRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let currentExplode = 0;
    let simElapsed = 0;
    let frameId = 0;
    let disposed = false;
    let loopRunning = false;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const poll = () => {
          if (disposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed || document.hidden || !isInViewportRef.current) {
        loopRunning = false;
        return;
      }
      loopRunning = true;
      const delta = Math.min(clock.getDelta(), 0.05);
      if (autoSpinRef.current) {
        simElapsed += delta;
      }
      const elapsed = simElapsed;

      // Smooth damped exploded-view state
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 6, delta);
      fresnelMat.uniforms.uTime.value = elapsed;

      // Smoothly transition camera if preset triggered
      if (cameraTransitionActiveRef.current) {
        const preset = CAMERA_PRESETS[cameraPresetRef.current];
        _targetCamPos.set(...preset.pos);
        _targetLook.set(...preset.target);
        const factor = 1 - Math.exp(-5.5 * delta);
        camera.position.lerp(_targetCamPos, factor);
        controls.target.lerp(_targetLook, factor);
        if (camera.position.distanceTo(_targetCamPos) < 0.03) {
          cameraTransitionActiveRef.current = false;
        }
      }

      // Articulated kinematics
      const hover = Math.sin(elapsed * 1.4) * 0.04;
      coreGroup.position.y = coreBaseY + hover + currentExplode * 0.55;
      coreGroup.rotation.y = elapsed * 0.55;
      innerSphere.rotation.y = -elapsed * 1.1;

      ringOuterGroup.position.y = coreBaseY + currentExplode * 0.15;
      ringOuterGroup.rotation.x = Math.PI * 0.25 + Math.sin(elapsed * 0.45) * 0.22;
      ringOuterGroup.rotation.y = elapsed * 0.35;

      ringMidGroup.position.y = coreBaseY + currentExplode * 0.35;
      ringMidGroup.rotation.x = -Math.PI * 0.32 + Math.cos(elapsed * 0.55) * 0.18;
      ringMidGroup.rotation.z = -elapsed * 0.48;

      ringInnerGroup.position.y = coreBaseY + currentExplode * 0.55;
      ringInnerGroup.rotation.y = elapsed * 0.72;
      ringInnerGroup.rotation.z = Math.PI * 0.18;

      satellitesGroup.position.y = coreBaseY + currentExplode * 0.4;
      for (let i = 0; i < satNodes.length; i++) {
        const ang = elapsed * 0.65 + (i / satNodes.length) * Math.PI * 2;
        const r = 1.95 + currentExplode * 0.65;
        satNodes[i].position.set(
          Math.cos(ang) * r,
          Math.sin(elapsed * 1.2 + i) * 0.22,
          Math.sin(ang) * r,
        );
        satNodes[i].rotation.y = -ang;
      }

      // Animate data-pulse packets along CatmullRom conduits
      conduitGroup.scale.setScalar(1 + currentExplode * 0.12);
      for (let i = 0; i < pulsePackets.length; i++) {
        const pkt = pulsePackets[i];
        const t = (elapsed * pkt.speed + pkt.offset) % 1;
        conduitCurves[pkt.curveIndex].getPointAt(t, _curveVec);
        pkt.mesh.position.copy(_curveVec);
      }

      const activeMotes = motesMesh.count;
      for (let i = 0; i < activeMotes; i++) {
        const s = moteSeeds[i];
        const a = s.phase + elapsed * s.speed;
        _dummy.position.set(
          Math.cos(a) * s.radius,
          s.height + Math.sin(elapsed * 0.9 + s.phase) * 0.08,
          Math.sin(a) * s.radius,
        );
        _dummy.rotation.set(elapsed * 0.6, a, 0);
        const sc = 0.7 + 0.5 * Math.sin(elapsed * 2.1 + s.phase);
        _dummy.scale.setScalar(sc);
        _dummy.updateMatrix();
        motesMesh.setMatrixAt(i, _dummy.matrix);
      }
      motesMesh.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const resumeLoop = () => {
      if (disposed || loopRunning || document.hidden || !isInViewportRef.current) return;
      clock.getDelta();
      if (isSoftwareGl) {
        renderer.render(scene, camera);
        afterDraw(tick);
      } else {
        loopRunning = true;
        frameId = window.requestAnimationFrame(tick);
      }
    };
    scheduleResumeRef.current = resumeLoop;

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      loopRunning = true;
      frameId = window.requestAnimationFrame(tick);
    }

    const onVisibility = () => {
      if (!document.hidden) resumeLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const viewObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((e) => e.isIntersecting);
              isInViewportRef.current = visible;
              if (visible) resumeLoop();
            },
            { rootMargin: '120px 0px' },
          )
        : null;
    viewObserver?.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      loopRunning = false;
      window.cancelAnimationFrame(frameId);
    };
    const onContextRestored = () => {
      resumeLoop();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let resizeRafId = 0;
    let lastWidth = width;
    let lastHeight = height;

    const applyResize = () => {
      resizeRafId = 0;
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 260);
      if (w === lastWidth && h === lastHeight) return;
      lastWidth = w;
      lastHeight = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const scheduleResize = () => {
      if (disposed) return;
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      resizeRafId = window.requestAnimationFrame(applyResize);
    };

    const resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleResize) : null;
    resizeObs?.observe(container);
    window.addEventListener('resize', scheduleResize);

    return () => {
      disposed = true;
      loopRunning = false;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      document.removeEventListener('visibilitychange', onVisibility);
      viewObserver?.disconnect();
      resizeObs?.disconnect();
      window.removeEventListener('resize', scheduleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      gridTex.dispose();
      contactShadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      sceneSyncRef.current = null;
      perfSyncRef.current = null;
      scheduleResumeRef.current = null;
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className={`flex flex-col items-center justify-center rounded-xl bg-[#07080D] p-6 text-center ${heightClass}`}>
        <Layers className="h-8 w-8 text-[#FCD34D]" />
        <p className="mt-2 font-display text-sm font-semibold text-white">
          3D Sovereign Quantum Engine Ready
        </p>
        <p className="mt-1 text-xs text-[#A1A1AA]">Interactive WebGL rendering requires browser GPU support.</p>
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden bg-[#07080D] ${heightClass}`}>
      {/* Dedicated WebGL mount container isolated from React HUD */}
      <div
        ref={mountRef}
        aria-label="Interactive Three.js 3D Sovereign Quantum Engine"
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Top minimal spec label (no backdrop-blur over WebGL, no pulsating dots) */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#07080D]/90 px-2.5 py-1 text-[10px]">
        <span className="font-mono font-semibold uppercase tracking-wider text-[#FCD34D]">
          3D Quantum Core
        </span>
        <span className="text-white/30">·</span>
        <span className="text-[#CBD5E1]">Drag to orbit · Scroll to zoom</span>
      </div>

      {/* Collapsible Unified Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => setHudCollapsed((prev) => !prev)}
          className="pointer-events-auto inline-flex items-center gap-1 rounded-md border border-white/20 bg-[#090B12]/95 px-2.5 py-1 font-mono text-[10px] font-medium text-[#E4E4E7] hover:border-[#FCD34D] hover:text-[#FCD34D]"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3" />
              <span>Show 3D Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              <span>Hide 3D Controls</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="pointer-events-auto flex w-full max-w-[540px] flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#090B12]/95 px-3 py-2 text-[11px] shadow-xl">
            <div className="flex items-center gap-1">
              {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetKey) => (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => {
                    setActiveCamera(presetKey);
                    cameraPresetRef.current = presetKey;
                    cameraTransitionActiveRef.current = true;
                  }}
                  className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                    activeCamera === presetKey
                      ? 'bg-[#D4AF37] text-[#09090B]'
                      : 'border border-white/15 bg-[#11131C] text-[#CBD5E1] hover:border-[#D4AF37]/60'
                  }`}
                >
                  {CAMERA_PRESETS[presetKey].label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label={autoSpin ? 'Pause rotation' : 'Resume rotation'}
                title={autoSpin ? 'Pause rotation' : 'Resume rotation'}
                onClick={() => setAutoSpin((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#11131C] px-2 py-1 font-mono text-[10px] font-semibold text-[#CBD5E1] hover:border-[#D4AF37] hover:text-[#FCD34D]"
              >
                {autoSpin ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{autoSpin ? 'Pause' : 'Run'}</span>
              </button>
              <button
                type="button"
                aria-label="Toggle GPU Performance Quality"
                title={perfMode === 'hyper' ? 'Hyper GPU Ultra Active' : 'Eco Saver Active'}
                onClick={() => {
                  const next: SystemPerformanceMode = perfMode === 'hyper' ? 'eco' : 'hyper';
                  applyPerformanceMode(next);
                  setPerfMode(next);
                }}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                  perfMode === 'hyper'
                    ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#FCD34D]'
                    : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
                }`}
              >
                <Cpu className="h-3 w-3" />
                <span>{perfMode === 'hyper' ? 'Ultra' : 'Eco'}</span>
              </button>
              <label htmlFor="three-explode-slider" className="inline-flex items-center gap-1 font-mono text-[10px] text-[#A1A1AA]">
                <Maximize2 className="h-3 w-3 text-[#FCD34D]" />
                <span>Split</span>
              </label>
              <input
                id="three-explode-slider"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={explodeFactor}
                onChange={(e) => setExplodeFactor(Number(e.target.value))}
                className="h-1.5 w-14 accent-[#D4AF37]"
              />
              <button
                type="button"
                aria-label="Reset 3D view"
                title="Reset 3D view"
                onClick={() => {
                  setExplodeFactor(0);
                  setAutoSpin(true);
                  setActiveCamera('orbital');
                  cameraPresetRef.current = 'orbital';
                  cameraTransitionActiveRef.current = true;
                }}
                className="rounded-md border border-white/15 bg-[#11131C] p-1 text-[#CBD5E1] hover:border-[#D4AF37] hover:text-[#FCD34D]"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>

            <div className="flex items-center gap-1 border-l border-white/15 pl-2">
              {SYSTEM_TINT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  title={`Tint system: ${preset.label}`}
                  aria-label={`Apply ${preset.label} system tint`}
                  onClick={() => {
                    applySystemTint(preset.id);
                    setTintId(preset.id);
                  }}
                  className={`inline-flex h-5 items-center gap-1 rounded-md border px-1.5 font-mono text-[9px] font-semibold transition-colors ${
                    tintId === preset.id
                      ? 'border-white bg-white/15 text-white'
                      : 'border-white/15 bg-[#11131C] text-[#A1A1AA] hover:border-white/40'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${preset.swatchClass}`} />
                  <span className="hidden sm:inline">{preset.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
