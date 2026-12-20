import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig, motion, useScroll, useSpring } from 'motion/react';
import { Copyright, Lock, Scale, ShieldAlert } from 'lucide-react';
import AiAssistantWidget, { type ClientRepairScope } from './components/AiAssistantWidget';
import AntiCopyShield from './components/AntiCopyShield';
import PrivateOwnerLinkGuard from './components/PrivateOwnerLinkGuard';
import AutoFixFeedbackModal from './components/AutoFixFeedbackModal';
import BrandSplashGate, { SPLASH_SEEN_STORAGE_KEY } from './components/BrandSplashGate';
import CommandPaletteModal from './components/CommandPaletteModal';
import CornerLiveCctvHud from './components/CornerLiveCctvHud';
import CorruptionFreeCharter from './components/CorruptionFreeCharter';
import ErrorBoundary from './components/ErrorBoundary';
import Footer from './components/Footer';
import GlobalLanguageMoneyModal, { type GlobalModalTab } from './components/GlobalLanguageMoneyModal';
import HomeView from './components/HomeView';
import LegalAndAccountModal, { type LegalModalTab } from './components/LegalAndAccountModal';
import LogoCustomizerModal from './components/LogoCustomizerModal';
import MembersOnlyAccessGate from './components/MembersOnlyAccessGate';
import Navbar from './components/Navbar';
import NotificationsDrawer from './components/NotificationsDrawer';
import OfflineIndicator from './components/OfflineIndicator';
import OperatorSessionModal, { type AuthModalTab } from './components/OperatorSessionModal';
import QuantumComplexityShell from './components/QuantumComplexityShell';
import type {
  AppRoute,
  AutoFixCategory,
  LoggedInSession,
  OwnerModuleId,
  PlatformNotificationItem,
  SystemSecurityWarning,
  UserAccountProfile,
  WorkspaceTab,
} from './types';
import {
  installNetworkAutoFixInterceptor,
  probeBackendHealthAndAutoFix,
  runAutoFixAndNotifyOwner,
  runDomAndAssetHealthSweep,
  shouldThrottleAutoReport,
  type AutoFixRuntimeContext,
} from './utils/autoFixEngine';
import { syncBrandLogoFromServer } from './utils/brandLogoConfig';
import { stopSecurityAlarmLoop } from './utils/biometricAndVoice';
import { BUYER_NOTIFICATION_EVENT, getLocalBuyerNotifications } from './utils/buyerNotifications';
import { scheduleDomTranslation } from './utils/domTranslationEngine';
import { refreshGlobalWallet, useGlobalLocaleCurrency } from './utils/globalLocaleAndCurrency';
import { getOperatorHeaders, setInMemoryAccountToken, setInMemoryOperatorToken } from './utils/operatorHeaders';
import { setInMemoryBoardToken } from './utils/ownerAuthMemory';
import { getPublicOrigin } from './utils/publicDomain';
import { scheduleIdleRoutePrefetch } from './utils/routePrefetch';
import { syncSiteContentFromServer } from './utils/siteContentConfig';
import { applyPerformanceMode, getStoredPerformanceMode } from './utils/performanceMode';
import { applySystemTint, getStoredSystemTintId } from './utils/systemThemeTint';
import { useComplexityMode } from './utils/complexityMode';
import {
  captureUserCctvActivity,
  describePageAccess,
  reportUserPresence,
  requestRobotSpeak,
  SECURITY_WARNING_EVENT,
  sendSilentSecurityTelemetry,
  USER_BLOCKED_EVENT,
} from './utils/visitorTelemetry';
import { ASSETS } from './data/smartforxData';

const SolutionsView = lazy(() => import('./components/SolutionsView'));
const MarketHubMall = lazy(() => import('./components/MarketHubMall'));
const ChurchActivitiesView = lazy(() => import('./components/ChurchActivitiesView'));
const BroadcastMediaView = lazy(() => import('./components/BroadcastMediaView'));
const BandMusicView = lazy(() => import('./components/BandMusicView'));
const ResearchHubView = lazy(() => import('./components/ResearchHubView'));
const PartnerDirectoryView = lazy(() => import('./components/PartnerDirectoryView'));
const OmniCoreWorkspace = lazy(() => import('./components/OmniCoreWorkspace'));
const IndustriesView = lazy(() => import('./components/IndustriesView'));
const LabAndDeckView = lazy(() => import('./components/LabAndDeckView'));
const ActivityMonitorView = lazy(() => import('./components/ActivityMonitorView'));
const DemoAndPartnerView = lazy(() => import('./components/DemoAndPartnerView'));

const VALID_ROUTES: AppRoute[] = [
  'overview',
  'market-mall',
  'church-activities',
  'broadcast',
  'band-music',
  'research-hub',
  'partner-directory',
  'solutions',
  'omni-core',
  'industries',
  'lab',
  'activity',
  'demo',
];

const VALID_WORKSPACE_TABS: WorkspaceTab[] = [
  'command',
  'creative-studio',
  'forecasting',
  'simulator',
  'workflows',
  'orchestrator',
  'government',
  'impact',
  'board',
];

function parseMarketSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const hashMatch = window.location.hash.match(/^#market\/([A-Za-z0-9-]+)$/);
  if (hashMatch) return hashMatch[1];
  const pathMatch = window.location.pathname.match(/^\/market\/([A-Za-z0-9-]+)\/?$/);
  if (pathMatch) return pathMatch[1];
  return null;
}

function parseHashState(): { route: AppRoute; tab?: WorkspaceTab; ownerModule?: OwnerModuleId } {
  if (typeof window === 'undefined') return { route: 'overview' };
  if (parseMarketSlug()) return { route: 'market-mall' };
  const raw = window.location.hash.replace('#', '').split('?')[0];
  if (raw === 'market-mall') return { route: 'market-mall' };
  if (raw === 'owner-activity') return { route: 'activity' };
  if (raw.startsWith('omni-core/')) {
    const subTab = raw.slice('omni-core/'.length) as WorkspaceTab;
    return {
      route: 'omni-core',
      tab: VALID_WORKSPACE_TABS.includes(subTab) ? subTab : 'command',
    };
  }
  return {
    route: VALID_ROUTES.includes(raw as AppRoute) ? (raw as AppRoute) : 'overview',
  };
}

interface NavHistoryEntry {
  route: AppRoute;
  tab: WorkspaceTab;
  industryId?: string;
}

