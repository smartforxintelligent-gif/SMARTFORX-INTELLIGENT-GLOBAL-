import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Fingerprint,
  Loader2,
  Lock,
  Pause,
  Play,
  Presentation,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS, PITCH_SLIDES, RESEARCH_PAPERS } from '../data/smartforxData';
import type { AppRoute } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { downloadExecutiveBriefingHtml } from '../utils/qrAndExport';
import { useSiteContent } from '../utils/siteContentConfig';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';

interface LabAndDeckViewProps {
  onNavigate: (route: AppRoute) => void;
}

interface AuditReport {
  module: string;
  diagnosis: string;
  executedSteps: string[];
  projectedImpact: string;
}

interface LabInstrumentSpec {
  id: string;
  label: string;
  shortTitle: string;
  src: string;
  alt: string;
  variant: AnimatedImageVariant;
  overlayMode: AnimatedOverlayMode;
  wavelength: string;
  latency: string;
  accuracy: string;
  caption: string;
}

const LAB_INSTRUMENTS: LabInstrumentSpec[] = [
  {
    id: 'optical-metrology',
    label: 'Optical Metrology Bay',
    shortTitle: 'Optical Metrology',
    src: ASSETS.labMetrologyBay,
    alt: 'SMARTFORX optical metrology laser calibration bench and telemetry sensors',
    variant: 'orbitPulse',
    overlayMode: 'opticScan',
    wavelength: '1550 nm Optical Array',
    latency: '0.8 ms Lock',
    accuracy: '99.9998%',
    caption: 'Precision hardware telemetry & thermal drift calibration bench.',
  },
  {
    id: 'voice-resonator',
    label: 'Voice & Acoustic Resonator',
    shortTitle: 'Voice Resonator',
    src: ASSETS.voiceResonator,
    alt: 'Acoustic harmonic voice command calibration chamber',
    variant: 'prismBreathe',
    overlayMode: 'telemetryGrid',
    wavelength: '48 kHz Harmonic Array',
    latency: '2.4 ms Parse',
    accuracy: '99.94%',
    caption: 'Hands-free multilingual executive voice synthesis & triage dispatch.',
  },
  {
    id: 'biometric-enclave',
    label: 'Biometric Hardware Enclave',
    shortTitle: 'Biometric Enclave',
    src: ASSETS.fingerprintScanner,
    alt: 'Isolated hardware biometric verification sensor and obsidian console',
    variant: 'float',
    overlayMode: 'vaultRadar',
    wavelength: '3D Ridge Capacitance',
    latency: '1.9 ms Enclave',
    accuracy: '100.00%',
    caption: 'Physical custody signing module for founder & signatory workflows.',
  },
  {
    id: 'telemetry-briefing',
    label: 'Telemetry Briefing Desk',
    shortTitle: 'Briefing Desk',
    src: ASSETS.labBriefing,
    alt: 'Executive strategy table inside SMARTFORX Intelligence Lab',
    variant: 'panLeft',
    overlayMode: 'meridianArc',
    wavelength: 'Multi-Branch Sync',
    latency: '4.1 ms Edge',
    accuracy: '0.0000% Drift',
    caption: 'Live cross-corridor operations table uniting Nairobi Central, Westlands & JKIA Sovereign Nodes.',
  },
  {
    id: 'quantum-cryo-core',
    label: 'OMNI Quantum Cryogenic Rack',
    shortTitle: 'Quantum Rack',
    src: ASSETS.omniQuantumCore,
    alt: 'Cryogenic multi-qubit quantum processor suspended in gold optical interconnects',
    variant: 'orbitPulse',
    overlayMode: 'quantumMesh',
    wavelength: '14 mK Dilution Core',
    latency: '0.18 ms Dispatch',
    accuracy: '99.9999%',
    caption: 'Fault-tolerant 4,096-qubit telemetry core driving international OMNI CORE neural simulations.',
  },
  {
    id: 'robotics-actuator-bay',
    label: '6-Axis Robotics Calibration Bay',
    shortTitle: 'Robotics Bay',
    src: ASSETS.roboticsAutomationBay,
    alt: 'Autonomous multi-arm industrial robotics bay under gold optical alignment',
    variant: 'horizonSweep',
    overlayMode: 'opticScan',
    wavelength: 'LiDAR + Tactile Servo',
    latency: '0.6 ms Cycle',
    accuracy: '±0.004 mm',
    caption: 'Precision assembly, automated micro-machining, and live LiDAR collision avoidance laboratory.',
  },
  {
    id: 'biotech-spectrometry-rig',
    label: 'Autonomous Biotech Genomics Rig',
    shortTitle: 'Biotech Rig',
    src: ASSETS.biotechDiagnosticsRig,
    alt: 'Automated clinical spectrometry and high-throughput reagent diagnostics system',
    variant: 'kenBurns',
    overlayMode: 'telemetryGrid',
    wavelength: '380–780 nm Spectral',
    latency: '1.1 ms Assay',
    accuracy: '99.98%',
    caption: 'Zero-contamination microfluidic triage and cryo-reagent spectrometry for international labs.',
  },
  {
    id: 'fusion-microgrid-node',
    label: 'Fusion & Megawatt Microgrid Node',
    shortTitle: 'Energy Microgrid',
    src: ASSETS.energyFusionMicrogrid,
    alt: 'High-voltage autonomous clean-energy plasma and solid-state battery substation',
    variant: 'auroraDrift',
    overlayMode: 'meridianArc',
    wavelength: '132 kV DC Bus',
    latency: '0.4 ms Load Balance',
    accuracy: '100.00%',
    caption: 'Continuous solid-state megawatt balancing across Nairobi HQ and international data hubs.',
  },
];

