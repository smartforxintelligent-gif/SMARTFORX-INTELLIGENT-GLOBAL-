export type AppRoute =
  | 'overview'
  | 'market-mall'
  | 'church-activities'
  | 'broadcast'
  | 'band-music'
  | 'research-hub'
  | 'partner-directory'
  | 'solutions'
  | 'omni-core'
  | 'industries'
  | 'lab'
  | 'activity'
  | 'demo';

export type WorkspaceTab =
  | 'command'
  | 'predict'
  | 'conflict'
  | 'simulator'
  | 'forecasting'
  | 'creative-studio'
  | 'workflows'
  | 'forensics'
  | 'orchestrator'
  | 'government'
  | 'integrity'
  | 'impact'
  | 'board';

export type OwnerModuleId =
  | 'live-feed'
  | 'intrusion-defense'
  | 'private-office'
  | 'backend-monitor'
  | 'customer-care'
  | 'hospital-ops'
  | 'church-activities'
  | 'broadcast-studio'
  | 'band-studio'
  | 'media-vault'
  | 'vault-archive'
  | 'vip-plates'
  | 'global-holidays'
  | 'sha256'
  | 'predictive-csv'
  | 'forensic-scanner'
  | 'conflict-zopa'
  | 'site-editor'
  | 'building-floors'
  | 'market-mall'
  | 'mall-flyers'
  | 'gaming-monitor'
  | 'partner-tier'
  | 'global-finance-lang';

export type CurrencyCode = string;

export type SessionStatus = 'online' | 'idle' | 'signed_out' | 'revoked';

export interface FounderProfile {
  fullName: string;
  email: string;
  role: string;
  organization: string;
  region: string;
  phone?: string;
  bio?: string;
  claimedAt: string;
  updatedAt: string;
}

export interface LoggedInSession {
  id: string;
  name: string;
  email: string;
  role: string;
  organization?: string;
  region: string;
  status: SessionStatus;
  currentRoute: AppRoute;
  currentTask: string;
  loggedInAt: string;
  lastActiveAt: string;
  loggedOutAt?: string;
  actionsCount: number;
  deviceLabel: string;
  isOwner?: boolean;
}

export interface ActivityEvent {
  id: string;
  sessionId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  eventType:
    | 'login'
    | 'logout'
    | 'revoked'
    | 'navigate'
    | 'prediction'
    | 'conflict'
    | 'scenario'
    | 'workflow'
    | 'forensics'
    | 'module'
    | 'case_study'
    | 'chat'
    | 'lead'
    | 'partner'
    | 'security'
    | 'export'
    | 'endorsement'
    | 'vip'
    | 'marketing'
    | 'mall'
    | 'hospital'
    | 'church'
    | 'broadcast'
    | 'band'
    | 'research'
    | 'backend'
    | 'support'
    | 'community'
    | 'legal'
    | 'studio'
    | 'autofix'
    | 'feedback'
    | 'locale'
    | 'wallet'
    | 'cctv';
  summary: string;
  route: string;
  detail: string;
  timestamp: string;
  isOwner?: boolean;
}

export type CctvCameraChannel =
  | 'CAM-01-OVERVIEW'
  | 'CAM-02-MALL'
  | 'CAM-03-OMNI'
  | 'CAM-04-HOSPITAL'
  | 'CAM-05-CHURCH'
  | 'CAM-06-BROADCAST'
  | 'CAM-07-BAND'
  | 'CAM-08-SECURITY';

export interface CctvActivityFrame {
  id: string;
  cameraChannel: CctvCameraChannel;
  cameraLabel: string;
  sessionId: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  route: string;
  workspaceTab?: string;
  actionType:
    | 'navigation'
    | 'click'
    | 'search'
    | 'form_submit'
    | 'scroll'
    | 'media_stream'
    | 'security_probe'
    | 'security_sweep';
  severity: 'normal' | 'warning' | 'critical';
  summary: string;
  detail: string;
  viewportLabel?: string;
  maskedIp?: string;
  timestamp: string;
  isOwner?: boolean;
}

export interface SystemSecurityWarning {
  id: string;
  title: string;
  message: string;
  severity: 'warning' | 'critical';
  route: string;
  issuedBy: string;
  issuedAt: string;
  expiresAt: string;
}

export type OwnerMediaKind = 'video' | 'audio';

export interface OwnerMediaItem {
  id: string;
  kind: OwnerMediaKind;
  title: string;
  notes: string;
  cameraChannel: CctvCameraChannel;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  hasVideoTrack: boolean;
  hasAudioTrack: boolean;
  source: 'live-capture' | 'upload';
  createdAt: string;
  recordedBy: string;
}

export interface OwnerMediaVaultSettings {
  cameraEnabled: boolean;
  audioEnabled: boolean;
  autoSaveRecordings: boolean;
  defaultChannel: CctvCameraChannel;
  updatedAt: string;
}

export interface IndustryVertical {
  id: string;
  name: string;
  sectorTag: string;
  categoryGroup?: 'public' | 'enterprise' | 'infrastructure';
  problem: string;
  solution: string;
  impactMetric: string;
  avgMonthlySavingsUsd: number;
  roiMetricLabel: string;
  defaultTelemetry: {
    monthlyVolume: number;
    errorIncidents: number;
    backlogHours: number;
  };
  sampleCsv: string;
}

export interface SolutionItem {
  index: string;
  id: string;
  title: string;
  moduleKey: string;
  problem: string;
  mechanism: string;
  outcome: string;
}

export interface GlobalHub {
  id: string;
  city: string;
  region: string;
  role: string;
  uptime: string;
  latencyMs: number;
}

export interface PredictionFinding {
  horizon: string;
  finding: string;
  severity: string;
}

export interface PredictionResult {
  riskScore: number;
  statusLabel: string;
  executiveSummary: string;
  predictions: PredictionFinding[];
  automationAction: string;
  estimatedMonthlySavingsUsd: number;
  industry: string;
  organization: string;
  region: string;
  rowsAnalyzed: number;
  timestamp: string;
}

export interface ConflictZopaZone {
  issue: string;
  partyAPosition: string;
  partyBPosition: string;
  bridgeTerms: string;
  mutualGainPct: number;
}

export interface ConflictSettlementOption {
  tierLabel: string;
  title: string;
  termsSummary: string;
  tradeoffs: string;
  complianceGuarantees: string;
  acceptanceProbabilityPct: number;
}

export interface ConflictMilestone {
  phase: string;
  deadlineDays: number;
  verificationRule: string;
  escalationCircuitBreaker: string;
}

export interface ConflictResolutionResult {
  id: string;
  disputeTitle: string;
  conflictCategory: string;
  partyAName: string;
  partyBName: string;
  partyALeverage: number;
  partyBLeverage: number;
  urgencyPct: number;
  convergenceScore: number;
  deescalationDays: number;
  executiveSummary: string;
  zopaZones: ConflictZopaZone[];
  settlementOptions: ConflictSettlementOption[];
  bindingMilestones: ConflictMilestone[];
  accordDraft: string;
  accordDigest: string;
  createdAt: string;
}

export interface ScenarioDayPoint {
  dayLabel: string;
  baselineRisk: number;
  omniMitigatedRisk: number;
}

export interface ScenarioCascadeImpact {
  department: string;
  baselineLossPct: number;
  mitigatedLossPct: number;
  triggerRule: string;
}

export interface ScenarioCircuitBreaker {
  ruleName: string;
  threshold: string;
  autonomousAction: string;
  status: string;
}

export interface ScenarioSimulationResult {
  id: string;
  organization: string;
  sector: string;
  shocks: string[];
  severityPct: number;
  horizonDays: number;
  circuitBreakersEnabled: boolean;
  resilienceScore: number;
  exposureAvoidedUsd: number;
  executiveVerdict: string;
  survivalCurve: ScenarioDayPoint[];
  cascadeImpacts: ScenarioCascadeImpact[];
  circuitBreakers: ScenarioCircuitBreaker[];
  executivePlaybook: string[];
  timestamp: string;
}

export interface WorkflowNode {
  id: string;
  stage: string;
  agentRole: string;
  condition: string;
  action: string;
  latencyMs: number;
  fallbackAction: string;
}

export interface WorkflowBlueprintResult {
  id: string;
  title: string;
  sector: string;
  triggerCondition: string;
  slaWindow: string;
  escalationTarget: string;
  policySummary: string;
  slaCompliancePct: number;
  nodes: WorkflowNode[];
  ruleDigest: string;
  createdAt: string;
}

export interface ForensicRowFinding {
  rowIndex: number;
  reference: string;
  entity: string;
  amountUsd: number;
  timestampLabel: string;
  verdict: 'Verified Clean' | 'Duplicate Ref' | 'Structuring Risk' | 'Statistical Outlier' | 'Off-Hours Anomaly';
  riskScore: number;
  flags: string[];
}

export interface ForensicScanResult {
  scanId: string;
  fileName: string;
  totalRows: number;
  flaggedCount: number;
  totalVolumeUsd: number;
  atRiskVolumeUsd: number;
  batchSha256: string;
  executiveVerdict: string;
  flaggedPatterns: string[];
  remediationChecklist: string[];
  rows: ForensicRowFinding[];
  scannedAt: string;
}

export interface CaseStudyBriefing {
  title: string;
  problemStatement: string;
  omniSolution: string;
  quantifiedOutcome: string;
  paybackMonths: number;
  annualSavingsUsd: number;
  companyName: string;
  industry: string;
  region: string;
  generatedAt: string;
}

