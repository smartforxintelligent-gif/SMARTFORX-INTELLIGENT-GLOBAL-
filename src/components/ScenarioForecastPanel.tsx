import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Bookmark,
  Check,
  Loader2,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { ScenarioForecastOutput } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';

const PRESET_SCENARIOS = [
  {
    label: 'Retail Mall GMV',
    title: 'Market Hub Mall Monthly GMV Projection',
    sector: 'Retail & Commerce',
    baselineValue: 120000,
    unit: 'USD',
    horizonMonths: 12,
    monthlyGrowthPct: 6.5,
    volatilityPct: 8,
    drivers: 'Seasonal traffic, digital storefront conversion, vendor onboarding',
  },
  {
    label: 'Hospital Capacity',
    title: 'Regional Clinic Outpatient Throughput',
    sector: 'Healthcare Operations',
    baselineValue: 4200,
    unit: 'Visits',
    horizonMonths: 18,
    monthlyGrowthPct: 3.2,
    volatilityPct: 5,
    drivers: 'Digital triage adoption, expanded morning hours, supply reliability',
  },
  {
    label: 'Clean Energy Grid',
    title: 'Solar Microgrid Storage Output',
    sector: 'Energy & Climate',
    baselineValue: 850,
    unit: 'MWh',
    horizonMonths: 24,
    monthlyGrowthPct: 4.8,
    volatilityPct: 7,
    drivers: 'Battery rack upgrades, peak-load balancing, seasonal irradiance',
  },
  {
    label: 'Broadcast Reach',
    title: 'Multi-Channel Audience Reach Growth',
    sector: 'Media & Broadcast',
    baselineValue: 35000,
    unit: 'Viewers',
    horizonMonths: 12,
    monthlyGrowthPct: 9.0,
    volatilityPct: 12,
    drivers: 'Weekly live shows, podcast clips, cross-platform publishing',
  },
];

function formatNum(value: number, unit: string): string {
  const formatted = Math.round(value).toLocaleString();
  return unit.toUpperCase() === 'USD' ? `$${formatted}` : `${formatted} ${unit}`;
}

