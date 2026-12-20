import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Cpu,
  GitBranch,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import type {
  AppRoute,
  NeuralAutomationRule,
  NeuralMatrixStateResponse,
  NeuralPipelineExecutionRecord,
  SystemTopologyNode,
  TopologyDivisionId,
  WorkspaceTab,
} from '../../types';
import { getOperatorHeaders } from '../../utils/operatorHeaders';

interface AdvancedSystemMatrixPanelProps {
  boardToken: string | null;
  onNavigate?: (route: AppRoute, workspaceTab?: WorkspaceTab) => void;
  onOpenLiveActivity?: () => void;
  agentCount: number;
  activeAgentIndices: number[];
  onToggleSingleAgent: (idx: number) => void;
  onScaleAgents: () => void;
  agentRoles: { name: string; scope: string }[];
  onAuditUpdated?: () => void;
}

const NODE_COORDS: Record<TopologyDivisionId, { x: number; y: number }> = {
  omni: { x: 260, y: 165 },
  security: { x: 115, y: 68 },
  hospital: { x: 405, y: 68 },
  research: { x: 75, y: 165 },
  broadcast: { x: 445, y: 165 },
  mall: { x: 120, y: 262 },
  church: { x: 260, y: 282 },
  band: { x: 405, y: 262 },
};

const CONDITION_LABELS: Record<NeuralAutomationRule['conditionMetric'], string> = {
  beds_below: 'Hospital open beds below',
  threats_above: 'Blocked / threat events above',
  orders_above: 'Mall active orders above',
  dispatches_above: 'Broadcast dispatches above',
  composite_risk_above: 'Composite mesh risk (%) above',
};

const QUICK_PIPELINE_OBJECTIVES = [
  {
    label: 'Cross-Division Cascade Resilience Audit',
    objective:
      'Audit Hospital ICU buffers, Market Hub Mall escrow liquidity, and Zero-Trust perimeter under 3x load surge.',
    division: 'all' as const,
    stress: 3,
  },
  {
    label: 'Hospital Cold-Chain & Triage Shield',
    objective:
      'Rebalance Hospital bed triage intake with OMNI treasury stock reserves and Sanctuary care relays.',
    division: 'hospital' as const,
    stress: 4,
  },
  {
    label: 'Security Perimeter & Mall Fraud Lock',
    objective:
      'Inspect unauthorized access signals, harden WAF rules, and shield Market Hub Mall 26-wing checkouts.',
    division: 'security' as const,
    stress: 4,
  },
];

