import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ASSETS } from '../data/smartforxData';
import type { AppRoute, WorkspaceTab } from '../types';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';
import AnimatedNumber from './AnimatedNumber';

interface ComplexCommandGalleryProps {
  onNavigate: (route: AppRoute, workspaceTab?: WorkspaceTab, industryId?: string) => void;
}

interface FeaturedScene {
  id: string;
  label: string;
  domain: string;
  headline: string;
  description: string;
  image: string;
  alt: string;
  variant: AnimatedImageVariant;
  overlay: AnimatedOverlayMode;
  targetTab: WorkspaceTab;
  industryId: string;
  metricA: { label: string; value: string };
  metricB: { label: string; value: string };
  axes: [number, number, number, number, number];
}

const FEATURED_SCENES: FeaturedScene[] = [
  {
    id: 'treasury-hall',
    label: 'Global Treasury Clearing',
    domain: 'Banking · Automated Settlement Watch',
    headline: 'Stop duplicate payments and reconcile multi-currency accounts in real time.',
    description:
      'Every outgoing wire, mobile payout, and supplier ledger is cross-checked automatically so treasury teams prevent leakage before money moves.',
    image: ASSETS.autonomousTreasuryVault,
    alt: 'Obsidian and brushed brass global financial clearing hall',
    variant: 'horizonSweep',
    overlay: 'meridianArc',
    targetTab: 'impact',
    industryId: 'banking-fintech',
    metricA: { label: 'Leakage Caught', value: '100% Live' },
    metricB: { label: 'Reconciliation Time', value: 'Under 3 Sec' },
    axes: [94, 98, 92, 95, 96],
  },
  {
    id: 'maritime-port',
    label: 'Maritime Port & Rail Sync',
    domain: 'Shipping · Cold-Chain Corridors',
    headline: 'Spot customs holds and cold-storage risk 14 days before vessels dock.',
    description:
      'Connects port berths, refrigerated rail dispatches, and border schedules so cargo moves continuously without spoilage or surprise demurrage.',
    image: ASSETS.maritimeAutonomousCorridor,
    alt: 'Automated maritime container port and smart electric rail corridor at twilight',
    variant: 'panRight',
    overlay: 'meridianArc',
    targetTab: 'simulator',
    industryId: 'maritime-ports',
    metricA: { label: 'Early Alert Window', value: '14 Days' },
    metricB: { label: 'Corridor Coverage', value: 'Sea + Rail' },
    axes: [96, 89, 93, 97, 88],
  },
  {
    id: 'renewable-grid',
    label: 'Clean Energy Microgrids',
    domain: 'Power · Solar & Battery Balancing',
    headline: 'Balance solar generation, storage reserves, and peak load automatically.',
    description:
      'Monitors inverter loads, battery state of charge, and weather shifts to switch backup circuits before voltage drops affect critical equipment.',
    image: ASSETS.renewableGridNexus,
    alt: 'Clean energy solar microgrid and battery vault campus at golden hour',
    variant: 'prismBreathe',
    overlay: 'telemetryGrid',
    targetTab: 'workflows',
    industryId: 'energy-utilities',
    metricA: { label: 'Uptime Target', value: '100.000%' },
    metricB: { label: 'Automated Rules', value: '5-Step Auto' },
    axes: [91, 93, 96, 98, 90],
  },
  {
    id: 'command-console',
    label: 'Executive AI Command Deck',
    domain: 'C-Suite · Unified Operations Glass',
    headline: 'One calm screen for branches, spreadsheets, and instant board reports.',
    description:
      'Replaces scattered spreadsheets with live risk curves, automated staff workflows, and tamper-proof PDF briefings ready in seconds.',
    image: ASSETS.executiveAiCommandDeck,
    alt: 'Precision obsidian and brushed gold executive command console',
    variant: 'orbitPulse',
    overlay: 'opticScan',
    targetTab: 'impact',
    industryId: 'healthcare',
    metricA: { label: 'Setup Speed', value: '48 Hours' },
    metricB: { label: 'Target Error Rate', value: '0.0000%' },
    axes: [97, 96, 95, 93, 97],
  },
  {
    id: 'diplomatic-board',
    label: 'Diplomatic & Accord Summit',
    domain: 'Governance · Dispute Resolution',
    headline: 'Turn stalled vendor, labor, or partner disputes into signed written accords.',
    description:
      'Maps every group’s non-negotiables side-by-side to propose fair middle-ground terms backed by clear milestone checks.',
    image: ASSETS.diplomaticSummitHall,
    alt: 'Modern international arbitration and diplomatic summit conference hall',
    variant: 'cinematicParallax',
    overlay: 'vaultRadar',
    targetTab: 'government',
    industryId: 'government',
    metricA: { label: 'Settlement Paths', value: '3 Options' },
    metricB: { label: 'Accord Seal', value: 'Tamper-Proof' },
    axes: [90, 97, 89, 92, 95],
  },
];