const SLIDE_VISUALS: Record<string, { src: string; variant: AnimatedImageVariant; overlayMode: AnimatedOverlayMode; label: string }> = {
  '01': { src: ASSETS.overviewPavilion, variant: 'cinematicParallax', overlayMode: 'meridianArc', label: 'Founding Global Atrium' },
  '02': { src: ASSETS.crisisWarRoom, variant: 'panRight', overlayMode: 'opticScan', label: 'Leakage Detection Matrix' },
  '03': { src: ASSETS.omniControlStage, variant: 'orbitPulse', overlayMode: 'telemetryGrid', label: 'OMNI CORE Engine' },
  '04': { src: ASSETS.globalCampus, variant: 'horizonSweep', overlayMode: 'meridianArc', label: '6-Node Global Backbone' },
  '05': { src: ASSETS.autonomousTreasuryVault, variant: 'float', overlayMode: 'vaultRadar', label: '$12T Enterprise TAM' },
  '06': { src: ASSETS.treasuryMatrix, variant: 'kenBurns', overlayMode: 'telemetryGrid', label: '85% Gross Margin Rails' },
  '07': { src: ASSETS.logisticsCorridor, variant: 'panRight', overlayMode: 'meridianArc', label: 'Kenya-to-Global Rollout' },
  '08': { src: ASSETS.healthcareNetwork, variant: 'panLeft', overlayMode: 'opticScan', label: '1,000,016 Sector Nodes' },
  '09': { src: ASSETS.executiveBoardroom, variant: 'float', overlayMode: 'specular', label: 'Executive Engineering Council' },
  '10': { src: ASSETS.labMetrologyBay, variant: 'orbitPulse', overlayMode: 'vaultRadar', label: '$10M Seed Scaling Allocation' },
};

const PAPER_VISUALS: Record<string, { src: string; variant: AnimatedImageVariant; overlayMode: AnimatedOverlayMode }> = {
  'paper-1': { src: ASSETS.sovereignVault, variant: 'float', overlayMode: 'vaultRadar' },
  'paper-2': { src: ASSETS.globalCampus, variant: 'panRight', overlayMode: 'meridianArc' },
  'paper-3': { src: ASSETS.labMetrologyBay, variant: 'orbitPulse', overlayMode: 'opticScan' },
};

