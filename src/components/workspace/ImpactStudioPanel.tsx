import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Layers, Play, Pause, RotateCcw, Sliders, TrendingUp } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ASSETS } from '../../data/smartforxData';
import type { CurrencyCode } from '../../types';
import { downloadExecutiveBriefingHtml } from '../../utils/qrAndExport';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from '../AnimatedImage';
import AnimatedNumber from '../AnimatedNumber';

interface StudioScene {
  id: string;
  title: string;
  domain: string;
  summary: string;
  image: string;
  alt: string;
  defaultVariant: AnimatedImageVariant;
  defaultOverlay: AnimatedOverlayMode;
  baselineErrorRatePct: number;
  automationMultiplier: number;
  monthlyVolumePreset: number;
  incidentCostPreset: number;
}

const STUDIO_SCENES: StudioScene[] = [
  {
    id: 'treasury-clearing',
    title: 'Global Treasury & Liquidity Clearing',
    domain: 'Banking · Multi-Currency Settlement',
    summary:
      'Checks cross-border payouts, vendor invoices, and liquidity balances continuously to eliminate duplicate transfers before funds leave.',
    image: ASSETS.autonomousTreasuryVault,
    alt: 'Obsidian and brushed brass global treasury clearing hall',
    defaultVariant: 'horizonSweep',
    defaultOverlay: 'meridianArc',
    baselineErrorRatePct: 2.8,
    automationMultiplier: 1.28,
    monthlyVolumePreset: 18500,
    incidentCostPreset: 940,
  },
  {
    id: 'maritime-corridor',
    title: 'Maritime Port & Smart Rail Corridor',
    domain: 'Shipping · Cold-Chain Customs',
    summary:
      'Coordinates container berths, rail transfers, and cold-storage tolerances with 14-day congestion alerts across coastal terminals.',
    image: ASSETS.maritimeAutonomousCorridor,
    alt: 'Automated maritime container port and electric rail corridor at dusk',
    defaultVariant: 'panRight',
    defaultOverlay: 'meridianArc',
    baselineErrorRatePct: 3.4,
    automationMultiplier: 1.35,
    monthlyVolumePreset: 12000,
    incidentCostPreset: 1450,
  },
  {
    id: 'renewable-microgrid',
    title: 'Clean Energy Microgrid Nexus',
    domain: 'Power · Solar Storage Dispatch',
    summary:
      'Balances solar generation, battery reserves, and industrial peak demand automatically so facilities maintain continuous power.',
    image: ASSETS.renewableGridNexus,
    alt: 'Solar array and matte charcoal battery storage microgrid campus',
    defaultVariant: 'prismBreathe',
    defaultOverlay: 'telemetryGrid',
    baselineErrorRatePct: 2.2,
    automationMultiplier: 1.24,
    monthlyVolumePreset: 9600,
    incidentCostPreset: 1120,
  },
  {
    id: 'executive-hardware',
    title: 'Executive AI Command Console',
    domain: 'C-Suite · Unified Operations Glass',
    summary:
      'Surfaces only verified high-impact exceptions to leadership with tamper-evident audit trails and automated daily executive digests.',
    image: ASSETS.executiveAiCommandDeck,
    alt: 'Brushed obsidian and anodized gold executive hardware workstation console',
    defaultVariant: 'orbitPulse',
    defaultOverlay: 'opticScan',
    baselineErrorRatePct: 2.5,
    automationMultiplier: 1.31,
    monthlyVolumePreset: 14200,
    incidentCostPreset: 780,
  },
  {
    id: 'diplomatic-summit',
    title: 'Diplomatic & Arbitration Summit Board',
    domain: 'Governance · Multi-Party Accords',
    summary:
      'Translates stalled supplier, union, or ministry negotiations into structured written agreements with clear compliance checkpoints.',
    image: ASSETS.diplomaticSummitHall,
    alt: 'Minimalist modern international arbitration and diplomatic summit room',
    defaultVariant: 'cinematicParallax',
    defaultOverlay: 'vaultRadar',
    baselineErrorRatePct: 3.1,
    automationMultiplier: 1.22,
    monthlyVolumePreset: 6400,
    incidentCostPreset: 1850,
  },
];

