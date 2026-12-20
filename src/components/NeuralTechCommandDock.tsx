import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Cpu,
  Gauge,
  Globe2,
  Hospital,
  Lock,
  Music2,
  Radio,
  ShieldCheck,
  Sparkles,
  Store,
  Zap,
} from 'lucide-react';
import { ASSETS, GLOBAL_HUBS } from '../data/smartforxData';
import type { AppRoute, SystemTopologyResponse, WorkspaceTab } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { TOTAL_SECTOR_COUNT } from '../utils/sectorCatalog';
import AnimatedImage from './AnimatedImage';

interface NeuralTechCommandDockProps {
  onNavigate: (route: AppRoute, workspaceTab?: WorkspaceTab, industryId?: string) => void;
}

interface MeshNodeSpec {
  id: string;
  label: string;
  shortTag: string;
  route: AppRoute;
  workspaceTab?: WorkspaceTab;
  xPct: number;
  yPct: number;
  color: string;
  baseOpsPerSec: number;
  baseLatencyMs: number;
  summary: string;
  image: string;
  icon: typeof Cpu;
}

const MESH_NODES: MeshNodeSpec[] = [
  {
    id: 'omni',
    label: 'OMNI Quantum Core',
    shortTag: 'AI SOLVER',
    route: 'omni-core',
    workspaceTab: 'command',
    xPct: 0.5,
    yPct: 0.5,
    color: '#D4AF37',
    baseOpsPerSec: 48200,
    baseLatencyMs: 6,
    summary: `Solves complex operations, cashflow shocks, triage logistics & ${TOTAL_SECTOR_COUNT.toLocaleString()} industry playbooks.`,
    image: ASSETS.omniQuantumCore,
    icon: Cpu,
  },
  {
    id: 'mall',
    label: 'Market Hub Mall',
    shortTag: '26 WINGS',
    route: 'market-mall',
    xPct: 0.2,
    yPct: 0.24,
    color: '#34D399',
    baseOpsPerSec: 19400,
    baseLatencyMs: 9,
    summary: 'Omnichannel luxury & daily commerce rails across 161 currencies and corruption-free escrow.',
    image: ASSETS.mallGrandPlazaAtrium,
    icon: Store,
  },
  {
    id: 'hospital',
    label: 'Smart Hospital Ops',
    shortTag: 'TRIAGE',
    route: 'industries',
    xPct: 0.8,
    yPct: 0.24,
    color: '#38BDF8',
    baseOpsPerSec: 15800,
    baseLatencyMs: 7,
    summary: 'Real-time ward capacity telemetry, emergency dispatch routing & cold-chain pharmacy alerts.',
    image: ASSETS.hospitalCenter,
    icon: Hospital,
  },
  {
    id: 'broadcast',
    label: '5K Broadcast Studio',
    shortTag: '14 FEEDS',
    route: 'broadcast',
    xPct: 0.17,
    yPct: 0.74,
    color: '#F59E0B',
    baseOpsPerSec: 26100,
    baseLatencyMs: 11,
    summary: '5K live telemetry stream orchestration, synchronized teleprompter & 14-platform distribution.',
    image: ASSETS.tactileHoloWorkstation,
    icon: Radio,
  },
  {
    id: 'band',
    label: 'Band Soundstage Core',
    shortTag: '24-BIT DSP',
    route: 'band-music',
    xPct: 0.83,
    yPct: 0.74,
    color: '#A78BFA',
    baseOpsPerSec: 14200,
    baseLatencyMs: 8,
    summary: 'Browser-native Web Audio polyphonic synth, 16-step beat engine & 5K live tour mastery.',
    image: ASSETS.techFuturisticGadgetsHub,
    icon: Music2,
  },
  {
    id: 'research',
    label: 'World Pulse Research',
    shortTag: 'LIVE BRIEF',
    route: 'research-hub',
    xPct: 0.5,
    yPct: 0.14,
    color: '#22D3EE',
    baseOpsPerSec: 21500,
    baseLatencyMs: 10,
    summary: 'Verified global market signals, cross-border intelligence dossiers & real-time citations.',
    image: ASSETS.researchHubObservatory,
    icon: Globe2,
  },
  {
    id: 'security',
    label: 'Zero-Trust SHA-256 Bus',
    shortTag: 'IP SHIELD',
    route: 'solutions',
    xPct: 0.5,
    yPct: 0.86,
    color: '#10B981',
    baseOpsPerSec: 62900,
    baseLatencyMs: 4,
    summary: 'Immutable cryptographic seals, anti-copy perimeter enforcement & criminal intrusion defense.',
    image: ASSETS.techCyberDefenseMatrix,
    icon: ShieldCheck,
  },
];