export default function LabAndDeckView({ onNavigate }: LabAndDeckViewProps) {
  const siteContent = useSiteContent();
  const [slideIndex, setSlideIndex] = useState(0);
  const [autoPlayDeck, setAutoPlayDeck] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [activeInstrumentId, setActiveInstrumentId] = useState<string>(LAB_INSTRUMENTS[0].id);

  // Model Calibration & Anomaly Sensitivity Sandbox state
  const [horizonDays, setHorizonDays] = useState<number>(14);
  const [sigmaThreshold, setSigmaThreshold] = useState<number>(2.4);
  const [batchVolume, setBatchVolume] = useState<number>(25000);

  const [auditTarget, setAuditTarget] = useState(
    'Multi-branch distribution business with 32 staff, manual Excel payroll, and weekly inventory variances.',
  );
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<AuditReport | null>(null);
  const [activeSafetyPillar, setActiveSafetyPillar] = useState<'sanitization' | 'biometric' | 'vault' | 'continuous'>('sanitization');

  const activeSlide = PITCH_SLIDES[slideIndex];
  const activeInstrument = useMemo(
    () => LAB_INSTRUMENTS.find((item) => item.id === activeInstrumentId) ?? LAB_INSTRUMENTS[0],
    [activeInstrumentId],
  );
  const activeSlideVisual = SLIDE_VISUALS[activeSlide.number] ?? SLIDE_VISUALS['01'];

  // Computed calibration metrics & SVG paths for Model Calibration Sandbox
  const calibrationMetrics = useMemo(() => {
    const precision = Math.min(99.98, 91.2 + sigmaThreshold * 2.35 - (horizonDays - 7) * 0.08);
    const recall = Math.max(76.4, 98.4 - (sigmaThreshold - 1.5) * 4.8 + (horizonDays >= 14 ? 1.2 : 0));
    const falsePositiveRate = Math.max(0.02, Number((3.6 * Math.exp(-0.95 * (sigmaThreshold - 1.2))).toFixed(2)));
    const computeLatencyMs = Number((1.1 + batchVolume / 18000 + horizonDays * 0.09).toFixed(1));
    const preventedLeakageUsd = Math.round(batchVolume * (precision / 100) * (horizonDays / 14) * 1.45);

    const pointsCount = 12;
    const width = 460;
    const height = 140;
    const precisionCoords: string[] = [];
    const baselineCoords: string[] = [];

    for (let i = 0; i < pointsCount; i += 1) {
      const x = 16 + (i / (pointsCount - 1)) * (width - 32);
      const t = i / (pointsCount - 1);
      const pNorm = Math.min(0.96, Math.max(0.28, (precision - 78) / 23 - t * 0.09 + Math.sin(t * 4.2 + sigmaThreshold) * 0.04));
      const bNorm = Math.min(0.85, Math.max(0.14, 0.56 - t * 0.31 + Math.cos(t * 3.1) * 0.05));
      const py = height - 18 - pNorm * (height - 36);
      const by = height - 18 - bNorm * (height - 36);
      precisionCoords.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${py.toFixed(1)}`);
      baselineCoords.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${by.toFixed(1)}`);
    }

    return {
      precision: precision.toFixed(2),
      recall: recall.toFixed(1),
      falsePositiveRate: falsePositiveRate.toFixed(2),
      computeLatencyMs: computeLatencyMs.toFixed(1),
      preventedLeakageUsd,
      precisionPath: precisionCoords.join(' '),
      baselinePath: baselineCoords.join(' '),
    };
  }, [horizonDays, sigmaThreshold, batchVolume]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight') {
        setSlideIndex((prev) => (prev + 1) % PITCH_SLIDES.length);
      } else if (e.key === 'ArrowLeft') {
        setSlideIndex((prev) => (prev - 1 + PITCH_SLIDES.length) % PITCH_SLIDES.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    if (!autoPlayDeck) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % PITCH_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [autoPlayDeck]);

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuditLoading(true);
    setAuditError(null);
    try {
      const res = await fetch('/api/omni/module', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          moduleName: 'OMNI CORE Lite Business Error Audit',
          contextInput: auditTarget,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error audit failed.');
      setAuditResult(data as AuditReport);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Unable to complete audit.');
    } finally {
      setAuditLoading(false);
    }
  };

  const handleExportDeckBrief = () => {
    downloadExecutiveBriefingHtml({
      title: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER — Investor Pitch Deck',
      organization: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
      subtitle: '10-Slide Executive Summary & Seed Capital Brief ($10M Round)',
      metrics: [
        { label: 'Global TAM', value: '$12 Trillion' },
        { label: 'Serviceable Market', value: '$900 Billion' },
        { label: 'Seed Capital Ask', value: '$10,000,000' },
      ],
      sections: PITCH_SLIDES.map((s) => ({
        heading: `Slide ${s.number}: ${s.title}`,
        body: `${s.subtitle}\n\n${s.points.map((p) => `• ${p}`).join('\n')}\n\nSpeaker Note: ${s.speakerNote}`,
      })),
      filename: 'SMARTFORX-Investor-Pitch-Deck.html',
    });
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 space-y-20">
      {/* Lab Header: 4-Instrument Optical & Hardware Metrology Bay */}
      <section className="grid items-stretch gap-10 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
            Intelligence Lab · Metrology &amp; R&amp;D
          </p>
          <h1
            className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] leading-[1.1] text-[#FAFAFA] sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            {siteContent.labTitle}
          </h1>
          <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#94A3B8]">
            {siteContent.labSubtitle}
          </p>

          {/* Instrument Switcher */}
          <div className="mt-6 flex flex-wrap gap-2">
            {LAB_INSTRUMENTS.map((inst) => (
              <button
                key={inst.id}
                type="button"
                onClick={() => setActiveInstrumentId(inst.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                  activeInstrument.id === inst.id
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#06070B] font-semibold shadow-[0_6px_18px_-6px_rgba(212,175,55,0.6)]'
                    : 'border-white/[0.1] bg-white/[0.03] text-[#CBD5E1] hover:border-[#D4AF37]/45 hover:text-[#FAFAFA]'
                }`}
              >
                {inst.shortTitle}
              </button>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-3 divide-x divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080A11]/82 backdrop-blur-xl">
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Calibration Spec</p>
              <p className="mt-1 font-mono text-xs font-semibold text-[#FAFAFA]">{activeInstrument.wavelength}</p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Hardware Lock</p>
              <p className="mt-1 font-mono text-xs font-semibold text-[#FCD34D] tabular-nums">{activeInstrument.latency}</p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Signal Fidelity</p>
              <p className="mt-1 font-mono text-xs font-semibold text-emerald-300 tabular-nums">{activeInstrument.accuracy}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <motion.div
            key={activeInstrument.id}
            initial={{ opacity: 0.65, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="h-full"
          >
              <AnimatedImage
                src={activeInstrument.src}
                alt={activeInstrument.alt}
                loading="eager"
                variant={activeInstrument.variant}
                overlayMode={activeInstrument.overlayMode}
                containerClassName="h-full min-h-[320px] rounded-2xl border border-white/[0.1] shadow-[0_28px_72px_-24px_rgba(0,0,0,0.88)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070B]/95 via-[#06070B]/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-6">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FCD34D]">
                      {activeInstrument.label}
                    </p>
                    <p className="mt-1 text-sm text-[#E4E4E7]">{activeInstrument.caption}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums whitespace-nowrap shrink-0">
                    {activeInstrument.accuracy}
                  </span>
                </div>
              </AnimatedImage>
            </motion.div>
        </div>
      </section>

      {/* Free AI Tool: Business Error Audit */}
      <section className="rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-7 md:p-9 backdrop-blur-xl shadow-[0_24px_64px_-24px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.05)]">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#D4AF37]">Public Diagnostic Tool</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
              OMNI CORE Lite Error Audit
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Describe your team size, core workflow, and manual reporting habits to receive an immediate bottleneck diagnosis.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                {
                  label: 'Hospital Stockout',
                  text: 'Regional hospital network with 18 clinics experiencing 14% urgent drug stockouts and manual spreadsheet requisitions.',
                },
                {
                  label: 'Treasury Variance',
                  text: 'Multi-branch MFI processing $2.4M/week with delayed reconciliation and split-threshold wire exceptions.',
                },
                {
                  label: 'Mall Logistics',
                  text: 'Cross-border retail logistics desk syncing 5 marketplaces with customs port clearance delays.',
                },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setAuditTarget(preset.text)}
                  className="rounded-md border border-white/15 bg-[#09090B] px-2.5 py-1 text-[11px] text-[#D4D4D8] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <form onSubmit={handleRunAudit} className="mt-3 space-y-3">
              <textarea
                rows={4}
                value={auditTarget}
                onChange={(e) => setAuditTarget(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#09090B] p-3 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={auditLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
              >
                {auditLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Auditing Workflow...
                  </>
                ) : (
                  'Run Free Error Audit'
                )}
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#09090B] p-6 lg:col-span-7">
            {auditError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
                {auditError}
              </div>
            )}
            {!auditError && !auditResult && !auditLoading && (
              <div className="flex h-full min-h-[180px] flex-col justify-between gap-4 text-sm text-[#A1A1AA]">
                <AnimatedImage
                  src={ASSETS.labMetrologyBay}
                  alt="Optical metrology lab calibration bench"
                  variant="orbitPulse"
                  overlayMode="opticScan"
                  containerClassName="h-36 w-full rounded-lg border border-white/10"
                />
                <p>
                  Submit your operational summary to identify hidden friction points and automated quick wins.
                </p>
              </div>
            )}
            {auditResult && !auditLoading && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-[#D4AF37]">{auditResult.module}</h3>
                  <span className="font-mono text-xs text-[#FAFAFA]">{auditResult.projectedImpact}</span>
                </div>
                <p className="text-sm leading-relaxed text-[#D4D4D8]">{auditResult.diagnosis}</p>
                <ul className="space-y-2 border-t border-white/10 pt-3">
                  {auditResult.executedSteps.map((step, i) => (
                    <li key={i} className="text-sm text-[#A1A1AA]">
                      <span className="font-mono text-xs text-[#D4AF37]">0{i + 1}.</span> {step}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4-Pillar User Safety & Zero-Error Verification Architecture */}
      <section className="rounded-xl border border-emerald-400/30 bg-[#0F172A] p-7 md:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>User Safety &amp; Zero-Error Architecture</span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              4-Pillar Autonomous Safety Verification
            </h2>
          </div>
          <span className="font-mono text-xs text-emerald-300">Active Across All 12 Routes</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              id: 'sanitization' as const,
              title: 'Prompt & Link Hygiene',
              metric: '100% Sanitized',
              detail: 'Strips unsafe payloads, filters AI output against HarmBlock rules, and verifies every external link uses HTTPS.',
              Icon: ShieldCheck,
            },
            {
              id: 'biometric' as const,
              title: 'Universal Biometric Lock',
              metric: 'FIDO2 / WebAuthn',
              detail: 'Supports Android sensors, Apple Touch/Face ID, Windows Hello, and hardware passkeys.',
              Icon: Fingerprint,
            },
            {
              id: 'vault' as const,
              title: 'Secret & Token Redaction',
              metric: 'Zero Leaks',
              detail: 'Automatic redaction of API credentials, Bearer headers, and private owner recovery tokens.',
              Icon: Lock,
            },
            {
              id: 'continuous' as const,
              title: '24/7 Edge Integrity',
              metric: '0.0000% Drift',
              detail: 'Tamper-evident SHA-256 chain checks and instant Ask OMNI CORE self-healing sweeps.',
              Icon: CheckCircle2,
            },
          ].map((pillar) => {
            const PillarIcon = pillar.Icon;
            const selected = activeSafetyPillar === pillar.id;
            return (
              <motion.button
                key={pillar.id}
                type="button"
                onClick={() => setActiveSafetyPillar(pillar.id)}
                whileHover={{ y: -2 }}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  selected
                    ? 'border-emerald-400 bg-emerald-500/15'
                    : 'border-white/10 bg-[#09090B] hover:border-emerald-400/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <PillarIcon className="h-4 w-4 text-emerald-400" />
                  <span className="font-mono text-[10px] font-semibold text-emerald-300">
                    {pillar.metric}
                  </span>
                </div>
                <p className="mt-2 font-display text-sm font-semibold text-white">{pillar.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{pillar.detail}</p>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Model Calibration & Anomaly Sensitivity Sandbox */}
      <section className="rounded-xl border border-white/10 bg-[#111114] p-7 md:p-9 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
              <Sliders className="h-3.5 w-3.5" />
              <span>Interactive Forecasting Calibration</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
              Model Calibration &amp; Anomaly Sensitivity Sandbox
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Balanced Enterprise', horizon: 14, sigma: 2.4, volume: 25000 },
              { label: 'Zero-Leakage Treasury', horizon: 21, sigma: 3.2, volume: 60000 },
              { label: 'High-Velocity Logistics', horizon: 7, sigma: 1.9, volume: 42000 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setHorizonDays(preset.horizon);
                  setSigmaThreshold(preset.sigma);
                  setBatchVolume(preset.volume);
                }}
                className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap shrink-0"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="lab-horizon" className="font-medium text-[#A1A1AA]">
                  Predictive Lead Horizon
                </label>
                <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">{horizonDays} Days</span>
              </div>
              <input
                id="lab-horizon"
                type="range"
                min={7}
                max={30}
                step={1}
                value={horizonDays}
                onChange={(e) => setHorizonDays(Number(e.target.value))}
                className="mt-2 w-full accent-[#D4AF37]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="lab-sigma" className="font-medium text-[#A1A1AA]">
                  Anomaly Threshold Sensitivity
                </label>
                <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">{sigmaThreshold.toFixed(1)}σ</span>
              </div>
              <input
                id="lab-sigma"
                type="range"
                min={1.5}
                max={4.0}
                step={0.1}
                value={sigmaThreshold}
                onChange={(e) => setSigmaThreshold(Number(e.target.value))}
                className="mt-2 w-full accent-[#D4AF37]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="lab-volume" className="font-medium text-[#A1A1AA]">
                  Batch Ingestion Volume
                </label>
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  {batchVolume.toLocaleString()} rows
                </span>
              </div>
              <input
                id="lab-volume"
                type="range"
                min={1000}
                max={100000}
                step={1000}
                value={batchVolume}
                onChange={(e) => setBatchVolume(Number(e.target.value))}
                className="mt-2 w-full accent-[#D4AF37]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#09090B] p-4">
              <div>
                <p className="text-[11px] text-[#71717A]">Estimated Precision</p>
                <p className="mt-0.5 font-mono text-lg font-bold text-[#D4AF37] tabular-nums">
                  {calibrationMetrics.precision}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#71717A]">False-Positive Rate</p>
                <p className="mt-0.5 font-mono text-lg font-bold text-emerald-400 tabular-nums">
                  {calibrationMetrics.falsePositiveRate}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#71717A]">Compute Latency</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#FAFAFA] tabular-nums">
                  {calibrationMetrics.computeLatencyMs} ms
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#71717A]">Prevented Leakage</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#FAFAFA] tabular-nums">
                  ${calibrationMetrics.preventedLeakageUsd.toLocaleString()}/mo
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#09090B] p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                <Activity className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>OMNI Predictive Stability vs. Reactive BI Baseline</span>
              </div>
              <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">
                Recall {calibrationMetrics.recall}% · {horizonDays}d window
              </span>
            </div>

            <div className="my-4 rounded-lg border border-white/10 bg-[#111114] p-4">
              <svg viewBox="0 0 460 140" className="h-40 w-full overflow-visible" role="img" aria-label="OMNI anomaly sensitivity curve">
                <line x1="16" y1="35" x2="444" y2="35" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
                <line x1="16" y1="75" x2="444" y2="75" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
                <line x1="16" y1="115" x2="444" y2="115" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />

                <motion.path
                  d={calibrationMetrics.baselinePath}
                  fill="none"
                  stroke="#71717A"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                  initial={false}
                  animate={{ d: calibrationMetrics.baselinePath }}
                  transition={{ duration: 0.35 }}
                />
                <motion.path
                  d={calibrationMetrics.precisionPath}
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  initial={false}
                  animate={{ d: calibrationMetrics.precisionPath }}
                  transition={{ duration: 0.35 }}
                />
              </svg>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#A1A1AA]">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-[#D4AF37]" />
                    OMNI Calibrated Signal ({calibrationMetrics.precision}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 border-t border-dashed border-[#71717A]" />
                    Unassisted Legacy BI
                  </span>
                </div>
                <span className="font-mono text-[#D4AF37] tabular-nums">σ = {sigmaThreshold.toFixed(1)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#A1A1AA]">
                <Cpu className="h-3.5 w-3.5 text-[#D4AF37]" />
                Verified zero-drift calibration across {batchVolume.toLocaleString()} live operational records.
              </span>
              <button
                type="button"
                onClick={() => onNavigate('omni-core')}
                className="font-semibold text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
              >
                Open OMNI CORE →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 10-Slide Investor Pitch Deck */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
              <Presentation className="h-4 w-4" />
              <span>Interactive Investor Deck</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
              SMARTFORX INTELLIGENT · C.E.O THE FOUNDER · 10-Slide Seed Briefing
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setAutoPlayDeck((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                autoPlayDeck
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                  : 'border-white/15 bg-[#111114] text-[#D4AF37] hover:border-[#D4AF37]'
              }`}
            >
              {autoPlayDeck ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {autoPlayDeck ? 'Pause Deck Tour' : 'Auto-Play Deck'}
            </button>
            <button
              type="button"
              onClick={() => setShowNotes((prev) => !prev)}
              className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-[#D4D4D8] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
            >
              {showNotes ? 'Hide Speaker Notes' : 'Show Speaker Notes'}
            </button>
            <button
              type="button"
              onClick={handleExportDeckBrief}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export Full Deck
            </button>
          </div>
        </div>

        {/* Compact Topic Quick-Jump Strip */}
        <div className="flex flex-wrap gap-2">
          {[
            { idx: 0, label: '01 Vision' },
            { idx: 2, label: '03 OMNI CORE' },
            { idx: 4, label: '05 TAM $12T' },
            { idx: 7, label: '08 Impact' },
            { idx: 9, label: '10 $10M Ask' },
          ].map((jump) => (
            <button
              key={jump.label}
              type="button"
              onClick={() => setSlideIndex(jump.idx)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                slideIndex === jump.idx
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37] font-semibold'
                  : 'border-white/10 bg-[#111114] text-[#A1A1AA] hover:border-[#D4AF37]/40 hover:text-[#FAFAFA]'
              }`}
            >
              {jump.label}
            </button>
          ))}
        </div>

        {/* Slide Viewport */}
        <div className="rounded-xl border border-white/10 bg-[#111114] p-7 md:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
              Slide {activeSlide.number} / 10
            </span>
            {activeSlide.highlightStat && (
              <span className="font-mono text-xs font-semibold text-[#FAFAFA]">
                {activeSlide.highlightStat}
              </span>
            )}
          </div>

          <motion.div
            key={activeSlide.number}
            initial={{ opacity: 0.65, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid items-center gap-8 py-8 lg:grid-cols-12"
          >
              <div className="lg:col-span-7">
                <h3 className="font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
                  {activeSlide.title}
                </h3>
                <p className="mt-2 text-base text-[#D4AF37]">{activeSlide.subtitle}</p>

                <ul className="mt-6 space-y-3">
                  {activeSlide.points.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-[#E4E4D7]">
                      <span className="mt-0.5 font-mono text-xs text-[#D4AF37] tabular-nums">0{idx + 1}</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5">
                <AnimatedImage
                  src={activeSlideVisual.src}
                  alt={`${activeSlide.title} visual stage`}
                  loading="lazy"
                  variant={activeSlideVisual.variant}
                  overlayMode={activeSlideVisual.overlayMode}
                  showMotionToggle
                  containerClassName="min-h-[240px] rounded-xl border border-white/10"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/20 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <p className="font-mono text-[11px] font-medium text-[#D4AF37]">{activeSlideVisual.label}</p>
                    {activeSlide.highlightStat && (
                      <p className="mt-0.5 text-sm font-semibold text-[#FAFAFA]">{activeSlide.highlightStat}</p>
                    )}
                  </div>
                </AnimatedImage>
              </div>
            </motion.div>

          {showNotes && (
            <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
              <p className="text-xs font-medium text-[#71717A]">CEO Speaker Note</p>
              <p className="mt-1 text-sm text-[#D4D4D8]">{activeSlide.speakerNote}</p>
            </div>
          )}

          {/* Slide Navigation Controls */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => setSlideIndex((i) => (i - 1 + PITCH_SLIDES.length) % PITCH_SLIDES.length)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              {PITCH_SLIDES.map((s, idx) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Go to slide ${s.number}`}
                  className={`h-8 w-8 rounded-md font-mono text-xs font-medium transition-colors tabular-nums ${
                    idx === slideIndex
                      ? 'bg-[#D4AF37] text-[#09090B]'
                      : 'border border-white/10 text-[#A1A1AA] hover:border-[#D4AF37]/50 hover:text-[#FAFAFA]'
                  }`}
                >
                  {s.number}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSlideIndex((i) => (i + 1) % PITCH_SLIDES.length)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Research Publications */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
              <BookOpen className="h-4 w-4" />
              <span>Published Architecture Notes</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">Research Papers</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('demo')}
            className="text-sm font-medium text-[#D4AF37] hover:underline whitespace-nowrap"
          >
            Request Full Whitepapers
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {RESEARCH_PAPERS.map((paper, idx) => {
            const visual = PAPER_VISUALS[paper.id] ?? PAPER_VISUALS['paper-1'];
            return (
              <motion.div
                key={paper.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.06 }}
                whileHover={{ y: -3 }}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#111114] transition-colors hover:border-[#D4AF37]/40"
              >
                <div>
                  <AnimatedImage
                    src={visual.src}
                    alt={`${paper.title} architecture visual`}
                    loading="lazy"
                    variant={visual.variant}
                    overlayMode={visual.overlayMode}
                    containerClassName="aspect-[16/9] border-b border-white/10"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/25 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-5 pb-3 text-[11px] font-mono text-[#D4AF37]">
                      <span>{paper.date}</span>
                      <span>{paper.readTime}</span>
                    </div>
                  </AnimatedImage>

                  <div className="p-6 pb-0">
                    <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">{paper.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">{paper.abstract}</p>
                  </div>
                </div>
                <div className="p-6 pt-5">
                  <button
                    type="button"
                    onClick={() =>
                      downloadExecutiveBriefingHtml({
                        title: paper.title,
                        organization: 'SMARTFORX Intelligence Lab',
                        subtitle: `${paper.date} · ${paper.readTime}`,
                        metrics: [
                          { label: 'Target Uptime', value: '100.000%' },
                          { label: 'Prediction Horizon', value: '14 Days' },
                          { label: 'Error Threshold', value: '0.0000%' },
                        ],
                        sections: [
                          { heading: 'Executive Abstract', body: paper.abstract },
                          {
                            heading: 'Implementation Summary',
                            body: 'Organizations deploy OMNI CORE in three stages: ingest historical CSV/ERP baselines, enforce tamper-evident audit logging, and activate automated WhatsApp/email escalations for events crossing risk threshold 80%.',
                          },
                        ],
                        filename: `${paper.id}-brief.html`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Brief
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      <GlobalEquipmentTechGrid
        variant="full"
        onNavigate={onNavigate}
        heading="Live R&D Equipment Mesh & International Hardware Fleet"
        subheading="Execute live calibration diagnostics across cryogenic quantum cores, automated robotics bays, clinical spectrometers, and energy microgrids."
      />
    </div>
  );
}
