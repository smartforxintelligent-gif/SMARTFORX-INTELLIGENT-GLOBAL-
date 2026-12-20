import { useRef, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Download,
  Fingerprint,
  Layers,
  Loader2,
  Lock,
  Play,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS, INDUSTRIES, SOLUTIONS } from '../data/smartforxData';
import type { AppRoute, CurrencyCode } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { downloadCsvFile } from '../utils/qrAndExport';
import { useSiteContent } from '../utils/siteContentConfig';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';

const INDUSTRY_PREVIEW_MAP: Record<string, { src: string; variant: AnimatedImageVariant }> = {
  healthcare: { src: ASSETS.biotechDiagnosticsRig, variant: 'panRight' },
  finance: { src: ASSETS.treasuryMatrix, variant: 'orbitPulse' },
  logistics: { src: ASSETS.logisticsCorridor, variant: 'horizonSweep' },
  energy: { src: ASSETS.energyFusionMicrogrid, variant: 'auroraDrift' },
  agriculture: { src: ASSETS.sectorAgriSupply, variant: 'panLeft' },
  diplomacy: { src: ASSETS.diplomaticSummitHall, variant: 'float' },
  telecom: { src: ASSETS.aerospaceDroneDepot, variant: 'prismBreathe' },
};

interface SolutionsViewProps {
  onNavigate: (route: AppRoute) => void;
}

interface ModuleRunResult {
  module: string;
  diagnosis: string;
  executedSteps: string[];
  projectedImpact: string;
}

const KES_RATE = 130;

const SOLUTION_VISUALS: {
  image: string;
  alt: string;
  variant: AnimatedImageVariant;
  overlayMode: AnimatedOverlayMode;
}[] = [
  { image: ASSETS.omniQuantumCore, alt: 'OMNI CORE Quantum Cryogenic Compute Array', variant: 'orbitPulse', overlayMode: 'opticScan' },
  { image: ASSETS.roboticsAutomationBay, alt: 'Autonomous 6-Axis Precision Robotics Bay', variant: 'kenBurns', overlayMode: 'telemetryGrid' },
  { image: ASSETS.globalCampus, alt: 'Cross-corridor global operations hub', variant: 'horizonSweep', overlayMode: 'meridianArc' },
  { image: ASSETS.energyFusionMicrogrid, alt: 'Sovereign Fusion & Megawatt Microgrid Substation', variant: 'panLeft', overlayMode: 'vaultRadar' },
  { image: ASSETS.tactileHoloWorkstation, alt: 'Tactile Holographic Executive Engineering Console', variant: 'panRight', overlayMode: 'specular' },
  { image: ASSETS.solutionsMonolith, alt: 'Autonomous modular operations monolith', variant: 'prismBreathe', overlayMode: 'opticScan' },
];

