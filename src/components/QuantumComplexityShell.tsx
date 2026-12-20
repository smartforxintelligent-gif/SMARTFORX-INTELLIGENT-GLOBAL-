import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Binary,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  Lock,
  Network,
  Radar,
  RefreshCw,
  Shield,
  Terminal,
} from 'lucide-react';
import type { AppRoute, WorkspaceTab } from '../types';
import {
  ROUTE_MATRIX_SPECS,
  deterministicHexDigest,
  useComplexityMode,
  useOmniSyncState,
  useSyncedReasoningDepth,
} from '../utils/complexityMode';

interface QuantumComplexityShellProps {
  activeRoute: AppRoute;
  workspaceTab: WorkspaceTab;
  onNavigate: (route: AppRoute, workspaceTab?: WorkspaceTab) => void;
}

const TOPOLOGY_NODES: {
  id: AppRoute;
  short: string;
  x: number;
  y: number;
  ring: 'inner' | 'outer';
}[] = [
  { id: 'omni-core', short: 'CORE', x: 260, y: 120, ring: 'inner' },
  { id: 'overview', short: 'ROOT', x: 260, y: 38, ring: 'outer' },
  { id: 'research-hub', short: 'RSH', x: 372, y: 66, ring: 'outer' },
  { id: 'partner-directory', short: 'MAT', x: 432, y: 120, ring: 'outer' },
  { id: 'market-mall', short: 'MALL', x: 372, y: 176, ring: 'outer' },
  { id: 'industries', short: 'IND', x: 260, y: 202, ring: 'outer' },
  { id: 'solutions', short: 'SOL', x: 148, y: 176, ring: 'outer' },
  { id: 'broadcast', short: 'BRD', x: 88, y: 120, ring: 'outer' },
  { id: 'band-music', short: 'DSP', x: 148, y: 66, ring: 'outer' },
  { id: 'church-activities', short: 'SAN', x: 185, y: 120, ring: 'inner' },
  { id: 'lab', short: 'LAB', x: 335, y: 120, ring: 'inner' },
  { id: 'activity', short: 'AEG', x: 260, y: 80, ring: 'inner' },
  { id: 'demo', short: 'DEP', x: 260, y: 162, ring: 'inner' },
];

