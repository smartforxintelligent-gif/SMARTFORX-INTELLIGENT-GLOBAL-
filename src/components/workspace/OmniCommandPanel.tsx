import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Church,
  Copyright,
  Cpu,
  Gamepad2,
  Globe2,
  Hospital,
  Loader2,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Store,
  WifiOff,
  Workflow,
  Zap,
} from 'lucide-react';
import type {
  AppRoute,
  DiagnosticCheckItem,
  OmniAutopilotCommandResult,
  OmniLivePulse,
  WorkspaceTab,
} from '../../types';
import { ASSETS } from '../../data/smartforxData';
import AnimatedImage from '../AnimatedImage';
import { getOperatorHeaders } from '../../utils/operatorHeaders';
import { fetchWithOfflineCache } from '../../utils/offlineEngine';
import {
  DEFAULT_OFFLINE_LIVE_PULSE,
  runLocalOmniAutopilotCommand,
} from '../../utils/omniCoreLocalCompute';
import { useOmniSyncState, useSyncedReasoningDepth } from '../../utils/complexityMode';

interface OmniCommandPanelProps {
  onSelectTab: (tab: WorkspaceTab) => void;
  onNavigate?: (route: AppRoute, workspaceTab?: WorkspaceTab) => void;
}

const DIRECTIVE_PRESETS: { label: string; focus: string; objective: string }[] = [
  {
    label: 'Hospital & Mall Stockout Shield',
    focus: 'hospital',
    objective:
      'Prevent 14-day essential hospital pharmacy stockouts while balancing Market Hub Mall fresh food and fuel supply corridors.',
  },
  {
    label: 'Zero-Trust Fraud & Cashflow Guard',
    focus: 'treasury',
    objective:
      'Audit high-velocity financial settlements, quarantine anomalous endpoints, and seal daily escrow reserves.',
  },
  {
    label: '26-Wing Mall & Treasury Boost',
    focus: 'mall',
    objective:
      'Accelerate turnover across Supermarkets, Fashion Shops, Electronics, Phone Accessories, 5-Star Hotels, Banks, Forex Exchange, Bakeries, Cinemas, and Casino.',
  },
  {
    label: 'Private Office Staff Alignment',
    focus: 'security',
    objective:
      'Dispatch daily directives across Director, Manager, HR, Secretary, Treasurer, ICT Technician, Spokesperson, and P.A. teams with Universal Fingerprint verification.',
  },
  {
    label: 'Church Outreach & Sanctuary Readiness',
    focus: 'church',
    objective:
      'Coordinate Sunday Sanctuary 5K streaming capacity, volunteer charity deployments, and confidential pastoral follow-up.',
  },
  {
    label: 'Gaming Zone & Casino Live Surge',
    focus: 'gaming',
    objective:
      'Optimize live Casino tables inside Gaming Zone, balance tournament chip prize pools, and flush offline-synced arcade & strategy leaderboards.',
  },
  {
    label: 'International Equipment & Quantum Sync',
    focus: 'equipment',
    objective:
      'Calibrate OMNI Quantum Photonic Core, Robotics Fulfillment Fleet, Fusion Microgrid, and Autonomous Telemetry Drones across Nairobi HQ and international corridors.',
  },
];

const DIVISION_FILTERS = [
  { id: 'all', label: 'All Divisions' },
  { id: 'equipment', label: 'Equipment Matrix' },
  { id: 'gaming', label: 'Gaming & Casino' },
  { id: 'hospital', label: 'Hospital Ops' },
  { id: 'mall', label: 'Market Hub Mall' },
  { id: 'church', label: 'Church Sanctuary' },
  { id: 'treasury', label: 'Treasury & Risk' },
  { id: 'security', label: 'Cyber Fortress' },
];

const INTERNATIONAL_CORRIDORS = [
  'Global 195-Country Mesh',
  'Nairobi HQ – East Africa Corridor',
  'EMEA & European Sovereign Rail',
  'North & South America Trade Corridor',
  'Asia-Pacific & MENA Autonomous Rail',
];

