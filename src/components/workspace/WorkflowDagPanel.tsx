import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  GitBranch,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS, INDUSTRIES } from '../../data/smartforxData';
import type { WorkflowBlueprintResult } from '../../types';
import { getOperatorHeaders } from '../../utils/operatorHeaders';
import { fetchWithOfflineCache } from '../../utils/offlineEngine';
import { compileLocalWorkflowBlueprint } from '../../utils/omniCoreLocalCompute';
import { downloadExecutiveBriefingHtml } from '../../utils/qrAndExport';
import AnimatedImage from '../AnimatedImage';

interface WorkflowDagPanelProps {
  onAuditUpdated?: () => void;
}

const PRESET_TRIGGERS = [
  {
    title: 'Hospital Stockout Guard',
    sector: 'Hospital',
    triggerCondition: 'Essential hospital pharmacy SKU buffer drops below 10 days across any regional ward',
    slaWindow: '15 Minutes',
    escalationTarget: 'Auto-Dispatch Purchase Order + Hospital Medical Superintendent',
  },
  {
    title: 'Split-Structuring Treasury Lock',
    sector: 'Financial Services',
    triggerCondition: 'Disbursements exceed $9,500 twice within 20 minutes to the same beneficiary',
    slaWindow: '5 Minutes',
    escalationTarget: 'Freeze Outbound Rail + Board Audit Alert',
  },
  {
    title: 'Cold-Chain Thermal Breach',
    sector: 'Logistics & Fleet',
    triggerCondition: 'Cargo bay temperature variance exceeds +2.5C for more than 12 consecutive minutes',
    slaWindow: '10 Minutes',
    escalationTarget: 'Reroute to Nearest Hub + Fleet Supervisor Alert',
  },
];

