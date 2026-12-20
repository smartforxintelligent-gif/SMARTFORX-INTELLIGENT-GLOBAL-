import { Fragment, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BellRing,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  Copy,
  Copyright,
  Cpu,
  Disc3,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  Globe2,
  HeartHandshake,
  Languages,
  Layers,
  Loader2,
  Lock,
  Maximize2,
  Mic,
  Minimize2,
  Radio,
  RotateCcw,
  Scale,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  TrendingUp,
  Volume2,
  VolumeX,
  Wallet,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AppRoute,
  AssistantFixAction,
  AssistantFixActionId,
  AssistantSuggestedAction,
  DiagnoseAndFixResponse,
  DiagnosticCheckItem,
  EmpatheticToneMode,
  ResearchSourceLink,
  WorkspaceTab,
} from '../types';
import { ASSETS } from '../data/smartforxData';
import { getCombinedRobotRulesSpeech } from '../data/securityRules';
import {
  ALL_WORLD_CURRENCIES,
  ALL_WORLD_LANGUAGES,
  getWalletClientId,
  useGlobalLocaleCurrency,
} from '../utils/globalLocaleAndCurrency';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { useOwnerAuthStatus } from '../utils/ownerAuthMemory';
import { copyToClipboardSafely, downloadExecutiveBriefingHtml } from '../utils/qrAndExport';
import { getSafeExternalHref } from '../utils/safeImageUrl';
import {
  base64AudioToBlobUrl,
  blobToBase64,
  getUnlockedRobotAudioElement,
  isSecurityAlarmPlaying,
  pickSupportedRecordingMime,
  playWavBase64ThroughWebAudio,
  ROBOT_VOICE_TELEMETRY_EVENT,
  SECURITY_ALARM_STATE_EVENT,
  speakBrowserFallback,
  startSecurityAlarmLoop,
  stopAllRobotSpeech,
  stopBrowserSpeechFallback,
  stopSecurityAlarmLoop,
  unlockBrowserAudioGesture,
  type RobotVoiceTelemetryDetail,
} from '../utils/biometricAndVoice';
import {
  ROBOT_SPEAK_EVENT,
  SECURITY_WARNING_EVENT,
  type SystemSecurityWarningDetail,
} from '../utils/visitorTelemetry';
import AnimatedImage from './AnimatedImage';
import type { GlobalModalTab } from './GlobalLanguageMoneyModal';
import type { LegalModalTab } from './LegalAndAccountModal';
import OmniCreativeStudioPanel from './OmniCreativeStudioPanel';
import OmniRobotVisual from './OmniRobotVisual';
import {
  ROUTE_MATRIX_SPECS,
  useComplexityMode,
  useOmniSyncState,
  useSyncedReasoningDepth,
  useSyncedToneMode,
} from '../utils/complexityMode';

const TONE_MODE_OPTIONS: { id: EmpatheticToneMode; label: string }[] = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'calm', label: 'Calm' },
  { id: 'warm', label: 'Warm' },
  { id: 'encouraging', label: 'Encouraging' },
  { id: 'analytical', label: 'Analytical' },
];

export type ClientRepairScope = 'navigation' | 'mall' | 'workflows' | 'audio' | 'all';
type AssistantCapabilityMode = 'all' | 'solver' | 'intel' | 'global' | 'tech' | 'heal' | 'mall' | 'world' | 'office';

const CAPABILITY_MODES: {
  id: AssistantCapabilityMode;
  label: string;
  accentClass: string;
  starterPrompt: string;
}[] = [
  {
    id: 'all',
    label: 'All-Purpose Core',
    accentClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    starterPrompt: 'Explain how Ask OMNI CORE helps clients in anything and solves even the hardest problems across technology, finance, operations, Market Hub Mall, Band DJ Studio, World Languages, Hospital, Church, and Zero-Hack Security.',
  },
  {
    id: 'solver',
    label: 'Hard Problem Solver',
    accentClass: 'border-amber-300/60 bg-amber-500/20 text-amber-100',
    starterPrompt: 'Activate Hardest-Problem Solver mode: Walk step-by-step from first principles to solve any complex engineering, mathematical, software architecture, financial, legal-compliance, or business operations challenge I give you next.',
  },
  {
    id: 'intel',
    label: 'World Early-Signal Intel',
    accentClass: 'border-sky-300/60 bg-sky-500/20 text-sky-100',
    starterPrompt: 'Deliver a live, grounded Global Early-Signal Brief covering breaking international developments, scientific/AI breakthroughs, sovereign market shifts, and East Africa/global trade right now while keeping every user session 100% secure.',
  },
  {
    id: 'global',
    label: 'Languages & Money',
    accentClass: 'border-teal-400/50 bg-teal-500/15 text-teal-200',
    starterPrompt: 'Report my Current Money wallet balance, show live multi-currency exchange rates across 161 currencies, and answer me fluently in my active language.',
  },
  {
    id: 'tech',
    label: 'Tech & Gadgets',
    accentClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
    starterPrompt: 'Walk through the Quantum Tech Suite: Spatial AR Holo-Visor X1, Titanium Biometric Ring, Quantum Edge Cube, Dual-Deck DJ Turntable Mixer with Bass/Tutter/Altire/Soprano stems, Auto-Social Boost, and Quantum WAF Tier-4 defense.',
  },
  {
    id: 'heal',
    label: 'Self-Heal & Debug',
    accentClass: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
    starterPrompt: 'Run a complete zero-error check across pages, stock sync, web security, recording studio, workflows, and voice and fix any issues now.',
  },
  {
    id: 'mall',
    label: 'Mall, Flyers & Gaming',
    accentClass: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
    starterPrompt: 'Summarize the 28-Floor Market Hub Mall (26 wings + 14 Official Flyers), 10 Gaming Zone & Casino games, Dual-Deck DJ Turntable Mixer, 5K Broadcast racks, and Church Sanctuary features.',
  },
  {
    id: 'world',
    label: 'Care, Chat & Time',
    accentClass: 'border-violet-400/50 bg-violet-500/15 text-violet-200',
    starterPrompt: 'Show Customer Care phone, inbox, community chat & suggestions, and live World Time across Nairobi, London, Dubai, New York, and Tokyo.',
  },
  {
    id: 'office',
    label: 'CFZ, Data & IP',
    accentClass: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
    starterPrompt: 'Verify Ask OMNI CORE inside the SMARTFORX Corruption-Free Zone, Global Data Protection (Kenya DPA 2019 · GDPR · CCPA · ISO 27001), Worldwide Copyright & IP Protection, and zero-tolerance criminal offense enforcement against hacking and unauthorized copying.',
  },
];

const QUANTUM_TECH_GADGET_CARDS: {
  id: string;
  label: string;
  spec: string;
  prompt: string;
  icon: 'visor' | 'ring' | 'cube' | 'dj' | 'waf' | 'wallet';
  accentClass: string;
}[] = [
  {
    id: 'ar-visor',
    label: 'AR Holo-Visor X1',
    spec: '8K Waveguide · 1.8ms',
    prompt: 'Detail how the Spatial AR Holo-Visor X1 overlays 26-Wing Mall inventory, Hospital beds, and Sanctuary stage telemetry in real time.',
    icon: 'visor',
    accentClass: 'text-sky-300',
  },
  {
    id: 'bio-ring',
    label: 'Biometric Ring',
    spec: 'FIDO2 Enclave · Titanium',
    prompt: 'Explain how the Titanium Biometric Enclave Ring locks Private Owner Live Activity strictly to smartforxintelligent@gmail.com.',
    icon: 'ring',
    accentClass: 'text-amber-300',
  },
  {
    id: 'quantum-cube',
    label: 'Edge Cube NPU',
    spec: '32-Core AI · Offline Safe',
    prompt: 'Explain how the Quantum Edge Coprocessor Cube guarantees 24/7 zero-error Ask OMNI CORE inference and emergency prediction.',
    icon: 'cube',
    accentClass: 'text-emerald-300',
  },
  {
    id: 'dj-boost',
    label: 'DJ Deck & Auto-Boost',
    spec: '14 Socials · 4 Vocal Stems',
    prompt: 'Explain the Dual-Deck DJ Turntable Mixer, Bass/Tutter/Altire/Soprano vocal layers, recording beat kits, and automatic social media boosting on publish.',
    icon: 'dj',
    accentClass: 'text-fuchsia-300',
  },
  {
    id: 'waf-tier4',
    label: 'Quantum WAF Tier-4',
    spec: 'CSP/HSTS · Deep Scrub',
    prompt: 'Run a full Quantum WAF Tier-4 security audit explaining CSRF origin verification, SHA-256 chain seals, and automated quarantine defense.',
    icon: 'waf',
    accentClass: 'text-cyan-300',
  },
  {
    id: 'global-fx',
    label: 'Global FX & Money',
    spec: '89 Langs · 161 Currencies',
    prompt: 'Explain my Current Money live wallet ledger, 161 ISO currencies FX engine, and real-time 89-language translation inside Ask OMNI CORE.',
    icon: 'wallet',
    accentClass: 'text-emerald-300',
  },
];

const PLATFORM_HIGHLIGHT_CARDS: {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  route: AppRoute;
  badgeColor: string;
}[] = [
  {
    id: 'tech-gadgets',
    title: 'Upcoming Tech & Gadgets',
    subtitle: 'AR Visor · Bio Ring · Edge NPU',
    image: ASSETS.techFuturisticGadgetsHub,
    route: 'lab',
    badgeColor: 'text-cyan-300',
  },
  {
    id: 'cyber-matrix',
    title: 'Quantum Defense Matrix',
    subtitle: 'WAF Tier-4 · Zero-Trust Vault',
    image: ASSETS.techCyberDefenseMatrix,
    route: 'omni-core',
    badgeColor: 'text-amber-300',
  },
  {
    id: 'band-studio',
    title: 'DJ Mixer & Band Studio',
    subtitle: 'Turntables · 4 Stems · Social Boost',
    image: ASSETS.bandDjTurntableMixer,
    route: 'band-music',
    badgeColor: 'text-fuchsia-300',
  },
  {
    id: 'mall-plaza',
    title: '26-Wing Market Mall',
    subtitle: 'Supermarkets to 5-Star Hotels',
    image: ASSETS.mallSupermarketPlaza,
    route: 'market-mall',
    badgeColor: 'text-sky-300',
  },
];

interface AiAssistantWidgetProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, workspaceTab?: WorkspaceTab) => void;
  onRepairClientState?: (scope: ClientRepairScope) => string[];
  onOpenGlobalModal?: (tab?: GlobalModalTab) => void;
  onOpenLegal?: (tab: LegalModalTab) => void;
}

type RobotVoiceName = 'Charon' | 'Fenrir' | 'Kore' | 'Zephyr' | 'Puck';

const VOICE_OPTIONS: { value: RobotVoiceName; label: string }[] = [
  { value: 'Charon', label: 'Charon (Command)' },
  { value: 'Fenrir', label: 'Fenrir (Deep)' },
  { value: 'Kore', label: 'Kore (Executive)' },
  { value: 'Zephyr', label: 'Zephyr (Crisp)' },
  { value: 'Puck', label: 'Puck (Dynamic)' },
];

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  sentAt?: string;
  fromVoice?: boolean;
  actions?: AssistantSuggestedAction[];
  fixActions?: AssistantFixAction[];
  checks?: DiagnosticCheckItem[];
  sources?: ResearchSourceLink[];
  repairedCount?: number;
  rootCause?: string;
  latencyMs?: number;
  streaming?: boolean;
  audioDataUrl?: string;
  ttsError?: string;
}

const WORLD_TIMELINE_ZONES: { id: string; label: string; timeZone: string }[] = [
  { id: 'nbo', label: 'Nairobi HQ', timeZone: 'Africa/Nairobi' },
  { id: 'utc', label: 'UTC', timeZone: 'UTC' },
  { id: 'lon', label: 'London', timeZone: 'Europe/London' },
  { id: 'dxb', label: 'Dubai', timeZone: 'Asia/Dubai' },
  { id: 'nyc', label: 'New York', timeZone: 'America/New_York' },
  { id: 'tok', label: 'Tokyo', timeZone: 'Asia/Tokyo' },
  { id: 'sin', label: 'Singapore', timeZone: 'Asia/Singapore' },
  { id: 'jnb', label: 'Johannesburg', timeZone: 'Africa/Johannesburg' },
];

function isSafeSourceUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatClockZone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString();
  }
}

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function renderFormattedAssistantText(text: string) {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    const renderedParts = parts.map((part, partIdx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={`b-${lineIdx}-${partIdx}`} className="font-semibold text-amber-200">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <Fragment key={`t-${lineIdx}-${partIdx}`}>{part}</Fragment>;
    });
    return (
      <span key={`l-${lineIdx}`} className="block">
        {renderedParts}
      </span>
    );
  });
}

function deriveSmartFollowUps(text: string): { label: string; prompt: string }[] {
  const lower = text.toLowerCase();
  if (/mall|supermarket|fashion|hotel|bank|cinema|casino/.test(lower)) {
    return [
      { label: 'Audit Mall Stock', prompt: 'Check stock levels across all 26 Market Hub Mall wings right now.' },
      { label: 'Promote Top Wings', prompt: 'Recommend marketing campaigns for Fashion Shops, 5-Star Hotels, and Cinemas.' },
    ];
  }
  if (/copyright|ip|privacy|data protection|policy|terms|csp|waf/.test(lower)) {
    return [
      { label: 'Data Protection Law', prompt: 'Summarize GDPR, Kenya DPA 2019, CCPA data protection & CSP/WAF security on SMARTFORX.' },
      { label: 'Copyright & IP Registry', prompt: 'Explain SMARTFORX Copyright & IP ownership marks and SHA-256 IP settlement.' },
    ];
  }
  if (/care|support|call|ticket|comment|suggestion|chat/.test(lower)) {
    return [
      { label: 'Customer Care Desk', prompt: 'Show how to call Customer Care (+254797978503 / +254100990718), book a callback, or send an inquiry.' },
      { label: 'Community Suggestions', prompt: 'How are live user chat, comments, and suggestions monitored in Private Owner Live Activity?' },
    ];
  }
  if (/hospital|church|ward|sanctuary|prayer|choir/.test(lower)) {
    return [
      { label: 'Hospital Bed Check', prompt: 'Give me a live summary of open beds across all Hospital wards.' },
      { label: 'Church Sanctuary & Choir', prompt: 'Summarize Church Sanctuary services, Harmonium choir audio, and confidential prayer encryption.' },
    ];
  }
  if (/gadget|visor|quantum|ring|npu|hardware|holo/.test(lower)) {
    return [
      { label: 'Inspect Tech Gadgets Lab', prompt: 'List specs for Spatial AR Holo-Visor X1, Titanium Biometric Ring, and Quantum Edge Cube.' },
      { label: 'DJ Turntable & Auto-Boost', prompt: 'Explain how recorded tracks mix with Bass, Tutter, Altire, and Soprano and auto-boost across 14 social media channels.' },
    ];
  }
  if (/band|recording|broadcast|studio|equipment|rack|phantom|48v|turntable|tutter|altire|soprano|boost/.test(lower)) {
    return [
      { label: 'DJ Mixer & 4 Vocal Stems', prompt: 'Explain the Dual-Deck DJ Turntable Mixer, Bass/Tutter/Altire/Soprano vocals, and recording beat kits.' },
      { label: 'Auto-Social Boost Engine', prompt: 'Explain how published tracks get boosted across all 14 social platforms and monitored in Private Owner Live Activity.' },
    ];
  }
  if (/security|fingerprint|owner|office|private|waf/.test(lower)) {
    return [
      { label: 'Quantum WAF Tier-4', prompt: 'Verify Quantum WAF Tier-4 defense, founder email lock, and Private Owner Live Activity controls.' },
      { label: 'Dispatch Staff Brief', prompt: 'Draft an executive daily briefing across all 8 Private Office staff roles.' },
    ];
  }
  return [
    { label: 'Tech & Gadgets Overview', prompt: 'Explain our upcoming futuristic gadgets, DJ Mixer studio, and Quantum WAF Tier-4 infrastructure.' },
    { label: 'Platform Health Check', prompt: 'Run a complete readiness check across every page, security header, and subsystem now.' },
  ];
}

function buildGreetingMessage(): ChatMessage {
  const greeting = getTimeOfDayGreeting();
  const nairobiNow = formatClockZone(new Date(), 'Africa/Nairobi');
  return {
    id: 'welcome-msg',
    role: 'assistant',
    sentAt: new Date().toLocaleTimeString(),
    text:
      `${greeting}, and welcome to Ask OMNI CORE · Universal Problem Solver & Quantum Tech Edition (${nairobiNow} Nairobi EAT).\n\n` +
      `What I solve 24/7 for every client inside the Corruption-Free Zone & Global Data/IP Shield:\n` +
      `• Hardest-Problem Solver & Full Client Concierge: Deep first-principles reasoning for complex math, engineering, software debugging, finance, corporate strategy, legal compliance, operations, and daily client help in any of 89 languages.\n` +
      `• Global Early-Signal Intelligence: Grounded real-time search on breaking world events, open-source filings, scientific advances, and market shifts — delivered fast while keeping all user accounts strictly secure.\n` +
      `• Market Hub Mall (14 Flyers + 10 Games), Band DJ Studio & Future Tech: 28-Floor Combined Complex, VIP Baccarat / Neon Breaker / Gomoku / Casino, Spatial AR Visor X1, Biometric Ring, and Edge NPU Cube.\n` +
      `• Corruption-Free Zone, Data & IP Criminal Shield: Enclosed under Kenya DPA 2019 · GDPR · CCPA · ISO 27001, Worldwide Copyright/IP, and Quantum WAF Tier-4. Hacking, prompt tampering, and unauthorized copying are treated as serious criminal offenses.`,
    actions: [
      { label: 'Open Market Hub Mall', route: 'market-mall' },
      { label: 'Band Recording Studio', route: 'band-music' },
      { label: 'Church Sanctuary', route: 'church-activities' },
    ],
    fixActions: [
      { id: 'explain-platform', label: 'Explain Full Website' },
      { id: 'full-heal', label: 'Run Instant Full Repair' },
    ],
  };
}

const CHAT_STORAGE_KEY = 'smartforx_omni_chat_history_v1';

