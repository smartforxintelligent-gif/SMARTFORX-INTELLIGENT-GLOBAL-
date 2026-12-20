import { useState } from 'react';
import {
  Activity,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Flame,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS, INDUSTRIES } from '../../data/smartforxData';
import type { ScenarioSimulationResult } from '../../types';
import { getOperatorHeaders } from '../../utils/operatorHeaders';
import { runLocalCrisisSimulation } from '../../utils/omniCoreLocalCompute';
import { copyToClipboardSafely, downloadExecutiveBriefingHtml } from '../../utils/qrAndExport';
import AnimatedImage from '../AnimatedImage';
import AnimatedNumber from '../AnimatedNumber';

interface ScenarioWarRoomPanelProps {
  onAuditUpdated?: () => void;
}

const SHOCK_ARCHETYPES = [
  'FX Currency Shock (+25%)',
  'Cold-Chain Port Delay',
  'Pharmaceutical Supply Cut',
  'Fraud / Cyber Intrusion Surge',
  'Seasonal Demand Spike (+60%)',
  'Grid & Cold Storage Outage',
];

export default function ScenarioWarRoomPanel({ onAuditUpdated }: ScenarioWarRoomPanelProps) {
  const [organization, setOrganization] = useState('');
  const [sector, setSector] = useState('');
  const [sectorFocused, setSectorFocused] = useState(false);
  const [selectedShocks, setSelectedShocks] = useState<string[]>([
    'FX Currency Shock (+25%)',
    'Pharmaceutical Supply Cut',
  ]);
  const [severityPct, setSeverityPct] = useState(72);
  const [horizonDays, setHorizonDays] = useState(14);
  const [circuitBreakersEnabled, setCircuitBreakersEnabled] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scenarioHistory, setScenarioHistory] = useState<ScenarioSimulationResult[]>([]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [copiedPlaybook, setCopiedPlaybook] = useState(false);

  const result = scenarioHistory[historyIdx] ?? null;

  const toggleShock = (shock: string) => {
    setSelectedShocks((prev) =>
      prev.includes(shock) ? (prev.length > 1 ? prev.filter((s) => s !== shock) : prev) : [...prev, shock].slice(0, 6),
    );
  };

  const applyCrisisPreset = (shocks: string[], sev: number, hor: number) => {
    setSelectedShocks(shocks);
    setSeverityPct(sev);
    setHorizonDays(hor);
  };

  const handleRunSimulation = async () => {
    setLoading(true);
    setError(null);
    setHoveredIdx(null);
    const payload = {
      organization: organization.trim() || 'International',
      sector: sector || INDUSTRIES[0].name,
      shocks: selectedShocks,
      severityPct,
      horizonDays,
      circuitBreakersEnabled,
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const localSim = runLocalCrisisSimulation(payload);
      setScenarioHistory((prev) => [localSim, ...prev].slice(0, 8));
      setHistoryIdx(0);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/omni/scenario', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Crisis simulation failed.');
      }
      const nextSim = data as ScenarioSimulationResult;
      setScenarioHistory((prev) => [nextSim, ...prev].slice(0, 8));
      setHistoryIdx(0);
      onAuditUpdated?.();
    } catch (err) {
      if ((typeof navigator !== 'undefined' && !navigator.onLine) || err instanceof TypeError) {
        const localSim = runLocalCrisisSimulation(payload);
        setScenarioHistory((prev) => [localSim, ...prev].slice(0, 8));
        setHistoryIdx(0);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to execute war-room simulation.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyPlaybook = async () => {
    if (!result) return;
    const ok = await copyToClipboardSafely(
      `${result.sector} War-Room Stress Test (${result.resilienceScore}% Resilience)\n${result.executiveVerdict}\n\nPlaybook:\n${result.executivePlaybook.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
    );
    if (ok) {
      setCopiedPlaybook(true);
      setTimeout(() => setCopiedPlaybook(false), 2200);
    }
  };

  // Dual-line trajectory chart geometry
  const curve = result?.survivalCurve ?? [];
  const svgW = 580;
  const svgH = 210;
  const padX = 24;
  const padY = 22;

  const toPoint = (idx: number, value: number) => {
    const x =
      curve.length <= 1
        ? padX
        : padX + (idx / (curve.length - 1)) * (svgW - padX * 2);
    const clamped = Math.min(100, Math.max(0, value));
    const y = svgH - padY - (clamped / 100) * (svgH - padY * 2);
    return { x, y };
  };

  const baselinePath =
    curve.length > 0
      ? curve
          .map((pt, i) => {
            const { x, y } = toPoint(i, pt.baselineRisk);
            return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  const mitigatedPath =
    curve.length > 0
      ? curve
          .map((pt, i) => {
            const { x, y } = toPoint(i, pt.omniMitigatedRisk);
            return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  const activePoint = hoveredIdx !== null ? curve[hoveredIdx] : curve[curve.length - 1];

  return (
    <div className="space-y-8">
      {/* Complex Animated War-Room Hero Strip */}
      <div className="grid gap-6 overflow-hidden rounded-xl border border-white/10 bg-[#111114] lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AnimatedImage
            src={ASSETS.crisisWarRoom}
            alt="SMARTFORX executive crisis command war room with telemetry displays"
            variant="cinematicParallax"
            overlayMode="telemetryGrid"
            containerClassName="h-full min-h-[220px] w-full"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                Live War-Room Twin
              </p>
              <p className="mt-1 text-xs text-[#FAFAFA]">
                Compound Shock Trajectory &amp; Circuit-Breaker Simulation Engine
              </p>
            </div>
          </AnimatedImage>
        </div>

        <div className="flex flex-col justify-between gap-4 p-6 lg:col-span-7">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
              <Flame className="h-4 w-4" />
              <span>Multi-Shock Resilience Simulator</span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#FAFAFA]">
              Stress-Test Operations Against Compound Crises
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Combine simultaneous FX volatility, cold-chain disruptions, or security surges to contrast unmitigated baseline drift against OMNI CORE self-healing recovery trajectories.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
            <div>
              <p className="text-xs text-[#71717A]">Resilience Index</p>
              <p className="mt-0.5 font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                {result ? <AnimatedNumber value={result.resilienceScore} suffix="%" /> : 'Ready'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Exposure Avoided</p>
              <p className="mt-0.5 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums">
                {result ? <AnimatedNumber value={result.exposureAvoidedUsd} prefix="$" /> : '$0'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Active Shocks</p>
              <p className="mt-0.5 font-mono text-xl font-bold text-emerald-400 tabular-nums">
                {selectedShocks.length} Selected
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Shock Controls + Dual Trajectory Visuals */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-5 rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[#FAFAFA]">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#D4AF37]" />
              <span>1. Shock Parameters</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyCrisisPreset(['FX Currency Shock (+25%)', 'Cold-Chain Port Delay'], 82, 14)}
                className="rounded border border-white/15 bg-[#09090B] px-2 py-1 text-[10px] font-medium text-[#D4AF37] hover:border-[#D4AF37]"
              >
                FX + Port Preset
              </button>
              <button
                type="button"
                onClick={() => applyCrisisPreset(['Fraud / Cyber Intrusion Surge', 'Grid & Cold Storage Outage'], 90, 21)}
                className="rounded border border-white/15 bg-[#09090B] px-2 py-1 text-[10px] font-medium text-[#D4AF37] hover:border-[#D4AF37]"
              >
                Cyber + Grid Preset
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sim-org" className="block text-xs text-[#A1A1AA]">
                Organization
              </label>
              <input
                id="sim-org"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="International"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] placeholder:transition-opacity placeholder:duration-200 focus:placeholder:opacity-0 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="sim-sector" className="block text-xs text-[#A1A1AA]">
                Sector
              </label>
              <select
                id="sim-sector"
                value={sector}
                onFocus={() => setSectorFocused(true)}
                onBlur={() => setSectorFocused(false)}
                onChange={(e) => setSector(e.target.value)}
                className={`mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm transition-colors duration-200 focus:border-[#D4AF37] focus:outline-none ${
                  sector ? 'text-[#FAFAFA]' : sectorFocused ? 'text-transparent' : 'text-[#71717A]'
                }`}
              >
                <option value="" className="bg-[#09090B] text-[#71717A]">
                  {sectorFocused && !sector ? '' : 'Hospital'}
                </option>
                {INDUSTRIES.map((ind) => (
                  <option key={ind.id} value={ind.name} className="bg-[#09090B] text-[#FAFAFA]">
                    {ind.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#A1A1AA]">Compound Shock Vector (Select 1–6)</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {SHOCK_ARCHETYPES.map((shock) => {
                const active = selectedShocks.includes(shock);
                return (
                  <button
                    key={shock}
                    type="button"
                    onClick={() => toggleShock(shock)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAFAFA]'
                        : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-white/25'
                    }`}
                  >
                    {shock}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="sim-severity" className="text-[#A1A1AA]">
                Shock Intensity
              </label>
              <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">{severityPct}%</span>
            </div>
            <input
              id="sim-severity"
              type="range"
              min={10}
              max={100}
              value={severityPct}
              onChange={(e) => setSeverityPct(Number(e.target.value))}
              className="mt-2 w-full accent-[#D4AF37]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="sim-horizon" className="text-[#A1A1AA]">
                Recovery Horizon
              </label>
              <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">{horizonDays} Days</span>
            </div>
            <input
              id="sim-horizon"
              type="range"
              min={7}
              max={30}
              value={horizonDays}
              onChange={(e) => setHorizonDays(Number(e.target.value))}
              className="mt-2 w-full accent-[#D4AF37]"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-[#09090B] px-3.5 py-2.5 text-xs">
            <span className="font-medium text-[#FAFAFA]">Autonomous Circuit-Breakers</span>
            <input
              type="checkbox"
              checked={circuitBreakersEnabled}
              onChange={(e) => setCircuitBreakersEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#D4AF37]"
            />
          </label>

          <button
            type="button"
            disabled={loading}
            onClick={handleRunSimulation}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Simulating Compound Shocks...
              </>
            ) : (
              'Execute War-Room Simulation'
            )}
          </button>
        </div>

        {/* Visualization & Playbook Column */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-white/10 bg-[#111114] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-medium text-[#D4AF37]">2. Trajectory &amp; Containment Analysis</p>
                <h3 className="mt-0.5 font-display text-lg font-semibold text-[#FAFAFA]">
                  Baseline Spiral vs. OMNI Self-Healing Curve
                </h3>
              </div>

              {result && (
                <div className="flex flex-wrap items-center gap-2">
                  {scenarioHistory.length > 1 && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setHistoryIdx((i) => (i + 1) % scenarioHistory.length)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                        title="Previous Simulation Run"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Previous Run
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setHistoryIdx((i) => (i - 1 + scenarioHistory.length) % scenarioHistory.length)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                        title="Newer Simulation Run"
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyPlaybook}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    {copiedPlaybook ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedPlaybook ? 'Copied' : 'Copy Playbook'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadExecutiveBriefingHtml({
                        title: `War-Room Stress Test — ${result.sector}`,
                        organization: result.organization,
                        subtitle: `${result.shocks.join(' + ')} · Intensity ${result.severityPct}%`,
                        metrics: [
                          { label: 'Resilience Score', value: `${result.resilienceScore}%` },
                          { label: 'Exposure Avoided', value: `$${result.exposureAvoidedUsd.toLocaleString()}` },
                          { label: 'Circuit Breakers', value: result.circuitBreakersEnabled ? 'Active' : 'Passive' },
                        ],
                        sections: [
                          { heading: 'War-Room Verdict', body: result.executiveVerdict },
                          {
                            heading: 'Departmental Cascade Impacts',
                            body: result.cascadeImpacts
                              .map((c) => `${c.department}: Baseline -${c.baselineLossPct}% vs Mitigated -${c.mitigatedLossPct}% (${c.triggerRule})`)
                              .join('\n'),
                          },
                          {
                            heading: 'Prioritized Executive Playbook',
                            body: result.executivePlaybook.map((step, i) => `${i + 1}. ${step}`).join('\n'),
                          },
                        ],
                        filename: `${result.organization}-WarRoom-StressTest.html`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export War-Room Pack
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
                {error}
              </div>
            )}

            {!error && !result && !loading && (
              <div className="py-16 text-center text-sm text-[#A1A1AA]">
                Configure compound shocks on the left and execute <strong className="text-[#FAFAFA]">War-Room Simulation</strong> to compute your live survival curve and automated circuit breakers.
              </div>
            )}

            {loading && (
              <div className="space-y-4 py-12">
                <div className="h-44 w-full rounded-lg bg-white/5" />
                <div className="h-24 w-full rounded-lg bg-white/5" />
              </div>
            )}

            {result && !loading && (
              <div className="mt-5 space-y-6">
                <p className="text-sm leading-relaxed text-[#E4E4D7]">{result.executiveVerdict}</p>

                {/* Animated Dual-Line Comparison SVG Chart */}
                <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1.5 text-rose-400">
                        <span className="h-0.5 w-4 bg-rose-400" /> Unmitigated Drift
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#D4AF37]">
                        <span className="h-0.5 w-4 bg-[#D4AF37]" /> OMNI Mitigated
                      </span>
                    </div>
                    {activePoint && (
                      <div className="font-mono text-[11px] text-[#FAFAFA] tabular-nums">
                        {activePoint.dayLabel}:{' '}
                        <span className="text-rose-400">{activePoint.baselineRisk}%</span> vs{' '}
                        <span className="text-[#D4AF37]">{activePoint.omniMitigatedRisk}%</span>
                      </div>
                    )}
                  </div>

                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-52 w-full overflow-visible">
                    {[25, 50, 75].map((tick) => {
                      const y = svgH - padY - (tick / 100) * (svgH - padY * 2);
                      return (
                        <g key={tick}>
                          <line x1={padX} y1={y} x2={svgW - padX} y2={y} stroke="#27272A" strokeDasharray="4 4" />
                          <text x={2} y={y + 3} fill="#71717A" fontSize="9" fontFamily="monospace">
                            {tick}%
                          </text>
                        </g>
                      );
                    })}

                    <motion.path
                      d={baselinePath}
                      fill="none"
                      stroke="#FB7185"
                      strokeWidth="2.2"
                      strokeDasharray="5 4"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                    />

                    <motion.path
                      d={mitigatedPath}
                      fill="none"
                      stroke="#D4AF37"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                    />

                    {curve.map((pt, i) => {
                      const b = toPoint(i, pt.baselineRisk);
                      const m = toPoint(i, pt.omniMitigatedRisk);
                      const isHovered = hoveredIdx === i;
                      return (
                        <g
                          key={pt.dayLabel + i}
                          onMouseEnter={() => setHoveredIdx(i)}
                          onMouseLeave={() => setHoveredIdx(null)}
                          className="cursor-pointer"
                        >
                          {isHovered && (
                            <line
                              x1={m.x}
                              y1={padY}
                              x2={m.x}
                              y2={svgH - padY}
                              stroke="#D4AF37"
                              strokeOpacity="0.45"
                              strokeWidth="1"
                            />
                          )}
                          <circle cx={b.x} cy={b.y} r={isHovered ? 4.5 : 2.8} fill="#FB7185" />
                          <circle
                            cx={m.x}
                            cy={m.y}
                            r={isHovered ? 5 : 3.2}
                            fill="#FAFAFA"
                            stroke="#D4AF37"
                            strokeWidth="1.5"
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Departmental Cascade Matrix */}
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#A1A1AA]">Departmental Cascade Compression</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {result.cascadeImpacts.map((dept) => (
                      <div key={dept.department} className="rounded-lg border border-white/10 bg-[#09090B] p-3.5 text-xs">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-[#FAFAFA]">{dept.department}</span>
                          <span className="font-mono text-[#D4AF37] tabular-nums">
                            -{dept.baselineLossPct}% → -{dept.mitigatedLossPct}%
                          </span>
                        </div>
                        <p className="mt-1.5 text-[#A1A1AA]">{dept.triggerRule}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Circuit Breakers + Executive Playbook */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#09090B] p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Triggered Circuit-Breakers</span>
                    </div>
                    {result.circuitBreakers.map((cb) => (
                      <div key={cb.ruleName} className="border-t border-white/10 pt-2 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="font-medium text-[#FAFAFA]">{cb.ruleName}</span>
                          <span className="font-mono text-[11px] text-emerald-400">{cb.status}</span>
                        </div>
                        <p className="mt-0.5 text-[#A1A1AA]">
                          {cb.threshold} · {cb.autonomousAction}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#09090B] p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#FAFAFA]">
                      <Activity className="h-4 w-4 text-[#D4AF37]" />
                      <span>War-Room Response Playbook</span>
                    </div>
                    <ol className="space-y-2 border-t border-white/10 pt-2 text-xs text-[#D4D4D8]">
                      {result.executivePlaybook.map((step, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-mono text-[#D4AF37]">0{i + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
