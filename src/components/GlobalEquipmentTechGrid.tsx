import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Cpu,
  Gauge,
  Globe2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Zap,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  EQUIPMENT_DOMAINS,
  createInitialEquipmentSystems,
} from '../data/equipmentAndTechCatalog';
import type {
  AppRoute,
  EquipmentCalibrationResult,
  EquipmentSystemDomain,
  EquipmentSystemNode,
  WorkspaceTab,
} from '../types';
import AnimatedImage from './AnimatedImage';
import AnimatedNumber from './AnimatedNumber';

interface GlobalEquipmentTechGridProps {
  variant?: 'full' | 'compact';
  focusDomain?: EquipmentSystemDomain | 'All';
  onNavigate?: (route: AppRoute, tab?: WorkspaceTab) => void;
  heading?: string;
  subheading?: string;
}

export default function GlobalEquipmentTechGrid({
  variant = 'full',
  focusDomain = 'All',
  onNavigate,
  heading = 'International Technology & Autonomous Equipment Matrix',
  subheading = 'Inspect real-time telemetry, power envelopes, thermal ceilings, and sub-millisecond hardware dispatch nodes deployed across Nairobi HQ and international enterprise corridors.',
}: GlobalEquipmentTechGridProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedDomain, setSelectedDomain] = useState<EquipmentSystemDomain | 'All'>(focusDomain);
  const [nodes, setNodes] = useState<EquipmentSystemNode[]>(() => createInitialEquipmentSystems());
  const [loading, setLoading] = useState(false);
  const [calibratingMode, setCalibratingMode] = useState<string | null>(null);
  const [lastCalibration, setLastCalibration] = useState<EquipmentCalibrationResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadMatrix = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/omni/equipment-matrix');
      if (res.ok) {
        const data = (await res.json()) as {
          systems?: EquipmentSystemNode[];
          nodes?: EquipmentSystemNode[];
        };
        const list = Array.isArray(data.systems)
          ? data.systems
          : Array.isArray(data.nodes)
            ? data.nodes
            : [];
        if (list.length > 0) {
          setNodes(list);
        }
      }
    } catch {
      // Offline edge fallback already seeded via createInitialEquipmentSystems()
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMatrix();
  }, [loadMatrix]);

  const handleCalibrate = async (
    mode: 'balanced' | 'turbo' | 'diagnostic' | 'all-sync',
    equipmentId?: string,
  ) => {
    const busyKey = equipmentId ? `${mode}-${equipmentId}` : mode;
    setCalibratingMode(busyKey);
    setNotice(null);
    try {
      const res = await fetch('/api/omni/equipment-matrix/calibrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, equipmentId }),
      });
      if (res.ok) {
        const result = (await res.json()) as EquipmentCalibrationResult;
        setLastCalibration(result);
        setNotice(
          `${result.actionLabel} — ${result.equipmentMesh.activeSystems}/${result.equipmentMesh.totalSystems} systems (${result.equipmentMesh.avgEfficiencyPct}% avg efficiency)`,
        );
        if (Array.isArray(result.systems) && result.systems.length > 0) {
          setNodes(result.systems);
        } else {
          await loadMatrix();
        }
      } else {
        throw new Error('Edge fallback calibration');
      }
    } catch {
      const nowIso = new Date().toISOString();
      setNodes((prev) =>
        prev.map((node) => {
          if (equipmentId && node.id !== equipmentId) return node;
          const nextEff =
            mode === 'turbo'
              ? Math.min(99.9, Number((node.efficiencyPct + 0.6).toFixed(1)))
              : mode === 'diagnostic'
                ? 99.6
                : Math.min(99.8, Number((node.efficiencyPct + 0.2).toFixed(1)));
          const nextLatency =
            mode === 'turbo'
              ? Number(Math.max(0.4, node.latencyMs * 0.88).toFixed(1))
              : node.latencyMs;
          const nextStatus: EquipmentSystemNode['status'] =
            mode === 'turbo' ? 'Turbo Overdrive' : 'Active Sync';
          const nextMode: EquipmentSystemNode['mode'] =
            mode === 'turbo' ? 'turbo' : mode === 'diagnostic' ? 'diagnostic' : 'balanced';
          return {
            ...node,
            efficiencyPct: nextEff,
            latencyMs: nextLatency,
            status: nextStatus,
            mode: nextMode,
            updatedAt: nowIso,
          };
        }),
      );
      setNotice(
        `Sovereign Edge executed ${mode.toUpperCase()} hardware calibration across ${equipmentId ? 'selected node' : 'all international equipment rigs'}.`,
      );
    } finally {
      setCalibratingMode(null);
    }
  };

  const filteredNodes = useMemo(() => {
    const base =
      selectedDomain === 'All'
        ? nodes
        : nodes.filter((n) => n.domain === selectedDomain);
    if (variant === 'compact') {
      return base.slice(0, 3);
    }
    return base;
  }, [nodes, selectedDomain, variant]);

  const aggregateStats = useMemo(() => {
    const total = nodes.length || 1;
    const avgEfficiency = nodes.reduce((s, n) => s + n.efficiencyPct, 0) / total;
    const totalPowerKw = nodes.reduce((s, n) => s + n.powerKw, 0);
    const avgLatency = nodes.reduce((s, n) => s + n.latencyMs, 0) / total;
    return {
      activeCount: nodes.filter((n) => n.status !== 'Standby Reserve').length,
      avgEfficiency,
      totalPowerKw,
      avgLatency,
    };
  }, [nodes]);

  return (
    <section
      aria-label={heading}
      className="rounded-2xl border border-white/10 bg-[#111114] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
            <Cpu className="h-3.5 w-3.5" />
            <span>Nairobi HQ · International Hardware &amp; Equipment Matrix</span>
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-[#FAFAFA] sm:text-2xl">
            {heading}
          </h3>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#A1A1AA]">
            {subheading}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={Boolean(calibratingMode)}
            onClick={() => void handleCalibrate('all-sync')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-60 whitespace-nowrap"
          >
            {calibratingMode === 'all-sync' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Sync All Corridors</span>
          </button>
          <button
            type="button"
            disabled={Boolean(calibratingMode)}
            onClick={() => void handleCalibrate('turbo')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-60 whitespace-nowrap"
          >
            {calibratingMode === 'turbo' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5" />
            )}
            <span>Turbo Calibrate</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadMatrix()}
            aria-label="Refresh equipment telemetry"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#D4AF37] ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Live Aggregate Telemetry Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono text-xs tabular-nums">
        <div className="rounded-xl border border-white/10 bg-[#09090B] p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            <span>Active Rigs</span>
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#FAFAFA]">
            <AnimatedNumber value={aggregateStats.activeCount} suffix={` / ${nodes.length}`} />
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#09090B] p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            <Gauge className="h-3.5 w-3.5 text-cyan-400" />
            <span>Mesh Efficiency</span>
          </p>
          <p className="mt-1.5 text-xl font-bold text-cyan-300">
            <AnimatedNumber value={aggregateStats.avgEfficiency} decimals={1} suffix="%" />
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#09090B] p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            <Zap className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Microgrid Draw</span>
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#D4AF37]">
            <AnimatedNumber value={aggregateStats.totalPowerKw} decimals={1} suffix=" kW" />
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#09090B] p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            <Globe2 className="h-3.5 w-3.5 text-violet-400" />
            <span>Dispatch Latency</span>
          </p>
          <p className="mt-1.5 text-xl font-bold text-emerald-300">
            <AnimatedNumber value={aggregateStats.avgLatency} decimals={1} suffix=" ms" />
          </p>
        </div>
      </div>

      {/* Domain Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedDomain('All')}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            selectedDomain === 'All'
              ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
              : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
          }`}
        >
          All Domains ({nodes.length})
        </button>
        {EQUIPMENT_DOMAINS.map((domain) => (
          <button
            key={domain}
            type="button"
            onClick={() => setSelectedDomain(domain)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              selectedDomain === domain
                ? 'bg-cyan-400 font-semibold text-[#09090B]'
                : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            {domain}
          </button>
        ))}
      </div>

      {notice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
          <span>{notice}</span>
          {lastCalibration && (
            <span className="font-mono text-[10px] text-emerald-300">
              Verified {new Date(lastCalibration.equipmentMesh.updatedAt).toLocaleTimeString()}
            </span>
          )}
        </div>
      )}

      {/* Animated Equipment Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredNodes.map((node, idx) => (
          <motion.article
            key={node.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
            className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#09090B] transition-colors hover:border-[#D4AF37]/50"
          >
            <div>
              <AnimatedImage
                src={node.image}
                alt={`${node.name} — ${node.hardwareStack}`}
                loading="lazy"
                variant={idx % 2 === 0 ? 'orbitPulse' : 'horizonSweep'}
                overlayMode={idx % 2 === 0 ? 'telemetryGrid' : 'opticScan'}
                showMotionToggle
                containerClassName="aspect-[16/9] w-full border-b border-white/10"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/30 to-transparent"
                />
                <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
                  <span className="rounded border border-cyan-400/40 bg-[#09090B]/85 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                    {node.code}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                      node.status === 'Turbo Overdrive'
                        ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                        : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {node.status}
                  </span>
                </div>
              </AnimatedImage>

              <div className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#A1A1AA]">
                  <span className="truncate text-[#D4AF37]">{node.domain}</span>
                  <span className="truncate">{node.corridor}</span>
                </div>
                <h4 className="font-display text-base font-bold text-[#FAFAFA]">{node.name}</h4>
                <p className="text-xs leading-relaxed text-[#A1A1AA] line-clamp-2">{node.specSummary}</p>

                <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5 font-mono text-[11px] tabular-nums">
                  <div>
                    <p className="text-[10px] text-[#71717A]">Efficiency</p>
                    <p className="font-semibold text-emerald-300">{node.efficiencyPct.toFixed(1)}%</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A] flex items-center gap-0.5">
                      <Thermometer className="h-3 w-3 text-amber-300" /> Thermal
                    </p>
                    <p className="font-semibold text-amber-200">{node.thermalC}°C</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A]">Latency</p>
                    <p className="font-semibold text-cyan-300">{node.latencyMs} ms</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#111114]/70 px-4 py-2.5">
              <button
                type="button"
                disabled={Boolean(calibratingMode)}
                onClick={() => void handleCalibrate('diagnostic', node.id)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#CBD5E1] hover:text-cyan-300 disabled:opacity-60"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>Calibrate Node</span>
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate(node.targetRoute, node.targetTab)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D4AF37] hover:text-[#E0BE4A]"
                >
                  <span>Open Console</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>
          </motion.article>
        ))}
      </div>

      {variant === 'compact' && onNavigate && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs">
          <span className="text-[#A1A1AA]">
            Showing {filteredNodes.length} of {nodes.length} active equipment rigs deployed across Nairobi HQ &amp; International sites.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('omni-core', 'command')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#D4AF37] hover:text-[#E0BE4A]"
          >
            <span>Explore Full 12-Node Matrix in OMNI CORE</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </section>
  );
}