const RADAR_LABELS = ['Forecasting', 'Audit Seal', 'Speed', 'Resilience', 'Savings'];

export default function ComplexCommandGallery({ onNavigate }: ComplexCommandGalleryProps) {
  const prefersReducedMotion = useReducedMotion();
  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [sites, setSites] = useState(14);
  const [recordsK, setRecordsK] = useState(25);
  const [hoursSavedPct, setHoursSavedPct] = useState(82);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % FEATURED_SCENES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [playing]);

  const active = FEATURED_SCENES[sceneIdx] ?? FEATURED_SCENES[0];

  // Live readiness & animated 5-axis radar polygon math
  const dynamicAxes = useMemo(() => {
    const scaleBoost = Math.min(8, Math.round(sites / 8) + Math.round(recordsK / 25));
    return active.axes.map((base, i) => {
      const val = i === 2 || i === 4 ? Math.min(99, Math.round((base + hoursSavedPct) / 2) + 4) : Math.min(99, base + Math.floor(scaleBoost / 2));
      return val;
    });
  }, [active.axes, sites, recordsK, hoursSavedPct]);

  const overallReadiness = Math.round(
    dynamicAxes.reduce((acc, v) => acc + v, 0) / dynamicAxes.length,
  );
  const annualSavingsUsd = Math.round(sites * 18400 + recordsK * 2400 + hoursSavedPct * 820);

  const radarRadius = 78;
  const cx = 110;
  const cy = 104;

  const radarPoints = dynamicAxes
    .map((score, i) => {
      const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / 5;
      const r = (score / 100) * radarRadius;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <section className="mx-auto max-w-[1200px] px-6 py-20">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-[#D4AF37]">
            SMARTFORX INTELLIGENT · C.E.O THE FOUNDER · Visual Operations Studio
          </p>
          <h2
            className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
            style={{ textWrap: 'balance' }}
          >
            Interactive operations gallery &amp; live readiness simulator.
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
            Explore five visual industry command suites below, inspect how each handles scale in real time, and launch directly into the live tool.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="Previous visual suite"
            onClick={() => setSceneIdx((prev) => (prev - 1 + FEATURED_SCENES.length) % FEATURED_SCENES.length)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#111114] text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((prev) => !prev)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
          >
            {playing ? <Pause className="h-3.5 w-3.5 text-[#D4AF37]" /> : <Play className="h-3.5 w-3.5 text-[#D4AF37]" />}
            <span>{playing ? 'Auto-Play On' : 'Paused'}</span>
          </button>
          <button
            type="button"
            aria-label="Next visual suite"
            onClick={() => setSceneIdx((prev) => (prev + 1) % FEATURED_SCENES.length)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#111114] text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Split: Animated Cinema Stage + Readiness Radar Simulator */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
            <motion.div
              key={active.id}
              initial={{ opacity: 0.6 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <AnimatedImage
                src={active.image}
                alt={active.alt}
                loading="lazy"
                variant={active.variant}
                overlayMode={active.overlay}
                containerClassName="aspect-[16/9] max-h-[340px] w-full"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-xs font-medium text-[#D4AF37]">{active.domain}</p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#FAFAFA] sm:text-2xl">
                    {active.headline}
                  </h3>
                </div>
              </AnimatedImage>

              <div className="flex flex-wrap items-center justify-between gap-4 p-6">
                <p className="max-w-lg text-sm leading-relaxed text-[#A1A1AA]">{active.description}</p>
                <button
                  type="button"
                  onClick={() => onNavigate('omni-core', active.targetTab, active.industryId)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                >
                  Open Live Tool
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          </div>

          {/* Interactive Filmstrip Thumbnails */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {FEATURED_SCENES.map((scene, idx) => {
              const selected = idx === sceneIdx;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setSceneIdx(idx)}
                  className={`group relative overflow-hidden rounded-lg border text-left transition-colors ${
                    selected ? 'border-[#D4AF37] bg-[#19160E]' : 'border-white/10 bg-[#111114] hover:border-white/30'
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
                    {scene.label}
                  </p>
                  {selected && playing && !prefersReducedMotion && (
                    <motion.div
                      key={`scene-bar-${sceneIdx}`}
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-[#D4AF37]"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 6, ease: 'linear' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Interactive 5-Axis Animated Readiness Radar & Scale Calculator */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-5 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Live Readiness Radar</span>
              </div>
              <h3 className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
                Test Scale &amp; Error Prevention
              </h3>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-[#71717A]">Readiness</p>
              <p className="font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                {overallReadiness}%
              </p>
            </div>
          </div>

          {/* Animated SVG 5-Axis Radar Chart */}
          <div className="flex items-center justify-center rounded-lg border border-white/10 bg-[#09090B] py-3">
            <svg viewBox="0 0 220 208" className="h-48 w-52 overflow-visible">
              {[0.35, 0.68, 1].map((scale) => {
                const ringPts = Array.from({ length: 5 }, (_, i) => {
                  const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / 5;
                  const r = radarRadius * scale;
                  return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
                }).join(' ');
                return (
                  <polygon
                    key={scale}
                    points={ringPts}
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="1"
                  />
                );
              })}

              {RADAR_LABELS.map((label, i) => {
                const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / 5;
                const ax = cx + radarRadius * Math.cos(angle);
                const ay = cy + radarRadius * Math.sin(angle);
                const lx = cx + (radarRadius + 18) * Math.cos(angle);
                const ly = cy + (radarRadius + 15) * Math.sin(angle);
                return (
                  <g key={label}>
                    <line x1={cx} y1={cy} x2={ax} y2={ay} stroke="rgba(255,255,255,0.08)" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#A1A1AA"
                      fontSize="9"
                      fontFamily="sans-serif"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}

              <motion.polygon
                animate={{ points: radarPoints }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                fill="rgba(212, 175, 55, 0.22)"
                stroke="#D4AF37"
                strokeWidth="2"
              />
            </svg>
          </div>

          {/* 3 Interactive Sliders */}
          <div className="space-y-3.5">
            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="gal-sites" className="text-[#A1A1AA]">Branches Connected</label>
                <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">{sites} branches</span>
              </div>
              <input
                id="gal-sites"
                type="range"
                min={1}
                max={60}
                value={sites}
                onChange={(e) => setSites(Number(e.target.value))}
                className="mt-1 w-full accent-[#D4AF37]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="gal-records" className="text-[#A1A1AA]">Monthly Records Monitored</label>
                <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">{recordsK},000</span>
              </div>
              <input
                id="gal-records"
                type="range"
                min={2}
                max={100}
                value={recordsK}
                onChange={(e) => setRecordsK(Number(e.target.value))}
                className="mt-1 w-full accent-[#D4AF37]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="gal-auto" className="text-[#A1A1AA]">Automation Target</label>
                <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">{hoursSavedPct}% automated</span>
              </div>
              <input
                id="gal-auto"
                type="range"
                min={40}
                max={96}
                value={hoursSavedPct}
                onChange={(e) => setHoursSavedPct(Number(e.target.value))}
                className="mt-1 w-full accent-[#D4AF37]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div>
              <p className="text-xs text-[#71717A]">Estimated Annual Savings</p>
              <p className="font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                <AnimatedNumber value={annualSavingsUsd} prefix="$" duration={0.45} />
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('omni-core', 'impact', active.industryId)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
            >
              Open Full ROI Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
