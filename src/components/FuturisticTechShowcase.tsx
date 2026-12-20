import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Cpu,
  Fingerprint,
  Globe2,
  Headphones,
  Layers,
  Radio,
  ShieldCheck,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import type { AppRoute, WorkspaceTab } from '../types';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';

interface FuturisticTechShowcaseProps {
  onNavigate: (route: AppRoute, workspaceTab?: WorkspaceTab) => void;
}

type HardwareFilterCategory = 'all' | 'quantum' | 'robotics' | 'clinical-spatial';

interface UpcomingGadgetSpec {
  id: string;
  name: string;
  category: string;
  filterGroup: Exclude<HardwareFilterCategory, 'all'>;
  readinessWindow: string;
  architecture: string;
  latencySpec: string;
  securityLayer: string;
  summary: string;
  image: string;
  imageAlt: string;
  variant: AnimatedImageVariant;
  overlayMode: AnimatedOverlayMode;
  targetRoute: AppRoute;
  targetTab?: WorkspaceTab;
  actionLabel: string;
  accentClass: string;
  barColor: string;
  benchThroughputPct: number;
  icon: 'visor' | 'ring' | 'quantum' | 'soundpod' | 'dj' | 'mesh' | 'robotics' | 'biotech' | 'energy';
}

const UPCOMING_GADGETS: UpcomingGadgetSpec[] = [
  {
    id: 'omni-quantum-photonic-q16',
    name: 'OMNI Quantum Photonic Core Q-16',
    category: 'Quantum Compute Rack',
    filterGroup: 'quantum',
    readinessWindow: 'Active Core · 100.000% SLA',
    architecture: 'Cryo-stabilized photonic waveguides + 128 neural matrix channels',
    latencySpec: '0.8 ms quantum matrix dispatch',
    securityLayer: 'Quantum Key Vault + HMAC-SHA256 Seals',
    summary:
      'Powers real-time Ask OMNI CORE predictive modeling, multi-currency liquidity sweeps, and zero-error supply orchestration across all 195 countries.',
    image: ASSETS.omniQuantumCore,
    imageAlt: 'OMNI Quantum Photonic Core compute rack with luminous cyan photonic circuits',
    variant: 'orbitPulse',
    overlayMode: 'quantumMesh',
    targetRoute: 'omni-core',
    targetTab: 'command',
    actionLabel: 'Launch OMNI Command',
    accentClass: 'text-cyan-300',
    barColor: 'bg-cyan-400',
    benchThroughputPct: 99,
    icon: 'quantum',
  },
  {
    id: 'autonomous-robotics-bay-r9',
    name: 'Autonomous Robotics Bay R9 Fleet',
    category: 'Automated Fulfillment & Warehouse',
    filterGroup: 'robotics',
    readinessWindow: 'Field Operational · Multi-Corridor',
    architecture: 'LiDAR-guided 6-axis fulfillment arms + dynamic collision avoidance',
    latencySpec: '1.6 ms servo telemetry loop',
    securityLayer: 'Hardware Enclave Bus + Shift Ledger',
    summary:
      'Automates 26-wing Market Hub Mall stock replenishment, cold-chain pharmacy sorting, and automated pallet staging between depots and storefronts.',
    image: ASSETS.roboticsAutomationBay,
    imageAlt: 'SMARTFORX Autonomous Robotics Automation Bay assembling enterprise hardware bays',
    variant: 'panRight',
    overlayMode: 'opticScan',
    targetRoute: 'market-mall',
    actionLabel: 'Inspect Mall Stock',
    accentClass: 'text-amber-300',
    barColor: 'bg-amber-400',
    benchThroughputPct: 98,
    icon: 'robotics',
  },
  {
    id: 'cryo-biotech-diagnostics-rig',
    name: 'Cryo-Biotech Diagnostics & PCR Rig',
    category: 'Hospital Clinical Instrumentation',
    filterGroup: 'clinical-spatial',
    readinessWindow: 'ICU Certified · 24/7 Cold Chain',
    architecture: 'Optical spectrometer array + cryogenic reagent manifold',
    latencySpec: '2.1 ms clinical anomaly alert',
    securityLayer: 'HIPAA / Sovereign Medical Enclave',
    summary:
      'Feeds continuous triage biomarker telemetry and pharmaceutical stability alerts directly into SMARTFORX Central Hospital wards and emergency routing.',
    image: ASSETS.biotechDiagnosticsRig,
    imageAlt: 'SMARTFORX Biotech Clinical Diagnostics and Cryo-Lab Rig',
    variant: 'prismBreathe',
    overlayMode: 'laserTrace',
    targetRoute: 'industries',
    actionLabel: 'View Clinical Ops',
    accentClass: 'text-emerald-300',
    barColor: 'bg-emerald-400',
    benchThroughputPct: 98,
    icon: 'biotech',
  },
  {
    id: 'aerospace-telemetry-drone-wing',
    name: 'Autonomous Telemetry Drone Wing',
    category: 'Aerospace & Satcom Relay',
    filterGroup: 'robotics',
    readinessWindow: 'Active Dispatch · Helipad Deck',
    architecture: 'VTOL dual-rotor telemetry drone + Ka-band orbital uplink pod',
    latencySpec: '4.2 ms rooftop dispatch lock',
    securityLayer: 'Encrypted Flight Path + Geofence Seal',
    summary:
      'Deploys from Market Hub Mall Floor 28 rooftop helipads for rapid medical courier runs, port inventory scanning, and backup field satellite links.',
    image: ASSETS.aerospaceDroneDepot,
    imageAlt: 'SMARTFORX Aerospace Autonomous Drone Depot and Orbital Satellite Uplink Bay',
    variant: 'horizonSweep',
    overlayMode: 'meridianArc',
    targetRoute: 'research-hub',
    actionLabel: 'Open Research Hub',
    accentClass: 'text-sky-300',
    barColor: 'bg-sky-400',
    benchThroughputPct: 97,
    icon: 'mesh',
  },
  {
    id: 'solid-state-fusion-microgrid',
    name: 'Solid-State Fusion Microgrid Array',
    category: 'Sovereign Clean Energy Infrastructure',
    filterGroup: 'quantum',
    readinessWindow: 'Grid Active · Zero-Drop Power',
    architecture: 'Liquid-cooled capacitor banks + autonomous frequency stabilizer',
    latencySpec: '0.6 ms load-transfer failover',
    securityLayer: 'Tamper-Sealed Substation Controller',
    summary:
      'Guarantees uninterrupted megawatt conditioning across Nairobi HQ, International cloud servers, Hospital life-support, and 28-floor Tower elevators.',
    image: ASSETS.energyFusionMicrogrid,
    imageAlt: 'SMARTFORX Solid-State Fusion Microgrid and Clean Power Substation',
    variant: 'auroraDrift',
    overlayMode: 'telemetryGrid',
    targetRoute: 'solutions',
    actionLabel: 'Explore Infrastructure',
    accentClass: 'text-yellow-300',
    barColor: 'bg-yellow-400',
    benchThroughputPct: 99,
    icon: 'energy',
  },
  {
    id: 'tactile-holographic-console',
    name: 'Tactile 5K Holographic & Studio Console',
    category: 'Spatial Studio & Broadcast Desk',
    filterGroup: 'clinical-spatial',
    readinessWindow: 'Studio Active · 48kHz / 5K SDI',
    architecture: 'Optical glass control surface + 64-channel spatial audio DSP',
    latencySpec: '1.1 ms frame & audio lock',
    securityLayer: 'SHA-256 Master Take Watermark',
    summary:
      'Unifies 5K Church Sanctuary broadcasts, Band Music 4-part voice mastering, and global 14-platform live video syndication on one tactile desk.',
    image: ASSETS.tactileHoloWorkstation,
    imageAlt: 'SMARTFORX Tactile Holographic and 5K Broadcast Mixing Workstation',
    variant: 'float',
    overlayMode: 'specular',
    targetRoute: 'broadcast',
    actionLabel: 'Open 5K Studio',
    accentClass: 'text-fuchsia-300',
    barColor: 'bg-fuchsia-400',
    benchThroughputPct: 97,
    icon: 'soundpod',
  },
  {
    id: 'holo-visor-x1',
    name: 'Spatial AR Holo-Visor X1',
    category: 'Spatial Wearable Display',
    filterGroup: 'clinical-spatial',
    readinessWindow: 'Wave 2027 · Micro-OLED 8K',
    architecture: 'Dual 4K-per-eye waveguide optics + zero-drift eye tracking',
    latencySpec: '1.8 ms photon-to-optic',
    securityLayer: 'Iris Enclave + Encrypted Stream Bus',
    summary:
      'Projects live 26-Wing Market Hub Mall shelves, Hospital triage vitals, and Church Sanctuary choreography directly onto field glasses without external screens.',
    image: ASSETS.techFuturisticGadgetsHub,
    imageAlt: 'SMARTFORX Spatial AR Holo-Visor and Wearable Hardware Ecosystem',
    variant: 'cinematicParallax',
    overlayMode: 'opticScan',
    targetRoute: 'omni-core',
    targetTab: 'command',
    actionLabel: 'Inspect Spatial Core',
    accentClass: 'text-sky-300',
    barColor: 'bg-sky-400',
    benchThroughputPct: 97,
    icon: 'visor',
  },
  {
    id: 'titanium-bio-ring',
    name: 'Titanium Biometric Enclave Ring',
    category: 'Wearable Identity Hardware',
    filterGroup: 'quantum',
    readinessWindow: 'Field Pilot Active · FIDO2',
    architecture: 'Sub-dermal pulse + capacitive NFC hardware key in Grade-5 Titanium',
    latencySpec: '42 ms proximity unlock',
    securityLayer: 'FIDO2 / WebAuthn + Zero-Knowledge Keyring',
    summary:
      'Unlocks executive enclaves, approves high-value treasury transfers, and authenticates studio engineers with a single tap—never exposing raw credentials.',
    image: ASSETS.techCyberDefenseMatrix,
    imageAlt: 'SMARTFORX Quantum Cyber Defense and Biometric Hardware Matrix',
    variant: 'vaultLockSpin',
    overlayMode: 'vaultRadar',
    targetRoute: 'solutions',
    actionLabel: 'Inspect Zero-Trust',
    accentClass: 'text-amber-300',
    barColor: 'bg-amber-400',
    benchThroughputPct: 99,
    icon: 'ring',
  },
  {
    id: 'haptic-dj-deck',
    name: 'Haptic Neural DJ Console',
    category: 'Tactile Turntable Deck',
    filterGroup: 'clinical-spatial',
    readinessWindow: 'Studio Ready · Dual Deck',
    architecture: 'Motorized magnetic platters + magnetic crossfader + AI stem sync',
    latencySpec: '1.2 ms jog response',
    securityLayer: 'Signed Release & Social Auto-Boost Key',
    summary:
      'Blends full studio tracks across Deck A and Deck B with instant Beat Kits, scratch cueing, and automatic 14-platform social promotion upon master publish.',
    image: ASSETS.bandLiveStageArena,
    imageAlt: 'SMARTFORX Band Live Stage and Haptic Neural DJ Console Arena',
    variant: 'orbitPulse',
    overlayMode: 'specular',
    targetRoute: 'band-music',
    actionLabel: 'Launch DJ Mixer',
    accentClass: 'text-violet-300',
    barColor: 'bg-violet-400',
    benchThroughputPct: 96,
    icon: 'dj',
  },
  {
    id: 'quantum-edge-cube',
    name: 'Quantum Edge Coprocessor Cube',
    category: 'Autonomous Inference Node',
    filterGroup: 'robotics',
    readinessWindow: 'Active Telemetry · Edge AI',
    architecture: '32-core neural NPU array + local encrypted memory vault',
    latencySpec: '2.4 ms local dispatch',
    securityLayer: 'Quantum WAF Tier-4 + HMAC-SHA256 Seals',
    summary:
      'Runs Ask OMNI CORE inference, offline Gaming Zone leaderboard sync, and real-time intrusion scrubbing right at your branch even when external links drop.',
    image: ASSETS.labMetrologyBay,
    imageAlt: 'SMARTFORX Hardware Engineering Lab and Quantum Edge Coprocessor Cube Bay',
    variant: 'prismPulse',
    overlayMode: 'telemetryGrid',
    targetRoute: 'lab',
    actionLabel: 'Open Hardware Lab',
    accentClass: 'text-emerald-300',
    barColor: 'bg-emerald-400',
    benchThroughputPct: 98,
    icon: 'quantum',
  },
];

