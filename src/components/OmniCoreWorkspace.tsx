import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Copyright,
  Download,
  Fingerprint,
  Globe2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS, COUNTY_COMMAND_NODES } from '../data/smartforxData';
import type {
  AppRoute,
  DemoLead,
  LoggedInSession,
  PartnerAccount,
  WorkspaceTab,
} from '../types';
import {
  authenticateWithOwnerFingerprint,
  enrollOwnerFingerprint,
  isEmbeddedIframe,
  rollbackUnpairedSetup,
} from '../utils/biometricAndVoice';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { setInMemoryFpPermission } from '../utils/ownerAuthMemory';
import {
  downloadCsvFile,
  downloadExecutiveBriefingHtml,
} from '../utils/qrAndExport';
import { useSiteContent } from '../utils/siteContentConfig';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';
import type { LegalModalTab } from './LegalAndAccountModal';
import OmniCreativeStudioPanel from './OmniCreativeStudioPanel';
import ScenarioForecastPanel from './ScenarioForecastPanel';
import AdvancedSystemMatrixPanel from './workspace/AdvancedSystemMatrixPanel';
import ImpactStudioPanel from './workspace/ImpactStudioPanel';
import OmniCommandPanel from './workspace/OmniCommandPanel';
import ScenarioWarRoomPanel from './workspace/ScenarioWarRoomPanel';
import WorkflowDagPanel from './workspace/WorkflowDagPanel';

interface OmniCoreWorkspaceProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  boardToken: string | null;
  onSetBoardToken: (token: string | null) => void;
  onSyncOperatorSession?: (token: string, session: LoggedInSession) => void;
  onOpenLiveActivity?: () => void;
  onNavigate?: (route: AppRoute, workspaceTab?: WorkspaceTab) => void;
  onOpenLegal?: (tab: LegalModalTab) => void;
  initialIndustryId?: string;
}

const WORKSPACE_TABS: { id: WorkspaceTab; label: string }[] = [
  { id: 'command', label: 'OMNI Command AI' },
  { id: 'creative-studio', label: 'Creative Studio' },
  { id: 'forecasting', label: 'Scenario Forecast' },
  { id: 'simulator', label: 'Crisis War Room' },
  { id: 'workflows', label: 'Workflow Rules' },
  { id: 'orchestrator', label: 'System Matrix & Fleet' },
  { id: 'government', label: 'County & Gov Command' },
  { id: 'impact', label: 'ROI & Visual Studio' },
  { id: 'board', label: 'Board Pipeline' },
];

const AGENT_ROLES = [
  { name: 'Supply & Stockout Watch', scope: '14-day clinic & depot buffer checks' },
  { name: 'Treasury & Fraud Guard', scope: 'Anomaly detection across payment rails' },
  { name: 'CSV & ERP Normalizer', scope: 'Schema mapping & record verification' },
  { name: 'Compliance Briefing Bot', scope: 'Automated donor & board summaries' },
  { name: 'Fleet & Route Optimizer', scope: 'Cold-chain corridor delay mitigation' },
  { name: 'Preventive Maintenance', scope: 'Vibration & thermal wear forecasting' },
  { name: 'Constituent SLA Router', scope: 'Escalation triage for county desks' },
  { name: 'Integrity Hash Auditor', scope: 'Immutable ledger verification' },
];

const WORKSPACE_STAGE_VISUALS: Record<
  WorkspaceTab,
  {
    title: string;
    caption: string;
    image: string;
    alt: string;
    variant: AnimatedImageVariant;
    overlayMode: AnimatedOverlayMode;
  }
> = {
  command: {
    title: 'OMNI CORE Unified Intelligence Core',
    caption: 'Orchestrate Hospital, Market Hub Mall, Church Sanctuary, Treasury, and Security online or offline.',
    image: ASSETS.omniControlStage,
    alt: 'OMNI CORE multi-division executive AI control deck',
    variant: 'orbitPulse',
    overlayMode: 'opticScan',
  },
  'creative-studio': {
    title: 'OMNI CORE Creative Studio',
    caption: 'Compose songs, lyrics, movie scripts, animation storyboards, and art-direction prompt packs with live SVG blocking previews.',
    image: ASSETS.bandRecordingStudio,
    alt: 'OMNI CORE Creative Studio production suite',
    variant: 'prismBreathe',
    overlayMode: 'specular',
  },
  forecasting: {
    title: 'Data-Based Scenario Forecasting',
    caption: 'Model Conservative, Base, and Optimistic trajectories with transparent growth & volatility assumptions.',
    image: ASSETS.autonomousTreasuryVault,
    alt: 'Scenario Forecasting analytics deck',
    variant: 'horizonSweep',
    overlayMode: 'telemetryGrid',
  },
  simulator: {
    title: 'Crisis War-Room Shock Telemetry',
    caption: 'Model FX swings, cold-chain stalls, and liquidity squeezes before impact.',
    image: ASSETS.crisisWarRoom,
    alt: 'OMNI CORE executive crisis war room command deck',
    variant: 'panRight',
    overlayMode: 'opticScan',
  },
  workflows: {
    title: '5-Stage Autonomous Policy Matrix',
    caption: 'Compile deterministic DAG remediation rules and instant SLA escalations.',
    image: ASSETS.workflowMatrix,
    alt: 'Modular autonomous policy relay matrix',
    variant: 'orbitPulse',
    overlayMode: 'telemetryGrid',
  },
  orchestrator: {
    title: 'OMNI CORE Advanced System Matrix',
    caption: 'Inspect live cross-division topology, run 4-stage autonomous reasoning pipelines, and compile IF-THEN automation rules.',
    image: ASSETS.omniControlStage,
    alt: 'OMNI CORE futuristic dark control stage',
    variant: 'orbitPulse',
    overlayMode: 'opticScan',
  },
  government: {
    title: 'Cross-Corridor County & Gov Command',
    caption: 'Inspect county pilots, treasury savings, and SLA buffers side by side.',
    image: ASSETS.diplomaticSummitHall,
    alt: 'Sovereign regional and ministry command hall',
    variant: 'horizonSweep',
    overlayMode: 'meridianArc',
  },
  impact: {
    title: 'Enterprise ROI & Visual Operations Studio',
    caption: 'Project 12-month savings curves and export verified board briefings.',
    image: ASSETS.autonomousTreasuryVault,
    alt: 'Autonomous treasury architecture vault',
    variant: 'prismBreathe',
    overlayMode: 'specular',
  },
  board: {
    title: 'Executive Boardroom & Partner Pipeline',
    caption: 'Review authenticated demo requests and 100%-commission partner applications.',
    image: ASSETS.executiveAiCommandDeck,
    alt: 'Executive AI hardware command desk',
    variant: 'cinematicParallax',
    overlayMode: 'vaultRadar',
  },
  predict: {
    title: 'Private Owner Enclave',
    caption: 'Restricted inside Private Owner Live Activity.',
    image: ASSETS.omniControlStage,
    alt: 'Private Owner Command Stage',
    variant: 'orbitPulse',
    overlayMode: 'vaultRadar',
  },
  conflict: {
    title: 'Private Owner Enclave',
    caption: 'Restricted inside Private Owner Live Activity.',
    image: ASSETS.conflictChamber,
    alt: 'Conflict mediation chamber',
    variant: 'float',
    overlayMode: 'meridianArc',
  },
  forensics: {
    title: 'Private Owner Enclave',
    caption: 'Restricted inside Private Owner Live Activity.',
    image: ASSETS.forensicVault,
    alt: 'Forensic vault scanner',
    variant: 'kenBurns',
    overlayMode: 'opticScan',
  },
  integrity: {
    title: 'Private Owner Enclave',
    caption: 'Restricted inside Private Owner Live Activity.',
    image: ASSETS.sovereignVault,
    alt: 'Sovereign vault',
    variant: 'orbitPulse',
    overlayMode: 'vaultRadar',
  },
};