export default function AdvancedSystemMatrixPanel({
  boardToken,
  onNavigate,
  onOpenLiveActivity,
  agentCount,
  activeAgentIndices,
  onToggleSingleAgent,
  onScaleAgents,
  agentRoles,
  onAuditUpdated,
}: AdvancedSystemMatrixPanelProps) {
  const [matrix, setMatrix] = useState<NeuralMatrixStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [stressMultiplier, setStressMultiplier] = useState<number>(1);
  const [selectedNodeId, setSelectedNodeId] = useState<TopologyDivisionId>('omni');

  // 4-Stage Pipeline State
  const [objective, setObjective] = useState(QUICK_PIPELINE_OBJECTIVES[0].objective);
  const [targetDivision, setTargetDivision] = useState<TopologyDivisionId | 'all'>('all');
  const [executingPipeline, setExecutingPipeline] = useState(false);
  const [activeExecution, setActiveExecution] = useState<NeuralPipelineExecutionRecord | null>(null);

  // Rule Compiler State
  const [ruleName, setRuleName] = useState('');
  const [ruleSource, setRuleSource] = useState<TopologyDivisionId>('security');
  const [ruleMetric, setRuleMetric] =
    useState<NeuralAutomationRule['conditionMetric']>('composite_risk_above');
  const [ruleThreshold, setRuleThreshold] = useState<number>(40);
  const [ruleTarget, setRuleTarget] = useState<TopologyDivisionId>('omni');
  const [ruleAction, setRuleAction] = useState('');
  const [ruleSeverity, setRuleSeverity] = useState<NeuralAutomationRule['severity']>('high');
  const [ruleSubmitting, setRuleSubmitting] = useState(false);
  const [ruleStatusMsg, setRuleStatusMsg] = useState<string | null>(null);

  const fetchMatrixState = useCallback(async (stress: number) => {
    try {
      setError(null);
      const res = await fetch(`/api/omni/neural-matrix?stress=${stress}`, {
        headers: getOperatorHeaders(),
      });
      if (!res.ok) {
        throw new Error('Failed to load cross-division topology state.');
      }
      const data = (await res.json()) as NeuralMatrixStateResponse;
      setMatrix(data);
      if (data.executions.length > 0) {
        setActiveExecution((prev) => prev ?? data.executions[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach system matrix backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMatrixState(stressMultiplier);
    const interval = window.setInterval(() => {
      fetchMatrixState(stressMultiplier);
    }, 15000);
    return () => window.clearInterval(interval);
  }, [fetchMatrixState, stressMultiplier]);

  const topology = matrix?.topology ?? null;
  const nodes = topology?.nodes ?? [];
  const edges = topology?.edges ?? [];
  const rules = matrix?.rules ?? [];
  const executions = matrix?.executions ?? [];

  const selectedNode: SystemTopologyNode | null = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null,
    [nodes, selectedNodeId],
  );

  const connectedEdges = useMemo(
    () => edges.filter((e) => e.from === selectedNodeId || e.to === selectedNodeId),
    [edges, selectedNodeId],
  );

  const handleRunPipeline = async (
    overrideObjective?: string,
    overrideDivision?: TopologyDivisionId | 'all',
    overrideStress?: number,
  ) => {
    const runObjective = (overrideObjective ?? objective).trim();
    const runDivision = overrideDivision ?? targetDivision;
    const runStress = overrideStress ?? stressMultiplier;
    if (runObjective.length < 4) {
      setError('Enter at least 4 characters for the pipeline execution objective.');
      return;
    }

    setExecutingPipeline(true);
    setError(null);
    try {
      const res = await fetch('/api/omni/neural-pipeline/execute', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          objective: runObjective,
          targetDivision: runDivision,
          stressMultiplier: runStress,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Pipeline execution failed.');
      }
      const record = data as NeuralPipelineExecutionRecord;
      setActiveExecution(record);
      await fetchMatrixState(runStress);
      onAuditUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to execute 4-stage neural pipeline.');
    } finally {
      setExecutingPipeline(false);
    }
  };

  const handleCompileRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken) {
      setRuleStatusMsg('Owner authorization is required to compile persistent rules.');
      return;
    }
    if (!ruleName.trim() || !ruleAction.trim()) {
      setRuleStatusMsg('Provide both a rule name and automated target action.');
      return;
    }
    setRuleSubmitting(true);
    setRuleStatusMsg(null);
    try {
      const res = await fetch('/api/omni/neural-matrix/rule', {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify({
          name: ruleName.trim(),
          sourceDivision: ruleSource,
          conditionMetric: ruleMetric,
          operator: ruleMetric === 'beds_below' ? 'lt' : 'gt',
          threshold: ruleThreshold,
          targetDivision: ruleTarget,
          actionDirective: ruleAction.trim(),
          severity: ruleSeverity,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Rule compilation failed.');
      }
      setRuleName('');
      setRuleAction('');
      setRuleStatusMsg(`Compiled & cryptographically sealed rule: ${data.rule?.compiledSeal ?? 'OK'}`);
      await fetchMatrixState(stressMultiplier);
      onAuditUpdated?.();
    } catch (err) {
      setRuleStatusMsg(err instanceof Error ? err.message : 'Unable to save rule.');
    } finally {
      setRuleSubmitting(false);
    }
  };

  const handleToggleRule = async (ruleId: string) => {
    if (!boardToken) {
      setRuleStatusMsg('Owner authorization is required to toggle rules.');
      return;
    }
    try {
      const res = await fetch(`/api/omni/neural-matrix/rule/${encodeURIComponent(ruleId)}/toggle`, {
        method: 'PATCH',
        headers: getOperatorHeaders({ Authorization: `Bearer ${boardToken}` }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update rule.');
      await fetchMatrixState(stressMultiplier);
    } catch (err) {
      setRuleStatusMsg(err instanceof Error ? err.message : 'Rule toggle failed.');
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!boardToken) {
      setRuleStatusMsg('Owner authorization is required to delete rules.');
      return;
    }
    try {
      const res = await fetch(`/api/omni/neural-matrix/rule/${encodeURIComponent(ruleId)}`, {
        method: 'DELETE',
        headers: getOperatorHeaders({ Authorization: `Bearer ${boardToken}` }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove rule.');
      await fetchMatrixState(stressMultiplier);
    } catch (err) {
      setRuleStatusMsg(err instanceof Error ? err.message : 'Rule removal failed.');
    }
  };

  if (loading && !matrix) {
    return (
      <div className="flex min-h-[260px] items-center justify-center gap-3 rounded-xl border border-white/10 bg-[#111114] p-8">
        <Loader2 className="h-5 w-5 animate-spin text-[#D4AF37]" />
        <span className="font-mono text-xs text-[#A1A1AA]">
          Initializing Cross-Division System Matrix &amp; Cryptographic Telemetry...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchMatrixState(stressMultiplier)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-400/40 px-3 py-1.5 font-mono text-xs font-semibold text-rose-100 hover:bg-rose-500/20 whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Sync</span>
          </button>
        </div>
      )}

      {/* KPI Telemetry Bar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
          <p className="text-xs text-[#A1A1AA]">Global Mesh Load</p>
          <p className="mt-1 font-mono text-3xl font-bold text-[#FAFAFA] tabular-nums">
            {topology?.globalLoadPct ?? 0}%
          </p>
          <p className="mt-1 font-mono text-xs text-[#D4AF37] tabular-nums">
            {stressMultiplier}× Stress Profile · {nodes.length} Active Divisions
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
          <p className="text-xs text-[#A1A1AA]">Cascade Risk Index</p>
          <p
            className={`mt-1 font-mono text-3xl font-bold tabular-nums ${
              (topology?.compositeRiskScore ?? 0) >= 60
                ? 'text-rose-400'
                : (topology?.compositeRiskScore ?? 0) >= 35
                  ? 'text-amber-400'
                  : 'text-emerald-400'
            }`}
          >
            {topology?.compositeRiskScore ?? 0}%
          </p>
          <p className="mt-1 font-mono text-xs text-[#A1A1AA] tabular-nums">
            {topology?.activeAlertsCount ?? 0} elevated node(s) · Epoch #{topology?.securityEpoch ?? 1}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
          <p className="text-xs text-[#A1A1AA]">Audit Ledger Chain</p>
          <p className="mt-1 font-mono text-3xl font-bold text-[#D4AF37] tabular-nums">
            {topology?.auditChainDepth ?? 0}
          </p>
          <p
            className={`mt-1 inline-flex items-center gap-1.5 text-xs ${
              topology?.auditChainVerified ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {topology?.auditChainVerified ? 'SHA-256 Chain Intact' : 'Chain Audit Warning'}
            </span>
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-5">
          <div>
            <p className="text-xs text-[#A1A1AA]">HMAC Topology Seal</p>
            <p className="mt-1 truncate font-mono text-sm font-bold text-[#FAFAFA] tabular-nums">
              {topology?.topologyDigest ?? 'SYNCING'}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
              {agentCount}/8 Agents On
            </span>
            <button
              type="button"
              onClick={() => fetchMatrixState(stressMultiplier)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sync</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Cross-Division Topology Map + Node Telemetry Inspector */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
                Live Cross-Division Dependency Topology
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Select any division node to inspect live server telemetry, weighted edge propagation, and downstream impact.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="matrix-stress-select" className="font-mono text-xs text-[#A1A1AA] whitespace-nowrap">
                Stress:
              </label>
              <select
                id="matrix-stress-select"
                value={stressMultiplier}
                onChange={(e) => setStressMultiplier(Number(e.target.value))}
                className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 font-mono text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value={1}>1× Baseline</option>
                <option value={2}>2× Regional Peak</option>
                <option value={3}>3× Supply Stress</option>
                <option value={4}>4× Cyber Burst</option>
                <option value={5}>5× Sovereign Shock</option>
              </select>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#09090B] p-3">
            <svg
              viewBox="0 0 520 330"
              className="h-[290px] w-full sm:h-[320px]"
              role="img"
              aria-label="Cross-division live telemetry topology graph"
            >
              {/* Coordinate hairline grid */}
              {[66, 132, 198, 264].map((gy) => (
                <line key={`hy-${gy}`} x1="0" y1={gy} x2="520" y2={gy} stroke="rgba(255,255,255,0.04)" />
              ))}
              {[104, 208, 312, 416].map((gx) => (
                <line key={`vx-${gx}`} x1={gx} y1="0" x2={gx} y2="330" stroke="rgba(255,255,255,0.04)" />
              ))}

              {/* Weighted Dependency Edges */}
              {edges.map((edge) => {
                const fromPos = NODE_COORDS[edge.from];
                const toPos = NODE_COORDS[edge.to];
                if (!fromPos || !toPos) return null;
                const active = edge.from === selectedNodeId || edge.to === selectedNodeId;
                const strokeColor =
                  edge.riskPropagationPct >= 55
                    ? '#F43F5E'
                    : active
                      ? '#D4AF37'
                      : 'rgba(148,163,184,0.28)';
                const midX = (fromPos.x + toPos.x) / 2;
                const midY = (fromPos.y + toPos.y) / 2;
                return (
                  <g key={edge.id}>
                    <line
                      x1={fromPos.x}
                      y1={fromPos.y}
                      x2={toPos.x}
                      y2={toPos.y}
                      stroke={strokeColor}
                      strokeWidth={active ? 2.2 : 1.1}
                      strokeDasharray={active ? undefined : '4 3'}
                    />
                    {active && (
                      <text
                        x={midX}
                        y={midY - 4}
                        textAnchor="middle"
                        fill="#D4AF37"
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {edge.protocol} · {edge.bandwidthGbps}G
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Clickable Division Nodes */}
              {nodes.map((node) => {
                const pos = NODE_COORDS[node.id];
                if (!pos) return null;
                const isSelected = node.id === selectedNodeId;
                const radius = node.id === 'omni' ? 25 : 20;
                const accent =
                  node.status === 'critical'
                    ? '#F43F5E'
                    : node.status === 'elevated'
                      ? '#F59E0B'
                      : '#10B981';
                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedNodeId(node.id)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={radius + 6}
                        fill="none"
                        stroke="#D4AF37"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={radius}
                      fill={isSelected ? '#19191F' : '#111114'}
                      stroke={isSelected ? '#D4AF37' : accent}
                      strokeWidth={isSelected ? 2.4 : 1.6}
                    />
                    <text
                      x={pos.x}
                      y={pos.y - 2}
                      textAnchor="middle"
                      fill="#FAFAFA"
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.shortTag}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 10}
                      textAnchor="middle"
                      fill={accent}
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.loadPct}%
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#A1A1AA]">
            <span>Optimal (&lt;38% risk) · Elevated (38–64%) · Critical (&ge;65%)</span>
            <span className="tabular-nums">{edges.length} encrypted inter-division pipes active</span>
          </div>
        </div>

        {/* Selected Node Inspector */}
        <div className="flex flex-col justify-between space-y-5 rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-5">
          {selectedNode ? (
            <>
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <p className="font-mono text-xs text-[#D4AF37]">{selectedNode.division}</p>
                    <h3 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
                      {selectedNode.label}
                    </h3>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold uppercase ${
                      selectedNode.status === 'critical'
                        ? 'text-rose-400'
                        : selectedNode.status === 'elevated'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {selectedNode.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs tabular-nums">
                  <div className="rounded-lg border border-white/10 bg-[#09090B] p-3">
                    <span className="block text-[11px] text-[#71717A]">Node Load</span>
                    <span className="mt-1 block text-lg font-bold text-[#FAFAFA]">
                      {selectedNode.loadPct}%
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#09090B] p-3">
                    <span className="block text-[11px] text-[#71717A]">Risk Exposure</span>
                    <span className="mt-1 block text-lg font-bold text-[#D4AF37]">
                      {selectedNode.riskScore}%
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#09090B] p-3">
                    <span className="block text-[11px] text-[#71717A]">Throughput</span>
                    <span className="mt-1 block font-semibold text-[#FAFAFA]">
                      {selectedNode.opsPerSec.toLocaleString()} ops/s
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#09090B] p-3">
                    <span className="block text-[11px] text-[#71717A]">Latency / SLA</span>
                    <span className="mt-1 block font-semibold text-emerald-400">
                      {selectedNode.latencyMs}ms · {selectedNode.uptimePct}%
                    </span>
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#09090B] p-3.5">
                  <p className="font-mono text-[11px] text-[#71717A]">LIVE STORE TELEMETRY</p>
                  <p className="mt-1 text-xs font-medium text-[#FAFAFA]">
                    {selectedNode.headlineMetric} · Seal{' '}
                    <span className="font-mono text-[#D4AF37]">{selectedNode.seal.slice(0, 12)}</span>
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[11px] text-[#71717A]">
                    CONNECTED DEPENDENCY PIPES ({connectedEdges.length})
                  </p>
                  <div className="mt-2 max-h-32 space-y-1.5 overflow-y-auto pr-1">
                    {connectedEdges.map((edge) => (
                      <div
                        key={edge.id}
                        className="flex items-center justify-between gap-2 rounded border border-white/10 bg-[#09090B] px-3 py-1.5 font-mono text-[11px] tabular-nums"
                      >
                        <span className="text-[#FAFAFA]">
                          {edge.from.toUpperCase()} &rarr; {edge.to.toUpperCase()}
                        </span>
                        <span className="text-[#A1A1AA]">
                          {edge.protocol} · Risk {edge.riskPropagationPct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setTargetDivision(selectedNode.id);
                    setObjective(
                      `Stress-audit ${selectedNode.label} downstream dependencies and stabilize ${selectedNode.headlineMetric}.`,
                    );
                    handleRunPipeline(
                      `Stress-audit ${selectedNode.label} downstream dependencies and stabilize ${selectedNode.headlineMetric}.`,
                      selectedNode.id,
                      stressMultiplier,
                    );
                  }}
                  disabled={executingPipeline}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Trace &amp; Audit Node</span>
                </button>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate(selectedNode.route, selectedNode.workspaceTab)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap"
                  >
                    <span>Open Module</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-[#A1A1AA]">Select a node on the graph to inspect telemetry.</p>
          )}
        </div>
      </div>

      {/* 4-Stage Autonomous Neural Pipeline Runner */}
      <div className="space-y-6 rounded-xl border border-white/10 bg-[#111114] p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#D4AF37]" />
              <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
                4-Stage Autonomous Reasoning &amp; Cryptographic Decision Pipeline
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Runs live telemetry ingestion, SHA-256 chain &amp; policy correlation, multi-division decision synthesis, and HMAC sealing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_PIPELINE_OBJECTIVES.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setObjective(preset.objective);
                  setTargetDivision(preset.division);
                  setStressMultiplier(preset.stress);
                }}
                className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleRunPipeline();
          }}
          className="grid gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-6">
            <label htmlFor="pipeline-objective" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
              Pipeline Mission Objective
            </label>
            <input
              id="pipeline-objective"
              type="text"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Describe the cross-system scenario or anomaly to resolve..."
              className="min-h-[42px] w-full rounded-lg border border-white/15 bg-[#09090B] px-3.5 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="pipeline-target-div" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
              Target Scope
            </label>
            <select
              id="pipeline-target-div"
              value={targetDivision}
              onChange={(e) => setTargetDivision(e.target.value as TopologyDivisionId | 'all')}
              className="min-h-[42px] w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="all">All 8 Enterprise Divisions</option>
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end md:col-span-3">
            <button
              type="submit"
              disabled={executingPipeline}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50 whitespace-nowrap"
            >
              {executingPipeline ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Activity className="h-4 w-4" />
              )}
              <span>{executingPipeline ? 'Synthesizing 4 Stages...' : 'Execute 4-Stage Pipeline'}</span>
            </button>
          </div>
        </form>

        {activeExecution ? (
          <div className="space-y-5 border-t border-white/10 pt-5">
            {/* 4-Stage Trace Cards */}
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {activeExecution.stages.map((st) => (
                <div
                  key={st.stage}
                  className="rounded-lg border border-white/10 bg-[#09090B] p-4"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                    <span className="font-semibold text-[#D4AF37]">STAGE 0{st.stage}</span>
                    <span
                      className={
                        st.status === 'completed' ? 'text-emerald-400' : 'text-amber-400'
                      }
                    >
                      {st.durationMs}ms
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#FAFAFA]">{st.name}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#A1A1AA]">{st.summary}</p>
                  <p className="mt-2 font-mono text-[11px] text-[#CBD5E1] tabular-nums">
                    {st.metricLabel}: <span className="font-semibold text-[#FAFAFA]">{st.metricValue}</span>
                  </p>
                </div>
              ))}
            </div>

            {/* Executive Verdict + Quantified Shift */}
            <div className="grid gap-4 rounded-xl border border-[#D4AF37]/30 bg-[#09090B] p-5 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-8">
                <p className="font-mono text-[11px] text-[#D4AF37] tabular-nums">
                  {activeExecution.engineMode === 'gemini-cloud'
                    ? 'GEMINI STRATEGIC SYNTHESIS'
                    : 'SOVEREIGN EDGE COMPUTE'}{' '}
                  · SEAL {activeExecution.hmacSeal} · {new Date(activeExecution.executedAt).toLocaleTimeString()}
                </p>
                <p className="text-sm leading-relaxed text-[#FAFAFA]">
                  {activeExecution.executiveVerdict}
                </p>
                {activeExecution.matchedRulesTriggered.length > 0 && (
                  <p className="font-mono text-xs text-amber-300">
                    Rules Auto-Matched: {activeExecution.matchedRulesTriggered.join(' · ')}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums lg:col-span-4">
                <div className="rounded-lg border border-white/10 bg-[#111114] p-3 text-center">
                  <span className="block text-[10px] text-[#71717A]">READINESS</span>
                  <span className="mt-1 block text-lg font-bold text-emerald-400">
                    {activeExecution.readinessScore}%
                  </span>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#111114] p-3 text-center">
                  <span className="block text-[10px] text-[#71717A]">RISK DROP</span>
                  <span className="mt-1 block text-lg font-bold text-[#D4AF37]">
                    {activeExecution.compositeRiskBefore}%&rarr;{activeExecution.compositeRiskAfter}%
                  </span>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#111114] p-3 text-center">
                  <span className="block text-[10px] text-[#71717A]">SAVED/MO</span>
                  <span className="mt-1 block text-base font-bold text-[#FAFAFA]">
                    ${Math.round(activeExecution.estimatedSavingsUsd / 1000)}k
                  </span>
                </div>
              </div>
            </div>

            {/* Division Impact Table */}
            <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#09090B]">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 font-mono text-[11px] uppercase text-[#71717A]">
                    <th className="px-4 py-3">Division</th>
                    <th className="px-4 py-3">Load Shift</th>
                    <th className="px-4 py-3">Risk Delta</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Automated Intervention</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {activeExecution.divisionImpacts.map((row) => (
                    <tr key={row.division} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 font-medium text-[#FAFAFA]">{row.division}</td>
                      <td className="px-4 py-2.5 font-mono text-[#CBD5E1] tabular-nums">
                        {row.loadBeforePct}% &rarr; {row.loadAfterPct}%
                      </td>
                      <td className="px-4 py-2.5 font-mono text-emerald-400 tabular-nums">
                        {row.riskDeltaPct}%
                      </td>
                      <td
                        className={`px-4 py-2.5 font-mono font-semibold ${
                          row.priority === 'CRITICAL'
                            ? 'text-rose-400'
                            : row.priority === 'WATCH'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {row.priority}
                      </td>
                      <td className="px-4 py-2.5 text-[#A1A1AA]">{row.recommendedAction}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-white/10 bg-[#09090B] p-6 text-center text-xs text-[#A1A1AA]">
            Run your first 4-stage pipeline above to inspect stage-by-stage timings, risk compression, and cryptographic ledger seals.
          </div>
        )}
      </div>

      {/* Persistent IF-THEN Cross-System Automation Rules + Agent Fleet Controls */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Automation Policy Compiler */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[#D4AF37]" />
              <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
                IF-THEN Cross-System Automation Compiler
              </h2>
            </div>
            <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">
              {rules.filter((r) => r.enabled).length}/{rules.length} Active Policies
            </span>
          </div>

          <div className="space-y-2.5">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#FAFAFA]">{rule.name}</span>
                    <span
                      className={`font-mono text-[10px] font-semibold uppercase ${
                        rule.severity === 'critical'
                          ? 'text-rose-400'
                          : rule.severity === 'high'
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                      }`}
                    >
                      {rule.severity}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                    IF {rule.sourceDivision.toUpperCase()} {CONDITION_LABELS[rule.conditionMetric]}{' '}
                    {rule.threshold} &rarr; {rule.targetDivision.toUpperCase()} · Triggers:{' '}
                    {rule.triggerCount} · Seal {rule.compiledSeal.slice(0, 10)}
                  </p>
                  <p className="text-xs text-[#CBD5E1]">{rule.actionDirective}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleRule(rule.id)}
                    className={`min-h-[40px] rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold whitespace-nowrap ${
                      rule.enabled
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-white/15 bg-[#111114] text-[#71717A]'
                    }`}
                  >
                    {rule.enabled ? 'Active' : 'Paused'}
                  </button>
                  {boardToken && (
                    <button
                      type="button"
                      onClick={() => handleDeleteRule(rule.id)}
                      aria-label={`Delete rule ${rule.name}`}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/15 bg-[#111114] text-[#A1A1AA] hover:border-rose-400/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {ruleStatusMsg && (
            <p className="font-mono text-xs text-[#D4AF37]">{ruleStatusMsg}</p>
          )}

          {boardToken ? (
            <form onSubmit={handleCompileRule} className="space-y-3 border-t border-white/10 pt-4">
              <p className="font-mono text-xs font-semibold text-[#D4AF37]">
                COMPILE NEW PERSISTENT RULE (OWNER VERIFIED)
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  placeholder="Rule Name (e.g., Threat Surge Guard)"
                  className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
                <input
                  type="text"
                  value={ruleAction}
                  onChange={(e) => setRuleAction(e.target.value)}
                  placeholder="Automated Action Directive..."
                  className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div className="grid gap-2.5 sm:grid-cols-4">
                <select
                  value={ruleSource}
                  onChange={(e) => setRuleSource(e.target.value as TopologyDivisionId)}
                  className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs text-[#FAFAFA]"
                >
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      From: {n.shortTag}
                    </option>
                  ))}
                </select>
                <select
                  value={ruleMetric}
                  onChange={(e) =>
                    setRuleMetric(e.target.value as NeuralAutomationRule['conditionMetric'])
                  }
                  className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs text-[#FAFAFA]"
                >
                  <option value="composite_risk_above">Risk % &gt;</option>
                  <option value="threats_above">Threats &gt;</option>
                  <option value="beds_below">Beds &lt;</option>
                  <option value="orders_above">Orders &gt;</option>
                  <option value="dispatches_above">Streams &gt;</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={ruleThreshold}
                  onChange={(e) => setRuleThreshold(Number(e.target.value))}
                  className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 font-mono text-xs text-[#FAFAFA]"
                />
                <select
                  value={ruleSeverity}
                  onChange={(e) =>
                    setRuleSeverity(e.target.value as NeuralAutomationRule['severity'])
                  }
                  className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs text-[#FAFAFA]"
                >
                  <option value="standard">Standard</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                  value={ruleTarget}
                  onChange={(e) => setRuleTarget(e.target.value as TopologyDivisionId)}
                  className="min-h-[40px] rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs text-[#FAFAFA]"
                >
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      Target Division: {n.label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={ruleSubmitting}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{ruleSubmitting ? 'Compiling...' : 'Compile Policy Rule'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#09090B] p-4">
              <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                <Lock className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span>Sign in as Verified Owner to compile, pause, or delete persistent cross-system rules.</span>
              </div>
              {onOpenLiveActivity && (
                <button
                  type="button"
                  onClick={onOpenLiveActivity}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#111114] px-3.5 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Owner Sign-In</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Autonomous Agent Fleet + Recent Sealed Executions */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-white/10 bg-[#111114] p-6">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#D4AF37]" />
                <h2 className="font-display text-base font-semibold text-[#FAFAFA]">
                  Autonomous Agent Fleet
                </h2>
              </div>
              <button
                type="button"
                onClick={onScaleAgents}
                className="min-h-[40px] rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
              >
                {agentCount === 8 ? 'Baseline (3)' : 'Surge All (8)'}
              </button>
            </div>
            <div className="mt-3 divide-y divide-white/10">
              {agentRoles.map((agent, idx) => {
                const isOn = activeAgentIndices.includes(idx);
                return (
                  <button
                    key={agent.name}
                    type="button"
                    onClick={() => onToggleSingleAgent(idx)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2 text-left hover:bg-white/[0.02]"
                  >
                    <div>
                      <p className={`text-xs font-medium ${isOn ? 'text-[#FAFAFA]' : 'text-[#71717A]'}`}>
                        <span className="font-mono text-[#D4AF37]">0{idx + 1}.</span> {agent.name}
                      </p>
                      <p className="text-[11px] text-[#A1A1AA]">{agent.scope}</p>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-semibold whitespace-nowrap ${
                        isOn ? 'text-emerald-400' : 'text-[#71717A]'
                      }`}
                    >
                      {isOn ? 'Active' : 'Standby'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111114] p-6">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#D4AF37]" />
                <h2 className="font-display text-base font-semibold text-[#FAFAFA]">
                  Sealed Execution Ledger
                </h2>
              </div>
              <span className="font-mono text-xs text-[#71717A] tabular-nums">
                {executions.length} runs
              </span>
            </div>
            {executions.length > 0 ? (
              <div className="mt-3 space-y-2">
                {executions.slice(0, 5).map((exec) => (
                  <button
                    key={exec.id}
                    type="button"
                    onClick={() => setActiveExecution(exec)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      activeExecution?.id === exec.id
                        ? 'border-[#D4AF37] bg-[#16161B]'
                        : 'border-white/10 bg-[#09090B] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                      <span className="font-semibold text-[#D4AF37]">{exec.hmacSeal.slice(0, 12)}</span>
                      <span className="text-emerald-400">
                        {exec.readinessScore}% Ready · -{exec.compositeRiskBefore - exec.compositeRiskAfter}% Risk
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[#FAFAFA]">{exec.objective}</p>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#A1A1AA]">
                No neural pipeline executions logged yet. Execute a 4-stage pipeline to append a sealed ledger trace.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