export default function QuantumComplexityShell({
  activeRoute,
  workspaceTab,
  onNavigate,
}: QuantumComplexityShellProps) {
  const [mode, setMode] = useComplexityMode();
  const [reasoningDepth, setReasoningDepth] = useSyncedReasoningDepth();
  const { lastSyncedAt, triggerSync } = useOmniSyncState();
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [epochTick, setEpochTick] = useState(() => Math.floor(Date.now() / 4000));

  useEffect(() => {
    const id = window.setInterval(() => {
      setEpochTick(Math.floor(Date.now() / 4000));
    }, 4000);
    return () => window.clearInterval(id);
  }, []);

  const spec = ROUTE_MATRIX_SPECS[activeRoute] ?? ROUTE_MATRIX_SPECS.overview;

  const checksum = useMemo(
    () => deterministicHexDigest(`${activeRoute}:${workspaceTab}:${epochTick}`, 12),
    [activeRoute, workspaceTab, epochTick],
  );
  const latticeVector = useMemo(
    () => deterministicHexDigest(`VEC:${spec.vectorId}:${epochTick}`, 8),
    [spec.vectorId, epochTick],
  );
  const entropyHex = useMemo(
    () => deterministicHexDigest(`ENT:${spec.cipherSuite}:${epochTick % 97}`, 10),
    [spec.cipherSuite, epochTick],
  );

  const isDeep = mode === 'deep-matrix';

  return (
    <div className="relative z-20 border-b border-[#D4AF37]/20 bg-[#05060A]/94 backdrop-blur-xl">
      {/* Dense Technical Telemetry Header Bar */}
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-1.5 font-mono text-[10px] sm:px-6">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#FCD34D]">
            <Terminal className="h-3 w-3 shrink-0" />
            <span>{spec.vectorId}</span>
          </span>

          {isDeep && (
            <>
              <span className="text-white/15">|</span>
              <span className="hidden sm:inline text-[#CBD5E1]">
                NODE: <strong className="text-[#FAFAFA]">{spec.codename}</strong>
              </span>
              <span className="hidden md:inline text-white/15">|</span>
              <span className="hidden md:inline">
                PROTO: <strong className="text-sky-300">{spec.protocol}</strong>
              </span>
              <span className="hidden lg:inline text-white/15">|</span>
              <span className="hidden lg:inline">
                TOPO: <strong className="text-emerald-300">{spec.topology}</strong>
              </span>
              <span className="hidden xl:inline text-white/15">|</span>
              <span className="hidden xl:inline tabular-nums">
                SIG: <strong className="text-[#FCD34D]">0x{checksum}</strong>
              </span>
              <span className="hidden 2xl:inline text-white/15">|</span>
              <span className="hidden 2xl:inline tabular-nums">
                VEC: <strong className="text-violet-300">{latticeVector}</strong>
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setReasoningDepth(reasoningDepth === 'deep' ? 'fast' : 'deep')}
            title={`Toggle global reasoning depth (auto-synced across Ask OMNI CORE, OMNI Command, and all open tabs) · Current: ${reasoningDepth.toUpperCase()}`}
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider transition-colors whitespace-nowrap ${
              reasoningDepth === 'deep'
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                : 'border-sky-400/40 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20'
            }`}
          >
            <Cpu className="h-3 w-3 shrink-0" />
            <span>Reasoning: {reasoningDepth === 'deep' ? 'Deep' : 'Fast'}</span>
          </button>
          <button
            type="button"
            onClick={triggerSync}
            title={`Cross-tab sync active · Last synced ${new Date(lastSyncedAt).toLocaleTimeString()} (click to sync now)`}
            className="inline-flex items-center gap-1 rounded border border-emerald-400/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-emerald-300 transition-colors hover:bg-emerald-500/20 whitespace-nowrap"
          >
            <CheckCircle2 className="h-3 w-3 shrink-0" />
            <span className="hidden sm:inline">Synced</span>
            <RefreshCw className="h-2.5 w-2.5 opacity-80 shrink-0 sm:hidden" />
          </button>
          {isDeep && (
            <button
              type="button"
              onClick={() => setMatrixOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/35 bg-[#D4AF37]/[0.08] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FCD34D] transition-colors hover:bg-[#D4AF37]/20 whitespace-nowrap"
            >
              <Network className="h-3 w-3" />
              <span>{matrixOpen ? 'Hide Lattice' : 'System Lattice'}</span>
              {matrixOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          )}
          <div className="inline-flex items-center overflow-hidden rounded border border-white/[0.12] bg-[#090B12]">
            <button
              type="button"
              onClick={() => {
                setMode('deep-matrix');
              }}
              className={`px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider transition-colors whitespace-nowrap ${
                isDeep ? 'bg-[#D4AF37] text-[#06070B]' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Deep Matrix
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('standard');
                setMatrixOpen(false);
              }}
              className={`px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider transition-colors whitespace-nowrap ${
                !isDeep ? 'bg-white/15 text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Standard
            </button>
          </div>
        </div>
      </div>

      {/* Expandable System Lattice & Technical Register Matrix */}
      <AnimatePresence>
        {isDeep && matrixOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-white/[0.08] bg-[#06080F]/98"
          >
            <div className="mx-auto grid max-w-[1440px] gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12">
              {/* Interactive Subsystem Lattice Topology SVG */}
              <div className="rounded-2xl border border-white/[0.1] bg-[#080A11]/90 p-4 lg:col-span-6">
                <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#FCD34D]">
                    <Radar className="h-3.5 w-3.5" />
                    <span>Interactive 13-Plane Subsystem Topology</span>
                  </span>
                  <span className="text-[#71717A] tabular-nums">EPOCH #{epochTick % 10000}</span>
                </div>
                <svg
                  viewBox="0 0 520 240"
                  className="w-full rounded-xl border border-white/[0.06] bg-[#05060A]"
                  role="img"
                  aria-label="Interactive 13-node platform topology map"
                >
                  <ellipse cx={260} cy={120} rx={180} ry={86} fill="none" stroke="#D4AF37" strokeOpacity="0.16" strokeDasharray="4 4" />
                  <ellipse cx={260} cy={120} rx={88} ry={48} fill="none" stroke="#38BDF8" strokeOpacity="0.2" strokeDasharray="2 3" />

                  {/* Connection Vectors */}
                  {TOPOLOGY_NODES.filter((n) => n.id !== 'omni-core').map((node) => (
                    <line
                      key={`edge-${node.id}`}
                      x1={260}
                      y1={120}
                      x2={node.x}
                      y2={node.y}
                      stroke={node.id === activeRoute ? '#FCD34D' : '#94A3B8'}
                      strokeOpacity={node.id === activeRoute ? 0.85 : 0.2}
                      strokeWidth={node.id === activeRoute ? 1.8 : 0.8}
                    />
                  ))}

                  {/* Nodes */}
                  {TOPOLOGY_NODES.map((node) => {
                    const isCurrent = node.id === activeRoute;
                    return (
                      <g
                        key={node.id}
                        className="cursor-pointer"
                        onClick={() => {
                          onNavigate(node.id);
                          setMatrixOpen(false);
                        }}
                      >
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={isCurrent ? 16 : node.ring === 'inner' ? 12 : 10}
                          fill={isCurrent ? '#D4AF37' : '#0B0F1A'}
                          stroke={isCurrent ? '#FFF3C4' : '#D4AF37'}
                          strokeOpacity={isCurrent ? 1 : 0.5}
                          strokeWidth={isCurrent ? 2 : 1}
                        />
                        <text
                          x={node.x}
                          y={node.y + 3}
                          textAnchor="middle"
                          fontSize={7.5}
                          fontWeight={700}
                          fontFamily="JetBrains Mono, monospace"
                          fill={isCurrent ? '#06070B' : '#E2E8F0'}
                        >
                          {node.short}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <p className="mt-2 font-mono text-[10px] text-[#71717A]">
                  Select any topological node to vector directly to that route plane. Display checksums update per 4s cycle.
                </p>
              </div>

              {/* Technical Register Readout Table */}
              <div className="space-y-3 lg:col-span-6">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 font-mono text-[10px]">
                  {[
                    { icon: Cpu, label: 'EXECUTION PLANE', val: spec.plane, accent: 'text-[#FCD34D]' },
                    { icon: Shield, label: 'CIPHER SUITE', val: spec.cipherSuite, accent: 'text-emerald-300' },
                    { icon: Layers, label: 'SUBSYSTEMS', val: `${spec.subsystemCount} ACTIVE UNITS`, accent: 'text-sky-300' },
                    { icon: Lock, label: 'ACCESS CLASS', val: spec.accessClass, accent: 'text-rose-300' },
                    { icon: Binary, label: 'ENTROPY FRAME', val: `0x${entropyHex}`, accent: 'text-violet-300' },
                    { icon: Activity, label: 'WORKSPACE CTX', val: workspaceTab.toUpperCase(), accent: 'text-amber-200' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="rounded-xl border border-white/[0.08] bg-[#080A11]/90 p-3">
                        <p className="flex items-center gap-1 text-[9px] text-[#71717A]">
                          <Icon className="h-3 w-3 text-[#D4AF37]" />
                          <span>{item.label}</span>
                        </p>
                        <p className={`mt-1 truncate font-semibold ${item.accent}`}>{item.val}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Dense Architectural Vector Directory */}
                <div className="max-h-[152px] overflow-y-auto rounded-xl border border-white/[0.08] bg-[#05060A] p-3 font-mono text-[10px]">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-[9px] uppercase text-[#71717A]">
                        <th className="pb-1.5 pr-2">Vector</th>
                        <th className="pb-1.5 pr-2">Subsystem Codename</th>
                        <th className="pb-1.5 pr-2">Protocol</th>
                        <th className="pb-1.5 text-right">Topology</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {(Object.entries(ROUTE_MATRIX_SPECS) as [AppRoute, (typeof ROUTE_MATRIX_SPECS)[AppRoute]][]).map(
                        ([routeKey, row]) => (
                          <tr
                            key={routeKey}
                            onClick={() => {
                              onNavigate(routeKey);
                              setMatrixOpen(false);
                            }}
                            className={`cursor-pointer transition-colors hover:bg-[#D4AF37]/10 ${
                              routeKey === activeRoute ? 'bg-[#D4AF37]/[0.08] text-[#FCD34D]' : 'text-[#CBD5E1]'
                            }`}
                          >
                            <td className="py-1 pr-2 font-semibold whitespace-nowrap">{row.vectorId}</td>
                            <td className="py-1 pr-2 whitespace-nowrap">{row.codename}</td>
                            <td className="py-1 pr-2 text-sky-300/90 whitespace-nowrap">{row.protocol}</td>
                            <td className="py-1 text-right text-[#94A3B8] whitespace-nowrap">{row.topology}</td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