const QUICK_LAUNCH_SCENARIOS: { label: string; tab: WorkspaceTab; countySlug?: string; agentBoost?: number }[] = [
  { label: 'Compose Song / Script', tab: 'creative-studio' },
  { label: '24M Growth Forecast', tab: 'forecasting' },
  { label: 'Hospital Supply Shock', tab: 'simulator' },
  { label: 'FX Volatility Stress', tab: 'impact' },
  { label: '5-Step SLA Rule', tab: 'workflows' },
  { label: '8-Agent Surge Fleet', tab: 'orchestrator', agentBoost: 8 },
  { label: 'Kenya–MENA Corridor', tab: 'government', countySlug: 'mombasa' },
];

const COUNTY_ZONE_IMAGES = [
  ASSETS.globalCampus,
  ASSETS.maritimeAutonomousCorridor,
  ASSETS.renewableGridNexus,
  ASSETS.diplomaticSummitHall,
];

export default function OmniCoreWorkspace({
  activeTab,
  onSelectTab,
  boardToken,
  onSetBoardToken,
  onSyncOperatorSession,
  onOpenLiveActivity,
  onNavigate,
  onOpenLegal,
}: OmniCoreWorkspaceProps) {
  const siteContent = useSiteContent();

  // Tab: Orchestrator & Fleet
  const [activeAgentIndices, setActiveAgentIndices] = useState<number[]>([0, 1, 2]);
  const agentCount = activeAgentIndices.length;

  // Tab: County & Gov Command
  const [countySearch, setCountySearch] = useState('');
  const [selectedCountySlug, setSelectedCountySlug] = useState(COUNTY_COMMAND_NODES[0].slug);
  const [compareCountySlug, setCompareCountySlug] = useState(COUNTY_COMMAND_NODES[1]?.slug ?? COUNTY_COMMAND_NODES[0].slug);

  // Tab: Board Pipeline Auth & Data
  const [authStatus, setAuthStatus] = useState<{
    configured: boolean;
    needsSetup: boolean;
    ownerClaimed: boolean;
    ownerHint: string | null;
    ownershipLocked: boolean;
    requires2fa: boolean;
    fingerprintEnabled: boolean;
    fingerprintGateActive: boolean;
    hasPasswordBackup: boolean;
    emergencyHelpText: string | null;
  } | null>(null);
  const [boardAuthMode, setBoardAuthMode] = useState<'login' | 'forgot'>('login');
  const [showEmergencyTextLogin, setShowEmergencyTextLogin] = useState(false);
  const [fpAuthLoading, setFpAuthLoading] = useState(false);
  const [ownerNameInput, setOwnerNameInput] = useState('');
  const [ownerEmailInput, setOwnerEmailInput] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [totpCodeInput, setTotpCodeInput] = useState('');
  const [recoveryKeyInput, setRecoveryKeyInput] = useState('');
  const [forgotNewPassInput, setForgotNewPassInput] = useState('');
  const [forgotConfirmPassInput, setForgotConfirmPassInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [leads, setLeads] = useState<DemoLead[]>([]);
  const [partners, setPartners] = useState<PartnerAccount[]>([]);
  const [pipelineLoading, setPipelineLoading] = useState(false);

  const loadAuthStatus = async () => {
    try {
      const res = await fetch('/api/auth/status');
      const data = await res.json();
      if (res.ok) {
        setAuthStatus({
          configured: Boolean(data.configured),
          needsSetup: Boolean(data.needsSetup),
          ownerClaimed: Boolean(data.ownerClaimed),
          ownerHint: typeof data.ownerHint === 'string' ? data.ownerHint : null,
          ownershipLocked: Boolean(data.ownershipLocked ?? !data.needsSetup),
          requires2fa: Boolean(data.requires2fa),
          fingerprintEnabled: Boolean(data.fingerprintEnabled),
          fingerprintGateActive: Boolean(data.fingerprintGateActive),
          hasPasswordBackup: Boolean(data.hasPasswordBackup),
          emergencyHelpText: typeof data.emergencyHelpText === 'string' ? data.emergencyHelpText : null,
        });
      }
    } catch {
      // Ignore
    }
  };

  const loadBoardPipeline = async (token: string) => {
    setPipelineLoading(true);
    setAuthError(null);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [leadsRes, partnersRes] = await Promise.all([
        fetch('/api/leads', { headers }),
        fetch('/api/partners', { headers }),
      ]);
      if (leadsRes.status === 401 || partnersRes.status === 401) {
        onSetBoardToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      const leadsData = leadsRes.ok ? await leadsRes.json().catch(() => ({})) : {};
      const partnersData = partnersRes.ok ? await partnersRes.json().catch(() => ({})) : {};
      setLeads(Array.isArray(leadsData.leads) ? leadsData.leads : []);
      setPartners(Array.isArray(partnersData.partners) ? partnersData.partners : []);
    } catch {
      setAuthError('Failed to fetch Board Pipeline records.');
    } finally {
      setPipelineLoading(false);
    }
  };

  useEffect(() => {
    loadAuthStatus();
  }, []);

  useEffect(() => {
    if (activeTab === 'board' && boardToken) {
      loadBoardPipeline(boardToken);
    }
  }, [activeTab, boardToken]);

  const handleScaleAgents = async () => {
    const nextIndices = activeAgentIndices.length === 8 ? [0, 1, 2] : AGENT_ROLES.map((_, i) => i);
    setActiveAgentIndices(nextIndices);
    await fetch('/api/audit', {
      method: 'POST',
      headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        action: `Agent Fleet Scaled to ${nextIndices.length}`,
        actor: 'Orchestrator Operator',
        category: 'system',
        detail: `Allocated ${nextIndices.length} concurrent operational agents.`,
      }),
    }).catch(() => {});
  };

  const handleToggleSingleAgent = (idx: number) => {
    setActiveAgentIndices((prev) => {
      const exists = prev.includes(idx);
      return exists ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b);
    });
  };

  const handleFingerprintSignIn = async () => {
    setFpAuthLoading(true);
    setAuthError(null);
    try {
      const data = await authenticateWithOwnerFingerprint(ownerEmailInput.trim(), totpCodeInput.trim());
      if (typeof data.fpPermissionToken === 'string' && data.fpPermissionToken) {
        setInMemoryFpPermission(
          data.fpPermissionToken,
          typeof data.fpPermissionExpiresAt === 'number' ? data.fpPermissionExpiresAt : undefined,
        );
      }
      onSetBoardToken(data.token as string);
      if (onSyncOperatorSession && data.operatorToken && data.session) {
        onSyncOperatorSession(data.operatorToken as string, data.session as LoggedInSession);
      }
      setPasscodeInput('');
      setTotpCodeInput('');
      loadAuthStatus();
    } catch (err) {
      const typed = err as Error & { requires2fa?: boolean };
      if (typed.requires2fa) {
        setAuthStatus((prev) => (prev ? { ...prev, requires2fa: true } : prev));
      }
      setShowEmergencyTextLogin(true);
      setAuthError(typed.message || 'Owner Fingerprint sign-in failed.');
    } finally {
      setFpAuthLoading(false);
    }
  };

  const handleBoardAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    const isSetup = Boolean(authStatus?.needsSetup);
    const endpoint = isSetup ? '/api/auth/setup' : '/api/auth/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isSetup
            ? {
                fullName: ownerNameInput.trim(),
                email: ownerEmailInput.trim(),
                passcode: passcodeInput.trim() || undefined,
              }
            : {
                email: ownerEmailInput.trim(),
                passcode: passcodeInput,
                totpCode: totpCodeInput.trim() || undefined,
              },
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requires2fa) {
          setAuthStatus((prev) => (prev ? { ...prev, requires2fa: true } : prev));
        }
        throw new Error(data.error || 'Authentication failed.');
      }
      if (isSetup && !passcodeInput.trim() && data.token) {
        try {
          const fpRes = await enrollOwnerFingerprint(data.token as string, 'My Owner Device Fingerprint', {
            attachmentMode: 'platform',
          });
          if (typeof fpRes.fpPermissionToken === 'string' && fpRes.fpPermissionToken) {
            setInMemoryFpPermission(
              fpRes.fpPermissionToken,
              typeof fpRes.fpPermissionExpiresAt === 'number' ? fpRes.fpPermissionExpiresAt : undefined,
            );
          }
        } catch (fpErr) {
          await rollbackUnpairedSetup(data.token as string);
          throw fpErr instanceof Error
            ? fpErr
            : new Error('Device fingerprint registration failed. Add an Emergency Text Passcode or retry.');
        }
      }
      onSetBoardToken(data.token);
      if (onSyncOperatorSession && data.operatorToken && data.session) {
        onSyncOperatorSession(data.operatorToken as string, data.session as LoggedInSession);
      }
      setPasscodeInput('');
      setTotpCodeInput('');
      loadAuthStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleBoardForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (forgotNewPassInput.length < 8) {
      setAuthError('New password must be at least 8 characters.');
      return;
    }
    if (forgotNewPassInput !== forgotConfirmPassInput) {
      setAuthError('New password and confirmation do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: ownerEmailInput.trim(),
          recoveryKey: recoveryKeyInput.trim(),
          newPasscode: forgotNewPassInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Password reset failed.');
      }
      onSetBoardToken(data.token as string);
      if (onSyncOperatorSession && data.operatorToken && data.session) {
        onSyncOperatorSession(data.operatorToken as string, data.session as LoggedInSession);
      }
      setRecoveryKeyInput('');
      setForgotNewPassInput('');
      setForgotConfirmPassInput('');
      setBoardAuthMode('login');
      loadAuthStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const filteredCounties = COUNTY_COMMAND_NODES.filter(
    (c) =>
      c.name.toLowerCase().includes(countySearch.toLowerCase()) ||
      c.country.toLowerCase().includes(countySearch.toLowerCase()),
  );
  const selectedCounty =
    COUNTY_COMMAND_NODES.find((c) => c.slug === selectedCountySlug) ?? COUNTY_COMMAND_NODES[0];
  const compareCounty =
    COUNTY_COMMAND_NODES.find((c) => c.slug === compareCountySlug) ?? COUNTY_COMMAND_NODES[1] ?? COUNTY_COMMAND_NODES[0];
  const selectedCountyIdx = Math.max(0, COUNTY_COMMAND_NODES.findIndex((c) => c.slug === selectedCounty.slug));
  const activeStageVisual = WORKSPACE_STAGE_VISUALS[activeTab] ?? WORKSPACE_STAGE_VISUALS.simulator;

  const handleStepWorkspaceTab = (delta: -1 | 1) => {
    const idx = WORKSPACE_TABS.findIndex((t) => t.id === activeTab);
    const current = idx === -1 ? 0 : idx;
    const nextIdx = (current + delta + WORKSPACE_TABS.length) % WORKSPACE_TABS.length;
    onSelectTab(WORKSPACE_TABS[nextIdx].id);
  };

  const handleStepCounty = (delta: -1 | 1) => {
    const pool = filteredCounties.length > 0 ? filteredCounties : COUNTY_COMMAND_NODES;
    const idx = pool.findIndex((c) => c.slug === selectedCounty.slug);
    const current = idx === -1 ? 0 : idx;
    const nextIdx = (current + delta + pool.length) % pool.length;
    setSelectedCountySlug(pool[nextIdx].slug);
  };

  const handleLaunchCountyForecast = () => {
    onSelectTab('simulator');
  };

  const handleExportPipelineCsv = () => {
    const rows: (string | number)[][] = [
      ...leads.map((l) => ['Demo Lead', l.company, l.name, l.email, l.region, l.industry, l.challenge]),
      ...partners.map((p) => [
        'Reseller Partner',
        p.organization,
        p.contactName,
        p.email,
        p.region,
        `${p.commissionRate}%`,
        `${p.subdomainSlug}.smartforx.ai`,
      ]),
    ];
    downloadCsvFile(
      'smartforx-board-pipeline.csv',
      ['Type', 'Organization', 'Contact', 'Email', 'Region', 'Segment/Tier', 'Summary'],
      rows,
    );
  };

  const handleExportPipelineBriefing = () => {
    downloadExecutiveBriefingHtml({
      title: 'SMARTFORX Executive Board Pipeline Briefing',
      organization: 'SMARTFORX INTELLIGENT',
      subtitle: `${leads.length} Strategic Demo Leads · ${partners.length} 100%-Tier Partners · ${new Date().toLocaleDateString()}`,
      metrics: [
        { label: 'Demo Requests', value: String(leads.length) },
        { label: 'Reseller Partners', value: String(partners.length) },
        { label: 'Partner Commission', value: '100% Tier' },
      ],
      sections: [
        {
          heading: 'Strategic Demo Pipeline',
          body:
            leads.length > 0
              ? leads
                  .map((l) => `${l.company} (${l.industry} · ${l.region}) — ${l.name} <${l.email}>\n${l.challenge}`)
                  .join('\n\n')
              : 'No strategic demo requests logged yet.',
        },
        {
          heading: '100% Partner Franchise Registry',
          body:
            partners.length > 0
              ? partners
                  .map((p) => `${p.organization} — ${p.contactName} (${p.region}) · ${p.subdomainSlug}.smartforx.ai`)
                  .join('\n')
              : 'No reseller partner applications logged yet.',
        },
      ],
      filename: 'SMARTFORX-Board-Pipeline-Briefing.html',
    });
  };

  const TAB_EXPLANATIONS: Record<WorkspaceTab, string> = {
    command: 'Issue an executive directive across Hospital, 26-Wing Mall, Church, Treasury & Cyber Fortress — powered by OMNI CORE Cloud and Sovereign Edge Compute.',
    'creative-studio': 'Compose structured songs (lyrics & chords), movie scripts, animation storyboards, and image concept packs with vector blocking previews.',
    forecasting: 'Run transparent what-if Conservative, Base, and Optimistic growth scenarios with sensitivity matrices and optional AI commentary.',
    predict: '14-Day Risk Audit & Predictive CSV Scanner is restricted exclusively inside Private Owner Live Activity.',
    conflict: 'Conflict ZOPA Engine is restricted exclusively inside Private Owner Live Activity.',
    simulator: 'Pick emergency shocks (like currency spikes or supply delays) to test how your organization holds up before trouble hits.',
    workflows: 'Pick a trigger rule and compile automatic step-by-step actions so alerts escalate without manual follow-up.',
    forensics: 'Forensic Invoice & CSV Scanner is restricted exclusively inside Private Owner Live Activity.',
    orchestrator: 'Inspect the 8-division live topology graph, run 4-stage autonomous reasoning pipelines, and manage IF-THEN cross-system policies.',
    government: 'Monitor county and regional branches side-by-side and download a clean leadership report in one click.',
    integrity: 'Private Cyber Defense & Security controls are restricted exclusively inside Private Owner Live Activity.',
    impact: 'Explore 5 animated industry suites, test your operations scale on a 12-month curve, and export a board ROI report.',
    board: 'Sign in with your executive passcode to review incoming demo requests and 100% commission reseller partners.',
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-12 space-y-8">
      {/* Workspace Header & Segmented Tab Controls */}
      <div className="space-y-5 border-b border-white/[0.08] pb-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
              {siteContent.omniCoreSubtitle}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-[#FAFAFA] sm:text-4xl">
              {siteContent.omniCoreTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-1.5 backdrop-blur-xl">
            <button
              type="button"
              onClick={() => handleStepWorkspaceTab(-1)}
              aria-label="Previous workspace tab"
              title="Previous workspace tab"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-xs font-medium text-[#FCD34D] transition-colors hover:border-[#D4AF37]/50 whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            {WORKSPACE_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'font-semibold text-[#06070B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sfx-omni-tab"
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className="absolute inset-0 rounded-lg bg-[#D4AF37] shadow-[0_6px_18px_-6px_rgba(212,175,55,0.65)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleStepWorkspaceTab(1)}
              aria-label="Next workspace tab"
              title="Next workspace tab"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-xs font-medium text-[#FCD34D] transition-colors hover:border-[#D4AF37]/50 whitespace-nowrap shrink-0"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <p className="text-sm text-[#94A3B8]">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37] mr-2">
            Active Module:
          </span>
          {TAB_EXPLANATIONS[activeTab]}
        </p>

        {/* Ask OMNI CORE Corruption-Free Zone, Data Protection & IP Shield */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/20 bg-[#08101A]/80 px-4 py-2.5 text-xs backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
              <Scale className="h-3.5 w-3.5 shrink-0" />
              <span>Ask OMNI CORE · Corruption-Free Zone · Global Data Protection · IP Protected</span>
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-red-300">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>Hacking &amp; Unauthorized Copying Treated as Criminal Offense</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {onOpenLegal && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenLegal('data-protection')}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:underline whitespace-nowrap"
                >
                  <Lock className="h-3 w-3" />
                  <span>Data Protection</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('copyright-ip')}
                  className="inline-flex items-center gap-1 font-semibold text-[#D4AF37] hover:underline whitespace-nowrap"
                >
                  <Copyright className="h-3 w-3" />
                  <span>Copyright &amp; IP</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() =>
                document.getElementById('global-page-corruption-free-zone')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="font-semibold text-red-300 hover:text-red-200 hover:underline whitespace-nowrap"
            >
              Report Offense
            </button>
          </div>
        </div>

        {/* Reactive Visual Command Stage + Quick Launch Scenarios */}
        <div className="grid overflow-hidden rounded-2xl border border-white/[0.1] bg-[#080A11]/82 backdrop-blur-xl shadow-[0_24px_64px_-24px_rgba(0,0,0,0.88)] lg:grid-cols-12">
          <div className="lg:col-span-4">
            <AnimatedImage
              src={activeStageVisual.image}
              alt={activeStageVisual.alt}
              variant={activeStageVisual.variant}
              overlayMode={activeStageVisual.overlayMode}
              containerClassName="aspect-[16/9] h-full max-h-[168px] w-full"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070B]/90 via-transparent to-transparent"
              />
              <p className="absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#FCD34D]">
                {WORKSPACE_TABS.find((t) => t.id === activeTab)?.label || 'Private Enclave'}
              </p>
            </AnimatedImage>
          </div>
          <div className="flex flex-col justify-between gap-3 p-5 lg:col-span-8">
            <div>
              <h2 className="font-display text-base font-bold text-[#FAFAFA]">{activeStageVisual.title}</h2>
              <p className="mt-1 text-xs text-[#94A3B8]">{activeStageVisual.caption}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.08] pt-3">
              <span className="font-mono text-[11px] text-[#71717A] whitespace-nowrap">Quick Scenarios:</span>
              {QUICK_LAUNCH_SCENARIOS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => {
                    if (sc.countySlug) setSelectedCountySlug(sc.countySlug);
                    if (sc.agentBoost === 8) setActiveAgentIndices(AGENT_ROLES.map((_, i) => i));
                    onSelectTab(sc.tab);
                  }}
                  className="rounded-md border border-white/15 bg-[#09090B] px-2.5 py-1 text-[11px] font-medium text-[#D4D4D8] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap shrink-0"
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <motion.div
        key={activeTab}
        initial={{ opacity: 0.72, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      >
      {/* RESTRICTED OWNER-ONLY TABS */}
      {(activeTab === 'predict' ||
        activeTab === 'conflict' ||
        activeTab === 'forensics' ||
        activeTab === 'integrity') && (
        <div className="mx-auto max-w-lg rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-7 space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
            <ShieldCheck className="h-4 w-4" />
            <span>Owner-Exclusive Command Module</span>
          </div>
          <h2 className="font-display text-xl font-bold text-[#FAFAFA]">
            Locked Inside Private Owner Live Activity
          </h2>
          <p className="text-xs leading-relaxed text-[#A1A1AA]">
            14-Day Risk Audit &amp; Predictive CSV Scanner, Forensic Invoice Scanner, Conflict ZOPA Engine, 100% Partner Tier, and Cyber Defense controls are restricted exclusively to the verified Owner inside Private Owner Live Activity.
          </p>
          {onOpenLiveActivity && (
            <button
              type="button"
              onClick={onOpenLiveActivity}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Open Private Owner Live Activity</span>
            </button>
          )}
        </div>
      )}

      {/* TAB: ADVANCED SYSTEM MATRIX & AUTONOMOUS FLEET */}
      {activeTab === 'orchestrator' && (
        <div className="space-y-8">
          <AdvancedSystemMatrixPanel
            boardToken={boardToken}
            onNavigate={onNavigate}
            onOpenLiveActivity={onOpenLiveActivity}
            agentCount={agentCount}
            activeAgentIndices={activeAgentIndices}
            onToggleSingleAgent={handleToggleSingleAgent}
            onScaleAgents={handleScaleAgents}
            agentRoles={AGENT_ROLES}
          />

          <GlobalEquipmentTechGrid
            variant="full"
            onNavigate={onNavigate}
            heading="Orchestrator International Equipment & Technology Matrix"
            subheading="Monitor autonomous fulfillment robots, quantum compute blades, drone wings, and solid-state microgrids synced directly with your 8-agent fleet."
          />
        </div>
      )}

      {/* TAB 3: COUNTY & GOVERNMENT COMMAND */}
      {activeTab === 'government' && (
        <div className="space-y-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">
                Regional &amp; County Command Network
              </h2>
              <p className="text-sm text-[#A1A1AA]">
                Multi-tenant oversight across Kenya county pilots and regional enterprise zones.
              </p>
            </div>
            <input
              type="search"
              value={countySearch}
              onChange={(e) => setCountySearch(e.target.value)}
              placeholder="Filter county or country..."
              className="w-full rounded-lg border border-white/15 bg-[#111114] px-3.5 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none sm:w-64"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCounties.map((node, idx) => {
              const isSelected = node.slug === selectedCounty.slug;
              const highRisk = node.riskIndex >= 40;
              return (
                <motion.button
                  key={node.slug}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setSelectedCountySlug(node.slug)}
                  className={`overflow-hidden rounded-xl border text-left transition-colors ${
                    isSelected
                      ? 'border-[#D4AF37] bg-[#16161B]'
                      : 'border-white/10 bg-[#111114] hover:border-white/25'
                  }`}
                >
                  <AnimatedImage
                    src={COUNTY_ZONE_IMAGES[idx % COUNTY_ZONE_IMAGES.length]}
                    alt={`${node.name} regional telemetry hub`}
                    loading="lazy"
                    variant="panRight"
                    overlayMode="specular"
                    containerClassName="aspect-[16/7] w-full border-b border-white/10"
                  />
                  <div className="p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-[#FAFAFA]">{node.name}</h3>
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          highRisk ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        Risk {node.riskIndex}%
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#A1A1AA]">
                      {node.country} · {node.institutionsCount} institutions · {node.activeWorkflows} workflows
                    </p>
                    <p className="mt-3 font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                      KSh {node.monthlySavingsKes.toLocaleString()}/mo saved
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Selected County Detail, Regional Animated Visual & Side-by-Side County Comparator */}
          <div className="grid overflow-hidden rounded-xl border border-white/10 bg-[#111114] lg:grid-cols-12">
            <div className="lg:col-span-5">
              <AnimatedImage
                src={COUNTY_ZONE_IMAGES[selectedCountyIdx % COUNTY_ZONE_IMAGES.length]}
                alt={`${selectedCounty.name} regional command hub`}
                loading="lazy"
                variant="horizonSweep"
                overlayMode="meridianArc"
                containerClassName="h-full min-h-[240px] w-full"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <p className="font-mono text-xs text-[#D4AF37]">{selectedCounty.country}</p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">{selectedCounty.name}</h3>
                </div>
              </AnimatedImage>
            </div>

            <div className="space-y-5 p-7 lg:col-span-7">
              <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-xs text-[#D4AF37]">
                    {selectedCounty.slug}.smartforx.ai · {selectedCounty.country}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">{selectedCounty.name} Briefing</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStepCounty(-1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepCounty(1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#D4AF37]" />
                  </button>
                  <button
                    type="button"
                    onClick={handleLaunchCountyForecast}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#09090B] px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
                  >
                    <Activity className="h-3.5 w-3.5" />
                    <span>Simulate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadExecutiveBriefingHtml({
                        title: `${selectedCounty.name} Monthly Impact & Risk Report`,
                        organization: selectedCounty.name,
                        subtitle: 'County & Institutional Operations Summary · OMNI CORE',
                        metrics: [
                          { label: 'Monitored Institutions', value: String(selectedCounty.institutionsCount) },
                          { label: 'Current Risk Index', value: `${selectedCounty.riskIndex}%` },
                          { label: 'Monthly Savings', value: `KSh ${selectedCounty.monthlySavingsKes.toLocaleString()}` },
                        ],
                        sections: [
                          { heading: 'Priority Early-Warning Alert', body: selectedCounty.topAlert },
                          {
                            heading: 'Active Automated Safeguards',
                            body: `${selectedCounty.activeWorkflows} continuous workflows spanning supply chain buffers, revenue reconciliation, and SLA escalation.`,
                          },
                        ],
                        filename: `${selectedCounty.slug}-Executive-Report.html`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export Report</span>
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#E4E4D7]">{selectedCounty.topAlert}</p>

              {/* Side-by-Side County Comparison Table */}
              <div className="space-y-3 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
                    <Globe2 className="h-3.5 w-3.5" />
                    <span>Side-by-Side County Benchmark</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <label htmlFor="compare-county-select" className="text-[#A1A1AA]">
                      Compare vs.
                    </label>
                    <select
                      id="compare-county-select"
                      value={compareCounty.slug}
                      onChange={(e) => setCompareCountySlug(e.target.value)}
                      className="rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    >
                      {COUNTY_COMMAND_NODES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#09090B]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 font-mono text-[11px] text-[#71717A]">
                        <th className="px-3 py-2 font-medium">Metric</th>
                        <th className="px-3 py-2 font-medium text-[#D4AF37]">{selectedCounty.name}</th>
                        <th className="px-3 py-2 font-medium text-[#FAFAFA]">{compareCounty.name}</th>
                        <th className="px-3 py-2 font-medium text-right">Delta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 font-mono tabular-nums">
                      <tr>
                        <td className="px-3 py-2 font-sans text-[#A1A1AA]">Risk Index</td>
                        <td className="px-3 py-2 font-semibold text-[#FAFAFA]">{selectedCounty.riskIndex}%</td>
                        <td className="px-3 py-2 text-[#D4D4D8]">{compareCounty.riskIndex}%</td>
                        <td className="px-3 py-2 text-right text-[#D4AF37]">
                          {selectedCounty.riskIndex - compareCounty.riskIndex > 0 ? '+' : ''}
                          {selectedCounty.riskIndex - compareCounty.riskIndex}%
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-sans text-[#A1A1AA]">Institutions</td>
                        <td className="px-3 py-2 font-semibold text-[#FAFAFA]">{selectedCounty.institutionsCount}</td>
                        <td className="px-3 py-2 text-[#D4D4D8]">{compareCounty.institutionsCount}</td>
                        <td className="px-3 py-2 text-right text-emerald-400">
                          {selectedCounty.institutionsCount - compareCounty.institutionsCount > 0 ? '+' : ''}
                          {selectedCounty.institutionsCount - compareCounty.institutionsCount}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-sans text-[#A1A1AA]">Monthly Savings</td>
                        <td className="px-3 py-2 font-semibold text-[#D4AF37]">
                          KSh {selectedCounty.monthlySavingsKes.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-[#D4D4D8]">
                          KSh {compareCounty.monthlySavingsKes.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right text-emerald-400">
                          {selectedCounty.monthlySavingsKes - compareCounty.monthlySavingsKes >= 0 ? '+' : '-'}KSh{' '}
                          {Math.abs(selectedCounty.monthlySavingsKes - compareCounty.monthlySavingsKes).toLocaleString()}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: BOARD PIPELINE (PASSCODE PROTECTED) */}
      {activeTab === 'board' && (
        <div>
          {!boardToken ? (
            <div className="mx-auto max-w-md rounded-xl border border-white/10 bg-[#111114] p-7">
              <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
                <Lock className="h-4 w-4" />
                <span>SMARTFORX INTELLIGENT C.E.O THE FOUNDER</span>
              </div>
              {boardAuthMode === 'forgot' && !authStatus?.needsSetup ? (
                <>
                  <h2 className="mt-2 font-display text-xl font-bold text-[#FAFAFA]">
                    Reset Private Password
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                    Enter your registered Owner email, Sovereign Recovery Key (or OWNER_RESET_CODE), and choose a new password.
                  </p>

                  <form onSubmit={handleBoardForgotPasswordSubmit} className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="board-forgot-email" className="block text-xs font-medium text-[#A1A1AA]">
                        Owner Email Address {authStatus?.ownerHint ? `(${authStatus.ownerHint})` : ''}
                      </label>
                      <input
                        id="board-forgot-email"
                        type="email"
                        required
                        value={ownerEmailInput}
                        onChange={(e) => setOwnerEmailInput(e.target.value)}
                        placeholder="Enter your owner email"
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="board-forgot-key" className="block text-xs font-medium text-[#A1A1AA]">
                        Sovereign Recovery Key or Emergency Reset Code
                      </label>
                      <input
                        id="board-forgot-key"
                        type="text"
                        required
                        value={recoveryKeyInput}
                        onChange={(e) => setRecoveryKeyInput(e.target.value)}
                        placeholder="SFX-XXXX-XXXX-XXXX-XXXX"
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 font-mono text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="board-forgot-new" className="block text-xs font-medium text-[#A1A1AA]">
                          New Password (min 8 chars)
                        </label>
                        <input
                          id="board-forgot-new"
                          type="password"
                          required
                          minLength={8}
                          value={forgotNewPassInput}
                          onChange={(e) => setForgotNewPassInput(e.target.value)}
                          placeholder="New password"
                          className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="board-forgot-confirm" className="block text-xs font-medium text-[#A1A1AA]">
                          Confirm Password
                        </label>
                        <input
                          id="board-forgot-confirm"
                          type="password"
                          required
                          minLength={8}
                          value={forgotConfirmPassInput}
                          onChange={(e) => setForgotConfirmPassInput(e.target.value)}
                          placeholder="Confirm password"
                          className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                    </div>

                    {authError && (
                      <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                        {authError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                    >
                      {authLoading ? 'Resetting...' : 'Reset Password & Sign In'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAuthError(null);
                        setBoardAuthMode('login');
                      }}
                      className="w-full rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
                    >
                      Back to Owner Sign-In
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <h2 className="mt-2 font-display text-xl font-bold text-[#FAFAFA]">
                    {authStatus?.needsSetup
                      ? 'Claim Sole Ownership'
                      : 'Owner Sign-In · Board Pipeline'}
                  </h2>
                  {!authStatus?.needsSetup && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300">
                      <Lock className="h-3 w-3" />
                      <span>Sole Ownership Permanently Sealed{authStatus?.ownerHint ? ` · ${authStatus.ownerHint}` : ''}</span>
                    </div>
                  )}
                  <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                    {authStatus?.needsSetup
                      ? 'Bind your personal name, owner email, and Device Fingerprint (plus optional Emergency Text backup). Once claimed, ownership is permanently locked so no one else can claim.'
                      : authStatus?.fingerprintEnabled
                        ? 'Tap Unlock with Owner Fingerprint for instant access, or open Emergency Text fallback if your sensor is unavailable.'
                        : 'Sign in with your verified Owner email and Emergency Text code to inspect inbound demo requests and partner enrollments.'}
                  </p>

                  {!authStatus?.needsSetup && authStatus?.fingerprintEnabled && (
                    <div className="mt-5 space-y-3 rounded-xl border border-[#D4AF37]/40 bg-[#09090B] p-4">
                      <button
                        type="button"
                        disabled={fpAuthLoading || authLoading}
                        onClick={handleFingerprintSignIn}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                      >
                        {fpAuthLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Fingerprint className="h-4 w-4" />
                        )}
                        <span>{fpAuthLoading ? 'Scanning Fingerprint...' : 'Unlock with Owner Fingerprint'}</span>
                      </button>

                      {authStatus.requires2fa && (
                        <div>
                          <label htmlFor="board-fp-totp" className="block text-[11px] font-medium text-[#D4AF37]">
                            6-Digit Authenticator Code (Required by 2FA)
                          </label>
                          <input
                            id="board-fp-totp"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={totpCodeInput}
                            onChange={(e) => setTotpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="000000"
                            className="mt-1 w-full rounded-lg border border-[#D4AF37]/45 bg-[#111114] px-3 py-2 font-mono text-sm tracking-[0.25em] text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>
                      )}

                      {authStatus.hasPasswordBackup && (
                        <button
                          type="button"
                          onClick={() => setShowEmergencyTextLogin((v) => !v)}
                          className="w-full text-center text-[11px] text-[#A1A1AA] hover:text-[#D4AF37]"
                        >
                          {showEmergencyTextLogin
                            ? 'Hide Emergency Text Login'
                            : 'Fingerprint Not Working? Use Emergency Text'}
                        </button>
                      )}
                    </div>
                  )}

                  {(authStatus?.needsSetup || !authStatus?.fingerprintEnabled || showEmergencyTextLogin) && (
                    <form onSubmit={handleBoardAuthSubmit} className="mt-5 space-y-4">
                      {authStatus?.needsSetup && (
                        <div>
                          <label htmlFor="board-owner-name" className="block text-xs font-medium text-[#A1A1AA]">
                            Your Full Name
                          </label>
                          <div className="relative mt-1.5">
                            <UserCheck className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#71717A]" />
                            <input
                              id="board-owner-name"
                              type="text"
                              required
                              minLength={2}
                              value={ownerNameInput}
                              onChange={(e) => setOwnerNameInput(e.target.value)}
                              placeholder="Enter your full name"
                              className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2.5 pl-9 pr-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                            />
                          </div>
                        </div>
                      )}

                      {(authStatus?.needsSetup || authStatus?.ownerClaimed) && (
                        <div>
                          <label htmlFor="board-owner-email" className="block text-xs font-medium text-[#A1A1AA]">
                            Owner Email Address {authStatus?.ownerHint ? `(${authStatus.ownerHint})` : ''}
                          </label>
                          <div className="relative mt-1.5">
                            <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#71717A]" />
                            <input
                              id="board-owner-email"
                              type="email"
                              required
                              value={ownerEmailInput}
                              onChange={(e) => setOwnerEmailInput(e.target.value)}
                              placeholder="Enter your owner email"
                              className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2.5 pl-9 pr-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="board-pass" className="block text-xs font-medium text-[#A1A1AA]">
                            {authStatus?.needsSetup
                              ? 'Emergency Text Backup (Optional if binding Fingerprint)'
                              : 'Emergency Text Passcode'}
                          </label>
                          {!authStatus?.needsSetup && (
                            <button
                              type="button"
                              onClick={() => {
                                setAuthError(null);
                                setBoardAuthMode('forgot');
                              }}
                              className="text-xs font-medium text-[#D4AF37] hover:underline"
                            >
                              Forgot Code?
                            </button>
                          )}
                        </div>
                        <div className="relative mt-1.5">
                          <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#71717A]" />
                          <input
                            id="board-pass"
                            type="password"
                            required={!authStatus?.needsSetup}
                            minLength={authStatus?.needsSetup && passcodeInput.trim() ? 8 : !authStatus?.needsSetup ? 1 : 0}
                            value={passcodeInput}
                            onChange={(e) => setPasscodeInput(e.target.value)}
                            placeholder={
                              authStatus?.needsSetup
                                ? 'Optional 8+ char backup (leave blank for Fingerprint-only)'
                                : 'Enter Emergency Text code'
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2.5 pl-9 pr-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>
                        {authStatus?.emergencyHelpText && !authStatus?.needsSetup && (
                          <p className="mt-1 text-[11px] text-[#A1A1AA]">
                            Owner Hint: <span className="text-[#D4AF37]">{authStatus.emergencyHelpText}</span>
                          </p>
                        )}
                      </div>

                      {!authStatus?.needsSetup && authStatus?.requires2fa && (
                        <div>
                          <label htmlFor="board-totp" className="block text-xs font-medium text-[#D4AF37]">
                            6-Digit Authenticator Code (2FA Active)
                          </label>
                          <input
                            id="board-totp"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            required
                            value={totpCodeInput}
                            onChange={(e) => setTotpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="000000"
                            className="mt-1.5 w-full rounded-lg border border-[#D4AF37]/45 bg-[#09090B] px-3 py-2.5 font-mono text-sm tracking-[0.25em] text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={authLoading || fpAuthLoading}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                      >
                        {authLoading
                          ? 'Verifying...'
                          : authStatus?.needsSetup
                            ? passcodeInput.trim()
                              ? 'Claim Access & Sign In'
                              : 'Bind Device Fingerprint & Sign In'
                            : 'Sign In as Owner'}
                      </button>
                    </form>
                  )}

                  {authError && (
                    <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200 space-y-2">
                      <p>{authError}</p>
                      {isEmbeddedIframe() && (
                        <a
                          href={typeof window !== 'undefined' ? window.location.href : '/'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#D4AF37] underline"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                          <span>Open Full Browser Tab for Hardware Fingerprint</span>
                        </a>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">
                    Inbound Strategic Pipeline
                  </h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Verified owner session active in memory · {leads.length} demo requests · {partners.length} partners
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {onOpenLiveActivity && (
                    <button
                      type="button"
                      onClick={onOpenLiveActivity}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/20"
                    >
                      <Activity className="h-3.5 w-3.5" />
                      My Live Activity
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleExportPipelineCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPipelineBriefing}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Briefing
                  </button>
                  <button
                    type="button"
                    onClick={() => loadBoardPipeline(boardToken)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${pipelineLoading ? 'animate-spin' : ''}`} />
                    Sync
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (boardToken) {
                        fetch('/api/auth/logout', {
                          method: 'POST',
                          headers: { Authorization: `Bearer ${boardToken}` },
                        }).catch(() => {});
                      }
                      onSetBoardToken(null);
                      setLeads([]);
                      setPartners([]);
                      setAuthError(null);
                    }}
                    className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                  >
                    Lock Session
                  </button>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114] lg:col-span-7">
                  <div className="border-b border-white/10 px-5 py-3.5 text-sm font-semibold text-[#FAFAFA]">
                    Strategic Demo Requests
                  </div>
                  <div className="divide-y divide-white/10">
                    {leads.map((lead) => (
                      <div key={lead.id} className="p-5 text-sm">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-semibold text-[#FAFAFA]">{lead.company}</span>
                          <span className="font-mono text-xs text-[#D4AF37]">{lead.industry}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#A1A1AA]">
                          {lead.name} · {lead.email} · {lead.region}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-[#D4D4D8]">{lead.challenge}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114] lg:col-span-5">
                  <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3.5 text-sm font-semibold text-[#FAFAFA]">
                    <Users className="h-4 w-4 text-[#D4AF37]" />
                    <span>Reseller Partners (100% Tier)</span>
                  </div>
                  <div className="divide-y divide-white/10">
                    {partners.map((partner) => (
                      <div key={partner.id} className="p-5 text-sm">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-[#FAFAFA]">{partner.organization}</span>
                          <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
                            {partner.commissionRate}%
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#A1A1AA]">
                          {partner.contactName} · {partner.region}
                        </p>
                        <p className="mt-1 font-mono text-xs text-[#71717A]">
                          {partner.subdomainSlug}.smartforx.ai
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: OMNI AUTONOMOUS COMMAND AI */}
      {activeTab === 'command' && (
        <div className="space-y-8">
          <OmniCommandPanel onSelectTab={onSelectTab} onNavigate={onNavigate} />
          <GlobalEquipmentTechGrid variant="full" onNavigate={onNavigate} />
        </div>
      )}

      {/* TAB: CREATIVE STUDIO */}
      {activeTab === 'creative-studio' && <OmniCreativeStudioPanel />}

      {/* TAB: DATA-BASED SCENARIO FORECASTING */}
      {activeTab === 'forecasting' && <ScenarioForecastPanel />}

      {/* TAB: CRISIS WAR-ROOM SIMULATOR */}
      {activeTab === 'simulator' && <ScenarioWarRoomPanel />}

      {/* TAB: AUTONOMOUS WORKFLOW DAG BUILDER */}
      {activeTab === 'workflows' && <WorkflowDagPanel />}

      {/* TAB: INTERACTIVE ROI & VISUAL STUDIO */}
      {activeTab === 'impact' && <ImpactStudioPanel />}
      </motion.div>
    </div>
  );
}