const ARCHITECTURE_DEPT_COMPARISONS = [
  {
    id: 'finance',
    label: 'Finance & Treasury',
    summary: 'Eliminates manual ledger reconciliation across bank feeds, M-Pesa settlement rails, and supplier disbursements.',
    metrics: [
      { kpi: 'Manual Latency', legacy: '72 hrs / close', omni: '0.4 sec real-time' },
      { kpi: 'Audit Coverage', legacy: '8% spot sample', omni: '100% continuous' },
      { kpi: 'Monthly Leakage', legacy: '4.2% variance', omni: '0.000% verified' },
      { kpi: 'Resolution Speed', legacy: '5 business days', omni: 'Under 9 minutes' },
    ],
  },
  {
    id: 'pharmacy',
    label: 'Clinical Pharmacy',
    summary: 'Synchronizes cold-chain batch expiries, antibiotic buffers, and distributor restock triggers across clinics.',
    metrics: [
      { kpi: 'Manual Latency', legacy: '48 hrs stock sheet', omni: '14-day pre-alert' },
      { kpi: 'Audit Coverage', legacy: 'Weekly manual count', omni: '100% batch telemetry' },
      { kpi: 'Monthly Leakage', legacy: '6.8% cold spoilage', omni: '0.12% protected' },
      { kpi: 'Resolution Speed', legacy: '36 hrs dispatch', omni: '18 min auto-reroute' },
    ],
  },
  {
    id: 'logistics',
    label: 'Port Logistics',
    summary: 'Tracks customs clearance bottlenecks, fleet idle time, and freight demurrage penalties across corridors.',
    metrics: [
      { kpi: 'Manual Latency', legacy: '24 hrs manifest check', omni: 'Instant gate sync' },
      { kpi: 'Audit Coverage', legacy: '12% container audit', omni: '100% corridor trace' },
      { kpi: 'Monthly Leakage', legacy: '$48k demurrage avg', omni: 'Under $1.2k/mo' },
      { kpi: 'Resolution Speed', legacy: '18 hrs reroute', omni: '6 min SLA dispatch' },
    ],
  },
  {
    id: 'ministries',
    label: 'County Ministries',
    summary: 'Unifies procurement tenders, grant disbursements, and multi-department budget compliance into one glass pane.',
    metrics: [
      { kpi: 'Manual Latency', legacy: '21 days quarterly', omni: 'Live daily dossier' },
      { kpi: 'Audit Coverage', legacy: 'Annual retrospective', omni: '100% pre-payout gate' },
      { kpi: 'Monthly Leakage', legacy: '9.4% unverified', omni: '0.000% reconciled' },
      { kpi: 'Resolution Speed', legacy: '14 days escalation', omni: '22 min SLA routing' },
    ],
  },
] as const;