const MOTION_OPTIONS: { id: AnimatedImageVariant; label: string }[] = [
  { id: 'horizonSweep', label: 'Horizon Sweep' },
  { id: 'prismBreathe', label: 'Prism Breathe' },
  { id: 'orbitPulse', label: 'Orbit Pulse' },
  { id: 'cinematicParallax', label: 'Parallax Drift' },
  { id: 'kenBurns', label: 'Ken Burns' },
];

const OVERLAY_OPTIONS: { id: AnimatedOverlayMode; label: string }[] = [
  { id: 'meridianArc', label: 'Meridian Arcs' },
  { id: 'opticScan', label: 'Optic Scan' },
  { id: 'telemetryGrid', label: 'Coordinate Grid' },
  { id: 'vaultRadar', label: 'Vault Radar' },
  { id: 'specular', label: 'Clean Glass' },
];

export default function ImpactStudioPanel() {
  const prefersReducedMotion = useReducedMotion();
  const [activeSceneId, setActiveSceneId] = useState<string>(STUDIO_SCENES[0].id);
  const [motionVariant, setMotionVariant] = useState<AnimatedImageVariant>(STUDIO_SCENES[0].defaultVariant);
  const [overlayMode, setOverlayMode] = useState<AnimatedOverlayMode>(STUDIO_SCENES[0].defaultOverlay);
  const [autoCycle, setAutoCycle] = useState(false);

  const [monthlyRecords, setMonthlyRecords] = useState<number>(STUDIO_SCENES[0].monthlyVolumePreset);
  const [branchesCount, setBranchesCount] = useState<number>(12);
  const [manualHoursPerWeek, setManualHoursPerWeek] = useState<number>(28);
  const [avgIncidentCostUsd, setAvgIncidentCostUsd] = useState<number>(STUDIO_SCENES[0].incidentCostPreset);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [selectedMonth, setSelectedMonth] = useState<number>(12);

  const activeScene = useMemo(
    () => STUDIO_SCENES.find((s) => s.id === activeSceneId) ?? STUDIO_SCENES[0],
    [activeSceneId],
  );

  useEffect(() => {
    if (!autoCycle) return;
    const timer = window.setInterval(() => {
      setActiveSceneId((prev) => {
        const idx = STUDIO_SCENES.findIndex((s) => s.id === prev);
        const next = STUDIO_SCENES[(idx + 1) % STUDIO_SCENES.length];
        setMotionVariant(next.defaultVariant);
        setOverlayMode(next.defaultOverlay);
        setMonthlyRecords(next.monthlyVolumePreset);
        setAvgIncidentCostUsd(next.incidentCostPreset);
        return next.id;
      });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoCycle]);

  const handleSelectScene = (scene: StudioScene) => {
    setActiveSceneId(scene.id);
    setMotionVariant(scene.defaultVariant);
    setOverlayMode(scene.defaultOverlay);
    setMonthlyRecords(scene.monthlyVolumePreset);
    setAvgIncidentCostUsd(scene.incidentCostPreset);
  };

  const handleStepScene = (delta: -1 | 1) => {
    const idx = STUDIO_SCENES.findIndex((s) => s.id === activeSceneId);
    const next = STUDIO_SCENES[(idx + delta + STUDIO_SCENES.length) % STUDIO_SCENES.length];
    handleSelectScene(next);
  };

  const handleResetDefaults = () => {
    setMotionVariant(activeScene.defaultVariant);
    setOverlayMode(activeScene.defaultOverlay);
    setMonthlyRecords(activeScene.monthlyVolumePreset);
    setAvgIncidentCostUsd(activeScene.incidentCostPreset);
    setBranchesCount(12);
    setManualHoursPerWeek(28);
    setSelectedMonth(12);
  };

  // Compute realistic 12-month financial & operational impact trajectory
  const fxRate = currency === 'KES' ? 130 : 1;
  const currencyPrefix = currency === 'KES' ? 'KSh ' : '$';

  const projection = useMemo(() => {
    const monthlyBaselineLossUsd = Math.round(
      (monthlyRecords / 1000) * activeScene.baselineErrorRatePct * (avgIncidentCostUsd * 0.42) +
        branchesCount * 620 +
        manualHoursPerWeek * 4.3 * 48,
    );

    const monthlySavingsUsd = Math.round(monthlyBaselineLossUsd * 0.78 * activeScene.automationMultiplier);
    const annualSavingsUsd = monthlySavingsUsd * 12;
    const hoursSavedYear = Math.round(manualHoursPerWeek * 0.86 * 52);

    const months = Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      const ramp = Math.min(1, 0.35 + idx * 0.085);
      const unmitigatedCumUsd = monthlyBaselineLossUsd * m;
      const savedCumUsd = Math.round(monthlySavingsUsd * m * ramp);
      return {
        month: m,
        unmitigatedCumUsd,
        savedCumUsd,
      };
    });

    const maxVal = Math.max(...months.map((m) => Math.max(m.unmitigatedCumUsd, m.savedCumUsd)), 1);
    return {
      monthlyBaselineLossUsd,
      monthlySavingsUsd,
      annualSavingsUsd,
      hoursSavedYear,
      months,
      maxVal,
    };
  }, [activeScene, monthlyRecords, branchesCount, manualHoursPerWeek, avgIncidentCostUsd]);

  // SVG dual-curve paths
  const svgW = 560;
  const svgH = 190;
  const padX = 22;
  const padY = 18;

  const toXY = (monthIndex: number, val: number) => {
    const x = padX + (monthIndex / 11) * (svgW - padX * 2);
    const y = svgH - padY - (val / projection.maxVal) * (svgH - padY * 2);
    return { x, y };
  };

  const baselinePath = projection.months
    .map((m, idx) => {
      const pt = toXY(idx, m.unmitigatedCumUsd);
      return `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const savingsPath = projection.months
    .map((m, idx) => {
      const pt = toXY(idx, m.savedCumUsd);
      return `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const inspectedPoint = projection.months[selectedMonth - 1] ?? projection.months[11];

  const handleExportRoiBrief = () => {
    downloadExecutiveBriefingHtml({
      title: `ROI & Visual Impact Dossier — ${activeScene.title}`,
      organization: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
      subtitle: `${activeScene.domain} · ${branchesCount} Connected Branches · 12-Month Forecast`,
      metrics: [
        {
          label: 'Projected 12-Month Net Savings',
          value: `${currencyPrefix}${(projection.annualSavingsUsd * fxRate).toLocaleString()}`,
        },
        {
          label: 'Monthly Risk Loss Prevented',
          value: `${currencyPrefix}${(projection.monthlySavingsUsd * fxRate).toLocaleString()}`,
        },
        {
          label: 'Manual Hours Reclaimed / Year',
          value: `${projection.hoursSavedYear.toLocaleString()} hrs`,
        },
      ],
      sections: [
        {
          heading: 'Architecture Overview',
          body: `${activeScene.title}: ${activeScene.summary}`,
        },
        {
          heading: 'Simulation Parameters',
          body: `${monthlyRecords.toLocaleString()} monthly records checked across ${branchesCount} branches, ${manualHoursPerWeek} manual hours/week automated, average error cost ${currencyPrefix}${(avgIncidentCostUsd * fxRate).toLocaleString()}.`,
        },
      ],
      filename: `SMARTFORX-${activeScene.id}-ROI-Briefing.html`,
    });
  };

  return (
    <div className="space-y-8">
      {/* Top Split: Interactive Visual Stage + Motion Controls */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <motion.div
            key={`${activeScene.id}-${motionVariant}-${overlayMode}`}
            initial={{ opacity: 0.65 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]"
          >
              <AnimatedImage
                src={activeScene.image}
                alt={activeScene.alt}
                loading="eager"
                variant={motionVariant}
                overlayMode={overlayMode}
                containerClassName="aspect-[16/9] max-h-[360px] w-full"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6">
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">{activeScene.domain}</p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#FAFAFA] sm:text-2xl">
                      {activeScene.title}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous visual scene"
                      onClick={() => handleStepScene(-1)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#09090B]/80 text-[#FAFAFA] backdrop-blur-sm hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoCycle((prev) => !prev)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/20 bg-[#09090B]/80 px-3 text-xs font-medium text-[#FAFAFA] backdrop-blur-sm hover:border-[#D4AF37]"
                    >
                      {autoCycle ? <Pause className="h-3.5 w-3.5 text-[#D4AF37]" /> : <Play className="h-3.5 w-3.5 text-[#D4AF37]" />}
                      <span>{autoCycle ? 'Motion Active' : 'Preview Live'}</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Next visual scene"
                      onClick={() => handleStepScene(1)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#09090B]/80 text-[#FAFAFA] backdrop-blur-sm hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </AnimatedImage>
            </motion.div>

          {/* 5-Thumbnail Architectural Filmstrip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {STUDIO_SCENES.map((scene) => {
              const selected = scene.id === activeScene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => handleSelectScene(scene)}
                  className={`group overflow-hidden rounded-lg border text-left transition-colors ${
                    selected
                      ? 'border-[#D4AF37] bg-[#19160E]'
                      : 'border-white/10 bg-[#111114] hover:border-white/30'
                  }`}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#09090B]">
                    <img
                      src={scene.image}
                      alt={scene.alt}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="pointer-events-none h-full w-full select-none object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <p className={`truncate px-2.5 py-2 text-[11px] font-medium ${selected ? 'text-[#D4AF37]' : 'text-[#D4D4D8]'}`}>
                    {scene.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Animation & Overlay Studio Controls + Brief Export */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-5 space-y-5">
          <div className="space-y-4">
            <div>
              <p className="font-mono text-xs text-[#D4AF37]">Architecture Briefing</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#D4D4D8]">{activeScene.summary}</p>
            </div>

            <div className="border-t border-white/10 pt-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#A1A1AA]">
                <Layers className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Camera Motion Animation</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {MOTION_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMotionVariant(opt.id)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      motionVariant === opt.id
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                        : 'border-white/15 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-white/10 pt-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#A1A1AA]">
                <Sliders className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Live Telemetry Overlay Layer</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {OVERLAY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOverlayMode(opt.id)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      overlayMode === opt.id
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                        : 'border-white/15 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#71717A]">Estimated 12-Month Net Savings</p>
              <p className="font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                <AnimatedNumber value={projection.annualSavingsUsd * fxRate} prefix={currencyPrefix} duration={0.45} />
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportRoiBrief}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export ROI Report
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Split: Multi-Variable Sliders + 12-Month Dual-Curve Animated Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FAFAFA]">Adjust Your Operations Scale</h3>
              <p className="text-xs text-[#A1A1AA]">Move any slider to recalculate savings instantly.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDefaults}
                title="Reset sliders to scene baseline"
                className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2 py-1 text-[11px] text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
              <div className="inline-flex rounded-lg border border-white/15 bg-[#09090B] p-0.5">
                {(['USD', 'KES'] as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      currency === code ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="roi-records" className="text-[#A1A1AA]">Monthly Records Checked</label>
                <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">{monthlyRecords.toLocaleString()}</span>
              </div>
              <input
                id="roi-records"
                type="range"
                min={500}
                max={50000}
                step={500}
                value={monthlyRecords}
                onChange={(e) => setMonthlyRecords(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#D4AF37]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="roi-branches" className="text-[#A1A1AA]">Connected Branches / Depots</label>
                <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">{branchesCount} sites</span>
              </div>
              <input
                id="roi-branches"
                type="range"
                min={1}
                max={60}
                value={branchesCount}
                onChange={(e) => setBranchesCount(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#D4AF37]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="roi-hours" className="text-[#A1A1AA]">Manual Reconciliation Hours / Week</label>
                <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">{manualHoursPerWeek} hrs</span>
              </div>
              <input
                id="roi-hours"
                type="range"
                min={2}
                max={100}
                value={manualHoursPerWeek}
                onChange={(e) => setManualHoursPerWeek(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#D4AF37]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="roi-cost" className="text-[#A1A1AA]">Avg. Error or Delay Cost</label>
                <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">
                  {currencyPrefix}
                  {(avgIncidentCostUsd * fxRate).toLocaleString()}
                </span>
              </div>
              <input
                id="roi-cost"
                type="range"
                min={150}
                max={5000}
                step={50}
                value={avgIncidentCostUsd}
                onChange={(e) => setAvgIncidentCostUsd(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#D4AF37]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#D4AF37]" />
              <h3 className="font-display text-base font-semibold text-[#FAFAFA]">
                12-Month Cumulative Cost vs. Savings Curve
              </h3>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="text-red-300">Unmitigated Risk Loss</span>
              <span className="text-[#D4AF37] font-semibold">SMARTFORX Protected Savings</span>
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-44 overflow-visible">
              {[0.25, 0.5, 0.75, 1].map((step) => {
                const y = svgH - padY - step * (svgH - padY * 2);
                return (
                  <line
                    key={step}
                    x1={padX}
                    y1={y}
                    x2={svgW - padX}
                    y2={y}
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="3 4"
                  />
                );
              })}

              <motion.path
                key={`base-${activeScene.id}-${projection.maxVal}`}
                d={baselinePath}
                fill="none"
                stroke="#F87171"
                strokeOpacity="0.65"
                strokeWidth="2"
                strokeDasharray="5 4"
                initial={prefersReducedMotion ? undefined : { pathLength: 0.2, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
              />

              <motion.path
                key={`save-${activeScene.id}-${projection.maxVal}`}
                d={savingsPath}
                fill="none"
                stroke="#D4AF37"
                strokeWidth="2.8"
                strokeLinecap="round"
                initial={prefersReducedMotion ? undefined : { pathLength: 0.15, opacity: 0.5 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.85, ease: 'easeOut' }}
              />

              {projection.months.map((m, idx) => {
                const pt = toXY(idx, m.savedCumUsd);
                const active = m.month === selectedMonth;
                return (
                  <g
                    key={m.month}
                    onClick={() => setSelectedMonth(m.month)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={active ? 5.5 : 3.2}
                      fill={active ? '#FAFAFA' : '#D4AF37'}
                      stroke="#09090B"
                      strokeWidth="1.5"
                    />
                    <text
                      x={pt.x}
                      y={svgH - 2}
                      textAnchor="middle"
                      fill={active ? '#D4AF37' : '#71717A'}
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      M{m.month}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
            <div>
              <p className="text-xs text-[#71717A]">Month {selectedMonth} Saved</p>
              <p className="mt-1 font-mono text-lg font-bold text-[#D4AF37] tabular-nums">
                {currencyPrefix}
                {(inspectedPoint.savedCumUsd * fxRate).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Avoided Risk Exposure</p>
              <p className="mt-1 font-mono text-lg font-bold text-[#FAFAFA] tabular-nums">
                {currencyPrefix}
                {(inspectedPoint.unmitigatedCumUsd * fxRate).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Staff Hours Freed / Yr</p>
              <p className="mt-1 font-mono text-lg font-bold text-emerald-400 tabular-nums">
                {projection.hoursSavedYear.toLocaleString()} hrs
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