type CryptoBusTier = 'aes-gcm' | 'sha256-quorum' | 'pq-hybrid';

const CRYPTO_TIERS: { id: CryptoBusTier; label: string; overheadMs: number; integrityLabel: string }[] = [
  { id: 'aes-gcm', label: 'AES-256-GCM Fast Lane', overheadMs: 1.2, integrityLabel: '256-bit Hardware Cipher' },
  { id: 'sha256-quorum', label: 'SHA-256 Quorum Seal', overheadMs: 2.1, integrityLabel: 'Immutable Hash Chain' },
  { id: 'pq-hybrid', label: 'Post-Quantum Hybrid', overheadMs: 3.4, integrityLabel: 'ML-KEM + SHA-256 Dual Seal' },
];

interface BenchmarkReport {
  sha256DurationMs: number;
  throughputMbps: number;
  logicalCores: number;
  webglReady: boolean;
  audioReady: boolean;
  offlineCacheReady: boolean;
  connectionLabel: string;
}

export default function NeuralTechCommandDock({ onNavigate }: NeuralTechCommandDockProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('omni');
  const [trafficMultiplier, setTrafficMultiplier] = useState<number>(4);
  const [selectedHubId, setSelectedHubId] = useState<string>(GLOBAL_HUBS[0]?.id ?? 'nairobi-hq');
  const [cryptoTier, setCryptoTier] = useState<CryptoBusTier>('sha256-quorum');
  const [challengeInput, setChallengeInput] = useState('');
  const [benchmarkRunning, setBenchmarkRunning] = useState(false);
  const [benchmarkReport, setBenchmarkReport] = useState<BenchmarkReport | null>(null);
  const [canvasVisible, setCanvasVisible] = useState(false);
  const [liveTopology, setLiveTopology] = useState<SystemTopologyResponse | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const selectedNodeIdRef = useRef(selectedNodeId);
  selectedNodeIdRef.current = selectedNodeId;
  const trafficMultiplierRef = useRef(trafficMultiplier);
  trafficMultiplierRef.current = trafficMultiplier;

  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    const mappedStress = Math.max(1, Math.min(5, Math.ceil(trafficMultiplier / 2)));
    const pullTopology = async () => {
      try {
        const res = await fetch(`/api/omni/system-topology?stress=${mappedStress}`, {
          headers: getOperatorHeaders(),
        });
        if (!res.ok) return;
        const data = (await res.json()) as SystemTopologyResponse;
        if (active && Array.isArray(data.nodes)) {
          setLiveTopology(data);
        }
      } catch {
        // Offline / local mode fallback remains seamless
      }
    };
    pullTopology();
    const timer = window.setInterval(pullTopology, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [trafficMultiplier]);

  const activeNode = useMemo(
    () => MESH_NODES.find((n) => n.id === selectedNodeId) ?? MESH_NODES[0],
    [selectedNodeId],
  );

  const liveNodeMetrics = useMemo(
    () => liveTopology?.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [liveTopology, selectedNodeId],
  );

  const activeHub = useMemo(
    () => GLOBAL_HUBS.find((h) => h.id === selectedHubId) ?? GLOBAL_HUBS[0],
    [selectedHubId],
  );

  const activeCrypto = useMemo(
    () => CRYPTO_TIERS.find((t) => t.id === cryptoTier) ?? CRYPTO_TIERS[1],
    [cryptoTier],
  );

  const computedTelemetry = useMemo(() => {
    const serverOpsSum = liveTopology?.nodes.reduce((sum, n) => sum + n.opsPerSec, 0) ?? 0;
    const totalBaseOps = MESH_NODES.reduce((sum, n) => sum + n.baseOpsPerSec, 0);
    const throughputOps =
      serverOpsSum > 0
        ? Math.round(serverOpsSum * Math.max(1, trafficMultiplier / 3))
        : Math.round(totalBaseOps * trafficMultiplier);
    const hubLatency = activeHub?.latencyMs ?? 8;
    const baseLatency = liveNodeMetrics?.latencyMs ?? activeNode.baseLatencyMs;
    const projectedEdgeMs = Number(
      (baseLatency + hubLatency * 0.35 + activeCrypto.overheadMs + trafficMultiplier * 0.28).toFixed(1),
    );
    const failoverHeadroomPct = Number((99.999 - trafficMultiplier * 0.0004).toFixed(4));
    return {
      throughputOps,
      projectedEdgeMs,
      failoverHeadroomPct,
    };
  }, [liveTopology, liveNodeMetrics, trafficMultiplier, activeHub, activeNode, activeCrypto]);

  // Observe section visibility so canvas loop cleanly pauses off-screen
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setCanvasVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setCanvasVisible(entry.isIntersecting);
        }
      },
      { rootMargin: '160px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 60fps HTML5 Canvas interactive neural mesh
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const packets = MESH_NODES.slice(1).flatMap((node, idx) => [
      { target: node, progress: (idx * 0.16) % 1, speed: 0.0065 },
      { target: node, progress: ((idx * 0.16) + 0.52) % 1, speed: 0.0052 },
    ]);

    const drawFrame = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w <= 0 || h <= 0) return;

      ctx.clearRect(0, 0, w, h);

      // Subtle architectural coordinate grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      const gridStep = 40;
      for (let gx = gridStep; gx < w; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = gridStep; gy < h; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      const center = MESH_NODES[0];
      const cx = center.xPct * w;
      const cy = center.yPct * h;
      const currentSelected = selectedNodeIdRef.current;
      const speedScale = 0.55 + trafficMultiplierRef.current * 0.14;

      // Cross-ring subtle connections
      const outer = MESH_NODES.slice(1);
      for (let i = 0; i < outer.length; i += 1) {
        const a = outer[i];
        const b = outer[(i + 1) % outer.length];
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.moveTo(a.xPct * w, a.yPct * h);
        ctx.lineTo(b.xPct * w, b.yPct * h);
        ctx.stroke();
      }

      // Primary spokes + animated packets
      for (const node of outer) {
        const nx = node.xPct * w;
        const ny = node.yPct * h;
        const isActive = currentSelected === node.id || currentSelected === 'omni';

        ctx.beginPath();
        ctx.strokeStyle = isActive ? `${node.color}88` : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = isActive ? 1.8 : 1;
        ctx.moveTo(cx, cy);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }

      if (!prefersReducedMotion) {
        phase += 0.03;
        for (const p of packets) {
          p.progress = (p.progress + p.speed * speedScale) % 1;
          const nx = p.target.xPct * w;
          const ny = p.target.yPct * h;
          const px = cx + (nx - cx) * p.progress;
          const py = cy + (ny - cy) * p.progress;

          ctx.beginPath();
          ctx.fillStyle = p.target.color;
          ctx.arc(px, py, 2.7, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.fillStyle = `${p.target.color}33`;
          ctx.arc(px, py, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw subsystem nodes
      for (const node of MESH_NODES) {
        const nx = node.xPct * w;
        const ny = node.yPct * h;
        const isSelected = currentSelected === node.id;
        const radius = node.id === 'omni' ? 20 : 13;
        const ringPulse = prefersReducedMotion ? 0 : Math.sin(phase * 1.4) * 2.5;

        if (isSelected) {
          ctx.beginPath();
          ctx.strokeStyle = `${node.color}66`;
          ctx.lineWidth = 1.5;
          ctx.arc(nx, ny, radius + 9 + ringPulse, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.fillStyle = '#090B14';
        ctx.arc(nx, ny, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.strokeStyle = isSelected ? node.color : `${node.color}99`;
        ctx.lineWidth = isSelected ? 2.5 : 1.6;
        ctx.arc(nx, ny, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.fillStyle = node.color;
        ctx.arc(nx, ny, node.id === 'omni' ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();

        // Crisp node label
        ctx.font = isSelected ? '600 11px "JetBrains Mono", monospace' : '500 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isSelected ? '#FAFAFA' : '#CBD5E1';
        const labelOffsetY = node.yPct > 0.78 ? -radius - 10 : radius + 16;
        ctx.fillText(node.shortTag, nx, ny + labelOffsetY);
      }
    };

    const tick = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        rafId = 0;
        return;
      }
      drawFrame();
      if (!prefersReducedMotion && canvasVisible) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden && !prefersReducedMotion && canvasVisible && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    if (prefersReducedMotion || !canvasVisible) {
      drawFrame();
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', resizeCanvas);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [canvasVisible, prefersReducedMotion, selectedNodeId]);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    let closestId: string | null = null;
    let closestDist = 44;
    for (const node of MESH_NODES) {
      const dx = node.xPct * rect.width - clickX;
      const dy = node.yPct * rect.height - clickY;
      const dist = Math.hypot(dx, dy);
      if (dist < closestDist) {
        closestDist = dist;
        closestId = node.id;
      }
    }
    if (closestId) {
      setSelectedNodeId(closestId);
    }
  };

  const runLiveDeviceBenchmark = useCallback(async () => {
    if (benchmarkRunning || typeof window === 'undefined') return;
    setBenchmarkRunning(true);
    try {
      const chunkBytes = 256 * 1024;
      const rounds = 8;
      const payload = new Uint8Array(chunkBytes);
      for (let i = 0; i < payload.length; i += 64) {
        payload[i] = i & 0xff;
      }

      const start = performance.now();
      if (window.crypto?.subtle) {
        for (let r = 0; r < rounds; r += 1) {
          payload[0] = r;
          await window.crypto.subtle.digest('SHA-256', payload);
        }
      }
      const elapsed = Math.max(0.5, performance.now() - start);
      const totalMb = (chunkBytes * rounds) / (1024 * 1024);
      const throughputMbps = Number((totalMb / (elapsed / 1000)).toFixed(1));

      let webglReady = false;
      try {
        const probeCanvas = document.createElement('canvas');
        webglReady = Boolean(probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl'));
      } catch {
        webglReady = false;
      }

      const audioReady = Boolean(
        window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext,
      );
      const offlineCacheReady = Boolean(typeof window.caches !== 'undefined' && window.localStorage);
      const net = (navigator as unknown as { connection?: { effectiveType?: string; rtt?: number } }).connection;
      const connectionLabel = net?.effectiveType
        ? `${net.effectiveType.toUpperCase()}${typeof net.rtt === 'number' ? ` · ${net.rtt}ms RTT` : ''}`
        : navigator.onLine
          ? 'Online · Low Latency'
          : 'Offline Cache Mode';

      setBenchmarkReport({
        sha256DurationMs: Number(elapsed.toFixed(1)),
        throughputMbps,
        logicalCores: navigator.hardwareConcurrency || 4,
        webglReady,
        audioReady,
        offlineCacheReady,
        connectionLabel,
      });
    } finally {
      setBenchmarkRunning(false);
    }
  }, [benchmarkRunning]);

  const handleLaunchChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = challengeInput.trim();
    if (cleaned) {
      try {
        window.sessionStorage?.setItem('smartforx_omni_prefill_prompt', cleaned);
      } catch {
        // Ignore storage quota errors
      }
    }
    onNavigate('omni-core', 'command');
  };

  const ActiveIcon = activeNode.icon;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="neural-tech-dock-heading"
      className="mx-auto max-w-[1200px] px-6 py-20"
    >
      <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#090B14] shadow-2xl">
        {/* Header Bar */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 bg-[#0D101D] px-6 py-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              SMARTFORX Full-Technology Interactive Command
            </p>
            <h2
              id="neural-tech-dock-heading"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl"
              style={{ textWrap: 'balance' }}
            >
              Inspect the live neural mesh, stress-test load, and benchmark your device.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
            <div className="rounded-lg border border-white/10 bg-[#090B14] px-3.5 py-2">
              <span className="block text-[10px] uppercase text-[#71717A]">Mesh Throughput</span>
              <span className="font-semibold text-[#D4AF37]">
                {computedTelemetry.throughputOps.toLocaleString()} ops/s
              </span>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#090B14] px-3.5 py-2">
              <span className="block text-[10px] uppercase text-[#71717A]">Edge Latency</span>
              <span className="font-semibold text-sky-300">{computedTelemetry.projectedEdgeMs} ms</span>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#090B14] px-3.5 py-2">
              <span className="block text-[10px] uppercase text-[#71717A]">Availability SLA</span>
              <span className="font-semibold text-emerald-300">{computedTelemetry.failoverHeadroomPct}%</span>
            </div>
          </div>
        </div>

        {/* Main Interactive Grid */}
        <div className="grid gap-0 lg:grid-cols-12">
          {/* Left: Interactive 60fps Neural Canvas + Node Buttons */}
          <div className="flex flex-col justify-between border-b border-white/10 p-6 lg:col-span-7 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between gap-2 pb-3">
              <span className="font-mono text-xs text-[#A1A1AA]">
                Click any node on the mesh or cards below to inspect &amp; jump directly
              </span>
              <span className="font-mono text-[11px] text-emerald-300 tabular-nums">
                {activeHub?.city ?? 'Nairobi'} Gateway · {trafficMultiplier}× Load
              </span>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#06080F]">
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                aria-label="Interactive SMARTFORX Neural Telemetry Topology"
                className="h-[310px] w-full cursor-pointer sm:h-[340px]"
              />
              <div className="pointer-events-none absolute left-3 top-3 rounded border border-white/10 bg-[#090B14]/85 px-2.5 py-1 font-mono text-[10px] text-[#CBD5E1] backdrop-blur-sm">
                7 Interconnected Technology Engines · Hardware Paused Off-Screen
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MESH_NODES.map((node) => {
                const Icon = node.icon;
                const active = node.id === selectedNodeId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAFAFA]'
                        : 'border-white/10 bg-[#111524] text-[#CBD5E1] hover:border-white/25 hover:text-[#FAFAFA]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: node.color }} />
                    <span className="truncate font-medium">{node.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Active Node Telemetry + Calibration Controls + Live Device Benchmark */}
          <div className="flex flex-col justify-between gap-5 bg-[#0D101D]/60 p-6 lg:col-span-5">
            {/* Selected Engine Spotlight */}
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111524]">
              <AnimatedImage
                src={activeNode.image}
                alt={`${activeNode.label} high-technology command showcase`}
                loading="lazy"
                variant="orbitPulse"
                overlayMode="quantumMesh"
                containerClassName="h-32 w-full border-b border-white/10"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111524] via-[#111524]/30 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-4 pb-2.5">
                  <div className="flex items-center gap-2">
                    <ActiveIcon className="h-4 w-4 shrink-0" style={{ color: activeNode.color }} />
                    <span className="font-display text-sm font-bold text-[#FAFAFA]">{activeNode.label}</span>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#D4AF37] tabular-nums">
                    {liveNodeMetrics
                      ? `${liveNodeMetrics.opsPerSec.toLocaleString()} ops/s · ${liveNodeMetrics.loadPct}% Load`
                      : `${(activeNode.baseOpsPerSec * trafficMultiplier).toLocaleString()} ops/s`}
                  </span>
                </div>
              </AnimatedImage>
              <div className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-xs leading-relaxed text-[#CBD5E1]">{activeNode.summary}</p>
                  {liveNodeMetrics && (
                    <p className="mt-1 font-mono text-[11px] text-[#D4AF37] tabular-nums">
                      Live Telemetry: {liveNodeMetrics.headlineMetric} · Risk {liveNodeMetrics.riskScore}%
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(activeNode.route, activeNode.workspaceTab)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Calibration Controls */}
            <div className="space-y-3.5 rounded-xl border border-white/10 bg-[#090B14] p-4">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="neural-load-slider" className="font-medium text-[#CBD5E1]">
                    System Workload Calibration
                  </label>
                  <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                    {trafficMultiplier}× Enterprise Surge
                  </span>
                </div>
                <input
                  id="neural-load-slider"
                  type="range"
                  min={1}
                  max={10}
                  value={trafficMultiplier}
                  onChange={(e) => setTrafficMultiplier(Number(e.target.value))}
                  className="mt-2 w-full accent-[#D4AF37]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="neural-edge-hub" className="block text-[11px] font-medium text-[#A1A1AA]">
                    Active Edge Hub
                  </label>
                  <select
                    id="neural-edge-hub"
                    value={selectedHubId}
                    onChange={(e) => setSelectedHubId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#111524] px-2.5 py-1.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  >
                    {GLOBAL_HUBS.map((hub) => (
                      <option key={hub.id} value={hub.id}>
                        {hub.city} ({hub.latencyMs} ms)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="neural-crypto-tier" className="block text-[11px] font-medium text-[#A1A1AA]">
                    Zero-Trust Cipher Rail
                  </label>
                  <select
                    id="neural-crypto-tier"
                    value={cryptoTier}
                    onChange={(e) => setCryptoTier(e.target.value as CryptoBusTier)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#111524] px-2.5 py-1.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  >
                    {CRYPTO_TIERS.map((tier) => (
                      <option key={tier.id} value={tier.id}>
                        {tier.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Real Client Hardware & Speed Benchmark */}
            <div className="rounded-xl border border-emerald-500/25 bg-[#090B14] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <Gauge className="h-4 w-4 shrink-0" />
                  <span>Live Device &amp; Security Speed Check</span>
                </div>
                <button
                  type="button"
                  onClick={runLiveDeviceBenchmark}
                  disabled={benchmarkRunning}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-400 hover:text-[#09090B] disabled:opacity-50 whitespace-nowrap"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>{benchmarkRunning ? 'Testing Hardware...' : benchmarkReport ? 'Re-Run Speed Test' : 'Run Speed Test'}</span>
                </button>
              </div>

              {benchmarkReport ? (
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 font-mono text-[11px] tabular-nums">
                  <div>
                    <span className="text-[#71717A]">2MB SHA-256 Speed:</span>{' '}
                    <span className="font-semibold text-[#D4AF37]">
                      {benchmarkReport.sha256DurationMs} ms ({benchmarkReport.throughputMbps} MB/s)
                    </span>
                  </div>
                  <div>
                    <span className="text-[#71717A]">CPU Threads:</span>{' '}
                    <span className="font-semibold text-[#FAFAFA]">{benchmarkReport.logicalCores} cores</span>
                  </div>
                  <div>
                    <span className="text-[#71717A]">GPU / Audio DSP:</span>{' '}
                    <span className="font-semibold text-emerald-300">
                      {benchmarkReport.webglReady ? 'WebGL2 Ready' : '2D Accelerated'} ·{' '}
                      {benchmarkReport.audioReady ? 'Audio Synth OK' : 'Muted'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#71717A]">Network &amp; Cache:</span>{' '}
                    <span className="font-semibold text-sky-300">
                      {benchmarkReport.connectionLabel} {benchmarkReport.offlineCacheReady ? '· PWA Ready' : ''}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#A1A1AA]">
                  Tests real browser SHA-256 cryptography speed, GPU WebGL acceleration, audio synth readiness, and offline PWA cache on your device.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Bar: Instant Problem Solver -> OMNI CORE */}
        <form
          onSubmit={handleLaunchChallenge}
          className="flex flex-col gap-3 border-t border-white/10 bg-[#0D101D] px-6 py-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37] whitespace-nowrap shrink-0">
            <Sparkles className="h-4 w-4" />
            <span>Ask OMNI CORE Any Hard Problem</span>
          </div>
          <input
            type="text"
            value={challengeInput}
            onChange={(e) => setChallengeInput(e.target.value)}
            placeholder="e.g., Model a 14-day supply crunch, audit Hospital ICU staffing, or architect cross-currency escrow..."
            className="flex-1 rounded-lg border border-white/15 bg-[#090B14] px-3.5 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E0BE4A] whitespace-nowrap"
            >
              <span>Solve in OMNI CORE</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('omni-core', 'orchestrator')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#111524] px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>System Matrix</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('omni-core', 'simulator')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#111524] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap"
            >
              <Activity className="h-3.5 w-3.5 text-sky-400" />
              <span>War Room</span>
            </button>
            <span className="hidden xl:inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300 whitespace-nowrap">
              <Lock className="h-3 w-3" />
              {liveTopology ? `HMAC ${liveTopology.topologyDigest.slice(0, 10)}` : activeCrypto.integrityLabel}
            </span>
          </div>
        </form>
      </div>
    </section>
  );
}