export default function SolutionsView({ onNavigate }: SolutionsViewProps) {
  const siteContent = useSiteContent();
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [selectedIndustryId, setSelectedIndustryId] = useState<string>(INDUSTRIES[0].id);
  const [monthlyEvents, setMonthlyEvents] = useState<number>(12);

  const [activeModuleTitle, setActiveModuleTitle] = useState<string>(SOLUTIONS[0].title);
  const [moduleContext, setModuleContext] = useState<string>(
    'Regional hospital network experiencing manual invoice delays and monthly supply chain variance.',
  );
  const [moduleLoading, setModuleLoading] = useState(false);
  const [moduleError, setModuleError] = useState<string | null>(null);
  const [moduleResult, setModuleResult] = useState<ModuleRunResult | null>(null);
  const [archDeptId, setArchDeptId] = useState<string>(ARCHITECTURE_DEPT_COMPARISONS[0].id);
  const diagnosticRef = useRef<HTMLElement | null>(null);

  const activeArchDept =
    ARCHITECTURE_DEPT_COMPARISONS.find((d) => d.id === archDeptId) ?? ARCHITECTURE_DEPT_COMPARISONS[0];

  const selectedIndustry = INDUSTRIES.find((item) => item.id === selectedIndustryId) ?? INDUSTRIES[0];
  const unitValueUsd = Math.round(selectedIndustry.avgMonthlySavingsUsd / 10);
  const annualSavingsUsd = monthlyEvents * unitValueUsd * 12;
  const licenseCostUsd = 1400 * 12;
  const netRoiPct = Math.round(((annualSavingsUsd - licenseCostUsd) / licenseCostUsd) * 100);
  const paybackMonths = annualSavingsUsd > 0 ? (licenseCostUsd / annualSavingsUsd) * 12 : 0;

  const formatMoney = (usd: number) => {
    if (currency === 'KES') {
      return `KSh ${(usd * KES_RATE).toLocaleString()}`;
    }
    return `$${usd.toLocaleString()}`;
  };

  const handleRunModule = async (title: string, shouldScroll = false) => {
    setActiveModuleTitle(title);
    setModuleLoading(true);
    setModuleError(null);
    if (shouldScroll) {
      diagnosticRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    try {
      const res = await fetch('/api/omni/module', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ moduleName: title, contextInput: moduleContext }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to execute OMNI CORE module.');
      }
      setModuleResult(data as ModuleRunResult);
    } catch (err) {
      setModuleError(err instanceof Error ? err.message : 'Unable to execute module.');
    } finally {
      setModuleLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 space-y-20">
      {/* Header */}
      <section>
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
              Solutions Architecture
            </p>
            <h1
              className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] leading-[1.1] text-[#FAFAFA] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              {siteContent.solutionsTitle}
            </h1>
            <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#94A3B8]">
              {siteContent.solutionsSubtitle}
            </p>
            <div className="mt-7">
              <button
                type="button"
                onClick={() => onNavigate('demo')}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#06070B] shadow-[0_10px_28px_-10px_rgba(212,175,55,0.65)] transition-all hover:bg-[#E5C65C] active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                Schedule Architecture Review
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <AnimatedImage
              src={ASSETS.commandSuite}
              alt="SMARTFORX INTELLIGENT · C.E.O THE FOUNDER autonomous command suite"
              loading="eager"
              variant="panRight"
              overlayMode="opticScan"
              containerClassName="h-full min-h-[260px] rounded-2xl border border-white/[0.1] shadow-[0_28px_72px_-24px_rgba(0,0,0,0.88)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070B]/90 via-transparent to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FCD34D]">
                  Six Autonomous Core Suites
                </p>
                <p className="mt-1 text-sm text-[#E4E4E7]">Click any module below to test live diagnostics.</p>
              </div>
            </AnimatedImage>
          </div>
        </div>

        {/* 6 Core Solutions */}
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SOLUTIONS.map((sol, idx) => {
            const visual = SOLUTION_VISUALS[idx % SOLUTION_VISUALS.length];
            return (
              <motion.div
                key={sol.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#080A11]/82 backdrop-blur-xl transition-all duration-200 hover:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] ${
                  activeModuleTitle === sol.title
                    ? 'border-[#D4AF37]/60 shadow-[inset_0_1px_0_rgba(252,211,77,0.18)]'
                    : 'border-white/[0.08] hover:border-[#D4AF37]/40'
                }`}
              >
                <div>
                  <AnimatedImage
                    src={visual.image}
                    alt={visual.alt}
                    loading="lazy"
                    variant={visual.variant}
                    overlayMode={visual.overlayMode}
                    containerClassName="aspect-[16/9] w-full border-b border-white/[0.08]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-3 left-4 font-mono text-xs font-semibold text-[#D4AF37]">
                      {sol.index}
                    </span>
                  </AnimatedImage>

                  <div className="p-6">
                    <h2 className="font-display text-xl font-semibold text-[#FAFAFA]">{sol.title}</h2>

                    <div className="mt-4 space-y-3 text-sm">
                      <div>
                        <p className="text-xs font-medium text-[#71717A]">Operational Bottleneck</p>
                        <p className="mt-0.5 text-[#A1A1AA]">{sol.problem}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#71717A]">OMNI CORE Mechanism</p>
                        <p className="mt-0.5 text-[#D4D4D8]">{sol.mechanism}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#D4AF37]">Measured Outcome</p>
                        <p className="mt-0.5 font-medium text-[#FAFAFA]">{sol.outcome}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <button
                    type="button"
                    onClick={() => handleRunModule(sol.title, true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Run Live Module
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Autonomous System Monolith & Before-vs-After Architecture Comparator */}
      <section className="grid overflow-hidden rounded-xl border border-[#D4AF37]/30 bg-[#111114] lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AnimatedImage
            src={ASSETS.solutionsAutomationEngine}
            alt="SMARTFORX Autonomous System Monolith unified infrastructure automation engine"
            loading="lazy"
            variant="auroraDrift"
            overlayMode="quantumMesh"
            showMotionToggle
            containerClassName="h-full min-h-[260px] w-full"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/30 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-6">
              <p className="font-mono text-xs text-[#D4AF37]">Unified Infrastructure Stack</p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
                Autonomous System Monolith
              </h2>
            </div>
          </AnimatedImage>
        </div>

        <div className="flex flex-col justify-between gap-6 p-7 lg:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
                <Layers className="h-4 w-4" />
                <span>Before vs. After Architecture Comparator</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {ARCHITECTURE_DEPT_COMPARISONS.map((dept) => (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => setArchDeptId(dept.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      archDeptId === dept.id
                        ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                        : 'border border-white/15 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {dept.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    downloadCsvFile(
                      `smartforx-architecture-${activeArchDept.id}.csv`,
                      ['Department', 'Operational KPI', 'Legacy Manual ERP', 'With OMNI CORE'],
                      activeArchDept.metrics.map((m) => [activeArchDept.label, m.kpi, m.legacy, m.omni]),
                      { title: `Solutions Architecture · ${activeArchDept.label}`, sourceRoute: 'solutions' },
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-2.5 py-1.5 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
              </div>
            </div>

            <p className="text-sm text-[#D4D4D8]">{activeArchDept.summary}</p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#09090B]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 font-mono text-[11px] text-[#71717A]">
                  <th className="px-4 py-2.5 font-medium">Operational KPI</th>
                  <th className="px-4 py-2.5 font-medium">Legacy Manual ERP</th>
                  <th className="px-4 py-2.5 font-medium text-[#D4AF37]">With OMNI CORE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 font-mono tabular-nums">
                {activeArchDept.metrics.map((row) => (
                  <tr key={row.kpi}>
                    <td className="px-4 py-2.5 font-sans font-medium text-[#FAFAFA]">{row.kpi}</td>
                    <td className="px-4 py-2.5 text-[#A1A1AA]">{row.legacy}</td>
                    <td className="px-4 py-2.5 font-semibold text-emerald-400">{row.omni}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Interactive Module Runner Output */}
      <section ref={diagnosticRef} id="omni-module-diagnostic" className="rounded-xl border border-white/10 bg-[#111114] p-7">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">Live OMNI CORE Diagnostic</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#FAFAFA]">
              Test Any Solution Against Your Context
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {SOLUTIONS.slice(0, 3).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleRunModule(s.title)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeModuleTitle === s.title
                    ? 'bg-[#D4AF37] text-[#09090B]'
                    : 'border border-white/15 text-[#D4D4D8] hover:border-[#D4AF37]'
                }`}
              >
                {s.title}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <label htmlFor="module-context" className="block text-xs font-medium text-[#A1A1AA]">
              Organization &amp; Operational Context
            </label>
            <textarea
              id="module-context"
              rows={4}
              value={moduleContext}
              onChange={(e) => setModuleContext(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/15 bg-[#09090B] p-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              placeholder="Describe your operational workflow, department, or bottleneck..."
            />
            <button
              type="button"
              disabled={moduleLoading}
              onClick={() => handleRunModule(activeModuleTitle)}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
            >
              {moduleLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Executing {activeModuleTitle}...
                </>
              ) : (
                `Execute ${activeModuleTitle}`
              )}
            </button>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#09090B] p-5 lg:col-span-7">
            {moduleError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
                {moduleError}
              </div>
            )}
            {!moduleError && !moduleResult && !moduleLoading && (
              <div className="flex h-full min-h-[150px] flex-col justify-center text-sm text-[#A1A1AA]">
                Select any solution card above or edit your operational context and click Execute to run a live Gemini-powered diagnostic.
              </div>
            )}
            {moduleLoading && (
              <div className="space-y-3 py-4">
                <div className="h-4 w-2/3 rounded bg-white/10" />
                <div className="h-3 w-full rounded bg-white/5" />
                <div className="h-3 w-5/6 rounded bg-white/5" />
              </div>
            )}
            {moduleResult && !moduleLoading && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-[#D4AF37]">{moduleResult.module}</h3>
                  <span className="font-mono text-xs text-[#A1A1AA]">{moduleResult.projectedImpact}</span>
                </div>
                <p className="text-sm leading-relaxed text-[#E4E4D7]">{moduleResult.diagnosis}</p>
                <ul className="space-y-2 border-t border-white/10 pt-3">
                  {moduleResult.executedSteps.map((step, idx) => (
                    <li key={idx} className="text-sm text-[#A1A1AA]">
                      <span className="font-mono text-xs text-[#D4AF37]">0{idx + 1}.</span> {step}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ROI Calculator + Enterprise Licensing */}
      <section className="grid gap-10 lg:grid-cols-12">
        {/* ROI Calculator */}
        <div className="rounded-xl border border-white/10 bg-[#111114] p-7 lg:col-span-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
              <Calculator className="h-4 w-4" />
              <span>ROI Calculator</span>
            </div>
            <div className="inline-flex rounded-lg border border-white/15 bg-[#09090B] p-1">
              {(['USD', 'KES'] as CurrencyCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setCurrency(code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    currency === code ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <label htmlFor="roi-industry" className="block text-xs font-medium text-[#A1A1AA]">
                Sector Vertical
              </label>
              <select
                id="roi-industry"
                value={selectedIndustryId}
                onChange={(e) => setSelectedIndustryId(e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind.id} value={ind.id}>
                    {ind.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-baseline justify-between text-xs">
                <label htmlFor="roi-slider" className="font-medium text-[#A1A1AA]">
                  Prevented Incidents / Month ({selectedIndustry.roiMetricLabel})
                </label>
                <span className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">{monthlyEvents}</span>
              </div>
              <input
                id="roi-slider"
                type="range"
                min={2}
                max={60}
                value={monthlyEvents}
                onChange={(e) => setMonthlyEvents(Number(e.target.value))}
                className="mt-3 w-full accent-[#D4AF37]"
              />
            </div>

            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
              <AnimatedImage
                key={selectedIndustry.id}
                src={(INDUSTRY_PREVIEW_MAP[selectedIndustry.id] ?? { src: ASSETS.solutionsMonolith }).src}
                alt={`${selectedIndustry.name} predictive corridor`}
                variant={(INDUSTRY_PREVIEW_MAP[selectedIndustry.id] ?? { variant: 'auroraDrift' }).variant}
                overlayMode="telemetryGrid"
                containerClassName="h-24 w-full"
              >
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/30 to-transparent" />
                <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#D4AF37]">{selectedIndustry.name}</span>
                  <span className="font-mono text-emerald-300">ROI Model Active</span>
                </div>
              </AnimatedImage>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-5">
              <div>
                <p className="text-xs text-[#A1A1AA]">Projected Annual Savings</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#FAFAFA] tabular-nums">
                  {formatMoney(annualSavingsUsd)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#A1A1AA]">Net Annual ROI</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums">
                  {netRoiPct.toLocaleString()}%
                </p>
              </div>
            </div>
            <p className="text-xs text-[#71717A] tabular-nums">
              Estimated payback period: {paybackMonths.toFixed(1)} months against a standard Lab License ({formatMoney(1400)}/mo).
            </p>
          </div>
        </div>

        {/* Licensing Tiers */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">Enterprise &amp; Government Licensing</h2>
            <span className="text-xs text-[#A1A1AA]">Annual contracts include 2 months complimentary</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              whileHover={{ y: -3 }}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-6"
            >
              <div>
                <p className="text-xs font-medium text-[#A1A1AA]">For Single Departments</p>
                <h3 className="mt-1 font-display text-lg font-semibold text-[#FAFAFA]">Lab License</h3>
                <p className="mt-3 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                  {formatMoney(1400)}
                  <span className="text-xs font-normal text-[#A1A1AA]">/mo</span>
                </p>
                <ul className="mt-4 space-y-2 text-xs text-[#D4D4D8]">
                  <li>1 dedicated OMNI CORE Lab workspace</li>
                  <li>Up to 5 team seats with audit trail</li>
                  <li>CSV predictor &amp; PDF briefings</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('demo')}
                className="mt-6 w-full rounded-lg border border-white/20 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
              >
                Start 14-Day Pilot
              </button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: 0.06 }}
              whileHover={{ y: -3 }}
              className="flex flex-col justify-between rounded-xl border border-[#D4AF37]/60 bg-[#111114] p-6"
            >
              <div>
                <p className="text-xs font-medium text-[#D4AF37]">For Counties &amp; Multi-Site Orgs</p>
                <h3 className="mt-1 font-display text-lg font-semibold text-[#FAFAFA]">Institutional Pack</h3>
                <p className="mt-3 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                  {formatMoney(28000)}
                  <span className="text-xs font-normal text-[#A1A1AA]">/mo</span>
                </p>
                <ul className="mt-4 space-y-2 text-xs text-[#D4D4D8]">
                  <li>20 isolated department Lab codes</li>
                  <li>Executive County &amp; Donor Command view</li>
                  <li>White-labeled monthly ROI briefings</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('demo')}
                className="mt-6 w-full rounded-lg bg-[#D4AF37] py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
              >
                Deploy Institutional Pack
              </button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: 0.12 }}
              whileHover={{ y: -3 }}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-6"
            >
              <div>
                <p className="text-xs font-medium text-[#A1A1AA]">For Ministries &amp; Global Corps</p>
                <h3 className="mt-1 font-display text-lg font-semibold text-[#FAFAFA]">Sovereign Enterprise</h3>
                <p className="mt-3 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                  {formatMoney(250000)}
                  <span className="text-xs font-normal text-[#A1A1AA]">/yr</span>
                </p>
                <ul className="mt-4 space-y-2 text-xs text-[#D4D4D8]">
                  <li>Unlimited regional Lab workspaces</li>
                  <li>Dedicated sovereign cloud or on-prem</li>
                  <li>24/7 embedded strategy engineers</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('demo')}
                className="mt-6 w-full rounded-lg border border-white/20 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
              >
                Contact Executive Desk
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Security, User Safety & Enterprise SLA Architecture */}
      <section className="rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-[#0F172A] via-[#111927] to-[#0E1820] p-7 md:p-9 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>Zero-Trust User Safety &amp; Continuity Guarantee</span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Enterprise Safety Shield &amp; 1-Click Deployment Readiness
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('demo')}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-emerald-300 whitespace-nowrap shrink-0"
          >
            <span>Open Launch &amp; Store Center</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: 'Universal Fingerprint Auth',
              detail: 'Native WebAuthn across Android, Apple Touch/Face ID, Windows Hello, and hardware passkeys.',
              badge: 'Hardware Biometric',
              Icon: Fingerprint,
            },
            {
              title: 'Safe AI Content Shield',
              detail: 'Active prompt sanitization, strict content safety thresholds, and automatic secret redaction.',
              badge: 'Real-Time Filter',
              Icon: ShieldCheck,
            },
            {
              title: '7-Layer Cyber Defense',
              detail: 'Signed cookies, rate limiting, endpoint quarantine, and tamper-evident SHA-256 audit chains.',
              badge: 'Continuous Audit',
              Icon: Lock,
            },
            {
              title: '24/7 Edge Continuity',
              detail: 'Instant local compute failover keeps Play Store, iOS, Desktop, and browser sessions alive.',
              badge: '100.000% Uptime',
              Icon: Zap,
            },
          ].map((pillar) => {
            const PillarIcon = pillar.Icon;
            return (
              <div
                key={pillar.title}
                className="rounded-xl border border-white/10 bg-[#09090B]/90 p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <PillarIcon className="h-4 w-4 text-emerald-400" />
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    {pillar.badge}
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-white">{pillar.title}</h3>
                <p className="text-xs leading-relaxed text-[#CBD5E1]">{pillar.detail}</p>
              </div>
            );
          })}
        </div>
      </section>

      <GlobalEquipmentTechGrid
        variant="compact"
        focusDomain="Quantum & AI Compute"
        onNavigate={onNavigate}
        heading="Enterprise Hardware & Quantum Automation Modules"
        subheading="Live compute clusters, robotic bays, and energy microgrids orchestrated directly by SMARTFORX Solutions across international corridors."
      />
    </div>
  );
}