const ROUTE_SEO_META: Record<AppRoute, { title: string; description: string }> = {
  overview: {
    title: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER | Enterprise AI, Hospital, Church & Mall Command',
    description:
      'Sovereign AI platform for Hospital operations, Market Hub Mall commerce, Church Sanctuary outreach, 5K Broadcast Studio, Band Music, and private Owner governance.',
  },
  'market-mall': {
    title: 'Market Hub Mall · Worldwide Cooking, Boutique, Gym, Fuel & Dining | SMARTFORX',
    description:
      'Shop luxury Boutique, Worldwide Cooking Academy, Gym & Exercise, Fuel Activity, Grocery Pantry & Fine Dining inside SMARTFORX Market Hub Mall.',
  },
  'church-activities': {
    title: 'Church Activities · Worship Services, Confidential Prayers & 5K Stream | SMARTFORX',
    description:
      'Reserve Sanctuary seats, send confidential pastoral prayer requests, join hospital charity teams, and watch live 5K Church broadcasts.',
  },
  broadcast: {
    title: 'Broadcast Media 5K Studio · 14 Global Channels | SMARTFORX',
    description:
      'Produce 5K live TV broadcasts, podcasts, rolling teleprompters, and synchronized 14-platform media drops.',
  },
  'band-music': {
    title: 'Band Music Studio · 5K Soundstage, Polyphonic Synth & VIP Tours | SMARTFORX',
    description:
      'Stream 24-bit studio masters, book live concert engagements, and distribute across 14 global music platforms.',
  },
  'research-hub': {
    title: 'SMARTFORX Research Hub · Live World Pulse & Executive Intelligence',
    description:
      'Real-time web-grounded intelligence dossiers, geopolitical briefs, and Nairobi-global impact analysis.',
  },
  'partner-directory': {
    title: 'Opt-In Partner & Connection Directory | SMARTFORX',
    description:
      'Voluntary, consent-based partner and collaborator matching with transparent compatibility scores and mutual-opt-in contact unlocking.',
  },
  solutions: {
    title: 'Autonomous Enterprise Solutions & ROI Architecture | SMARTFORX',
    description:
      'Six sovereign automation modules engineered for zero reconciliation drift and guaranteed institutional compliance.',
  },
  'omni-core': {
    title: 'OMNI CORE Command Workspace · War Room, Workflows & Board Pipeline | SMARTFORX',
    description:
      'Interactive Crisis War Room simulator, autonomous 5-stage workflow DAGs, agent fleet orchestration, and ROI impact studio.',
  },
  industries: {
    title: 'Hospital Operations & 1,000,016 Global Industry Playbooks | SMARTFORX',
    description:
      'Live Hospital ward capacity & triage booking plus 1,000,016 enterprise sector playbooks and executive case studies.',
  },
  lab: {
    title: 'Intelligence Lab & Executive Board Deck | SMARTFORX',
    description:
      '10-slide sovereign architecture deck, 14-day forecasting briefings, and cryptographic audit demonstrations.',
  },
  activity: {
    title: 'Private Owner Live Activity · Hardware Fingerprint Command | SMARTFORX',
    description:
      'Hardware-fingerprint protected Owner command deck monitoring All Systems, Hospital wards, Church activities, Mall, and SHA-256 security.',
  },
  demo: {
    title: 'Book Strategic Pilot & Sovereign Store Packages | SMARTFORX',
    description:
      'Request an institutional OMNI CORE pilot deployment, partner licensing, or PT-999.5 Platinum VIP onboarding.',
  },
};

const ROUTE_PROTECTION_LABELS: Record<AppRoute, string> = {
  overview: 'Executive Overview & Front Page',
  'market-mall': 'Market Hub Mall (26 Wings & 14 Flyers)',
  'church-activities': 'Church Activities & 5K Sanctuary',
  broadcast: 'Broadcast Media 5K Studio',
  'band-music': 'Band Music & 5K Soundstage',
  'research-hub': 'SMARTFORX Research Hub',
  'partner-directory': 'Opt-In Partner & Connection Directory',
  solutions: 'Enterprise Solutions & ROI',
  'omni-core': 'OMNI CORE Command Workspace',
  industries: 'Hospital Ops & 1,000,016 Sector Playbooks',
  lab: 'Intelligence Lab & Investor Deck',
  activity: 'Private Owner Live Activity',
  demo: 'Store & Sovereign Launch Hub',
};

function describeCurrentTask(route: AppRoute, tab: WorkspaceTab): string {
  switch (route) {
    case 'overview':
      return 'Reviewing SMARTFORX Executive Overview';
    case 'market-mall':
      return 'Managing SMARTFORX INTELLIGENT MARKET HUB MALL';
    case 'church-activities':
      return 'Participating in SMARTFORX Church Activities & Fellowship';
    case 'solutions':
      return 'Inspecting Solutions Architecture & ROI';
    case 'omni-core':
      return `Working in OMNI CORE (${tab})`;
    case 'industries':
      return 'Reviewing Hospital Operations & Industry Playbooks';
    case 'lab':
      return 'Exploring Intelligence Lab & Investor Deck';
    case 'broadcast':
      return 'Operating Broadcast Media & All-Platforms Link Hub';
    case 'band-music':
      return 'Operating SMARTFORX Band Music & 5K Live Soundstage';
    case 'research-hub':
      return 'Researching Global Intelligence in SMARTFORX RESEARCH HUB';
    case 'partner-directory':
      return 'Exploring Opt-In Partner & Connection Directory';
    case 'activity':
      return 'Reviewing Private Owner Live Activity';
    case 'demo':
      return 'Viewing Strategic Demo & Store Deployment';
  }
}