export interface PitchSlide {
  number: string;
  title: string;
  subtitle: string;
  points: string[];
  highlightStat?: string;
  speakerNote: string;
}

export interface CountyCommandNode {
  slug: string;
  name: string;
  country: string;
  institutionsCount: number;
  activeWorkflows: number;
  riskIndex: number;
  monthlySavingsKes: number;
  topAlert: string;
}

export interface DemoLead {
  id: string;
  name: string;
  email: string;
  company: string;
  industry: string;
  challenge: string;
  region: string;
  createdAt: string;
}

export interface PartnerAccount {
  id: string;
  organization: string;
  contactName: string;
  email: string;
  phone: string;
  region: string;
  subdomainSlug: string;
  commissionRate: number;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actor: string;
  category: 'prediction' | 'security' | 'lead' | 'partner' | 'system';
  detail: string;
  timestamp: string;
}

export interface EndorsementItem {
  id: string;
  authorName: string;
  role: string;
  organization: string;
  sector: string;
  region: string;
  rating: number;
  beforeState: string;
  changeApplied: string;
  quantifiedOutcome: string;
  quote: string;
  recommendCount: number;
  createdAt: string;
}

export interface EndorsementStats {
  totalEndorsements: number;
  totalVotes: number;
  averageRating: number;
  recommendPct: number;
}

export type VipTierId = 'founder-black' | 'platinum-vip' | 'executive-council' | 'sovereign-chairman';

export interface VipTierInfo {
  id: VipTierId;
  name: string;
  priceLabel: string;
  cadence: string;
  slaResponse: string;
  allocationScope: string;
  highlights: string[];
}

export interface VipCredentialPass {
  id: string;
  passCode: string;
  cardNumber: string;
  validThru: string;
  cardFinish: 'platinum' | 'obsidian' | 'sovereign';
  hallmarkSeal: string;
  seatNumber: number;
  totalSeats: number;
  memberName: string;
  executiveTitle: string;
  organization: string;
  sector: string;
  tierId: VipTierId;
  tierName: string;
  preferredHub: string;
  slaGuarantee: string;
  conciergeLead: string;
  verificationDigest: string;
  integritySeal: string;
  issuedAt: string;
}

export type VipPlateDeliveryMethod = 'courier' | 'hub_pickup';

export type VipPlateApprovalStatus =
  | 'Pending C.E.O The Founder Approval'
  | 'Approved by C.E.O The Founder'
  | 'Revision Requested';

export interface VipPlateOrder {
  id: string;
  orderCode: string;
  passCode: string;
  cardNumberMasked: string;
  plateMaterial: 'PT-999.5 Brushed Platinum' | 'Obsidian Titanium & 24K Gold';
  engravingName: string;
  companyName: string;
  recipientName: string;
  contactEmailMasked: string;
  deliveryMethod: VipPlateDeliveryMethod;
  deliveryDestination: string;
  dispatchWindow: string;
  status:
    | 'Awaiting C.E.O The Founder Approval'
    | 'Queued for Laser Engraving'
    | 'Engraving Complete'
    | 'Dispatched via Sovereign Courier'
    | 'Revision Requested';
  approvalStatus: VipPlateApprovalStatus;
  approvedBy?: string;
  approvedAt?: string;
  ceoNote?: string;
  fabricationSeal: string;
  createdAt: string;
  updatedAt?: string;
}

export interface VipCardVerifyResult {
  verified: boolean;
  integrityValid: boolean;
  statusLabel: string;
  pass?: VipCredentialPass;
  plateOrder?: VipPlateOrder;
  checkedAt: string;
}

export interface VipConciergeBrief {
  briefingId: string;
  organization: string;
  tierName: string;
  protocolTitle: string;
  architectAssigned: string;
  responseSlaMinutes: number;
  executiveSummary: string;
  roadmap48h: { hourWindow: string; action: string; deliverable: string }[];
  sovereignGuarantees: string[];
  digest: string;
  generatedAt: string;
}

export type AdTierId = 'starter' | 'growth' | 'enterprise' | 'premium';

export interface AdvertisingFeeTier {
  id: AdTierId;
  name: string;
  tagline: string;
  feeUsd: number;
  cadence: string;
  platformsCount: number;
  platformsIncluded: MarketingPlatformId[];
  reachSummary: string;
  placementLabel: string;
}

export type MarketingPlatformId =
  | 'linkedin'
  | 'x'
  | 'whatsapp'
  | 'reddit'
  | 'medium'
  | 'shortVideo';

export interface MarketingPlatformPost {
  platform: MarketingPlatformId;
  label: string;
  headline: string;
  body: string;
  hashtags: string[];
  ctaUrl: string;
}

export interface MarketingCampaignPack {
  campaignId: string;
  tierId: AdTierId;
  tierName: string;
  feeUsd: number;
  cadence: string;
  advertiserEmailMasked?: string;
  sector: string;
  angle: string;
  headline: string;
  summary: string;
  posts: MarketingPlatformPost[];
  generatedAt: string;
}

export interface SyndicatedDispatch {
  id: string;
  tierId: AdTierId;
  tierName: string;
  feeUsd: number;
  billingStatus: 'Allocated' | 'Auto-Billed';
  advertiserEmailMasked?: string;
  sector: string;
  headline: string;
  summary: string;
  platformsTargeted: MarketingPlatformId[];
  rssPath: string;
  sitemapPath: string;
  pingResults: { channel: string; status: string }[];
  digest: string;
  sourceMode: 'manual' | 'autopilot';
  publishedAt: string;
}

export interface MarketingAutopilotState {
  enabled: boolean;
  intervalHours: number;
  cyclesCompleted: number;
  lastRunAt: string | null;
  nextSector: string;
  tierId: AdTierId;
  tierName: string;
  feeUsd: number;
}

export type MallSocialChannelId =
  | 'facebook'
  | 'instagram'
  | 'whatsapp'
  | 'x'
  | 'linkedin'
  | 'tiktok'
  | 'telegram';

export type MallMarketplaceId =
  | 'jumia'
  | 'kilimall'
  | 'facebookMarketplace'
  | 'shopify'
  | 'woocommerce';

export interface MallBrandConfig {
  mallName: string;
  domain: string;
  logoDataUrl: string | null;
  facebookPageUrl: string;
  facebookConnected: boolean;
  instagramHandle: string;
  whatsappBusinessNumber?: string;
  updatedAt: string;
}

export interface MallPrivateChannelRule {
  activated: boolean;
  privateUrl?: string;
  handle?: string;
  updatedAt: string;
}

export interface MallChannelControlConfig {
  privateModeOnly: boolean;
  ownerCanActivateOnly: boolean;
  socials: Record<MallSocialChannelId, MallPrivateChannelRule>;
  marketplaces: Record<MallMarketplaceId, MallPrivateChannelRule>;
  activatedSocialsCount: number;
  activatedMarketplacesCount: number;
  updatedAt: string;
}

