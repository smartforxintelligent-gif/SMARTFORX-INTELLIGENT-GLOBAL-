import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Archive,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Church,
  Clock,
  Copy,
  Crown,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileSearch,
  FileSpreadsheet,
  Fingerprint,
  Gamepad2,
  Globe,
  Handshake,
  Hospital,
  KeyRound,
  Layers,
  Link2,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  MessageSquareWarning,
  Music2,
  Pause,
  Phone,
  Play,
  Power,
  Radio,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Send,
  Server,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Sparkles,
  Store,
  Terminal,
  Trash2,
  UserCheck,
  UserX,
  Users,
  Video,
  Wallet,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS } from '../data/smartforxData';
import type {
  ActivityEvent,
  AppRoute,
  AuditLogEntry,
  AutoFixReportRecord,
  BackendTelemetrySnapshot,
  CctvActivityFrame,
  FingerprintCredentialInfo,
  FounderProfile,
  LoggedInSession,
  OwnerCredentialsVault,
  OwnerModuleId,
  PrivateVaultArtifact,
  RegisteredAccountSummary,
  SecurityAlarmStatus,
  SessionStatus,
  VipPlateOrder,
  WorkspaceTab,
} from '../types';
import {
  authenticateWithOwnerFingerprint,
  authorizeFingerprintChange,
  checkPlatformFingerprintSupport,
  collectFingerprintAssertion,
  deleteOwnerFingerprint,
  enrollOwnerFingerprint,
  isEmbeddedIframe,
  replaceOwnerFingerprint,
  revokeOwnerFingerprintPermission,
  rollbackUnpairedSetup,
  testOwnerFingerprint,
  toggleFingerprintActivation,
} from '../utils/biometricAndVoice';
import { openLogoCustomizerModal } from '../utils/brandLogoConfig';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { getInMemoryFpPermission, setInMemoryFpPermission } from '../utils/ownerAuthMemory';
import {
  computeSha256,
  copyToClipboardSafely,
  downloadCsvFile,
  downloadExecutiveBriefingHtml,
  downloadPrivateFile,
} from '../utils/qrAndExport';
import { safeHttpHref, safeMailtoHref } from '../utils/safeUrl';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';
import { OwnerBuildingFloorsPanel } from './CombinedMallHeroBackdrop';
import MarketHubMall from './MarketHubMall';
import OwnerAuthAnimatedVisual from './OwnerAuthAnimatedVisual';
import GlobalHolidayGreetings from './GlobalHolidayGreetings';
import OwnerBackendMonitorPanel from './OwnerBackendMonitorPanel';
import OwnerCareAndCommunityPanel from './OwnerCareAndCommunityPanel';
import OwnerCctvWallPanel from './OwnerCctvWallPanel';
import OwnerFinanceLocalePanel from './OwnerFinanceLocalePanel';
import OwnerGamingMonitorPanel from './OwnerGamingMonitorPanel';
import OwnerHospitalAndChurchPanel from './OwnerHospitalAndChurchPanel';
import OwnerLogoFirstPage from './OwnerLogoFirstPage';
import OwnerMallFlyersPanel from './OwnerMallFlyersPanel';
import OwnerMediaVaultPanel from './OwnerMediaVaultPanel';
import OwnerPrivateOfficePanel from './OwnerPrivateOfficePanel';
import OwnerSecurityDefensePanel from './OwnerSecurityDefensePanel';
import OwnerSiteEditorPanel from './OwnerSiteEditorPanel';
import OwnerStudiosMonitorPanel from './OwnerStudiosMonitorPanel';
import SecurityStatusBeacon from './SecurityStatusBeacon';
import SmartforxLogo from './SmartforxLogo';
import ConflictResolutionPanel from './workspace/ConflictResolutionPanel';
import CyberSecurityPanel from './workspace/CyberSecurityPanel';
import ForensicsScannerPanel from './workspace/ForensicsScannerPanel';
import PartnerTierPanel from './workspace/PartnerTierPanel';
import PredictiveCsvPanel from './workspace/PredictiveCsvPanel';

interface ActivityMonitorViewProps {
  boardToken: string | null;
  onSetBoardToken: (token: string | null) => void;
  onSyncOperatorSession: (token: string, session: LoggedInSession) => void;
  onUpdateOperatorSession: (session: LoggedInSession) => void;
  onOpenCommandPalette?: () => void;
  onNavigate?: (route: AppRoute, tab?: WorkspaceTab, industryId?: string) => void;
  openSha256Signal?: number;
  openModuleSignal?: { module: OwnerModuleId; seq: number };
  initialIndustryId?: string;
  initialMarketSlug?: string | null;
}

const OWNER_MODULES: { id: OwnerModuleId; label: string }[] = [
  { id: 'live-feed', label: 'Live Activity' },
  { id: 'media-vault', label: 'Videos & Audios Vault' },
  { id: 'site-editor', label: 'Site Editor' },
  { id: 'intrusion-defense', label: 'Intrusion Radar & Shield' },
  { id: 'private-office', label: 'Private Office' },
  { id: 'backend-monitor', label: 'All Systems Control' },
  { id: 'global-finance-lang', label: 'Adjust Amounts & Money' },
  { id: 'customer-care', label: 'Care, Legal & Reviews' },
  { id: 'hospital-ops', label: 'Hospital Backend' },
  { id: 'church-activities', label: 'Church Backend' },
  { id: 'vip-plates', label: 'CEO Plate Approvals' },
  { id: 'global-holidays', label: '195-Country Wishes' },
  { id: 'sha256', label: 'SHA-256 Security' },
  { id: 'predictive-csv', label: '14-Day Risk & CSV' },
  { id: 'forensic-scanner', label: 'Forensic Scanner' },
  { id: 'conflict-zopa', label: 'Conflict ZOPA' },
  { id: 'building-floors', label: 'Building, Floors & Rooms' },
  { id: 'market-mall', label: 'Market Hub Mall' },
  { id: 'mall-flyers', label: '14 Mall Flyers Editor' },
  { id: 'gaming-monitor', label: 'Gaming & Casino Monitor' },
  { id: 'broadcast-studio', label: 'Broadcast Studio' },
  { id: 'band-studio', label: 'Band Studio' },
  { id: 'vault-archive', label: 'Links, Copies & Downloads' },
  { id: 'partner-tier', label: '100% Partner Tier' },
];

const OWNER_MODULE_VISUALS: Record<
  OwnerModuleId,
  {
    title: string;
    subtitle: string;
    image: string;
    alt: string;
    variant: AnimatedImageVariant;
    overlayMode: AnimatedOverlayMode;
  }
> = {
  'live-feed': {
    title: 'Private Executive CCTV & Live Operations Deck',
    subtitle: 'Unified 8-camera live user activity CCTV wall, silent security sentinel feedback, and Owner directive stream.',
    image: ASSETS.cctvCommandWall,
    alt: 'SMARTFORX private owner CCTV command wall and holographic telemetry monitor',
    variant: 'auroraDrift',
    overlayMode: 'telemetryGrid',
  },
  'media-vault': {
    title: 'Backend Videos, Audios & Camera / Mic Studio',
    subtitle: 'View, play, upload, and delete saved backend video & audio recordings with explicit ON/OFF camera and microphone controls.',
    image: ASSETS.broadcastLiveControl,
    alt: 'SMARTFORX private owner video and audio media vault control studio',
    variant: 'auroraDrift',
    overlayMode: 'opticScan',
  },
  'site-editor': {
    title: 'Website Content & Branding Editor',
    subtitle: 'Edit live brand titles, Hero welcome copy, announcement banner, Customer Care call desk numbers, Footer lines, and subsystem catalogs in real time.',
    image: ASSETS.executiveBoardroom,
    alt: 'SMARTFORX executive website editor studio',
    variant: 'auroraDrift',
    overlayMode: 'specular',
  },
  'intrusion-defense': {
    title: 'Anti-Hacker Intrusion Radar & Security Sentinel',
    subtitle: 'Real-time threat blocking across frontend DOM and backend WAF with blinking RED danger alarm, steady GREEN safe light, and non-user site blocking.',
    image: ASSETS.securitySentinelCore,
    alt: 'SMARTFORX full-system autonomous security sentinel core and intrusion radar',
    variant: 'orbitPulse',
    overlayMode: 'vaultRadar',
  },
  'private-office': {
    title: 'C.E.O Private Executive Office & Staff Command',
    subtitle: 'Confidential executive desk notepad, pinned memos, VIP appointments, and instant directive dispatch across all 8 staff roles.',
    image: ASSETS.ownerLiveSanctum,
    alt: 'SMARTFORX C.E.O Private Executive Office sanctum desk',
    variant: 'auroraDrift',
    overlayMode: 'specular',
  },
  'backend-monitor': {
    title: 'All-Systems Live Monitor & Owner Control Center',
    subtitle: 'Monitor health and apply live changes across Security Lockdown, Hospital Wards, Church Activities, Market Hub Mall, Broadcast Studio, Band Studio, and OMNI AI directly from Private Owner Live Activity.',
    image: ASSETS.sovereignVault,
    alt: 'SMARTFORX all-systems backend telemetry and control enclave vault',
    variant: 'orbitPulse',
    overlayMode: 'telemetryGrid',
  },
  'global-finance-lang': {
    title: 'Adjust Amounts, Founder Bank Vault, Currencies & Languages',
    subtitle: 'Adjust checkout package amounts, Market Hub Mall item prices, user Current Money wallet balances, Founder Bank & M-Pesa accounts, and inspect all 89 languages & 161 currencies in real time.',
    image: ASSETS.sovereignVault,
    alt: 'SMARTFORX multi-currency liquidity and global language telemetry vault',
    variant: 'horizonSweep',
    overlayMode: 'telemetryGrid',
  },
  'hospital-ops': {
    title: 'Private Owner Hospital Backend & Triage Command',
    subtitle: 'Monitor emergency trauma diversion, ICU bed capacity, clinical pharmacy cold-chain inventory, and patient triage intake in real time.',
    image: ASSETS.hospitalCenter,
    alt: 'SMARTFORX Central Hospital clinical wards and diagnostics network',
    variant: 'panLeft',
    overlayMode: 'opticScan',
  },
  'church-activities': {
    title: 'Private Owner Church Activities & Pastoral Command',
    subtitle: 'Control Sanctuary 5K streaming, publish services & outreach events, review seat RSVPs, and shepherd confidential prayer requests.',
    image: ASSETS.churchSanctuary,
    alt: 'SMARTFORX Global Sanctuary golden worship hall',
    variant: 'kenBurns',
    overlayMode: 'specular',
  },
  'vip-plates': {
    title: 'PT-999.5 Physical Plate Engraving Vault',
    subtitle: 'Review submitted Platinum VIP serial applications, adjust laser engravings, and issue C.E.O fabrication sign-offs.',
    image: ASSETS.platinumVipCard,
    alt: 'Brushed platinum PT-999.5 VIP executive credential card',
    variant: 'prismBreathe',
    overlayMode: 'specular',
  },
  'global-holidays': {
    title: '195-Country Sovereign Greeting Console',
    subtitle: 'Dispatch private company holiday wishes across 195 recognized nations under your executive letterhead.',
    image: ASSETS.diplomaticSummitHall,
    alt: 'Sovereign diplomatic summit boardroom',
    variant: 'horizonSweep',
    overlayMode: 'meridianArc',
  },
  sha256: {
    title: '7-Layer SHA-256 Cyber Defense & Ledger',
    subtitle: 'Seal critical operational ledgers with HMAC-SHA256 digests, inspect tamper alerts, and audit every record.',
    image: ASSETS.ownerSecurityFortress,
    alt: 'SMARTFORX 7-layer biometric security fortress shield',
    variant: 'orbitPulse',
    overlayMode: 'specular',
  },
  'predictive-csv': {
    title: '14-Day Risk Forecast & CSV Scanner',
    subtitle: 'Detect operational drift 14 days ahead of impact using multi-batch CSV ingestion and anomaly modeling.',
    image: ASSETS.crisisWarRoom,
    alt: 'Executive crisis projection war room',
    variant: 'panRight',
    overlayMode: 'telemetryGrid',
  },
  'forensic-scanner': {
    title: 'Forensic Invoice & Anomaly Bay',
    subtitle: 'Cross-examine vendor duplicates, invoice deviations, and reconciliation exceptions in real time.',
    image: ASSETS.forensicVault,
    alt: 'Precision forensic scanning laboratory',
    variant: 'kenBurns',
    overlayMode: 'opticScan',
  },
  'conflict-zopa': {
    title: 'Sovereign Conflict ZOPA Sanctum',
    subtitle: 'Synthesize overlapping Zones of Possible Agreement and settlement accords across high-stakes negotiations.',
    image: ASSETS.conflictChamber,
    alt: 'Sovereign obsidian and brushed brass conflict mediation sanctum',
    variant: 'cinematicParallax',
    overlayMode: 'meridianArc',
  },
  'building-floors': {
    title: 'Combined Building · 28 Floors · 2,185 Rooms · 3,240 Doors',
    subtitle: 'Configure Tall Tower (F6–28) & Wide Base (B2–F5) rooms, wings, floor capacities, and architectural blueprint strictly inside Private Owner Live Activity.',
    image: ASSETS.marketHubCombinedMall,
    alt: 'SMARTFORX 28-floor combined building architectural tower and plaza',
    variant: 'auroraDrift',
    overlayMode: 'specular',
  },
  'market-mall': {
    title: 'Market Hub Mall Owner Studio',
    subtitle: 'Manage flagship luxury SKUs, 7-social broadcasts, and 5-marketplace inventory synchronization privately.',
    image: ASSETS.mallShowroomPavilion,
    alt: 'Luxury Market Hub Mall flagship showroom pavilion',
    variant: 'prismBreathe',
    overlayMode: 'specular',
  },
  'mall-flyers': {
    title: '14 Official MARKET HUB MALL Flyers — Monitor, Edit & Publish',
    subtitle: 'Control all 14 Gold & Black Nairobi & International flyers, adjust pricing rows, switch animations, create custom campaigns, and review job applicants.',
    image: ASSETS.mallNightGala,
    alt: 'Market Hub Mall official 14-flyer marketing command studio',
    variant: 'auroraDrift',
    overlayMode: 'specular',
  },
  'gaming-monitor': {
    title: 'Private Owner Gaming Zone & Casino Monitor',
    subtitle: 'Monitor live Casino tables inside Gaming Zone, arcade & strategy matches, offline-synced sessions, chip payouts, and room status strictly from Private Owner Live Activity.',
    image: ASSETS.mallCinemaCasinoVip,
    alt: 'SMARTFORX Market Hub Mall Gaming Zone and Casino VIP suite monitor',
    variant: 'orbitPulse',
    overlayMode: 'telemetryGrid',
  },
  'broadcast-studio': {
    title: 'Broadcast Studio Backend & 5K Switchboard',
    subtitle: 'Private Owner telemetry, 14-platform live control, 5K video/audio stream logs, and dispatch audit archive.',
    image: ASSETS.broadcastStudioStage,
    alt: 'SMARTFORX 5K broadcast master control studio',
    variant: 'orbitPulse',
    overlayMode: 'opticScan',
  },
  'band-studio': {
    title: 'Band Studio Backend & Booking Command',
    subtitle: 'Manage 24-bit studio masters, 14 global music platforms, VIP tour seat capacity, and private client bookings.',
    image: ASSETS.bandLiveStageArena,
    alt: 'SMARTFORX Band Studio live concert arena & soundstage',
    variant: 'horizonSweep',
    overlayMode: 'specular',
  },
  'vault-archive': {
    title: 'Private Links, Copies & Downloads Vault',
    subtitle: 'Every outbound link, referral URL, clipboard copy, CSV export, HTML briefing, and media asset across the entire website is Owner-locked and kept privately here.',
    image: ASSETS.sovereignVault,
    alt: 'SMARTFORX private Owner links, copies, and downloads archive vault',
    variant: 'orbitPulse',
    overlayMode: 'vaultRadar',
  },
  'partner-tier': {
    title: '100% Partner Tier Governance Board',
    subtitle: 'Coordinate regional institutional equity allocations, joint-venture telemetry, and SLA benchmarks.',
    image: ASSETS.executiveBoardroom,
    alt: 'Executive partner governance boardroom',
    variant: 'panLeft',
    overlayMode: 'telemetryGrid',
  },
  'customer-care': {
    title: 'Customer Care, Community Chat & Legal IP Vault',
    subtitle: 'Monitor client callbacks (+254797978503 / +254100990718), reply to public comments & suggestions, and inspect signed Data Protection & Copyright IP receipts.',
    image: ASSETS.executiveBoardroom,
    alt: 'Customer Care and Legal IP governance desk',
    variant: 'auroraDrift',
    overlayMode: 'specular',
  },
};

const OWNER_VISUAL_GALLERY: {
  id: OwnerModuleId;
  title: string;
  caption: string;
  image: string;
  alt: string;
  variant: AnimatedImageVariant;
  overlayMode: AnimatedOverlayMode;
}[] = [
  {
    id: 'private-office',
    title: 'My Private Office',
    caption: '8 Staff Roles & Memos',
    image: ASSETS.ownerLiveSanctum,
    alt: 'Private executive office sanctum desk',
    variant: 'auroraDrift',
    overlayMode: 'specular',
  },
  {
    id: 'building-floors',
    title: '28-Floor Building & Rooms',
    caption: '2,185 Rooms & 3,240 Doors',
    image: ASSETS.marketHubCombinedMall,
    alt: 'Combined 28-floor building elevation',
    variant: 'auroraDrift',
    overlayMode: 'specular',
  },
  {
    id: 'market-mall',
    title: '26-Wing Market Mall',
    caption: 'Plazas, Hotels & Banks',
    image: ASSETS.mallSupermarketPlaza,
    alt: '26-Wing Market Hub Mall plaza showcase',
    variant: 'prismBreathe',
    overlayMode: 'specular',
  },
  {
    id: 'mall-flyers',
    title: '14 Mall Flyers Hub',
    caption: 'Edit Prices & Jobs Live',
    image: ASSETS.mallNightGala,
    alt: '14 official Market Hub Mall flyers editor studio',
    variant: 'kenBurns',
    overlayMode: 'specular',
  },
  {
    id: 'gaming-monitor',
    title: 'Gaming & Casino Monitor',
    caption: 'Live Tables, Arcade & Offline',
    image: ASSETS.mallCinemaCasinoVip,
    alt: 'Gaming Zone and Casino live monitor',
    variant: 'orbitPulse',
    overlayMode: 'specular',
  },
  {
    id: 'hospital-ops',
    title: 'Hospital Backend',
    caption: 'ICU & Pharmacy Cold-Chain',
    image: ASSETS.hospitalCenter,
    alt: 'Hospital central wards and pharmacy control',
    variant: 'orbitPulse',
    overlayMode: 'specular',
  },
  {
    id: 'church-activities',
    title: 'Church Sanctuary 5K',
    caption: 'Services & Prayer Altar',
    image: ASSETS.churchSanctuary,
    alt: 'Global Church Sanctuary Hall',
    variant: 'horizonSweep',
    overlayMode: 'specular',
  },
  {
    id: 'predictive-csv',
    title: 'OMNI Neural Control',
    caption: '14-Day CSV Drift',
    image: ASSETS.omniControlStage,
    alt: 'OMNI CORE neural command stage',
    variant: 'orbitPulse',
    overlayMode: 'specular',
  },
  {
    id: 'global-holidays',
    title: 'Global Command Atrium',
    caption: '195-Country Wishes',
    image: ASSETS.overviewPavilion,
    alt: 'Global command glass atrium',
    variant: 'horizonSweep',
    overlayMode: 'specular',
  },
  {
    id: 'broadcast-studio',
    title: '5K Broadcast Desk',
    caption: '14-Channel Live Backend',
    image: ASSETS.broadcastStudioStage,
    alt: '5K Broadcast command desk',
    variant: 'orbitPulse',
    overlayMode: 'specular',
  },
  {
    id: 'band-studio',
    title: 'Band Music Arena',
    caption: 'Tracks, Tour & Bookings',
    image: ASSETS.bandLiveStageArena,
    alt: 'Band Music live stage and audio backend',
    variant: 'horizonSweep',
    overlayMode: 'specular',
  },
];

const STATUS_FILTERS: { id: 'all' | SessionStatus; label: string }[] = [
  { id: 'all', label: 'All Sessions' },
  { id: 'online', label: 'Online Now' },
  { id: 'idle', label: 'Idle' },
  { id: 'signed_out', label: 'Signed Out' },
  { id: 'revoked', label: 'Revoked' },
];

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(iso).toLocaleDateString();
}

function statusBadgeStyle(status: SessionStatus): { label: string; className: string } {
  switch (status) {
    case 'online':
      return {
        label: 'Online',
        className: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
      };
    case 'idle':
      return {
        label: 'Idle',
        className: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
      };
    case 'revoked':
      return {
        label: 'Revoked',
        className: 'border-red-500/40 bg-red-500/10 text-red-300',
      };
    default:
      return {
        label: 'Signed Out',
        className: 'border-white/15 bg-white/5 text-[#A1A1AA]',
      };
  }
}