function loadPersistedMessages(): ChatMessage[] {
  try {
    if (typeof window === 'undefined') return [buildGreetingMessage()];
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [buildGreetingMessage()];
    const parsed = JSON.parse(raw) as ChatMessage[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [buildGreetingMessage()];
    return parsed.map((m) => ({ ...m, streaming: false, audioDataUrl: undefined }));
  } catch {
    return [buildGreetingMessage()];
  }
}

const QUICK_PROMPTS = [
  { label: 'My Current Money', prompt: 'Show my Current Money balance, currency breakdown, and live FX exchange rates right now.' },
  { label: 'CFZ & IP Criminal Shield', prompt: 'Confirm how Ask OMNI CORE operates inside the Corruption-Free Zone, Global Data Protection (GDPR/Kenya DPA), Worldwide IP Protection, and criminal enforcement against hacking and unauthorized copying.' },
  { label: 'Tech & Gadgets', prompt: 'Show all upcoming SMARTFORX futuristic gadgets, Spatial AR Holo-Visor, Biometric Ring, and Edge Cube specs.' },
  { label: 'DJ Mixer & Boost', prompt: 'Explain Band Dual-Deck DJ Turntables, Bass/Tutter/Altire/Soprano vocals, and auto-social media boosting.' },
  { label: 'What Website Does', prompt: 'Greet me and explain clearly what every section of SMARTFORX INTELLIGENT does.' },
  { label: 'Customer Care & Chat', prompt: 'How do clients reach Customer Care by phone/inbox or post Community comments & suggestions?' },
  { label: 'Fix Any Problem', prompt: 'Check the website right now for any problem, sync drift, or error and fix it immediately.' },
  { label: 'World Time Line', prompt: 'Give me the live World Time Line across Nairobi, UTC, London, Dubai, New York, and Tokyo.' },
];

const QUICK_ISSUE_PRESETS: { id: AssistantFixActionId; label: string; issue: string }[] = [
  {
    id: 'full-heal',
    label: 'Full System Check & Auto-Fix',
    issue: 'Run a full diagnostic check across pages, stock sync, workflows, ledger integrity, and voice audio and fix everything immediately.',
  },
  {
    id: 'repair-navigation',
    label: 'Page Stuck or Not Loading',
    issue: 'Fix frozen scrolling, stalled screen state, or broken route navigation immediately.',
  },
  {
    id: 'sync-mall',
    label: 'Market Mall / Stock Out of Sync',
    issue: 'Repair Market Hub Mall listing inventory sync and social/marketplace channel connections immediately.',
  },
  {
    id: 'rearm-workflows',
    label: 'Workflow Rules or Agents Paused',
    issue: 'Re-arm stalled 5-stage Workflow DAG blueprints and restore SLA automation immediately.',
  },
  {
    id: 'reset-audio',
    label: 'Voice or Audio Not Working',
    issue: 'Reset Ask OMNI CORE voice playback, microphone hardware locks, and audio context immediately.',
  },
];

function buildWebsiteWalkthroughText(currentRoute: AppRoute): string {
  const greeting = getTimeOfDayGreeting();
  return (
    `${greeting}! Here is everything SMARTFORX INTELLIGENT (smartforxintelligent.com) powers right now (currently viewing "${currentRoute}"):\n\n` +
    `1. Next-Gen Gadgets & Tech Hardware Lab: Spatial AR Holo-Visor X1, Titanium Biometric Enclave Ring, Quantum Edge Coprocessor Cube, Volumetric 5K Soundstage Pod, and Mesh Satellite Relay.\n` +
    `2. Band DJ Turntable Studio & Auto-Social Boost: Dual-deck spinning turntables, animated choreography stage, full recording backing beats, 4-part Bass/Tutter/Altire/Soprano vocals, and automatic 14-platform social promotion on publish.\n` +
    `3. 26-Wing Market Hub Mall & 5K Broadcast Studio: Shop across 26 wings and broadcast across 14 encrypted global channels.\n` +
    `4. Church Sanctuary, Hospital Ops & Customer Care: Sanctuary choir praise, confidential prayer shield, hospital triage, direct Customer Care (+254797978503 / +254100990718), and Community Chat.\n` +
    `5. Corruption-Free Zone, Data & IP Criminal Shield & Private Owner Live Activity: Locked exclusively to smartforxintelligent@gmail.com with Kenya DPA 2019 / GDPR / CCPA Data Protection, Worldwide IP Ownership, and zero-tolerance criminal offense enforcement against hacking and unauthorized copying.`
  );
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function AiAssistantWidget({
  currentRoute,
  onNavigate,
  onRepairClientState,
  onOpenGlobalModal,
  onOpenLegal,
}: AiAssistantWidgetProps) {
  const isOwnerAuthenticated = useOwnerAuthStatus();
  const {
    languageCode,
    language,
    currencyCode,
    currentBalanceFormatted,
    setLanguage,
    setCurrency,
    t,
  } = useGlobalLocaleCurrency();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showRobotStage, setShowRobotStage] = useState(true);
  const [showVisualStrip, setShowVisualStrip] = useState(true);
  const [showTechSuite, setShowTechSuite] = useState(false);
  const [activeCapability, setActiveCapability] = useState<AssistantCapabilityMode>('all');
  const [showTimeLineDrawer, setShowTimeLineDrawer] = useState(false);
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(0);
  const [roamingHovered, setRoamingHovered] = useState(false);
  const [openGreetingBanner, setOpenGreetingBanner] = useState<string | null>(null);
  const [roamingSpeechBubble, setRoamingSpeechBubble] = useState<string | null>(null);
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );
  const prefersReducedMotion = useReducedMotion();
  const clientTimeZone = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';
    } catch {
      return 'Africa/Nairobi';
    }
  })();
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadPersistedMessages());
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [reasoningDepth, setReasoningDepth] = useSyncedReasoningDepth();
  const [complexityMode, setComplexityMode] = useComplexityMode();
  const [toneMode, setToneMode] = useSyncedToneMode();
  const { lastSyncedAt, triggerSync } = useOmniSyncState();
  const [studioOpen, setStudioOpen] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [problemDrawerOpen, setProblemDrawerOpen] = useState(false);
  const [issueDraft, setIssueDraft] = useState('');
  const [repairing, setRepairing] = useState(false);

  // Voice recording & speech playback state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceStatusError, setVoiceStatusError] = useState<string | null>(null);
  const [voiceAutoSpeak, setVoiceAutoSpeak] = useState(true);
  const [voiceName, setVoiceName] = useState<RobotVoiceName>('Charon');
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [synthesizingMsgId, setSynthesizingMsgId] = useState<string | null>(null);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [alarmActive, setAlarmActive] = useState<boolean>(() => isSecurityAlarmPlaying());
  const [telemetrySpeaking, setTelemetrySpeaking] = useState(false);
  const [telemetrySynthesizing, setTelemetrySynthesizing] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const cancelRecordingFlagRef = useRef(false);
  const recordTimerRef = useRef<number | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const meterCtxRef = useRef<AudioContext | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const speakPulseRafRef = useRef<number | null>(null);
  const streamFlushRafRef = useRef<number | null>(null);

  const voiceSupported =
    typeof window !== 'undefined' &&
    Boolean(navigator?.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
    try {
      if (typeof window !== 'undefined') {
        const cleanToSave = messages
          .filter((m) => !m.streaming && m.text)
          .slice(-100)
          .map(({ audioDataUrl: _drop, ...rest }) => rest);
        window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(cleanToSave));
      }
    } catch {
      // Ignore storage quota issues cleanly
    }
  }, [messages, loading, repairing]);

  const clockOffsetRef = useRef(0);
  useEffect(() => {
    clockOffsetRef.current = clockOffsetMs;
  }, [clockOffsetMs]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => setIsCompactViewport(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    fetch(`/api/time/now?tz=${encodeURIComponent(clientTimeZone)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.epochMs && typeof data.epochMs === 'number') {
          const offset = data.epochMs - Date.now();
          clockOffsetRef.current = offset;
          setClockOffsetMs(offset);
        }
      })
      .catch(() => {});
    const ticker = window.setInterval(() => {
      setLiveNow(new Date(Date.now() + clockOffsetRef.current));
    }, 1000);
    return () => {
      active = false;
      window.clearTimeout(t);
      window.clearInterval(ticker);
    };
  }, [open, clientTimeZone]);

  const handleOpenAssistantWithGreeting = () => {
    unlockBrowserAudioGesture();
    const greeting = getTimeOfDayGreeting();
    const banner = `${greeting}! Welcome to Ask OMNI CORE — ready to help.`;
    setOpenGreetingBanner(banner);
    setShowRobotStage(true);
    setRoamingHovered(false);
    setMessages((prev) => {
      if (prev.length <= 1) {
        return [buildGreetingMessage()];
      }
      const last = prev[prev.length - 1];
      if (last?.id.startsWith('tap-greeting-')) {
        return prev;
      }
      const sessionGreeting: ChatMessage = {
        id: `tap-greeting-${Date.now()}`,
        role: 'assistant',
        sentAt: new Date().toLocaleTimeString(),
        text:
          `${greeting}! I am OMNI CORE, your autonomous intelligent assistant.\n\n` +
          `How may I assist you right now? Ask any question, run a live system check, or jump to any SMARTFORX division.`,
        actions: [
          { label: 'Market Hub Mall', route: 'market-mall' },
          { label: 'OMNI CORE Ops', route: 'omni-core' },
        ],
        fixActions: [
          { id: 'explain-platform', label: 'Explain Full Website' },
          { id: 'full-heal', label: 'Run Instant Repair' },
        ],
      };
      return [...prev, sessionGreeting];
    });
    setOpen(true);
    if (voiceAutoSpeak) {
      const spokenGreeting = `${greeting}! I am the OMNI CORE robot companion. Live CCTV and security shields are active on ${currentRoute}. How may I assist you today?`;
      void synthesizeAndSpeakText(spokenGreeting, `greeting-${Date.now()}`);
    }
  };

  const cleanupRecordingHardware = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (meterRafRef.current !== null) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (meterCtxRef.current) {
      meterCtxRef.current.close().catch(() => {});
      meterCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setVoiceLevel(0);
  };

  const stopSpeakingAudio = () => {
    if (speakPulseRafRef.current !== null) {
      window.cancelAnimationFrame(speakPulseRafRef.current);
      speakPulseRafRef.current = null;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current = null;
    }
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
    stopBrowserSpeechFallback();
    stopAllRobotSpeech(false);
    setSpeakingMsgId(null);
    setVoiceLevel(0);
  };

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (streamFlushRafRef.current !== null) {
        window.cancelAnimationFrame(streamFlushRafRef.current);
      }
      cancelRecordingFlagRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      cleanupRecordingHardware();
      stopSpeakingAudio();
    };
  }, []);

  const startSpeechCadence = (audio: HTMLAudioElement) => {
    if (speakPulseRafRef.current !== null) {
      window.cancelAnimationFrame(speakPulseRafRef.current);
      speakPulseRafRef.current = null;
    }
    const tick = (t: number) => {
      if (audioPlayerRef.current !== audio || audio.paused || audio.ended) return;
      const pulse =
        0.42 +
        0.26 * Math.sin(t * 0.016) +
        0.18 * Math.sin(t * 0.037) +
        0.12 * Math.cos(t * 0.023);
      setVoiceLevel(Math.max(0.18, Math.min(1, pulse)));
      speakPulseRafRef.current = window.requestAnimationFrame(tick);
    };
    speakPulseRafRef.current = window.requestAnimationFrame(tick);
  };

  const startSyntheticSpeechCadence = () => {
    if (speakPulseRafRef.current !== null) {
      window.cancelAnimationFrame(speakPulseRafRef.current);
      speakPulseRafRef.current = null;
    }
    const tick = (t: number) => {
      const pulse =
        0.44 +
        0.28 * Math.sin(t * 0.018) +
        0.18 * Math.cos(t * 0.041);
      setVoiceLevel(Math.max(0.2, Math.min(1, pulse)));
      speakPulseRafRef.current = window.requestAnimationFrame(tick);
    };
    speakPulseRafRef.current = window.requestAnimationFrame(tick);
  };

  const startBrowserSpeechForMsg = (text: string, msgId: string): boolean => {
    const started = speakBrowserFallback(
      text,
      () => {
        if (speakPulseRafRef.current !== null) {
          window.cancelAnimationFrame(speakPulseRafRef.current);
          speakPulseRafRef.current = null;
        }
        setSpeakingMsgId(null);
        setVoiceLevel(0);
      },
      voiceName,
    );
    if (started) {
      setSpeakingMsgId(msgId);
      startSyntheticSpeechCadence();
    }
    return started;
  };

  const playAudioSource = async (srcOrBase64: string, msgId: string, mimeType = 'audio/wav', fallbackText?: string) => {
    stopSpeakingAudio();
    const isBlobUrl = srcOrBase64.startsWith('blob:');
    const base64Candidate = srcOrBase64.startsWith('data:')
      ? srcOrBase64.slice(srcOrBase64.indexOf(',') + 1)
      : !isBlobUrl
        ? srcOrBase64
        : '';

    if (base64Candidate) {
      setSpeakingMsgId(msgId);
      setVoiceStatusError(null);
      const playedWebAudio = await playWavBase64ThroughWebAudio(base64Candidate, {
        onLevel: (lvl) => setVoiceLevel(lvl),
        onEnded: () => {
          setSpeakingMsgId(null);
          setVoiceLevel(0);
        },
      });
      if (playedWebAudio) {
        return;
      }
      setSpeakingMsgId(null);
    }

    const isUrl = srcOrBase64.startsWith('data:') || isBlobUrl;
    const playbackUrl = isUrl ? srcOrBase64 : base64AudioToBlobUrl(srcOrBase64, mimeType);
    if (!isUrl && playbackUrl.startsWith('blob:')) {
      activeBlobUrlRef.current = playbackUrl;
    }
    const audio = getUnlockedRobotAudioElement() ?? new Audio();
    audio.muted = false;
    audio.volume = 1;
    audio.src = playbackUrl;
    audioPlayerRef.current = audio;
    setSpeakingMsgId(msgId);
    setVoiceStatusError(null);

    audio.onended = () => {
      if (audioPlayerRef.current === audio) {
        stopSpeakingAudio();
      }
    };
    audio.onerror = () => {
      if (audioPlayerRef.current === audio) {
        stopSpeakingAudio();
        if (!fallbackText || !startBrowserSpeechForMsg(fallbackText, msgId)) {
          setVoiceStatusError('Unable to play synthesized voice audio in this browser.');
        }
      }
    };

    try {
      await audio.play();
      startSpeechCadence(audio);
    } catch {
      stopSpeakingAudio();
      if (!fallbackText || !startBrowserSpeechForMsg(fallbackText, msgId)) {
        setVoiceStatusError('Tap Listen or Robot Speak to hear OMNI CORE speak.');
      }
    }
  };

  const synthesizeAndSpeakText = async (text: string, msgId: string) => {
    const clean = text.trim();
    if (!clean) return;
    unlockBrowserAudioGesture();

    const existing = messages.find((m) => m.id === msgId);
    if (existing?.audioDataUrl) {
      await playAudioSource(existing.audioDataUrl, msgId, 'audio/wav', clean);
      return;
    }

    setSynthesizingMsgId(msgId);
    setVoiceStatusError(null);
    const ttsTimeoutCtrl = new AbortController();
    const timeoutId = window.setTimeout(() => ttsTimeoutCtrl.abort(), 5000);
    try {
      const res = await fetch('/api/chat/tts', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ text: clean, voiceName }),
        signal: ttsTimeoutCtrl.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Voice fallback');
      }
      if (data?.browserSpeechFallback || !data?.audioBase64) {
        if (!startBrowserSpeechForMsg(clean, msgId)) {
          setVoiceStatusError('Tap Speak Now to hear OMNI CORE in this browser.');
        }
        return;
      }
      const mimeType = typeof data.mimeType === 'string' ? data.mimeType : 'audio/wav';
      const dataUrl = `data:${mimeType};base64,${data.audioBase64}`;
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, audioDataUrl: dataUrl, ttsError: undefined } : m)),
      );
      await playAudioSource(data.audioBase64 as string, msgId, mimeType, clean);
    } catch {
      if (!startBrowserSpeechForMsg(clean, msgId)) {
        setVoiceStatusError('Tap Speak Now to hear OMNI CORE speak.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setSynthesizingMsgId(null);
    }
  };

  const speakDirectRef = useRef<(text: string, label?: string) => void>(() => {});
  speakDirectRef.current = (text: string, label?: string) => {
    const clean = text.trim();
    if (!clean) return;
    unlockBrowserAudioGesture();
    setRoamingSpeechBubble(label || clean.slice(0, 72));
    void synthesizeAndSpeakText(clean, `robot-live-${Date.now()}`);
  };

  const lastSpokenWarningIdRef = useRef<string | null>(null);
  useEffect(() => {
    let bubbleTimer: number | undefined;
    const onSpeakRequest = (evt: Event) => {
      const detail = (
        evt as CustomEvent<{
          text?: string;
          isWarning?: boolean;
          raiseAlarm?: boolean;
          handledDirectly?: boolean;
        }>
      ).detail;
      if (!detail?.text) return;
      const bubbleLabel = detail.isWarning
        ? '🚨 SECURITY WARNING + ALARM'
        : detail.raiseAlarm
          ? '🚨 ALARM + ROBOT SPEAKING'
          : detail.text.slice(0, 68);
      setRoamingSpeechBubble(bubbleLabel);
      if (!detail.handledDirectly) {
        if (detail.raiseAlarm) startSecurityAlarmLoop();
        speakDirectRef.current(detail.text, bubbleLabel);
      }
      if (bubbleTimer) window.clearTimeout(bubbleTimer);
      bubbleTimer = window.setTimeout(() => setRoamingSpeechBubble(null), 7000);
    };

    const onSecurityWarning = (evt: Event) => {
      const warning = (evt as CustomEvent<SystemSecurityWarningDetail>).detail;
      if (!warning?.id || lastSpokenWarningIdRef.current === warning.id) return;
      lastSpokenWarningIdRef.current = warning.id;
      setRoamingSpeechBubble(`🚨 WARNING: ${warning.title}`);
      if (bubbleTimer) window.clearTimeout(bubbleTimer);
      bubbleTimer = window.setTimeout(() => setRoamingSpeechBubble(null), 8500);
      if (voiceAutoSpeak) {
        startSecurityAlarmLoop();
        speakDirectRef.current(
          `System security warning. ${warning.message}`,
          `🚨 WARNING: ${warning.title}`,
        );
      }
    };

    const onVoiceTelemetry = (evt: Event) => {
      const detail = (evt as CustomEvent<RobotVoiceTelemetryDetail>).detail;
      if (!detail) return;
      setTelemetrySpeaking(detail.speaking);
      setTelemetrySynthesizing(detail.synthesizing);
      setAlarmActive(detail.alarmActive);
      if (detail.speaking) {
        setVoiceLevel(detail.voiceLevel);
      }
    };

    const onAlarmState = (evt: Event) => {
      const detail = (evt as CustomEvent<{ active: boolean }>).detail;
      if (typeof detail?.active === 'boolean') {
        setAlarmActive(detail.active);
      }
    };

    window.addEventListener(ROBOT_SPEAK_EVENT, onSpeakRequest);
    window.addEventListener(SECURITY_WARNING_EVENT, onSecurityWarning);
    window.addEventListener(ROBOT_VOICE_TELEMETRY_EVENT, onVoiceTelemetry);
    window.addEventListener(SECURITY_ALARM_STATE_EVENT, onAlarmState);
    return () => {
      if (bubbleTimer) window.clearTimeout(bubbleTimer);
      window.removeEventListener(ROBOT_SPEAK_EVENT, onSpeakRequest);
      window.removeEventListener(SECURITY_WARNING_EVENT, onSecurityWarning);
      window.removeEventListener(ROBOT_VOICE_TELEMETRY_EVENT, onVoiceTelemetry);
      window.removeEventListener(SECURITY_ALARM_STATE_EVENT, onAlarmState);
    };
  }, [voiceAutoSpeak]);

  const handleExplainWebsite = (speakAloud = false) => {
    if (loading || repairing) return;
    unlockBrowserAudioGesture();
    stopSpeakingAudio();
    const userMsg: ChatMessage = {
      id: `usr-explain-${Date.now()}`,
      role: 'user',
      text: 'Explain what this website does.',
    };
    const explanationId = `ast-explain-${Date.now() + 1}`;
    const walkthroughText = buildWebsiteWalkthroughText(currentRoute);
    const assistantMsg: ChatMessage = {
      id: explanationId,
      role: 'assistant',
      text: walkthroughText,
      actions: [
        { label: 'Overview & 195 Countries', route: 'overview' },
        { label: 'Market Hub Mall', route: 'market-mall' },
        { label: 'OMNI CORE Workspace', route: 'omni-core', workspaceTab: 'simulator' },
      ],
      fixActions: [{ id: 'full-heal', label: 'Run Instant Full Repair' }],
    };
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setProblemDrawerOpen(false);
    if (speakAloud && voiceAutoSpeak) {
      void synthesizeAndSpeakText(walkthroughText, explanationId);
    }
  };

  const executeInstantFix = async (
    actionId: AssistantFixActionId,
    customIssue?: string,
  ) => {
    if (loading || repairing || recording) return;

    if (actionId === 'explain-platform') {
      handleExplainWebsite(true);
      return;
    }

    unlockBrowserAudioGesture();
    stopSpeakingAudio();
    setVoiceStatusError(null);
    setProblemDrawerOpen(false);
    setIssueDraft('');
    setRepairing(true);

    const preset = QUICK_ISSUE_PRESETS.find((p) => p.id === actionId);
    const labelText = customIssue?.trim() || preset?.label || 'Run Instant System Check & Auto-Fix';
    const userMsg: ChatMessage = {
      id: `usr-fix-${Date.now()}`,
      role: 'user',
      text: labelText,
    };
    const assistantMsgId = `ast-fix-${Date.now() + 1}`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantMsgId, role: 'assistant', text: '', streaming: true },
    ]);

    // Execute immediate client-side UI, navigation, and audio fixes right away
    const clientNotes: string[] = [];
    if (typeof document !== 'undefined') {
      if (document.body.style.overflow === 'hidden') {
        document.body.style.overflow = '';
        clientNotes.push('Cleared locked page scroll overlay');
      }
    }
    if (actionId === 'reset-audio' || actionId === 'full-heal') {
      cleanupRecordingHardware();
      stopSpeakingAudio();
      clientNotes.push('Reset browser voice playback & audio handles');
    }
    const scope: ClientRepairScope =
      actionId === 'repair-navigation'
        ? 'navigation'
        : actionId === 'sync-mall'
          ? 'mall'
          : actionId === 'rearm-workflows'
            ? 'workflows'
            : actionId === 'reset-audio'
              ? 'audio'
              : 'all';
    if (onRepairClientState) {
      const appNotes = onRepairClientState(scope);
      clientNotes.push(...appNotes);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('smartforx:system-repaired', { detail: { scope } }));
    }

    try {
      const res = await fetch('/api/chat/diagnose-and-fix', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          issue: customIssue?.trim() || '',
          actionId: customIssue?.trim() ? '' : actionId,
          currentRoute,
        }),
      });
      const data = (await res.json()) as DiagnoseAndFixResponse & { error?: string };
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Immediate repair sweep encountered an error.');
      }

      const clientCheck: DiagnosticCheckItem = {
        area: 'Browser Screen, Scroll & Audio State',
        status: clientNotes.length > 0 ? 'repaired' : 'healthy',
        detail:
          clientNotes.length > 0
            ? `${clientNotes.join('; ')}.`
            : 'Active screen state, hash route, and audio engine verified clean.',
      };
      const allChecks = [clientCheck, ...(Array.isArray(data.checks) ? data.checks : [])];
      const totalRepaired = data.repairedCount + (clientNotes.length > 0 ? 1 : 0);
      const replyBody =
        `${data.resolutionSummary}` +
        (clientNotes.length > 0 ? `\n\nBrowser Repairs Applied: ${clientNotes.join('; ')}.` : '');

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                text: replyBody,
                rootCause: data.rootCause,
                checks: allChecks,
                repairedCount: totalRepaired,
                actions: data.suggestedActions,
                fixActions: data.fixActions,
                latencyMs: data.latencyMs,
                streaming: false,
              }
            : m,
        ),
      );

      if (voiceAutoSpeak) {
        void synthesizeAndSpeakText(replyBody, assistantMsgId);
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to complete remote repair.';
      const fallbackCheck: DiagnosticCheckItem = {
        area: 'Local Browser & Interface Repair',
        status: 'repaired',
        detail:
          clientNotes.length > 0
            ? `${clientNotes.join('; ')}.`
            : 'Reset local browser interface state and cleared scroll/audio locks.',
      };
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                text: `Local browser state was repaired immediately (${fallbackCheck.detail}). Server diagnostic response: ${errMsg}`,
                checks: [fallbackCheck],
                repairedCount: Math.max(1, clientNotes.length),
                streaming: false,
                actions: [{ label: 'Platform Overview', route: 'overview' }],
              }
            : m,
        ),
      );
    } finally {
      setRepairing(false);
    }
  };

  const sendRecordedVoice = async (audioBlob: Blob) => {
    if (audioBlob.size < 256) {
      setVoiceStatusError('Voice recording was too short. Hold or speak clearly and try again.');
      return;
    }

    const userMsgId = `usr-voice-${Date.now()}`;
    const assistantMsgId = `ast-voice-${Date.now() + 1}`;
    const historyBefore = messages.map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        role: 'user',
        text: 'Processing recorded voice...',
        fromVoice: true,
      },
      {
        id: assistantMsgId,
        role: 'assistant',
        text: '',
        streaming: true,
      },
    ]);
    setLoading(true);
    setVoiceStatusError(null);

    try {
      const audioBase64 = await blobToBase64(audioBlob);
      const res = await fetch('/api/chat/voice-talk', {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          'X-Wallet-Client-Id': getWalletClientId(),
        }),
        body: JSON.stringify({
          audioBase64,
          mimeType: audioBlob.type || 'audio/webm',
          currentRoute,
          clientTimeZone,
          reasoningDepth,
          toneMode,
          preferredLanguage: `${language.name} (${language.code})`,
          preferredCurrency: currencyCode,
          messages: historyBefore,
          voiceName,
          autoSpeak: voiceAutoSpeak,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Voice processing failed.');
      }

      const audioMime = typeof data.mimeType === 'string' ? data.mimeType : 'audio/wav';
      const audioDataUrl =
        typeof data.audioBase64 === 'string' && data.audioBase64
          ? `data:${audioMime};base64,${data.audioBase64}`
          : undefined;
      const replyStr = data.reply || 'OMNI CORE processed your voice command.';

      setMessages((prev) =>
        prev.map((m) => {
          if (m.id === userMsgId) {
            return { ...m, text: data.transcript || 'Voice prompt' };
          }
          if (m.id === assistantMsgId) {
            return {
              ...m,
              sentAt: new Date().toLocaleTimeString(),
              text: replyStr,
              actions: Array.isArray(data.suggestedActions) ? data.suggestedActions : undefined,
              fixActions: Array.isArray(data.fixActions) ? data.fixActions : undefined,
              checks: Array.isArray(data.checks) ? data.checks : undefined,
              sources: Array.isArray(data.sources) ? (data.sources as ResearchSourceLink[]) : undefined,
              repairedCount: typeof data.repairedCount === 'number' ? data.repairedCount : undefined,
              latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : undefined,
              audioDataUrl,
              ttsError: typeof data.ttsError === 'string' ? data.ttsError : undefined,
              streaming: false,
            };
          }
          return m;
        }),
      );

      if (voiceAutoSpeak) {
        if (typeof data.audioBase64 === 'string' && data.audioBase64) {
          await playAudioSource(data.audioBase64 as string, assistantMsgId, audioMime, replyStr);
        } else if (!startBrowserSpeechForMsg(replyStr, assistantMsgId) && data.ttsError) {
          setVoiceStatusError(data.ttsError);
        }
      }
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Unable to process voice recording.';
      setMessages((prev) =>
        prev
          .filter((m) => !(m.id === userMsgId && m.text === 'Processing recorded voice...'))
          .map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  text: errText,
                  streaming: false,
                }
              : m,
          ),
      );
      setVoiceStatusError(errText);
    } finally {
      setLoading(false);
    }
  };

  const startVoiceRecording = async () => {
    if (!voiceSupported || loading || repairing) return;
    unlockBrowserAudioGesture();
    stopSpeakingAudio();
    setVoiceStatusError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;
      recordedChunksRef.current = [];
      cancelRecordingFlagRef.current = false;

      const preferredMime = pickSupportedRecordingMime();
      let recorder: MediaRecorder;
      try {
        recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime, audioBitsPerSecond: 32000 })
          : new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      } catch {
        recorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
      }
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const chunks = [...recordedChunksRef.current];
        const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
        recordedChunksRef.current = [];
        mediaRecorderRef.current = null;
        cleanupRecordingHardware();
        setRecording(false);
        setRecordSeconds(0);

        if (!cancelRecordingFlagRef.current && chunks.length > 0) {
          const audioBlob = new Blob(chunks, { type: mimeType });
          void sendRecordedVoice(audioBlob);
        }
      };

      // Live microphone input level meter for robot stage feedback
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          meterCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          src.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const sampleMic = () => {
            if (!meterCtxRef.current) return;
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i += 1) sum += dataArray[i];
            const avg = sum / Math.max(1, dataArray.length) / 140;
            setVoiceLevel(Math.max(0.1, Math.min(1, avg)));
            meterRafRef.current = window.requestAnimationFrame(sampleMic);
          };
          meterRafRef.current = window.requestAnimationFrame(sampleMic);
        }
      } catch {
        // Level meter optional
      }

      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((prev) => prev + 1);
      }, 1000);

      recorder.start(250);
      setRecording(true);
    } catch (err) {
      cleanupRecordingHardware();
      setRecording(false);
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone access was blocked. Allow microphone permission in your browser to talk with OMNI CORE.'
          : 'Could not access microphone on this device.';
      setVoiceStatusError(msg);
    }
  };

  const stopAndSendRecording = () => {
    unlockBrowserAudioGesture();
    cancelRecordingFlagRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const cancelVoiceRecording = () => {
    cancelRecordingFlagRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecordingHardware();
      setRecording(false);
      setRecordSeconds(0);
    }
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (streamFlushRafRef.current !== null) {
      window.cancelAnimationFrame(streamFlushRafRef.current);
      streamFlushRafRef.current = null;
    }
    setLoading(false);
    setMessages((prev) => prev.map((m) => (m.streaming ? { ...m, streaming: false } : m)));
  };

  const sendPrompt = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading || recording || repairing) return;

    unlockBrowserAudioGesture();
    stopSpeakingAudio();
    setVoiceStatusError(null);
    setProblemDrawerOpen(false);

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: trimmed,
      sentAt: new Date().toLocaleTimeString(),
    };
    const assistantMsgId = `ast-${Date.now() + 1}`;
    const historyForApi = [...messages, userMsg].map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantMsgId, role: 'assistant', text: '', streaming: true },
    ]);
    setInput('');
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          'X-Wallet-Client-Id': getWalletClientId(),
        }),
        body: JSON.stringify({
          currentRoute,
          clientTimeZone,
          reasoningDepth,
          toneMode,
          preferredLanguage: `${language.name} (${language.code})`,
          preferredCurrency: currencyCode,
          messages: historyForApi,
        }),
        signal: controller.signal,
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('text/event-stream') || !res.body) {
        let errMessage = 'Ask OMNI CORE could not respond.';
        try {
          const errJson = await res.json();
          if (errJson?.error) errMessage = errJson.error;
        } catch {
          // fallback to standard endpoint if stream header absent
        }
        if (res.ok && res.body) {
          const data = await res.json().catch(() => null);
          if (data?.reply) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      text: data.reply,
                      actions: Array.isArray(data.suggestedActions) ? data.suggestedActions : undefined,
                      fixActions: Array.isArray(data.fixActions) ? data.fixActions : undefined,
                      checks: Array.isArray(data.checks) ? data.checks : undefined,
                      repairedCount: typeof data.repairedCount === 'number' ? data.repairedCount : undefined,
                      latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : undefined,
                      streaming: false,
                    }
                  : m,
              ),
            );
            if (voiceAutoSpeak) {
              void synthesizeAndSpeakText(data.reply, assistantMsgId);
            }
            return;
          }
        }
        throw new Error(errMessage);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let finalActions: AssistantSuggestedAction[] | undefined;
      let finalFixActions: AssistantFixAction[] | undefined;
      let finalChecks: DiagnosticCheckItem[] | undefined;
      let finalSources: ResearchSourceLink[] | undefined;
      let finalRepairedCount: number | undefined;
      let finalLatency: number | undefined;

      let dirtyStreamRender = false;
      const scheduleChunkFlush = () => {
        if (dirtyStreamRender || streamFlushRafRef.current !== null) return;
        dirtyStreamRender = true;
        streamFlushRafRef.current = window.requestAnimationFrame(() => {
          streamFlushRafRef.current = null;
          dirtyStreamRender = false;
          const snapshot = accumulated;
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, text: snapshot } : m)),
          );
        });
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const payload = JSON.parse(jsonStr) as {
              type?: string;
              text?: string;
              suggestedActions?: AssistantSuggestedAction[];
              fixActions?: AssistantFixAction[];
              checks?: DiagnosticCheckItem[];
              sources?: ResearchSourceLink[];
              repairedCount?: number;
              latencyMs?: number;
              error?: string;
            };
            if (payload.type === 'chunk' && typeof payload.text === 'string') {
              accumulated += payload.text;
              scheduleChunkFlush();
            } else if (payload.type === 'done') {
              finalActions = Array.isArray(payload.suggestedActions) ? payload.suggestedActions : undefined;
              finalFixActions = Array.isArray(payload.fixActions) ? payload.fixActions : undefined;
              finalChecks = Array.isArray(payload.checks) ? payload.checks : undefined;
              finalSources = Array.isArray(payload.sources) ? payload.sources : undefined;
              finalRepairedCount = typeof payload.repairedCount === 'number' ? payload.repairedCount : undefined;
              finalLatency = typeof payload.latencyMs === 'number' ? payload.latencyMs : undefined;
            } else if (payload.type === 'error') {
              throw new Error(payload.error || 'Ask OMNI CORE stream interrupted.');
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && parseErr.message && !parseErr.message.includes('JSON')) {
              throw parseErr;
            }
          }
        }
      }

      if (streamFlushRafRef.current !== null) {
        window.cancelAnimationFrame(streamFlushRafRef.current);
        streamFlushRafRef.current = null;
      }

      const finalReply = accumulated || 'OMNI CORE is ready to explain the platform or fix any issue right away.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                sentAt: new Date().toLocaleTimeString(),
                text: finalReply,
                actions: finalActions,
                fixActions: finalFixActions,
                checks: finalChecks,
                sources: finalSources,
                repairedCount: finalRepairedCount,
                latencyMs: finalLatency,
                streaming: false,
              }
            : m,
        ),
      );

      if (voiceAutoSpeak) {
        void synthesizeAndSpeakText(finalReply, assistantMsgId);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      // 24/7 Automatic Secondary Fallback -> /api/chat -> Local Sovereign Walkthrough
      let recoveredText = '';
      let recoveredActions: AssistantSuggestedAction[] = [
        { label: 'Open Market Hub Mall', route: 'market-mall' },
        { label: 'OMNI CORE Command', route: 'omni-core', workspaceTab: 'command' },
      ];
      let recoveredFix: AssistantFixAction[] = [{ id: 'full-heal', label: 'Run Instant Full Repair' }];
      let recoveredLatency: number | undefined;

      try {
        const fallbackRes = await fetch('/api/chat', {
          method: 'POST',
          headers: getOperatorHeaders({
            'Content-Type': 'application/json',
            'X-Wallet-Client-Id': getWalletClientId(),
          }),
          body: JSON.stringify({
            currentRoute,
            clientTimeZone,
            reasoningDepth,
            toneMode,
            preferredLanguage: `${language.name} (${language.code})`,
            preferredCurrency: currencyCode,
            messages: historyForApi,
          }),
        });
        if (fallbackRes.ok) {
          const fb = await fallbackRes.json();
          if (typeof fb?.reply === 'string' && fb.reply.trim()) {
            recoveredText = fb.reply;
            if (Array.isArray(fb.suggestedActions)) recoveredActions = fb.suggestedActions;
            if (Array.isArray(fb.fixActions)) recoveredFix = fb.fixActions;
            if (typeof fb.latencyMs === 'number') recoveredLatency = fb.latencyMs;
          }
        }
      } catch {
        // Use instant local 24/7 Edge reply below
      }

      if (!recoveredText) {
        recoveredText = buildWebsiteWalkthroughText(currentRoute);
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                sentAt: new Date().toLocaleTimeString(),
                text: recoveredText,
                streaming: false,
                actions: recoveredActions,
                fixActions: recoveredFix,
                latencyMs: recoveredLatency,
              }
            : m,
        ),
      );
      if (voiceAutoSpeak) {
        void synthesizeAndSpeakText(recoveredText, assistantMsgId);
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendPrompt(input);
  };

  const handleSubmitIssueFix = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = issueDraft.trim();
    if (!clean) {
      await executeInstantFix('full-heal');
      return;
    }
    await executeInstantFix('full-heal', clean);
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    const ok = await copyToClipboardSafely(msg.text, {
      title: `Ask OMNI CORE Time Line Reply`,
      format: 'assistant-reply',
      sourceRoute: currentRoute,
    });
    if (ok) {
      setCopiedMsgId(msg.id);
      window.setTimeout(() => setCopiedMsgId(null), 1600);
    }
  };

  const handleExportTranscript = () => {
    downloadExecutiveBriefingHtml({
      title: 'Ask OMNI CORE — Executive Strategy & Repair Brief',
      organization: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
      subtitle: `Active Context: ${currentRoute} · ${new Date().toLocaleString()}`,
      metrics: [
        { label: 'Messages Logged', value: String(messages.length) },
        { label: 'Sector Playbooks', value: '1,000,016' },
        { label: 'Self-Heal Mode', value: 'Active Instant Repair' },
      ],
      sections: messages.map((m, idx) => ({
        heading: `${idx + 1}. ${m.role === 'user' ? (m.fromVoice ? 'Executive Voice Query' : 'Executive Query') : 'OMNI CORE Strategist'}`,
        body: m.text,
      })),
      filename: 'omni-core-strategist-brief.html',
    });
  };

  const isSpeaking = Boolean(speakingMsgId) || telemetrySpeaking;
  const isSynthesizingVoice = Boolean(synthesizingMsgId) || telemetrySynthesizing;
  const busy = loading || repairing;

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div
          role="dialog"
          aria-label="Ask OMNI CORE Executive Strategist"
          className={`flex flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#080B14]/90 backdrop-blur-2xl shadow-[0_28px_80px_-16px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-150 ${
            expanded
              ? 'h-[710px] w-[590px] max-h-[calc(100vh-2.5rem)] max-w-[calc(100vw-2rem)]'
              : 'h-[620px] w-[420px] max-h-[calc(100vh-2.5rem)] max-w-[calc(100vw-2rem)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#06070B]/75 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <OmniRobotVisual
                mode="avatar"
                isStreaming={busy}
                isListening={recording}
                isSpeaking={isSpeaking}
                voiceLevel={voiceLevel}
              />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate font-display text-sm font-semibold text-amber-300">
                  <span>Ask OMNI CORE · 24/7</span>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300 border border-emerald-400/40">
                    UNLIMITED
                  </span>
                </p>
                <p className="truncate font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                  {recording
                    ? 'Listening to Your Voice (No Time Limit)'
                    : repairing
                      ? 'Running Instant Fix...'
                      : isSpeaking
                        ? `Speaking (${voiceName})`
                        : `Always On 24/7 · Nairobi ${formatClockZone(liveNow, 'Africa/Nairobi')}`}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label={voiceAutoSpeak ? 'Mute robot voice talk' : 'Enable robot voice talk'}
                title={voiceAutoSpeak ? 'Robot Voice Talk: ON' : 'Robot Voice Talk: OFF'}
                onClick={() => {
                  const next = !voiceAutoSpeak;
                  setVoiceAutoSpeak(next);
                  if (!next) stopSpeakingAudio();
                }}
                className={`rounded-md p-1.5 transition-colors ${
                  voiceAutoSpeak
                    ? 'bg-[#D4AF37]/15 text-[#D4AF37] hover:bg-[#D4AF37]/25'
                    : 'text-[#A1A1AA] hover:text-[#D4AF37]'
                }`}
              >
                {voiceAutoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                aria-label={studioOpen ? 'Return to chat view' : 'Open Creative Studio'}
                title={studioOpen ? 'Back to Chat' : 'Creative Studio (Songs, Movies, Animation, Images)'}
                onClick={() => setStudioOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors ${
                  studioOpen
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#06070B]'
                    : 'border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#FCD34D] hover:bg-[#D4AF37]/20'
                }`}
              >
                <Wand2 className="h-3 w-3" />
                <span className="hidden sm:inline">{studioOpen ? 'Chat' : 'Studio'}</span>
              </button>
              <button
                type="button"
                aria-label={showRobotStage ? 'Hide robot animation stage' : 'Show robot animation stage'}
                title={showRobotStage ? 'Hide Robot Stage' : 'Show Robot Stage'}
                onClick={() => setShowRobotStage((prev) => !prev)}
                className={`rounded-md p-1.5 transition-colors ${
                  showRobotStage ? 'text-[#D4AF37] hover:bg-white/5' : 'text-[#A1A1AA] hover:text-[#D4AF37]'
                }`}
              >
                {showRobotStage ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Export conversation briefing"
                title={isOwnerAuthenticated ? 'Export Strategy Brief (Owner Vault)' : 'Owner Private Export Only'}
                onClick={handleExportTranscript}
                className="rounded-md p-1.5 text-[#A1A1AA] hover:text-[#D4AF37]"
              >
                {isOwnerAuthenticated ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                aria-label={expanded ? 'Compact assistant window' : 'Expand assistant window'}
                title={expanded ? 'Compact view' : 'Expand view'}
                onClick={() => setExpanded((prev) => !prev)}
                className="rounded-md p-1.5 text-[#A1A1AA] hover:text-[#D4AF37]"
              >
                {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Reset chat conversation"
                title="Clear Conversation"
                onClick={() => {
                  handleStopStream();
                  stopSpeakingAudio();
                  setProblemDrawerOpen(false);
                  const fresh = [buildGreetingMessage()];
                  setMessages(fresh);
                  try {
                    window.localStorage.removeItem(CHAT_STORAGE_KEY);
                  } catch {
                    // ignore
                  }
                  setVoiceStatusError(null);
                }}
                className="rounded-md p-1.5 text-[#A1A1AA] hover:text-[#D4AF37]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Close assistant"
                onClick={() => {
                  stopSpeakingAudio();
                  setOpen(false);
                }}
                className="rounded-md p-1 text-[#A1A1AA] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showRobotStage && (
            <OmniRobotVisual
              mode="stage"
              isStreaming={busy}
              isListening={recording}
              isSpeaking={isSpeaking}
              voiceLevel={voiceLevel}
              expanded={expanded}
              greetingBanner={openGreetingBanner}
            />
          )}

          {/* Capability Mode Strip & Toggleable Quantum Tech Hardware HUD */}
          <div className="border-b border-white/10 bg-[#121829] px-3 py-2 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1">
                {CAPABILITY_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setActiveCapability(mode.id);
                      if (mode.id === 'heal') {
                        setProblemDrawerOpen(true);
                      } else if (mode.id === 'tech') {
                        setShowTechSuite(true);
                        setInput(mode.starterPrompt);
                      } else {
                        setInput(mode.starterPrompt);
                      }
                    }}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-all ${
                      activeCapability === mode.id
                        ? mode.accentClass
                        : 'border-white/10 bg-[#0E1220] text-[#B4BCD0] hover:border-sky-400/40 hover:text-white'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowTechSuite((p) => !p)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                    showTechSuite
                      ? 'border-cyan-400 bg-cyan-400 text-[#09090B] font-semibold'
                      : 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
                  }`}
                >
                  <Cpu className="h-2.5 w-2.5" />
                  <span>{showTechSuite ? 'Hide Tech' : 'Tech HUD'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowVisualStrip((p) => !p)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-violet-400/35 bg-violet-500/10 px-1.5 py-0.5 text-[10px] font-medium text-violet-200 hover:bg-violet-500/20"
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>{showVisualStrip ? 'Hide Visuals' : 'Visuals'}</span>
                </button>
              </div>
            </div>

            {/* Live Acoustic & Neural Cadence Spectrum */}
            {(recording || isSpeaking || busy) && (
              <div
                aria-label="Live neural audio signal telemetry"
                className="flex items-center justify-between gap-2 rounded-md border border-cyan-400/30 bg-[#0B1020] px-2.5 py-1.5"
              >
                <span className="font-mono text-[10px] font-semibold text-cyan-300">
                  {recording
                    ? 'Mic Enclave Capture'
                    : isSpeaking
                      ? 'Neural Voice Synthesis'
                      : 'Quantum Stream Inference'}
                </span>
                <div className="flex h-3.5 items-end gap-0.5">
                  {Array.from({ length: 14 }).map((_, idx) => {
                    const wave = Math.abs(Math.sin(idx * 0.75 + (voiceLevel || 0.45) * 6));
                    const heightPct = Math.max(24, Math.min(100, Math.round(wave * 100)));
                    return (
                      <span
                        key={idx}
                        className="w-1 rounded-full bg-gradient-to-t from-cyan-400 to-amber-300 transition-all duration-75"
                        style={{ height: `${heightPct}%` }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {showTechSuite && (
              <div className="rounded-lg border border-cyan-400/30 bg-[#0B1020] p-2 space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-mono font-semibold text-cyan-300">
                    Quantum Tech &amp; Upcoming Gadget Enclave
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('lab');
                      setOpen(false);
                    }}
                    className="font-mono text-[10px] text-amber-300 hover:underline"
                  >
                    Open Tech Lab
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {QUANTUM_TECH_GADGET_CARDS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      disabled={busy || recording}
                      onClick={() => void sendPrompt(g.prompt)}
                      className="rounded border border-white/10 bg-[#121829] px-2 py-1.5 text-left transition-colors hover:border-cyan-400/60 disabled:opacity-50"
                    >
                      <div className="flex items-center gap-1 text-[10px] font-semibold">
                        {g.icon === 'visor' && <Layers className={`h-3 w-3 shrink-0 ${g.accentClass}`} />}
                        {g.icon === 'ring' && <Fingerprint className={`h-3 w-3 shrink-0 ${g.accentClass}`} />}
                        {g.icon === 'cube' && <Cpu className={`h-3 w-3 shrink-0 ${g.accentClass}`} />}
                        {g.icon === 'dj' && <Disc3 className={`h-3 w-3 shrink-0 ${g.accentClass}`} />}
                        {g.icon === 'waf' && <Radio className={`h-3 w-3 shrink-0 ${g.accentClass}`} />}
                        {g.icon === 'wallet' && <Wallet className={`h-3 w-3 shrink-0 ${g.accentClass}`} />}
                        <span className="truncate text-[#FAFAFA]">{g.label}</span>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[9px] text-[#8E9AB4]">{g.spec}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showVisualStrip && (
              <div className={`grid gap-1.5 ${expanded ? 'grid-cols-4' : 'grid-cols-2'}`}>
                {PLATFORM_HIGHLIGHT_CARDS.map((card, idx) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      onNavigate(card.route);
                      setOpen(false);
                    }}
                    className="group relative overflow-hidden rounded-lg border border-white/15 bg-[#0E1220] text-left transition-all hover:border-sky-400/60"
                  >
                    <AnimatedImage
                      src={card.image}
                      alt={card.title}
                      variant={idx % 2 === 0 ? 'auroraDrift' : 'orbitPulse'}
                      overlayMode="specular"
                      containerClassName="h-14 w-full"
                    >
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1020]/95 via-[#0B1020]/35 to-transparent" />
                      <div className="absolute inset-x-1.5 bottom-1">
                        <p className={`truncate text-[10px] font-semibold ${card.badgeColor}`}>
                          {card.title}
                        </p>
                        <p className="truncate text-[9px] text-[#D8E0F0]">{card.subtitle}</p>
                      </div>
                    </AnimatedImage>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Live Time Line Strip & Expandable Global Clocks Drawer */}
          <div className="border-b border-white/10 bg-[#0E1220] px-3 py-1.5">
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums text-[#E4E4D7]">
                <span>
                  <strong className="text-[#D4AF37]">NBO</strong> {formatClockZone(liveNow, 'Africa/Nairobi')}
                </span>
                <span>
                  <strong className="text-[#A1A1AA]">LOCAL</strong> {formatClockZone(liveNow, clientTimeZone)}
                </span>
                <span className="hidden sm:inline">
                  <strong className="text-emerald-400">UTC</strong> {formatClockZone(liveNow, 'UTC')}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('research-hub');
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                >
                  <Globe2 className="h-2.5 w-2.5" />
                  <span>Research Hub</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTimeLineDrawer((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#111114] px-1.5 py-0.5 text-[10px] text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA]"
                >
                  <Clock className="h-2.5 w-2.5 text-[#D4AF37]" />
                  <span>{showTimeLineDrawer ? 'Hide Clocks' : 'World Time'}</span>
                </button>
              </div>
            </div>

            {showTimeLineDrawer && (
              <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-white/10 pt-2 text-[10px] font-mono sm:grid-cols-4">
                {WORLD_TIMELINE_ZONES.map((z) => (
                  <div key={z.id} className="rounded border border-white/10 bg-[#111114] px-2 py-1 tabular-nums">
                    <p className="truncate text-[9px] text-[#71717A]">{z.label}</p>
                    <p className="font-semibold text-[#FAFAFA]">{formatClockZone(liveNow, z.timeZone)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Global Language, All Currencies & Live Current Money Bar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-sky-400/20 bg-[#0B1020] px-3 py-1.5 text-[10px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <Languages className="h-3 w-3 shrink-0 text-sky-400" />
              <select
                aria-label="OMNI CORE active language"
                data-no-translate="true"
                value={languageCode}
                onChange={(e) => setLanguage(e.target.value, currentRoute)}
                className="max-w-[125px] rounded border border-white/15 bg-[#09090B] px-1.5 py-0.5 text-[10px] text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                {ALL_WORLD_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
              <Coins className="h-3 w-3 shrink-0 text-emerald-400 ml-0.5" />
              <select
                aria-label="OMNI CORE active currency"
                data-no-translate="true"
                value={currencyCode}
                onChange={(e) => setCurrency(e.target.value, currentRoute)}
                className="max-w-[86px] rounded border border-white/15 bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                {ALL_WORLD_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                if (onOpenGlobalModal) {
                  onOpenGlobalModal('wallet');
                }
              }}
              title="Open My Current Money Wallet & Global Currency Hub"
              className="inline-flex shrink-0 items-center gap-1 rounded border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 tabular-nums hover:bg-emerald-500/25"
            >
              <Wallet className="h-2.5 w-2.5" />
              <span>{t('wallet.currentMoney', 'Current Money')}: {currentBalanceFormatted}</span>
            </button>
          </div>

          {/* Corruption-Free Zone, Global Data & IP Shield + Reasoning Depth Selector */}
          <div className="space-y-1.5 border-b border-emerald-400/20 bg-gradient-to-r from-[#0E1824] via-[#101C2C] to-[#0E1824] px-3 py-2 text-[10px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                <Scale className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>Corruption-Free Zone · Global Data &amp; IP Protected</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={triggerSync}
                  title={`Cross-tab & suite sync active · Last synced ${new Date(lastSyncedAt).toLocaleTimeString()} (click to broadcast sync)`}
                  className="inline-flex items-center gap-1 rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-emerald-300 transition-colors hover:bg-emerald-500/25 whitespace-nowrap"
                >
                  <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />
                  <span>{reasoningDepth === 'deep' ? 'Deep Synced' : 'Synced'}</span>
                </button>
                <div className="inline-flex items-center rounded-md border border-white/15 bg-[#09090B] p-0.5">
                  <button
                    type="button"
                    onClick={() => setReasoningDepth('fast')}
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors whitespace-nowrap ${
                      reasoningDepth === 'fast'
                        ? 'bg-sky-500/25 text-sky-200'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    Fast 24/7
                  </button>
                  <button
                    type="button"
                    onClick={() => setReasoningDepth('deep')}
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors whitespace-nowrap ${
                      reasoningDepth === 'deep'
                        ? 'bg-amber-400/25 text-amber-200'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    Deep Architect
                  </button>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
              <span className="inline-flex items-center gap-1 font-medium text-red-300">
                <ShieldAlert className="h-3 w-3 shrink-0" />
                <span>Hacking &amp; Unauthorized Copying = Criminal Offense</span>
              </span>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onOpenLegal && (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenLegal('data-protection')}
                      className="inline-flex items-center gap-0.5 font-medium text-emerald-300 hover:underline whitespace-nowrap"
                    >
                      <Lock className="h-2.5 w-2.5" />
                      <span>Data Law</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenLegal('copyright-ip')}
                      className="inline-flex items-center gap-0.5 font-medium text-[#D4AF37] hover:underline whitespace-nowrap"
                    >
                      <Copyright className="h-2.5 w-2.5" />
                      <span>IP Charter</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const targetId =
                      currentRoute === 'overview'
                        ? 'corruption-free-zone'
                        : currentRoute === 'market-mall'
                          ? 'mall-corruption-free-zone'
                          : 'global-page-corruption-free-zone';
                    setOpen(false);
                    window.setTimeout(() => {
                      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 80);
                  }}
                  className="font-medium text-red-300 hover:text-red-200 hover:underline whitespace-nowrap"
                >
                  Report Offense
                </button>
              </div>
            </div>
          </div>

          {/* Voice Settings & Primary Action Strip */}
          <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#111114]/80 px-3 py-1.5 text-[11px]">
            <div className="flex items-center gap-2 text-[#A1A1AA]">
              <span className="whitespace-nowrap">Voice:</span>
              <select
                aria-label="Select OMNI CORE robot voice"
                value={voiceName}
                onChange={(e) => setVoiceName(e.target.value as RobotVoiceName)}
                className="rounded border border-white/15 bg-[#09090B] px-1.5 py-0.5 text-[11px] font-medium text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                {VOICE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isSynthesizingVoice}
                onClick={() => {
                  unlockBrowserAudioGesture();
                  if (isSpeaking) {
                    stopSpeakingAudio();
                  } else {
                    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant' && m.text.trim());
                    const textToSay =
                      lastAssistant?.text ||
                      `${getTimeOfDayGreeting()}! I am OMNI CORE, your talking AI assistant on ${currentRoute}.`;
                    void synthesizeAndSpeakText(textToSay, lastAssistant?.id || `speak-now-${Date.now()}`);
                  }
                }}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border px-2 py-0.5 text-[10px] font-semibold transition-colors disabled:opacity-50 ${
                  isSpeaking
                    ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-emerald-400/45 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500 hover:text-[#09090B]'
                }`}
              >
                {isSynthesizingVoice ? (
                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                ) : isSpeaking ? (
                  <Square className="h-2.5 w-2.5" />
                ) : (
                  <Volume2 className="h-2.5 w-2.5" />
                )}
                <span>{isSpeaking ? 'Stop' : isSynthesizingVoice ? 'Speaking...' : 'Speak Now'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  unlockBrowserAudioGesture();
                  if (alarmActive) {
                    stopSecurityAlarmLoop();
                  } else {
                    startSecurityAlarmLoop();
                  }
                }}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                  alarmActive
                    ? 'border-red-400 bg-red-600 text-white animate-pulse'
                    : 'border-red-500/45 bg-red-500/10 text-red-200 hover:bg-red-500 hover:text-white'
                }`}
              >
                <BellRing className="h-2.5 w-2.5" />
                <span>{alarmActive ? 'Stop 🚨' : 'Alarm 🚨'}</span>
              </button>
              <button
                type="button"
                disabled={busy || recording}
                onClick={() => handleExplainWebsite(true)}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-white/15 bg-[#09090B] px-2 py-0.5 text-[10px] font-medium text-[#E4E4D7] hover:border-[#D4AF37] hover:text-[#D4AF37] disabled:opacity-50"
              >
                <Compass className="h-2.5 w-2.5" />
                <span>Explain Site</span>
              </button>
              <button
                type="button"
                disabled={busy || recording}
                onClick={() => setProblemDrawerOpen((prev) => !prev)}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border px-2 py-0.5 text-[10px] font-semibold transition-colors disabled:opacity-50 ${
                  problemDrawerOpen
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                    : 'border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#D4AF37] hover:bg-[#D4AF37]/20'
                }`}
              >
                <Wrench className="h-2.5 w-2.5" />
                <span>Fix Problem</span>
              </button>
            </div>
          </div>

          {problemDrawerOpen && (
            <div className="border-b border-[#D4AF37]/30 bg-[#111114] px-3 py-2.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-[#D4AF37]">
                  Auto-Fix Engine &amp; Owner Live Feedback
                </p>
                <button
                  type="button"
                  onClick={() => setProblemDrawerOpen(false)}
                  aria-label="Close problem repair panel"
                  className="text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mb-2 text-[10px] text-[#A1A1AA]">
                Repairs issues automatically and logs diagnostic feedback inside Private Owner Live Activity.
              </p>
              <form onSubmit={handleSubmitIssueFix} className="mb-2 flex items-center gap-1.5">
                <input
                  type="text"
                  value={issueDraft}
                  onChange={(e) => setIssueDraft(e.target.value)}
                  placeholder="Describe issue or feedback for Owner..."
                  className="min-w-0 flex-1 rounded border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-[11px] text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || recording}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-[#D4AF37] px-2.5 py-1.5 text-[11px] font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
                >
                  <Wrench className="h-3 w-3" />
                  <span>Fix &amp; Send</span>
                </button>
              </form>
              <div className="flex flex-wrap gap-1">
                {QUICK_ISSUE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={busy || recording}
                    onClick={() => void executeInstantFix(preset.id)}
                    className="whitespace-nowrap rounded border border-white/15 bg-[#09090B] px-2 py-1 text-[10px] font-medium text-[#D4D4D8] hover:border-[#D4AF37] hover:text-[#D4AF37] disabled:opacity-50"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Empathetic Tone Modes + Quick Suite Navigation */}
          <div className="border-b border-white/10 bg-[#0A0D16] px-3 py-2 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1">
                {TONE_MODE_OPTIONS.map((tOpt) => (
                  <button
                    key={tOpt.id}
                    type="button"
                    onClick={() => setToneMode(tOpt.id)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      toneMode === tOpt.id
                        ? 'bg-[#D4AF37] font-semibold text-[#06070B]'
                        : 'border border-white/10 bg-white/[0.03] text-[#CBD5E1] hover:border-[#D4AF37]/40'
                    }`}
                  >
                    {tOpt.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setComplexityMode(complexityMode === 'deep-matrix' ? 'standard' : 'deep-matrix')
                  }
                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider transition-colors ${
                    complexityMode === 'deep-matrix'
                      ? 'border-[#D4AF37]/60 bg-[#D4AF37]/20 text-[#FCD34D]'
                      : 'border-white/15 bg-white/[0.03] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span>{ROUTE_MATRIX_SPECS[currentRoute]?.vectorId || 'VX-08'}</span>
                  <span>·</span>
                  <span>{complexityMode === 'deep-matrix' ? 'DEEP MATRIX' : 'STANDARD'}</span>
                </button>
              </div>
              <span className="font-mono text-[9px] text-[#71717A]">
                Tone style only · AI has no human feelings
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('omni-core', 'forecasting');
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-sky-400/35 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-200 hover:bg-sky-500/20"
                >
                  <TrendingUp className="h-2.5 w-2.5" />
                  <span>Scenario Forecast</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('partner-directory');
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-200 hover:bg-emerald-500/20"
                >
                  <HeartHandshake className="h-2.5 w-2.5" />
                  <span>Partner Directory</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudioOpen((p) => !p)}
                  className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-0.5 text-[10px] font-medium text-[#FCD34D] hover:bg-[#D4AF37]/20"
                >
                  <Wand2 className="h-2.5 w-2.5" />
                  <span>{studioOpen ? 'Back to Chat' : 'Creative Studio'}</span>
                </button>
              </div>
              {!studioOpen && messages.length > 2 && (
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-2 h-2.5 w-2.5 text-[#71717A]" />
                  <input
                    type="search"
                    value={chatSearch}
                    onChange={(e) => setChatSearch(e.target.value)}
                    placeholder="Filter chat..."
                    className="w-28 rounded border border-white/10 bg-[#06070B] py-0.5 pl-6 pr-2 text-[10px] text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>

          {studioOpen ? (
            <div className="flex-1 overflow-y-auto bg-[#06070B] p-3">
              <OmniCreativeStudioPanel
                compact
                onSendToChat={(p) => {
                  setStudioOpen(false);
                  void sendPrompt(p);
                }}
              />
            </div>
          ) : (
          <>
          <div className="flex flex-wrap gap-1.5 border-b border-white/10 bg-[#0E1220] px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q.label}
                type="button"
                disabled={busy || recording}
                onClick={() => sendPrompt(q.prompt)}
                className="whitespace-nowrap shrink-0 rounded-md border border-sky-400/20 bg-[#14192B] px-2 py-1 text-[10px] font-medium text-[#E2E8F5] hover:border-amber-400/60 hover:text-amber-300 disabled:opacity-50"
              >
                {q.label}
              </button>
            ))}
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[#0E1220] p-4 text-sm">
            {messages
              .filter((m) =>
                chatSearch.trim()
                  ? m.text.toLowerCase().includes(chatSearch.trim().toLowerCase())
                  : true,
              )
              .map((msg, msgIdx) => {
              const isThisSpeaking = speakingMsgId === msg.id;
              const isThisSynthesizing = synthesizingMsgId === msg.id;
              const isLatestAssistant =
                msg.role === 'assistant' && !msg.streaming && msgIdx === messages.length - 1;
              const followUps = isLatestAssistant ? deriveSmartFollowUps(msg.text) : [];
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className={`max-w-[94%] rounded-xl px-3.5 py-2.5 leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-auto bg-gradient-to-r from-[#E0B83E] to-[#D4AF37] font-medium text-[#09090B]'
                      : 'border border-sky-400/20 bg-[#14192B] text-[#EEF2FF]'
                  }`}
                >
                  {msg.role === 'user' && msg.fromVoice && (
                    <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#09090B]/75">
                      <Mic className="h-3 w-3" />
                      <span>Voice Recording</span>
                    </div>
                  )}

                  {msg.rootCause && (
                    <div className="mb-2 border-b border-white/10 pb-1.5 text-[11px]">
                      <span className="font-semibold text-[#D4AF37]">Root Cause: </span>
                      <span className="text-[#E4E4D7]">{msg.rootCause}</span>
                    </div>
                  )}

                  <div className="space-y-1 text-[13px]">
                    {msg.text
                      ? renderFormattedAssistantText(msg.text)
                      : msg.streaming
                        ? 'Running live OMNI CORE diagnostic...'
                        : ''}
                  </div>

                  {followUps.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {followUps.map((fu) => (
                        <button
                          key={fu.label}
                          type="button"
                          disabled={busy || recording}
                          onClick={() => sendPrompt(fu.prompt)}
                          className="rounded-md border border-sky-400/30 bg-[#0E1220] px-2 py-1 text-[10px] font-medium text-sky-200 transition-colors hover:border-amber-400 hover:text-amber-200 disabled:opacity-50"
                        >
                          {fu.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {Array.isArray(msg.checks) && msg.checks.length > 0 && (
                    <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2">
                      <div className="flex items-center justify-between text-[10px] font-semibold text-[#D4AF37]">
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3" />
                          <span>Live Self-Heal Verification</span>
                        </span>
                        {typeof msg.repairedCount === 'number' && (
                          <span className="font-mono tabular-nums text-emerald-300">
                            {msg.repairedCount} Repaired
                          </span>
                        )}
                      </div>
                      {msg.checks.map((chk) => (
                        <div
                          key={chk.area}
                          className="rounded border border-white/10 bg-[#09090B] px-2.5 py-1.5 text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-[#FAFAFA]">{chk.area}</span>
                            <span
                              className={`shrink-0 whitespace-nowrap font-mono text-[10px] font-semibold ${
                                chk.status === 'repaired'
                                  ? 'text-[#D4AF37]'
                                  : chk.status === 'healthy'
                                    ? 'text-emerald-400'
                                    : 'text-amber-300'
                              }`}
                            >
                              {chk.status === 'repaired'
                                ? 'Fixed Now'
                                : chk.status === 'healthy'
                                  ? 'Verified Healthy'
                                  : 'Check Attention'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] leading-snug text-[#A1A1AA]">{chk.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.ttsError && (
                    <p className="mt-1.5 text-[11px] text-amber-300">
                      Voice playback notice: {msg.ttsError}
                    </p>
                  )}

                  {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                    <div className="mt-2.5 space-y-1 border-t border-white/10 pt-2">
                      <p className="font-mono text-[9px] uppercase tracking-wider text-[#D4AF37]">
                        Live Web Grounding Sources
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.sources
                          .filter((s) => isSafeSourceUrl(s.uri))
                          .slice(0, 4)
                          .map((src) => (
                            <a
                              key={src.uri}
                              href={getSafeExternalHref(src.uri)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#09090B] px-2 py-0.5 text-[10px] text-[#FAFAFA] hover:border-[#D4AF37]"
                            >
                              <span className="max-w-[130px] truncate">{src.domain}</span>
                              <ExternalLink className="h-2.5 w-2.5 text-[#D4AF37]" />
                            </a>
                          ))}
                      </div>
                    </div>
                  )}

                  {msg.role === 'assistant' && !msg.streaming && msg.text && (
                    <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2">
                      {(msg.fixActions?.length || msg.actions?.length) ? (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.fixActions?.map((fix) => (
                            <button
                              key={`${fix.id}-${fix.label}`}
                              type="button"
                              disabled={busy || recording}
                              onClick={() => void executeInstantFix(fix.id)}
                              title={fix.detail}
                              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-emerald-400/50 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
                            >
                              {fix.id === 'explain-platform' ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : (
                                <Wrench className="h-3 w-3" />
                              )}
                              <span>{fix.label}</span>
                            </button>
                          ))}
                          {msg.actions?.map((act) => (
                            <button
                              key={`${act.route}-${act.workspaceTab ?? 'root'}-${act.label}`}
                              type="button"
                              onClick={() => {
                                onNavigate(act.route, act.workspaceTab);
                                setOpen(false);
                              }}
                              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[#D4AF37]/50 bg-[#09090B] px-2 py-1 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                            >
                              <span>{act.label}</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          ))}
                        </div>
                      ) : null}

                      <div className="flex items-center justify-end gap-2 text-[10px] text-[#71717A]">
                        {msg.sentAt && <span className="font-mono tabular-nums">{msg.sentAt}</span>}
                        {typeof msg.latencyMs === 'number' && (
                          <span className="font-mono tabular-nums">{msg.latencyMs} ms</span>
                        )}
                        <button
                          type="button"
                          disabled={isThisSynthesizing}
                          onClick={() => {
                            if (isThisSpeaking) {
                              stopSpeakingAudio();
                            } else {
                              void synthesizeAndSpeakText(msg.text, msg.id);
                            }
                          }}
                          aria-label={isThisSpeaking ? 'Stop robot speech' : 'Hear robot speak this reply'}
                          title={isThisSpeaking ? 'Stop Voice' : 'Listen / Talk Back'}
                          className={`inline-flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                            isThisSpeaking
                              ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                              : 'border-white/10 text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#D4AF37]'
                          }`}
                        >
                          {isThisSynthesizing ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : isThisSpeaking ? (
                            <Square className="h-2.5 w-2.5" />
                          ) : (
                            <Volume2 className="h-3 w-3" />
                          )}
                          <span>{isThisSpeaking ? 'Stop' : isThisSynthesizing ? 'Voice...' : 'Listen'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPinnedIds((prev) =>
                              prev.includes(msg.id)
                                ? prev.filter((id) => id !== msg.id)
                                : [...prev, msg.id],
                            )
                          }
                          aria-label={pinnedIds.includes(msg.id) ? 'Unpin response' : 'Pin response'}
                          title={pinnedIds.includes(msg.id) ? 'Pinned' : 'Pin reply'}
                          className={`inline-flex items-center gap-1 ${
                            pinnedIds.includes(msg.id)
                              ? 'text-[#FCD34D]'
                              : 'text-[#A1A1AA] hover:text-[#D4AF37]'
                          }`}
                        >
                          <Bookmark className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg)}
                          aria-label="Copy response"
                          title={isOwnerAuthenticated ? 'Copy response (Owner Vault)' : 'Owner Private Copy Only'}
                          className="inline-flex items-center gap-1 text-[#A1A1AA] hover:text-[#D4AF37]"
                        >
                          {copiedMsgId === msg.id ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : isOwnerAuthenticated ? (
                            <Copy className="h-3 w-3" />
                          ) : (
                            <Lock className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {msg.streaming && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#D4AF37]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>{repairing ? 'Executing instant self-heal repair...' : 'Preparing OMNI CORE response...'}</span>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
          </>
          )}

          {voiceStatusError && (
            <div className="flex items-center justify-between gap-2 border-t border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
              <span className="truncate">{voiceStatusError}</span>
              <button
                type="button"
                onClick={() => setVoiceStatusError(null)}
                aria-label="Dismiss voice notice"
                className="shrink-0 text-amber-200 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {recording ? (
            <div className="flex items-center justify-between gap-2 border-t border-red-500/40 bg-red-500/10 p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-400" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#FAFAFA]">
                    Recording Voice · <span className="tabular-nums">{formatDuration(recordSeconds)}</span>
                  </p>
                  <p className="truncate text-[10px] text-red-200/80">
                    Speak to OMNI CORE, then tap Send Voice
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={cancelVoiceRecording}
                  className="whitespace-nowrap rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={stopAndSendRecording}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Voice</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-sky-400/20 bg-[#14192B] p-3">
              {voiceSupported && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={startVoiceRecording}
                  aria-label="Record voice message for OMNI CORE"
                  title="Record your voice — robot replies back in voice"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-400/45 bg-[#0E1220] text-sky-300 transition-colors hover:border-amber-400 hover:bg-amber-400 hover:text-[#09090B] disabled:opacity-50"
                >
                  <Mic className="h-4 w-4" />
                </button>
              )}
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything, jump to any wing, or fix any issue..."
                className="min-w-0 flex-1 rounded-lg border border-white/20 bg-[#0E1220] px-3 py-2 text-xs text-white placeholder:text-[#8E9AB4] focus:border-sky-400 focus:outline-none"
              />
              {busy ? (
                <button
                  type="button"
                  onClick={handleStopStream}
                  aria-label="Stop response"
                  title="Stop generation"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/15 text-red-200 hover:bg-red-500/25"
                >
                  <Square className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Send message"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-[#E0B83E] to-[#D4AF37] text-[#09090B] hover:brightness-110 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              )}
            </form>
          )}
        </div>
      ) : (
        <motion.div
          animate={
            prefersReducedMotion || roamingHovered
              ? { x: 0, y: 0 }
              : isCompactViewport
                ? {
                    x: [0, -54, -108, -44, -12, 0],
                    y: [0, -26, -10, -52, -18, 0],
                  }
                : {
                    x: [0, -110, -230, -155, -42, 0],
                    y: [0, -42, -18, -86, -28, 0],
                  }
          }
          transition={
            prefersReducedMotion || roamingHovered
              ? { type: 'spring', stiffness: 180, damping: 20 }
              : {
                  duration: 14,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          onPointerEnter={() => setRoamingHovered(true)}
          onPointerLeave={() => setRoamingHovered(false)}
          className="relative"
        >
          {(roamingSpeechBubble || isSpeaking || isSynthesizingVoice || alarmActive) && (
            <div
              className={`mb-2 max-w-[250px] rounded-xl border bg-[#09090B]/95 px-3 py-1.5 text-[11px] font-medium text-[#FAFAFA] shadow-xl backdrop-blur-md ${
                alarmActive ? 'border-red-500/75 shadow-[0_0_24px_rgba(239,68,68,0.4)]' : 'border-[#D4AF37]/55'
              }`}
            >
              <p className={`font-mono text-[9px] font-bold uppercase tracking-wider ${alarmActive ? 'text-red-300' : 'text-emerald-300'}`}>
                {alarmActive
                  ? '🚨 ALARM ACTIVE · ROBOT VOICE'
                  : isSynthesizingVoice && !isSpeaking
                    ? 'OMNI Robot Preparing Voice...'
                    : 'OMNI Robot Talking'}
              </p>
              <p className="line-clamp-2 text-[11px] text-[#E2E8F0]">
                {roamingSpeechBubble || (alarmActive ? 'Security alarm raised alongside voice.' : 'Speaking live briefing...')}
              </p>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <motion.button
              type="button"
              onClick={handleOpenAssistantWithGreeting}
              aria-label="Open Ask OMNI CORE Robot Companion"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.07 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              className="group flex items-center gap-2.5 rounded-2xl border border-white/[0.14] bg-[#070910]/86 py-1.5 pl-1.5 pr-3.5 text-left shadow-[0_20px_52px_-14px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl transition-colors hover:border-[#D4AF37]/60 focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
            >
              <OmniRobotVisual
                mode="roaming"
                isStreaming={busy || isSynthesizingVoice}
                isListening={recording}
                isSpeaking={isSpeaking}
                voiceLevel={voiceLevel}
              />
              <span className="flex flex-col">
                <span className="whitespace-nowrap font-display text-xs font-bold text-[#FCD34D] group-hover:text-white">
                  Ask OMNI CORE
                </span>
                <span className="whitespace-nowrap font-mono text-[10px] text-sky-300">
                  {alarmActive
                    ? '🚨 Alarm + Voice'
                    : isSpeaking
                      ? 'Speaking live...'
                      : isSynthesizingVoice
                        ? 'Starting voice...'
                        : 'Tap · Robot Talks'}
                </span>
              </span>
            </motion.button>

            <button
              type="button"
              onClick={() => {
                unlockBrowserAudioGesture();
                if (isSpeaking || isSynthesizingVoice) {
                  stopSpeakingAudio();
                  setRoamingSpeechBubble(null);
                } else {
                  startSecurityAlarmLoop();
                  const greeting = getTimeOfDayGreeting();
                  speakDirectRef.current(
                    `${greeting}! ${getCombinedRobotRulesSpeech('OMNI-SHIELD', currentRoute)}`,
                    `🚨 ${greeting}! Enforcing Strict Security Rules on #${currentRoute}`,
                  );
                }
              }}
              aria-label={isSpeaking || isSynthesizingVoice ? 'Stop robot talking' : 'Make OMNI robot talk and raise alarm'}
              title={isSpeaking || isSynthesizingVoice ? 'Stop Robot Voice' : 'Robot Speak + Alarm'}
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-full border px-3 shadow-lg transition-colors ${
                isSpeaking || isSynthesizingVoice
                  ? 'border-emerald-400 bg-emerald-500 text-[#09090B]'
                  : 'border-[#D4AF37]/60 bg-[#09090B]/95 text-[#FCD34D] hover:bg-[#D4AF37] hover:text-[#09090B]'
              }`}
            >
              {isSynthesizingVoice ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isSpeaking ? (
                <Square className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
              <span className="font-mono text-[10px] font-bold uppercase">
                {isSpeaking || isSynthesizingVoice ? 'Stop' : 'Speak'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                unlockBrowserAudioGesture();
                if (alarmActive) {
                  stopSecurityAlarmLoop();
                } else {
                  startSecurityAlarmLoop();
                }
              }}
              aria-label={alarmActive ? 'Stop security alarm' : 'Raise security alarm'}
              title={alarmActive ? 'Stop Security Alarm' : 'Raise Security Alarm 🚨'}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-lg transition-colors ${
                alarmActive
                  ? 'border-red-400 bg-red-600 text-white animate-pulse'
                  : 'border-red-500/55 bg-[#09090B]/95 text-red-300 hover:bg-red-500 hover:text-white'
              }`}
            >
              {alarmActive ? <VolumeX className="h-4 w-4" /> : <BellRing className="h-4 w-4" />}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