export interface MallListing {
  id: string;
  slug: string;
  title: string;
  description: string;
  priceUsd: number;
  priceKes: number;
  currency: CurrencyCode;
  stockQty: number;
  wing: string;
  vendorName: string;
  imageUrl: string;
  hashtags: string[];
  socialChannels: MallSocialChannelId[];
  marketplaces: MallMarketplaceId[];
  autoSyncInventoryPrice: boolean;
  syncStatusSummary: string;
  shareCount: number;
  inquiryCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MallVendorSuite {
  id: string;
  suiteCode: string;
  businessName: string;
  ownerName: string;
  category: string;
  contactEmail: string;
  phone: string;
  status: 'Active Pavilion' | 'Verified Partner';
  createdAt: string;
}

export interface MallBusinessActivity {
  id: string;
  activityType:
    | 'listing_published'
    | 'social_broadcast'
    | 'marketplace_sync'
    | 'buyer_order'
    | 'vendor_registered'
    | 'brand_updated';
  title: string;
  detail: string;
  channelsCount: number;
  marketplacesCount: number;
  listingSlug?: string;
  digest: string;
  timestamp: string;
}

export interface MallOrder {
  id: string;
  orderRef: string;
  listingId: string;
  listingSlug: string;
  listingTitle: string;
  buyerName: string;
  contact: string;
  quantity: number;
  totalUsd: number;
  totalKes: number;
  notes?: string;
  status: 'Pending Review' | 'Confirmed' | 'Dispatched' | 'Fulfilled';
  createdAt: string;
  updatedAt: string;
}

export interface PlatformPulse {
  indexedSectorsCount: number;
  defenseLayersActive: number;
  encryptionStandard: string;
  auditChainVerified: boolean;
  chainedAuditEntries: number;
  workflowBlueprintsCount: number;
  conflictAccordsCount: number;
  mallListingsCount: number;
  mallOrdersCount: number;
  globalHubsCount: number;
  generatedAt: string;
}

export interface MissionModuleStep {
  stepOrder: number;
  moduleName: string;
  route: AppRoute;
  workspaceTab?: WorkspaceTab;
  actionDirective: string;
  expectedImpact: string;
}

export interface MissionCheckpoint {
  hourWindow: string;
  ownerRole: string;
  deliverable: string;
}

export interface ExecutiveMissionBrief {
  missionId: string;
  missionTitle: string;
  sector: string;
  region: string;
  horizonDays: number;
  readinessScore: number;
  projectedAnnualSavingsUsd: number;
  executiveDirective: string;
  moduleChain: MissionModuleStep[];
  checkpoints48h: MissionCheckpoint[];
  missionDigest: string;
  generatedAt: string;
}

export interface AssistantSuggestedAction {
  label: string;
  route: AppRoute;
  workspaceTab?: WorkspaceTab;
}

export type AssistantFixActionId =
  | 'full-heal'
  | 'repair-navigation'
  | 'sync-mall'
  | 'reset-audio'
  | 'rearm-workflows'
  | 'explain-platform';

export interface AssistantFixAction {
  id: AssistantFixActionId;
  label: string;
  detail?: string;
}

export interface DiagnosticCheckItem {
  area: string;
  status: 'healthy' | 'repaired' | 'attention';
  detail: string;
}

export interface DiagnoseAndFixResponse {
  ok: boolean;
  issueSummary: string;
  rootCause: string;
  resolutionSummary: string;
  repairedCount: number;
  checks: DiagnosticCheckItem[];
  suggestedActions: AssistantSuggestedAction[];
  fixActions: AssistantFixAction[];
  latencyMs: number;
}

export type IntegrityOffenseCategory =
  | 'corruption_bribery'
  | 'cyber_hacking'
  | 'unauthorized_copying'
  | 'ledger_forgery'
  | 'unauthorized_access';

export type IntegrityCaseStatus =
  | 'Logged · Under Criminal Investigation'
  | 'Escalated to Law Enforcement'
  | 'Resolved & Archived';

export interface IntegrityCaseRecord {
  id: string;
  caseRef: string;
  category: IntegrityOffenseCategory;
  categoryLabel: string;
  severityLevel: 'SERIOUS CRIMINAL OFFENSE';
  subject: string;
  description: string;
  suspectReference: string;
  reporterEmailMasked: string;
  status: IntegrityCaseStatus;
  enforcementNote?: string;
  evidenceDigest: string;
  createdAt: string;
  updatedAt: string;
}

export interface CorruptionFreeCharterTelemetry {
  charterTitle: string;
  enforcementStatement: string;
  auditChainVerified: boolean;
  chainedEntries: number;
  blockedHackingProbes: number;
  quarantinedIpsCount: number;
  totalOffenseReports: number;
  escalatedCasesCount: number;
  updatedAt: string;
}

export type BrandLogoAnimationStyle =
  | 'liquid-shimmer'
  | 'orbital-pulse'
  | 'cyber-scan'
  | 'royal-float'
  | 'none';

export interface BrandLogoConfig {
  logoImageUrl: string | null;
  animationImageUrl: string | null;
  animationStyle: BrandLogoAnimationStyle;
  brImageUrl: string | null;
  brAnimationStyle: BrandLogoAnimationStyle;
  updatedAt: string;
  lockedToOwner?: boolean;
  ownerDisplayName?: string | null;
}

export interface FingerprintCredentialInfo {
  id: string;
  label: string;
  alg: number;
  createdAt: string;
  lastUsedAt: string | null;
  useCount: number;
  lastDeviceLabel: string | null;
}

export interface OwnerCredentialsVault {
  fullName: string | null;
  email: string | null;
  role: string;
  organization: string;
  fingerprintOnly?: boolean;
  fingerprintGateActive: boolean;
  fingerprintEnabled: boolean;
  fingerprintLabels: string[];
  hasEmergencyPasscode: boolean;
  emergencyHelpText?: string | null;
  ownerPhoneHint?: string | null;
  hasRecoveryKey: boolean;
  totpEnabled: boolean;
  liveTotpCode: string | null;
  totpSecondsRemaining: number;
  failedLoginAttempts: {
    id: string;
    action: string;
    detail: string;
    timestamp: string;
  }[];
  generatedAt: string;
}

export type HolidayRegion = 'Africa' | 'Europe' | 'Americas' | 'Asia-Pacific' | 'Middle East';

export interface GlobalCountryHoliday {
  countryCode: string;
  countryName: string;
  flagEmoji: string;
  region: HolidayRegion;
  holidayName: string;
  holidayCategory: 'National Day' | 'Independence' | 'International' | 'Cultural & Unity' | 'Heritage & Faith';
  dateIso: string;
  displayDate: string;
  isToday: boolean;
  daysUntil: number;
  officialWish: string;
}

export interface BackendRequestLogEntry {
  id: string;
  method: string;
  path: string;
  statusCode: number;
  latencyMs: number;
  category:
    | 'api'
    | 'mall'
    | 'hospital'
    | 'church'
    | 'broadcast'
    | 'band'
    | 'ai'
    | 'auth'
    | 'security'
    | 'system'
    | 'accounts'
    | 'payments'
    | 'notifications'
    | 'corporate'
    | 'legal'
    | 'support'
    | 'community'
    | 'community'
    | 'studio'
    | 'autofix';
  timestamp: string;
}

export interface BackendSubsystemHealth {
  id: string;
  name: string;
  status: 'operational' | 'degraded' | 'attention';
  latencyMs: number;
  detail: string;
}

export interface BackendTelemetrySnapshot {
  status: 'healthy' | 'elevated';
  uptimeSeconds: number;
  startedAt: string;
  nodeVersion: string;
  environment: string;
  memory: {
    rssMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
    externalMb: number;
  };
  requests: {
    totalApiRequests: number;
    requestsLastMinute: number;
    avgLatencyMs: number;
    p95LatencyMs: number;
    errorCount5xx: number;
    clientErrorCount4xx: number;
    activeSseClients: number;
  };
  storeStats: {
    storeFileKb: number;
    lastSavedAt: string | null;
    mallListingsCount: number;
    mallGroceryFoodCount: number;
    mallOrdersCount: number;
    mallVendorsCount: number;
    hospitalDepartmentsCount: number;
    hospitalAppointmentsCount: number;
    churchServicesCount: number;
    churchRsvpsCount: number;
    churchPrayersCount: number;
    broadcastChannelsConnected: number;
    broadcastChannelsTotal: number;
    broadcastDispatchesCount: number;
    bandTracksCount: number;
    bandTotalPlays: number;
    bandPlatformsConnected: number;
    bandPlatformsTotal: number;
    bandDispatchesCount: number;
    bandBookingsCount: number;
    bandVipSeatsRemaining: number;
    workflowsCount: number;
    conflictAccordsCount: number;
    auditEntriesCount: number;
    blockedThreatsCount: number;
    quarantinedIpsCount: number;
    userAccountsCount?: number;
    paymentsTotalCount?: number;
    paymentsCompletedCount?: number;
    paymentsGrossUsd?: number;
    paymentsGrossKes?: number;
    notificationsTotalCount?: number;
    notificationsUnreadCount?: number;
    corporatePermitsActiveCount?: number;
    corporatePermitsTotalCount?: number;
    corporateInsuranceCount?: number;
    storeReviewerEnabled?: boolean;
    careTicketsTotal?: number;
    careTicketsOpen?: number;
    communityCommentsTotal?: number;
    legalAgreementsCount?: number;
    studioEquipmentOnline?: number;
    studioEquipmentTotal?: number;
    bandRecordingSessionsCount?: number;
    autoFixReportsCount?: number;
    autoFixUnackedCount?: number;
  };
  subsystems: BackendSubsystemHealth[];
  recentRequests: BackendRequestLogEntry[];
  securityAlarm?: SecurityAlarmStatus;
  capturedAt: string;
}

export type BroadcastPlatformCategory = 'Video & Live' | 'Social & Community' | 'Audio & Podcasts' | 'Publishing & Feeds';

export type BroadcastFormatId = 'live-tv' | 'podcast' | 'short-video' | 'press-wire' | 'omni-drop';

export interface BroadcastChannelLink {
  id: string;
  platform: string;
  category: BroadcastPlatformCategory;
  handleOrEndpoint: string;
  channelUrl: string;
  shareUrlTemplate: string;
  studioUrl: string;
  audienceReachLabel: string;
  connected: boolean;
  updatedAt: string;
}

export interface BroadcastPlatformPost {
  channelId: string;
  platform: string;
  category: BroadcastPlatformCategory;
  headline: string;
  caption: string;
  hashtags: string[];
  launchShareUrl: string;
  channelUrl: string;
}

export interface BroadcastMediaDispatch {
  id: string;
  format: BroadcastFormatId;
  formatLabel: string;
  title: string;
  sector: string;
  summary: string;
  teleprompterScript: string;
  platformsCount: number;
  channelsTargeted: string[];
  estimatedReachLabel: string;
  digest: string;
  publishedAt: string;
}

export interface BroadcastOverviewResponse {
  channels: BroadcastChannelLink[];
  dispatches: BroadcastMediaDispatch[];
  stats: {
    connectedPlatforms: number;
    totalPlatforms: number;
    totalDispatches: number;
    rssFeedUrl: string;
    sitemapUrl: string;
  };
}

export interface BroadcastProductionResponse {
  productionId: string;
  format: BroadcastFormatId;
  formatLabel: string;
  title: string;
  sector: string;
  summary: string;
  teleprompterScript: string;
  podcastShowNotes: string;
  reelsShotList: string[];
  pressReleaseLead: string;
  platformPosts: BroadcastPlatformPost[];
  generatedAt: string;
}

export type BandReleaseFormatId = 'world-tour-live' | 'studio-album' | 'music-video-5k' | 'stem-pack' | 'omni-drop';
export type BandPlatformCategory = 'Streaming & Hi-Fi' | 'Live Video & Stage' | 'Social & Fanbase' | 'Independent & Direct';
export type BandVoiceLayer = 'Bass' | 'Tutter' | 'Altire' | 'Soprano';

export interface BandTrackItem {
  id: string;
  title: string;
  album: string;
  genre: string;
  bpm: number;
  musicalKey: string;
  durationSec: number;
  durationLabel: string;
  featuredArtist: string;
  moodLabel: string;
  coverAssetKey:
    | 'bandVinylAlbumCover'
    | 'bandLiveStageArena'
    | 'bandRecordingStudio'
    | 'bandDrumPercussionRig'
    | 'bandSynthBrassSuite'
    | 'bandBackstageLounge'
    | 'bandDanceStageMotion'
    | 'bandClubDanceGroove'
    | 'bandDjTurntableMixer';
  playsCount: number;
  likesCount: number;
  audioSeed: 'afro-brass' | 'obsidian-synth' | 'arena-anthem' | 'velvet-jazz' | 'nairobi-groove' | 'royal-orchestra';
  voiceLayers?: BandVoiceLayer[];
  beatPackName?: string;
  isUserRecording?: boolean;
  featuredOnStage?: boolean;
  boostStatus?: 'Standard' | 'Boosting Worldwide' | 'Hyper-Boost x5' | 'Paused';
  boostMultiplier?: number;
  socialReachCount?: number;
  masterSeal?: string;
  createdAt: string;
}

export interface SocialBoostCampaign {
  id: string;
  trackId: string;
  trackTitle: string;
  artistName: string;
  genre: string;
  beatPackName: string;
  voiceLayers: BandVoiceLayer[];
  platformsTargeted: string[];
  platformsCount: number;
  status: 'Boosting Worldwide' | 'Hyper-Boost x5' | 'Paused';
  boostMultiplier: number;
  impressionsCount: number;
  sharesCount: number;
  clicksCount: number;
  hashtags: string[];
  shareUrl: string;
  campaignSeal: string;
  createdAt: string;
  updatedAt: string;
}

export interface BandPlatformChannel {
  id: string;
  platform: string;
  category: BandPlatformCategory;
  handleOrEndpoint: string;
  channelUrl: string;
  shareUrlTemplate: string;
  studioUrl: string;
  audienceReachLabel: string;
  connected: boolean;
  updatedAt: string;
}

export interface BandConcertStop {
  id: string;
  city: string;
  country: string;
  venue: string;
  dateLabel: string;
  tourLeg: string;
  vipSeatsTotal: number;
  vipSeatsRemaining: number;
  ticketPriceUsd: number;
  livestream5kReady: boolean;
}

export interface BandReleaseDispatch {
  id: string;
  format: BandReleaseFormatId;
  formatLabel: string;
  title: string;
  genre: string;
  summary: string;
  stageScript: string;
  platformsCount: number;
  channelsTargeted: string[];
  digest: string;
  publishedAt: string;
}

export interface BandProductionResponse {
  productionId: string;
  format: BandReleaseFormatId;
  formatLabel: string;
  title: string;
  genre: string;
  summary: string;
  mcTeleprompterScript: string;
  albumLinerNotes: string;
  stageShotList: string[];
  pressPitchLead: string;
  platformPosts: {
    channelId: string;
    platform: string;
    category: BandPlatformCategory;
    headline: string;
    caption: string;
    hashtags: string[];
    launchShareUrl: string;
    channelUrl: string;
  }[];
  generatedAt: string;
}

export interface BandStudioOverviewResponse {
  bandName: string;
  tagline: string;
  tracks: BandTrackItem[];
  concerts: BandConcertStop[];
  platforms: BandPlatformChannel[];
  dispatches: BandReleaseDispatch[];
  boostCampaigns?: SocialBoostCampaign[];
  bookingsCount: number;
  stats: {
    totalPlays: number;
    totalTracks: number;
    connectedPlatforms: number;
    totalPlatforms: number;
    upcomingShows: number;
    totalDispatches: number;
    totalSocialReach?: number;
    activeBoostsCount?: number;
  };
}

export interface BandBookingRecord {
  id: string;
  bookingRef: string;
  clientName: string;
  email: string;
  eventType: string;
  cityCountry: string;
  eventDate: string;
  needs5kLivestream: boolean;
  notes: string;
  status?: 'New Inquiry' | 'Confirmed' | 'Scheduled' | 'Completed';
  createdAt: string;
}

export interface OwnerStudiosOverviewResponse {
  broadcast: {
    channels: BroadcastChannelLink[];
    dispatches: BroadcastMediaDispatch[];
    stats: {
      connectedPlatforms: number;
      totalPlatforms: number;
      totalDispatches: number;
      rssFeedUrl: string;
      sitemapUrl: string;
    };
    recentEvents: ActivityEvent[];
  };
  band: {
    bandName: string;
    tagline: string;
    tracks: BandTrackItem[];
    concerts: BandConcertStop[];
    platforms: BandPlatformChannel[];
    dispatches: BandReleaseDispatch[];
    boostCampaigns?: SocialBoostCampaign[];
    bookings: BandBookingRecord[];
    stats: {
      totalPlays: number;
      totalLikes: number;
      totalTracks: number;
      connectedPlatforms: number;
      totalPlatforms: number;
      upcomingShows: number;
      vipSeatsRemaining: number;
      totalDispatches: number;
      bookingsCount: number;
      totalSocialReach?: number;
      activeBoostsCount?: number;
      recordedTracksCount?: number;
    };
    recentEvents: ActivityEvent[];
  };
  recentHttp: BackendRequestLogEntry[];
  securityAlarm?: SecurityAlarmStatus;
  capturedAt: string;
}

export type ResearchDepthMode = 'flash-world' | 'deep-dossier';

export type ResearchRegionFilter =
  | 'Global'
  | 'Nairobi & Africa'
  | 'Americas'
  | 'Europe'
  | 'Asia-Pacific'
  | 'Middle East';

export type ResearchTopicCategory =
  | 'all'
  | 'geopolitics'
  | 'markets'
  | 'tech'
  | 'energy'
  | 'health';

export interface ResearchSourceLink {
  title: string;
  uri: string;
  domain: string;
}

export interface WorldPulseItem {
  id: string;
  headline: string;
  summary: string;
  region: string;
  category: Exclude<ResearchTopicCategory, 'all'>;
  urgency: 'BREAKING' | 'HIGH' | 'DEVELOPING';
  impactNote: string;
  sources: ResearchSourceLink[];
  publishedWindow: string;
}

export interface WorldPulseResponse {
  region: ResearchRegionFilter;
  category: ResearchTopicCategory;
  updatedAt: string;
  latencyMs: number;
  cached: boolean;
  items: WorldPulseItem[];
  sources: ResearchSourceLink[];
}

export interface ResearchBriefRecord {
  id: string;
  query: string;
  region: ResearchRegionFilter;
  category: ResearchTopicCategory;
  mode: ResearchDepthMode;
  headline: string;
  executiveSummary: string;
  backgroundContext?: string;
  keyDevelopments: string[];
  timelineOutlook?: string[];
  risksAndOpenQuestions?: string[];
  actionableTakeaways?: string[];
  nairobiGlobalImpact: string;
  watchpoints: string[];
  synthesisMarkdown: string;
  sources: ResearchSourceLink[];
  latencyMs: number;
  createdAt: string;
}

export interface ResearchQueryResponse {
  brief: ResearchBriefRecord;
  historyCount: number;
}

export type EmpatheticToneMode = 'balanced' | 'calm' | 'warm' | 'encouraging' | 'analytical';

export type CreativeStudioKind = 'song' | 'movie' | 'animation' | 'image';

export interface CreativeStudioOutput {
  kind: CreativeStudioKind;
  title: string;
  subtitle: string;
  genreOrStyle: string;
  mood: string;
  summary: string;
  palette: string[];
  sections: { heading: string; content: string }[];
  storyboard: { beat: string; visual: string; audioOrMotion: string; timing: string }[];
  promptPack?: string;
  negativePrompt?: string;
  vectorLayers?: {
    shape: 'circle' | 'rect' | 'ring' | 'horizon' | 'prism';
    color: string;
    x: number;
    y: number;
    size: number;
    opacity: number;
  }[];
  generatedAt: string;
  modelUsed: string;
  engineMode: 'live-gemini';
}

export interface ScenarioForecastPoint {
  month: number;
  label: string;
  conservative: number;
  base: number;
  optimistic: number;
}

export interface ScenarioForecastOutput {
  title: string;
  sector: string;
  unit: string;
  horizonMonths: number;
  disclaimer: string;
  series: ScenarioForecastPoint[];
  finalConservative: number;
  finalBase: number;
  finalOptimistic: number;
  riskSignals: string[];
  strategicActions: string[];
  executiveNarrative: string;
  generatedAt: string;
  aiEnhanced: boolean;
}

export type DirectoryGoal =
  | 'life_partner'
  | 'friendship'
  | 'business_partner'
  | 'creative_collab'
  | 'mentor';

export type DirectoryCallMode = 'phone' | 'text' | 'video';

export interface DirectoryProfilePublic {
  id: string;
  displayName: string;
  ageRange: string;
  city: string;
  country: string;
  goal: DirectoryGoal;
  values: string[];
  interests: string[];
  communicationStyle: 'calm_deep' | 'energetic_expressive' | 'practical_direct' | 'warm_supportive';
  preferredCallModes: DirectoryCallMode[];
  bio: string;
  createdAt: string;
  compatibility?: {
    scorePct: number;
    reasons: string[];
    sharedValues: string[];
    sharedInterests: string[];
  };
  matchStatus?: 'none' | 'outgoing_pending' | 'incoming_pending' | 'matched' | 'declined';
  requestId?: string;
  unlockedContact?: {
    phone?: string;
    email?: string;
    videoLink?: string;
    preferredCallModes: DirectoryCallMode[];
  };
}

export type PrivateVaultArtifactKind = 'download' | 'copy' | 'link';

export interface PrivateVaultArtifact {
  id: string;
  kind: PrivateVaultArtifactKind;
  title: string;
  format: string;
  sourceRoute: string;
  previewText: string;
  content: string;
  redactedSecret: boolean;
  filename?: string;
  mimeType?: string;
  sizeBytes: number;
  sha256: string;
  actorName: string;
  createdAt: string;
}

export interface OwnerSystemsControlSnapshot {
  security: {
    lockdownMode: boolean;
    membersOnlyGate?: boolean;
    securityAlarmActive?: boolean;
    securityEpoch: number;
    fingerprintEnabled: boolean;
    fingerprintGateActive: boolean;
    fingerprintCount: number;
    totpEnabled: boolean;
    hasEmergencyPasscode: boolean;
    quarantinedIpsCount: number;
    lockedClientsCount: number;
    blockedProbes: number;
    auditChainVerified: boolean;
    chainedEntries: number;
  };
  workflows: {
    id: string;
    title: string;
    sector: string;
    slaWindow: string;
    slaCompliancePct: number;
    escalationTarget: string;
    paused: boolean;
    createdAt: string;
  }[];
  marketing: {
    autopilotEnabled: boolean;
    intervalHours: number;
    cyclesCompleted: number;
    dispatchesCount: number;
  };
  mall: {
    mallName: string;
    domain: string;
    listingsCount: number;
    ordersCount: number;
    vendorsCount: number;
    activatedSocialsCount: number;
    activatedMarketplacesCount: number;
    autoSyncedCount: number;
    wingBreakdown: { wing: string; count: number; totalStock: number }[];
  };
  hospital: {
    hospitalName: string;
    departmentsCount: number;
    appointmentsCount: number;
    pendingTriageCount: number;
    totalBeds: number;
    availableBeds: number;
    emergencyAlertActive: boolean;
  };
  church: {
    sanctuaryName: string;
    servicesCount: number;
    rsvpsCount: number;
    pendingPrayersCount: number;
    totalPrayersCount: number;
    outreachCount: number;
    livestreamLive: boolean;
  };
  broadcast: {
    connectedChannels: number;
    totalChannels: number;
    dispatchesCount: number;
    channels: {
      id: string;
      platform: string;
      category: BroadcastPlatformCategory;
      connected: boolean;
      audienceReachLabel: string;
    }[];
  };
  band: {
    connectedPlatforms: number;
    totalPlatforms: number;
    tracksCount: number;
    bookingsCount: number;
    vipSeatsRemaining: number;
    platforms: {
      id: string;
      platform: string;
      category: BandPlatformCategory;
      connected: boolean;
      audienceReachLabel: string;
    }[];
  };
  researchAi: {
    researchHistoryCount: number;
    ttsCacheEntries: number;
    geminiConfigured: boolean;
    conflictAccordsCount: number;
    vipPlatesCount: number;
    privateVaultCount: number;
    leadsCount: number;
    partnersCount: number;
    activeSessionsCount: number;
  };
  accountsPaymentsCompliance?: {
    userAccountsCount: number;
    paymentsTotalCount: number;
    paymentsCompletedCount: number;
    paymentsRefundedCount: number;
    paymentsGrossUsd: number;
    paymentsGrossKes: number;
    notificationsTotalCount: number;
    notificationsUnreadCount: number;
    corporateEntityName: string;
    officialDomain: string;
    permitsActiveCount: number;
    permitsTotalCount: number;
    insurancePoliciesCount: number;
    storeReviewerEnabled: boolean;
    legalRoutesReady: boolean;
  };
  supportAndCommunity?: {
    careTicketsTotal: number;
    careTicketsOpen: number;
    callbacksRequested: number;
    communityCommentsTotal: number;
    suggestionsCount: number;
    legalAgreementsCount: number;
    bandEquipmentOnline: number;
    bandEquipmentTotal: number;
    broadcastEquipmentOnline: number;
    broadcastEquipmentTotal: number;
    recordingSessionsCount: number;
  };
  capturedAt: string;
}

export type HospitalDepartmentStatus = 'Operational' | 'High Load' | 'Critical Diversion';

export interface HospitalDepartmentRecord {
  id: string;
  name: string;
  leadDoctor: string;
  wingCode: string;
  bedsTotal: number;
  bedsAvailable: number;
  pharmacyStockPct: number;
  avgWaitMinutes: number;
  status: HospitalDepartmentStatus;
  updatedAt: string;
}

export type HospitalAppointmentStatus = 'Triage Pending' | 'Admitted' | 'In Treatment' | 'Discharged';

export interface HospitalAppointmentRecord {
  id: string;
  ticketCode: string;
  patientName: string;
  contactMasked: string;
  departmentId: string;
  departmentName: string;
  urgency: 'Routine' | 'Priority' | 'Emergency';
  notes: string;
  status: HospitalAppointmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface HospitalOverviewResponse {
  hospitalName: string;
  departments: HospitalDepartmentRecord[];
  stats: {
    departmentsCount: number;
    totalBeds: number;
    bedsAvailable: number;
    avgPharmacyStockPct: number;
    pendingTriageCount: number;
    emergencyAlertActive: boolean;
  };
}

export type ChurchServiceCategory =
  | 'Worship Service'
  | 'Bible Study'
  | 'Choir & Praise'
  | 'Outreach & Charity'
  | 'Youth & Family';

export interface ChurchServiceItem {
  id: string;
  title: string;
  category: ChurchServiceCategory;
  dayTime: string;
  location: string;
  leadMinister: string;
  capacity: number;
  rsvpCount: number;
  livestream5kReady: boolean;
  updatedAt: string;
}

export interface ChurchRsvpRecord {
  id: string;
  serviceId: string;
  serviceTitle: string;
  attendeeName: string;
  contactMasked: string;
  seats: number;
  notes?: string;
  createdAt: string;
}

export type ChurchPrayerStatus = 'Received' | 'Prayed Over' | 'Pastoral Follow-Up';

export interface ChurchPrayerRequest {
  id: string;
  requesterName: string;
  category: 'Healing & Hospital' | 'Family & Peace' | 'Thanksgiving' | 'Guidance & Provision' | 'Private Pastoral Care';
  message: string;
  confidential: boolean;
  status: ChurchPrayerStatus;
  pastorNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChurchOutreachRecord {
  id: string;
  volunteerName: string;
  contactMasked: string;
  ministryTeam: string;
  availability: string;
  createdAt: string;
}

export interface ChurchOverviewResponse {
  churchName: string;
  livestreamLive: boolean;
  services: ChurchServiceItem[];
  stats: {
    servicesCount: number;
    totalRsvps: number;
    prayersCount: number;
    outreachVolunteersCount: number;
  };
}

export interface OmniLivePulse {
  systemIntegrityPct: number;
  securityEpoch: number;
  lockdownMode: boolean;
  blockedThreats: number;
  activeQuarantinedIps: number;
  uptimeSeconds: number;
  geminiConfigured: boolean;
  hospital: {
    wards: number;
    openBeds: number;
    totalBeds: number;
    pendingAdmissions: number;
    emergencyAlert: boolean;
  };
  mall: {
    activeSkus: number;
    ordersCount: number;
    vendorsCount: number;
    wingsCount: number;
  };
  church: {
    servicesCount: number;
    rsvpCount: number;
    prayersCount: number;
    outreachTeams: number;
    livestreamLive: boolean;
  };
  workflows: {
    blueprintsCount: number;
    auditEntriesCount: number;
    accordsCount: number;
  };
  gamingZone?: {
    enabled: boolean;
    casinoEnabled: boolean;
    totalPlays: number;
    livePlays: number;
    onlinePlays: number;
    offlineSyncedPlays: number;
    activeRoomsCount: number;
    totalChipsWagered: number;
    totalChipsWon: number;
    houseNetChips: number;
    updatedAt: string;
  };
  equipmentMesh?: {
    totalSystems: number;
    activeSystems: number;
    avgEfficiencyPct: number;
    totalPowerMw: number;
    globalLatencyMs: number;
    activeQuantumNodes: number;
    updatedAt: string;
  };
  capturedAt: string;
}

export type EquipmentSystemDomain =
  | 'Quantum & AI Compute'
  | 'Autonomous Robotics'
  | 'Clinical & Biotech'
  | 'Aerospace & Telecom'
  | 'Superconducting Grid'
  | 'Spatial & Studio Hardware';

export interface EquipmentSystemNode {
  id: string;
  code: string;
  name: string;
  domain: EquipmentSystemDomain;
  corridor: string;
  status: 'Active Sync' | 'Turbo Overdrive' | 'Standby Reserve';
  mode: 'balanced' | 'turbo' | 'diagnostic';
  efficiencyPct: number;
  powerKw: number;
  thermalC: number;
  latencyMs: number;
  uptimePct: number;
  specSummary: string;
  hardwareStack: string;
  image: string;
  targetRoute: AppRoute;
  targetTab?: WorkspaceTab;
  updatedAt: string;
}

export interface EquipmentCalibrationResult {
  ok: boolean;
  actionLabel: string;
  system: EquipmentSystemNode;
  equipmentMesh: NonNullable<OmniLivePulse['equipmentMesh']>;
  systems: EquipmentSystemNode[];
}

export interface OmniAutopilotCommandResult {
  id: string;
  objective: string;
  focusDivision: string;
  engineMode: 'gemini-cloud' | 'offline-edge';
  engineTier?: string;
  reasoningDepth?: 'deep' | 'fast' | 'simulation';
  internationalCorridor?: string;
  nodesAnalyzed?: number;
  commandHeadline: string;
  executiveBrief: string;
  confidencePct: number;
  projectedMonthlySavingsUsd: number;
  riskReductionPct: number;
  priorityAlerts: {
    division: string;
    severity: string;
    message: string;
  }[];
  crossSectorActions: {
    division: string;
    actionTitle: string;
    implementationDetail: string;
    targetRoute: string;
    targetTab: string;
    urgency: string;
    impactLabel: string;
  }[];
  equipmentDispatches?: {
    systemName: string;
    domain: string;
    action: string;
    efficiencyGain: string;
  }[];
  recommendedWorkflowTitle: string;
  recommendedWorkflowTrigger: string;
  recommendedShockSector: string;
  timestamp: string;
}

export interface PrivateOfficeMemo {
  id: string;
  title: string;
  category: 'Executive Decision' | 'Treasury & Vault' | 'Staff Directive' | 'Confidential Note';
  body: string;
  pinned: boolean;
  priority: 'Standard' | 'High' | 'Urgent';
  createdAt: string;
  updatedAt: string;
}

export interface PrivateOfficeAppointment {
  id: string;
  title: string;
  counterparty: string;
  scheduledFor: string;
  location: string;
  status: 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrivateOfficeSnapshot {
  officeTitle: string;
  ownerName: string;
  ownerEmail: string;
  privateNote: string;
  memos: PrivateOfficeMemo[];
  appointments: PrivateOfficeAppointment[];
  treasury: {
    mallRevenueUsd: number;
    mallOrdersCount: number;
    marketingRevenueUsd: number;
    vipPlatesCount: number;
    activeMallWingsCount: number;
    activeSessionsCount: number;
  };
  staffRoles: {
    role: string;
    activeCount: number;
  }[];
  capturedAt: string;
}

export type PaymentMethodType =
  | 'card'
  | 'mpesa'
  | 'bank_transfer'
  | 'google_play_iap'
  | 'apple_storekit_iap'
  | 'wire_settlement';

export interface PaymentSkuItem {
  skuId: string;
  title: string;
  subtitle: string;
  category: 'enterprise_license' | 'vip_tier' | 'mall_voucher' | 'store_iap';
  priceUsd: number;
  priceKes: number;
  billingCycle: 'monthly' | 'annual' | 'one_time';
  googlePlayProductId: string;
  appleStoreKitProductId: string;
  features: string[];
}

export interface OwnerPayoutRoutingConfig {
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankBranchOrSwift: string;
  mpesaType: 'Paybill' | 'Till Number' | 'Pochi / Direct Mobile';
  mpesaNumber: string;
  mpesaAccountRef: string;
  mpesaRecipientName: string;
  updatedAt: string;
}

export interface PublicSettlementRoutingInfo {
  railsReady: boolean;
  updatedAt?: string;
}

export interface PaymentTransactionRecord {
  id: string;
  txRef: string;
  skuId: string;
  skuTitle: string;
  buyerName: string;
  buyerEmail: string;
  accountId?: string | null;
  quantity: number;
  amountUsd: number;
  amountKes: number;
  currency: 'USD' | 'KES';
  paymentMethod: PaymentMethodType;
  settlementDestinationType?: 'mpesa' | 'bank';
  settlementDestinationLabel?: string;
  settlementAccountMasked?: string;
  exactPromptedAmount?: number;
  exactPromptedCurrency?: string;
  mpesaPayerPhone?: string;
  status: 'Verified & Settled' | 'Sandbox Approved' | 'Refunded';
  storeEnvironment: 'web' | 'google_play' | 'apple_app_store';
  receiptSeal: string;
  createdAt: string;
}

export interface NotificationPreferences {
  securityAlerts: boolean;
  paymentReceipts: boolean;
  orderUpdates: boolean;
  systemBroadcasts: boolean;
}

export interface PlatformNotificationItem {
  id: string;
  scope: 'public' | 'account' | 'owner';
  category: 'security' | 'payment' | 'system' | 'account' | 'store';
  title: string;
  message: string;
  actionRoute?: AppRoute;
  unread: boolean;
  createdAt: string;
}

export interface UserAccountProfile {
  id: string;
  name: string;
  email: string;
  organization: string;
  region: string;
  role: string;
  isReviewer: boolean;
  unlockedSkus: string[];
  notifPrefs: NotificationPreferences;
  createdAt: string;
  lastLoginAt: string;
}

export interface CorporateLicensePermit {
  id: string;
  jurisdiction: string;
  authority: string;
  permitType: string;
  permitNumber: string;
  scope: 'Website & Platform' | 'Commerce & Fintech' | 'Healthcare & AI' | 'Media & Broadcast';
  status: 'Active Compliance' | 'Filing Prepared' | 'Pending Renewal';
  validUntil: string;
  updatedAt: string;
}

export interface CorporateInsurancePolicy {
  id: string;
  provider: string;
  policyNumber: string;
  coverageType: string;
  coveredAssets: 'Website & Cloud Platform' | 'Enterprise Cyber & Data Liability' | 'Marketplace Escrow & Merchant Goods' | 'Global Operations E&O';
  coverageLimitLabel: string;
  status: 'Active Binder Ready' | 'Underwriting Schedule' | 'Bound Policy';
  validUntil: string;
  updatedAt: string;
}

export interface CorporateGovernanceConfig {
  legalCompanyName: string;
  tradingName: string;
  incorporationStatus: string;
  registrationNumber: string;
  headquartersAddress: string;
  officialDomain: string;
  contactEmail: string;
  supportPhone: string;
  androidPackageName: string;
  androidPlaySha256: string;
  iosBundleId: string;
  appleTeamId: string;
  domainVerificationState: string;
  customDomainChecklist: string[];
  permits: CorporateLicensePermit[];
  insurancePolicies: CorporateInsurancePolicy[];
  updatedAt: string;
}

export interface StoreAssetsReadinessPack {
  appName: string;
  shortName: string;
  officialDomain: string;
  androidPackageId: string;
  iosBundleId: string;
  androidSha256Configured: boolean;
  appleTeamIdConfigured: boolean;
  privacyPolicyUrl: string;
  termsUrl: string;
  accountDeletionUrl: string;
  assetlinksUrl: string;
  appleAasaUrl: string;
  reviewerSandboxConfigured: boolean;
  iconAssets: { size: string; path: string; purpose: string }[];
  storeListings: {
    store: 'Google Play Store' | 'Apple App Store';
    category: string;
    contentRating: string;
    shortDescription: string;
    releaseNotes: string;
    iapProducts: { skuId: string; productId: string; title: string; priceUsd: number }[];
  }[];
  launchChecklist: { id: string; label: string; ready: boolean; detail: string }[];
}

export interface LegalAgreementRecord {
  id: string;
  agreementRef: string;
  fullName: string;
  email: string;
  agreedPrivacy: boolean;
  agreedTerms: boolean;
  agreedDataProtection?: boolean;
  agreedCopyrightIp?: boolean;
  feedbackNote: string;
  surface:
    | 'privacy-modal'
    | 'terms-modal'
    | 'data-protection-modal'
    | 'copyright-ip-modal'
    | 'web-page';
  receiptDigest: string;
  createdAt: string;
}

export interface WebSecurityPostureSnapshot {
  officialDomain: string;
  companyName: string;
  copyrightOwner: string;
  copyrightYears: string;
  ipSettlementSeal: string;
  registeredMarks: string[];
  legalRoutes: { label: string; path: string }[];
  securityControls: {
    id: string;
    name: string;
    status: 'ENFORCED' | 'ACTIVE';
    detail: string;
  }[];
  metrics: {
    blockedThreatsCount: number;
    quarantinedIpsCount: number;
    auditChainEntries: number;
    signedAgreementsCount: number;
    lockdownMode: boolean;
  };
  verifiedAt: string;
}

export type CustomerCareChannel = 'inbox' | 'callback' | 'consultation' | 'feedback';
export type CustomerCareStatus = 'Open' | 'Call Scheduled' | 'In Review' | 'Resolved';

export interface CustomerCareTicket {
  id: string;
  ticketRef: string;
  channel: CustomerCareChannel;
  name: string;
  email: string;
  phone: string;
  topic: string;
  preferredWindow: string;
  urgency: 'Standard' | 'Priority' | 'Executive Urgent';
  message: string;
  status: CustomerCareStatus;
  ownerReply?: string;
  repliedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type CommunityCommentCategory = 'chat' | 'comment' | 'suggestion' | 'question';

export interface CommunityCommentEntry {
  id: string;
  authorName: string;
  authorRole: string;
  category: CommunityCommentCategory;
  topicArea: string;
  message: string;
  upvotes: number;
  pinned: boolean;
  hidden: boolean;
  ownerReply?: string;
  repliedAt?: string;
  createdAt: string;
}

export type StudioEquipmentStatus = 'Online' | 'Standby' | 'Calibrating';

export interface StudioEquipmentUnit {
  id: string;
  studio: 'band' | 'broadcast';
  name: string;
  category: string;
  modelSpec: string;
  status: StudioEquipmentStatus;
  signalNote: string;
  secured: boolean;
  updatedAt: string;
}

export interface BandRecordingSessionTake {
  id: string;
  takeRef: string;
  title: string;
  engineerName: string;
  bpm: number;
  durationSec: number;
  phantom48V: boolean;
  compressorActive: boolean;
  eqProfile: string;
  fxChain: string;
  masterSeal: string;
  createdAt: string;
}

export type ThreatSeverityLevel = 'critical' | 'high' | 'medium';

export interface ThreatEventRecord {
  id: string;
  category: string;
  criminalClassification: string;
  targetArea: string;
  attackVector: string;
  payloadPreview?: string;
  userAgentShort?: string;
  sourceOrigin: 'backend-waf' | 'client-shield' | 'auth-guard' | 'honeypot';
  severity: ThreatSeverityLevel;
  method: string;
  path: string;
  maskedSource: string;
  action: 'blocked' | 'quarantined' | 'lockdown_rejected';
  acknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  timestamp: string;
}

export interface SecurityAlarmStatus {
  lightStatus: 'red' | 'green';
  blinkingRed: boolean;
  steadyGreen: boolean;
  activeAlarmCount: number;
  totalBlockedCount: number;
  quarantinedIpsCount: number;
  lockedClientsCount: number;
  membersOnlyGate: boolean;
  lockdownMode: boolean;
  lastThreat: ThreatEventRecord | null;
  recentTargets: {
    targetArea: string;
    count: number;
    lastAttackAt: string;
  }[];
  sirenMode?: 'rotate' | 'abyssal-klaxon' | 'air-raid-wail' | 'lockdown-strobe' | 'sonar-screech' | 'phantom-siren';
  activeSirenProfile?: 'abyssal-klaxon' | 'air-raid-wail' | 'lockdown-strobe' | 'sonar-screech' | 'phantom-siren';
  robotRulesCount?: number;
  updatedAt: string;
}

export type AutoFixTriggerSource =
  | 'auto-watchdog'
  | 'error-boundary'
  | 'manual-repair'
  | 'scheduled-sweep'
  | 'user-feedback';

export type AutoFixCategory =
  | 'runtime-error'
  | 'api-recovery'
  | 'state-sync'
  | 'ui-repair'
  | 'audio-repair'
  | 'user-feedback';

export interface AutoFixReportRecord {
  id: string;
  reportRef: string;
  triggerSource: AutoFixTriggerSource;
  category: AutoFixCategory;
  issueDetected: string;
  fixApplied: string;
  repairedCount: number;
  route: string;
  reporterName: string;
  reporterEmail?: string;
  feedbackMessage?: string;
  userAgentShort?: string;
  latencyMs: number;
  acknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  createdAt: string;
}

export interface RegisteredAccountSummary {
  id: string;
  name: string;
  email: string;
  organization: string;
  region: string;
  role: string;
  isReviewer: boolean;
  unlockedSkus: string[];
  createdAt: string;
  lastLoginAt: string;
}

export interface SiteContentConfig {
  brandTitle: string;
  brandSubtitle: string;
  operationsRegionBadge: string;
  announcementEnabled: boolean;
  announcementText: string;
  heroTitle: string;
  heroWelcomeMessage: string;
  heroPrimaryCtaLabel: string;
  heroSecondaryCtaLabel: string;
  heroAudienceStrip: string;
  solutionsTitle: string;
  solutionsSubtitle: string;
  omniCoreTitle: string;
  omniCoreSubtitle: string;
  industriesTitle: string;
  industriesSubtitle: string;
  researchHubTitle: string;
  researchHubSubtitle: string;
  labTitle: string;
  labSubtitle: string;
  demoTitle: string;
  demoSubtitle: string;
  churchTitle: string;
  churchSubtitle: string;
  broadcastTitle: string;
  broadcastSubtitle: string;
  bandTaglineOverride: string;
  supportPhonePrimary: string;
  supportPhoneSecondary: string;
  contactEmail: string;
  hqAddressLabel: string;
  footerCopyright: string;
  footerCharterLine: string;
  updatedAt: string;
  updatedBy: string;
}

export interface WalletHolding {
  currency: string;
  amount: number;
}

export interface WalletTransactionRecord {
  id: string;
  txRef: string;
  walletId: string;
  ownerName: string;
  ownerEmail: string;
  type: 'topup' | 'conversion' | 'payment' | 'owner_adjustment';
  amountUsd: number;
  originalAmount: number;
  originalCurrency: string;
  targetCurrency?: string;
  convertedAmount?: number;
  rateUsed?: number;
  note: string;
  receiptSeal: string;
  createdAt: string;
}

export interface WalletSummary {
  walletId: string;
  ownerName: string;
  ownerEmail: string;
  preferredLanguage: string;
  preferredCurrency: string;
  balanceUsd: number;
  balanceKes: number;
  displayAmount: number;
  displayCurrency: string;
  frozen: boolean;
  holdings: WalletHolding[];
  transactions: WalletTransactionRecord[];
  isGuestPreview?: boolean;
  updatedAt: string;
}

export interface LocaleSwitchTelemetryItem {
  id: string;
  actorName: string;
  actorEmail: string;
  languageCode: string;
  languageName: string;
  currencyCode: string;
  route: string;
  timestamp: string;
}

export interface OwnerFinanceLocaleSnapshot {
  totalWalletsCount: number;
  activeFrozenCount: number;
  totalPlatformBalanceUsd: number;
  totalPlatformBalanceKes: number;
  totalTopUpVolumeUsd: number;
  totalConversionCount: number;
  totalRevenueUsd: number;
  bankSettlementVolumeUsd: number;
  mpesaSettlementVolumeUsd: number;
  payoutRouting: OwnerPayoutRoutingConfig;
  paymentCatalogSkus: PaymentSkuItem[];
  mallPriceItems: {
    id: string;
    slug: string;
    title: string;
    wing: string;
    priceUsd: number;
    priceKes: number;
  }[];
  recentPayments: PaymentTransactionRecord[];
  languageBreakdown: { languageCode: string; languageName: string; count: number }[];
  currencyBreakdown: { currencyCode: string; count: number }[];
  wallets: WalletSummary[];
  recentTransactions: WalletTransactionRecord[];
  recentLocaleEvents: LocaleSwitchTelemetryItem[];
  capturedAt: string;
}

export type GamingZoneCategory = 'casino' | 'arcade' | 'strategy' | 'table';

export type GamingZoneGameId =
  | 'roulette'
  | 'blackjack'
  | 'baccarat_vip'
  | 'slots_dice'
  | 'orbital_dodger'
  | 'neon_brick_breaker'
  | 'reflex_arena'
  | 'connect_four'
  | 'quantum_gomoku'
  | 'vault_2048';

export type GamingPlayMode = 'live' | 'online' | 'offline-sync';

export interface GamingZoneConfig {
  enabled: boolean;
  casinoEnabled: boolean;
  liveArenaEnabled: boolean;
  offlineModeEnabled: boolean;
  defaultStartingChips: number;
  maxCasinoBetChips: number;
  tournamentPrizePoolUsd: number;
  houseEdgePct: number;
  updatedAt: string;
  updatedBy: string;
}

export interface GamingLiveRoom {
  id: string;
  title: string;
  category: GamingZoneCategory;
  gameId: GamingZoneGameId;
  hostName: string;
  status: 'LIVE' | 'PAUSED' | 'CLOSED';
  playersCount: number;
  minChips: number;
  prizePoolChips: number;
  topScore: number;
  topPlayerName: string;
  createdAt: string;
  updatedAt: string;
}

export interface GamingPlaySessionRecord {
  id: string;
  clientSessionId?: string;
  gameId: GamingZoneGameId;
  gameTitle: string;
  category: GamingZoneCategory;
  mode: GamingPlayMode;
  playerName: string;
  roomId?: string | null;
  score: number;
  wageredChips: number;
  wonChips: number;
  netChips: number;
  outcome: 'win' | 'loss' | 'draw' | 'completed';
  durationSec: number;
  createdAt: string;
}

export interface GamingLeaderboardEntry {
  rank: number;
  playerName: string;
  totalScore: number;
  totalWins: number;
  gamesPlayed: number;
  netChips: number;
  favoriteGame: string;
  lastPlayedAt: string;
}

export interface GamingOverviewResponse {
  config: GamingZoneConfig;
  liveRooms: GamingLiveRoom[];
  leaderboard: GamingLeaderboardEntry[];
  recentPlays: GamingPlaySessionRecord[];
  stats: {
    totalPlays: number;
    livePlays: number;
    onlinePlays: number;
    offlineSyncedPlays: number;
    activeRoomsCount: number;
    totalChipsWagered: number;
    totalChipsWon: number;
    houseNetChips: number;
  };
  generatedAt: string;
}

export interface OwnerGamingMonitorSnapshot {
  ok?: boolean;
  config: GamingZoneConfig;
  summary: {
    totalPlays: number;
    livePlays: number;
    onlinePlays: number;
    offlineSyncedPlays: number;
    activeRoomsCount: number;
    pausedRoomsCount: number;
    totalChipsWagered: number;
    totalChipsWon: number;
    houseNetChips: number;
    casinoPlays: number;
    arcadePlays: number;
    strategyPlays: number;
  };
  categoryBreakdown: {
    category: string;
    plays: number;
    wageredChips: number;
    wonChips: number;
    netChips: number;
  }[];
  gameBreakdown: {
    gameId: string;
    gameTitle: string;
    category: string;
    plays: number;
    avgScore: number;
    highestScore: number;
    netChips: number;
  }[];
  liveRooms: GamingLiveRoom[];
  leaderboard: GamingLeaderboardEntry[];
  recentPlays: GamingPlaySessionRecord[];
  capturedAt: string;
}

export type MallFlyerCategory =
  | 'all'
  | 'main-website'
  | 'grand-opening'
  | 'combined-building'
  | 'wide-base'
  | 'tall-tower'
  | 'all-28-floors'
  | 'shop-eat'
  | 'cinema-fun'
  | 'stay-live-work'
  | 'bank-forex'
  | 'rent-hiring';

export type MallFlyerActionType =
  | 'shop'
  | 'food'
  | 'cinema'
  | 'hotel'
  | 'stay-work'
  | 'rent-shop'
  | 'forex'
  | 'wallet'
  | 'hiring'
  | 'gaming'
  | 'floors';

export interface MallFlyerCtaAction {
  label: string;
  actionType: MallFlyerActionType;
  targetWing?: string;
}

export type MallFlyerAnimationPreset =
  | 'kenBurns'
  | 'auroraDrift'
  | 'prismBreathe'
  | 'horizonSweep'
  | 'orbitPulse'
  | 'prismPulse'
  | 'cinematicParallax'
  | 'panLeft'
  | 'panRight'
  | 'float';

export interface MallFlyerPriceRow {
  label: string;
  sub?: string;
  kesAmount: number;
  displayOverride?: string;
  unit?: string;
}

export interface MallFlyerMetric {
  label: string;
  value: string;
}

export interface MallFlyerItem {
  id: string;
  flyerNo: string;
  category: Exclude<MallFlyerCategory, 'all'>;
  title: string;
  subtitle: string;
  tagline: string;
  locationBadge: string;
  audienceTag: string;
  websiteUrl: string;
  summary: string;
  highlights: string[];
  metrics: MallFlyerMetric[];
  priceRows?: MallFlyerPriceRow[];
  imageUrl: string;
  animationVariant: MallFlyerAnimationPreset;
  ctas: MallFlyerCtaAction[];
  published: boolean;
  featuredOnFrontEnd: boolean;
  sortOrder: number;
  viewsCount: number;
  clicksCount: number;
  updatedAt: string;
  updatedBy: string;
}

export interface MallFlyerEventRecord {
  id: string;
  flyerId: string;
  flyerTitle: string;
  actionType: 'view' | 'cta' | 'job_apply' | 'owner_edit';
  detail: string;
  applicantName?: string;
  applicantContact?: string;
  roleApplied?: string;
  createdAt: string;
}

export interface OwnerMallFlyersSnapshot {
  flyers: MallFlyerItem[];
  recentEvents: MallFlyerEventRecord[];
  summary: {
    totalFlyers: number;
    publishedCount: number;
    featuredCount: number;
    totalViews: number;
    totalClicks: number;
    jobApplicationsCount: number;
  };
  capturedAt: string;
}

export type BlockedSubjectType = 'ip' | 'email' | 'account' | 'session';

export interface BlockedEntityRecord {
  id: string;
  subjectType: BlockedSubjectType;
  identifier: string;
  maskedIdentifier: string;
  userName?: string;
  userEmail?: string;
  reason: string;
  attackVector: string;
  sourceOrigin:
    | 'backend-waf'
    | 'client-shield'
    | 'auth-guard'
    | 'honeypot'
    | 'owner-manual'
    | 'silent-monitor';
  endpointAttempted?: string;
  strikes: number;
  blockedBy: string;
  permanent: boolean;
  active: boolean;
  blockedAt: string;
  expiresAt: string | null;
  lastAttemptAt: string;
  blockedAttemptsCount: number;
  unblockedAt?: string;
  unblockedBy?: string;
}

export interface UserCheckInRecord {
  id: string;
  subjectKey: string;
  sessionId?: string;
  accountId?: string;
  userName: string;
  userEmail: string;
  role: string;
  authMethod: string;
  deviceLabel: string;
  maskedIp: string;
  status: 'checked_in' | 'checked_out' | 'blocked';
  checkInAt: string;
  lastSeenAt: string;
  checkOutAt?: string;
  durationSec: number;
  checkOutReason?: 'logout' | 'timeout' | 'revoked' | 'blocked' | 'tab_closed';
  currentRoute: string;
  routesVisited: string[];
  actionsCount: number;
  hiddenTabCount: number;
  idleSeconds: number;
  unauthorizedAttempts: number;
  silentFeedbackSummary: string;
  lastSilentFeedbackAt: string;
}

export interface SilentSecurityFeedbackItem {
  id: string;
  subjectKey: string;
  userName: string;
  userEmail: string;
  role: string;
  maskedIp: string;
  signalType:
    | 'check_in'
    | 'check_out'
    | 'behavior_digest'
    | 'anomaly_alert'
    | 'unauthorized_blocked';
  severity: 'info' | 'warning' | 'critical';
  route: string;
  summary: string;
  detail: string;
  blockedTriggered: boolean;
  createdAt: string;
}

export interface OwnerBlockedUsersResponse {
  blockedUsers: BlockedEntityRecord[];
  checkInLogs: UserCheckInRecord[];
  silentFeedbacks: SilentSecurityFeedbackItem[];
  stats: {
    activeBlockedCount: number;
    totalBlockedHistoryCount: number;
    checkedInNowCount: number;
    checkedOutTotalCount: number;
    silentAlertsCount: number;
    criticalSilentCount: number;
  };
  capturedAt: string;
}

export type TopologyDivisionId =
  | 'omni'
  | 'mall'
  | 'hospital'
  | 'broadcast'
  | 'band'
  | 'church'
  | 'research'
  | 'security';

export interface SystemTopologyNode {
  id: TopologyDivisionId;
  label: string;
  shortTag: string;
  division: string;
  status: 'optimal' | 'elevated' | 'critical';
  loadPct: number;
  riskScore: number;
  activeRecords: number;
  opsPerSec: number;
  latencyMs: number;
  uptimePct: number;
  route: AppRoute;
  workspaceTab?: WorkspaceTab;
  upstreamIds: TopologyDivisionId[];
  downstreamIds: TopologyDivisionId[];
  headlineMetric: string;
  seal: string;
}

export interface SystemTopologyEdge {
  id: string;
  from: TopologyDivisionId;
  to: TopologyDivisionId;
  protocol: string;
  weight: number;
  bandwidthGbps: number;
  encrypted: boolean;
  riskPropagationPct: number;
  activeFlows: number;
}

export interface SystemTopologyResponse {
  nodes: SystemTopologyNode[];
  edges: SystemTopologyEdge[];
  compositeRiskScore: number;
  globalLoadPct: number;
  activeAlertsCount: number;
  auditChainVerified: boolean;
  auditChainDepth: number;
  securityEpoch: number;
  lockdownMode: boolean;
  emergencyHospitalAlert: boolean;
  securityAlarmActive: boolean;
  geminiConfigured: boolean;
  stressMultiplier: number;
  topologyDigest: string;
  capturedAt: string;
}

export interface NeuralAutomationRule {
  id: string;
  name: string;
  sourceDivision: TopologyDivisionId;
  conditionMetric: 'beds_below' | 'threats_above' | 'orders_above' | 'dispatches_above' | 'composite_risk_above';
  operator: 'gt' | 'lt' | 'eq';
  threshold: number;
  targetDivision: TopologyDivisionId;
  actionDirective: string;
  severity: 'standard' | 'high' | 'critical';
  enabled: boolean;
  triggerCount: number;
  lastTriggeredAt: string | null;
  compiledSeal: string;
  createdBy: string;
  createdAt: string;
}

export interface NeuralPipelineStageTrace {
  stage: number;
  name: string;
  status: 'completed' | 'degraded';
  durationMs: number;
  summary: string;
  metricLabel: string;
  metricValue: string;
}

export interface NeuralPipelineImpactRow {
  division: string;
  loadBeforePct: number;
  loadAfterPct: number;
  riskDeltaPct: number;
  recommendedAction: string;
  priority: 'OPTIMAL' | 'WATCH' | 'CRITICAL';
}

export interface NeuralPipelineExecutionRecord {
  id: string;
  objective: string;
  targetDivision: TopologyDivisionId | 'all';
  stressMultiplier: number;
  engineMode: 'gemini-cloud' | 'sovereign-edge';
  readinessScore: number;
  compositeRiskBefore: number;
  compositeRiskAfter: number;
  estimatedSavingsUsd: number;
  executiveVerdict: string;
  stages: NeuralPipelineStageTrace[];
  divisionImpacts: NeuralPipelineImpactRow[];
  matchedRulesTriggered: string[];
  hmacSeal: string;
  executedBy: string;
  executedAt: string;
}

export interface NeuralMatrixStateResponse {
  topology: SystemTopologyResponse;
  rules: NeuralAutomationRule[];
  executions: NeuralPipelineExecutionRecord[];
  capturedAt: string;
}