export default function ScenarioForecastPanel() {
  const [title, setTitle] = useState(PRESET_SCENARIOS[0].title);
  const [sector, setSector] = useState(PRESET_SCENARIOS[0].sector);
  const [baselineValue, setBaselineValue] = useState(PRESET_SCENARIOS[0].baselineValue);
  const [unit, setUnit] = useState(PRESET_SCENARIOS[0].unit);
  const [horizonMonths, setHorizonMonths] = useState(PRESET_SCENARIOS[0].horizonMonths);
  const [monthlyGrowthPct, setMonthlyGrowthPct] = useState(PRESET_SCENARIOS[0].monthlyGrowthPct);
  const [volatilityPct, setVolatilityPct] = useState(PRESET_SCENARIOS[0].volatilityPct);
  const [drivers, setDrivers] = useState(PRESET_SCENARIOS[0].drivers);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forecast, setForecast] = useState<ScenarioForecastOutput | null>(null);
  const [savedSnapshots, setSavedSnapshots] = useState<ScenarioForecastOutput[]>([]);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const applyPreset = (p: (typeof PRESET_SCENARIOS)[number]) => {
    setTitle(p.title);
    setSector(p.sector);
    setBaselineValue(p.baselineValue);
    setUnit(p.unit);
    setHorizonMonths(p.horizonMonths);
    setMonthlyGrowthPct(p.monthlyGrowthPct);
    setVolatilityPct(p.volatilityPct);
    setDrivers(p.drivers);
    setError(null);
  };

  // Live instant local preview curve so sliders respond at 60fps before AI commentary
  const previewSeries = useMemo(() => {
    const baseVal = Math.max(1, Number(baselineValue) || 1);
    const months = Math.max(3, Math.min(36, Math.round(horizonMonths)));
    const growth = monthlyGrowthPct / 100;
    const vol = volatilityPct / 100;
    const points = [];
    for (let m = 0; m <= months; m += 1) {
      const base = baseVal * Math.pow(1 + growth, m);
      const spread = 1 + vol * Math.sqrt(Math.max(1, m)) * 0.45;
      const conservative = base / spread;
      const optimistic = base * spread;
      points.push({
        month: m,
        label: m === 0 ? 'Now' : `M${m}`,
        conservative: Math.round(conservative),
        base: Math.round(base),
        optimistic: Math.round(optimistic),
      });
    }
    return points;
  }, [baselineValue, horizonMonths, monthlyGrowthPct, volatilityPct]);

  const activeSeries = forecast?.series?.length ? forecast.series : previewSeries;
  const activeUnit = forecast?.unit || unit;

  const chartGeometry = useMemo(() => {
    const width = 680;
    const height = 240;
    const padX = 56;
    const padY = 24;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;
    const maxVal = Math.max(
      1,
      ...activeSeries.map((pt) => Math.max(pt.optimistic, pt.base, pt.conservative)),
    );
    const minVal = Math.min(...activeSeries.map((pt) => Math.min(pt.conservative, pt.base, pt.optimistic)));
    const span = Math.max(1, maxVal - minVal);

    const toX = (i: number) => padX + (i / Math.max(1, activeSeries.length - 1)) * plotW;
    const toY = (v: number) => padY + plotH - ((v - minVal) / span) * plotH;

    const linePath = (key: 'conservative' | 'base' | 'optimistic') =>
      activeSeries.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${toX(idx).toFixed(1)},${toY(pt[key]).toFixed(1)}`).join(' ');

    const bandPath = [
      ...activeSeries.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${toX(idx).toFixed(1)},${toY(pt.optimistic).toFixed(1)}`),
      ...activeSeries
        .slice()
        .reverse()
        .map((pt, revIdx) => {
          const origIdx = activeSeries.length - 1 - revIdx;
          return `L${toX(origIdx).toFixed(1)},${toY(pt.conservative).toFixed(1)}`;
        }),
      'Z',
    ].join(' ');

    return {
      width,
      height,
      padX,
      padY,
      plotW,
      plotH,
      maxVal,
      minVal,
      toX,
      toY,
      consPath: linePath('conservative'),
      basePath: linePath('base'),
      optPath: linePath('optimistic'),
      bandPath,
    };
  }, [activeSeries]);

  const sensitivityRows = useMemo(() => {
    const baseVal = Math.max(1, Number(baselineValue) || 1);
    const m = Math.max(3, Math.min(36, Math.round(horizonMonths)));
    return [-2, 0, 2].map((delta) => {
      const rate = monthlyGrowthPct + delta;
      const val = baseVal * Math.pow(1 + rate / 100, m);
      return {
        label: delta === 0 ? 'Base Assumption' : delta < 0 ? 'Downside (-2%/mo)' : 'Upside (+2%/mo)',
        ratePct: rate.toFixed(1),
        outcome: Math.round(val),
        liftPct: (((val - baseVal) / baseVal) * 100).toFixed(1),
      };
    });
  }, [baselineValue, horizonMonths, monthlyGrowthPct]);

  const lastPoint = activeSeries[activeSeries.length - 1];
  const inspectedPoint =
    hoveredMonthIdx !== null && activeSeries[hoveredMonthIdx] ? activeSeries[hoveredMonthIdx] : lastPoint;

  const handleRunForecast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/omni/scenario-forecast', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: title.trim(),
          sector: sector.trim(),
          baselineValue: Number(baselineValue),
          unit: unit.trim() || 'USD',
          horizonMonths: Math.round(horizonMonths),
          monthlyGrowthPct,
          volatilityPct,
          drivers: drivers.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.forecast) {
        throw new Error(data?.error || 'Unable to compute scenario forecast.');
      }
      setForecast(data.forecast as ScenarioForecastOutput);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Forecast request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSnapshot = () => {
    if (!forecast) return;
    setSavedSnapshots((prev) => [forecast, ...prev].slice(0, 5));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Data-Based Scenario Forecasting</span>
          </p>
          <h2 className="font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
            Interactive What-If Projection &amp; Sensitivity Model
          </h2>
          <p className="max-w-2xl text-xs leading-relaxed text-[#94A3B8]">
            Model transparent Conservative, Base, and Optimistic trajectories using compound growth and volatility assumptions. Add optional AI strategic commentary grounded in your parameters.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 text-[11px] font-medium text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>Data-based scenario estimate — not a guaranteed prediction</span>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Quick Models:</span>
        {PRESET_SCENARIOS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyPreset(p)}
            className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/50 hover:text-[#FCD34D]"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls Column */}
        <form
          onSubmit={handleRunForecast}
          className="space-y-4 rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-5 backdrop-blur-2xl lg:col-span-4"
        >
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
            <Sliders className="h-3.5 w-3.5" />
            <span>Model Assumptions</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] text-[#94A3B8]">Scenario Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                required
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-[#94A3B8]">Sector</label>
                <input
                  type="text"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  maxLength={60}
                  className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8]">Unit</label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  maxLength={16}
                  className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#94A3B8]">Baseline Starting Value</label>
              <input
                type="number"
                min={1}
                step="any"
                value={baselineValue}
                onChange={(e) => setBaselineValue(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 font-mono text-xs text-[#FAFAFA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-[#94A3B8]">Horizon</span>
                <span className="font-mono font-semibold text-[#FCD34D] tabular-nums">{horizonMonths} months</span>
              </div>
              <input
                type="range"
                min={3}
                max={36}
                step={1}
                value={horizonMonths}
                onChange={(e) => setHorizonMonths(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#D4AF37]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-[#94A3B8]">Monthly Growth Rate</span>
                <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                  {monthlyGrowthPct > 0 ? '+' : ''}
                  {monthlyGrowthPct.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={-15}
                max={25}
                step={0.5}
                value={monthlyGrowthPct}
                onChange={(e) => setMonthlyGrowthPct(Number(e.target.value))}
                className="mt-1.5 w-full accent-emerald-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-[#94A3B8]">Uncertainty / Volatility Band</span>
                <span className="font-mono font-semibold text-sky-300 tabular-nums">±{volatilityPct}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={35}
                step={1}
                value={volatilityPct}
                onChange={(e) => setVolatilityPct(Number(e.target.value))}
                className="mt-1.5 w-full accent-sky-400"
              />
            </div>

            <div>
              <label className="block text-[11px] text-[#94A3B8]">Key Drivers &amp; Assumptions</label>
              <textarea
                rows={2}
                value={drivers}
                onChange={(e) => setDrivers(e.target.value)}
                maxLength={280}
                placeholder="e.g. Demand seasonality, pricing changes, supply stability..."
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#06070B] shadow-[0_10px_28px_-10px_rgba(212,175,55,0.65)] transition-all hover:bg-[#E5C65C] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{loading ? 'Generating AI Commentary...' : 'Compute Forecast + AI Analysis'}</span>
          </button>

          {error && <p className="text-xs text-red-300">{error}</p>}
        </form>

        {/* Chart & Analysis Column */}
        <div className="space-y-5 lg:col-span-8">
          {/* KPI Band */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-rose-400/25 bg-[#080A11]/82 p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-rose-300">Conservative ({inspectedPoint.label})</p>
              <p className="mt-1.5 font-display text-xl font-bold text-[#FAFAFA] tabular-nums">
                {formatNum(inspectedPoint.conservative, activeUnit)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/[0.08] p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#FCD34D]">Base Trajectory ({inspectedPoint.label})</p>
              <p className="mt-1.5 font-display text-xl font-bold text-[#FAFAFA] tabular-nums">
                {formatNum(inspectedPoint.base, activeUnit)}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-400/25 bg-[#080A11]/82 p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">Optimistic ({inspectedPoint.label})</p>
              <p className="mt-1.5 font-display text-xl font-bold text-[#FAFAFA] tabular-nums">
                {formatNum(inspectedPoint.optimistic, activeUnit)}
              </p>
            </div>
          </div>

          {/* Multi-Scenario SVG Chart */}
          <div className="rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-5 backdrop-blur-2xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono">
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Optimistic
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#FCD34D]">
                  <span className="h-2 w-2 rounded-full bg-[#D4AF37]" />
                  Base Case
                </span>
                <span className="inline-flex items-center gap-1.5 text-rose-300">
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                  Conservative
                </span>
              </div>
              {forecast && (
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] px-2.5 py-1 text-[11px] text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#FCD34D]"
                >
                  <Bookmark className="h-3 w-3" />
                  <span>Save Snapshot</span>
                </button>
              )}
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                className="w-full min-w-[460px]"
                role="img"
                aria-label="Conservative Base and Optimistic forecast trajectory chart"
                onMouseLeave={() => setHoveredMonthIdx(null)}
              >
                <defs>
                  <linearGradient id="sf-band-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34D399" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#FB7185" stopOpacity="0.06" />
                  </linearGradient>
                </defs>

                {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = chartGeometry.padY + frac * chartGeometry.plotH;
                  const val = chartGeometry.maxVal - frac * (chartGeometry.maxVal - chartGeometry.minVal);
                  return (
                    <g key={frac}>
                      <line
                        x1={chartGeometry.padX}
                        y1={y}
                        x2={chartGeometry.width - chartGeometry.padX}
                        y2={y}
                        stroke="#FFFFFF"
                        strokeOpacity="0.08"
                        strokeDasharray="3 4"
                      />
                      <text
                        x={chartGeometry.padX - 8}
                        y={y + 3}
                        textAnchor="end"
                        fill="#71717A"
                        fontSize={10}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {Math.round(val).toLocaleString()}
                      </text>
                    </g>
                  );
                })}

                <path d={chartGeometry.bandPath} fill="url(#sf-band-grad)" />
                <path d={chartGeometry.optPath} fill="none" stroke="#34D399" strokeWidth={2} />
                <path d={chartGeometry.basePath} fill="none" stroke="#D4AF37" strokeWidth={2.5} />
                <path d={chartGeometry.consPath} fill="none" stroke="#FB7185" strokeWidth={2} strokeDasharray="5 4" />

                {activeSeries.map((pt, idx) => {
                  const x = chartGeometry.toX(idx);
                  const step = Math.max(1, Math.ceil(activeSeries.length / 8));
                  const showLabel = idx === 0 || idx === activeSeries.length - 1 || idx % step === 0;
                  return (
                    <g key={pt.month} onMouseEnter={() => setHoveredMonthIdx(idx)}>
                      <rect
                        x={x - chartGeometry.plotW / Math.max(2, activeSeries.length * 2)}
                        y={chartGeometry.padY}
                        width={chartGeometry.plotW / Math.max(1, activeSeries.length)}
                        height={chartGeometry.plotH}
                        fill="transparent"
                      />
                      {hoveredMonthIdx === idx && (
                        <>
                          <line
                            x1={x}
                            y1={chartGeometry.padY}
                            x2={x}
                            y2={chartGeometry.padY + chartGeometry.plotH}
                            stroke="#FCD34D"
                            strokeOpacity="0.45"
                            strokeWidth={1}
                          />
                          <circle cx={x} cy={chartGeometry.toY(pt.base)} r={4.5} fill="#FCD34D" />
                        </>
                      )}
                      {showLabel && (
                        <text
                          x={x}
                          y={chartGeometry.height - 6}
                          textAnchor="middle"
                          fill="#94A3B8"
                          fontSize={10}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {pt.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Sensitivity Matrix */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#080A11]/82 p-5 overflow-x-auto">
            <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Growth-Rate Sensitivity Matrix ({horizonMonths}-Month Horizon)
            </p>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] font-mono text-[10px] uppercase text-[#71717A]">
                  <th className="py-2 pr-4">Case</th>
                  <th className="py-2 pr-4">Monthly Rate</th>
                  <th className="py-2 pr-4">Projected Value</th>
                  <th className="py-2 text-right">Change vs Baseline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono tabular-nums">
                {sensitivityRows.map((row) => (
                  <tr key={row.label}>
                    <td className="py-2.5 pr-4 font-sans text-[#E2E8F0]">{row.label}</td>
                    <td className="py-2.5 pr-4 text-[#CBD5E1]">{row.ratePct}%</td>
                    <td className="py-2.5 pr-4 font-semibold text-[#FCD34D]">
                      {formatNum(row.outcome, unit)}
                    </td>
                    <td
                      className={`py-2.5 text-right ${
                        Number(row.liftPct) >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {Number(row.liftPct) >= 0 ? '+' : ''}
                      {row.liftPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* AI Commentary */}
          {forecast && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4 rounded-2xl border border-[#D4AF37]/30 bg-[#080A11]/88 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCD34D]">
                  <Activity className="h-3.5 w-3.5" />
                  <span>{forecast.aiEnhanced ? 'AI Strategic Commentary' : 'Deterministic Model Summary'}</span>
                </span>
                <span className="font-mono text-[10px] text-[#71717A]">{forecast.sector}</span>
              </div>
              <p className="text-xs leading-relaxed text-[#E2E8F0]">{forecast.executiveNarrative}</p>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.04] p-4 space-y-2">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                    Key Risk Signals
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#E2E8F0]">
                    {forecast.riskSignals.map((r, i) => (
                      <li key={i}>• {r}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.04] p-4 space-y-2">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    Strategic Actions
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#E2E8F0]">
                    {forecast.strategicActions.map((a, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>{forecast.disclaimer}</span>
              </p>
            </motion.div>
          )}

          {/* Saved Snapshots */}
          {savedSnapshots.length > 0 && (
            <div className="rounded-2xl border border-white/[0.08] bg-[#080A11]/70 p-4 space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                Saved Scenario Snapshots ({savedSnapshots.length})
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {savedSnapshots.map((snap, i) => (
                  <button
                    key={`${snap.generatedAt}-${i}`}
                    type="button"
                    onClick={() => setForecast(snap)}
                    className="rounded-xl border border-white/[0.08] bg-[#06070B]/80 p-3 text-left text-xs hover:border-[#D4AF37]/50"
                  >
                    <p className="truncate font-semibold text-[#FAFAFA]">{snap.title}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-[#FCD34D] tabular-nums">
                      Base: {formatNum(snap.finalBase, snap.unit)} · {snap.horizonMonths}m
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