function RouteFallback() {
  return (
    <div className="mx-auto flex min-h-[42vh] max-w-[1280px] items-center justify-center px-6 py-12">
      <div className="flex items-center gap-4 rounded-2xl border border-white/[0.12] bg-[#080A11]/88 px-5 py-3.5 backdrop-blur-2xl shadow-[0_24px_64px_-20px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)]">
        <img
          src={ASSETS.quantumHyperLoader}
          alt=""
          aria-hidden="true"
          className="h-10 w-10 rounded-xl border border-[#D4AF37]/35 object-cover"
        />
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#FCD34D]">
            Initializing Module
          </p>
          <p className="text-[11px] text-[#94A3B8]">Syncing obsidian workspace &amp; live views...</p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const initialHash = parseHashState();
  const [activeRoute, setActiveRoute] = useState<AppRoute>(() => initialHash.route);
  const [marketSlug, setMarketSlug] = useState<string | null>(() => parseMarketSlug());
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>(() => initialHash.tab || 'command');
  const [workspaceIndustryId, setWorkspaceIndustryId] = useState<string | undefined>(undefined);
  const [navHistory, setNavHistory] = useState<NavHistoryEntry[]>([]);
  const [boardToken, setBoardToken] = useState<string | null>(null);
  const [operatorToken, setOperatorToken] = useState<string | null>(null);
  const [operatorSession, setOperatorSession] = useState<LoggedInSession | null>(null);
  const [accountToken, setAccountToken] = useState<string | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccountProfile | null>(null);
  const [operatorModalOpen, setOperatorModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>('account-login');
  const [notificationsDrawerOpen, setNotificationsDrawerOpen] = useState(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalModalTab>('privacy');
  const [globalLocaleModalOpen, setGlobalLocaleModalOpen] = useState(false);
  const [globalLocaleModalTab, setGlobalLocaleModalTab] = useState<GlobalModalTab>('wallet');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [logoCustomizerOpen, setLogoCustomizerOpen] = useState(false);
  const [showBrandSplash, setShowBrandSplash] = useState(() => {
    if (initialHash.route !== 'overview' || initialHash.tab || parseMarketSlug()) return false;
    try {
      return typeof window === 'undefined' || window.sessionStorage?.getItem(SPLASH_SEEN_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [openModuleSignal, setOpenModuleSignal] = useState<{ module: OwnerModuleId; seq: number }>(
    () => ({
      module: initialHash.ownerModule || 'live-feed',
      seq: initialHash.ownerModule ? 1 : 0,
    }),
  );
  const { scrollYProgress } = useScroll();
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  const [privateLockNotice, setPrivateLockNotice] = useState<string | null>(null);
  const [blockedNotice, setBlockedNotice] = useState<{ reason: string; blockedAt?: string } | null>(null);
  const [membersOnlyGate, setMembersOnlyGate] = useState<boolean>(true);
  const [alarmLightStatus, setAlarmLightStatus] = useState<'red' | 'green'>('green');
  const [openReviewerSandbox, setOpenReviewerSandbox] = useState<boolean>(true);
  const [autoFixModalOpen, setAutoFixModalOpen] = useState(false);
  const [autoFixDefaultCategory, setAutoFixDefaultCategory] = useState<AutoFixCategory>('state-sync');
  const [autoFixNotice, setAutoFixNotice] = useState<string | null>(null);
  const [buyerToast, setBuyerToast] = useState<PlatformNotificationItem | null>(null);
  const [activeSystemWarning, setActiveSystemWarning] = useState<SystemSecurityWarning | null>(null);
  const [dismissedWarningId, setDismissedWarningId] = useState<string | null>(null);
  const [complexityMode] = useComplexityMode();
  const { languageCode, language } = useGlobalLocaleCurrency();

  useEffect(() => {
    scheduleDomTranslation(languageCode, language.name);
  }, [languageCode, language.name, activeRoute, membersOnlyGate, showBrandSplash]);

  const handleDismissSplash = useCallback(() => {
    setShowBrandSplash(false);
  }, []);

  const refreshAccessStatus = useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (boardToken) headers.Authorization = `Bearer ${boardToken}`;
      const res = await fetch('/api/security/access-status', {
        headers: getOperatorHeaders(headers),
      });
      if (!res.ok) return;
      const data = await res.json();
      setMembersOnlyGate(Boolean(data.membersOnlyGate));
      setAlarmLightStatus(data.alarmLightStatus === 'red' ? 'red' : 'green');
      if (typeof data.openReviewerSandbox === 'boolean') {
        setOpenReviewerSandbox(data.openReviewerSandbox);
      }
      if (data.activeWarning && typeof data.activeWarning === 'object') {
        setActiveSystemWarning(data.activeWarning as SystemSecurityWarning);
      } else {
        setActiveSystemWarning((prev) => (prev && prev.id.startsWith('warn-local-') && new Date(prev.expiresAt).getTime() > Date.now() ? prev : null));
      }
      if (data.blocked && !boardToken) {
        setInMemoryAccountToken(null);
        setInMemoryOperatorToken(null);
        setAccountToken(null);
        setUserAccount(null);
        setOperatorToken(null);
        setOperatorSession(null);
        setBlockedNotice({
          reason:
            (typeof data.blockedReason === 'string' && data.blockedReason) ||
            'Your access has been blocked by the Security Perimeter.',
          blockedAt: typeof data.blockedAt === 'string' ? data.blockedAt : undefined,
        });
      } else if (!data.blocked) {
        setBlockedNotice(null);
      }
    } catch {
      // Offline non-fatal
    }
  }, [boardToken]);

  useEffect(() => {
    void syncBrandLogoFromServer();
    void syncSiteContentFromServer();
  }, []);

  useEffect(() => {
    void refreshAccessStatus();
    const timer = window.setInterval(() => {
      void refreshAccessStatus();
    }, 12000);
    return () => window.clearInterval(timer);
  }, [refreshAccessStatus, accountToken, operatorToken, boardToken]);

  const isGateLocked = Boolean(
    membersOnlyGate && !boardToken && !accountToken && !operatorToken && activeRoute !== 'activity',
  );

  useEffect(() => {
    if (membersOnlyGate && !boardToken && !accountToken && !operatorToken) return;
    return scheduleIdleRoutePrefetch({ includeOwnerConsole: Boolean(boardToken) });
  }, [membersOnlyGate, boardToken, accountToken, operatorToken]);

  const handleSetBoardToken = useCallback((token: string | null) => {
    setInMemoryBoardToken(token);
    setBoardToken(token);
    if (token) {
      setPrivateLockNotice(null);
      setBlockedNotice(null);
    }
  }, []);

  useEffect(() => {
    const onUserBlocked = (event: Event) => {
      if (boardToken) return;
      const detail = (event as CustomEvent<{ reason?: string; blockedAt?: string }>).detail;
      setInMemoryAccountToken(null);
      setInMemoryOperatorToken(null);
      setAccountToken(null);
      setUserAccount(null);
      setOperatorToken(null);
      setOperatorSession(null);
      setBlockedNotice({
        reason: detail?.reason || 'Access blocked by Security Perimeter.',
        blockedAt: detail?.blockedAt || new Date().toISOString(),
      });
    };
    window.addEventListener(USER_BLOCKED_EVENT, onUserBlocked);
    return () => window.removeEventListener(USER_BLOCKED_EVENT, onUserBlocked);
  }, [boardToken]);

  useEffect(() => {
    const onWarning = (evt: Event) => {
      const warning = (evt as CustomEvent<SystemSecurityWarning>).detail;
      if (warning?.id) {
        setActiveSystemWarning(warning);
        setDismissedWarningId(null);
      }
    };
    window.addEventListener(SECURITY_WARNING_EVENT, onWarning);
    return () => window.removeEventListener(SECURITY_WARNING_EVENT, onWarning);
  }, []);

  useEffect(() => {
    applySystemTint(getStoredSystemTintId());
    applyPerformanceMode(getStoredPerformanceMode());
  }, []);

  useEffect(() => {
    setInMemoryBoardToken(boardToken);
    if (boardToken) {
      setPrivateLockNotice(null);
    }
    if (!membersOnlyGate || boardToken || accountToken || operatorToken) {
      void refreshGlobalWallet(boardToken);
    }
  }, [membersOnlyGate, boardToken, accountToken, operatorToken]);

  useEffect(() => {
    let dismissTimer: number | undefined;
    const onPrivateLockNotice = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      setPrivateLockNotice(
        detail?.message ||
          'Private Owner Only — All downloads and copies are locked inside Private Owner Live Activity.',
      );
      if (dismissTimer) window.clearTimeout(dismissTimer);
      dismissTimer = window.setTimeout(() => setPrivateLockNotice(null), 6500);
    };
    window.addEventListener('smartforx:private-lock-notice', onPrivateLockNotice);
    return () => {
      if (dismissTimer) window.clearTimeout(dismissTimer);
      window.removeEventListener('smartforx:private-lock-notice', onPrivateLockNotice);
    };
  }, []);

  useEffect(() => {
    if (!boardToken || activeRoute !== 'activity') {
      setLogoCustomizerOpen(false);
      return;
    }
    const onOpenLogoCustomizer = () => setLogoCustomizerOpen(true);
    window.addEventListener('smartforx:open-logo-customizer', onOpenLogoCustomizer);
    return () => window.removeEventListener('smartforx:open-logo-customizer', onOpenLogoCustomizer);
  }, [boardToken, activeRoute]);

  useEffect(() => {
    const onHashChange = () => {
      setMarketSlug(parseMarketSlug());
      const parsed = parseHashState();
      setActiveRoute(parsed.route);
      if (parsed.ownerModule) {
        setOpenModuleSignal((prev) => ({ module: parsed.ownerModule!, seq: prev.seq + 1 }));
      }
      if (parsed.tab) {
        setWorkspaceTab(parsed.tab);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (isGateLocked) {
      setCommandPaletteOpen(false);
      return;
    }
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [isGateLocked]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const seo = ROUTE_SEO_META[activeRoute] ?? ROUTE_SEO_META.overview;
    document.title = seo.title;

    const updateMeta = (selector: string, attrName: 'name' | 'property', key: string, value: string) => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, key);
        document.head.appendChild(el);
      }
      el.content = value;
    };

    updateMeta('meta[name="description"]', 'name', 'description', seo.description);
    updateMeta('meta[property="og:title"]', 'property', 'og:title', seo.title);
    updateMeta('meta[property="og:description"]', 'property', 'og:description', seo.description);
    updateMeta('meta[name="twitter:title"]', 'name', 'twitter:title', seo.title);
    updateMeta('meta[name="twitter:description"]', 'name', 'twitter:description', seo.description);

    const canonicalUrl = `${getPublicOrigin()}${window.location.pathname === '/' ? '' : window.location.pathname}/`;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;
    updateMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  }, [activeRoute]);

  const handleSetOperatorAuth = useCallback((token: string | null, session: LoggedInSession | null) => {
    setInMemoryOperatorToken(token);
    setOperatorToken(token);
    setOperatorSession(session);
    if (token) setBlockedNotice(null);
  }, []);

  const handleSetAccountAuth = useCallback((token: string | null, account: UserAccountProfile | null) => {
    setInMemoryAccountToken(token);
    setAccountToken(token);
    setUserAccount(account);
    if (token) setBlockedNotice(null);
  }, []);

  const handleAccountSignOut = useCallback(async () => {
    if (accountToken) {
      await fetch('/api/accounts/logout', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
      }).catch(() => {});
    }
    handleSetAccountAuth(null, null);
  }, [accountToken, handleSetAccountAuth]);

  const refreshUnreadNotifications = useCallback(async () => {
    const localNotes = getLocalBuyerNotifications();
    const localUnread = localNotes.filter((n) => n.unread).length;
    if (membersOnlyGate && !boardToken && !accountToken && !operatorToken) {
      setUnreadNotificationsCount(localUnread);
      return;
    }
    try {
      const headers: Record<string, string> = {};
      if (boardToken) headers.Authorization = `Bearer ${boardToken}`;
      const res = await fetch('/api/notifications', {
        headers: getOperatorHeaders(headers),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.notifications)) {
        const seen = new Set<string>();
        let totalUnread = 0;
        for (const n of localNotes) {
          seen.add(n.id);
          if (n.unread) totalUnread += 1;
        }
        for (const n of data.notifications as PlatformNotificationItem[]) {
          if (!seen.has(n.id) && n.unread) totalUnread += 1;
        }
        setUnreadNotificationsCount(totalUnread);
      } else {
        setUnreadNotificationsCount(localUnread);
      }
    } catch {
      setUnreadNotificationsCount(localUnread);
    }
  }, [boardToken, accountToken, operatorToken, membersOnlyGate]);

  useEffect(() => {
    void refreshUnreadNotifications();
  }, [refreshUnreadNotifications]);

  useEffect(() => {
    let dismissTimer: number | undefined;
    const onBuyerNotification = (e: Event) => {
      const detail = (e as CustomEvent<PlatformNotificationItem>).detail;
      if (detail) {
        setBuyerToast(detail);
        if (dismissTimer) window.clearTimeout(dismissTimer);
        dismissTimer = window.setTimeout(() => setBuyerToast(null), 8500);
      }
      void refreshUnreadNotifications();
    };
    window.addEventListener(BUYER_NOTIFICATION_EVENT, onBuyerNotification);
    return () => {
      if (dismissTimer) window.clearTimeout(dismissTimer);
      window.removeEventListener(BUYER_NOTIFICATION_EVENT, onBuyerNotification);
    };
  }, [refreshUnreadNotifications]);

  const handleOperatorSignOut = useCallback(async () => {
    if (operatorToken) {
      await fetch('/api/sessions/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Operator-Token': operatorToken,
        },
      }).catch(() => {});
    }
    handleSetOperatorAuth(null, null);
  }, [operatorToken, handleSetOperatorAuth]);

  const sendHeartbeat = useCallback(
    async (route: AppRoute, tab: WorkspaceTab) => {
      if (!operatorToken) return;
      try {
        const res = await fetch('/api/sessions/heartbeat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Operator-Token': operatorToken,
          },
          body: JSON.stringify({
            currentRoute: route,
            currentTask: describeCurrentTask(route, tab),
          }),
        });
        if (res.status === 401) {
          handleSetOperatorAuth(null, null);
          return;
        }
        const data = await res.json();
        if (res.ok && data.session) {
          setOperatorSession(data.session as LoggedInSession);
        }
      } catch {
        // Non-fatal while offline
      }
    },
    [operatorToken, handleSetOperatorAuth],
  );

  useEffect(() => {
    if (!operatorToken) return;
    sendHeartbeat(activeRoute, workspaceTab);
    const interval = window.setInterval(() => {
      sendHeartbeat(activeRoute, workspaceTab);
    }, 25000);
    return () => window.clearInterval(interval);
  }, [operatorToken, activeRoute, workspaceTab, sendHeartbeat]);

  // Live Page Access & User Action Tracker -> Always informs Private Owner Live Activity
  const lastTrackedLocationRef = useRef<string>('');
  const lastClickTrackAtRef = useRef<number>(0);

  useEffect(() => {
    const locationKey = `${activeRoute}:${activeRoute === 'omni-core' ? workspaceTab : ''}:${userAccount?.id || operatorSession?.id || 'visitor'}`;
    const isRouteTransition = lastTrackedLocationRef.current !== locationKey;
    lastTrackedLocationRef.current = locationKey;

    if (isRouteTransition) {
      void reportUserPresence({
        route: activeRoute,
        workspaceTab,
        actionSummary: describePageAccess(activeRoute, workspaceTab),
        actionDetail: `Page accessed: #${activeRoute}${activeRoute === 'omni-core' ? ` (${workspaceTab})` : ''}`,
        boardToken,
      });
    }

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void reportUserPresence({
        route: activeRoute,
        workspaceTab,
        boardToken,
      });
    }, 30000);

    return () => window.clearInterval(timer);
  }, [activeRoute, workspaceTab, userAccount?.id, operatorSession?.id, boardToken]);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;

    const isSensitiveElement = (el: HTMLElement | null): boolean => {
      if (!el) return true;
      const inputEl = el as HTMLInputElement;
      const type = (inputEl.type || '').toLowerCase();
      if (['password', 'email', 'tel', 'hidden'].includes(type)) return true;
      const meta = `${inputEl.name || ''} ${inputEl.id || ''} ${inputEl.autocomplete || ''} ${inputEl.placeholder || ''} ${el.getAttribute('aria-label') || ''}`.toLowerCase();
      return /(pass|pin|otp|token|secret|card|cvv|iban|account|phone|email|auth)/.test(meta);
    };

    const onInteractiveClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button, a, [role="tab"], [role="button"]') as HTMLElement | null;
      if (!btn) return;
      if (btn.closest('form')?.querySelector('input[type="password"]')) return;
      const rawLabel = (btn.getAttribute('aria-label') || btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (!rawLabel || rawLabel.length < 2) return;
      const safeLabel = rawLabel.slice(0, 65);
      const now = Date.now();
      if (now - lastClickTrackAtRef.current < 1400) return;
      lastClickTrackAtRef.current = now;

      void captureUserCctvActivity({
        route: activeRoute,
        workspaceTab,
        actionType: 'click',
        summary: `Clicked "${safeLabel}" on #${activeRoute}`,
        detail: `Interactive control on #${activeRoute}${activeRoute === 'omni-core' ? ` (${workspaceTab})` : ''}: ${safeLabel}`,
        boardToken,
      });

      if (!boardToken) {
        void reportUserPresence({
          route: activeRoute,
          workspaceTab,
          actionSummary: `Clicked "${safeLabel}" on #${activeRoute}`,
          actionDetail: `User action on #${activeRoute}: ${safeLabel}`,
        });
      }
    };

    let searchTimer: number | undefined;
    const onSearchInput = (e: Event) => {
      const target = e.target as HTMLInputElement | null;
      if (!target || (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA')) return;
      if (isSensitiveElement(target)) return;
      const roleHint = `${target.type || ''} ${target.placeholder || ''} ${target.getAttribute('aria-label') || ''}`.toLowerCase();
      if (!/(search|filter|find|query|ask|command)/.test(roleHint)) return;
      const val = (target.value || '').replace(/\s+/g, ' ').trim();
      if (val.length < 2) return;
      if (searchTimer) window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        void captureUserCctvActivity({
          route: activeRoute,
          workspaceTab,
          actionType: 'search',
          summary: `Searched "${val.slice(0, 48)}" on #${activeRoute}`,
          detail: `Live non-sensitive search input on #${activeRoute}`,
          boardToken,
        });
      }, 900);
    };

    const onFormSubmit = (e: Event) => {
      const form = e.target as HTMLFormElement | null;
      if (!form) return;
      if (form.querySelector('input[type="password"], input[autocomplete*="cc-"]')) return;
      const formLabel = (form.getAttribute('aria-label') || form.id || 'Interactive Form').trim().slice(0, 60);
      void captureUserCctvActivity({
        route: activeRoute,
        workspaceTab,
        actionType: 'form_submit',
        summary: `Submitted ${formLabel} on #${activeRoute}`,
        detail: `Form action dispatched inside #${activeRoute}`,
        boardToken,
      });
    };

    const seenScrollMilestones = new Set<number>();
    let scrollTimer: number | undefined;
    const onScrollCapture = () => {
      if (scrollTimer) return;
      scrollTimer = window.setTimeout(() => {
        scrollTimer = undefined;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (docHeight <= 240) return;
        const pct = Math.min(100, Math.round((window.scrollY / docHeight) * 100));
        for (const milestone of [25, 50, 75, 100]) {
          if (pct >= milestone && !seenScrollMilestones.has(milestone)) {
            seenScrollMilestones.add(milestone);
            void captureUserCctvActivity({
              route: activeRoute,
              workspaceTab,
              actionType: 'scroll',
              summary: `Scrolled ${milestone}% through #${activeRoute}`,
              detail: `Viewport scroll checkpoint (${milestone}% depth) on #${activeRoute}`,
              boardToken,
            });
            break;
          }
        }
      }, 650);
    };

    const onMediaActivity = (evt: Event) => {
      const detail = (evt as CustomEvent<{ route?: AppRoute; summary?: string; detail?: string }>).detail;
      if (!detail?.summary) return;
      void captureUserCctvActivity({
        route: detail.route || activeRoute,
        workspaceTab,
        actionType: 'media_stream',
        summary: detail.summary,
        detail: detail.detail || `In-app media stream event on #${detail.route || activeRoute}`,
        boardToken,
      });
    };

    const onMediaPlayCapture = (e: Event) => {
      const el = e.target as HTMLMediaElement | null;
      if (!el || (el.tagName !== 'AUDIO' && el.tagName !== 'VIDEO')) return;
      const title = (el.getAttribute('aria-label') || el.getAttribute('title') || `${el.tagName.toLowerCase()} stream`).trim().slice(0, 60);
      void captureUserCctvActivity({
        route: activeRoute,
        workspaceTab,
        actionType: 'media_stream',
        summary: `Started ${title} on #${activeRoute}`,
        detail: `In-app ${el.tagName.toLowerCase()} player started inside #${activeRoute}`,
        boardToken,
      });
    };

    document.addEventListener('click', onInteractiveClick, true);
    document.addEventListener('input', onSearchInput, true);
    document.addEventListener('submit', onFormSubmit, true);
    document.addEventListener('play', onMediaPlayCapture, true);
    window.addEventListener('scroll', onScrollCapture, { passive: true });
    window.addEventListener('smartforx:media-activity', onMediaActivity);

    return () => {
      if (searchTimer) window.clearTimeout(searchTimer);
      if (scrollTimer) window.clearTimeout(scrollTimer);
      document.removeEventListener('click', onInteractiveClick, true);
      document.removeEventListener('input', onSearchInput, true);
      document.removeEventListener('submit', onFormSubmit, true);
      document.removeEventListener('play', onMediaPlayCapture, true);
      window.removeEventListener('scroll', onScrollCapture);
      window.removeEventListener('smartforx:media-activity', onMediaActivity);
    };
  }, [activeRoute, workspaceTab, boardToken]);

  // Silent Continuous Security Monitor: tracks user check-in, idle/focus cadence, route shifts, and check-out
  const silentLastInteractionAtRef = useRef<number>(Date.now());
  const silentActionCounterRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const markInteractive = () => {
      silentLastInteractionAtRef.current = Date.now();
      silentActionCounterRef.current += 1;
    };
    window.addEventListener('pointerdown', markInteractive, { passive: true });
    window.addEventListener('keydown', markInteractive, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', markInteractive);
      window.removeEventListener('keydown', markInteractive);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (!accountToken && !operatorToken && !boardToken && membersOnlyGate) return;

    const getIdleSeconds = () => Math.max(0, Math.round((Date.now() - silentLastInteractionAtRef.current) / 1000));

    void sendSilentSecurityTelemetry({
      route: activeRoute,
      workspaceTab,
      eventKind: 'route_shift',
      idleSeconds: getIdleSeconds(),
      actionsDelta: silentActionCounterRef.current,
      boardToken,
    });
    silentActionCounterRef.current = 0;

    const onVisibilityChange = () => {
      void sendSilentSecurityTelemetry({
        route: activeRoute,
        workspaceTab,
        eventKind: document.hidden ? 'visibility_hidden' : 'visibility_visible',
        idleSeconds: getIdleSeconds(),
        actionsDelta: silentActionCounterRef.current,
        boardToken,
      });
      silentActionCounterRef.current = 0;
    };

    const onPageHide = () => {
      void sendSilentSecurityTelemetry({
        route: activeRoute,
        workspaceTab,
        eventKind: 'checkout',
        idleSeconds: getIdleSeconds(),
        actionsDelta: silentActionCounterRef.current,
        boardToken,
        keepalive: true,
      });
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    const heartbeatId = window.setInterval(() => {
      const delta = silentActionCounterRef.current;
      silentActionCounterRef.current = 0;
      void sendSilentSecurityTelemetry({
        route: activeRoute,
        workspaceTab,
        eventKind: 'heartbeat',
        idleSeconds: getIdleSeconds(),
        actionsDelta: delta,
        boardToken,
      });
    }, 22000);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.clearInterval(heartbeatId);
    };
  }, [activeRoute, workspaceTab, accountToken, operatorToken, boardToken, membersOnlyGate]);

  const handleNavigate = (route: AppRoute, tab?: WorkspaceTab, industryId?: string) => {
    const resolvedRoute: AppRoute = route;
    const nextTab = tab ?? workspaceTab;
    if (
      resolvedRoute !== activeRoute ||
      (tab && tab !== workspaceTab) ||
      (industryId && industryId !== workspaceIndustryId)
    ) {
      setNavHistory((prev) => [
        ...prev.slice(-19),
        { route: activeRoute, tab: workspaceTab, industryId: workspaceIndustryId },
      ]);
    }
    setActiveRoute(resolvedRoute);
    if (tab) {
      setWorkspaceTab(tab);
    }
    if (industryId) {
      setWorkspaceIndustryId(industryId);
    }
    if (typeof window !== 'undefined') {
      window.location.hash = resolvedRoute === 'omni-core' ? `omni-core/${nextTab}` : resolvedRoute;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectWorkspaceTab = (tab: WorkspaceTab) => {
    if (tab !== workspaceTab) {
      setNavHistory((prev) => [
        ...prev.slice(-19),
        { route: activeRoute, tab: workspaceTab, industryId: workspaceIndustryId },
      ]);
    }
    setWorkspaceTab(tab);
    if (typeof window !== 'undefined' && activeRoute === 'omni-core') {
      window.location.hash = `omni-core/${tab}`;
    }
  };

  const handleGoBack = () => {
    if (navHistory.length > 0) {
      const target = navHistory[navHistory.length - 1];
      setNavHistory((prev) => prev.slice(0, -1));
      setActiveRoute(target.route);
      setWorkspaceTab(target.tab);
      setWorkspaceIndustryId(target.industryId);
      if (typeof window !== 'undefined') {
        window.location.hash = target.route === 'omni-core' ? `omni-core/${target.tab}` : target.route;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    if (activeRoute !== 'overview') {
      handleNavigate('overview');
    }
  };

  const handleRepairClientState = useCallback(
    (scope: ClientRepairScope): string[] => {
      const applied: string[] = [];

      if (scope === 'navigation' || scope === 'all') {
        let fixedNavigation = false;
        if (!VALID_ROUTES.includes(activeRoute)) {
          setActiveRoute('overview');
          applied.push('Restored valid overview route');
          fixedNavigation = true;
        }
        if (!VALID_WORKSPACE_TABS.includes(workspaceTab)) {
          setWorkspaceTab('command');
          applied.push('Restored default OMNI Command AI workspace tab');
          fixedNavigation = true;
        }
        if (marketSlug && activeRoute !== 'market-mall' && activeRoute !== 'activity') {
          setMarketSlug(null);
          applied.push('Cleared stale Market Hub deep-link slug');
          fixedNavigation = true;
        }
        if (showBrandSplash) {
          setShowBrandSplash(false);
          applied.push('Dismissed splash gate');
          fixedNavigation = true;
        }
        if ((scope === 'navigation' || fixedNavigation) && typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        if (fixedNavigation || scope === 'navigation') {
          applied.push('Verified navigation route & viewport alignment');
        }
      }

      if (scope === 'mall' || scope === 'all') {
        void syncBrandLogoFromServer();
        void syncSiteContentFromServer();
        applied.push('Re-synced storefront brand & catalog cache');
      }

      if (scope === 'workflows' || scope === 'all') {
        applied.push('Refreshed OMNI CORE workflow state listeners');
      }

      return applied;
    },
    [activeRoute, workspaceTab, marketSlug, showBrandSplash],
  );

  const autoFixRuntimeRef = useRef<AutoFixRuntimeContext>({
    route: activeRoute,
    reporterName: userAccount?.name || operatorSession?.name,
    reporterEmail: userAccount?.email || operatorSession?.email,
    onRepairClient: () => handleRepairClientState('all'),
  });

  useEffect(() => {
    autoFixRuntimeRef.current = {
      route: activeRoute,
      reporterName: userAccount?.name || operatorSession?.name,
      reporterEmail: userAccount?.email || operatorSession?.email,
      onRepairClient: () => handleRepairClientState('all'),
    };
  }, [activeRoute, userAccount, operatorSession, handleRepairClientState]);

  // Automatic Background Self-Healing Watchdog -> Triggers only when a real problem is detected & notifies Owner Live Activity
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let noticeTimer: number | undefined;
    let wasOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    const showAutoFixBanner = (msg?: string) => {
      if (!msg) return;
      setAutoFixNotice(msg);
      if (noticeTimer) window.clearTimeout(noticeTimer);
      noticeTimer = window.setTimeout(() => setAutoFixNotice(null), 5500);
    };

    const triggerWatchdogAutoFix = (rawMessage: string, category: 'runtime-error' | 'api-recovery' | 'state-sync') => {
      const lower = rawMessage.toLowerCase();
      if (
        !rawMessage.trim() ||
        lower.includes('websocket') ||
        lower.includes('resizeobserver') ||
        lower.includes('vite') ||
        lower.includes('sendbeforeconnect') ||
        lower.includes('aborted')
      ) {
        return;
      }
      if (shouldThrottleAutoReport(`wd:${rawMessage}`)) return;
      const ctx = autoFixRuntimeRef.current;
      void runAutoFixAndNotifyOwner({
        triggerSource: 'auto-watchdog',
        category,
        issueDetected: rawMessage,
        route: ctx.route,
        reporterName: ctx.reporterName,
        reporterEmail: ctx.reporterEmail,
        onRepairClient: ctx.onRepairClient,
      }).then((res) => {
        if (res.ok) showAutoFixBanner(res.message);
      });
    };

    const uninstallNetworkInterceptor = installNetworkAutoFixInterceptor(() => ({
      ...autoFixRuntimeRef.current,
      onResolved: (res) => {
        if (res.ok) showAutoFixBanner(res.message);
      },
    }));

    const onWindowError = (event: ErrorEvent) => {
      triggerWatchdogAutoFix(event.message || 'Unhandled script interruption', 'runtime-error');
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason =
        event.reason instanceof Error
          ? event.reason.message
          : typeof event.reason === 'string'
            ? event.reason
            : 'Unhandled async promise rejection';
      triggerWatchdogAutoFix(reason, 'api-recovery');
    };

    const onAutoFixDone = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      showAutoFixBanner(detail?.message);
    };

    const onOffline = () => {
      wasOffline = true;
    };

    const onOnline = () => {
      if (!wasOffline) return;
      wasOffline = false;
      const ctx = {
        ...autoFixRuntimeRef.current,
        onResolved: (res: { ok: boolean; message: string }) => {
          if (res.ok) showAutoFixBanner(res.message);
        },
      };
      void probeBackendHealthAndAutoFix(ctx);
      void runDomAndAssetHealthSweep(ctx);
    };

    const bootProbeTimer = window.setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const ctx = {
        ...autoFixRuntimeRef.current,
        onResolved: (res: { ok: boolean; message: string }) => {
          if (res.ok) showAutoFixBanner(res.message);
        },
      };
      void probeBackendHealthAndAutoFix(ctx);
      void runDomAndAssetHealthSweep(ctx);
    }, 3500);

    const periodicProbeTimer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const ctx = {
        ...autoFixRuntimeRef.current,
        onResolved: (res: { ok: boolean; message: string }) => {
          if (res.ok) showAutoFixBanner(res.message);
        },
      };
      void probeBackendHealthAndAutoFix(ctx);
      void runDomAndAssetHealthSweep(ctx);
    }, 45_000);

    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    window.addEventListener('smartforx:autofix-completed', onAutoFixDone);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      if (noticeTimer) window.clearTimeout(noticeTimer);
      window.clearTimeout(bootProbeTimer);
      window.clearInterval(periodicProbeTimer);
      uninstallNetworkInterceptor();
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      window.removeEventListener('smartforx:autofix-completed', onAutoFixDone);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  // Re-check DOM/media health shortly after every view transition (fixes broken images or scroll locks only if detected)
  useEffect(() => {
    if (showBrandSplash || typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      void runDomAndAssetHealthSweep(autoFixRuntimeRef.current);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [activeRoute, showBrandSplash]);

  return (
    <MotionConfig reducedMotion="user">
      {showBrandSplash && <BrandSplashGate onEnterApp={handleDismissSplash} />}
      <div className="relative flex min-h-screen flex-col bg-[var(--sfx-bg-base,#06070B)] text-[#FAFAFA] transition-colors duration-500">
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_80%_45%_at_12%_0%,var(--sfx-aura-1,rgba(252,211,77,0.14)),transparent_60%),radial-gradient(ellipse_70%_45%_at_88%_10%,var(--sfx-aura-2,rgba(255,255,255,0.06)),transparent_62%),radial-gradient(ellipse_65%_40%_at_50%_95%,var(--sfx-aura-3,rgba(212,175,55,0.1)),transparent_65%)] transition-opacity duration-500"
            />
            {complexityMode === 'deep-matrix' && (
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-0 opacity-[0.18] [background-image:linear-gradient(to_right,rgba(212,175,55,0.22)_1px,transparent_1px),linear-gradient(to_bottom,rgba(212,175,55,0.22)_1px,transparent_1px)] [background-size:48px_48px]"
              />
            )}
            <motion.div
              aria-hidden="true"
              className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gradient-to-r from-[#D4AF37]/60 via-[#FFF8DC] to-[#FCD34D] shadow-[0_0_10px_rgba(252,211,77,0.5)]"
              style={{ scaleX: smoothScrollProgress }}
            />
            <Navbar
              activeRoute={activeRoute}
              onNavigate={(route) => handleNavigate(route)}
              onGoBack={handleGoBack}
              canGoBack={navHistory.length > 0 || activeRoute !== 'overview'}
              isOwnerAuthenticated={Boolean(boardToken)}
              unreadNotificationsCount={unreadNotificationsCount}
              onOpenNotifications={() => setNotificationsDrawerOpen(true)}
              onDoubleTapNotifications={() => handleNavigate('activity')}
              onOpenFeedback={() => {
                setAutoFixDefaultCategory('user-feedback');
                setAutoFixModalOpen(true);
              }}
              onOpenAccountModal={() => {
                setAuthModalTab('account-login');
                setOperatorModalOpen(true);
              }}
              onOpenGlobalLocaleMoney={(tab = 'wallet') => {
                setGlobalLocaleModalTab(tab);
                setGlobalLocaleModalOpen(true);
              }}
              onOpenCommandPalette={!isGateLocked ? () => setCommandPaletteOpen(true) : undefined}
              userAccount={userAccount}
            />

            {((blockedNotice && !boardToken) ||
              (membersOnlyGate &&
                !boardToken &&
                !accountToken &&
                !operatorToken)) &&
            activeRoute !== 'activity' ? (
              <main className="relative z-10 flex-1">
                <MembersOnlyAccessGate
                  alarmLightStatus={alarmLightStatus}
                  openReviewerSandbox={openReviewerSandbox}
                  blockedNotice={blockedNotice}
                  onAccountAuth={(token, acct) => {
                    handleSetAccountAuth(token, acct);
                    void refreshAccessStatus();
                  }}
                  onOpenLegal={(tab) => {
                    setLegalModalTab(tab);
                    setLegalModalOpen(true);
                  }}
                />
              </main>
            ) : (
              <main className="relative z-10 flex-1">
                <QuantumComplexityShell
                  activeRoute={activeRoute}
                  workspaceTab={workspaceTab}
                  onNavigate={handleNavigate}
                />
                <div className="border-b border-[#D4AF37]/20 bg-[#07080D]/85 backdrop-blur-md">
                  <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-4 py-2 text-[11px] sm:px-6">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[#CBD5E1]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                        <Scale className="h-3.5 w-3.5 shrink-0" />
                        <span>Corruption-Free Zone · Global Data Protection · IP Protected</span>
                      </span>
                      <span aria-hidden="true" className="text-white/25">|</span>
                      <span className="inline-flex items-center gap-1 text-red-300 font-medium">
                        <ShieldAlert className="h-3 w-3 shrink-0" />
                        <span>Hacking &amp; Unauthorized Copying Treated as Criminal Offense</span>
                      </span>
                      <span aria-hidden="true" className="hidden md:inline text-white/25">·</span>
                      <span className="hidden md:inline font-mono text-[10px] text-[#D4AF37]">
                        Active Enclave: {ROUTE_PROTECTION_LABELS[activeRoute]}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setLegalModalTab('data-protection');
                          setLegalModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 font-medium text-emerald-300 hover:text-emerald-200 hover:underline whitespace-nowrap"
                      >
                        <Lock className="h-3 w-3" />
                        <span>Data Protection</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLegalModalTab('copyright-ip');
                          setLegalModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 font-medium text-[#D4AF37] hover:underline whitespace-nowrap"
                      >
                        <Copyright className="h-3 w-3" />
                        <span>Copyright &amp; IP</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const targetId =
                            activeRoute === 'overview'
                              ? 'corruption-free-zone'
                              : activeRoute === 'market-mall'
                                ? 'mall-corruption-free-zone'
                                : 'global-page-corruption-free-zone';
                          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="font-medium text-red-300 hover:text-red-200 hover:underline whitespace-nowrap"
                      >
                        Report Offense
                      </button>
                    </div>
                  </div>
                </div>
                <ErrorBoundary
                  activeRoute={activeRoute}
                  onRepairClient={() => handleRepairClientState('all')}
                  onResetOverview={() => handleNavigate('overview')}
                >
                  <Suspense fallback={<RouteFallback />}>
                    <motion.div
                      key={activeRoute}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {activeRoute === 'overview' && (
                        <HomeView
                          onNavigate={handleNavigate}
                          isOwnerAuthenticated={Boolean(boardToken)}
                          userAccount={userAccount}
                          onOpenLegal={(tab) => {
                            setLegalModalTab(tab);
                            setLegalModalOpen(true);
                          }}
                        />
                      )}
                      {activeRoute === 'market-mall' && (
                        <MarketHubMall
                          onNavigate={handleNavigate}
                          initialMarketSlug={marketSlug}
                          boardToken={boardToken}
                          onSetBoardToken={handleSetBoardToken}
                          onOpenGlobalModal={(tab = 'wallet') => {
                            setGlobalLocaleModalTab(tab);
                            setGlobalLocaleModalOpen(true);
                          }}
                          onOpenLegal={(tab) => {
                            setLegalModalTab(tab);
                            setLegalModalOpen(true);
                          }}
                        />
                      )}
                      {activeRoute === 'church-activities' && (
                        <ChurchActivitiesView onNavigate={handleNavigate} boardToken={boardToken} />
                      )}
                      {activeRoute === 'solutions' && <SolutionsView onNavigate={(route) => handleNavigate(route)} />}
                      {activeRoute === 'omni-core' && (
                        <OmniCoreWorkspace
                          activeTab={workspaceTab}
                          onSelectTab={handleSelectWorkspaceTab}
                          boardToken={boardToken}
                          onSetBoardToken={handleSetBoardToken}
                          onSyncOperatorSession={(token, session) => handleSetOperatorAuth(token, session)}
                          onNavigate={handleNavigate}
                          onOpenLegal={(tab) => {
                            setLegalModalTab(tab);
                            setLegalModalOpen(true);
                          }}
                          initialIndustryId={workspaceIndustryId}
                        />
                      )}
                {activeRoute === 'industries' && <IndustriesView onNavigate={handleNavigate} />}
                {activeRoute === 'lab' && <LabAndDeckView onNavigate={(route) => handleNavigate(route)} />}
                {activeRoute === 'broadcast' && (
                  <BroadcastMediaView onNavigate={handleNavigate} boardToken={boardToken} />
                )}
                {activeRoute === 'band-music' && (
                  <BandMusicView onNavigate={handleNavigate} boardToken={boardToken} />
                )}
                {activeRoute === 'research-hub' && (
                  <ResearchHubView onNavigate={(route) => handleNavigate(route)} boardToken={boardToken} />
                )}
                {activeRoute === 'partner-directory' && <PartnerDirectoryView />}
                {activeRoute === 'activity' && (
                  <ActivityMonitorView
                    boardToken={boardToken}
                    onSetBoardToken={handleSetBoardToken}
                    onSyncOperatorSession={(token, session) => handleSetOperatorAuth(token, session)}
                    onUpdateOperatorSession={(session) => setOperatorSession(session)}
                    onOpenCommandPalette={boardToken ? () => setCommandPaletteOpen(true) : undefined}
                    onNavigate={handleNavigate}
                    openModuleSignal={openModuleSignal}
                    initialIndustryId={workspaceIndustryId}
                    initialMarketSlug={marketSlug}
                  />
                )}
                {activeRoute === 'demo' && (
                  <DemoAndPartnerView
                    boardToken={boardToken}
                    userAccount={userAccount}
                    onOpenStoreSandbox={() => {
                      setAuthModalTab('reviewer-sandbox');
                      setOperatorModalOpen(true);
                    }}
                    onOpenLegal={(tab) => {
                      setLegalModalTab(tab);
                      setLegalModalOpen(true);
                    }}
                      onPaymentCompleted={() => {
                        void refreshUnreadNotifications();
                      }}
                    />
                  )}
                    </motion.div>
                  </Suspense>
                  {activeRoute !== 'overview' && activeRoute !== 'market-mall' && (
                    <CorruptionFreeCharter
                      isOwnerAuthenticated={Boolean(boardToken)}
                      scopeTitle={`${ROUTE_PROTECTION_LABELS[activeRoute]} (All Website Pages Enclave)`}
                      sectionId="global-page-corruption-free-zone"
                      onOpenLegal={(tab) => {
                        setLegalModalTab(tab);
                        setLegalModalOpen(true);
                      }}
                    />
                  )}
                </ErrorBoundary>
              </main>
            )}

      <Footer
        onNavigate={(route) => handleNavigate(route)}
        operatorSession={operatorSession}
        userAccount={userAccount}
        onOpenOperatorSession={() => {
          setAuthModalTab('account-login');
          setOperatorModalOpen(true);
        }}
        onOpenLegal={(tab) => {
          setLegalModalTab(tab);
          setLegalModalOpen(true);
        }}
        onOpenAutoFix={() => {
          setAutoFixDefaultCategory('state-sync');
          setAutoFixModalOpen(true);
        }}
        onOpenFeedback={() => {
          setAutoFixDefaultCategory('user-feedback');
          setAutoFixModalOpen(true);
        }}
      />
      {!(membersOnlyGate && !boardToken && !accountToken && !operatorToken) && (
        <AiAssistantWidget
          currentRoute={activeRoute}
          onNavigate={handleNavigate}
          onRepairClientState={handleRepairClientState}
          onOpenGlobalModal={(tab = 'wallet') => {
            setGlobalLocaleModalTab(tab);
            setGlobalLocaleModalOpen(true);
          }}
          onOpenLegal={(tab) => {
            setLegalModalTab(tab);
            setLegalModalOpen(true);
          }}
        />
      )}
      <AntiCopyShield
        isOwnerAuthenticated={Boolean(boardToken)}
        isGateLocked={isGateLocked}
        currentRoute={activeRoute}
      />
      <PrivateOwnerLinkGuard isOwnerAuthenticated={Boolean(boardToken)} />
      <CornerLiveCctvHud
        currentRoute={activeRoute}
        alarmLightStatus={alarmLightStatus}
        activeWarning={activeSystemWarning}
        isOwnerAuthenticated={Boolean(boardToken)}
        onNavigate={(route) => handleNavigate(route)}
      />
      {activeSystemWarning && dismissedWarningId !== activeSystemWarning.id && (
        <div
          role="alert"
          className="fixed left-1/2 top-20 z-50 w-[min(92vw,34rem)] -translate-x-1/2 rounded-xl border border-red-500/70 bg-[#180A0C]/95 p-4 text-xs shadow-[0_0_40px_rgba(239,68,68,0.35)] backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-red-300">
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
                <span>{activeSystemWarning.title}</span>
              </p>
              <p className="leading-relaxed text-[#FAFAFA]">{activeSystemWarning.message}</p>
              <p className="font-mono text-[10px] text-red-200/80">
                Issued by {activeSystemWarning.issuedBy} · Live CCTV Enclave #{activeSystemWarning.route}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDismissedWarningId(activeSystemWarning.id)}
              className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-[#CBD5E1] hover:text-white whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                requestRobotSpeak(
                  `System security warning. ${activeSystemWarning.message}`,
                  true,
                  true,
                )
              }
              className="rounded-lg bg-red-500 px-3 py-1 text-[11px] font-bold text-white hover:bg-red-400 whitespace-nowrap"
            >
              Hear Robot Warning + 🚨 Alarm
            </button>
            <button
              type="button"
              onClick={() => stopSecurityAlarmLoop()}
              className="rounded-lg border border-red-400/50 bg-[#11131C] px-3 py-1 text-[11px] font-semibold text-red-200 hover:bg-red-950 whitespace-nowrap"
            >
              Silence Alarm
            </button>
          </div>
        </div>
      )}
      <OfflineIndicator />
      {buyerToast && (
        <div
          role="status"
          className={`fixed right-5 z-50 flex max-w-md flex-col gap-2 rounded-xl border border-emerald-500/55 bg-[#111114] p-4 text-xs shadow-2xl ${
            autoFixNotice ? 'top-36' : 'top-20'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              {buyerToast.title}
            </p>
            <button
              type="button"
              onClick={() => setBuyerToast(null)}
              className="text-[11px] font-semibold text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              Dismiss
            </button>
          </div>
          <p className="leading-relaxed text-[#E4E4E7]">{buyerToast.message}</p>
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                setBuyerToast(null);
                setNotificationsDrawerOpen(true);
              }}
              className="rounded-lg bg-emerald-400 px-3 py-1.5 text-[11px] font-bold text-[#09090B] hover:bg-emerald-300"
            >
              Open Notifications
            </button>
          </div>
        </div>
      )}
      {autoFixNotice && (
        <div
          role="status"
          className="fixed top-20 right-5 z-50 flex max-w-sm items-center justify-between gap-3 rounded-xl border border-emerald-500/45 bg-[#111114] px-4 py-3 text-xs text-emerald-200 shadow-2xl"
        >
          <span>{autoFixNotice}</span>
          <button
            type="button"
            onClick={() => setAutoFixNotice(null)}
            className="text-[11px] font-semibold text-[#A1A1AA] hover:text-[#FAFAFA] whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}
      {privateLockNotice && (
        <div
          role="status"
          className="fixed top-20 left-5 z-50 flex max-w-md flex-col gap-2 rounded-xl border border-[#D4AF37]/60 bg-[#111114] p-4 text-xs shadow-2xl"
        >
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
            Private Owner Downloads &amp; Copies Lock
          </p>
          <p className="leading-relaxed text-[#E4E4D7]">{privateLockNotice}</p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPrivateLockNotice(null)}
              className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      {!isGateLocked && (
        <CommandPaletteModal
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          onNavigate={handleNavigate}
          isOwnerAuthenticated={Boolean(boardToken)}
          onOpenOperatorSession={() => setOperatorModalOpen(true)}
          onOpenOwnerModule={(mod) => setOpenModuleSignal((prev) => ({ module: mod, seq: prev.seq + 1 }))}
          onOpenGlobalLocaleMoney={(tab = 'languages') => {
            setGlobalLocaleModalTab(tab);
            setGlobalLocaleModalOpen(true);
          }}
        />
      )}
            <OperatorSessionModal
              isOpen={operatorModalOpen}
              initialTab={authModalTab}
              onClose={() => setOperatorModalOpen(false)}
              currentRoute={activeRoute}
              activeSession={operatorSession}
              userAccount={userAccount}
              onSignedIn={(token, session) => handleSetOperatorAuth(token, session)}
              onSignedOut={handleOperatorSignOut}
              onAccountAuth={(token, acct) => handleSetAccountAuth(token, acct)}
              onAccountSignedOut={handleAccountSignOut}
              onOpenLegal={(tab) => {
                setLegalModalTab(tab);
                setLegalModalOpen(true);
              }}
            />
            <NotificationsDrawer
              isOpen={notificationsDrawerOpen}
              onClose={() => setNotificationsDrawerOpen(false)}
              boardToken={boardToken}
              hasAccountAuth={Boolean(accountToken)}
              hasAnySession={Boolean(boardToken || accountToken || operatorToken)}
              membersOnlyLocked={Boolean(membersOnlyGate && !boardToken && !accountToken && !operatorToken)}
              onNavigate={handleNavigate}
              onDoubleTapOwnerActivity={() => {
                setNotificationsDrawerOpen(false);
                handleNavigate('activity');
              }}
              onUnreadCountChange={setUnreadNotificationsCount}
            />
            <LegalAndAccountModal
              isOpen={legalModalOpen}
              initialTab={legalModalTab}
              onClose={() => setLegalModalOpen(false)}
              userAccount={userAccount}
              operatorSession={operatorSession}
              onAccountDeleted={() => {
                handleSetAccountAuth(null, null);
                void refreshUnreadNotifications();
              }}
              onOperatorSessionDeleted={() => {
                handleSetOperatorAuth(null, null);
                void refreshUnreadNotifications();
              }}
              onOpenAuthModal={() => {
                setAuthModalTab('account-login');
                setOperatorModalOpen(true);
              }}
            />
            <GlobalLanguageMoneyModal
              isOpen={globalLocaleModalOpen}
              initialTab={globalLocaleModalTab}
              onClose={() => setGlobalLocaleModalOpen(false)}
              currentRoute={activeRoute}
              boardToken={boardToken}
            />
      </div>
      {boardToken && activeRoute === 'activity' && (
        <LogoCustomizerModal
          isOpen={logoCustomizerOpen}
          boardToken={boardToken}
          onClose={() => setLogoCustomizerOpen(false)}
        />
      )}
      <AutoFixFeedbackModal
        isOpen={autoFixModalOpen}
        onClose={() => setAutoFixModalOpen(false)}
        currentRoute={activeRoute}
        initialCategory={autoFixDefaultCategory}
        userAccount={userAccount}
        onRepairClient={() => handleRepairClientState('all')}
      />
    </MotionConfig>
  );
}