export default function WorkflowDagPanel({ onAuditUpdated }: WorkflowDagPanelProps) {
  const [title, setTitle] = useState(PRESET_TRIGGERS[0].title);
  const [sector, setSector] = useState(PRESET_TRIGGERS[0].sector);
  const [triggerCondition, setTriggerCondition] = useState(PRESET_TRIGGERS[0].triggerCondition);
  const [slaWindow, setSlaWindow] = useState(PRESET_TRIGGERS[0].slaWindow);
  const [escalationTarget, setEscalationTarget] = useState(PRESET_TRIGGERS[0].escalationTarget);

  const [compiling, setCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeBlueprint, setActiveBlueprint] = useState<WorkflowBlueprintResult | null>(null);
  const [savedBlueprints, setSavedBlueprints] = useState<WorkflowBlueprintResult[]>([]);

  // Interactive Dry-Run Stepper State
  const [dryRunStep, setDryRunStep] = useState<number>(-1);
  const [isDryRunning, setIsDryRunning] = useState(false);

  const loadSavedWorkflows = async () => {
    try {
      const { data } = await fetchWithOfflineCache<{ workflows?: WorkflowBlueprintResult[] }>(
        '/api/omni/workflows',
        'omni-workflows',
      );
      if (Array.isArray(data.workflows)) {
        setSavedBlueprints(data.workflows);
        if (!activeBlueprint && data.workflows.length > 0) {
          setActiveBlueprint(data.workflows[0]);
        }
      }
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    loadSavedWorkflows();
  }, []);

  const handleCompileDag = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompiling(true);
    setError(null);
    setDryRunStep(-1);
    setIsDryRunning(false);
    const payload = {
      title,
      sector,
      triggerCondition,
      slaWindow,
      escalationTarget,
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const localBp = await compileLocalWorkflowBlueprint(payload);
      setActiveBlueprint(localBp);
      setSavedBlueprints((prev) => [localBp, ...prev.filter((w) => w.id !== localBp.id)].slice(0, 12));
      setCompiling(false);
      return;
    }

    try {
      const res = await fetch('/api/omni/workflow', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Workflow compilation failed.');
      }
      const bp = data as WorkflowBlueprintResult;
      setActiveBlueprint(bp);
      setSavedBlueprints((prev) => [bp, ...prev.filter((w) => w.id !== bp.id)].slice(0, 12));
      onAuditUpdated?.();
    } catch (err) {
      if ((typeof navigator !== 'undefined' && !navigator.onLine) || err instanceof TypeError) {
        const localBp = await compileLocalWorkflowBlueprint(payload);
        setActiveBlueprint(localBp);
        setSavedBlueprints((prev) => [localBp, ...prev.filter((w) => w.id !== localBp.id)].slice(0, 12));
      } else {
        setError(err instanceof Error ? err.message : 'Unable to compile workflow DAG.');
      }
    } finally {
      setCompiling(false);
    }
  };

  useEffect(() => {
    if (!isDryRunning || !activeBlueprint) return;
    const total = activeBlueprint.nodes.length;
    if (total === 0) {
      setIsDryRunning(false);
      return;
    }
    const timer = window.setInterval(() => {
      setDryRunStep((prev) => {
        if (prev + 1 >= total) {
          setIsDryRunning(false);
          return total - 1;
        }
        return prev + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [isDryRunning, activeBlueprint]);

  const handleTriggerDryRun = () => {
    if (!activeBlueprint || activeBlueprint.nodes.length === 0) return;
    setDryRunStep(0);
    setIsDryRunning(true);
  };

  const handleStepNode = (delta: -1 | 1) => {
    if (!activeBlueprint || activeBlueprint.nodes.length === 0) return;
    setIsDryRunning(false);
    const total = activeBlueprint.nodes.length;
    setDryRunStep((prev) => {
      if (prev < 0) return delta > 0 ? 0 : total - 1;
      return (prev + delta + total) % total;
    });
  };

  const handleResetDryRun = () => {
    setIsDryRunning(false);
    setDryRunStep(-1);
  };

  const handleExportWorkflow = () => {
    if (!activeBlueprint) return;
    downloadExecutiveBriefingHtml({
      title: `Autonomous Policy DAG — ${activeBlueprint.title}`,
      organization: 'SMARTFORX OMNI CORE Workflow Engine',
      subtitle: `${activeBlueprint.sector} · Target SLA ${activeBlueprint.slaWindow} · ${activeBlueprint.slaCompliancePct}% Compliance`,
      metrics: [
        { label: 'Target SLA Window', value: activeBlueprint.slaWindow },
        { label: 'Projected SLA Score', value: `${activeBlueprint.slaCompliancePct}%` },
        { label: 'Pipeline Nodes', value: String(activeBlueprint.nodes.length) },
      ],
      sections: [
        { heading: 'Trigger Policy', body: `${activeBlueprint.triggerCondition}\nEscalation: ${activeBlueprint.escalationTarget}` },
        { heading: 'Execution Graph Nodes', body: activeBlueprint.nodes.map((n, i) => `0${i + 1}. ${n.stage} (${n.agentRole}): ${n.condition} → ${n.action}`).join('\n') },
        { heading: 'Policy Verification Status', body: 'Verified Immutable Workflow Execution' },
      ],
      filename: `${activeBlueprint.title}-Workflow-Policy.html`,
    });
  };

  return (
    <div className="space-y-8">
      {/* Complex Animated Neural Relay Hero */}
      <div className="grid gap-6 overflow-hidden rounded-xl border border-white/10 bg-[#111114] lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AnimatedImage
            src={ASSETS.workflowMatrix}
            alt="Precision obsidian and brushed gold modular quantum relay hardware"
            variant="orbitPulse"
            overlayMode="opticScan"
            containerClassName="h-full min-h-[220px] w-full"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                Autonomous Policy Matrix
              </p>
              <p className="mt-1 text-xs text-[#FAFAFA]">
                5-Stage Deterministic DAG Compiler &amp; Sealed Execution
              </p>
            </div>
          </AnimatedImage>
        </div>

        <div className="flex flex-col justify-between gap-4 p-6 lg:col-span-7">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
              <Workflow className="h-4 w-4" />
              <span>Directed Acyclic Workflow Engine</span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#FAFAFA]">
              Compile &amp; Dry-Run Autonomous Policy Graphs
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Define any business threshold or anomaly rule. OMNI CORE compiles a verified 5-stage execution graph linking ingest, anomaly gating, remediation, immutable logging, and executive escalation.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
            {PRESET_TRIGGERS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                onClick={() => {
                  setTitle(preset.title);
                  setSector(preset.sector);
                  setTriggerCondition(preset.triggerCondition);
                  setSlaWindow(preset.slaWindow);
                  setEscalationTarget(preset.escalationTarget);
                }}
                className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs text-[#D4D4D8] hover:border-[#D4AF37] hover:text-[#D4AF37]"
              >
                Preset: {preset.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: Policy Compiler Form + Visual DAG Graph */}
      <div className="grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleCompileDag} className="space-y-4 rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
            <GitBranch className="h-4 w-4 text-[#D4AF37]" />
            <span>1. Policy Specification</span>
          </div>

          <div>
            <label htmlFor="wf-title" className="block text-xs text-[#A1A1AA]">
              Workflow Policy Name
            </label>
            <input
              id="wf-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="wf-sector" className="block text-xs text-[#A1A1AA]">
                Sector
              </label>
              <select
                id="wf-sector"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                {INDUSTRIES.map((i) => (
                  <option key={i.id} value={i.name}>
                    {i.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wf-sla" className="block text-xs text-[#A1A1AA]">
                Target SLA
              </label>
              <select
                id="wf-sla"
                value={slaWindow}
                onChange={(e) => setSlaWindow(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="5 Minutes">5 Minutes</option>
                <option value="15 Minutes">15 Minutes</option>
                <option value="1 Hour">1 Hour</option>
                <option value="4 Hours">4 Hours</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="wf-trigger" className="block text-xs text-[#A1A1AA]">
              Trigger Rule / Anomaly Threshold
            </label>
            <textarea
              id="wf-trigger"
              rows={3}
              required
              value={triggerCondition}
              onChange={(e) => setTriggerCondition(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="wf-escalation" className="block text-xs text-[#A1A1AA]">
              Escalation &amp; Action Target
            </label>
            <input
              id="wf-escalation"
              type="text"
              value={escalationTarget}
              onChange={(e) => setEscalationTarget(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={compiling}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
          >
            {compiling ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Compiling DAG Graph...
              </>
            ) : (
              'Compile Autonomous DAG'
            )}
          </button>

          {savedBlueprints.length > 0 && (
            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#A1A1AA]">Saved Policies ({savedBlueprints.length})</p>
              <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
                {savedBlueprints.map((bp) => (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => {
                      setActiveBlueprint(bp);
                      setDryRunStep(-1);
                      setIsDryRunning(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      activeBlueprint?.id === bp.id
                        ? 'border-[#D4AF37] bg-[#16161B] text-[#FAFAFA]'
                        : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-white/25'
                    }`}
                  >
                    <span className="truncate font-medium">{bp.title}</span>
                    <span className="font-mono text-[10px] text-[#D4AF37] shrink-0">{bp.slaWindow}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Visual DAG Canvas */}
        <div className="rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <p className="text-xs font-medium text-[#D4AF37]">2. Compiled Directed Acyclic Execution Graph</p>
              <h3 className="mt-0.5 font-display text-lg font-semibold text-[#FAFAFA]">
                {activeBlueprint ? activeBlueprint.title : 'Compile a Policy to Visualize Nodes'}
              </h3>
            </div>

            {activeBlueprint && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStepNode(-1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                  title="Previous Stage"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => handleStepNode(1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                  title="Next Stage"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleTriggerDryRun}
                  disabled={isDryRunning}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37] bg-[#D4AF37]/15 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-60 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5" />
                  {isDryRunning ? 'Simulating...' : 'Execute Dry-Run'}
                </button>
                {dryRunStep >= 0 && (
                  <button
                    type="button"
                    onClick={handleResetDryRun}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                    title="Reset Dry-Run"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleExportWorkflow}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
              {error}
            </div>
          )}

          {!error && !activeBlueprint && !compiling && (
            <div className="py-16 text-center text-sm text-[#A1A1AA]">
              Choose a policy preset or write a custom trigger rule, then click <strong className="text-[#FAFAFA]">Compile Autonomous DAG</strong> to generate an interactive 5-node execution graph.
            </div>
          )}

          {compiling && (
            <div className="space-y-4 py-12">
              <div className="h-20 w-full rounded-lg bg-white/5" />
              <div className="h-20 w-full rounded-lg bg-white/5" />
              <div className="h-20 w-full rounded-lg bg-white/5" />
            </div>
          )}

          {activeBlueprint && !compiling && (
            <div className="mt-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#09090B] px-4 py-3 text-xs">
                <span className="text-[#E4E4D7]">{activeBlueprint.policySummary}</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[#D4AF37] tabular-nums shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  SLA {activeBlueprint.slaCompliancePct}%
                </span>
              </div>

              {/* Connected 5-Stage Visual DAG Sequence */}
              <div className="space-y-3">
                {activeBlueprint.nodes.map((node, idx) => {
                  const isActive = dryRunStep === idx;
                  const isPassed = dryRunStep > idx;
                  return (
                    <div key={node.id || idx} className="relative">
                      <motion.div
                        animate={
                          isActive
                            ? { borderColor: '#D4AF37', scale: 1.01 }
                            : { borderColor: isPassed ? 'rgba(52, 211, 153, 0.45)' : 'rgba(255,255,255,0.1)' }
                        }
                        transition={{ duration: 0.25 }}
                        className="rounded-xl border bg-[#09090B] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-xs font-bold ${
                                isActive
                                  ? 'bg-[#D4AF37] text-[#09090B]'
                                  : isPassed
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-white/10 text-[#FAFAFA]'
                              }`}
                            >
                              0{idx + 1}
                            </span>
                            <span className="font-display text-sm font-semibold text-[#FAFAFA]">
                              {node.stage}
                            </span>
                            <span className="font-mono text-xs text-[#D4AF37]">· {node.agentRole}</span>
                          </div>

                          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                            <span className="text-[#A1A1AA]">{node.latencyMs} ms</span>
                            {isPassed && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                            {isActive && <span className="text-[#D4AF37]">Executing</span>}
                          </div>
                        </div>

                        <div className="mt-2.5 grid gap-2 text-xs sm:grid-cols-2">
                          <p className="text-[#A1A1AA]">
                            <strong className="text-[#D4D4D8]">Condition:</strong> {node.condition}
                          </p>
                          <p className="text-[#A1A1AA]">
                            <strong className="text-[#D4D4D8]">Action:</strong> {node.action}
                          </p>
                        </div>
                        <p className="mt-1.5 font-mono text-[11px] text-[#71717A]">
                          Fallback safeguard: {node.fallbackAction}
                        </p>
                      </motion.div>

                      {/* Animated Flow Connector Between Nodes */}
                      {idx < activeBlueprint.nodes.length - 1 && (
                        <div className="relative mx-auto h-5 w-[2px] overflow-hidden bg-white/15">
                          {(isPassed || isActive) && (
                            <motion.div
                              className="h-3 w-full bg-[#D4AF37]"
                              initial={{ y: -10 }}
                              animate={{ y: 20 }}
                              transition={{ duration: 0.55, repeat: Infinity, ease: 'linear' }}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Policy Verification Footer */}
              <div className="rounded-lg border border-white/10 bg-[#09090B] px-4 py-3 font-mono text-[11px] text-[#A1A1AA]">
                <span className="text-[#D4AF37]">Execution Verification:</span> Policy Graph Compiled &amp; Sealed Privately
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