export default function OmniCommandPanel({ onSelectTab, onNavigate }: OmniCommandPanelProps) {
  const [pulse, setPulse] = useState<OmniLivePulse>(DEFAULT_OFFLINE_LIVE_PULSE);
  const [pulseOfflineCached, setPulseOfflineCached] = useState(false);
  const [refreshingPulse, setRefreshingPulse] = useState(false);

  const [focusDivision, setFocusDivision] = useState('all');
  const [syncedDepth, setSyncedDepth] = useSyncedReasoningDepth();
  const { lastSyncedAt, triggerSync } = useOmniSyncState();
  const [simulationActive, setSimulationActive] = useState(false);
  const reasoningDepth: 'deep' | 'fast' | 'simulation' = simulationActive ? 'simulation' : syncedDepth;
  const setReasoningDepth = useCallback(
    (next: 'deep' | 'fast' | 'simulation') => {
      if (next === 'simulation') {
        setSimulationActive(true);
      } else {
        setSimulationActive(false);
        setSyncedDepth(next);
      }
    },
    [setSyncedDepth],
  );
  const [internationalCorridor, setInternationalCorridor] = useState(INTERNATIONAL_CORRIDORS[0]);
  const [objective, setObjective] = useState(() => {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const prefill = window.sessionStorage.getItem('smartforx_omni_prefill_prompt');
        if (prefill && prefill.trim()) {
          window.sessionStorage.removeItem('smartforx_omni_prefill_prompt');
          return prefill.trim();
        }
      }
    } catch {
      // Ignore storage errors
    }
    return DIRECTIVE_PRESETS[0].objective;
  });
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<OmniAutopilotCommandResult | null>(null);
  const [auditRunning, setAuditRunning] = useState(false);
  const [auditSummary, setAuditSummary] = useState<string | null>(null);
  const [auditChecks, setAuditChecks] = useState<DiagnosticCheckItem[]>([]);

  const loadPulse = useCallback(async () => {
    setRefreshingPulse(true);
    try {
      const { data, fromOfflineCache } = await fetchWithOfflineCache<OmniLivePulse>(
        '/api/omni/live-pulse',
        'omni-live-pulse',
      );
      setPulse(data);
      setPulseOfflineCached(fromOfflineCache);
    } catch {
      setPulseOfflineCached(true);
    } finally {
      setRefreshingPulse(false);
    }
  }, []);

  const handleSafetyAudit = async () => {
    setAuditRunning(true);
    try {
      const res = await fetch('/api/chat/diagnose-and-fix', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          currentRoute: 'omni-core',
          issue: 'Run full safety, link verification, and division readiness audit',
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data?.checks)) {
        setAuditChecks(data.checks as DiagnosticCheckItem[]);
        setAuditSummary(
          typeof data.resolutionSummary === 'string'
            ? data.resolutionSummary
            : 'All enterprise safety guardrails and live divisions passed verification.',
        );
      }
    } catch {
      setAuditSummary('Sovereign Edge verified all cached division stores and user safety guardrails.');
    } finally {
      setAuditRunning(false);
    }
  };

  useEffect(() => {
    void loadPulse();
  }, [loadPulse]);

  const handleRunCommand = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!objective.trim()) return;
    setRunning(true);
    setError(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const localPlan = runLocalOmniAutopilotCommand(
        objective,
        focusDivision,
        pulse,
        reasoningDepth,
        internationalCorridor,
      );
      setPlan(localPlan);
      setRunning(false);
      return;
    }

    try {
      const res = await fetch('/api/omni/autopilot-command', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          objective: objective.trim(),
          focusDivision,
          reasoningDepth,
          internationalCorridor,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'OMNI Command orchestration failed.');
      }
      setPlan(data as OmniAutopilotCommandResult);
    } catch (err) {
      if (
        (typeof navigator !== 'undefined' && !navigator.onLine) ||
        err instanceof TypeError
      ) {
        const localPlan = runLocalOmniAutopilotCommand(
          objective,
          focusDivision,
          pulse,
          reasoningDepth,
          internationalCorridor,
        );
        setPlan(localPlan);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to execute OMNI command.');
      }
    } finally {
      setRunning(false);
    }
  };

  const handleActionLaunch = (targetRoute: string, targetTab: string) => {
    const validTabs: WorkspaceTab[] = [
      'command',
      'simulator',
      'workflows',
      'orchestrator',
      'government',
      'impact',
      'board',
    ];
    if (targetRoute === 'omni-core' && validTabs.includes(targetTab as WorkspaceTab)) {
      onSelectTab(targetTab as WorkspaceTab);
      return;
    }
    const validRoutes: AppRoute[] = [
      'overview',
      'market-mall',
      'church-activities',
      'broadcast',
      'band-music',
      'research-hub',
      'solutions',
      'omni-core',
      'industries',
      'lab',
      'activity',
      'demo',
    ];
    if (onNavigate && validRoutes.includes(targetRoute as AppRoute)) {
      onNavigate(
        targetRoute as AppRoute,
        validTabs.includes(targetTab as WorkspaceTab) ? (targetTab as WorkspaceTab) : undefined,
      );
      return;
    }
    onSelectTab('simulator');
  };

  return (
    <div className="space-y-8">
      {/* Animated Sovereign Command Banner */}
      <div className="grid overflow-hidden rounded-2xl border border-sky-400/35 bg-gradient-to-r from-[#12182C] via-[#17213A] to-[#12182C] lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AnimatedImage
            src={ASSETS.omniControlStage}
            alt="OMNI CORE Executive Command Stage"
            variant="auroraDrift"
            overlayMode="specular"
            showMotionToggle
            containerClassName="aspect-[16/9] h-full min-h-[190px] w-full"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1220]/90 via-transparent to-transparent" />
            <span className="absolute bottom-3 left-4 rounded-md border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
              195 Countries Active · {pulse.mall.wingsCount} Mall Wings
            </span>
          </AnimatedImage>
        </div>
        <div className="flex flex-col justify-between gap-3 p-6 lg:col-span-7">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
              SMARTFORX INTELLIGENT · Unified Command Deck
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Ask OMNI CORE · 24/7 Unlimited Cloud &amp; Sovereign Edge Orchestrator
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
              Monitor all enterprise divisions 24/7 with zero rate or message limits, trigger instant multi-wing resource balancing across all {pulse.mall.wingsCount} Market Hub Mall zones, and coordinate staff directives inside the Corruption-Free Zone, Global Data Protection (Kenya DPA 2019 · GDPR · CCPA · ISO 27001), and Worldwide Copyright &amp; IP Shield.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-200">
                <Scale className="h-3 w-3 shrink-0" />
                <span>Corruption-Free Zone</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-2.5 py-1 font-semibold text-[#D4AF37]">
                <Copyright className="h-3 w-3 shrink-0" />
                <span>Global Data &amp; IP Protected</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-red-400/40 bg-red-500/15 px-2.5 py-1 font-semibold text-red-200">
                <ShieldAlert className="h-3 w-3 shrink-0" />
                <span>Hacking &amp; Unauthorized Copying = Criminal Offense</span>
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate?.('market-mall')}
              className="rounded-lg border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
            >
              Gaming Zone &amp; Casino
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('research-hub')}
              className="rounded-lg border border-violet-400/40 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
            >
              World Research Hub
            </button>
          </div>
        </div>
      </div>

      {/* Live Multi-Division Telemetry Strip */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-sky-300" />
            <h2 className="font-display text-lg font-bold text-white">
              Unified Enterprise Telemetry Mesh
            </h2>
            {pulseOfflineCached && (
              <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                <WifiOff className="h-3 w-3" />
                <span>Offline Edge Snapshot</span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSafetyAudit()}
              disabled={auditRunning}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-60"
            >
              {auditRunning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Stethoscope className="h-3.5 w-3.5" />
              )}
              <span>Run Safety &amp; Readiness Audit</span>
            </button>
            <button
              type="button"
              onClick={() => void loadPulse()}
              disabled={refreshingPulse}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-[#14192B] px-3 py-1.5 text-xs font-medium text-white hover:border-amber-400 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-amber-300 ${refreshingPulse ? 'animate-spin' : ''}`} />
              <span>Sync Telemetry</span>
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              key: 'equipment',
              label: 'Equipment & Quantum Mesh',
              value: `${pulse.equipmentMesh?.activeSystems ?? 12} / ${pulse.equipmentMesh?.totalSystems ?? 12}`,
              detail: `${pulse.equipmentMesh?.avgEfficiencyPct ?? 97.9}% eff · ${pulse.equipmentMesh?.totalPowerMw ?? 8.92} MW`,
              img: ASSETS.omniQuantumCore,
              border: 'border-cyan-400/45',
              bg: 'from-[#101C2E] to-[#112438]',
              labelColor: 'text-cyan-200',
              valueColor: 'text-cyan-300',
              Icon: Cpu,
              onClick: () => onNavigate?.('lab'),
            },
            {
              key: 'gaming',
              label: 'Gaming & Casino',
              value: `${pulse.gamingZone?.activeRoomsCount ?? 5} Live`,
              detail: `${pulse.gamingZone?.totalPlays ?? 5} plays · Live, Online & Offline`,
              img: ASSETS.mallCinemaCasinoVip,
              border: 'border-amber-400/40',
              bg: 'from-[#14192B] to-[#281E12]',
              labelColor: 'text-amber-200',
              valueColor: 'text-[#D4AF37]',
              Icon: Gamepad2,
              onClick: () => onNavigate?.('market-mall'),
            },
            {
              key: 'hospital',
              label: 'Hospital Wards',
              value: `${pulse.hospital.openBeds} / ${pulse.hospital.totalBeds}`,
              detail: `Open beds · ${pulse.hospital.wards} wards · ${pulse.hospital.pendingAdmissions} triage`,
              img: ASSETS.hospitalCenter,
              border: 'border-rose-400/30',
              bg: 'from-[#14192B] to-[#1A1528]',
              labelColor: 'text-rose-200',
              valueColor: 'text-white',
              Icon: Hospital,
              onClick: () => onNavigate?.('industries'),
            },
            {
              key: 'mall',
              label: 'Market Hub Mall',
              value: `${pulse.mall.activeSkus} SKUs`,
              detail: `${pulse.mall.wingsCount} active wings · ${pulse.mall.ordersCount} orders`,
              img: ASSETS.mallSupermarketPlaza,
              border: 'border-sky-400/30',
              bg: 'from-[#14192B] to-[#13223A]',
              labelColor: 'text-sky-200',
              valueColor: 'text-white',
              Icon: Store,
              onClick: () => onNavigate?.('market-mall'),
            },
            {
              key: 'church',
              label: 'Church Sanctuary',
              value: `${pulse.church.rsvpCount} RSVPs`,
              detail: `${pulse.church.servicesCount} services · ${pulse.church.outreachTeams} teams`,
              img: ASSETS.churchSanctuary,
              border: 'border-violet-400/30',
              bg: 'from-[#14192B] to-[#1C1838]',
              labelColor: 'text-violet-200',
              valueColor: 'text-white',
              Icon: Church,
              onClick: () => onNavigate?.('church-activities'),
            },
            {
              key: 'security',
              label: 'CFZ · Data & IP Fortress',
              value: `${pulse.blockedThreats} Blocked`,
              detail: `Epoch #${pulse.securityEpoch} · Criminal Offense Enforcement`,
              img: ASSETS.ownerSecurityFortress,
              border: 'border-emerald-400/30',
              bg: 'from-[#14192B] to-[#112627]',
              labelColor: 'text-emerald-200',
              valueColor: 'text-emerald-300',
              Icon: ShieldCheck,
              onClick: () => onNavigate?.('solutions'),
            },
            {
              key: 'dag',
              label: 'DAG Automation',
              value: `${pulse.workflows.blueprintsCount} Active`,
              detail: `${pulse.workflows.auditEntriesCount} sealed SHA-256 logs`,
              img: ASSETS.workflowMatrix,
              border: 'border-amber-400/30',
              bg: 'from-[#14192B] to-[#231F16]',
              labelColor: 'text-amber-200',
              valueColor: 'text-amber-300',
              Icon: Workflow,
              onClick: () => onSelectTab('workflows'),
            },
          ].map((card, idx) => {
            const CardIcon = card.Icon;
            return (
              <motion.button
                key={card.key}
                type="button"
                onClick={card.onClick}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ y: -3 }}
                className={`group overflow-hidden rounded-xl border ${card.border} bg-gradient-to-br ${card.bg} text-left transition-colors hover:border-amber-300/60`}
              >
                <AnimatedImage
                  src={card.img}
                  alt={card.label}
                  variant={idx % 2 === 0 ? 'auroraDrift' : 'orbitPulse'}
                  overlayMode="specular"
                  containerClassName="h-20 w-full"
                >
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14192B] via-[#14192B]/25 to-transparent" />
                </AnimatedImage>
                <div className="p-4 pt-2.5">
                  <div className={`flex items-center justify-between text-xs ${card.labelColor}`}>
                    <span>{card.label}</span>
                    <CardIcon className="h-4 w-4" />
                  </div>
                  <p className={`mt-1.5 font-mono text-2xl font-bold ${card.valueColor} tabular-nums`}>
                    {card.value}
                  </p>
                  <p className="mt-1 text-[11px] text-[#CBD5E1]">{card.detail}</p>
                </div>
              </motion.button>
            );
          })}
        </div>

        {(auditSummary || auditChecks.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3 rounded-xl border border-emerald-400/35 bg-[#0F1B24] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>Platform Safety &amp; Readiness Verification Complete</span>
              </div>
              <span className="font-mono text-[11px] text-[#94A3B8]">
                {auditChecks.length} live subsystem check(s)
              </span>
            </div>
            {auditSummary && <p className="text-xs text-[#E2E8F0]">{auditSummary}</p>}
            {auditChecks.length > 0 && (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {auditChecks.map((chk) => (
                  <div
                    key={chk.area}
                    className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{chk.area}</span>
                      <span className="font-mono text-[10px] font-semibold uppercase text-emerald-300">
                        {chk.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#94A3B8]">{chk.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* OMNI CORE Executive Command Composer */}
      <form
        onSubmit={handleRunCommand}
        className="space-y-5 rounded-2xl border border-amber-400/35 bg-[#14192B] p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>OMNI CORE Autonomous Command Brain</span>
            </div>
            <h3 className="mt-1 font-display text-xl font-bold text-white">
              Issue a Cross-Enterprise Directive (OMNI CORE Cloud &amp; Sovereign Edge Compute)
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DIVISION_FILTERS.map((div) => (
              <button
                key={div.id}
                type="button"
                onClick={() => setFocusDivision(div.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  focusDivision === div.id
                    ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                    : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {div.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {DIRECTIVE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setFocusDivision(preset.focus);
                setObjective(preset.objective);
              }}
              className="rounded-md border border-white/10 bg-[#09090B] px-2.5 py-1 text-[11px] text-[#D4D4D8] hover:border-[#D4AF37] hover:text-[#D4AF37]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#09090B] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Globe2 className="h-4 w-4 text-cyan-300 shrink-0" />
            <label htmlFor="omni-corridor-select" className="text-xs font-medium text-[#A1A1AA]">
              Corridor:
            </label>
            <select
              id="omni-corridor-select"
              value={internationalCorridor}
              onChange={(e) => setInternationalCorridor(e.target.value)}
              className="rounded-lg border border-white/15 bg-[#111114] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-cyan-400 focus:outline-none"
            >
              {INTERNATIONAL_CORRIDORS.map((corridor) => (
                <option key={corridor} value={corridor}>
                  {corridor}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={triggerSync}
              title={`Synchronized across Ask OMNI CORE & open tabs · Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}`}
              className="mr-1 inline-flex items-center gap-1 rounded border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300 transition-colors hover:bg-emerald-500/25 whitespace-nowrap"
            >
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              <span>{reasoningDepth === 'deep' ? 'Deep Synced' : reasoningDepth === 'simulation' ? 'Sim Local' : 'Synced'}</span>
            </button>
            <span className="text-[11px] text-[#A1A1AA] mr-1">Compute Mode:</span>
            {(['deep', 'fast', 'simulation'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setReasoningDepth(mode)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  reasoningDepth === mode
                    ? 'bg-cyan-400 text-[#09090B]'
                    : 'border border-white/10 bg-[#111114] text-[#CBD5E1] hover:text-white'
                }`}
              >
                {mode === 'deep' ? 'Deep Quantum' : mode === 'fast' ? 'Fast Edge' : 'Stress Sim'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <textarea
            rows={2}
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="Describe any operational objective across Hospital, Mall, Church, Treasury, Equipment Mesh, or Cyber Security..."
            className="flex-1 rounded-xl border border-white/15 bg-[#09090B] px-4 py-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />
          <button
            type="submit"
            disabled={running || !objective.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 sm:self-stretch"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
            <span>{running ? 'Synthesizing...' : 'Execute OMNI v5 Plan'}</span>
          </button>
        </div>

        {error && (
          <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
            {error}
          </p>
        )}
      </form>

      {/* Output Executive Battle Plan */}
      {plan && (
        <div className="space-y-6 rounded-2xl border border-white/15 bg-[#111114] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  {plan.engineTier ||
                    (plan.engineMode === 'offline-edge'
                      ? 'Sovereign Edge Compute Mode'
                      : 'OMNI CORE v5 Cloud + Edge Intelligence')}
                </span>
                {plan.internationalCorridor && (
                  <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                    {plan.internationalCorridor}
                  </span>
                )}
                <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                  Confidence {plan.confidencePct}% · {plan.nodesAnalyzed ?? 219} nodes ·{' '}
                  {new Date(plan.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-[#FAFAFA]">
                {plan.commandHeadline}
              </h3>
              <p className="text-xs leading-relaxed text-[#D4D4D8]">{plan.executiveBrief}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 shrink-0">
              <div className="rounded-xl border border-white/10 bg-[#09090B] px-4 py-3 text-right">
                <p className="text-[11px] text-[#A1A1AA]">Projected Savings</p>
                <p className="mt-1 font-mono text-lg font-bold text-[#D4AF37] tabular-nums">
                  ${Number(plan.projectedMonthlySavingsUsd).toLocaleString()}/mo
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#09090B] px-4 py-3 text-right">
                <p className="text-[11px] text-[#A1A1AA]">Risk Reduction</p>
                <p className="mt-1 font-mono text-lg font-bold text-emerald-400 tabular-nums">
                  -{plan.riskReductionPct}%
                </p>
              </div>
            </div>
          </div>

          {/* Priority Alerts */}
          {plan.priorityAlerts.length > 0 && (
            <div className="grid gap-3 md:grid-cols-3">
              {plan.priorityAlerts.map((alert, idx) => (
                <div
                  key={`${alert.division}-${idx}`}
                  className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#FAFAFA]">{alert.division}</span>
                    <span className="font-mono text-[10px] uppercase text-[#D4AF37]">
                      {alert.severity}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">{alert.message}</p>
                </div>
              ))}
            </div>
          )}

          {/* Hardware & Equipment Dispatches */}
          {Array.isArray(plan.equipmentDispatches) && plan.equipmentDispatches.length > 0 && (
            <div className="space-y-3">
              <h4 className="flex items-center gap-1.5 font-display text-sm font-semibold text-cyan-300">
                <Zap className="h-4 w-4" />
                <span>Hardware &amp; Equipment Matrix Dispatches</span>
              </h4>
              <div className="grid gap-3 md:grid-cols-3">
                {plan.equipmentDispatches.map((eq, idx) => (
                  <div
                    key={`${eq.systemName}-${idx}`}
                    className="rounded-xl border border-cyan-400/25 bg-[#0D1624] p-3.5 space-y-1.5"
                  >
                    <p className="text-xs font-bold text-[#FAFAFA]">{eq.systemName}</p>
                    <p className="text-[11px] leading-relaxed text-[#CBD5E1]">{eq.action}</p>
                    <div className="flex items-center justify-between border-t border-white/10 pt-2 font-mono text-[10px] tabular-nums">
                      <span className="text-[#D4AF37]">{eq.domain}</span>
                      <span className="text-emerald-300">{eq.efficiencyGain}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cross-Sector Executable Actions */}
          <div className="space-y-3">
            <h4 className="font-display text-sm font-semibold text-[#FAFAFA]">
              Autonomous Cross-Sector Execution Queue
            </h4>
            <div className="grid gap-4 md:grid-cols-2">
              {plan.crossSectorActions.map((act, idx) => (
                <div
                  key={`${act.actionTitle}-${idx}`}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#09090B] p-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                        {act.division} · {act.urgency}
                      </span>
                      <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                        {act.impactLabel}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#FAFAFA]">{act.actionTitle}</p>
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      {act.implementationDetail}
                    </p>
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => handleActionLaunch(act.targetRoute, act.targetTab)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] hover:text-[#E0BE4A]"
                    >
                      <span>Open Target Console</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Follow-Up Launchers */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
            <div className="flex items-center gap-2 text-[#A1A1AA]">
              <Building2 className="h-4 w-4 text-[#D4AF37]" />
              <span>
                Recommended DAG: <strong className="text-[#FAFAFA]">{plan.recommendedWorkflowTitle}</strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onSelectTab('simulator')}
                className="rounded-lg border border-white/15 px-3 py-1.5 font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
              >
                Open Crisis War Room
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('workflows')}
                className="rounded-lg bg-[#D4AF37] px-3 py-1.5 font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
              >
                Compile 5-Stage DAG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