export default function ActivityMonitorView({
  boardToken,
  onSetBoardToken,
  onSyncOperatorSession,
  onUpdateOperatorSession,
  onOpenCommandPalette,
  onNavigate,
  openSha256Signal = 0,
  openModuleSignal,
  initialIndustryId,
  initialMarketSlug = null,
}: ActivityMonitorViewProps) {
  const [authStatus, setAuthStatus] = useState<{
    configured: boolean;
    needsSetup: boolean;
    hasPasswordBackup: boolean;
    hasEmergencyTextCode: boolean;
    emergencyHelpText: string | null;
    ownerPhoneHint: string | null;
    ownerClaimed: boolean;
    ownerHint: string | null;
    ownershipLocked: boolean;
    ownershipLockedAt: string | null;
    hasRecoveryKey: boolean;
    hasEnvResetCode: boolean;
    requires2fa: boolean;
    fingerprintEnabled: boolean;
    fingerprintGateActive: boolean;
    fingerprintCount: number;
    lockdownMode: boolean;
    designatedFounderEmail?: string;
    source: 'env' | 'claimed' | 'none';
  } | null>(null);

  // Claim / Sign-In / Password Reset Form State
  const [authMode, setAuthMode] = useState<'login' | 'forgot'>('login');
  const [signInMethod, setSignInMethod] = useState<'fingerprint' | 'emergency-text'>('emergency-text');
  const [claimName, setClaimName] = useState('BRADFORD NJIRI MUIGAI');
  const [authEmail, setAuthEmail] = useState('smartforxintelligent@gmail.com');
  const [claimRole, setClaimRole] = useState('C.E.O & Founder');
  const [claimOrg, setClaimOrg] = useState('SMARTFORX INTELLIGENT COMPANY');
  const [claimRegion, setClaimRegion] = useState('Global');
  const [claimPhone, setClaimPhone] = useState('+254797978503 / +254100990718');
  const [editSetupDetails, setEditSetupDetails] = useState(false);
  const [enrollFpOnSetup, setEnrollFpOnSetup] = useState(false);
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [fpAttachmentMode, setFpAttachmentMode] = useState<'platform' | 'any'>('platform');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [totpCodeInput, setTotpCodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccessNotice, setAuthSuccessNotice] = useState<string | null>(null);
  const [emergencyBannerSuggested, setEmergencyBannerSuggested] = useState(false);

  // Hardware Fingerprint & Emergency Text Vault State (Only-Me Change Lock)
  const [platformFpSupported, setPlatformFpSupported] = useState<boolean | null>(null);
  const [fpCredentials, setFpCredentials] = useState<FingerprintCredentialInfo[]>([]);
  const [fpPermissionToken, setFpPermissionToken] = useState<string | null>(() => getInMemoryFpPermission().token);
  const [fpPermissionExpiresAt, setFpPermissionExpiresAt] = useState<number | null>(() => getInMemoryFpPermission().expiresAt);
  const [fpLabelInput, setFpLabelInput] = useState('My Owner Device Fingerprint');
  const [fpLoading, setFpLoading] = useState(false);
  const [fpSensorTestMsg, setFpSensorTestMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [replacingCredId, setReplacingCredId] = useState<string | null>(null);
  const [replaceLabelInput, setReplaceLabelInput] = useState('');
  const [emergencyHelpDraft, setEmergencyHelpDraft] = useState('');
  const [emergencyCodeDraft, setEmergencyCodeDraft] = useState('');
  const [emergencyCodeConfirm, setEmergencyCodeConfirm] = useState('');
  const [emergencySaving, setEmergencySaving] = useState(false);
  const [emergencyFeedback, setEmergencyFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedEmergencyNote, setCopiedEmergencyNote] = useState(false);

  // Forgot Password Reset Fields (Old Password -> New Password -> Confirm Password, plus Recovery Key option)
  const [forgotMethod, setForgotMethod] = useState<'old-password' | 'recovery-key'>('old-password');
  const [forgotEmail, setForgotEmail] = useState('smartforxintelligent@gmail.com');
  const [forgotOldPasscode, setForgotOldPasscode] = useState('');
  const [forgotRecoveryKey, setForgotRecoveryKey] = useState('');
  const [forgotNewPasscode, setForgotNewPasscode] = useState('');
  const [forgotConfirmPasscode, setForgotConfirmPasscode] = useState('');
  const [showForgotPasscode, setShowForgotPasscode] = useState(false);

  // One-Time Displayed Sovereign Recovery Key (Copy / Download)
  const [issuedRecoveryKey, setIssuedRecoveryKey] = useState<string | null>(null);
  const [copiedRecoveryKey, setCopiedRecoveryKey] = useState(false);

  // Owner-Only Private Credentials & 2FA Sheet (Authenticated Only)
  const [vaultData, setVaultData] = useState<OwnerCredentialsVault | null>(null);
  const [vaultLoading, setVaultLoading] = useState(false);
  const [showCredentialsSheet, setShowCredentialsSheet] = useState(false);
  const [copiedCredSheet, setCopiedCredSheet] = useState(false);
  const [totpSetupData, setTotpSetupData] = useState<{ secret: string; qrDataUrl: string } | null>(null);
  const [totpEnableCode, setTotpEnableCode] = useState('');
  const [totpActionLoading, setTotpActionLoading] = useState(false);

  // Authenticated Owner State
  const [showLogoFirstPage, setShowLogoFirstPage] = useState(true);
  const [ownerProfile, setOwnerProfile] = useState<FounderProfile | null>(null);
  const [sessions, setSessions] = useState<LoggedInSession[]>([]);
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [cctvFrames, setCctvFrames] = useState<CctvActivityFrame[]>([]);
  const [vaultArtifacts, setVaultArtifacts] = useState<PrivateVaultArtifact[]>([]);
  const [vaultFilter, setVaultFilter] = useState<'all' | 'link' | 'download' | 'copy'>('all');
  const [vaultSearch, setVaultSearch] = useState('');
  const [vaultArtifactsLoading, setVaultArtifactsLoading] = useState(false);
  const [vaultCopiedId, setVaultCopiedId] = useState<string | null>(null);
  const [backendTelemetry, setBackendTelemetry] = useState<BackendTelemetrySnapshot | null>(null);
  const [securityAlarm, setSecurityAlarm] = useState<SecurityAlarmStatus | null>(null);
  const [autoFixReports, setAutoFixReports] = useState<AutoFixReportRecord[]>([]);
  const [autoFixSweepBusy, setAutoFixSweepBusy] = useState(false);
  const [careInitialSubTab, setCareInitialSubTab] = useState<'tickets' | 'autofix' | 'community' | 'legal-ip'>('tickets');
  const [loading, setLoading] = useState(false);
  const [streamConnected, setStreamConnected] = useState(false);

  // Edit My Details Form State
  const [editingProfile, setEditingProfile] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('C.E.O & Founder');
  const [editOrganization, setEditOrganization] = useState('SMARTFORX INTELLIGENT');
  const [editRegion, setEditRegion] = useState('Global');
  const [editPhone, setEditPhone] = useState('');
  const [editBio, setEditBio] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Dedicated Change Password, Recovery & Active Owner Module State
  const [securityPanelOpen, setSecurityPanelOpen] = useState(false);
  const [activeOwnerModule, setActiveOwnerModule] = useState<OwnerModuleId>(() =>
    initialMarketSlug ? 'market-mall' : 'live-feed',
  );
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [sealAmount, setSealAmount] = useState('140000');
  const [sealEntity, setSealEntity] = useState('Nairobi Regional Supply Batch #402');
  const [sealedHash, setSealedHash] = useState<string | null>(null);
  const [sealedPayloadSnapshot, setSealedPayloadSnapshot] = useState<string>('');
  const [verifyStatus, setVerifyStatus] = useState<{ valid: boolean; message: string } | null>(null);
  const [cpCurrent, setCpCurrent] = useState('');
  const [cpNew, setCpNew] = useState('');
  const [cpConfirm, setCpConfirm] = useState('');
  const [showCpPasswords, setShowCpPasswords] = useState(false);
  const [cpLoading, setCpLoading] = useState(false);
  const [cpFeedback, setCpFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [rkCurrentPassword, setRkCurrentPassword] = useState('');
  const [rkLoading, setRkLoading] = useState(false);

  // C.E.O THE FOUNDER Physical Plate Approval Queue
  const [vipPlates, setVipPlates] = useState<VipPlateOrder[]>([]);
  const [vipPlatesLoading, setVipPlatesLoading] = useState(false);
  const [plateDraftEngravings, setPlateDraftEngravings] = useState<Record<string, string>>({});
  const [plateCeoNotes, setPlateCeoNotes] = useState<Record<string, string>>({});
  const [plateDecisionLoading, setPlateDecisionLoading] = useState<string | null>(null);
  const [plateReviewFeedback, setPlateReviewFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Filter State
  const [feedScope, setFeedScope] = useState<'all' | 'mine'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SessionStatus>('all');
  const [eventFilter, setEventFilter] = useState<
    | 'all'
    | 'commerce'
    | 'hospital'
    | 'church'
    | 'broadcast'
    | 'band'
    | 'studio'
    | 'support'
    | 'autofix'
    | 'community'
    | 'legal'
    | 'security'
    | 'ai'
    | 'session'
  >('all');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [registeredAccounts, setRegisteredAccounts] = useState<RegisteredAccountSummary[]>([]);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [removingSessionId, setRemovingSessionId] = useState<string | null>(null);
  const [removingAccountId, setRemovingAccountId] = useState<string | null>(null);
  const [sessionActionError, setSessionActionError] = useState<string | null>(null);
  const [sessionActionNotice, setSessionActionNotice] = useState<string | null>(null);

  // Enhanced Private Owner Live Activity Deck & Directive State
  const [showVisualDeck, setShowVisualDeck] = useState(true);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null);
  const [directiveText, setDirectiveText] = useState('');
  const [directiveCategory, setDirectiveCategory] = useState<'security' | 'executive' | 'commerce'>('executive');
  const [directiveSaving, setDirectiveSaving] = useState(false);
  const [directiveFeedback, setDirectiveFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const syncProfileForm = useCallback((profile: FounderProfile | null) => {
    if (!profile) {
      setEditFullName('BRADFORD NJIRI MUIGAI');
      setEditEmail('smartforxintelligent@gmail.com');
      setEditRole('C.E.O & Founder');
      setEditOrganization('SMARTFORX INTELLIGENT COMPANY');
      setEditRegion('Global');
      setEditPhone('+254797978503 / +254100990718');
      setEditBio('');
      return;
    }
    setEditFullName(profile.fullName);
    setEditEmail(profile.email);
    setEditRole(profile.role);
    setEditOrganization(profile.organization);
    setEditRegion(profile.region);
    setEditPhone(profile.phone || '');
    setEditBio(profile.bio || '');
  }, []);

  const loadAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      const data = await res.json();
      if (res.ok) {
        const nextHelpText = typeof data.emergencyHelpText === 'string' ? data.emergencyHelpText : null;
        const designatedEmail =
          typeof data.designatedFounderEmail === 'string' && data.designatedFounderEmail.trim()
            ? data.designatedFounderEmail.trim().toLowerCase()
            : 'smartforxintelligent@gmail.com';
        setAuthStatus({
          configured: Boolean(data.configured),
          needsSetup: Boolean(data.needsSetup),
          hasPasswordBackup: Boolean(data.hasPasswordBackup),
          hasEmergencyTextCode: Boolean(data.hasEmergencyTextCode ?? data.hasPasswordBackup),
          emergencyHelpText: nextHelpText,
          ownerPhoneHint: typeof data.ownerPhoneHint === 'string' ? data.ownerPhoneHint : null,
          ownerClaimed: Boolean(data.ownerClaimed),
          ownerHint: typeof data.ownerHint === 'string' ? data.ownerHint : null,
          ownershipLocked: Boolean(data.ownershipLocked ?? !data.needsSetup),
          ownershipLockedAt: typeof data.ownershipLockedAt === 'string' ? data.ownershipLockedAt : null,
          hasRecoveryKey: Boolean(data.hasRecoveryKey),
          hasEnvResetCode: Boolean(data.hasEnvResetCode),
          requires2fa: Boolean(data.requires2fa),
          fingerprintEnabled: Boolean(data.fingerprintEnabled),
          fingerprintGateActive: Boolean(data.fingerprintGateActive ?? data.fingerprintEnabled),
          fingerprintCount: typeof data.fingerprintCount === 'number' ? data.fingerprintCount : 0,
          lockdownMode: Boolean(data.lockdownMode),
          designatedFounderEmail: designatedEmail,
          source: data.source === 'env' || data.source === 'claimed' ? data.source : 'none',
        });
        const defaults = data.designatedFounderDefaults as
          | {
              fullName?: string;
              role?: string;
              organization?: string;
              region?: string;
              phone?: string;
              email?: string;
            }
          | undefined;
        setAuthEmail((prev) => prev || defaults?.email || designatedEmail);
        setForgotEmail((prev) => prev || defaults?.email || designatedEmail);
        if (Boolean(data.needsSetup) && defaults) {
          setClaimName((prev) => prev || defaults.fullName || 'BRADFORD NJIRI MUIGAI');
          setClaimRole((prev) => prev || defaults.role || 'C.E.O & Founder');
          setClaimOrg((prev) => prev || defaults.organization || 'SMARTFORX INTELLIGENT COMPANY');
          setClaimRegion((prev) => prev || defaults.region || 'Global');
          setClaimPhone((prev) => prev || defaults.phone || '+254797978503 / +254100990718');
        }
        if (nextHelpText !== null) {
          setEmergencyHelpDraft((prev) => (prev ? prev : nextHelpText));
        }
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const fetchSnapshot = useCallback(
    async (token: string) => {
      setLoading(true);
      try {
        const res = await fetch('/api/activity/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          onSetBoardToken(null);
          setAuthError('Owner session expired. Please sign in again.');
          return;
        }
        const data = await res.json();
        if (res.ok) {
          const profile = (data.ownerProfile as FounderProfile | null) ?? null;
          setOwnerProfile(profile);
          syncProfileForm(profile);
          if (!profile) setEditingProfile(true);
          setSessions(Array.isArray(data.sessions) ? data.sessions : []);
          setEvents(Array.isArray(data.activityEvents) ? data.activityEvents : []);
          if (Array.isArray(data.cctvFrames)) {
            setCctvFrames(data.cctvFrames as CctvActivityFrame[]);
          }
          setRegisteredAccounts(
            Array.isArray(data.registeredAccounts)
              ? (data.registeredAccounts as RegisteredAccountSummary[])
              : [],
          );
          if (data.backendTelemetry) {
            const bt = data.backendTelemetry as BackendTelemetrySnapshot;
            setBackendTelemetry(bt);
            if (bt.securityAlarm) setSecurityAlarm(bt.securityAlarm);
          }
          if (data.securityAlarm) {
            setSecurityAlarm(data.securityAlarm as SecurityAlarmStatus);
          }
        }
      } catch {
        // Non-fatal
      } finally {
        setLoading(false);
      }
    },
    [onSetBoardToken, syncProfileForm],
  );

  const loadAuditTrail = useCallback(async () => {
    setAuditLoading(true);
    try {
      const res = await fetch('/api/audit', {
        headers: boardToken ? { Authorization: `Bearer ${boardToken}` } : undefined,
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.auditLog)) {
        setAuditLog(data.auditLog);
      }
    } catch {
      // Non-fatal
    } finally {
      setAuditLoading(false);
    }
  }, [boardToken]);

  const handleSealIntegrity = async () => {
    if (!boardToken) return;
    const payload = { entity: sealEntity, amountKes: Number(sealAmount) || 0 };
    const hash = await computeSha256(payload);
    setSealedHash(hash);
    setSealedPayloadSnapshot(JSON.stringify(payload));
    setVerifyStatus({ valid: true, message: 'Payload sealed with SHA-256 integrity signature.' });
    await fetch('/api/audit', {
      method: 'POST',
      headers: getOperatorHeaders({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${boardToken}`,
      }),
      body: JSON.stringify({
        action: 'SHA-256 Record Sealed',
        actor: ownerProfile?.fullName || 'Account Owner',
        category: 'security',
        detail: `${sealEntity} (${hash.slice(0, 14)}...)`,
      }),
    }).catch(() => {});
    loadAuditTrail();
    fetchSnapshot(boardToken);
  };

  const handleVerifyIntegrity = async () => {
    if (!sealedHash || !boardToken) return;
    const currentHash = await computeSha256({ entity: sealEntity, amountKes: Number(sealAmount) || 0 });
    if (currentHash === sealedHash) {
      setVerifyStatus({ valid: true, message: 'Integrity verified: record matches original SHA-256 signature.' });
    } else {
      setVerifyStatus({
        valid: false,
        message: 'Tamper alert: current record values do not match the sealed SHA-256 hash.',
      });
      await fetch('/api/audit', {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify({
          action: 'Data Tampering Blocked',
          actor: ownerProfile?.fullName || 'Account Owner',
          category: 'security',
          detail: `Hash mismatch detected on "${sealEntity}".`,
        }),
      }).catch(() => {});
      loadAuditTrail();
      fetchSnapshot(boardToken);
    }
  };

  const handleExportAuditCsv = () => {
    downloadCsvFile(
      'smartforx-owner-sha256-audit-ledger.csv',
      ['Timestamp', 'Category', 'Action', 'Actor', 'Detail'],
      auditLog.map((entry) => [
        entry.timestamp,
        entry.category || 'system',
        entry.action,
        entry.actor,
        entry.detail,
      ]),
    );
  };

  const loadFingerprints = useCallback(async () => {
    if (!boardToken) {
      setFpCredentials([]);
      return;
    }
    try {
      const headers: Record<string, string> = { Authorization: `Bearer ${boardToken}` };
      if (fpPermissionToken) {
        headers['X-FP-Permission-Token'] = fpPermissionToken;
      }
      const res = await fetch('/api/auth/fingerprint/list', {
        headers,
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.credentials)) {
        setFpCredentials(data.credentials);
        if (fpPermissionToken && data.permissionGranted === false) {
          setFpPermissionToken(null);
          setFpPermissionExpiresAt(null);
          setInMemoryFpPermission(null, null);
        }
      }
    } catch {
      // Non-fatal
    }
  }, [boardToken, fpPermissionToken]);

  const loadVipPlates = useCallback(async () => {
    if (!boardToken) {
      setVipPlates([]);
      return;
    }
    setVipPlatesLoading(true);
    try {
      const res = await fetch('/api/vip/physical-plates', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.plateOrders)) {
        const orders = data.plateOrders as VipPlateOrder[];
        setVipPlates(orders);
        setPlateDraftEngravings((prev) => {
          const next = { ...prev };
          for (const order of orders) {
            if (!(order.orderCode in next)) {
              next[order.orderCode] = order.engravingName;
            }
          }
          return next;
        });
      }
    } catch {
      // Non-fatal
    } finally {
      setVipPlatesLoading(false);
    }
  }, [boardToken]);

  const handlePlateDecision = async (orderCode: string, decision: 'approve' | 'request_revision') => {
    if (!boardToken) return;
    setPlateDecisionLoading(orderCode);
    setPlateReviewFeedback(null);
    try {
      const res = await fetch(`/api/vip/physical-plate/${encodeURIComponent(orderCode)}/approve`, {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify({
          decision,
          engravingName: (plateDraftEngravings[orderCode] || '').trim() || undefined,
          ceoNote: (plateCeoNotes[orderCode] || '').trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not record C.E.O decision.');
      if (data.plateOrder) {
        const updated = data.plateOrder as VipPlateOrder;
        setVipPlates((prev) => prev.map((o) => (o.orderCode === updated.orderCode ? updated : o)));
        setPlateDraftEngravings((prev) => ({ ...prev, [updated.orderCode]: updated.engravingName }));
        setPlateReviewFeedback({
          type: 'success',
          text:
            decision === 'approve'
              ? `${updated.orderCode} approved by C.E.O THE FOUNDER for laser engraving (${updated.engravingName}).`
              : `${updated.orderCode} marked for engraving revision.`,
        });
        loadAuditTrail();
        fetchSnapshot(boardToken);
      }
    } catch (err) {
      setPlateReviewFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save C.E.O plate approval decision.',
      });
    } finally {
      setPlateDecisionLoading(null);
    }
  };

  const loadCredentialsVault = useCallback(async () => {
    if (!boardToken) {
      setVaultData(null);
      return;
    }
    setVaultLoading(true);
    try {
      const res = await fetch('/api/auth/credentials-vault', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        const typed = data as OwnerCredentialsVault;
        setVaultData(typed);
        if (typeof typed.emergencyHelpText === 'string') {
          setEmergencyHelpDraft(typed.emergencyHelpText);
        }
      }
    } catch {
      // Non-fatal
    } finally {
      setVaultLoading(false);
    }
  }, [boardToken]);

  const loadVaultArtifacts = useCallback(async () => {
    if (!boardToken) {
      setVaultArtifacts([]);
      return;
    }
    setVaultArtifactsLoading(true);
    try {
      const res = await fetch('/api/owner/vault-artifacts', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.artifacts)) {
        setVaultArtifacts(data.artifacts as PrivateVaultArtifact[]);
      }
    } catch {
      // Non-fatal
    } finally {
      setVaultArtifactsLoading(false);
    }
  }, [boardToken]);

  const handleDeleteVaultArtifact = async (id: string) => {
    if (!boardToken) return;
    await fetch(`/api/owner/vault-artifacts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${boardToken}` },
    }).catch(() => {});
    setVaultArtifacts((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearVaultArtifacts = async () => {
    if (!boardToken) return;
    await fetch('/api/owner/vault-artifacts', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${boardToken}` },
    }).catch(() => {});
    setVaultArtifacts([]);
  };

  const loadAutoFixReports = useCallback(async () => {
    if (!boardToken) {
      setAutoFixReports([]);
      return;
    }
    try {
      const res = await fetch('/api/owner/autofix/reports', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { reports?: AutoFixReportRecord[] };
        if (Array.isArray(data.reports)) {
          setAutoFixReports(data.reports);
        }
      }
    } catch {
      // Non-fatal
    }
  }, [boardToken]);

  const handleQuickAutoFixSweep = async () => {
    if (!boardToken || autoFixSweepBusy) return;
    setAutoFixSweepBusy(true);
    try {
      const res = await fetch('/api/owner/autofix/run-sweep', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const data = (await res.json()) as { message?: string; repairedCount?: number };
        await Promise.all([loadAutoFixReports(), fetchSnapshot(boardToken)]);
        setRefreshNotice(
          data.message ||
            `Backend Auto-Fix sweep completed (${data.repairedCount ?? 0} repair${
              data.repairedCount === 1 ? '' : 's'
            } verified).`,
        );
        window.setTimeout(() => {
          setRefreshNotice(null);
        }, 4000);
      }
    } catch {
      // Non-fatal
    } finally {
      setAutoFixSweepBusy(false);
    }
  };

  const handleFullRefresh = useCallback(async () => {
    if (!boardToken) {
      await loadAuthStatus();
      return;
    }
    setRefreshNotice(null);
    await Promise.all([
      fetchSnapshot(boardToken),
      loadAuthStatus(),
      loadVipPlates(),
      loadVaultArtifacts(),
      loadAuditTrail(),
      loadFingerprints(),
      loadCredentialsVault(),
      loadAutoFixReports(),
    ]);
    setRefreshSignal((n) => n + 1);
    setRefreshNotice(`All Owner systems, telemetry & Private Office synced at ${new Date().toLocaleTimeString()}`);
    window.setTimeout(() => {
      setRefreshNotice(null);
    }, 3500);
  }, [
    boardToken,
    fetchSnapshot,
    loadAuthStatus,
    loadVipPlates,
    loadVaultArtifacts,
    loadAuditTrail,
    loadFingerprints,
    loadCredentialsVault,
    loadAutoFixReports,
  ]);

  useEffect(() => {
    loadAuthStatus();
    checkPlatformFingerprintSupport()
      .then((ok) => setPlatformFpSupported(ok))
      .catch(() => setPlatformFpSupported(false));
  }, [loadAuthStatus]);

  useEffect(() => {
    if (boardToken) {
      loadFingerprints();
      loadVipPlates();
      loadCredentialsVault();
      loadVaultArtifacts();
      loadAutoFixReports();
    } else {
      setFpCredentials([]);
      setFpPermissionToken(null);
      setFpPermissionExpiresAt(null);
      setVipPlates([]);
      setVaultData(null);
      setVaultArtifacts([]);
      setAutoFixReports([]);
      setShowCredentialsSheet(false);
      setTotpSetupData(null);
    }
  }, [boardToken, loadFingerprints, loadVipPlates, loadCredentialsVault, loadVaultArtifacts, loadAutoFixReports]);

  useEffect(() => {
    if (!boardToken || !securityPanelOpen) return;
    loadCredentialsVault();
    const timer = window.setInterval(() => {
      loadCredentialsVault();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [boardToken, securityPanelOpen, loadCredentialsVault]);

  useEffect(() => {
    if (boardToken && activeOwnerModule === 'sha256') {
      loadAuditTrail();
    }
    if (boardToken && activeOwnerModule === 'vip-plates') {
      loadVipPlates();
    }
    if (boardToken && activeOwnerModule === 'vault-archive') {
      loadVaultArtifacts();
    }
  }, [boardToken, activeOwnerModule, loadAuditTrail, loadVipPlates, loadVaultArtifacts]);

  useEffect(() => {
    if (openModuleSignal && openModuleSignal.seq > 0 && boardToken) {
      setActiveOwnerModule(openModuleSignal.module);
      setShowLogoFirstPage(false);
      setSecurityPanelOpen(false);
      setEditingProfile(false);
    }
  }, [openModuleSignal, boardToken]);

  useEffect(() => {
    if (openSha256Signal > 0 && boardToken) {
      setActiveOwnerModule('sha256');
      setShowLogoFirstPage(false);
      setSecurityPanelOpen(false);
      setEditingProfile(false);
    }
  }, [openSha256Signal, boardToken]);

  useEffect(() => {
    if (initialMarketSlug && boardToken) {
      setActiveOwnerModule('market-mall');
      setShowLogoFirstPage(false);
    }
  }, [initialMarketSlug, boardToken]);

  useEffect(() => {
    if (!boardToken || !autoSyncEnabled) return;
    const timer = window.setInterval(() => {
      void fetchSnapshot(boardToken);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [boardToken, autoSyncEnabled, fetchSnapshot]);

  // Connect to Owner-only SSE stream when authenticated
  useEffect(() => {
    if (!boardToken) {
      setStreamConnected(false);
      return;
    }

    const abortController = new AbortController();
    let reconnectTimer: number | undefined;

    const connectStream = async () => {
      try {
        const response = await fetch('/api/activity/stream', {
          headers: { Authorization: `Bearer ${boardToken}` },
          signal: abortController.signal,
        });

        if (response.status === 401) {
          onSetBoardToken(null);
          setStreamConnected(false);
          return;
        }
        if (!response.ok || !response.body) {
          setStreamConnected(false);
          return;
        }

        setStreamConnected(true);
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() ?? '';

          for (const block of blocks) {
            const lines = block.split('\n');
            let eventName = 'message';
            let dataStr = '';
            for (const line of lines) {
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataStr += line.slice(5).trim();
              }
            }
            if (!dataStr) continue;

            try {
              const payload = JSON.parse(dataStr);
              if (eventName === 'snapshot') {
                if ('ownerProfile' in payload) {
                  const profile = (payload.ownerProfile as FounderProfile | null) ?? null;
                  setOwnerProfile(profile);
                  syncProfileForm(profile);
                  if (!profile) setEditingProfile(true);
                }
                if (Array.isArray(payload.sessions)) setSessions(payload.sessions);
                if (Array.isArray(payload.activityEvents)) setEvents(payload.activityEvents);
                if (Array.isArray(payload.cctvFrames)) {
                  setCctvFrames(payload.cctvFrames as CctvActivityFrame[]);
                }
                if (Array.isArray(payload.registeredAccounts)) {
                  setRegisteredAccounts(payload.registeredAccounts as RegisteredAccountSummary[]);
                }
                if (payload.backendTelemetry) {
                  const bt = payload.backendTelemetry as BackendTelemetrySnapshot;
                  setBackendTelemetry(bt);
                  if (bt.securityAlarm) setSecurityAlarm(bt.securityAlarm);
                }
                if (payload.securityAlarm) {
                  setSecurityAlarm(payload.securityAlarm as SecurityAlarmStatus);
                }
              } else if (eventName === 'backend:telemetry') {
                const bt = payload as BackendTelemetrySnapshot;
                setBackendTelemetry(bt);
                if (bt.securityAlarm) setSecurityAlarm(bt.securityAlarm);
              } else if (eventName === 'security:alarm') {
                setSecurityAlarm(payload as SecurityAlarmStatus);
                setRefreshSignal((n) => n + 1);
              } else if (
                eventName === 'security:blocked-update' ||
                eventName === 'security:checkin-update' ||
                eventName === 'security:silent-feedback'
              ) {
                setRefreshSignal((n) => n + 1);
              } else if (eventName === 'session:update') {
                const updated = payload as LoggedInSession;
                setSessions((prev) => {
                  const exists = prev.some((s) => s.id === updated.id);
                  if (exists) {
                    return prev.map((s) => (s.id === updated.id ? updated : s));
                  }
                  return [updated, ...prev].slice(0, 100);
                });
              } else if (eventName === 'activity:new') {
                const newEvt = payload as ActivityEvent;
                setEvents((prev) => {
                  if (prev.some((e) => e.id === newEvt.id)) return prev;
                  return [newEvt, ...prev].slice(0, 120);
                });
                if (
                  newEvt.eventType === 'login' ||
                  newEvt.eventType === 'logout' ||
                  newEvt.eventType === 'revoked' ||
                  newEvt.eventType === 'security' ||
                  newEvt.eventType === 'feedback'
                ) {
                  fetch('/api/owner/directory', {
                    headers: { Authorization: `Bearer ${boardToken}` },
                  })
                    .then((r) => (r.ok ? r.json() : null))
                    .then((dir) => {
                      if (dir && Array.isArray(dir.registeredAccounts)) {
                        setRegisteredAccounts(dir.registeredAccounts as RegisteredAccountSummary[]);
                      }
                    })
                    .catch(() => {});
                }
              } else if (eventName === 'autofix:new') {
                const newReport = payload as AutoFixReportRecord;
                setAutoFixReports((prev) => {
                  if (prev.some((r) => r.id === newReport.id)) return prev;
                  return [newReport, ...prev].slice(0, 150);
                });
              } else if (eventName === 'cctv:frame') {
                const frame = payload as CctvActivityFrame;
                setCctvFrames((prev) => {
                  if (prev.some((f) => f.id === frame.id)) return prev;
                  return [frame, ...prev].slice(0, 200);
                });
              } else if (eventName === 'vault:artifact') {
                const art = payload as PrivateVaultArtifact;
                setVaultArtifacts((prev) => {
                  if (prev.some((a) => a.id === art.id)) return prev;
                  return [art, ...prev].slice(0, 250);
                });
              }
            } catch {
              // Ignore malformed SSE payload
            }
          }
        }
      } catch {
        setStreamConnected(false);
      }

      if (!abortController.signal.aborted) {
        setStreamConnected(false);
        reconnectTimer = window.setTimeout(connectStream, 4000);
      }
    };

    connectStream();

    return () => {
      abortController.abort();
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
    };
  }, [boardToken, onSetBoardToken, syncProfileForm]);

  const hasActiveFpPermission = Boolean(
    fpPermissionToken && (!fpPermissionExpiresAt || fpPermissionExpiresAt > Date.now()),
  );

  const captureFpPermissionFromResponse = useCallback(
    (data: { fpPermissionToken?: unknown; fpPermissionExpiresAt?: unknown } | null | undefined) => {
      if (data && typeof data.fpPermissionToken === 'string' && data.fpPermissionToken) {
        const exp =
          typeof data.fpPermissionExpiresAt === 'number'
            ? data.fpPermissionExpiresAt
            : Date.now() + 15 * 60 * 1000;
        setFpPermissionToken(data.fpPermissionToken);
        setFpPermissionExpiresAt(exp);
        setInMemoryFpPermission(data.fpPermissionToken, exp);
      }
    },
    [],
  );

  const completeOwnerUnlock = useCallback(
    (data: {
      token: string;
      operatorToken?: string;
      fpPermissionToken?: string;
      fpPermissionExpiresAt?: number;
      session?: LoggedInSession;
      ownerProfile?: FounderProfile | null;
      recoveryKey?: string;
    }) => {
      const profile = (data.ownerProfile as FounderProfile | null) ?? null;
      setOwnerProfile(profile);
      syncProfileForm(profile);
      setEditingProfile(!profile);
      setShowLogoFirstPage(false);
      setSecurityPanelOpen(false);
      setActiveOwnerModule('live-feed');
      captureFpPermissionFromResponse(data);
      if (typeof data.recoveryKey === 'string' && data.recoveryKey) {
        setIssuedRecoveryKey(data.recoveryKey);
        setCopiedRecoveryKey(false);
      }
      onSetBoardToken(data.token);
      if (data.operatorToken && data.session) {
        onSyncOperatorSession(data.operatorToken, data.session);
      }
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      setTotpCodeInput('');
      setAuthError(null);
      setEmergencyBannerSuggested(false);
      void fetchSnapshot(data.token);
      void loadAuthStatus();
    },
    [
      captureFpPermissionFromResponse,
      fetchSnapshot,
      loadAuthStatus,
      onSetBoardToken,
      onSyncOperatorSession,
      syncProfileForm,
    ],
  );

  const handleFingerprintLogin = async () => {
    setAuthError(null);
    setAuthSuccessNotice(null);
    setFpLoading(true);
    try {
      const data = await authenticateWithOwnerFingerprint(authEmail.trim(), totpCodeInput.trim());
      setAuthSuccessNotice(`Fingerprint verified (${data.credentialLabel || 'Owner Device'}). Owner Permission armed.`);
      completeOwnerUnlock(data);
    } catch (err) {
      const typed = err as Error & { requires2fa?: boolean };
      if (typed.requires2fa) {
        setAuthStatus((prev) => (prev ? { ...prev, requires2fa: true } : prev));
      }
      setEmergencyBannerSuggested(true);
      setAuthError(typed.message || 'Fingerprint verification failed.');
    } finally {
      setFpLoading(false);
    }
  };

  const handleGrantOwnerPermissionOnce = async () => {
    if (!boardToken) return;
    setCpFeedback(null);
    setFpSensorTestMsg(null);
    setFpLoading(true);
    try {
      const granted = await authorizeFingerprintChange(boardToken);
      captureFpPermissionFromResponse(granted);
      setFpSensorTestMsg({
        type: 'success',
        text: `Owner Permission granted once via "${granted.credentialLabel || 'Owner Fingerprint'}". You can now modify keys & vault settings in this session without repeated scans.`,
      });
    } catch (err) {
      setFpSensorTestMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to confirm Owner Permission.',
      });
    } finally {
      setFpLoading(false);
    }
  };

  const handleRevokeOwnerPermission = async () => {
    if (!boardToken) return;
    await revokeOwnerFingerprintPermission(boardToken, fpPermissionToken);
    setFpPermissionToken(null);
    setFpPermissionExpiresAt(null);
    setInMemoryFpPermission(null, null);
    setFpSensorTestMsg({
      type: 'success',
      text: 'Session Owner Permission cleared. Sensitive actions will ask for a fresh fingerprint scan.',
    });
  };

  const handleEnrollFingerprint = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!boardToken) return;
    setCpFeedback(null);
    setFpSensorTestMsg(null);
    setFpLoading(true);
    try {
      // "Only Me" Owner Lock: ask for Owner Permission ONCE per session if not already granted
      let changeAuthToken: string | undefined;
      let permissionToken = hasActiveFpPermission ? fpPermissionToken || undefined : undefined;
      if (fpCredentials.length > 0 && !permissionToken) {
        const granted = await authorizeFingerprintChange(boardToken);
        changeAuthToken = granted.changeAuthToken;
        permissionToken = granted.fpPermissionToken;
        captureFpPermissionFromResponse(granted);
      }
      const data = await enrollOwnerFingerprint(boardToken, fpLabelInput, {
        attachmentMode: fpAttachmentMode,
        changeAuthToken,
        fpPermissionToken: permissionToken,
      });
      captureFpPermissionFromResponse(data);
      if (Array.isArray(data.credentials)) {
        setFpCredentials(data.credentials);
      } else {
        await loadFingerprints();
      }
      setCpFeedback({
        type: 'success',
        text: 'Hardware fingerprint bound & activated exclusively for your Owner account. Owner Permission granted for this session.',
      });
      await loadAuthStatus();
      await loadCredentialsVault();
      await fetchSnapshot(boardToken);
    } catch (err) {
      setCpFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to register fingerprint.',
      });
    } finally {
      setFpLoading(false);
    }
  };

  const handleReplaceFingerprint = async (credId: string) => {
    if (!boardToken) return;
    setCpFeedback(null);
    setFpSensorTestMsg(null);
    setFpLoading(true);
    try {
      const data = await replaceOwnerFingerprint(
        boardToken,
        credId,
        replaceLabelInput.trim() || fpLabelInput.trim() || 'My New Owner Fingerprint',
        fpAttachmentMode,
        hasActiveFpPermission ? fpPermissionToken : undefined,
      );
      if (typeof data.token === 'string') {
        onSetBoardToken(data.token);
      }
      captureFpPermissionFromResponse(data);
      if (Array.isArray(data.credentials)) {
        setFpCredentials(data.credentials);
      } else {
        await loadFingerprints();
      }
      setReplacingCredId(null);
      setReplaceLabelInput('');
      setCpFeedback({
        type: 'success',
        text: data.message || 'Owner fingerprint replaced & re-activated exclusively for you.',
      });
      await loadAuthStatus();
      await loadCredentialsVault();
      await fetchSnapshot(typeof data.token === 'string' ? data.token : boardToken);
    } catch (err) {
      setCpFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not swap fingerprint.',
      });
    } finally {
      setFpLoading(false);
    }
  };

  const handleToggleFingerprintActivation = async (nextActive: boolean) => {
    if (!boardToken) return;
    setCpFeedback(null);
    setFpSensorTestMsg(null);
    setFpLoading(true);
    try {
      const data = await toggleFingerprintActivation(
        boardToken,
        nextActive,
        hasActiveFpPermission ? fpPermissionToken : undefined,
      );
      captureFpPermissionFromResponse(data);
      setCpFeedback({
        type: 'success',
        text: data.fingerprintGateActive
          ? 'Fingerprint Gate ACTIVATED — Owner biometric protection is armed and Owner Permission is active.'
          : 'Fingerprint Gate PAUSED — Owner sign-in falls back to Emergency Text / Recovery Key until re-activated.',
      });
      await loadAuthStatus();
      await loadCredentialsVault();
      await fetchSnapshot(boardToken);
    } catch (err) {
      setCpFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to change Fingerprint activation status.',
      });
    } finally {
      setFpLoading(false);
    }
  };

  const handleTestFingerprintSensor = async () => {
    if (!boardToken) return;
    setFpSensorTestMsg(null);
    setFpLoading(true);
    try {
      const res = await testOwnerFingerprint(boardToken);
      captureFpPermissionFromResponse(res);
      await loadFingerprints();
      setFpSensorTestMsg({
        type: 'success',
        text: `Verified "${res.label || 'Owner Fingerprint'}" · ${res.useCount || 1} total checks · Owner Permission armed once for this session.`,
      });
      await loadAuthStatus();
    } catch (err) {
      setFpSensorTestMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Sensor verification failed.',
      });
    } finally {
      setFpLoading(false);
    }
  };

  const handleDeleteFingerprint = async (credId: string) => {
    if (!boardToken) return;
    setCpFeedback(null);
    setFpLoading(true);
    try {
      const data = await deleteOwnerFingerprint(
        boardToken,
        credId,
        hasActiveFpPermission ? fpPermissionToken : undefined,
      );
      if (Array.isArray(data.credentials)) setFpCredentials(data.credentials);
      setCpFeedback({ type: 'success', text: 'Fingerprint removed after Owner biometric verification.' });
      await loadAuthStatus();
      await loadCredentialsVault();
    } catch (err) {
      setCpFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to remove fingerprint.',
      });
    } finally {
      setFpLoading(false);
    }
  };

  const handleSaveEmergencyTextBackup = async (e: React.FormEvent, clearCode = false) => {
    e.preventDefault();
    if (!boardToken) return;
    setEmergencyFeedback(null);
    if (!clearCode && emergencyCodeDraft.trim() && emergencyCodeDraft.trim().length < 8) {
      setEmergencyFeedback({ type: 'error', text: 'Emergency Text Code must be at least 8 characters.' });
      return;
    }
    if (!clearCode && emergencyCodeDraft.trim() && emergencyCodeDraft !== emergencyCodeConfirm) {
      setEmergencyFeedback({ type: 'error', text: 'Emergency Text Code and confirmation do not match.' });
      return;
    }
    const canUseFpPermission = Boolean(authStatus?.fingerprintEnabled && hasActiveFpPermission);
    const canScanFpNow = Boolean(authStatus?.fingerprintEnabled && !cpCurrent.trim());
    if (!canUseFpPermission && !canScanFpNow && !cpCurrent.trim()) {
      setEmergencyFeedback({
        type: 'error',
        text: 'Grant Owner Fingerprint Permission once, or enter your current Emergency Text Code below to save changes.',
      });
      return;
    }

    setEmergencySaving(true);
    if (!canUseFpPermission && canScanFpNow) setFpLoading(true);
    try {
      const fingerprintAssertion =
        !canUseFpPermission && canScanFpNow ? await collectFingerprintAssertion(boardToken) : undefined;
      const res = await fetch('/api/auth/emergency-text', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          ...(canUseFpPermission
            ? { fpPermissionToken }
            : fingerprintAssertion
              ? { fingerprintAssertion }
              : { currentPasscode: cpCurrent }),
          emergencyHelpText: emergencyHelpDraft.trim(),
          clearPasscode: clearCode,
          ...(emergencyCodeDraft.trim() && !clearCode ? { newPasscode: emergencyCodeDraft.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not save Emergency Text settings.');
      if (typeof data.token === 'string') {
        onSetBoardToken(data.token);
      }
      captureFpPermissionFromResponse(data);
      setEmergencyCodeDraft('');
      setEmergencyCodeConfirm('');
      setCpCurrent('');
      setEmergencyFeedback({
        type: 'success',
        text: data.message || 'Emergency Text backup updated.',
      });
      await loadAuthStatus();
      await loadCredentialsVault();
      await fetchSnapshot(typeof data.token === 'string' ? data.token : boardToken);
    } catch (err) {
      setEmergencyFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save Emergency Text settings.',
      });
    } finally {
      setEmergencySaving(false);
      setFpLoading(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccessNotice(null);
    const isSetup = Boolean(authStatus?.needsSetup);

    if (isSetup) {
      if (passcodeInput.trim().length < 8) {
        setAuthLoading(false);
        setAuthError('Please create a password of at least 8 characters.');
        return;
      }
      if (passcodeInput.trim() !== confirmPasscodeInput.trim()) {
        setAuthLoading(false);
        setAuthError('Password and Confirm Password do not match.');
        return;
      }
    }

    const effectiveSetupEmail = (
      authEmail.trim() ||
      authStatus?.designatedFounderEmail ||
      'smartforxintelligent@gmail.com'
    )
      .trim()
      .toLowerCase();

    const endpoint = isSetup ? '/api/auth/setup' : '/api/auth/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isSetup
            ? {
                fullName: claimName.trim() || 'BRADFORD NJIRI MUIGAI',
                email: effectiveSetupEmail,
                role: claimRole.trim() || 'C.E.O & Founder',
                organization: claimOrg.trim() || 'SMARTFORX INTELLIGENT COMPANY',
                region: claimRegion.trim() || 'Global',
                phone: claimPhone.trim() || '+254797978503 / +254100990718',
                passcode: passcodeInput.trim(),
              }
            : {
                email: (authEmail.trim() || 'smartforxintelligent@gmail.com').toLowerCase(),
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

      if (isSetup && typeof data.token === 'string') {
        setConfirmPasscodeInput('');
        if (enrollFpOnSetup) {
          setFpLoading(true);
          try {
            const fpRes = await enrollOwnerFingerprint(
              data.token,
              fpLabelInput.trim() || 'Owner Primary Fingerprint',
              { attachmentMode: fpAttachmentMode },
            );
            captureFpPermissionFromResponse(fpRes);
            if (Array.isArray(fpRes.credentials)) {
              setFpCredentials(fpRes.credentials);
            }
            completeOwnerUnlock({
              ...data,
              fpPermissionToken: fpRes.fpPermissionToken,
              fpPermissionExpiresAt: fpRes.fpPermissionExpiresAt,
            });
            setCpFeedback({
              type: 'success',
              text: 'Ownership claimed, password created, and Hardware Fingerprint activated exclusively for you.',
            });
          } catch {
            completeOwnerUnlock(data);
            setCpFeedback({
              type: 'success',
              text: 'Ownership claimed and password created. You can bind your device fingerprint anytime inside Security Settings.',
            });
          } finally {
            setFpLoading(false);
          }
        } else {
          completeOwnerUnlock(data);
        }
        return;
      }

      completeOwnerUnlock(data);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to unlock Private Live Activity.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (forgotMethod === 'old-password' && !forgotOldPasscode.trim()) {
      setAuthError('Please enter your old password.');
      return;
    }
    if (forgotMethod === 'recovery-key' && !forgotRecoveryKey.trim()) {
      setAuthError('Please enter your Sovereign Recovery Key or Emergency Reset Code.');
      return;
    }
    if (forgotNewPasscode.length < 8) {
      setAuthError('New password must be at least 8 characters.');
      return;
    }
    if (forgotNewPasscode !== forgotConfirmPasscode) {
      setAuthError('New password and confirmation password do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: (forgotEmail.trim() || 'smartforxintelligent@gmail.com').toLowerCase(),
          ...(forgotMethod === 'old-password'
            ? { oldPasscode: forgotOldPasscode.trim() }
            : { recoveryKey: forgotRecoveryKey.trim() }),
          newPasscode: forgotNewPasscode,
          confirmNewPasscode: forgotConfirmPasscode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to reset password.');

      setForgotOldPasscode('');
      setForgotRecoveryKey('');
      setForgotNewPasscode('');
      setForgotConfirmPasscode('');
      setAuthMode('login');
      completeOwnerUnlock(data);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken) return;
    setCpFeedback(null);
    if (cpNew.length < 8) {
      setCpFeedback({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (cpNew !== cpConfirm) {
      setCpFeedback({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    setCpLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          currentPasscode: cpCurrent,
          newPasscode: cpNew,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to change password.');
      const nextToken = typeof data.token === 'string' ? data.token : boardToken;
      if (typeof data.token === 'string') {
        onSetBoardToken(data.token);
      }
      if (typeof data.operatorToken === 'string' && data.operatorSession) {
        onSyncOperatorSession(data.operatorToken, data.operatorSession);
      }
      setCpCurrent('');
      setCpNew('');
      setCpConfirm('');
      setCpFeedback({ type: 'success', text: data.message || 'Your password has been changed.' });
      await fetchSnapshot(nextToken);
    } catch (err) {
      setCpFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to change password.',
      });
    } finally {
      setCpLoading(false);
    }
  };

  const handleGenerateRecoveryKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken) return;
    setCpFeedback(null);
    const canUsePermission = Boolean(authStatus?.fingerprintEnabled && hasActiveFpPermission);
    const canUseFingerprint = Boolean(authStatus?.fingerprintEnabled && !rkCurrentPassword.trim());
    if (!canUsePermission && !canUseFingerprint && !rkCurrentPassword.trim()) {
      setCpFeedback({
        type: 'error',
        text: 'Grant Owner Fingerprint Permission once (or enter your current emergency passcode) to issue a Sovereign Recovery Key.',
      });
      return;
    }

    setRkLoading(true);
    if (!canUsePermission && canUseFingerprint) setFpLoading(true);
    try {
      const fingerprintAssertion =
        !canUsePermission && canUseFingerprint ? await collectFingerprintAssertion(boardToken) : undefined;
      const res = await fetch('/api/auth/recovery-key', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify(
          canUsePermission
            ? { fpPermissionToken }
            : fingerprintAssertion
              ? { fingerprintAssertion }
              : { currentPasscode: rkCurrentPassword },
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Unable to generate recovery key.');
      setIssuedRecoveryKey(data.recoveryKey as string);
      setCopiedRecoveryKey(false);
      setRkCurrentPassword('');
      setCpFeedback({
        type: 'success',
        text: 'New Sovereign Recovery Key generated. Copy or download it now for safe keeping.',
      });
      loadAuthStatus();
      await fetchSnapshot(boardToken);
    } catch (err) {
      setCpFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to generate recovery key.',
      });
    } finally {
      setRkLoading(false);
      setFpLoading(false);
    }
  };

  const handleCopyRecoveryKey = async () => {
    if (!issuedRecoveryKey) return;
    const copied = await copyToClipboardSafely(issuedRecoveryKey, {
      title: 'Sovereign Recovery Key (Redacted)',
      format: 'secret-key',
      sourceRoute: 'activity',
      redactedSecret: true,
    });
    if (copied) {
      setCopiedRecoveryKey(true);
      window.setTimeout(() => setCopiedRecoveryKey(false), 2500);
    } else {
      setCpFeedback({
        type: 'error',
        text: 'Clipboard copy was blocked by the browser frame — please download the .txt key or select and copy it manually.',
      });
    }
  };

  const handleDownloadRecoveryKey = () => {
    if (!issuedRecoveryKey) return;
    const content = [
      'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
      'Private Owner Live Activity — Sovereign Recovery Backup Key',
      `Owner: ${ownerProfile?.fullName || 'Account Owner'}`,
      `Email: ${ownerProfile?.email || authEmail || 'Verified Owner'}`,
      `Generated: ${new Date().toISOString()}`,
      '',
      `RECOVERY KEY: ${issuedRecoveryKey}`,
      '',
      'Keep this key private. You can use it in "Forgot Password?" to reset your private password.',
    ].join('\n');
    downloadPrivateFile({
      filename: 'smartforx-owner-recovery-key.txt',
      content,
      mimeType: 'text/plain;charset=utf-8',
      title: 'Sovereign Recovery Backup Key (.txt)',
      format: 'txt',
      sourceRoute: 'activity',
      redactedSecret: true,
    });
  };

  const handleStartAuthenticatorSetup = async () => {
    if (!boardToken) return;
    setTotpActionLoading(true);
    setCpFeedback(null);
    try {
      const canUsePermission = Boolean(authStatus?.fingerprintEnabled && hasActiveFpPermission);
      const canUseFingerprint = Boolean(authStatus?.fingerprintEnabled && !rkCurrentPassword.trim());
      if (!canUsePermission && !canUseFingerprint && !rkCurrentPassword.trim()) {
        throw new Error(
          'Grant Owner Fingerprint Permission once (or enter your emergency passcode in the Sovereign Recovery box) to set up 6-Digit Authenticator.',
        );
      }
      const fingerprintAssertion =
        !canUsePermission && canUseFingerprint ? await collectFingerprintAssertion(boardToken) : undefined;
      const res = await fetch('/api/auth/2fa/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify(
          canUsePermission
            ? { fpPermissionToken }
            : fingerprintAssertion
              ? { fingerprintAssertion }
              : { currentPasscode: rkCurrentPassword },
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not start Authenticator setup.');
      setTotpSetupData({ secret: data.secret, qrDataUrl: data.qrDataUrl });
      setTotpEnableCode('');
    } catch (err) {
      setCpFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to initialize Authenticator setup.',
      });
    } finally {
      setTotpActionLoading(false);
    }
  };

  const handleConfirmEnableAuthenticator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken) return;
    setTotpActionLoading(true);
    setCpFeedback(null);
    try {
      const res = await fetch('/api/auth/2fa/enable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ code: totpEnableCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Invalid 6-digit authenticator code.');
      setTotpSetupData(null);
      setTotpEnableCode('');
      setCpFeedback({ type: 'success', text: data.message || '6-Digit Authenticator protection enabled.' });
      await loadAuthStatus();
      await loadCredentialsVault();
    } catch (err) {
      setCpFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not confirm 6-digit authenticator code.',
      });
    } finally {
      setTotpActionLoading(false);
    }
  };

  const handleDownloadPersonalKeycard = () => {
    const emailLine = vaultData?.email || ownerProfile?.email || 'Configured Owner Email';
    const content = [
      'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
      'PRIVATE OWNER ACCESS KEYCARD (STRICTLY OWNER EYES ONLY)',
      `Owner Name: ${vaultData?.fullName || ownerProfile?.fullName || 'Account Owner'}`,
      `Owner Email: ${emailLine}`,
      `Fingerprint Gate: ${vaultData?.fingerprintGateActive ? 'Activated (Only Me)' : 'Paused'}`,
      `Fingerprint Passkeys: ${vaultData?.fingerprintLabels.length ? vaultData.fingerprintLabels.join(', ') : 'Not Set'}`,
      `Emergency Text Backup: ${vaultData?.hasEmergencyPasscode ? 'Configured' : 'Not Set'}`,
      vaultData?.emergencyHelpText ? `Emergency Help Notice: ${vaultData.emergencyHelpText}` : '',
      `2FA Authenticator: ${vaultData?.totpEnabled ? 'Active (6-Digit Code)' : 'Not Enabled'}`,
      vaultData?.liveTotpCode ? `Live 6-Digit Authenticator Code: ${vaultData.liveTotpCode}` : '',
      issuedRecoveryKey ? `Sovereign Recovery Key: ${issuedRecoveryKey}` : '',
      `Generated At: ${new Date().toISOString()}`,
    ]
      .filter(Boolean)
      .join('\n');
    downloadPrivateFile({
      filename: 'smartforx-private-owner-access-card.txt',
      content,
      mimeType: 'text/plain;charset=utf-8',
      title: 'Private Owner Access Keycard (.txt)',
      format: 'txt',
      sourceRoute: 'activity',
      redactedSecret: true,
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken) return;
    setProfileSaving(true);
    setProfileMessage(null);
    try {
      const res = await fetch('/api/auth/owner-profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          fullName: editFullName.trim(),
          email: editEmail.trim(),
          role: editRole.trim(),
          organization: editOrganization.trim(),
          region: editRegion.trim(),
          phone: editPhone.trim() || undefined,
          bio: editBio.trim() || undefined,
          fpPermissionToken: fpPermissionToken || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update your details.');

      if (data.token) {
        onSetBoardToken(data.token as string);
      }
      if (data.ownerProfile) {
        const updatedProfile = data.ownerProfile as FounderProfile;
        setOwnerProfile(updatedProfile);
        syncProfileForm(updatedProfile);
      }
      if (data.session) {
        onUpdateOperatorSession(data.session as LoggedInSession);
      }
      if (Array.isArray(data.sessions)) setSessions(data.sessions);
      if (Array.isArray(data.activityEvents)) setEvents(data.activityEvents);
      setEditingProfile(false);
      setProfileMessage({
        type: 'success',
        text: 'Your personal details and Private Live Activity identity have been updated.',
      });
      loadAuthStatus();
    } catch (err) {
      setProfileMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save your details.',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    if (!boardToken) return;
    setRevokingId(sessionId);
    setSessionActionError(null);
    setSessionActionNotice(null);
    try {
      const res = await fetch('/api/sessions/revoke', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || 'Unable to revoke session.');
      }
      await fetchSnapshot(boardToken);
    } catch (err) {
      setSessionActionError(err instanceof Error ? err.message : 'Unable to revoke session.');
    } finally {
      setRevokingId(null);
    }
  };

  const handleRemoveSession = async (sessionId: string, label: string) => {
    if (!boardToken) return;
    setRemovingSessionId(sessionId);
    setSessionActionError(null);
    setSessionActionNotice(null);
    try {
      const res = await fetch(`/api/owner/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${boardToken}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || 'Unable to remove session.');
      }
      setSessionActionNotice(`Removed session record for ${label}.`);
      await fetchSnapshot(boardToken);
    } catch (err) {
      setSessionActionError(err instanceof Error ? err.message : 'Unable to remove session.');
    } finally {
      setRemovingSessionId(null);
    }
  };

  const handleRemoveAccount = async (accountId: string, label: string) => {
    if (!boardToken) return;
    setRemovingAccountId(accountId);
    setSessionActionError(null);
    setSessionActionNotice(null);
    try {
      const res = await fetch(`/api/owner/accounts/${encodeURIComponent(accountId)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${boardToken}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || 'Unable to remove account.');
      }
      setRegisteredAccounts((prev) => prev.filter((a) => a.id !== accountId));
      setSessionActionNotice(`Permanently removed client/employee account ${label}.`);
      await fetchSnapshot(boardToken);
    } catch (err) {
      setSessionActionError(err instanceof Error ? err.message : 'Unable to remove account.');
    } finally {
      setRemovingAccountId(null);
    }
  };

  const scopedSessions = useMemo(() => {
    if (feedScope === 'mine') {
      return sessions.filter((s) => Boolean(s.isOwner));
    }
    return sessions;
  }, [sessions, feedScope]);

  const scopedEvents = useMemo(() => {
    if (feedScope === 'mine') {
      return events.filter((e) => Boolean(e.isOwner));
    }
    return events;
  }, [events, feedScope]);

  const counts = useMemo(() => {
    const online = scopedSessions.filter((s) => s.status === 'online').length;
    const idle = scopedSessions.filter((s) => s.status === 'idle').length;
    const ended = scopedSessions.filter((s) => s.status === 'signed_out' || s.status === 'revoked').length;
    return { online, idle, ended, totalEvents: scopedEvents.length };
  }, [scopedSessions, scopedEvents]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedSessions.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q) ||
        s.currentTask.toLowerCase().includes(q) ||
        s.deviceLabel.toLowerCase().includes(q) ||
        s.region.toLowerCase().includes(q)
      );
    });
  }, [scopedSessions, statusFilter, searchQuery]);

  const selectedSession = useMemo(
    () => scopedSessions.find((s) => s.id === selectedSessionId) ?? null,
    [scopedSessions, selectedSessionId],
  );

  const visibleEvents = useMemo(() => {
    const bySession = selectedSessionId
      ? scopedEvents.filter((e) => e.sessionId === selectedSessionId)
      : scopedEvents;
    if (eventFilter === 'all') return bySession;
    return bySession.filter((e) => {
      if (eventFilter === 'security') return e.eventType === 'security' || e.eventType === 'revoked';
      if (eventFilter === 'session') {
        return e.eventType === 'login' || e.eventType === 'logout' || e.eventType === 'navigate' || e.eventType === 'revoked';
      }
      if (eventFilter === 'ai') {
        return (
          e.eventType === 'prediction' ||
          e.eventType === 'conflict' ||
          e.eventType === 'scenario' ||
          e.eventType === 'workflow' ||
          e.eventType === 'forensics' ||
          e.eventType === 'case_study' ||
          e.eventType === 'chat' ||
          e.eventType === 'research'
        );
      }
      if (eventFilter === 'hospital') {
        return e.eventType === 'hospital' || e.route === 'hospital-ops';
      }
      if (eventFilter === 'church') {
        return e.eventType === 'church' || e.route === 'church-activities';
      }
      if (eventFilter === 'broadcast') {
        return e.eventType === 'broadcast' || e.route === 'broadcast';
      }
      if (eventFilter === 'band') {
        return e.eventType === 'band' || e.route === 'band-music';
      }
      if (eventFilter === 'studio') {
        return e.eventType === 'studio';
      }
      if (eventFilter === 'support') {
        return e.eventType === 'support';
      }
      if (eventFilter === 'autofix') {
        return e.eventType === 'autofix' || e.eventType === 'feedback';
      }
      if (eventFilter === 'community') {
        return e.eventType === 'community';
      }
      if (eventFilter === 'legal') {
        return e.eventType === 'legal';
      }
      if (eventFilter === 'commerce') {
        return (
          e.route === 'market-mall' ||
          e.eventType === 'mall' ||
          e.eventType === 'module' ||
          e.eventType === 'lead' ||
          e.eventType === 'partner' ||
          e.eventType === 'endorsement' ||
          e.eventType === 'vip' ||
          e.eventType === 'export'
        );
      }
      return true;
    });
  }, [scopedEvents, selectedSessionId, eventFilter]);

  const handleExportActivityCsv = () => {
    downloadCsvFile(
      'smartforx-private-live-activity.csv',
      ['Timestamp', 'User', 'Role', 'Email', 'EventType', 'Route', 'Summary', 'Detail'],
      visibleEvents.map((e) => [
        e.timestamp,
        e.userName,
        e.userRole,
        e.userEmail,
        e.eventType,
        e.route,
        e.summary,
        e.detail,
      ]),
    );
  };

  const handleExportActivityBriefing = () => {
    downloadExecutiveBriefingHtml({
      title: 'SMARTFORX Private Owner Live Activity Report',
      organization: ownerProfile?.organization || 'SMARTFORX INTELLIGENT',
      subtitle: `Owner: ${ownerProfile?.fullName || 'Verified Owner'} · ${visibleEvents.length} events · ${new Date().toLocaleString()}`,
      metrics: [
        { label: 'Online Sessions', value: String(counts.online) },
        { label: 'Idle Sessions', value: String(counts.idle) },
        { label: 'Events Exported', value: String(visibleEvents.length) },
      ],
      sections: [
        {
          heading: 'Active Sessions Snapshot',
          body:
            filteredSessions.length > 0
              ? filteredSessions
                  .map((s) => `${s.name} (${s.role}) · ${s.status.toUpperCase()} · #${s.currentRoute} — ${s.currentTask}`)
                  .join('\n')
              : 'No matching sessions.',
        },
        {
          heading: 'Recorded Live Activity Ledger',
          body:
            visibleEvents.length > 0
              ? visibleEvents
                  .slice(0, 60)
                  .map(
                    (e) =>
                      `[${new Date(e.timestamp).toLocaleTimeString()}] ${e.userName} (#${e.route}) — ${e.summary}: ${e.detail}`,
                  )
                  .join('\n')
              : 'No events matched filter.',
        },
      ],
      filename: 'SMARTFORX-Owner-Live-Activity.html',
    });
  };

  const ownerDisplayName = ownerProfile?.fullName || 'Owner Profile Setup Required';
  const activeModuleIdx = Math.max(
    0,
    OWNER_MODULES.findIndex((m) => m.id === activeOwnerModule),
  );

  const selectOwnerModule = (mod: OwnerModuleId) => {
    setActiveOwnerModule(mod);
    setSecurityPanelOpen(false);
    setEditingProfile(false);
  };

  const pendingPlatesCount = useMemo(
    () =>
      vipPlates.filter(
        (o) =>
          o.approvalStatus === 'Pending C.E.O The Founder Approval' ||
          o.status === 'Awaiting C.E.O The Founder Approval',
      ).length,
    [vipPlates],
  );

  const activityBreakdown = useMemo(() => {
    const commerceCount = scopedEvents.filter(
      (e) =>
        e.route === 'market-mall' ||
        e.eventType === 'mall' ||
        e.eventType === 'module' ||
        e.eventType === 'lead' ||
        e.eventType === 'partner' ||
        e.eventType === 'endorsement' ||
        e.eventType === 'vip' ||
        e.eventType === 'export',
    ).length;
    const hospitalCount = scopedEvents.filter(
      (e) => e.eventType === 'hospital' || e.route === 'hospital-ops',
    ).length;
    const churchCount = scopedEvents.filter(
      (e) => e.eventType === 'church' || e.route === 'church-activities',
    ).length;
    const broadcastCount = scopedEvents.filter(
      (e) => e.eventType === 'broadcast' || e.route === 'broadcast',
    ).length;
    const bandCount = scopedEvents.filter(
      (e) => e.eventType === 'band' || e.route === 'band-music',
    ).length;
    const securityCount = scopedEvents.filter(
      (e) => e.eventType === 'security' || e.eventType === 'revoked',
    ).length;
    const aiCount = scopedEvents.filter(
      (e) =>
        e.eventType === 'prediction' ||
        e.eventType === 'conflict' ||
        e.eventType === 'scenario' ||
        e.eventType === 'workflow' ||
        e.eventType === 'forensics' ||
        e.eventType === 'case_study' ||
        e.eventType === 'chat' ||
        e.eventType === 'research',
    ).length;
    const studioGearCount = scopedEvents.filter((e) => e.eventType === 'studio').length;
    const supportCareCount = scopedEvents.filter(
      (e) => e.eventType === 'support' || e.eventType === 'community' || e.eventType === 'legal',
    ).length;
    const autoFixCount = scopedEvents.filter((e) => e.eventType === 'autofix').length;
    const sessionCount = scopedEvents.filter(
      (e) =>
        e.eventType === 'login' ||
        e.eventType === 'logout' ||
        e.eventType === 'navigate' ||
        e.eventType === 'revoked',
    ).length;
    const total = Math.max(
      1,
      commerceCount +
        hospitalCount +
        churchCount +
        broadcastCount +
        bandCount +
        studioGearCount +
        supportCareCount +
        autoFixCount +
        securityCount +
        aiCount +
        sessionCount,
    );
    return {
      total,
      buckets: [
        { id: 'commerce' as const, label: 'Mall & Commerce', count: commerceCount, pct: Math.round((commerceCount / total) * 100) },
        { id: 'hospital' as const, label: 'Hospital Wards & Triage', count: hospitalCount, pct: Math.round((hospitalCount / total) * 100) },
        { id: 'church' as const, label: 'Church & Sanctuary', count: churchCount, pct: Math.round((churchCount / total) * 100) },
        { id: 'broadcast' as const, label: 'Broadcast Studio 5K', count: broadcastCount, pct: Math.round((broadcastCount / total) * 100) },
        { id: 'band' as const, label: 'Band Studio & Bookings', count: bandCount, pct: Math.round((bandCount / total) * 100) },
        { id: 'studio' as const, label: 'Studio Rigs & Recordings', count: studioGearCount, pct: Math.round((studioGearCount / total) * 100) },
        { id: 'support' as const, label: 'Customer Care Desk', count: supportCareCount, pct: Math.round((supportCareCount / total) * 100) },
        { id: 'autofix' as const, label: 'Auto-Fix & Feedback', count: autoFixCount, pct: Math.round((autoFixCount / total) * 100) },
        { id: 'security' as const, label: 'Security & Access', count: securityCount, pct: Math.round((securityCount / total) * 100) },
        { id: 'ai' as const, label: 'AI & Risk Runs', count: aiCount, pct: Math.round((aiCount / total) * 100) },
        { id: 'session' as const, label: 'Sessions & Routes', count: sessionCount, pct: Math.round((sessionCount / total) * 100) },
      ],
    };
  }, [scopedEvents]);

  const velocitySeries = useMemo(() => {
    const slots = [0, 0, 0, 0, 0, 0, 0, 0];
    if (scopedEvents.length === 0) return [1, 2, 1, 3, 2, 4, 3, 2];
    scopedEvents.slice(0, 40).forEach((_, idx) => {
      const slotIdx = Math.min(7, Math.floor((idx / 40) * 8));
      slots[7 - slotIdx] += 1;
    });
    return slots;
  }, [scopedEvents]);

  const handleRecordExecutiveDirective = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardToken || !directiveText.trim()) return;
    setDirectiveSaving(true);
    setDirectiveFeedback(null);
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify({
          action: 'C.E.O Executive Directive',
          actor: ownerProfile?.fullName || 'Verified Owner',
          category: directiveCategory,
          detail: directiveText.trim(),
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error((errData as { error?: string }).error || 'Unable to log executive directive.');
      }
      setDirectiveText('');
      setDirectiveFeedback({
        type: 'success',
        text: 'Private C.E.O directive sealed to the owner audit ledger and activity stream.',
      });
      loadAuditTrail();
      await fetchSnapshot(boardToken);
    } catch (err) {
      setDirectiveFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save executive directive.',
      });
    } finally {
      setDirectiveSaving(false);
    }
  };

  const activeModuleVisual = OWNER_MODULE_VISUALS[activeOwnerModule];

  const renderModuleIcon = (id: OwnerModuleId) => {
    switch (id) {
      case 'live-feed':
        return <Activity className="h-3.5 w-3.5" />;
      case 'media-vault':
        return <Video className="h-3.5 w-3.5" />;
      case 'site-editor':
        return <Edit3 className="h-3.5 w-3.5" />;
      case 'private-office':
        return <Crown className="h-3.5 w-3.5" />;
      case 'intrusion-defense':
        return <ShieldAlert className="h-3.5 w-3.5" />;
      case 'backend-monitor':
        return <Server className="h-3.5 w-3.5" />;
      case 'global-finance-lang':
        return <Wallet className="h-3.5 w-3.5" />;
      case 'hospital-ops':
        return <Hospital className="h-3.5 w-3.5" />;
      case 'church-activities':
        return <Church className="h-3.5 w-3.5" />;
      case 'vip-plates':
        return <Crown className="h-3.5 w-3.5" />;
      case 'global-holidays':
        return <Globe className="h-3.5 w-3.5" />;
      case 'sha256':
        return <ShieldCheck className="h-3.5 w-3.5" />;
      case 'predictive-csv':
        return <FileSpreadsheet className="h-3.5 w-3.5" />;
      case 'forensic-scanner':
        return <FileSearch className="h-3.5 w-3.5" />;
      case 'conflict-zopa':
        return <Scale className="h-3.5 w-3.5" />;
      case 'building-floors':
        return <Building2 className="h-3.5 w-3.5" />;
      case 'market-mall':
        return <Store className="h-3.5 w-3.5" />;
      case 'mall-flyers':
        return <Sparkles className="h-3.5 w-3.5" />;
      case 'gaming-monitor':
        return <Gamepad2 className="h-3.5 w-3.5" />;
      case 'broadcast-studio':
        return <Radio className="h-3.5 w-3.5" />;
      case 'band-studio':
        return <Music2 className="h-3.5 w-3.5" />;
      case 'vault-archive':
        return <Archive className="h-3.5 w-3.5" />;
      case 'partner-tier':
        return <Handshake className="h-3.5 w-3.5" />;
      case 'customer-care':
        return <MessageSquare className="h-3.5 w-3.5" />;
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-white/[0.08] pb-6 md:flex-row md:items-end">
        <div className="flex items-start gap-4">
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            <SmartforxLogo size={46} tone="gold" decorative />
            {boardToken && (
              <button
                type="button"
                onClick={() => openLogoCustomizerModal()}
                title="Private Owner Only: Edit Logo Image & Animations"
                className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-0.5 text-[10px] font-semibold text-[#FCD34D] transition-colors hover:bg-[#D4AF37] hover:text-[#06070B] whitespace-nowrap"
              >
                <Sparkles className="h-2.5 w-2.5" />
                <span>Logo &amp; Anim</span>
              </button>
            )}
          </div>
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
              <Lock className="h-3.5 w-3.5" />
              <span>
                {boardToken
                  ? `Private Owner Feed · Hidden From Public View`
                  : 'Restricted Owner Console · Hidden From Public View'}
              </span>
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-bold tracking-[-0.025em] text-[#FAFAFA] sm:text-4xl">
              {boardToken ? `${ownerDisplayName} · Live Activity` : 'Private Owner Live Activity'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#94A3B8]">
              {boardToken
                ? `Exclusive activity stream for ${ownerProfile?.fullName || 'the verified owner'} (${ownerProfile?.email || 'private session'}). Only you can view, edit, or manage these details.`
                : 'This private command feed is hidden from regular users and unlocked exclusively by your Hardware Fingerprint (with Emergency Text fallback).'}
            </p>
          </div>
        </div>

        {boardToken && (
          <div className="flex flex-wrap items-center gap-3">
            <SecurityStatusBeacon
              alarm={securityAlarm}
              boardToken={boardToken}
              compactHeaderOnly
              onOpenIntrusionRadar={() => {
                setActiveOwnerModule('intrusion-defense');
                setShowLogoFirstPage(false);
              }}
            />

            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium ${
                streamConnected
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              <span>{streamConnected ? 'Private Stream Active' : 'Connecting Stream'}</span>
            </span>

            {backendTelemetry && (
              <button
                type="button"
                onClick={() => {
                  setActiveOwnerModule('backend-monitor');
                  setShowLogoFirstPage(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#111114] px-3 py-2 font-mono text-[11px] text-[#D4D4D8] hover:border-[#D4AF37] tabular-nums whitespace-nowrap"
              >
                <Server className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>
                  Backend: {backendTelemetry.requests.avgLatencyMs}ms · {backendTelemetry.memory.heapUsedMb}MB
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLogoFirstPage((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                showLogoFirstPage
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                  : 'border-[#D4AF37]/45 bg-[#D4AF37]/10 text-[#D4AF37] hover:bg-[#D4AF37]/20'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{showLogoFirstPage ? 'Hide Logo Cover' : 'Logo First Page'}</span>
            </button>

            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 bg-[#D4AF37]/15 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>Owner Command (⌘K)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setShowLogoFirstPage(false);
                selectOwnerModule('global-finance-lang');
                window.setTimeout(() => {
                  document.getElementById('owner-amount-adjuster')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 120);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeOwnerModule === 'global-finance-lang'
                  ? 'border-emerald-400 bg-emerald-400 text-[#09090B]'
                  : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>Adjust Amounts &amp; Bank</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setProfileMessage(null);
                setSecurityPanelOpen(false);
                setShowLogoFirstPage(false);
                setActiveOwnerModule('live-feed');
                setEditingProfile((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/20"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>{editingProfile ? 'Close Details Editor' : 'Edit My Details'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCpFeedback(null);
                setEditingProfile(false);
                setShowLogoFirstPage(false);
                setSecurityPanelOpen((prev) => !prev);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                securityPanelOpen
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                  : 'border-white/15 bg-[#111114] text-[#FAFAFA] hover:border-[#D4AF37]'
              }`}
            >
              <Fingerprint className="h-3.5 w-3.5" />
              <span>Fingerprint &amp; Emergency Vault</span>
            </button>

            {activeOwnerModule === 'live-feed' && !showLogoFirstPage && (
              <>
                <button
                  type="button"
                  onClick={handleExportActivityCsv}
                  disabled={visibleEvents.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>Export CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportActivityBriefing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Briefing</span>
                </button>
              </>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleFullRefresh()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/45 bg-[#14192B] px-3 py-2 text-xs font-semibold text-sky-200 hover:border-amber-400 hover:text-amber-300 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Refreshing...' : 'Refresh All'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                fetch('/api/auth/logout', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${boardToken}`,
                  },
                  body: JSON.stringify({ fpPermissionToken }),
                }).catch(() => {});
                onSetBoardToken(null);
                setFpPermissionToken(null);
                setFpPermissionExpiresAt(null);
                setOwnerProfile(null);
                setSessions([]);
                setEvents([]);
                setBackendTelemetry(null);
                setShowLogoFirstPage(true);
                setIssuedRecoveryKey(null);
                setSecurityPanelOpen(false);
                setActiveOwnerModule('live-feed');
                setEditingProfile(false);
                setProfileMessage(null);
                setCpFeedback(null);
                setSelectedSessionId(null);
                setAuthError(null);
                setSessionActionError(null);
              }}
              className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              Lock Monitor
            </button>
          </div>
        )}
      </div>

      {refreshNotice && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-4 py-2.5 text-xs font-medium text-emerald-100">
          <span>{refreshNotice}</span>
          <button
            type="button"
            onClick={() => setRefreshNotice(null)}
            className="text-emerald-200 underline hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {boardToken && !showLogoFirstPage && activeOwnerModule !== 'intrusion-defense' && (
        <SecurityStatusBeacon
          alarm={securityAlarm}
          boardToken={boardToken}
          onAcknowledgeSuccess={(updated) => setSecurityAlarm(updated)}
          onOpenIntrusionRadar={() => {
            setActiveOwnerModule('intrusion-defense');
            setShowLogoFirstPage(false);
          }}
        />
      )}

      {boardToken && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs"
        >
          <div className="flex flex-wrap items-center gap-3 text-emerald-100">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>User Safety &amp; Production Layer Active</span>
            </span>
            <span className="text-emerald-200/80">
              Universal Biometric Lock · 24/7 Sanitized AI Guardrails · HTTPS Link Verification · Custom Domain Ready
            </span>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('demo')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1.5 font-semibold text-[#09090B] transition-colors hover:bg-emerald-300 whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Open Final Launch Console</span>
            </button>
          )}
        </motion.div>
      )}

      {showLogoFirstPage ? (
        <OwnerLogoFirstPage
          isAuthenticated={Boolean(boardToken)}
          ownerDisplayName={ownerDisplayName}
          onEnterWorkspace={() => setShowLogoFirstPage(false)}
          onEnterBackendMonitor={
            boardToken
              ? () => {
                  setActiveOwnerModule('backend-monitor');
                  setShowLogoFirstPage(false);
                }
              : undefined
          }
        />
      ) : !boardToken ? (
        <div className="mx-auto max-w-lg rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-7">
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              onClick={() => setShowLogoFirstPage(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#09090B] px-3 py-1.5 text-[11px] font-medium text-[#D4AF37] hover:bg-[#D4AF37]/15"
            >
              <Sparkles className="h-3 w-3" />
              <span>View Animated Logo First Page</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#D4AF37]">
              <ShieldCheck className="h-4 w-4" />
              <span>OWNER-ONLY ACCESS GATE · ACCESS &amp; ONLY ME</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {!authStatus?.needsSetup && (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  <Lock className="h-2.5 w-2.5" />
                  <span>SOLE OWNERSHIP LOCKED</span>
                </span>
              )}
              {authStatus?.ownerHint && (
                <span className="rounded border border-white/10 bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
                  {authStatus.ownerHint}
                </span>
              )}
            </div>
          </div>

          {authMode === 'forgot' && !authStatus?.needsSetup ? (
            <>
              <h2 className="mt-2 font-display text-xl font-bold text-[#FAFAFA]">
                Forgot Password · Update &amp; Unlock
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                {authStatus?.source === 'env'
                  ? 'Your password is set via BOARD_PASSCODE in Settings → Secrets. Update BOARD_PASSCODE in Settings → Secrets to change it.'
                  : 'Enter your old password, choose your new password, and confirm it below to immediately unlock Private Owner Live Activity.'}
              </p>

              {/* Reset Method Switcher */}
              <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-lg border border-white/10 bg-[#09090B] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMethod('old-password');
                    setAuthError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                    forgotMethod === 'old-password'
                      ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5 shrink-0" />
                  <span>Old Password</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMethod('recovery-key');
                    setAuthError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                    forgotMethod === 'recovery-key'
                      ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>Recovery Key</span>
                </button>
              </div>

              <form onSubmit={handleForgotPasswordSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="forgot-email" className="block text-xs font-medium text-[#A1A1AA]">
                    Owner Email Address
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#D4AF37]" />
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="smartforxintelligent@gmail.com"
                      className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2.5 pl-9 pr-3 font-mono text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                {forgotMethod === 'old-password' ? (
                  <div>
                    <label htmlFor="forgot-old-pass" className="block text-xs font-medium text-[#A1A1AA]">
                      Old Password
                    </label>
                    <div className="relative mt-1.5">
                      <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#71717A]" />
                      <input
                        id="forgot-old-pass"
                        type={showForgotPasscode ? 'text' : 'password'}
                        required
                        value={forgotOldPasscode}
                        onChange={(e) => setForgotOldPasscode(e.target.value)}
                        placeholder="Enter your old password"
                        className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2.5 pl-9 pr-10 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showForgotPasscode ? 'Hide passwords' : 'Show passwords'}
                        onClick={() => setShowForgotPasscode((prev) => !prev)}
                        className="absolute right-2.5 top-2.5 rounded p-1 text-[#71717A] hover:text-[#FAFAFA]"
                      >
                        {showForgotPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="forgot-recovery-key" className="block text-xs font-medium text-[#A1A1AA]">
                      Sovereign Recovery Key or Emergency Reset Code
                    </label>
                    <div className="relative mt-1.5">
                      <RotateCcw className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#71717A]" />
                      <input
                        id="forgot-recovery-key"
                        type="text"
                        required
                        value={forgotRecoveryKey}
                        onChange={(e) => setForgotRecoveryKey(e.target.value)}
                        placeholder="SFX-XXXX-XXXX-XXXX-XXXX"
                        className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2.5 pl-9 pr-3 font-mono text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="forgot-new-pass" className="block text-xs font-medium text-[#A1A1AA]">
                      New Password (min 8 chars)
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="forgot-new-pass"
                        type={showForgotPasscode ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={forgotNewPasscode}
                        onChange={(e) => setForgotNewPasscode(e.target.value)}
                        placeholder="Create new password"
                        className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2.5 pl-3 pr-9 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showForgotPasscode ? 'Hide password' : 'Show password'}
                        onClick={() => setShowForgotPasscode((prev) => !prev)}
                        className="absolute right-2.5 top-2.5 rounded p-1 text-[#71717A] hover:text-[#FAFAFA]"
                      >
                        {showForgotPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="forgot-confirm-pass" className="block text-xs font-medium text-[#A1A1AA]">
                      Confirm New Password
                    </label>
                    <input
                      id="forgot-confirm-pass"
                      type={showForgotPasscode ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={forgotConfirmPasscode}
                      onChange={(e) => setForgotConfirmPasscode(e.target.value)}
                      placeholder="Re-enter new password"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                {forgotNewPasscode.length > 0 && forgotConfirmPasscode.length > 0 && (
                  <p
                    className={`text-xs font-medium ${
                      forgotNewPasscode === forgotConfirmPasscode ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {forgotNewPasscode === forgotConfirmPasscode
                      ? 'New password and confirmation match.'
                      : 'Passwords do not match yet.'}
                  </p>
                )}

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
                  {authLoading ? 'Updating Password...' : 'Update Password & Access Live Activity'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setAuthMode('login');
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Owner Sign-In</span>
                </button>
              </form>
            </>
          ) : authStatus?.needsSetup ? (
            <>
              <h2 className="mt-2 font-display text-xl font-bold text-[#FAFAFA] [text-wrap:balance]">
                Claim Sole Ownership · Create Your Password
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                Your Founder &amp; C.E.O details are already filled in below and locked exclusively to your email. Create and confirm your private password to unlock <strong className="text-[#FAFAFA]">Private Owner Live Activity</strong>.
              </p>

              <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
                {/* Pre-Filled Founder Profile Summary */}
                <div className="rounded-xl border border-[#D4AF37]/35 bg-[#09090B] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Verified Founder Profile (Pre-Filled)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditSetupDetails((prev) => !prev)}
                      className="text-[11px] font-medium text-[#A1A1AA] hover:text-[#D4AF37] hover:underline"
                    >
                      {editSetupDetails ? 'Hide Fields' : 'Edit Details'}
                    </button>
                  </div>

                  {!editSetupDetails ? (
                    <div className="grid gap-2 text-xs sm:grid-cols-2">
                      <div>
                        <p className="text-[10px] text-[#71717A]">Full Name</p>
                        <p className="font-semibold text-[#FAFAFA]">{claimName}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#71717A]">Title / Role</p>
                        <p className="font-semibold text-[#FAFAFA]">{claimRole}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#71717A]">Organization</p>
                        <p className="font-semibold text-[#FAFAFA]">{claimOrg}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#71717A]">Region / Hub</p>
                        <p className="font-semibold text-[#FAFAFA]">{claimRegion}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#71717A]">Phone Number</p>
                        <p className="font-mono text-[#FAFAFA]">{claimPhone}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#71717A]">Designated Email Lock</p>
                        <p className="font-mono font-semibold text-emerald-300">{authEmail}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div>
                        <label htmlFor="claim-full-name" className="block text-xs font-medium text-[#A1A1AA]">
                          Your Full Name
                        </label>
                        <input
                          id="claim-full-name"
                          type="text"
                          required
                          minLength={2}
                          value={claimName}
                          onChange={(e) => setClaimName(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="claim-role" className="block text-xs font-medium text-[#A1A1AA]">
                            Title / Role
                          </label>
                          <input
                            id="claim-role"
                            type="text"
                            value={claimRole}
                            onChange={(e) => setClaimRole(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="claim-org" className="block text-xs font-medium text-[#A1A1AA]">
                            Organization
                          </label>
                          <input
                            id="claim-org"
                            type="text"
                            value={claimOrg}
                            onChange={(e) => setClaimOrg(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="claim-region" className="block text-xs font-medium text-[#A1A1AA]">
                            Region / Hub
                          </label>
                          <input
                            id="claim-region"
                            type="text"
                            value={claimRegion}
                            onChange={(e) => setClaimRegion(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="claim-phone" className="block text-xs font-medium text-[#A1A1AA]">
                            Phone Number
                          </label>
                          <input
                            id="claim-phone"
                            type="tel"
                            value={claimPhone}
                            onChange={(e) => setClaimPhone(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="monitor-email" className="block text-xs font-medium text-[#A1A1AA]">
                          Designated Founder Email (Locked)
                        </label>
                        <input
                          id="monitor-email"
                          type="email"
                          readOnly
                          value={authEmail}
                          className="mt-1 w-full rounded-lg border border-[#D4AF37]/45 bg-[#111114] px-3 py-2 font-mono text-sm font-semibold text-[#FAFAFA] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Create New Password & Confirm Password */}
                <div className="space-y-3 rounded-xl border border-white/15 bg-[#09090B] p-4">
                  <div>
                    <label htmlFor="monitor-passcode" className="block text-xs font-medium text-[#FAFAFA]">
                      Create New Password (min 8 characters)
                    </label>
                    <div className="relative mt-1.5">
                      <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#D4AF37]" />
                      <input
                        id="monitor-passcode"
                        type={showPasscode ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={passcodeInput}
                        onChange={(e) => setPasscodeInput(e.target.value)}
                        placeholder="Create your private owner password"
                        className="w-full rounded-lg border border-white/15 bg-[#111114] py-2.5 pl-9 pr-10 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showPasscode ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPasscode((prev) => !prev)}
                        className="absolute right-2.5 top-2.5 rounded p-1 text-[#71717A] hover:text-[#FAFAFA]"
                      >
                        {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="monitor-confirm-passcode" className="block text-xs font-medium text-[#FAFAFA]">
                      Confirm Your New Password
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#71717A]" />
                      <input
                        id="monitor-confirm-passcode"
                        type={showPasscode ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={confirmPasscodeInput}
                        onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                        placeholder="Re-enter your password to confirm"
                        className="w-full rounded-lg border border-white/15 bg-[#111114] py-2.5 pl-9 pr-10 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  </div>

                  {passcodeInput.trim().length > 0 && confirmPasscodeInput.trim().length > 0 && (
                    <div
                      className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                        passcodeInput.trim() === confirmPasscodeInput.trim() && passcodeInput.trim().length >= 8
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : passcodeInput.trim() === confirmPasscodeInput.trim()
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                            : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                      }`}
                    >
                      {passcodeInput.trim() === confirmPasscodeInput.trim()
                        ? passcodeInput.trim().length >= 8
                          ? 'Passwords match! Click "Access Private Owner Live Activity Now" below (or press Enter) to open your private dashboard.'
                          : 'Passwords match — please use at least 8 characters.'
                        : 'Passwords do not match yet.'}
                    </div>
                  )}

                  <label className="flex cursor-pointer items-center gap-2 pt-1 text-[11px] text-[#A1A1AA]">
                    <input
                      type="checkbox"
                      checked={enrollFpOnSetup}
                      onChange={(e) => setEnrollFpOnSetup(e.target.checked)}
                      className="rounded border-white/20 bg-[#111114] accent-[#D4AF37]"
                    />
                    <span>Also scan device Hardware Fingerprint immediately (optional)</span>
                  </label>
                </div>

                {authSuccessNotice && (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                    {authSuccessNotice}
                  </div>
                )}

                {authError && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200 space-y-2">
                    <p>{authError}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authLoading || fpLoading}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition-colors disabled:opacity-60 ${
                    passcodeInput.trim().length >= 8 && passcodeInput.trim() === confirmPasscodeInput.trim()
                      ? 'bg-emerald-400 text-[#09090B] hover:bg-emerald-300'
                      : 'bg-[#D4AF37] text-[#09090B] hover:bg-[#E0BE4A]'
                  }`}
                >
                  <Lock className="h-4 w-4" />
                  <span>
                    {authLoading || fpLoading
                      ? 'Saving Password & Opening Live Activity...'
                      : passcodeInput.trim().length >= 8 && passcodeInput.trim() === confirmPasscodeInput.trim()
                        ? 'Access Private Owner Live Activity Now'
                        : 'Create Password & Access Private Live Activity'}
                  </span>
                </button>
              </form>
            </>
          ) : (
            <>
              <h2 className="mt-2 font-display text-xl font-bold text-[#FAFAFA] [text-wrap:balance]">
                Owner Sign-In · Private Live Activity
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                Locked exclusively to <strong className="font-mono text-[#FAFAFA]">smartforxintelligent@gmail.com</strong>. Enter your private password (or use Hardware Fingerprint if enrolled) to enter Private Owner Live Activity.
              </p>

              {/* Sign-In Mode Tabs: Password Sign-In | Fingerprint Gate */}
              <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-lg border border-white/10 bg-[#09090B] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setSignInMethod('emergency-text');
                    setAuthError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                    signInMethod === 'emergency-text'
                      ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5 shrink-0" />
                  <span>Password Sign-In</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSignInMethod('fingerprint');
                    setAuthError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                    signInMethod === 'fingerprint'
                      ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <Fingerprint className="h-3.5 w-3.5 shrink-0" />
                  <span>Fingerprint Gate</span>
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {authStatus?.requires2fa && (
                  <div>
                    <label htmlFor="monitor-totp" className="block text-xs font-medium text-[#D4AF37]">
                      6-Digit Authenticator Code (2FA Active)
                    </label>
                    <input
                      id="monitor-totp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={totpCodeInput}
                      onChange={(e) => setTotpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="mt-1.5 w-full rounded-lg border border-[#D4AF37]/45 bg-[#09090B] px-3 py-2.5 font-mono text-sm tracking-[0.25em] text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                )}

                {signInMethod === 'fingerprint' ? (
                  <div className="space-y-3.5 rounded-xl border border-[#D4AF37]/35 bg-[#09090B] p-4 text-center">
                    <OwnerAuthAnimatedVisual
                      mode="fingerprint"
                      isScanning={fpLoading}
                      isSuccess={false}
                      headline="Owner-Only Fingerprint Enclave"
                      statusLabel={
                        fpLoading
                          ? 'Scanning Print'
                          : !authStatus?.fingerprintEnabled
                            ? 'Not Bound'
                            : authStatus.fingerprintGateActive
                              ? `${authStatus.fingerprintCount} Active`
                              : 'Gate Paused'
                      }
                    />
                    <div>
                      <p className="font-display text-sm font-semibold text-[#FAFAFA]">
                        Hardware Biometric Verification
                      </p>
                      <p className="mt-1 text-xs text-[#A1A1AA]">
                        {!authStatus?.fingerprintEnabled
                          ? 'No hardware fingerprint bound yet. Use Password Sign-In to unlock and optionally bind your fingerprint.'
                          : authStatus.fingerprintGateActive
                            ? `${authStatus.fingerprintCount} hardware passkey${authStatus.fingerprintCount === 1 ? '' : 's'} active exclusively for the Owner.`
                            : 'Fingerprint Gate is currently paused by the Owner. Unlock with your Password.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={fpLoading || !authStatus?.fingerprintEnabled || !authStatus?.fingerprintGateActive}
                      onClick={handleFingerprintLogin}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                    >
                      <Power className="h-4 w-4" />
                      <span>
                        {fpLoading
                          ? 'Scanning Hardware Sensor...'
                          : !authStatus?.fingerprintEnabled || !authStatus?.fingerprintGateActive
                            ? 'Use Password Sign-In Tab'
                            : 'Activate Sensor & Scan Fingerprint'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSignInMethod('emergency-text');
                        setAuthError(null);
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#111114] px-4 py-2 text-xs font-semibold text-[#E4E4E7] hover:border-[#D4AF37]/50 hover:text-[#D4AF37]"
                    >
                      <KeyRound className="h-3.5 w-3.5 shrink-0" />
                      <span>Sign In with Password</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleAuthSubmit} className="space-y-4 rounded-xl border border-[#D4AF37]/30 bg-[#09090B] p-4">
                    <div>
                      <label htmlFor="monitor-email" className="block text-xs font-medium text-[#A1A1AA]">
                        Owner Email Address
                      </label>
                      <div className="relative mt-1.5">
                        <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#D4AF37]" />
                        <input
                          id="monitor-email"
                          type="email"
                          required
                          value={authEmail}
                          onChange={(e) => setAuthEmail(e.target.value)}
                          placeholder="smartforxintelligent@gmail.com"
                          className="w-full rounded-lg border border-white/15 bg-[#111114] py-2.5 pl-9 pr-3 font-mono text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="monitor-passcode" className="block text-xs font-medium text-[#A1A1AA]">
                          Private Owner Password
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthError(null);
                            setForgotEmail(authEmail || 'smartforxintelligent@gmail.com');
                            setForgotMethod('old-password');
                            setAuthMode('forgot');
                          }}
                          className="text-xs font-medium text-[#D4AF37] hover:underline"
                        >
                          Forgot Password?
                        </button>
                      </div>
                      <div className="relative mt-1.5">
                        <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#71717A]" />
                        <input
                          id="monitor-passcode"
                          type={showPasscode ? 'text' : 'password'}
                          required
                          value={passcodeInput}
                          onChange={(e) => setPasscodeInput(e.target.value)}
                          placeholder="Enter your private owner password"
                          className="w-full rounded-lg border border-white/15 bg-[#111114] py-2.5 pl-9 pr-10 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label={showPasscode ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPasscode((prev) => !prev)}
                          className="absolute right-2.5 top-2.5 rounded p-1 text-[#71717A] hover:text-[#FAFAFA]"
                        >
                          {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                    >
                      <Lock className="h-4 w-4" />
                      <span>{authLoading ? 'Unlocking Live Activity...' : 'Unlock Private Owner Live Activity'}</span>
                    </button>
                  </form>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-[#71717A]">
                  <span className="inline-flex items-center gap-1.5 font-mono text-emerald-300">
                    <Lock className="h-3 w-3" />
                    <span>Ownership Sealed · Re-claim Blocked</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setForgotEmail(authEmail || 'smartforxintelligent@gmail.com');
                      setForgotMethod('old-password');
                      setAuthMode('forgot');
                    }}
                    className="text-[#D4AF37] hover:underline"
                  >
                    Forgot Password? (Old &rarr; New)
                  </button>
                </div>

                {authSuccessNotice && (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                    {authSuccessNotice}
                  </div>
                )}

                {authError && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200 space-y-2">
                    <p>{authError}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {/* One-Time Sovereign Recovery Key Backup Banner */}
          {issuedRecoveryKey && (
            <div className="rounded-xl border border-[#D4AF37]/50 bg-[#17140D] p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                    Save Your Sovereign Recovery Key (Shown Once)
                  </p>
                  <p className="mt-1 text-xs text-[#E4E4D7]">
                    Store this backup key safely. If your fingerprint ever fails and you have no Emergency Text Code, enter this key to regain immediate access.
                  </p>
                  <div className="mt-3 inline-flex items-center gap-3 rounded-lg border border-[#D4AF37]/30 bg-[#09090B] px-4 py-2 font-mono text-sm font-bold tracking-wider text-[#FAFAFA]">
                    {issuedRecoveryKey}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyRecoveryKey}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/20"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{copiedRecoveryKey ? 'Copied!' : 'Copy Key'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadRecoveryKey}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download .txt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIssuedRecoveryKey(null)}
                    className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                  >
                    I&apos;ve Saved It
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Quick Activation Banner: Activate Hardware Fingerprint or Configure Emergency Text */}
          {(!authStatus?.fingerprintEnabled || !authStatus?.fingerprintGateActive) && !securityPanelOpen && (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#D4AF37]/40 bg-[#15130E] px-5 py-3.5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Fingerprint className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <div className="text-xs">
                  <p className="font-semibold text-[#FAFAFA]">
                    {authStatus?.fingerprintEnabled
                      ? 'Fingerprint Gate is Currently Paused'
                      : 'Activate Your Owner-Only Hardware Fingerprint'}
                  </p>
                  <p className="mt-0.5 text-[#A1A1AA]">
                    {authStatus?.fingerprintEnabled
                      ? 'Tap Activate Fingerprint Gate so only your live biometric signature can unlock or change Owner fingerprints.'
                      : 'Bind and activate Touch ID, Android Fingerprint, or Windows Hello — only you can modify your enrolled keys.'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {authStatus?.fingerprintEnabled ? (
                  <button
                    type="button"
                    disabled={fpLoading}
                    onClick={() => handleToggleFingerprintActivation(true)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                  >
                    <Power className="h-3.5 w-3.5" />
                    <span>{fpLoading ? 'Activating...' : 'Activate Fingerprint Gate'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={fpLoading}
                    onClick={() => handleEnrollFingerprint()}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                  >
                    <Power className="h-3.5 w-3.5" />
                    <span>{fpLoading ? 'Activating...' : 'Activate & Bind Fingerprint'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingProfile(false);
                    setSecurityPanelOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D4AF37]/50 px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/15"
                >
                  <MessageSquareWarning className="h-3.5 w-3.5" />
                  <span>Open Fingerprint &amp; Emergency Vault</span>
                </button>
              </div>
            </div>
          )}

          {/* Single-Row Private Owner Command Module Switcher */}
          <div className="space-y-2">
            <div className="flex flex-col gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {OWNER_MODULES.map((mod) => {
                  const isActive = activeOwnerModule === mod.id;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => selectOwnerModule(mod.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                          : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-[#D4AF37]/50 hover:text-[#FAFAFA]'
                      }`}
                    >
                      {renderModuleIcon(mod.id)}
                      <span>{mod.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex shrink-0 items-center justify-end gap-1.5 border-t border-white/10 pt-2 sm:border-t-0 sm:pt-0">
                <button
                  type="button"
                  onClick={() =>
                    selectOwnerModule(
                      OWNER_MODULES[(activeModuleIdx - 1 + OWNER_MODULES.length) % OWNER_MODULES.length].id,
                    )
                  }
                  aria-label="Previous Owner module"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Prev</span>
                </button>
                <span className="px-1 font-mono text-[11px] text-[#71717A] tabular-nums">
                  {activeModuleIdx + 1}/{OWNER_MODULES.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    selectOwnerModule(OWNER_MODULES[(activeModuleIdx + 1) % OWNER_MODULES.length].id)
                  }
                  aria-label="Next Owner module"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Animated Visual Stage for Active Private Owner Module */}
          <motion.div
            key={activeOwnerModule}
            initial={{ opacity: 0.7, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="grid overflow-hidden rounded-2xl border border-sky-400/35 bg-gradient-to-r from-[#12182C] via-[#17213A] to-[#12182C] lg:grid-cols-12"
          >
              <div className="lg:col-span-5">
                <AnimatedImage
                  src={activeModuleVisual.image}
                  alt={activeModuleVisual.alt}
                  variant={activeModuleVisual.variant}
                  overlayMode={activeModuleVisual.overlayMode}
                  showMotionToggle
                  containerClassName="aspect-[16/9] h-full max-h-[220px] w-full"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-[#09090B]/20 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                      Owner Enclave · {OWNER_MODULES[activeModuleIdx]?.label}
                    </p>
                  </div>
                </AnimatedImage>
              </div>
              <div className="flex flex-col justify-between gap-4 p-5 lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-[#FAFAFA]">{activeModuleVisual.title}</h2>
                    <button
                      type="button"
                      onClick={() => setShowVisualDeck((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1 text-[11px] font-medium text-[#D4AF37] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
                    >
                      <Layers className="h-3 w-3" />
                      <span>{showVisualDeck ? 'Hide Visual Deck' : 'Show Visual Deck'}</span>
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">{activeModuleVisual.subtitle}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3 sm:grid-cols-4 font-mono text-xs tabular-nums">
                  <div>
                    <p className="text-[10px] text-[#71717A]">Online Nodes</p>
                    <p className="font-semibold text-emerald-400">{counts.online}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A]">Pending Plates</p>
                    <p className="font-semibold text-[#D4AF37]">{pendingPlatesCount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A]">Biometrics</p>
                    <p className="font-semibold text-[#FAFAFA]">
                      {authStatus?.fingerprintCount ?? 0} FP · {authStatus?.fingerprintGateActive ? 'Active' : 'Paused'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A]">Auto-Sync</p>
                    <button
                      type="button"
                      onClick={() => setAutoSyncEnabled((v) => !v)}
                      className={`inline-flex items-center gap-1 font-semibold hover:underline ${
                        autoSyncEnabled ? 'text-emerald-300' : 'text-[#A1A1AA]'
                      }`}
                    >
                      {autoSyncEnabled ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      <span>{autoSyncEnabled ? '15s Live' : 'Manual'}</span>
                    </button>
                  </div>
                </div>
              </div>
          </motion.div>

          {/* Owner-Exclusive SHA-256 Cyber Security & Integrity Console */}
          {activeOwnerModule === 'sha256' && (
            <div className="space-y-6 rounded-xl border border-[#D4AF37]/40 bg-[#09090B] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37]">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Owner-Exclusive SHA-256 Cyber Security Console</span>
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
                    SHA-256 Cyber Defense, Record Sealer &amp; Immutable Audit Ledger
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => selectOwnerModule('live-feed')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Live Activity</span>
                </button>
              </div>

              <CyberSecurityPanel
                boardToken={boardToken}
                onSetBoardToken={onSetBoardToken}
                onAuditUpdated={() => {
                  fetchSnapshot(boardToken);
                  loadAuditTrail();
                }}
              />

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-5 rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-5">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>SHA-256 Cyber Security Integrity Verifier</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    Seal an operational or financial record with a cryptographic SHA-256 hash. Modify any figure afterward and click Verify to test tamper detection.
                  </p>

                  <div className="space-y-3">
                    <div>
                      <label htmlFor="owner-seal-entity" className="block text-xs font-medium text-[#A1A1AA]">
                        Record Description
                      </label>
                      <input
                        id="owner-seal-entity"
                        type="text"
                        value={sealEntity}
                        onChange={(e) => setSealEntity(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="owner-seal-amt" className="block text-xs font-medium text-[#A1A1AA]">
                        Authorized Value (KSh)
                      </label>
                      <input
                        id="owner-seal-amt"
                        type="number"
                        value={sealAmount}
                        onChange={(e) => setSealAmount(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleSealIntegrity}
                      className="flex-1 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                    >
                      Seal SHA-256
                    </button>
                    <button
                      type="button"
                      disabled={!sealedHash}
                      onClick={handleVerifyIntegrity}
                      className="flex-1 rounded-lg border border-white/20 px-4 py-2.5 text-xs font-semibold text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-40"
                    >
                      Verify Record
                    </button>
                  </div>

                  {sealedHash && (
                    <div className="rounded-lg border border-white/10 bg-[#09090B] p-3 font-mono text-[11px] text-[#A1A1AA] break-all">
                      <p className="text-[#D4AF37]">Sealed Snapshot: {sealedPayloadSnapshot}</p>
                      <p className="mt-1">SHA-256: {sealedHash}</p>
                    </div>
                  )}

                  {verifyStatus && (
                    <div
                      className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                        verifyStatus.valid
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : 'border-red-500/40 bg-red-500/10 text-red-200'
                      }`}
                    >
                      {verifyStatus.valid ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <ShieldAlert className="h-4 w-4 shrink-0" />
                      )}
                      <span>{verifyStatus.message}</span>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">SHA-256 Server Audit Ledger</h3>
                      <p className="text-xs text-[#A1A1AA]">Cryptographic hashes, security verifications, and lead events.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportAuditCsv}
                        disabled={auditLog.length === 0}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 px-3 py-1.5 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-40"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export CSV
                      </button>
                      <button
                        type="button"
                        onClick={loadAuditTrail}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#D4D4D8] hover:border-[#D4AF37]"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
                        Refresh
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 max-h-[380px] divide-y divide-white/10 overflow-y-auto">
                    {auditLog.length === 0 ? (
                      <p className="py-6 text-xs text-[#71717A]">Loading server audit entries...</p>
                    ) : (
                      auditLog.map((entry) => (
                        <div key={entry.id} className="py-3 text-xs">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-semibold text-[#FAFAFA]">{entry.action}</span>
                            <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                              {new Date(entry.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="mt-1 text-[#A1A1AA]">
                            {entry.actor} · {entry.detail}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Dedicated Hardware Fingerprint Control, Emergency Text & Recovery Vault Panel */}
          {securityPanelOpen && (
            <div className="rounded-xl border border-white/15 bg-[#111114] p-6 space-y-6">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-medium text-[#D4AF37]">Fingerprint &amp; Emergency Text Security Vault</p>
                  <h2 className="mt-0.5 font-display text-lg font-bold text-[#FAFAFA]">
                    Only-Me Hardware Fingerprint Lock &amp; Emergency Text Backup
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSecurityPanelOpen(false)}
                  className="rounded-lg border border-white/15 p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA]"
                  aria-label="Close security settings"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Owner-Only Private Credentials & Live 6-Digit Authenticator Code Card */}
              <div className="rounded-xl border border-[#D4AF37]/40 bg-[#09090B] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                      <Lock className="h-3.5 w-3.5" />
                      <span>Only You Can View · Easy Private Access Card</span>
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold text-[#FAFAFA]">
                      My Private Owner Email, Authenticator Code &amp; Security Alerts
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCredentialsSheet((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                    >
                      {showCredentialsSheet ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{showCredentialsSheet ? 'Hide My Credentials' : 'Show My Credentials'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPersonalKeycard}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                    >
                      <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <span>Save Personal Keycard (.txt)</span>
                    </button>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                      <Lock className="h-3.5 w-3.5" />
                      <span>Sole Ownership Permanently Locked</span>
                    </span>
                  </div>
                </div>

                {showCredentialsSheet && (
                  <div className="grid gap-4 border-t border-white/10 pt-4 md:grid-cols-2">
                    <div className="space-y-2 rounded-lg border border-white/10 bg-[#111114] p-4 text-xs">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                        Private Unlock Details
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#A1A1AA]">Owner Email:</span>
                        <span className="font-mono font-semibold text-[#FAFAFA]">
                          {vaultData?.email || ownerProfile?.email || 'Not configured'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#A1A1AA]">Fingerprint Gate:</span>
                        <span
                          className={
                            vaultData?.fingerprintGateActive ? 'text-emerald-300 font-semibold' : 'text-amber-300'
                          }
                        >
                          {vaultData?.fingerprintGateActive ? 'Activated (Only Me)' : 'Paused'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#A1A1AA]">Hardware Fingerprints:</span>
                        <span className={vaultData?.fingerprintEnabled ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                          {vaultData?.fingerprintEnabled ? `${vaultData.fingerprintLabels.length} Key(s)` : 'Not Bound'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#A1A1AA]">Emergency Text Backup:</span>
                        <span className={vaultData?.hasEmergencyPasscode ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                          {vaultData?.hasEmergencyPasscode ? 'Code Active' : 'Not Set'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#A1A1AA]">Live 6-Digit Authenticator:</span>
                        {vaultData?.liveTotpCode ? (
                          <span className="font-mono text-sm font-bold tracking-widest text-[#D4AF37] tabular-nums">
                            {vaultData.liveTotpCode} ({vaultData.totpSecondsRemaining}s)
                          </span>
                        ) : (
                          <span className="text-[#A1A1AA]">Not Activated</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const txt = `Owner Email: ${vaultData?.email || ownerProfile?.email || ''}${vaultData?.liveTotpCode ? ` | 2FA Code: ${vaultData.liveTotpCode}` : ''}`;
                            const ok = await copyToClipboardSafely(txt);
                            if (ok) {
                              setCopiedCredSheet(true);
                              window.setTimeout(() => setCopiedCredSheet(false), 2000);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] font-medium text-[#D4AF37] hover:bg-[#D4AF37]/15"
                        >
                          <Copy className="h-3 w-3" />
                          <span>{copiedCredSheet ? 'Copied!' : 'Copy Access Info'}</span>
                        </button>
                        {!vaultData?.totpEnabled && (
                          <button
                            type="button"
                            disabled={totpActionLoading}
                            onClick={handleStartAuthenticatorSetup}
                            className="inline-flex items-center gap-1 rounded border border-white/20 px-2.5 py-1 text-[11px] font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                          >
                            <ShieldCheck className="h-3 w-3 text-[#D4AF37]" />
                            <span>{totpActionLoading ? 'Generating...' : 'Activate 6-Digit Authenticator'}</span>
                          </button>
                        )}
                      </div>

                      {totpSetupData && (
                        <form onSubmit={handleConfirmEnableAuthenticator} className="mt-3 space-y-2 rounded-lg border border-[#D4AF37]/30 bg-[#09090B] p-3">
                          <p className="font-mono text-[10px] uppercase text-[#D4AF37]">
                            Scan QR or Save Authenticator Secret: {totpSetupData.secret}
                          </p>
                          <img
                            src={totpSetupData.qrDataUrl}
                            alt="Owner 6-Digit Authenticator QR"
                            className="h-28 w-28 rounded border border-white/15 bg-white p-1"
                          />
                          <div className="flex gap-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              required
                              value={totpEnableCode}
                              onChange={(e) => setTotpEnableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                              placeholder="Enter 6-digit code"
                              className="flex-1 rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 font-mono text-xs text-[#FAFAFA]"
                            />
                            <button
                              type="submit"
                              disabled={totpActionLoading}
                              className="rounded bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B]"
                            >
                              Verify &amp; Activate
                            </button>
                          </div>
                        </form>
                      )}
                    </div>

                    {/* Owner-Only Failed Sign-In Attempts */}
                    <div className="space-y-2 rounded-lg border border-white/10 bg-[#111114] p-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                          Private Intrusion &amp; Invalid Credential Alerts
                        </p>
                        {vaultLoading && <Loader2 className="h-3 w-3 animate-spin text-[#D4AF37]" />}
                      </div>
                      {!vaultData || vaultData.failedLoginAttempts.length === 0 ? (
                        <p className="text-[#A1A1AA]">
                          Zero failed Owner credential attempts recorded. Any blocked sign-in or fingerprint tamper attempt appears here strictly for your eyes only.
                        </p>
                      ) : (
                        <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                          {vaultData.failedLoginAttempts.map((attempt) => (
                            <div
                              key={attempt.id}
                              className="rounded border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px]"
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-semibold text-red-200">{attempt.action}</span>
                                <span className="font-mono text-[10px] text-red-300/80 tabular-nums">
                                  {formatRelativeTime(attempt.timestamp)}
                                </span>
                              </div>
                              <p className="mt-0.5 text-red-100/80">{attempt.detail}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {cpFeedback && (
                <div
                  className={`flex items-center justify-between gap-2 rounded-lg border p-3 text-xs ${
                    cpFeedback.type === 'success'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/40 bg-red-500/10 text-red-200'
                  }`}
                >
                  <span>{cpFeedback.text}</span>
                  <button
                    type="button"
                    onClick={() => setCpFeedback(null)}
                    className="opacity-70 hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Primary Vaults: Hardware Fingerprint Only-Me Control & Emergency Text Backup */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Left: Owner-Only Hardware Fingerprint Control Vault */}
                <form
                  onSubmit={handleEnrollFingerprint}
                  className="rounded-lg border border-[#D4AF37]/30 bg-[#09090B] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-[#FAFAFA]">
                      <Fingerprint className="h-4 w-4 text-[#D4AF37]" />
                      <span>Hardware Fingerprint Control (Only Me)</span>
                    </h3>
                    <span
                      className={`font-mono text-[11px] font-semibold tabular-nums ${
                        authStatus?.fingerprintGateActive ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {fpCredentials.length} Bound · {authStatus?.fingerprintGateActive ? 'ACTIVE' : 'PAUSED'}
                    </span>
                  </div>

                  <OwnerAuthAnimatedVisual
                    mode="fingerprint"
                    compact
                    isScanning={fpLoading}
                    isSuccess={Boolean(authStatus?.fingerprintGateActive && fpCredentials.length > 0)}
                    headline="Only-Me Biometric Change Lock"
                    statusLabel={
                      fpLoading
                        ? 'Scanning'
                        : fpCredentials.length > 0
                          ? authStatus?.fingerprintGateActive
                            ? 'Gate Armed'
                            : 'Gate Paused'
                          : 'Unbound'
                    }
                  />

                  {/* Activation Button & Live Sensor Verification Row */}
                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={fpLoading || fpCredentials.length === 0}
                      onClick={() => handleToggleFingerprintActivation(!authStatus?.fingerprintGateActive)}
                      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                        authStatus?.fingerprintGateActive
                          ? 'border-amber-400/50 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                          : 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {authStatus?.fingerprintGateActive
                          ? 'Pause Fingerprint Gate'
                          : 'Activate Fingerprint Gate'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={fpLoading || fpCredentials.length === 0}
                      onClick={handleTestFingerprintSensor}
                      className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-50"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>Test Live Sensor</span>
                    </button>
                  </div>

                  {fpSensorTestMsg && (
                    <div
                      className={`rounded-lg border p-2.5 text-xs ${
                        fpSensorTestMsg.type === 'success'
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : 'border-red-500/40 bg-red-500/10 text-red-200'
                      }`}
                    >
                      {fpSensorTestMsg.text}
                    </div>
                  )}

                  {/* Owner Single-Ask Permission Status Strip */}
                  {fpCredentials.length > 0 && (
                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[11px] ${
                        hasActiveFpPermission
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : 'border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#E4E4D7]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {hasActiveFpPermission
                            ? 'Owner Permission Active (Asked Once This Session)'
                            : 'Owner Permission Not Yet Confirmed This Session'}
                        </p>
                        <p className="text-[10px] opacity-85">
                          {hasActiveFpPermission
                            ? 'Adding/replacing keys, toggling Gate, Emergency Text, Recovery Key & 2FA work seamlessly without asking again.'
                            : 'Confirm with your fingerprint once so all Owner Vault actions stay unlocked smoothly.'}
                        </p>
                      </div>
                      {hasActiveFpPermission ? (
                        <button
                          type="button"
                          onClick={handleRevokeOwnerPermission}
                          className="shrink-0 whitespace-nowrap rounded border border-white/20 bg-[#09090B] px-2.5 py-1 text-[10px] font-medium text-[#E4E4D7] hover:border-amber-400 hover:text-amber-200"
                        >
                          Require Fresh Scan
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={fpLoading}
                          onClick={handleGrantOwnerPermissionOnce}
                          className="shrink-0 whitespace-nowrap rounded bg-[#D4AF37] px-2.5 py-1 text-[10px] font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
                        >
                          Confirm Owner Permission Once
                        </button>
                      )}
                    </div>
                  )}

                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    <strong className="text-[#FAFAFA]">Only-Me Change Protection:</strong> Once activated, verifying your Owner fingerprint <strong className="text-[#FAFAFA]">once</strong> authorizes adding, swapping, pausing, or deleting keys cleanly for your active session.
                  </p>

                  {fpCredentials.length > 0 && (
                    <div className="space-y-2">
                      {fpCredentials.map((cred) => (
                        <div
                          key={cred.id}
                          className="rounded-lg border border-white/10 bg-[#111114] p-3 text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#FAFAFA]">{cred.label}</p>
                              <p className="text-[10px] text-[#71717A] tabular-nums">
                                {cred.lastDeviceLabel || 'Hardware Key'} · {cred.useCount ?? 0} scan(s)
                                {cred.lastUsedAt ? ` · Last ${formatRelativeTime(cred.lastUsedAt)}` : ''}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                disabled={fpLoading}
                                onClick={() => {
                                  setReplacingCredId((prev) => (prev === cred.id ? null : cred.id));
                                  setReplaceLabelInput(cred.label);
                                }}
                                className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-1 text-[11px] font-medium text-[#D4AF37] hover:bg-[#D4AF37]/20"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>Change Fingerprint</span>
                              </button>
                              <button
                                type="button"
                                disabled={fpLoading || fpCredentials.length <= 1}
                                title={
                                  fpCredentials.length <= 1
                                    ? 'Keep at least 1 active fingerprint or use Change Fingerprint to swap it.'
                                    : `Remove ${cred.label}`
                                }
                                onClick={() => handleDeleteFingerprint(cred.id)}
                                aria-label={`Remove ${cred.label}`}
                                className="rounded p-1.5 text-red-300 hover:bg-red-500/15 disabled:opacity-35"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {replacingCredId === cred.id && (
                            <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2">
                              <input
                                type="text"
                                maxLength={60}
                                value={replaceLabelInput}
                                onChange={(e) => setReplaceLabelInput(e.target.value)}
                                placeholder="New fingerprint label"
                                className="min-w-[140px] flex-1 rounded border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={fpLoading}
                                onClick={() => handleReplaceFingerprint(cred.id)}
                                className="rounded bg-[#D4AF37] px-3 py-1.5 text-[11px] font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                              >
                                {hasActiveFpPermission ? 'Scan New Print & Replace' : 'Verify & Replace Print'}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-white/10 bg-[#111114] p-1">
                    <button
                      type="button"
                      onClick={() => setFpAttachmentMode('platform')}
                      className={`inline-flex items-center justify-center gap-1 rounded px-2 py-1.5 text-[11px] font-medium whitespace-nowrap ${
                        fpAttachmentMode === 'platform'
                          ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      <Fingerprint className="h-3 w-3" />
                      <span>This Device Sensor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFpAttachmentMode('any')}
                      className={`inline-flex items-center justify-center gap-1 rounded px-2 py-1.5 text-[11px] font-medium whitespace-nowrap ${
                        fpAttachmentMode === 'any'
                          ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      <Smartphone className="h-3 w-3" />
                      <span>Phone / USB Key</span>
                    </button>
                  </div>

                  <div>
                    <label htmlFor="fp-device-label" className="block text-xs font-medium text-[#A1A1AA]">
                      New Device Fingerprint Label
                    </label>
                    <input
                      id="fp-device-label"
                      type="text"
                      maxLength={60}
                      value={fpLabelInput}
                      onChange={(e) => setFpLabelInput(e.target.value)}
                      placeholder="e.g. Founder Phone Fingerprint"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={fpLoading || fpCredentials.length >= 5}
                    className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                  >
                    <Fingerprint className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {fpLoading
                        ? 'Scanning Biometric Sensor...'
                        : fpCredentials.length >= 5
                          ? 'Maximum 5 Fingerprints Bound'
                          : fpCredentials.length > 0
                            ? hasActiveFpPermission
                              ? 'Bind Another Key (Permission Active)'
                              : 'Verify Print & Bind Another Key'
                            : 'Activate & Bind Primary Fingerprint'}
                    </span>
                  </button>
                </form>

                {/* Right: Emergency Text When Fingerprint Isn't Working Vault */}
                <form
                  onSubmit={(e) => handleSaveEmergencyTextBackup(e, false)}
                  className="rounded-lg border border-[#D4AF37]/30 bg-[#09090B] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-[#FAFAFA]">
                      <MessageSquareWarning className="h-4 w-4 text-[#D4AF37]" />
                      <span>Emergency Text Fallback</span>
                    </h3>
                    <span
                      className={`font-mono text-[11px] font-medium ${
                        authStatus?.hasEmergencyTextCode ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {authStatus?.hasEmergencyTextCode ? 'Backup Code Set' : 'Notice Only'}
                    </span>
                  </div>

                  <OwnerAuthAnimatedVisual
                    mode="emergency"
                    compact
                    isScanning={emergencySaving}
                    isSuccess={Boolean(authStatus?.hasEmergencyTextCode || authStatus?.emergencyHelpText)}
                    headline="When Fingerprint Isn't Working"
                    statusLabel={authStatus?.hasEmergencyTextCode ? 'Text Code Armed' : 'Configure Backup'}
                  />

                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    Configure a personal <strong className="text-[#FAFAFA]">Emergency Text Help Notice</strong> shown on your Sign-In fallback drawer plus an optional secret <strong className="text-[#FAFAFA]">Emergency Text Code</strong> in case your fingerprint scanner stops working.
                  </p>

                  <div>
                    <label htmlFor="em-help-text" className="block text-xs font-medium text-[#A1A1AA]">
                      Emergency Text Message Shown on Sign-In (max 220 chars — never write passwords here)
                    </label>
                    <textarea
                      id="em-help-text"
                      rows={2}
                      maxLength={220}
                      value={emergencyHelpDraft}
                      onChange={(e) => setEmergencyHelpDraft(e.target.value)}
                      placeholder="e.g. If sensor is wet or injured, use Emergency Code stored on Founder vault note."
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="em-code-new" className="block text-xs font-medium text-[#A1A1AA]">
                        {authStatus?.hasEmergencyTextCode ? 'Change Emergency Text Code' : 'Set Emergency Text Code'}
                      </label>
                      <input
                        id="em-code-new"
                        type={showCpPasswords ? 'text' : 'password'}
                        minLength={8}
                        value={emergencyCodeDraft}
                        onChange={(e) => setEmergencyCodeDraft(e.target.value)}
                        placeholder="Min 8 chars (optional to keep existing)"
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="em-code-confirm" className="block text-xs font-medium text-[#A1A1AA]">
                        Confirm Emergency Code
                      </label>
                      <input
                        id="em-code-confirm"
                        type={showCpPasswords ? 'text' : 'password'}
                        minLength={8}
                        value={emergencyCodeConfirm}
                        onChange={(e) => setEmergencyCodeConfirm(e.target.value)}
                        placeholder="Repeat code"
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  </div>

                  {!authStatus?.fingerprintGateActive && (
                    <div>
                      <label htmlFor="em-current-verify" className="block text-xs font-medium text-[#A1A1AA]">
                        Verify Current Emergency Passcode
                      </label>
                      <input
                        id="em-current-verify"
                        type="password"
                        value={cpCurrent}
                        onChange={(e) => setCpCurrent(e.target.value)}
                        placeholder="Required while Fingerprint Gate is paused"
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  )}

                  {emergencyFeedback && (
                    <div
                      className={`rounded-lg border p-2.5 text-xs ${
                        emergencyFeedback.type === 'success'
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : 'border-red-500/40 bg-red-500/10 text-red-200'
                      }`}
                    >
                      {emergencyFeedback.text}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={emergencySaving}
                      className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                    >
                      <MessageSquareWarning className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {emergencySaving
                          ? 'Saving...'
                          : authStatus?.fingerprintGateActive
                            ? hasActiveFpPermission
                              ? 'Save Emergency Text Settings'
                              : 'Verify Fingerprint & Save Emergency Text'
                            : 'Save Emergency Text Settings'}
                      </span>
                    </button>

                    {authStatus?.hasEmergencyTextCode && (
                      <button
                        type="button"
                        disabled={emergencySaving}
                        onClick={(e) => handleSaveEmergencyTextBackup(e, true)}
                        className="shrink-0 whitespace-nowrap rounded-lg border border-red-500/40 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        Disable Code
                      </button>
                    )}
                  </div>

                  {/* Quick SMS / Email / Clipboard Draft Helper */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-[11px]">
                    <a
                      href={`sms:${encodeURIComponent(ownerProfile?.phone || '')}?body=${encodeURIComponent(
                        `SMARTFORX Owner Emergency Notice: ${emergencyHelpDraft || authStatus?.emergencyHelpText || 'Fingerprint fallback active.'}`,
                      )}`}
                      className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#111114] px-2.5 py-1 text-[#E4E4E7] hover:border-[#D4AF37]"
                    >
                      <Phone className="h-3 w-3 text-[#D4AF37]" />
                      <span>Open SMS Draft</span>
                    </a>
                    <a
                      href={`mailto:${encodeURIComponent(ownerProfile?.email || '')}?subject=${encodeURIComponent(
                        'SMARTFORX Owner Emergency Text Notice',
                      )}&body=${encodeURIComponent(
                        `SMARTFORX Owner Emergency Notice: ${emergencyHelpDraft || authStatus?.emergencyHelpText || 'Fingerprint fallback active.'}`,
                      )}`}
                      className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#111114] px-2.5 py-1 text-[#E4E4E7] hover:border-[#D4AF37]"
                    >
                      <Mail className="h-3 w-3 text-[#D4AF37]" />
                      <span>Email Notice</span>
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyToClipboardSafely(
                          emergencyHelpDraft || authStatus?.emergencyHelpText || 'Fingerprint fallback ready.',
                          {
                            title: 'Emergency Text Help Notice',
                            format: 'emergency-note',
                            sourceRoute: 'activity',
                            redactedSecret: true,
                          },
                        );
                        if (ok) {
                          setCopiedEmergencyNote(true);
                          window.setTimeout(() => setCopiedEmergencyNote(false), 2000);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#111114] px-2.5 py-1 text-[#E4E4E7] hover:border-[#D4AF37]"
                    >
                      <Copy className="h-3 w-3 text-[#D4AF37]" />
                      <span>{copiedEmergencyNote ? 'Copied!' : 'Copy Notice'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Secondary Vaults: Sovereign Recovery Key & Emergency Passcode */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Left: Sovereign Recovery Key */}
                <form
                  onSubmit={handleGenerateRecoveryKey}
                  className="rounded-lg border border-white/10 bg-[#09090B] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                      Sovereign Recovery Key
                    </h3>
                    <span
                      className={`font-mono text-[11px] font-medium ${
                        authStatus?.hasRecoveryKey ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {authStatus?.hasRecoveryKey ? 'Key Configured' : 'Not Generated'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    Generate or rotate a one-time Sovereign Recovery Key for cross-device recovery, or set <span className="font-mono text-[#D4AF37]">OWNER_RESET_CODE</span> in Settings → Secrets.
                  </p>
                  {authStatus?.fingerprintEnabled ? (
                    <p className="text-[11px] text-[#A1A1AA]">
                      Confirmed with your bound <strong className="text-[#FAFAFA]">Device Fingerprint</strong>.
                    </p>
                  ) : (
                    <div>
                      <label htmlFor="rk-current" className="block text-xs font-medium text-[#A1A1AA]">
                        Confirm Current Emergency Passcode
                      </label>
                      <input
                        id="rk-current"
                        type="password"
                        required
                        value={rkCurrentPassword}
                        onChange={(e) => setRkCurrentPassword(e.target.value)}
                        placeholder="Enter emergency passcode"
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={rkLoading}
                    className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/20 disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {rkLoading
                        ? 'Verifying...'
                        : authStatus?.fingerprintEnabled
                          ? 'Scan Fingerprint & Issue Recovery Key'
                          : 'Generate / Rotate Recovery Key'}
                    </span>
                  </button>
                </form>

                {/* Right: Optional Emergency Passcode */}
                <form
                  onSubmit={handleChangePasswordSubmit}
                  className="rounded-lg border border-white/10 bg-[#09090B] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                      Quick Passcode Rotation
                    </h3>
                    {authStatus?.hasPasswordBackup && authStatus?.source !== 'env' && (
                      <button
                        type="button"
                        onClick={() => setShowCpPasswords((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                      >
                        {showCpPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        <span>{showCpPasswords ? 'Hide' : 'Show'}</span>
                      </button>
                    )}
                  </div>

                  {authStatus?.source === 'env' ? (
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      Managed via <span className="font-mono text-[#D4AF37]">BOARD_PASSCODE</span> in Settings → Secrets. Your Hardware Fingerprint remains your active primary lock.
                    </p>
                  ) : !authStatus?.hasPasswordBackup ? (
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      Emergency Text Passcode is currently disabled — your <strong className="text-[#FAFAFA]">Hardware Fingerprint</strong> and <strong className="text-[#FAFAFA]">Sovereign Recovery Key</strong> handle access. You can add an Emergency Text Code right in the card above.
                    </p>
                  ) : (
                    <>
                      <div>
                        <label htmlFor="cp-current" className="block text-xs font-medium text-[#A1A1AA]">
                          Current Emergency Passcode
                        </label>
                        <input
                          id="cp-current"
                          type={showCpPasswords ? 'text' : 'password'}
                          required
                          value={cpCurrent}
                          onChange={(e) => setCpCurrent(e.target.value)}
                          placeholder="Enter current passcode"
                          className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="cp-new" className="block text-xs font-medium text-[#A1A1AA]">
                            New Passcode (min 8 chars)
                          </label>
                          <input
                            id="cp-new"
                            type={showCpPasswords ? 'text' : 'password'}
                            required
                            minLength={8}
                            value={cpNew}
                            onChange={(e) => setCpNew(e.target.value)}
                            placeholder="New strong passcode"
                            className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="cp-confirm" className="block text-xs font-medium text-[#A1A1AA]">
                            Confirm Passcode
                          </label>
                          <input
                            id="cp-confirm"
                            type={showCpPasswords ? 'text' : 'password'}
                            required
                            minLength={8}
                            value={cpConfirm}
                            onChange={(e) => setCpConfirm(e.target.value)}
                            placeholder="Repeat passcode"
                            className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={cpLoading}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-[#111114] px-4 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-60"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>{cpLoading ? 'Updating...' : 'Update Emergency Passcode'}</span>
                      </button>
                    </>
                  )}
                </form>
              </div>
            </div>
          )}

          {activeOwnerModule === 'site-editor' && (
            <OwnerSiteEditorPanel
              boardToken={boardToken}
              onOpenLogoCustomizer={() => openLogoCustomizerModal()}
              onSwitchOwnerModule={selectOwnerModule}
              onNavigate={onNavigate}
              onSessionExpired={() => onSetBoardToken(null)}
              onSiteUpdated={() => fetchSnapshot(boardToken)}
            />
          )}

          {activeOwnerModule === 'intrusion-defense' && (
            <OwnerSecurityDefensePanel
              boardToken={boardToken}
              liveAlarm={securityAlarm}
              onAlarmUpdated={(updated) => setSecurityAlarm(updated)}
              onSessionExpired={() => onSetBoardToken(null)}
              onSetBoardToken={onSetBoardToken}
              refreshSignal={refreshSignal}
            />
          )}

          {activeOwnerModule === 'private-office' && (
            <OwnerPrivateOfficePanel
              boardToken={boardToken}
              refreshSignal={refreshSignal}
              onSessionExpired={() => onSetBoardToken(null)}
              onActivityUpdated={() => fetchSnapshot(boardToken)}
            />
          )}

          {activeOwnerModule === 'backend-monitor' && (
            <OwnerBackendMonitorPanel
              boardToken={boardToken}
              refreshSignal={refreshSignal}
              liveTelemetry={backendTelemetry}
              streamConnected={streamConnected}
              onTelemetryUpdated={(telemetry) => setBackendTelemetry(telemetry)}
              onProbeLogged={() => fetchSnapshot(boardToken)}
              onSessionExpired={() => onSetBoardToken(null)}
              onSetBoardToken={onSetBoardToken}
              onSelectOwnerModule={selectOwnerModule}
            />
          )}

          {activeOwnerModule === 'predictive-csv' && (
            <PredictiveCsvPanel
              boardToken={boardToken}
              onSetBoardToken={onSetBoardToken}
              initialIndustryId={initialIndustryId}
              onAuditUpdated={() => fetchSnapshot(boardToken)}
            />
          )}

          {activeOwnerModule === 'forensic-scanner' && (
            <ForensicsScannerPanel
              boardToken={boardToken}
              onSetBoardToken={onSetBoardToken}
              onAuditUpdated={() => fetchSnapshot(boardToken)}
            />
          )}

          {activeOwnerModule === 'conflict-zopa' && (
            <ConflictResolutionPanel
              boardToken={boardToken}
              onSetBoardToken={onSetBoardToken}
              onAuditUpdated={() => fetchSnapshot(boardToken)}
            />
          )}

          {activeOwnerModule === 'building-floors' && (
            <OwnerBuildingFloorsPanel
              onOpenMarketMall={() => selectOwnerModule('market-mall')}
              onOpenLogoCustomizer={() => openLogoCustomizerModal()}
              onOpenSiteEditor={() => selectOwnerModule('site-editor')}
            />
          )}

          {activeOwnerModule === 'market-mall' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/30 bg-[#111114] px-4 py-3">
                <p className="text-xs text-[#D4D4D8]">
                  <strong className="text-[#D4AF37]">Private Owner Mall Studio:</strong> Market Hub Mall, Gaming Zone &amp; Casino, and all 28 Building Floors/Rooms operate strictly inside Private Owner Live Activity.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => selectOwnerModule('mall-flyers')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 bg-[#D4AF37]/20 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>14 Flyers Backend Editor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectOwnerModule('gaming-monitor')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500 hover:text-[#09090B] whitespace-nowrap"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Gaming &amp; Casino Monitor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectOwnerModule('building-floors')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    <span>Open 28-Floor Building &amp; Rooms</span>
                  </button>
                </div>
              </div>
              <MarketHubMall
                focusedMode
                boardToken={boardToken}
                onSetBoardToken={onSetBoardToken}
                initialMarketSlug={initialMarketSlug}
                onNavigate={onNavigate}
              />
            </div>
          )}

          {activeOwnerModule === 'mall-flyers' && (
            <OwnerMallFlyersPanel
              boardToken={boardToken}
              refreshSignal={refreshSignal}
              onOpenMarketMall={() => selectOwnerModule('market-mall')}
              onSessionExpired={() => onSetBoardToken(null)}
            />
          )}

          {activeOwnerModule === 'gaming-monitor' && (
            <OwnerGamingMonitorPanel
              boardToken={boardToken}
              refreshSignal={refreshSignal}
              onOpenMarketMall={() => selectOwnerModule('market-mall')}
              onSessionExpired={() => onSetBoardToken(null)}
            />
          )}

          {activeOwnerModule === 'broadcast-studio' && (
            <OwnerStudiosMonitorPanel
              mode="broadcast"
              boardToken={boardToken}
              refreshSignal={refreshSignal}
              onNavigate={onNavigate}
              onAuditUpdated={() => fetchSnapshot(boardToken)}
              onSessionExpired={() => onSetBoardToken(null)}
            />
          )}

          {activeOwnerModule === 'band-studio' && (
            <OwnerStudiosMonitorPanel
              mode="band"
              boardToken={boardToken}
              refreshSignal={refreshSignal}
              onNavigate={onNavigate}
              onAuditUpdated={() => fetchSnapshot(boardToken)}
              onSessionExpired={() => onSetBoardToken(null)}
            />
          )}

          {activeOwnerModule === 'hospital-ops' && (
            <OwnerHospitalAndChurchPanel
              mode="hospital"
              boardToken={boardToken}
              refreshSignal={refreshSignal}
              onNavigate={onNavigate}
              onActivityChanged={() => fetchSnapshot(boardToken)}
              onSessionExpired={() => onSetBoardToken(null)}
            />
          )}

          {activeOwnerModule === 'church-activities' && (
            <OwnerHospitalAndChurchPanel
              mode="church"
              boardToken={boardToken}
              refreshSignal={refreshSignal}
              onNavigate={onNavigate}
              onActivityChanged={() => fetchSnapshot(boardToken)}
              onSessionExpired={() => onSetBoardToken(null)}
            />
          )}

          {activeOwnerModule === 'customer-care' && (
            <OwnerCareAndCommunityPanel
              boardToken={boardToken}
              refreshSignal={refreshSignal}
              initialSubTab={careInitialSubTab}
              liveAutoFixReports={autoFixReports}
              onAutoFixReportsChange={setAutoFixReports}
              onActivityChanged={() => fetchSnapshot(boardToken)}
              onSessionExpired={() => onSetBoardToken(null)}
            />
          )}

          {activeOwnerModule === 'vault-archive' && (
            <div className="space-y-5 rounded-3xl border border-white/[0.1] bg-[#080A11]/82 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
              <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Owner-Only Private Links, Copies &amp; Downloads Vault</span>
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
                    All Platform Links, Copies &amp; Downloads ({vaultArtifacts.length})
                  </h2>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    All external links, share URLs, clipboard copies, and file downloads across SMARTFORX require Owner sign-in and are archived privately here for instant open, re-copy, or re-download.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={vaultArtifactsLoading}
                    onClick={loadVaultArtifacts}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37] whitespace-nowrap"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${vaultArtifactsLoading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                  {vaultArtifacts.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearVaultArtifacts}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10 whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear Vault</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-3.5">
                  <p className="text-[11px] text-[#A1A1AA]">Total Private Records</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">{vaultArtifacts.length}</p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-3.5">
                  <p className="text-[11px] text-[#A1A1AA]">Private Links</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-sky-400 tabular-nums">
                    {vaultArtifacts.filter((a) => a.kind === 'link').length}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-3.5">
                  <p className="text-[11px] text-[#A1A1AA]">Private Copies</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                    {vaultArtifacts.filter((a) => a.kind === 'copy').length}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-3.5">
                  <p className="text-[11px] text-[#A1A1AA]">Private Downloads</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                    {vaultArtifacts.filter((a) => a.kind === 'download').length}
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-[#06070B]/70 p-1">
                  {(
                    [
                      { id: 'all', label: 'All Records' },
                      { id: 'link', label: 'Links Only' },
                      { id: 'copy', label: 'Copies Only' },
                      { id: 'download', label: 'Downloads Only' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setVaultFilter(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        vaultFilter === tab.id
                          ? 'bg-[#D4AF37] font-semibold text-[#06070B]'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#71717A]" />
                  <input
                    type="search"
                    value={vaultSearch}
                    onChange={(e) => setVaultSearch(e.target.value)}
                    placeholder="Filter title, link, format, route..."
                    className="w-full rounded-xl border border-white/[0.12] bg-[#06070B]/70 py-2 pl-8 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              {(() => {
                const q = vaultSearch.trim().toLowerCase();
                const visibleArtifacts = vaultArtifacts.filter((item) => {
                  if (vaultFilter !== 'all' && item.kind !== vaultFilter) return false;
                  if (!q) return true;
                  return (
                    item.title.toLowerCase().includes(q) ||
                    item.format.toLowerCase().includes(q) ||
                    item.sourceRoute.toLowerCase().includes(q) ||
                    (item.filename || '').toLowerCase().includes(q) ||
                    item.previewText.toLowerCase().includes(q)
                  );
                });

                if (visibleArtifacts.length === 0) {
                  return (
                    <div className="rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-8 text-center text-xs text-[#A1A1AA]">
                      No private links, clipboard copies, or downloads recorded for this filter yet. Every outbound link, copy, share, or export performed while signed in as Owner appears right here.
                    </div>
                  );
                }

                return (
                  <div className="max-h-[600px] divide-y divide-white/[0.07] overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#06070B]/70">
                    {visibleArtifacts.map((item) => {
                      const rawLink = item.kind === 'link' ? item.content.trim() : '';
                      const safeLinkHref =
                        item.kind === 'link'
                          ? safeHttpHref(rawLink) ||
                            (rawLink.toLowerCase().startsWith('mailto:')
                              ? safeMailtoHref(rawLink.slice(7))
                              : undefined) ||
                            (/^tel:\+?[0-9()\-.\s]{5,25}$/i.test(rawLink) ? rawLink : undefined)
                          : undefined;

                      return (
                        <div key={item.id} className="space-y-2.5 p-4 text-xs">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                                    item.kind === 'download'
                                      ? 'text-[#D4AF37]'
                                      : item.kind === 'link'
                                        ? 'text-sky-400'
                                        : 'text-emerald-400'
                                  }`}
                                >
                                  {item.kind === 'link' && <Link2 className="h-3 w-3" />}
                                  {item.kind === 'download'
                                    ? 'DOWNLOAD'
                                    : item.kind === 'link'
                                      ? 'PRIVATE LINK'
                                      : 'CLIPBOARD COPY'}{' '}
                                  · {item.format.toUpperCase()}
                                </span>
                                <span className="font-mono text-[10px] text-[#71717A]">#{item.sourceRoute}</span>
                                <span className="font-mono text-[10px] text-[#71717A] tabular-nums">
                                  {new Date(item.createdAt).toLocaleString()}
                                </span>
                              </div>
                              <p className="font-display text-sm font-semibold text-[#FAFAFA]">{item.title}</p>
                              {item.filename && (
                                <p className="font-mono text-[11px] text-[#A1A1AA]">
                                  File: {item.filename} ({Math.max(1, Math.round((item.sizeBytes || 0) / 1024))} KB)
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              {safeLinkHref && (
                                <a
                                  href={safeLinkHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  data-owner-vault-bypass="true"
                                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  <span>Open</span>
                                </a>
                              )}
                              {!item.redactedSecret && item.content && !item.content.startsWith('Captured Binary Media Asset') && (
                                <>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const ok = await copyToClipboardSafely(item.content, {
                                        title: item.title,
                                        format: item.format,
                                        sourceRoute: 'activity',
                                        skipVaultArchive: true,
                                      });
                                      if (ok) {
                                        setVaultCopiedId(item.id);
                                        window.setTimeout(() => setVaultCopiedId(null), 1800);
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.14] bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#E4E4D7] hover:border-[#D4AF37]"
                                  >
                                    <Copy className="h-3 w-3 text-[#D4AF37]" />
                                    <span>{vaultCopiedId === item.id ? 'Copied' : 'Copy'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadPrivateFile({
                                        filename:
                                          item.filename ||
                                          `smartforx-${item.kind}-${item.id}.${item.format === 'clipboard' || item.format === 'url' ? 'txt' : item.format}`,
                                        content: item.content,
                                        mimeType: item.mimeType || 'text/plain;charset=utf-8',
                                        title: item.title,
                                        format: item.format,
                                        skipVaultArchive: true,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37] px-2.5 py-1 text-[11px] font-semibold text-[#06070B] hover:bg-[#E5C65D]"
                                  >
                                    <Download className="h-3 w-3" />
                                    <span>Save</span>
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteVaultArtifact(item.id)}
                                aria-label={`Remove ${item.title}`}
                                className="inline-flex items-center rounded-lg border border-white/[0.1] p-1 text-[#71717A] hover:border-red-500/40 hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="rounded-xl border border-white/[0.08] bg-[#0B0E17]/80 p-2.5 font-mono text-[11px] text-[#A1A1AA] line-clamp-2">
                            {item.previewText}
                          </p>
                          <p className="font-mono text-[10px] text-[#71717A]">
                            SHA-256: {item.sha256.slice(0, 24)}... · Actor: {item.actorName}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {activeOwnerModule === 'partner-tier' && (
            <PartnerTierPanel
              boardToken={boardToken}
              onSetBoardToken={onSetBoardToken}
              onAuditUpdated={() => fetchSnapshot(boardToken)}
            />
          )}

          {activeOwnerModule === 'global-holidays' && (
            <GlobalHolidayGreetings
              boardToken={boardToken}
              defaultCompanyName={ownerProfile?.organization}
              ownerFullName={ownerProfile?.fullName}
              onAuditUpdated={() => fetchSnapshot(boardToken)}
            />
          )}

          {activeOwnerModule === 'global-finance-lang' && (
            <OwnerFinanceLocalePanel
              boardToken={boardToken}
              refreshSignal={refreshSignal}
              onSessionExpired={() => onSetBoardToken(null)}
            />
          )}

          {activeOwnerModule === 'vip-plates' && (
            <div className="space-y-6 rounded-xl border border-[#D4AF37]/40 bg-[#09090B] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37]">
                    <Crown className="h-3.5 w-3.5" />
                    <span>C.E.O THE FOUNDER Exclusive Approval Queue</span>
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
                    Physical Platinum Plate Engraving Approvals ({pendingPlatesCount} Pending)
                  </h2>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    Every submitted physical plate application and post-submission name edit awaits C.E.O THE FOUNDER sign-off before laser engraving begins.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={vipPlatesLoading}
                    onClick={loadVipPlates}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${vipPlatesLoading ? 'animate-spin' : ''}`} />
                    <span>Refresh Queue</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectOwnerModule('live-feed')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA] whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Live Activity</span>
                  </button>
                </div>
              </div>

              {plateReviewFeedback && (
                <div
                  className={`flex items-center justify-between gap-2 rounded-lg border p-3 text-xs ${
                    plateReviewFeedback.type === 'success'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/40 bg-red-500/10 text-red-200'
                  }`}
                >
                  <span>{plateReviewFeedback.text}</span>
                  <button
                    type="button"
                    onClick={() => setPlateReviewFeedback(null)}
                    className="opacity-70 hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {vipPlatesLoading && vipPlates.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#A1A1AA]">
                  Loading physical plate applications...
                </div>
              ) : vipPlates.length === 0 ? (
                <div className="rounded-lg border border-white/10 bg-[#111114] p-8 text-center text-sm text-[#A1A1AA]">
                  No physical metal plate applications submitted yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {vipPlates.map((order) => {
                    const isBusy = plateDecisionLoading === order.orderCode;
                    const draftEngraving = plateDraftEngravings[order.orderCode] ?? order.engravingName;
                    const draftNote = plateCeoNotes[order.orderCode] ?? order.ceoNote ?? '';
                    const isApproved = order.approvalStatus === 'Approved by C.E.O The Founder';
                    return (
                      <div
                        key={order.id}
                        className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                          <div>
                            <p className="font-mono text-xs font-semibold text-[#D4AF37] tabular-nums">
                              {order.orderCode} · Serial {order.passCode} · {order.plateMaterial}
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                              Approval: <span className={isApproved ? 'text-emerald-300' : 'text-amber-300'}>{order.approvalStatus}</span>
                              {' · '}Dispatch Stage: <span className="text-[#FAFAFA]">{order.status}</span>
                              {order.approvedBy ? ` · Signed by ${order.approvedBy}` : ''}
                            </p>
                          </div>
                          <p className="font-mono text-[11px] text-[#71717A] tabular-nums">
                            Submitted {new Date(order.createdAt).toLocaleString()}
                          </p>
                        </div>

                        <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
                          <div className="lg:col-span-4">
                            <label
                              htmlFor={`ceo-engraving-${order.orderCode}`}
                              className="block text-[11px] font-medium text-[#A1A1AA]"
                            >
                              Engraved Cardholder Name (Editable by C.E.O)
                            </label>
                            <input
                              id={`ceo-engraving-${order.orderCode}`}
                              type="text"
                              value={draftEngraving}
                              onChange={(e) =>
                                setPlateDraftEngravings((prev) => ({
                                  ...prev,
                                  [order.orderCode]: e.target.value,
                                }))
                              }
                              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                            />
                          </div>

                          <div className="lg:col-span-4">
                            <label
                              htmlFor={`ceo-note-${order.orderCode}`}
                              className="block text-[11px] font-medium text-[#A1A1AA]"
                            >
                              C.E.O Authorization Note (Optional)
                            </label>
                            <input
                              id={`ceo-note-${order.orderCode}`}
                              type="text"
                              value={draftNote}
                              onChange={(e) =>
                                setPlateCeoNotes((prev) => ({
                                  ...prev,
                                  [order.orderCode]: e.target.value,
                                }))
                              }
                              placeholder="Authorized for PT-999.5 minting..."
                              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2 lg:col-span-4 lg:justify-end">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handlePlateDecision(order.orderCode, 'approve')}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap shrink-0"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              <span>{isApproved ? 'Re-Approve Engraving' : 'Approve as C.E.O THE FOUNDER'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handlePlateDecision(order.orderCode, 'request_revision')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/10 disabled:opacity-60 whitespace-nowrap shrink-0"
                            >
                              <span>Request Revision</span>
                            </button>
                          </div>
                        </div>

                        <p className="font-mono text-[11px] text-[#71717A] tabular-nums">
                          Company: {order.companyName} · Recipient: {order.recipientName} · Tracking Email:{' '}
                          {order.contactEmailMasked} · Destination: {order.deliveryDestination}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeOwnerModule === 'media-vault' && (
            <OwnerMediaVaultPanel
              boardToken={boardToken}
              onBackToLiveFeed={() => selectOwnerModule('live-feed')}
            />
          )}

          {activeOwnerModule === 'live-feed' && (
            <>
              <OwnerCctvWallPanel
                boardToken={boardToken}
                frames={cctvFrames}
                onFramesUpdated={setCctvFrames}
                securityAlarm={securityAlarm}
                backendTelemetry={backendTelemetry}
                onOpenMediaVault={() => selectOwnerModule('media-vault')}
              />

              {backendTelemetry && (
                <div className="rounded-xl border border-sky-400/30 bg-[#0E1220] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#D4AF37]">
                        <Server className="h-4 w-4" />
                        <span>Live All-Systems Backend Monitor</span>
                      </span>
                      <span className="font-mono text-[#CBD5E1] tabular-nums">
                        {backendTelemetry.subsystems.filter((s) => s.status === 'operational').length}/
                        {backendTelemetry.subsystems.length} subsystems operational
                      </span>
                      <span aria-hidden="true" className="text-white/25">·</span>
                      <span className="font-mono text-emerald-300 tabular-nums">
                        {backendTelemetry.requests.avgLatencyMs}ms avg · {backendTelemetry.memory.heapUsedMb}MB heap
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectOwnerModule('backend-monitor')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>Open Full Backend Monitor &amp; Controls</span>
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3 lg:grid-cols-6 font-mono tabular-nums">
                    <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2">
                      <p className="text-[10px] text-[#71717A]">Member Accounts</p>
                      <p className="font-semibold text-[#FAFAFA]">
                        {backendTelemetry.storeStats.userAccountsCount ?? 0} registered
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2">
                      <p className="text-[10px] text-[#71717A]">Payments &amp; IAP</p>
                      <p className="font-semibold text-emerald-300">
                        ${(backendTelemetry.storeStats.paymentsGrossUsd ?? 0).toLocaleString()} ·{' '}
                        {backendTelemetry.storeStats.paymentsCompletedCount ?? 0} paid
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2">
                      <p className="text-[10px] text-[#71717A]">Notifications</p>
                      <p className="font-semibold text-sky-300">
                        {backendTelemetry.storeStats.notificationsUnreadCount ?? 0} unread /{' '}
                        {backendTelemetry.storeStats.notificationsTotalCount ?? 0}
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2">
                      <p className="text-[10px] text-[#71717A]">Permits &amp; Insurance</p>
                      <p className="font-semibold text-[#D4AF37]">
                        {backendTelemetry.storeStats.corporatePermitsActiveCount ?? 0} permits ·{' '}
                        {backendTelemetry.storeStats.corporateInsuranceCount ?? 0} ins
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2">
                      <p className="text-[10px] text-[#71717A]">Store Reviewer</p>
                      <p className="font-semibold text-[#FAFAFA]">
                        {backendTelemetry.storeStats.storeReviewerEnabled ? 'Sandbox Active' : 'Paused'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2">
                      <p className="text-[10px] text-[#71717A]">Traffic &amp; Store</p>
                      <p className="font-semibold text-[#D4AF37]">
                        {backendTelemetry.requests.requestsLastMinute} req/m · {backendTelemetry.storeStats.storeFileKb}KB
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Direct Owner Amount Adjuster, Founder Bank & Gaming Monitor Quick-Action Bar */}
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-500/40 bg-[#0D1A18] p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    PRIVATE OWNER MONEY, AMOUNT &amp; CASINO CONTROLS
                  </p>
                  <h3 className="font-display text-base font-bold text-[#FAFAFA]">
                    Adjust Payable Amounts, Mall Prices, User Wallet Money &amp; Founder Bank Account
                  </h3>
                  <p className="text-xs text-[#CBD5E1]">
                    Scale prices across checkout packages and Market Hub Mall, add custom invoice amounts, edit your permanent Founder Bank &amp; M-Pesa details, or monitor Gaming Zone &amp; Casino wagers.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      selectOwnerModule('global-finance-lang');
                      window.setTimeout(() => {
                        document.getElementById('owner-amount-adjuster')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 120);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-2 text-xs font-bold text-[#09090B] hover:bg-emerald-300 whitespace-nowrap"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Open Amount Adjuster</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectOwnerModule('global-finance-lang')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/25 whitespace-nowrap"
                  >
                    <span>Founder Bank &amp; M-Pesa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectOwnerModule('gaming-monitor')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Gaming Monitor</span>
                  </button>
                </div>
              </div>

              {/* Live Autonomous Website Auto-Fix & Owner Feedback Feed */}
              <div className="rounded-xl border border-emerald-500/30 bg-[#111114] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                      <Wrench className="h-4 w-4" />
                      <span>Autonomous Auto-Fix &amp; Owner Live Feedback</span>
                    </span>
                    <span className="font-mono text-[#FAFAFA] tabular-nums">
                      {autoFixReports.filter((r) => !r.acknowledged).length} unreviewed · {autoFixReports.length} total logged
                    </span>
                    <span aria-hidden="true" className="text-white/25">·</span>
                    <span className="font-mono text-emerald-300 tabular-nums">
                      {autoFixReports.reduce((acc, r) => acc + (r.repairedCount || 0), 0)} verified repairs
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={autoFixSweepBusy}
                      onClick={() => void handleQuickAutoFixSweep()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${autoFixSweepBusy ? 'animate-spin' : ''}`} />
                      <span>{autoFixSweepBusy ? 'Running Sweep...' : 'Run Backend Auto-Fix Sweep'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCareInitialSubTab('autofix');
                        selectOwnerModule('customer-care');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                    >
                      <span>Open Full Auto-Fix &amp; Feedback Console</span>
                    </button>
                  </div>
                </div>

                {autoFixReports.length === 0 ? (
                  <p className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-[#A1A1AA]">
                    Website Auto-Fix Watchdog and 10-minute backend integrity sweep are active. Crash recoveries, route/scroll repairs, and direct user feedback notes appear here immediately.
                  </p>
                ) : (
                  <div className="grid gap-2 md:grid-cols-3">
                    {autoFixReports.slice(0, 3).map((rep) => (
                      <div
                        key={rep.id}
                        className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="font-bold text-[#D4AF37]">{rep.reportRef}</span>
                          <span className={rep.acknowledged ? 'text-[#71717A]' : 'text-emerald-400'}>
                            {rep.acknowledged ? 'Reviewed' : 'Live New'} · #{rep.route}
                          </span>
                        </div>
                        <p className="font-medium text-[#FAFAFA] line-clamp-1">{rep.issueDetected}</p>
                        <p className="text-[11px] text-[#A1A1AA] line-clamp-2">
                          {rep.feedbackMessage ? `Feedback (${rep.reporterName}): ${rep.feedbackMessage}` : rep.fixApplied}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {pendingPlatesCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 text-[#FAFAFA]">
                    <Crown className="h-4 w-4 text-[#D4AF37] shrink-0" />
                    <span>
                      <strong className="text-[#D4AF37] tabular-nums">{pendingPlatesCount}</strong> physical platinum plate{' '}
                      {pendingPlatesCount === 1 ? 'application awaits' : 'applications await'} C.E.O THE FOUNDER approval.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectOwnerModule('vip-plates')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                  >
                    <span>Review CEO Plate Approvals</span>
                  </button>
                </div>
              )}
          {/* Owner Identity & Personal Details Card */}
          <div className="rounded-xl border border-[#D4AF37]/25 bg-[#111114] p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 font-display text-base font-bold text-[#D4AF37]">
                  {(ownerProfile?.fullName || 'O').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
                      {ownerProfile ? ownerProfile.fullName : 'Set Your Owner Name & Personal Details'}
                    </h2>
                    <span className="rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                      Verified Sole Owner
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#A1A1AA]">
                    {ownerProfile
                      ? `${ownerProfile.role} · ${ownerProfile.organization} · ${ownerProfile.email}`
                      : 'Complete your personal details below so all Live Activity records display under your name.'}
                  </p>
                </div>
              </div>

              {!editingProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileMessage(null);
                    setEditingProfile(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>Update My Details</span>
                </button>
              )}
            </div>

            {profileMessage && (
              <div
                className={`mt-4 flex items-center justify-between gap-2 rounded-lg border p-3 text-xs ${
                  profileMessage.type === 'success'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-red-500/40 bg-red-500/10 text-red-200'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {profileMessage.text}
                </span>
                <button
                  type="button"
                  onClick={() => setProfileMessage(null)}
                  className="text-current opacity-70 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label htmlFor="edit-full-name" className="block text-xs font-medium text-[#A1A1AA]">
                      Full Name
                    </label>
                    <input
                      id="edit-full-name"
                      type="text"
                      required
                      minLength={2}
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      placeholder="Your full name"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-email" className="block text-xs font-medium text-[#A1A1AA]">
                      Owner Email (Locked to Founder)
                    </label>
                    <input
                      id="edit-email"
                      type="email"
                      required
                      readOnly
                      value={editEmail || authStatus?.designatedFounderEmail || 'smartforxintelligent@gmail.com'}
                      className="mt-1.5 w-full rounded-lg border border-[#D4AF37]/35 bg-[#09090B] px-3 py-2 font-mono text-sm text-[#D4AF37] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-role" className="block text-xs font-medium text-[#A1A1AA]">
                      Title / Role
                    </label>
                    <input
                      id="edit-role"
                      type="text"
                      required
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value)}
                      placeholder="C.E.O & Founder"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-org" className="block text-xs font-medium text-[#A1A1AA]">
                      Organization
                    </label>
                    <input
                      id="edit-org"
                      type="text"
                      value={editOrganization}
                      onChange={(e) => setEditOrganization(e.target.value)}
                      placeholder="SMARTFORX INTELLIGENT"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-region" className="block text-xs font-medium text-[#A1A1AA]">
                      Region / Hub
                    </label>
                    <input
                      id="edit-region"
                      type="text"
                      value={editRegion}
                      onChange={(e) => setEditRegion(e.target.value)}
                      placeholder="Global"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-phone" className="block text-xs font-medium text-[#A1A1AA]">
                      Phone Number
                    </label>
                    <input
                      id="edit-phone"
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Your phone number"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="edit-bio" className="block text-xs font-medium text-[#A1A1AA]">
                    Personal Note / Executive Bio
                  </label>
                  <input
                    id="edit-bio"
                    type="text"
                    maxLength={240}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    placeholder="Private owner directive or personal credentials summary"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3">
                  {ownerProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        syncProfileForm(ownerProfile);
                        setEditingProfile(false);
                      }}
                      className="rounded-lg border border-white/15 px-4 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="rounded-lg bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                  >
                    {profileSaving ? 'Saving Details...' : 'Save My Details'}
                  </button>
                </div>
              </form>
            ) : (
              ownerProfile && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-lg border border-white/10 bg-[#09090B] p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] text-[#71717A]">
                      <UserCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <span>Full Name &amp; Role</span>
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#FAFAFA]">{ownerProfile.fullName}</p>
                    <p className="text-xs text-[#A1A1AA]">{ownerProfile.role}</p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#09090B] p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] text-[#71717A]">
                      <Mail className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <span>Verified Owner Email</span>
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-[#FAFAFA]">{ownerProfile.email}</p>
                    <p className="text-xs text-[#A1A1AA]">Sole authorized account</p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#09090B] p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] text-[#71717A]">
                      <Building2 className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <span>Organization &amp; Hub</span>
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#FAFAFA]">{ownerProfile.organization}</p>
                    <p className="flex items-center gap-1 text-xs text-[#A1A1AA]">
                      <Globe className="h-3 w-3" />
                      {ownerProfile.region}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#09090B] p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] text-[#71717A]">
                      <Phone className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <span>Contact &amp; Notes</span>
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#FAFAFA]">
                      {ownerProfile.phone || 'Not provided'}
                    </p>
                    <p className="truncate text-xs text-[#A1A1AA]">
                      {ownerProfile.bio || `Updated ${formatRelativeTime(ownerProfile.updatedAt)}`}
                    </p>
                  </div>
                </div>
              )
            )}
          </div>

          {/* Scope & Summary KPI Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/25 bg-[#111114] px-4 py-3">
            <p className="text-xs text-[#A1A1AA]">
              Watching live activity under <strong className="text-[#FAFAFA]">{ownerProfile?.fullName || 'Owner'}</strong> · Hidden from public visitors
            </p>
            <div className="flex gap-1.5 rounded-lg border border-white/10 bg-[#09090B] p-1">
              <button
                type="button"
                onClick={() => {
                  setFeedScope('all');
                  setSelectedSessionId(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  feedScope === 'all'
                    ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                All People &amp; Site Activity ({events.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedScope('mine');
                  setSelectedSessionId(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  feedScope === 'mine'
                    ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                My Owner Sessions Only
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
              <p className="text-xs text-[#A1A1AA]">Online Now</p>
              <p className="mt-1 font-mono text-3xl font-bold text-emerald-400 tabular-nums">{counts.online}</p>
              <p className="mt-1 text-xs text-[#71717A]">Active heartbeats</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
              <p className="text-xs text-[#A1A1AA]">Idle Sessions</p>
              <p className="mt-1 font-mono text-3xl font-bold text-amber-300 tabular-nums">{counts.idle}</p>
              <p className="mt-1 text-xs text-[#71717A]">&gt;2 min without interaction</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
              <p className="text-xs text-[#A1A1AA]">Past / Revoked</p>
              <p className="mt-1 font-mono text-3xl font-bold text-[#FAFAFA] tabular-nums">{counts.ended}</p>
              <p className="mt-1 text-xs text-[#71717A]">Closed sessions</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
              <p className="text-xs text-[#A1A1AA]">Recorded Actions</p>
              <p className="mt-1 font-mono text-3xl font-bold text-[#D4AF37] tabular-nums">{counts.totalEvents}</p>
              <p className="mt-1 text-xs text-[#71717A]">Live event ledger</p>
            </div>
          </div>

          {/* Interactive Animated Visual Surveillance Deck (Owner Quick Launchers) */}
          {showVisualDeck && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {OWNER_VISUAL_GALLERY.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectOwnerModule(item.id)}
                  className="group overflow-hidden rounded-xl border border-white/10 bg-[#111114] text-left transition-colors hover:border-[#D4AF37]"
                >
                  <AnimatedImage
                    src={item.image}
                    alt={item.alt}
                    variant={item.variant}
                    overlayMode={item.overlayMode}
                    containerClassName="aspect-[16/10] w-full"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/20 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] text-[#D4AF37]">{item.caption}</p>
                        <p className="truncate font-display text-sm font-semibold text-[#FAFAFA]">{item.title}</p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[#D4AF37] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </AnimatedImage>
                </button>
              ))}
            </div>
          )}

          {/* Category Velocity Breakdown + Private C.E.O Executive Directive Logger */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-white/10 bg-[#111114] p-5 lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#D4AF37]" />
                  <h2 className="font-display text-sm font-semibold text-[#FAFAFA]">
                    Live Activity Telemetry Breakdown
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                  Click any category bar to filter feed
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {activityBreakdown.buckets.map((bucket) => {
                  const selected = eventFilter === bucket.id;
                  return (
                    <button
                      key={bucket.id}
                      type="button"
                      onClick={() => setEventFilter(selected ? 'all' : bucket.id)}
                      className={`rounded-lg border p-3 text-left transition-colors ${
                        selected
                          ? 'border-[#D4AF37] bg-[#181611]'
                          : 'border-white/10 bg-[#09090B] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-[#FAFAFA]">{bucket.label}</span>
                        <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                          {bucket.count} ({bucket.pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(4, bucket.pct)}%` }}
                          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full bg-[#D4AF37]"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Recent 8-Slice Event Velocity Bars */}
              <div className="flex items-end gap-2 border-t border-white/10 pt-3">
                <span className="font-mono text-[10px] text-[#71717A] whitespace-nowrap shrink-0">
                  Recent Event Pulse
                </span>
                <div className="flex h-8 flex-1 items-end gap-1.5">
                  {velocitySeries.map((val, idx) => {
                    const maxVal = Math.max(1, ...velocitySeries);
                    const pct = Math.max(15, Math.round((val / maxVal) * 100));
                    return (
                      <div key={idx} className="flex h-full flex-1 items-end">
                        <div
                          className="w-full rounded-t bg-[#D4AF37]/75 transition-all"
                          style={{ height: `${pct}%` }}
                          title={`${val} recent events`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <form
              onSubmit={handleRecordExecutiveDirective}
              className="flex flex-col justify-between rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-5 lg:col-span-5 space-y-3"
            >
              <div>
                <p className="font-mono text-[11px] font-semibold text-[#D4AF37]">
                  Log Private C.E.O Executive Directive
                </p>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Seal an operational decision or authorization directly into your private owner ledger.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex gap-1.5 rounded-lg border border-white/10 bg-[#09090B] p-1">
                  {(['executive', 'security', 'commerce'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDirectiveCategory(cat)}
                      className={`flex-1 rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors ${
                        directiveCategory === cat
                          ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={2}
                  value={directiveText}
                  onChange={(e) => setDirectiveText(e.target.value)}
                  placeholder="e.g. Approved Nairobi HQ treasury reserve rebalancing threshold..."
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {directiveFeedback && (
                <p
                  className={`text-[11px] ${
                    directiveFeedback.type === 'success' ? 'text-emerald-300' : 'text-red-300'
                  }`}
                >
                  {directiveFeedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={directiveSaving || !directiveText.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{directiveSaving ? 'Sealing Directive...' : 'Seal Directive to Owner Ledger'}</span>
              </button>
            </form>
          </div>

          {/* Search & Status Filter */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#111114] p-1">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    statusFilter === f.id
                      ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#71717A]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search people, devices, routes, or tasks..."
                className="w-full rounded-lg border border-white/15 bg-[#111114] py-2 pl-9 pr-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          {sessionActionError && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
              {sessionActionError}
            </div>
          )}
          {sessionActionNotice && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              {sessionActionNotice}
            </div>
          )}

          {/* Split View: Sessions (Left) + Live Action Feed (Right) */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114] lg:col-span-6">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#D4AF37]" />
                  <h2 className="font-display text-base font-semibold text-[#FAFAFA]">
                    {feedScope === 'mine' ? 'My Sessions' : 'Active People & Sessions'} ({filteredSessions.length})
                  </h2>
                </div>
                {selectedSessionId && (
                  <button
                    type="button"
                    onClick={() => setSelectedSessionId(null)}
                    className="text-xs font-medium text-[#D4AF37] hover:underline"
                  >
                    Show All Sessions
                  </button>
                )}
              </div>

              {filteredSessions.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#A1A1AA]">
                  No sessions match this filter yet.
                </div>
              ) : (
                <div className="max-h-[560px] divide-y divide-white/10 overflow-y-auto">
                  {filteredSessions.map((session) => {
                    const badge = statusBadgeStyle(session.status);
                    const isSelected = selectedSessionId === session.id;
                    const canRevoke = session.status === 'online' || session.status === 'idle';
                    return (
                      <div
                        key={session.id}
                        className={`p-5 transition-colors ${isSelected ? 'bg-[#19191F]' : 'hover:bg-white/[0.02]'}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedSessionId(isSelected ? null : session.id)}
                            className="flex-1 text-left"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-semibold text-[#FAFAFA]">
                                {session.name}
                              </span>
                              <span
                                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${
                                  session.isOwner
                                    ? 'border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#D4AF37]'
                                    : 'border-white/15 bg-white/5 text-[#D4D4D8]'
                                }`}
                              >
                                {session.isOwner ? 'Owner' : session.role || 'Visitor'}
                              </span>
                              <span
                                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#A1A1AA]">
                              {session.email} · {session.role} · {session.organization || 'SMARTFORX INTELLIGENT'} · {session.region}
                            </p>
                          </button>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {canRevoke && (
                              <button
                                type="button"
                                disabled={revokingId === session.id}
                                onClick={() => handleRevokeSession(session.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/10 disabled:opacity-50"
                              >
                                <ShieldOff className="h-3 w-3" />
                                <span>{revokingId === session.id ? 'Revoking...' : 'Revoke'}</span>
                              </button>
                            )}
                            {!session.isOwner && (
                              <button
                                type="button"
                                disabled={removingSessionId === session.id}
                                onClick={() => handleRemoveSession(session.id, session.email)}
                                className="inline-flex items-center gap-1 rounded-md border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-200 hover:bg-red-500/20 disabled:opacity-50"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>{removingSessionId === session.id ? 'Removing...' : 'Remove'}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 rounded-lg border border-white/10 bg-[#09090B] p-3">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono text-[#D4AF37]">#{session.currentRoute}</span>
                            <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                              {session.deviceLabel}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#E4E4D7]">{session.currentTask}</p>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#71717A] tabular-nums">
                          <span>Signed in {new Date(session.loggedInAt).toLocaleTimeString()}</span>
                          <span>Last active: {formatRelativeTime(session.lastActiveAt)}</span>
                          <span>{session.actionsCount} actions</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live Activity Feed Column */}
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114] lg:col-span-6">
              <div className="space-y-3 border-b border-white/10 px-5 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#D4AF37]" />
                    <h2 className="font-display text-base font-semibold text-[#FAFAFA]">
                      {selectedSession
                        ? feedScope === 'mine'
                          ? `My Actions (${selectedSession.deviceLabel})`
                          : `Actions (${selectedSession.name} · ${selectedSession.deviceLabel})`
                        : feedScope === 'mine'
                        ? 'My Live Activity Stream'
                        : 'Live People & Site Activity Stream'}
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-[#71717A] tabular-nums">
                    {visibleEvents.length} events
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All Events' },
                      { id: 'commerce', label: 'Mall & Leads' },
                      { id: 'hospital', label: 'Hospital' },
                      { id: 'church', label: 'Church' },
                      { id: 'broadcast', label: 'Broadcast 5K' },
                      { id: 'band', label: 'Band Studio' },
                      { id: 'studio', label: 'Studio Rigs' },
                      { id: 'support', label: 'Care Desk' },
                      { id: 'autofix', label: 'Auto-Fix & Feedback' },
                      { id: 'community', label: 'Community' },
                      { id: 'legal', label: 'Legal & IP' },
                      { id: 'security', label: 'Security' },
                      { id: 'ai', label: 'AI Runs' },
                      { id: 'session', label: 'Sessions' },
                    ] as {
                      id:
                        | 'all'
                        | 'commerce'
                        | 'hospital'
                        | 'church'
                        | 'broadcast'
                        | 'band'
                        | 'studio'
                        | 'support'
                        | 'autofix'
                        | 'community'
                        | 'legal'
                        | 'security'
                        | 'ai'
                        | 'session';
                      label: string;
                    }[]
                  ).map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setEventFilter(chip.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        eventFilter === chip.id
                          ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                          : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {visibleEvents.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#A1A1AA]">
                  {feedScope === 'mine'
                    ? 'No personal activity recorded yet for this selection.'
                    : 'No live visitor or site activity recorded yet for this selection.'}
                </div>
              ) : (
                <div className="max-h-[560px] divide-y divide-white/10 overflow-y-auto">
                  {visibleEvents.map((evt) => (
                    <div key={evt.id} className="p-4 text-xs">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#FAFAFA]">{evt.userName}</span>
                          <span className="rounded-md border border-white/10 bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] text-[#D4AF37]">
                            #{evt.route}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#71717A] tabular-nums">
                          <Clock className="h-3 w-3" />
                          {new Date(evt.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-[#E4E4D7]">{evt.summary}</p>
                      <p className="mt-0.5 text-[#A1A1AA]">
                        {evt.userRole} · {evt.userEmail} · {evt.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Registered Clients & Employees Directory (Owner-Only Removal Control) */}
          <div className="overflow-hidden rounded-xl border border-[#D4AF37]/30 bg-[#111114]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-[#D4AF37]" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#FAFAFA]">
                    Registered Clients &amp; Employees ({registeredAccounts.length})
                  </h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Owner-only removal lock active: registered clients and employees cannot delete themselves. Only you ({authStatus?.designatedFounderEmail || 'smartforxintelligent@gmail.com'}) can permanently remove an account.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300">
                <Lock className="h-3 w-3" />
                <span>Owner-Only Removal Desk</span>
              </span>
            </div>

            {registeredAccounts.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#A1A1AA]">
                No registered client or employee accounts yet. When any client or employee creates an account or signs in, they appear here automatically for Owner supervision and removal control.
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {registeredAccounts
                  .filter((acct) => {
                    const q = searchQuery.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      acct.name.toLowerCase().includes(q) ||
                      acct.email.toLowerCase().includes(q) ||
                      acct.organization.toLowerCase().includes(q) ||
                      acct.role.toLowerCase().includes(q) ||
                      acct.region.toLowerCase().includes(q)
                    );
                  })
                  .map((acct) => (
                    <div
                      key={acct.id}
                      className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center hover:bg-white/[0.02]"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-semibold text-[#FAFAFA]">
                            {acct.name}
                          </span>
                          <span className="rounded-md border border-white/15 bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-[#D4AF37]">
                            {acct.isReviewer ? 'Store Reviewer' : acct.role}
                          </span>
                          <span className="font-mono text-xs text-[#A1A1AA]">{acct.email}</span>
                        </div>
                        <p className="text-xs text-[#A1A1AA]">
                          {acct.organization} · {acct.region} · Registered{' '}
                          {new Date(acct.createdAt).toLocaleDateString()} · Last sign-in{' '}
                          {formatRelativeTime(acct.lastLoginAt)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={removingAccountId === acct.id}
                        onClick={() => handleRemoveAccount(acct.id, acct.email)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <UserX className="h-3.5 w-3.5" />
                        <span>{removingAccountId === acct.id ? 'Removing...' : 'Remove Account'}</span>
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