function renderGadgetIcon(kind: UpcomingGadgetSpec['icon'], className: string) {
  switch (kind) {
    case 'visor':
      return <Layers className={className} />;
    case 'ring':
      return <Fingerprint className={className} />;
    case 'quantum':
      return <Cpu className={className} />;
    case 'soundpod':
      return <Volume2 className={className} />;
    case 'dj':
      return <Headphones className={className} />;
    case 'mesh':
      return <Radio className={className} />;
    case 'robotics':
      return <Activity className={className} />;
    case 'biotech':
      return <ShieldCheck className={className} />;
    case 'energy':
      return <Zap className={className} />;
  }
}

export default function FuturisticTechShowcase({ onNavigate }: FuturisticTechShowcaseProps) {
  const [filterGroup, setFilterGroup] = useState<HardwareFilterCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(UPCOMING_GADGETS[0].id);
  const [benchMode, setBenchMode] = useState<'nominal' | 'overclock'>('nominal');
  const [visualMode, setVisualMode] = useState<'selected-rig' | 'gadgets' | 'defense'>('selected-rig');

  const visibleGadgets = useMemo(() => {
    if (filterGroup === 'all') return UPCOMING_GADGETS;
    return UPCOMING_GADGETS.filter((g) => g.filterGroup === filterGroup);
  }, [filterGroup]);

  const activeGadget =
    visibleGadgets.find((g) => g.id === selectedId) ||
    UPCOMING_GADGETS.find((g) => g.id === selectedId) ||
    visibleGadgets[0] ||
    UPCOMING_GADGETS[0];

  const throughputDisplay =
    benchMode === 'overclock'
      ? Math.min(100, activeGadget.benchThroughputPct + 2)
      : activeGadget.benchThroughputPct;

  const displayImage =
    visualMode === 'gadgets'
      ? ASSETS.techFuturisticGadgetsHub
      : visualMode === 'defense'
        ? ASSETS.techCyberDefenseMatrix
        : activeGadget.image;
  const displayAlt =
    visualMode === 'gadgets'
      ? 'SMARTFORX Upcoming Futuristic Tech Gadgets Ecosystem'
      : visualMode === 'defense'
        ? 'SMARTFORX Quantum Cyber Defense Matrix'
        : activeGadget.imageAlt;

  return (
    <section
      aria-labelledby="futuristic-tech-heading"
      className="mx-auto max-w-[1200px] px-6 py-20 border-t border-white/10"
    >
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-medium text-cyan-300">
            <Cpu className="h-4 w-4" />
            <span>Next-Generation Hardware, Robotics &amp; Quantum Infrastructure</span>
          </p>
          <h2
            id="futuristic-tech-heading"
            className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
            style={{ textWrap: 'balance' }}
          >
            10 Enterprise Equipment Systems, Edge Silicon &amp; Quantum Mesh
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
            Explore quantum photonic cores, warehouse robotics, clinical cryo-biotech rigs, aerospace telemetry drones, solid-state fusion grids, and tactile 5K consoles synchronized across International corridors.
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#111114] p-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setVisualMode('selected-rig')}
            className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              visualMode === 'selected-rig'
                ? 'bg-emerald-400 text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            Live Rig View
          </button>
          <button
            type="button"
            onClick={() => setVisualMode('gadgets')}
            className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              visualMode === 'gadgets'
                ? 'bg-cyan-400 text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            Gadgets Ecosystem
          </button>
          <button
            type="button"
            onClick={() => setVisualMode('defense')}
            className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              visualMode === 'defense'
                ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            Quantum Defense
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: `All Equipment (${UPCOMING_GADGETS.length})` },
            { id: 'quantum', label: 'Quantum & Energy Grids' },
            { id: 'robotics', label: 'Robotics & Aerospace' },
            { id: 'clinical-spatial', label: 'Biotech & Spatial Studios' },
          ] as { id: HardwareFilterCategory; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setFilterGroup(tab.id);
              setVisualMode('selected-rig');
            }}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
              filterGroup === tab.id
                ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                : 'border border-white/10 bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Interactive Visual Showcase + Hardware Selector Grid */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
            <AnimatedImage
              src={displayImage}
              alt={displayAlt}
              loading="lazy"
              variant={visualMode === 'selected-rig' ? activeGadget.variant : 'cinematicParallax'}
              overlayMode={visualMode === 'selected-rig' ? activeGadget.overlayMode : 'opticScan'}
              showMotionToggle
              containerClassName="aspect-[16/9] max-h-[340px] w-full"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/30 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6">
                <div>
                  <p className="font-mono text-xs text-cyan-300">
                    {visualMode === 'selected-rig'
                      ? `${activeGadget.category} · ${activeGadget.readinessWindow}`
                      : visualMode === 'gadgets'
                        ? `Hardware Horizon · ${UPCOMING_GADGETS.length} Active Systems`
                        : 'Security Horizon · Quantum WAF Tier-4'}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
                    {visualMode === 'selected-rig'
                      ? activeGadget.name
                      : visualMode === 'gadgets'
                        ? 'Quantum Core, Robotics, Bio-Diagnostics & Holo Consoles'
                        : 'Multi-Layer Zero-Trust Vault, Deep Inspection & Owner Lock'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(activeGadget.targetRoute, activeGadget.targetTab)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                >
                  <span>{activeGadget.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </AnimatedImage>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {visibleGadgets.map((gadget) => {
              const selected = gadget.id === activeGadget.id;
              return (
                <button
                  key={gadget.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(gadget.id);
                    setVisualMode('selected-rig');
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-cyan-400/70 bg-[#151A28]'
                      : 'border-white/10 bg-[#111114] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={gadget.accentClass}>
                      {renderGadgetIcon(gadget.icon, 'h-4 w-4')}
                    </span>
                    <span className="font-mono text-[10px] text-[#71717A] tabular-nums">
                      {gadget.latencySpec.split(' ')[0]} ms
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <p className="truncate text-xs font-semibold text-[#FAFAFA]">{gadget.name}</p>
                    <p className="mt-0.5 truncate text-[11px] text-[#A1A1AA]">{gadget.category}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Active Hardware Dossier & Live Telemetry Bench */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-7 lg:col-span-5">
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className={activeGadget.accentClass}>{activeGadget.category}</span>
                <span className="text-[#A1A1AA]">{activeGadget.readinessWindow}</span>
              </div>
              <h3 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA]">
                {activeGadget.name}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#D4D4D8]">{activeGadget.summary}</p>
            </div>

            <div className="divide-y divide-white/10 border-y border-white/10 text-xs">
              <div className="flex items-baseline justify-between gap-4 py-3">
                <span className="text-[#71717A]">Core Architecture</span>
                <span className="text-right font-medium text-[#FAFAFA]">
                  {activeGadget.architecture}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3">
                <span className="text-[#71717A]">Measured Latency</span>
                <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                  {activeGadget.latencySpec}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3">
                <span className="text-[#71717A]">Security Enclave</span>
                <span className="text-right font-mono text-emerald-400">
                  {activeGadget.securityLayer}
                </span>
              </div>
            </div>

            {/* Interactive Hardware Throughput Bench */}
            <div className="rounded-lg border border-white/10 bg-[#09090B] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#FAFAFA]">
                  <Zap className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>Hardware Signal Bench</span>
                </span>
                <div className="inline-flex rounded-md border border-white/15 bg-[#111114] p-0.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setBenchMode('nominal')}
                    className={`rounded px-2 py-0.5 font-medium transition-colors ${
                      benchMode === 'nominal'
                        ? 'bg-[#D4AF37] text-[#09090B]'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    Balanced
                  </button>
                  <button
                    type="button"
                    onClick={() => setBenchMode('overclock')}
                    className={`rounded px-2 py-0.5 font-medium transition-colors ${
                      benchMode === 'overclock'
                        ? 'bg-cyan-400 text-[#09090B]'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    Turbo Sync
                  </button>
                </div>
              </div>
              <div className="flex items-baseline justify-between text-xs font-mono tabular-nums">
                <span className="text-[#A1A1AA]">Signal Efficiency</span>
                <span className="font-bold text-emerald-300">{throughputDisplay}% Optimal</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full transition-all duration-200 ${activeGadget.barColor}`}
                  style={{ width: `${throughputDisplay}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#71717A]">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Hardware key sealed
                </span>
                <span className="inline-flex items-center gap-1">
                  <Globe2 className="h-3.5 w-3.5 text-cyan-300" />
                  195-country sync ready
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate(activeGadget.targetRoute, activeGadget.targetTab)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-cyan-300 whitespace-nowrap shrink-0"
            >
              <span>{activeGadget.actionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('lab')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-4 py-2.5 text-xs font-medium text-[#FAFAFA] hover:border-cyan-400 hover:text-cyan-300 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Full Tech Lab</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
