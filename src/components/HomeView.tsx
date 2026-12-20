import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Box,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gamepad2,
  Globe2,
  HeartHandshake,
  Image as ImageIcon,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Wand2,
  Workflow,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  CONTINENTAL_CORRIDORS,
  INTERNATIONAL_MARKET_COUNTRIES,
  type InternationalMarketCountry,
} from '../data/internationalCountries';
import { ASSETS, CAPABILITY_SHOWCASE, GLOBAL_HUBS, INDUSTRIES } from '../data/smartforxData';
import type { AppRoute, HolidayRegion, MallListing, UserAccountProfile, WorkspaceTab } from '../types';
import {
  ALL_WORLD_CURRENCIES,
  ALL_WORLD_LANGUAGES,
  getCurrencyOption,
  useGlobalLocaleCurrency,
} from '../utils/globalLocaleAndCurrency';
import { fetchWithOfflineCache } from '../utils/offlineEngine';
import { useSiteContent } from '../utils/siteContentConfig';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';
import AnimatedSearchIcon from './AnimatedSearchIcon';
import AnimatedNumber from './AnimatedNumber';
import { CombinedMallHeroStage } from './CombinedMallHeroBackdrop';
import ComplexCommandGallery from './ComplexCommandGallery';
import CorruptionFreeCharter from './CorruptionFreeCharter';
import CustomerCareAndCommunityHub from './CustomerCareAndCommunityHub';
import EndorsementShowcase from './EndorsementShowcase';
import FuturisticTechShowcase from './FuturisticTechShowcase';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';
import type { LegalModalTab } from './LegalAndAccountModal';
import MissionControlSection from './MissionControlSection';
const SovereignOrbitalEngine3D = lazy(() => import('./three/SovereignOrbitalEngine3D'));
import NeuralTechCommandDock from './NeuralTechCommandDock';
import PWAInstallButton from './PWAInstallButton';
import QrCodeCard from './QrCodeCard';
import SelfMarketingEngine from './SelfMarketingEngine';
import SmartforxLogo from './SmartforxLogo';
import VipConciergeSection from './VipConciergeSection';
import { TOTAL_SECTOR_COUNT } from '../utils/sectorCatalog';

interface HomeViewProps {
  onNavigate: (route: AppRoute, workspaceTab?: WorkspaceTab, industryId?: string) => void;
  isOwnerAuthenticated?: boolean;
  userAccount?: UserAccountProfile | null;
  onOpenLegal?: (tab: LegalModalTab) => void;
}

const HUB_COORDS: Record<string, { x: number; y: number }> = {
  'nairobi-hq': { x: 472, y: 184 },
  'nairobi-upper-hill': { x: 452, y: 204 },
  'nairobi-westlands': { x: 420, y: 158 },
  'nairobi-industrial': { x: 512, y: 214 },
  'nairobi-jkia': { x: 556, y: 226 },
  'nairobi-gigiri': { x: 456, y: 128 },
};

const HUB_VISUALS: Record<
  string,
  { image: string; alt: string; variant: AnimatedImageVariant; overlayMode: AnimatedOverlayMode }
> = {
  'nairobi-hq': {
    image: ASSETS.nairobiHqCommand,
    alt: 'SMARTFORX Nairobi Global Headquarters and Founding Command Campus',
    variant: 'cinematicParallax',
    overlayMode: 'opticScan',
  },
  'nairobi-upper-hill': {
    image: ASSETS.globalCampus,
    alt: 'SMARTFORX Nairobi Upper Hill Sovereign Governance Headquarters',
    variant: 'panRight',
    overlayMode: 'telemetryGrid',
  },
  'nairobi-westlands': {
    image: ASSETS.researchHubObservatory,
    alt: 'Nairobi Westlands AI Research Observatory, fintech and cloud hub',
    variant: 'horizonSweep',
    overlayMode: 'meridianArc',
  },
  'nairobi-industrial': {
    image: ASSETS.sectorEnergyGrid,
    alt: 'Nairobi Industrial Area manufacturing, power and cold-chain cluster',
    variant: 'orbitPulse',
    overlayMode: 'telemetryGrid',
  },
  'nairobi-jkia': {
    image: ASSETS.aviationTelecomHub,
    alt: 'Nairobi JKIA International Aviation Cargo and Sovereign Gateway',
    variant: 'prismBreathe',
    overlayMode: 'vaultRadar',
  },
  'nairobi-gigiri': {
    image: ASSETS.executiveBoardroom,
    alt: 'Nairobi Gigiri Diplomatic Edge and 195-country compliance boardroom',
    variant: 'float',
    overlayMode: 'meridianArc',
  },
};

const COMPLEX_SUITES: {
  id: string;
  tab: WorkspaceTab;
  title: string;
  kicker: string;
  description: string;
  metric: string;
  image: string;
  imageAlt: string;
  variant: 'cinematicParallax' | 'orbitPulse' | 'float';
  overlayMode: 'telemetryGrid' | 'opticScan' | 'vaultRadar';
  icon: typeof Flame;
}[] = [
  {
    id: 'war-room',
    tab: 'simulator',
    title: 'Crisis War-Room Simulator',
    kicker: 'Emergency Stress Test',
    description:
      'Test how your organization handles supply shortages, currency swings, or outages across 14 days with built-in safety switches.',
    metric: '14-Day Forecast',
    image: ASSETS.crisisWarRoom,
    imageAlt: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER crisis command war room',
    variant: 'cinematicParallax',
    overlayMode: 'telemetryGrid',
    icon: Flame,
  },
  {
    id: 'workflow-dag',
    tab: 'workflows',
    title: 'Automatic Workflow Rules',
    kicker: '5-Step Action Builder',
    description:
      'Turn everyday policies into an automatic 5-step sequence that runs checks, prevents delays, and escalates urgent issues.',
    metric: '5-Step Rules',
    image: ASSETS.workflowMatrix,
    imageAlt: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER autonomous workflow neural matrix',
    variant: 'orbitPulse',
    overlayMode: 'opticScan',
    icon: Workflow,
  },
  {
    id: 'orchestrator-fleet',
    tab: 'orchestrator',
    title: 'Autonomous Agent Fleet',
    kicker: '24/7 Operations Orchestrator',
    description:
      'Deploy concurrent monitoring agents across supply buffers, treasury rails, and county SLA routers without manual follow-up.',
    metric: '8-Agent Fleet',
    image: ASSETS.omniArchitecture,
    imageAlt: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER autonomous agent fleet architecture',
    variant: 'orbitPulse',
    overlayMode: 'vaultRadar',
    icon: Activity,
  },
  {
    id: 'impact-studio',
    tab: 'impact',
    title: 'ROI & Executive Impact Studio',
    kicker: '12-Month Scale Modeler',
    description:
      'Quantify prevented losses across branches, stress-test automation curves, and export boardroom-ready executive briefings.',
    metric: 'Live ROI',
    image: ASSETS.autonomousTreasuryVault,
    imageAlt: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER executive treasury impact studio',
    variant: 'float',
    overlayMode: 'opticScan',
    icon: Calculator,
  },
];

const NEXT_GEN_FEATURE_DECK: {
  id: string;
  tag: string;
  title: string;
  summary: string;
  ctaLabel: string;
  route: AppRoute;
  tab?: WorkspaceTab;
  image: string;
  alt: string;
  variant: AnimatedImageVariant;
  overlayMode: AnimatedOverlayMode;
}[] = [
  {
    id: 'hyper-loader',
    tag: 'SUB-150MS HYPER BOOT',
    title: 'Instant Pre-Warmed Speed Engine',
    summary: 'Concurrent L1 RAM caching, module preloading, and GPU-composited frames load every division near-instantaneously.',
    ctaLabel: 'Open Command Core',
    route: 'omni-core',
    tab: 'command',
    image: ASSETS.quantumHyperLoader,
    alt: 'SMARTFORX Quantum Hyper-Boot Speed Nexus artwork',
    variant: 'horizonSweep',
    overlayMode: 'telemetryGrid',
  },
  {
    id: 'security-sentinel',
    tag: 'ALL-SYSTEM SENTINEL',
    title: 'Autonomous Perimeter & WAF Shield',
    summary: 'Inspects DOM integrity, auth tokens, and API routes quietly in the background—routing real-time posture alerts to the Owner.',
    ctaLabel: 'Explore Intelligence Lab',
    route: 'lab',
    image: ASSETS.securitySentinelCore,
    alt: 'SMARTFORX All-System Security Sentinel Orb and radar defense grid',
    variant: 'orbitPulse',
    overlayMode: 'vaultRadar',
  },
  {
    id: 'owner-cctv',
    tag: '8-CHANNEL LIVE CCTV',
    title: 'Private Owner Activity Surveillance Wall',
    summary: 'Streams privacy-masked navigation, clicks, searches, forms, and security sweeps straight into the Owner CCTV command deck.',
    ctaLabel: 'Open Private Owner Deck',
    route: 'activity',
    image: ASSETS.cctvCommandWall,
    alt: 'SMARTFORX Private Owner multi-camera CCTV surveillance command wall',
    variant: 'auroraDrift',
    overlayMode: 'opticScan',
  },
  {
    id: 'hologram-suite',
    tag: 'ENTERPRISE HOLOGRAM SUITE',
    title: 'Unified Commerce, Hospital & Broadcast Deck',
    summary: 'Operates Market Hub Mall, Smart Hospital wards, Church Sanctuary, 5K Broadcast, and Band Studio inside one synchronized grid.',
    ctaLabel: 'Enter Market Hub Mall',
    route: 'market-mall',
    image: ASSETS.enterpriseHologramSuite,
    alt: 'SMARTFORX holographic enterprise features suite command deck',
    variant: 'prismBreathe',
    overlayMode: 'specular',
  },
];

const DEPLOYMENT_BLUEPRINTS: {
  id: 'pilot' | 'county' | 'sovereign';
  label: string;
  tierTitle: string;
  rolloutWindow: string;
  coverageScope: string;
  agentFleet: string;
  auditSeal: string;
  summary: string;
  image: string;
  alt: string;
  variant: 'horizonSweep' | 'cinematicParallax' | 'prismBreathe';
  overlayMode: 'opticScan' | 'meridianArc' | 'vaultRadar';
}[] = [
  {
    id: 'pilot',
    label: 'Division Pilot',
    tierTitle: 'Single Division · 48-Hour Rapid Deployment',
    rolloutWindow: '48 Hours',
    coverageScope: '1–5 Operating Sites · Up to 25,000 Monthly Records',
    agentFleet: '3 Concurrent Agents + CSV Anomaly Scanner',
    auditSeal: 'Tamper-Evident Executive Export',
    summary:
      'Connects directly to existing pharmacy, treasury, or retail spreadsheets—identifying stockout and invoice leakage 14 days ahead without replacing legacy ERP systems.',
    image: ASSETS.omniRobotHero,
    alt: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER autonomous operations hardware bay',
    variant: 'horizonSweep',
    overlayMode: 'opticScan',
  },
  {
    id: 'county',
    label: 'County & Multi-Branch',
    tierTitle: 'Multi-Site Cluster · Regional Command Rollout',
    rolloutWindow: '72 Hours',
    coverageScope: 'Up to 20 Isolated Departments · Dual USD / KES Rails',
    agentFleet: '8 Concurrent Fleet Agents + 5-Step DAG SLA Rules',
    auditSeal: 'Donor & Governor Verified Briefings',
    summary:
      'Unifies multi-hospital pharmacies, sub-county revenue desks, and cold-chain logistics onto one shared command fabric with role-isolated workspaces.',
    image: ASSETS.overviewPavilion,
    alt: 'SMARTFORX executive glass command pavilion overlooking twilight skyline',
    variant: 'cinematicParallax',
    overlayMode: 'meridianArc',
  },
  {
    id: 'sovereign',
    label: 'Sovereign Cloud',
    tierTitle: 'National Ministry & Global Enterprise Enclave',
    rolloutWindow: '5 Days',
    coverageScope: 'Unlimited Regional Nodes · Multi-Country Edge Sync',
    agentFleet: 'Dedicated Enclave Cluster + Conflict ZOPA Accord Board',
    auditSeal: 'Zero-Trust Enclave + Hardware Keys',
    summary:
      'Provisions isolated regional cloud nodes across East Africa, MENA, and Europe with 2–6 ms edge latency, custom regulatory playbooks, and 24/7 principal engineers.',
    image: ASSETS.executiveBoardroom,
    alt: 'SMARTFORX sovereign executive strategy boardroom',
    variant: 'prismBreathe',
    overlayMode: 'vaultRadar',
  },
];

const MARKET_COUNTRIES_PAGE_SIZE = 12;

type MallFrontListingFilter = 'all' | 'flagship' | 'retail-food' | 'electronics-fashion' | 'hospitality-living';

const HOME_MALL_FALLBACK_LISTINGS: Pick<
  MallListing,
  'id' | 'slug' | 'title' | 'description' | 'priceUsd' | 'stockQty' | 'wing' | 'vendorName' | 'imageUrl'
>[] = [
  {
    id: 'mall-item-flagship',
    slug: 'MARKET-HUB-MALL',
    title: 'MARKET HUB MALL — Combined 28-Floor Mega Mall, 280 Shops & VIP Pass',
    description:
      'Official flagship SMARTFORX Market Hub Mall (Nairobi, Kenya) listing: 28 floors, 280 shops, 95 restaurants, 12 IMAX cinemas, 5-star suites & Gaming Zone — Corruption-Free & IP Protected.',
    priceUsd: 250,
    stockQty: 280,
    wing: 'Executive Luxury',
    vendorName: 'MARKET HUB MALL · By SMARTFORX INTELLIGENT',
    imageUrl: ASSETS.marketHubCombinedMall,
  },
  {
    id: 'mall-item-16',
    slug: 'SFX-2416',
    title: 'SMARTFORX Grand Hypermarket Weekly Family Basket & Fresh Essentials',
    description:
      'Complete supermarket bundle stocked daily with dairy, imported pantry staples, fresh organic greens & priority home delivery.',
    priceUsd: 95,
    stockQty: 140,
    wing: 'Supermarkets',
    vendorName: 'SMARTFORX Grand Supermarket',
    imageUrl: ASSETS.mallSupermarketPlaza,
  },
  {
    id: 'mall-item-18',
    slug: 'SFX-2418',
    title: 'Sovereign OLED 4K Executive Workstation & Smart Display Hub',
    description:
      'Ultra-bright 65-inch OLED display, workstation laptop dock, and high-speed tri-band router backed by instant replacement warranty.',
    priceUsd: 1290,
    stockQty: 19,
    wing: 'Electronics',
    vendorName: 'Horizon Electronics Hub',
    imageUrl: ASSETS.mallProductAudio,
  },
  {
    id: 'mall-item-23',
    slug: 'SFX-2423',
    title: '5-Star Skyline Presidential Suite & Rooftop Michelin-Style Tasting Dinner',
    description:
      'Overnight 5-star panoramic hotel stay paired with a 5-course fine dining dinner, spa thermal access, and chauffeured airport transfer.',
    priceUsd: 540,
    stockQty: 16,
    wing: '5-Star Hotels & Restaurants',
    vendorName: 'The Crown 5-Star Hotel & Dining',
    imageUrl: ASSETS.mallFoodFineDining,
  },
  {
    id: 'mall-item-28',
    slug: 'SFX-2428',
    title: 'IMAX 5K Laser Cinema VIP Recliner Pass + Gourmet Popcorn & Lounge',
    description:
      'Dolby Atmos premiere cinema screening with heated electric leather recliners, waiters-on-call, and private VIP balcony screening options.',
    priceUsd: 26,
    stockQty: 140,
    wing: 'Cinemas',
    vendorName: 'Lumiere 5K IMAX Cinemas',
    imageUrl: ASSETS.broadcastStudioStage,
  },
  {
    id: 'mall-item-27',
    slug: 'SFX-2427',
    title: 'SMARTFORX Sky Residences — Serviced 2-Bedroom Luxury Mall Apartment',
    description:
      'Fully furnished smart residences with private elevator access to the Mall, biometric entry, housekeeping, and panoramic city terrace.',
    priceUsd: 1850,
    stockQty: 12,
    wing: 'Apartments',
    vendorName: 'SMARTFORX Sky Residences',
    imageUrl: ASSETS.globalCampus,
  },
];

type StackLayerCategory = 'all' | 'intelligence' | 'automation' | 'stock' | 'hardware';
type StackInspectorMode = 'overview' | 'telemetry' | 'stock-guard';

const STACK_LAYER_CATEGORIES: { id: StackLayerCategory; label: string }[] = [
  { id: 'all', label: 'All 18 Layers' },
  { id: 'intelligence', label: 'Intelligence & Risk' },
  { id: 'stock', label: 'Stock & Corridors' },
  { id: 'automation', label: 'Automation & Agents' },
  { id: 'hardware', label: 'Security & Hardware' },
];

const STACK_CATEGORY_BY_ID: Record<string, Exclude<StackLayerCategory, 'all'>> = {
  'command-suite': 'intelligence',
  'crisis-war-room': 'intelligence',
  'workflow-matrix': 'automation',
  'forensic-vault': 'hardware',
  'sovereign-vault': 'hardware',
  'healthcare-network': 'stock',
  'treasury-matrix': 'intelligence',
  'corridor-ops': 'stock',
  'conflict-accord-engine': 'automation',
  'treasury-clearing-hall': 'intelligence',
  'maritime-port-sync': 'stock',
  'renewable-microgrid-nexus': 'automation',
  'self-optimizing-stock': 'stock',
  'optical-metrology-layer': 'hardware',
  'aviation-telecom-backbone': 'stock',
  'biometric-acoustic-enclave': 'hardware',
  'autonomous-monolith-core': 'automation',
  'showroom-stock-sync': 'stock',
};

export default function HomeView({
  onNavigate,
  isOwnerAuthenticated = false,
  userAccount = null,
  onOpenLegal,
}: HomeViewProps) {
  const siteContent = useSiteContent();
  const [showcaseIndex, setShowcaseIndex] = useState(0);
  const [isShowcasePaused, setIsShowcasePaused] = useState(false);
  const [stackCategoryFilter, setStackCategoryFilter] = useState<StackLayerCategory>('all');
  const [stackInspectorMode, setStackInspectorMode] = useState<StackInspectorMode>('overview');
  const [stockBufferDays, setStockBufferDays] = useState(14);
  const [demandSurgePct, setDemandSurgePct] = useState(25);
  const [selectedHubId, setSelectedHubId] = useState(GLOBAL_HUBS[0].id);
  const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>(null);
  const [marketRegionFilter, setMarketRegionFilter] = useState<'all' | HolidayRegion>('all');
  const [marketSearch, setMarketSearch] = useState('');
  const [marketPage, setMarketPage] = useState(1);
  const [showAllCountries, setShowAllCountries] = useState(false);
  const [simIndustryId, setSimIndustryId] = useState(INDUSTRIES[0].id);
  const [simSites, setSimSites] = useState(8);
  const {
    languageCode,
    setLanguage,
    currencyCode,
    setCurrency,
    convertFromUsd,
    formatMoney,
    t,
  } = useGlobalLocaleCurrency();
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<'pilot' | 'county' | 'sovereign'>('county');
  const [mallListingsPreview, setMallListingsPreview] = useState<MallListing[]>([]);
  const [mallListingFilter, setMallListingFilter] = useState<MallFrontListingFilter>('all');
  const [mallListingQuery, setMallListingQuery] = useState('');
  const [heroStageMode, setHeroStageMode] = useState<'3d' | 'visual'>('3d');
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    void fetchWithOfflineCache<{ listings?: MallListing[] }>('/api/mall/overview', 'mall-overview')
      .then(({ data }) => {
        if (active && Array.isArray(data?.listings) && data.listings.length > 0) {
          setMallListingsPreview(data.listings);
        }
      })
      .catch(() => {
        // Fallback array renders automatically
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isShowcasePaused) return;
    const timer = window.setInterval(() => {
      setShowcaseIndex((prev) => (prev + 1) % CAPABILITY_SHOWCASE.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isShowcasePaused]);

  const filteredStackLayers = useMemo(() => {
    return CAPABILITY_SHOWCASE.map((item, globalIdx) => ({ item, globalIdx })).filter(({ item }) => {
      if (stackCategoryFilter === 'all') return true;
      return STACK_CATEGORY_BY_ID[item.id] === stackCategoryFilter;
    });
  }, [stackCategoryFilter]);

  const activeShowcase = CAPABILITY_SHOWCASE[showcaseIndex] ?? CAPABILITY_SHOWCASE[0];

  const stockShieldMetrics = useMemo(() => {
    const preventionPct = Math.min(99.98, 92.4 + stockBufferDays * 0.42 - demandSurgePct * 0.08);
    const capitalFreedUsd = Math.round(42000 + stockBufferDays * 2850 + demandSurgePct * 640);
    const autoTriggerDay = Math.max(2, Math.round(stockBufferDays * 0.58));
    return {
      preventionPct: preventionPct.toFixed(2),
      capitalFreedUsd,
      autoTriggerDay,
    };
  }, [stockBufferDays, demandSurgePct]);
  const activeHub = GLOBAL_HUBS.find((h) => h.id === selectedHubId) ?? GLOBAL_HUBS[0];
  const activeCountry: InternationalMarketCountry | null = useMemo(
    () =>
      selectedCountryCode
        ? INTERNATIONAL_MARKET_COUNTRIES.find((c) => c.code === selectedCountryCode) ?? null
        : null,
    [selectedCountryCode],
  );

  const filteredCountries = useMemo(() => {
    const q = marketSearch.trim().toLowerCase();
    return INTERNATIONAL_MARKET_COUNTRIES.filter((country) => {
      const regionMatch = marketRegionFilter === 'all' || country.region === marketRegionFilter;
      if (!regionMatch) return false;
      if (!q) return true;
      return (
        country.name.toLowerCase().includes(q) ||
        country.code.toLowerCase().includes(q) ||
        country.region.toLowerCase().includes(q) ||
        country.gatewayCity.toLowerCase().includes(q)
      );
    });
  }, [marketRegionFilter, marketSearch]);

  const totalMarketPages = Math.max(1, Math.ceil(filteredCountries.length / MARKET_COUNTRIES_PAGE_SIZE));
  const clampedMarketPage = Math.min(marketPage, totalMarketPages);
  const visibleMarketCountries = useMemo(() => {
    if (showAllCountries) return filteredCountries;
    const start = (clampedMarketPage - 1) * MARKET_COUNTRIES_PAGE_SIZE;
    return filteredCountries.slice(start, start + MARKET_COUNTRIES_PAGE_SIZE);
  }, [filteredCountries, showAllCountries, clampedMarketPage]);

  const simIndustry = INDUSTRIES.find((i) => i.id === simIndustryId) ?? INDUSTRIES[0];
  const activeBlueprint =
    DEPLOYMENT_BLUEPRINTS.find((b) => b.id === selectedBlueprintId) ?? DEPLOYMENT_BLUEPRINTS[1];
  const estimatedAnnualSavingsUsd = Math.round(simIndustry.avgMonthlySavingsUsd * (simSites / 4) * 12);
  const displayCurrencyMeta = getCurrencyOption(currencyCode);
  const displaySavingsAmount = Math.round(convertFromUsd(estimatedAnnualSavingsUsd, currencyCode));

  const frontMallListings = useMemo(() => {
    const source = mallListingsPreview.length > 0 ? mallListingsPreview : HOME_MALL_FALLBACK_LISTINGS;
    const q = mallListingQuery.trim().toLowerCase();
    return source
      .filter((item) => {
        if (mallListingFilter === 'flagship') {
          if (
            item.slug !== 'MARKET-HUB-MALL' &&
            !item.title.toLowerCase().includes('market hub') &&
            !item.wing.toLowerCase().includes('luxury') &&
            !item.wing.toLowerCase().includes('b2b')
          ) {
            return false;
          }
        } else if (mallListingFilter === 'retail-food') {
          if (
            !/supermarket|grocery|food|cooking|baker|coffee|fuel/i.test(`${item.wing} ${item.title}`)
          ) {
            return false;
          }
        } else if (mallListingFilter === 'electronics-fashion') {
          if (
            !/electronic|phone|fashion|clothes|boutique|watch|audio/i.test(`${item.wing} ${item.title}`)
          ) {
            return false;
          }
        } else if (mallListingFilter === 'hospitality-living') {
          if (
            !/hotel|apartment|cinema|casino|fountain|court|bank|forex|gym/i.test(`${item.wing} ${item.title}`)
          ) {
            return false;
          }
        }
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.wing.toLowerCase().includes(q) ||
          item.vendorName.toLowerCase().includes(q) ||
          item.slug.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [mallListingsPreview, mallListingFilter, mallListingQuery]);

  const handleOpenMallListing = (slug: string) => {
    onNavigate('market-mall');
    if (typeof window !== 'undefined') {
      window.location.hash = `market/${encodeURIComponent(slug)}`;
    }
  };

  const hqPoint = HUB_COORDS['nairobi-hq'];
  const activePoint = HUB_COORDS[activeHub.id] ?? HUB_COORDS['nairobi-hq'];
  const activeHubVisual = HUB_VISUALS[activeHub.id] ?? HUB_VISUALS['nairobi-hq'];

  const stageImage = activeCountry ? activeCountry.image : activeHubVisual.image;
  const stageAlt = activeCountry ? activeCountry.imageAlt : activeHubVisual.alt;
  const stageVariant = activeCountry ? activeCountry.variant : activeHubVisual.variant;
  const stageOverlay = activeCountry ? activeCountry.overlayMode : activeHubVisual.overlayMode;
  const stageRegionText = activeCountry
    ? `${activeCountry.flag} ${activeCountry.name} · ${activeCountry.region} · Routed via ${activeCountry.gatewayCity}`
    : activeHub.region;
  const stageTitleText = activeCountry
    ? `${activeCountry.name} (${activeCountry.code}) — ${activeCountry.corridorRole}`
    : `${activeHub.city} — ${activeHub.role}`;
  const stageLatencyMs = activeCountry ? activeCountry.latencyMs : activeHub.latencyMs;
  const stageUptime = activeCountry ? activeCountry.uptime : activeHub.uptime;

  return (
    <div className="divide-y divide-white/10">
      {/* Hero Section with Sovereign AI Command Stage */}
      <section className="relative overflow-hidden bg-transparent">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_16%_20%,var(--sfx-aura-1,rgba(252,211,77,0.14)),transparent_62%),radial-gradient(ellipse_60%_50%_at_86%_22%,var(--sfx-aura-2,rgba(255,255,255,0.06)),transparent_65%)]"
        />
        <div className="relative z-10 mx-auto max-w-[1280px] px-6 py-16 lg:py-24">
        <div className="grid items-stretch gap-12 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] font-medium uppercase tracking-[0.18em]">
              <SmartforxLogo size={24} tone="gold" decorative className="shrink-0" />
              <span className="text-[#D4AF37]">
                {siteContent.brandTitle} · {siteContent.brandSubtitle}
              </span>
              <span aria-hidden="true" className="text-white/20">|</span>
              <span className="text-[#94A3B8]">{siteContent.operationsRegionBadge}</span>
            </div>
            <h1
              className="mt-5 font-display font-bold tracking-[-0.03em] text-[#FAFAFA] leading-[1.06]"
              style={{ fontSize: 'clamp(2.5rem, 4.6vw, 4.25rem)', textWrap: 'balance' }}
            >
              {siteContent.heroTitle}
            </h1>
            <p className="mt-5 max-w-xl text-base sm:text-lg font-normal leading-relaxed text-[#CBD5E1]">
              {siteContent.heroWelcomeMessage}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('demo')}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#06070B] shadow-[0_12px_32px_-10px_rgba(212,175,55,0.7)] transition-all duration-150 hover:bg-[#E5C65C] active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                {siteContent.heroPrimaryCtaLabel}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('market-mall')}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.14] bg-white/[0.04] px-5 text-sm font-medium text-[#FAFAFA] backdrop-blur-md transition-colors duration-150 hover:border-[#D4AF37]/50 hover:bg-white/[0.08] hover:text-[#FCD34D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <Store className="h-4 w-4 text-emerald-300" />
                {t('nav.market-mall', 'Enter Market Hub Mall')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('research-hub')}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.1] bg-transparent px-4 text-sm font-medium text-[#CBD5E1] transition-colors duration-150 hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <Globe2 className="h-4 w-4 text-[#D4AF37]" />
                {t('nav.research-hub', 'Research Hub')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('omni-core', 'simulator')}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.1] bg-transparent px-4 text-sm font-medium text-[#CBD5E1] transition-colors duration-150 hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                {siteContent.heroSecondaryCtaLabel}
              </button>
              <PWAInstallButton onOpenStoreGuide={() => onNavigate('demo')} />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <div className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 text-xs backdrop-blur-md">
                <Globe2 className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                <label htmlFor="home-hero-language" className="text-[11px] font-medium text-[#94A3B8]">
                  {t('lang.selectorLabel', 'Language')}:
                </label>
                <select
                  id="home-hero-language"
                  data-no-translate="true"
                  value={languageCode}
                  onChange={(e) => setLanguage(e.target.value, 'overview')}
                  className="bg-transparent font-medium text-[#FAFAFA] focus:outline-none"
                >
                  {ALL_WORLD_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="bg-[#0B0D14] text-[#FAFAFA]">
                      {lang.nativeName} ({lang.name})
                    </option>
                  ))}
                </select>
              </div>
              <div className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 text-xs backdrop-blur-md">
                <label htmlFor="home-hero-currency" className="text-[11px] font-medium text-[#94A3B8]">
                  {t('currency.selectorLabel', 'Currency')}:
                </label>
                <select
                  id="home-hero-currency"
                  data-no-translate="true"
                  value={currencyCode}
                  onChange={(e) => setCurrency(e.target.value, 'overview')}
                  className="bg-transparent font-mono font-semibold text-emerald-300 focus:outline-none"
                >
                  {ALL_WORLD_CURRENCIES.map((cur) => (
                    <option key={cur.code} value={cur.code} className="bg-[#0B0D14] text-[#FAFAFA]">
                      {cur.code} ({cur.symbol})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#94A3B8]">
              <span>{t('hero.subtitle', siteContent.heroAudienceStrip)}</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#080A11]/82 shadow-[0_32px_90px_-28px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#06070B]/70 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#FCD34D]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate tracking-tight">OMNI CORE · Sovereign 3D Command Stage</span>
                </div>
                <div className="flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-white/[0.03] p-0.5">
                  <button
                    type="button"
                    onClick={() => setHeroStageMode('3d')}
                    className={`relative inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      heroStageMode === '3d' ? 'text-[#06070B]' : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {heroStageMode === '3d' && (
                      <motion.span
                        layoutId="sfx-hero-stage-mode"
                        transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 480, damping: 36 }}
                        className="absolute inset-0 rounded-md bg-[#D4AF37]"
                      />
                    )}
                    <Box className="relative z-10 h-3 w-3" />
                    <span className="relative z-10">3D Live Core</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroStageMode('visual')}
                    className={`relative inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      heroStageMode === 'visual' ? 'text-[#06070B]' : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {heroStageMode === 'visual' && (
                      <motion.span
                        layoutId="sfx-hero-stage-mode"
                        transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 480, damping: 36 }}
                        className="absolute inset-0 rounded-md bg-[#D4AF37]"
                      />
                    )}
                    <ImageIcon className="relative z-10 h-3 w-3" />
                    <span className="relative z-10">Complex View</span>
                  </button>
                </div>
              </div>

              <div className="relative flex-1 min-h-[360px]">
                {heroStageMode === '3d' ? (
                  <Suspense
                    fallback={
                      <div className="flex h-[360px] sm:h-[400px] w-full flex-col items-center justify-center bg-[#06070B] p-6 text-center">
                        <SmartforxLogo size={42} tone="gold" decorative />
                        <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-widest text-[#FCD34D]">
                          Initializing 3D Quantum Core
                        </p>
                      </div>
                    }
                  >
                    <SovereignOrbitalEngine3D heightClass="h-[360px] sm:h-[400px]" />
                  </Suspense>
                ) : (
                  <AnimatedImage
                    src={ASSETS.heroComplex}
                    alt="SMARTFORX INTELLIGENT autonomous enterprise command center and neural telemetry"
                    fetchPriority="high"
                    loading="eager"
                    variant="auroraDrift"
                    overlayMode="specular"
                    containerClassName="h-full min-h-[360px] sm:min-h-[400px]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070B]/95 via-[#06070B]/25 to-transparent"
                    />
                    <div className="pointer-events-none absolute right-4 top-4 flex items-center rounded-xl border border-white/[0.12] bg-[#06070B]/75 p-2 backdrop-blur-md">
                      <SmartforxLogo size={34} tone="gold" decorative />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FCD34D]">
                        SMARTFORX INTELLIGENT · 89 LANGUAGES · 161 CURRENCIES
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#E4E4E7]">
                        Unified enterprise operations across {TOTAL_SECTOR_COUNT.toLocaleString()} sectors, Hospital clinical triage, 5K Broadcast, Band Music, and real-time multi-currency rails.
                      </p>
                    </div>
                  </AnimatedImage>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#06070B]/70 px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#94A3B8] tabular-nums">
                  <span className="font-mono font-semibold text-emerald-300">100.000% SLA</span>
                  <span aria-hidden="true" className="text-white/20">·</span>
                  <span>{TOTAL_SECTOR_COUNT.toLocaleString()} Sectors</span>
                  <span aria-hidden="true" className="text-white/20">·</span>
                  <span>89 Languages</span>
                  <span aria-hidden="true" className="text-white/20">·</span>
                  <span>161 Currencies</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('omni-core', 'command')}
                  className="inline-flex items-center gap-1 font-medium text-[#FCD34D] transition-colors hover:text-white whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Open OMNI CORE</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Quantified Proof Strip directly adjacent to Hero claims */}
        <div className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] md:grid-cols-4">
          {[
            {
              val: <AnimatedNumber value={100} decimals={3} suffix="%" />,
              label: 'Verified Uptime SLA',
              accent: 'text-[#FCD34D]',
            },
            {
              val: <AnimatedNumber value={0} decimals={4} suffix="%" />,
              label: 'Operational Error Rate · Zero Errors',
              accent: 'text-emerald-300',
            },
            {
              val: <AnimatedNumber value={14} suffix=" Days" />,
              label: 'Early Warning Before Problems Hit',
              accent: 'text-sky-300',
            },
            {
              val: <AnimatedNumber value={48} suffix=" Hours" />,
              label: 'Full Setup & Global Rollout',
              accent: 'text-violet-300',
            },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              whileHover={prefersReducedMotion ? undefined : { y: -2 }}
              className="bg-[#080A11]/88 p-6 backdrop-blur-xl transition-colors hover:bg-[#0D111D]"
            >
              <p className={`font-mono text-2xl font-semibold tracking-tight tabular-nums ${stat.accent}`}>{stat.val}</p>
              <p className="mt-1.5 text-xs font-medium text-[#94A3B8]">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Self-Explanatory 3-Step Quick Guide with Live Animated Banners */}
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            {
              step: 'STEP 01 · PICK YOUR INDUSTRY',
              title: 'Choose from 1,000,016 ready-made templates',
              desc: (
                <>
                  Open <strong className="text-[#FAFAFA]">Industries</strong> or{' '}
                  <strong className="text-[#FAFAFA]">OMNI CORE</strong> to test Hospital, Finance, Energy, Government, or upload any spreadsheet.
                </>
              ),
              cta: 'Browse Industries',
              img: ASSETS.enterpriseSupplyTelemetry,
              alt: 'Live autonomous supply corridor and regional inventory telemetry display',
              variant: 'auroraDrift' as const,
              overlay: 'telemetryGrid' as const,
              badgeColor: 'text-sky-300',
              onClick: () => onNavigate('industries'),
            },
            {
              step: 'STEP 02 · SIMULATE & AUTOMATE',
              title: 'Stress-test shocks & enforce SLA workflows',
              desc: 'Run a Crisis War-Room stress test or compile automatic 5-step workflow escalations before supply or cashflow trouble hits.',
              cta: 'Launch War Room & Workflows',
              img: ASSETS.enterpriseAutonomousCommand,
              alt: 'Luminous autonomous enterprise command hall running multi-agent orchestrations',
              variant: 'orbitPulse' as const,
              overlay: 'opticScan' as const,
              badgeColor: 'text-amber-300',
              onClick: () => onNavigate('omni-core', 'simulator'),
            },
            {
              step: 'STEP 03 · TIERED ADVERTISING ENGINE',
              title: 'Scale reach from $49 Starter to $4,800 Premium',
              desc: 'Launch commercial ad campaigns across LinkedIn, X, WhatsApp, Reddit, and Google Search from lower entry slots to flagship syndication.',
              cta: 'Explore Ad Plans ($49–$4,800)',
              img: ASSETS.mallGrandPlazaAtrium,
              alt: 'Bright sunlit commercial Market Hub Mall atrium with dynamic media screens',
              variant: 'prismPulse' as const,
              overlay: 'quantumMesh' as const,
              badgeColor: 'text-emerald-300',
              onClick: () => document.getElementById('self-marketing')?.scrollIntoView({ behavior: 'smooth' }),
            },
          ].map((card, idx) => (
            <motion.div
              key={card.step}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              whileHover={prefersReducedMotion ? undefined : { y: -3 }}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080A11]/82 backdrop-blur-xl transition-all duration-200 hover:border-[#D4AF37]/45 hover:bg-[#0B0E18]/90 hover:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]"
            >
              <AnimatedImage
                src={card.img}
                alt={card.alt}
                loading="lazy"
                variant={card.variant}
                overlayMode={card.overlay}
                showMotionToggle
                containerClassName="aspect-[16/9] w-full border-b border-white/[0.08]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080A11] via-transparent to-transparent"
                />
              </AnimatedImage>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <p className={`font-mono text-[10px] font-semibold uppercase tracking-[0.16em] ${card.badgeColor}`}>{card.step}</p>
                  <h2 className="mt-1.5 font-display text-base font-semibold tracking-tight text-[#FAFAFA]">{card.title}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">{card.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={card.onClick}
                  className="mt-5 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#FCD34D] transition-colors hover:text-white whitespace-nowrap"
                >
                  {card.cta} <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Next-Gen Intelligence, Creativity & Opt-In Connection Suite */}
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: 'Creative Studio',
              desc: 'Generate songs, movie scripts, animation boards, and visual prompt packs with schematic SVG previews.',
              cta: 'Open Creative Studio',
              icon: Wand2,
              accent: 'text-[#FCD34D]',
              onClick: () => onNavigate('omni-core', 'creative-studio'),
            },
            {
              title: 'Scenario Forecasting',
              desc: 'Model Conservative, Base & Optimistic trajectories with live sliders, sensitivity matrix, and AI commentary.',
              cta: 'Launch Forecast Model',
              icon: TrendingUp,
              accent: 'text-sky-300',
              onClick: () => onNavigate('omni-core', 'forecasting'),
            },
            {
              title: 'Partner Directory',
              desc: 'Consent-based opt-in matching with transparent compatibility scores and mutual-acceptance contact unlock.',
              cta: 'Open Partner Hub',
              icon: HeartHandshake,
              accent: 'text-emerald-300',
              onClick: () => onNavigate('partner-directory'),
            },
            {
              title: 'Full Research Briefs',
              desc: 'Live World Pulse dossiers with context, timeline estimates, risk watchpoints, takeaways, and cited sources.',
              cta: 'Explore Research Hub',
              icon: Globe2,
              accent: 'text-amber-300',
              onClick: () => onNavigate('research-hub'),
            },
          ].map((suite) => {
            const Icon = suite.icon;
            return (
              <button
                key={suite.title}
                type="button"
                onClick={suite.onClick}
                className="group flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-5 text-left backdrop-blur-xl transition-all hover:border-[#D4AF37]/50 hover:bg-[#0B0E18]/92"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03]">
                      <Icon className={`h-4 w-4 ${suite.accent}`} />
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#71717A] transition-transform group-hover:translate-x-0.5 group-hover:text-[#FCD34D]" />
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#FAFAFA]">{suite.title}</h3>
                  <p className="text-xs leading-relaxed text-[#94A3B8]">{suite.desc}</p>
                </div>
                <span className={`font-mono text-[11px] font-semibold ${suite.accent}`}>{suite.cta}</span>
              </button>
            );
          })}
        </div>

        {/* All-Divisions Interactive Animated Visual Showcase */}
        <div className="mt-12 rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-6 sm:p-8 backdrop-blur-xl shadow-[0_28px_80px_-28px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.05)] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                Live Platform Visual Directory
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-[#FAFAFA]">
                Every Page &amp; Operational Wing — Live Animated Previews
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('omni-core', 'command')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Launch OMNI Command AI
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                {
                  title: 'OMNI CORE Command AI',
                  subtitle: 'Quantum Tech Orchestrator, Workflows, Crisis Simulator & 89-Language Core',
                  route: 'omni-core',
                  tab: 'command',
                  img: ASSETS.omniArchitecture,
                  variant: 'auroraDrift',
                  overlay: 'quantumMesh',
                },
                {
                  title: 'Hospital Wards & Triage',
                  subtitle: 'Emergency Trauma, ICU Beds, Pharmacy & Live Intake',
                  route: 'industries',
                  img: ASSETS.hospitalCenter,
                  variant: 'prismPulse',
                  overlay: 'laserTrace',
                },
                {
                  title: 'Church Activities & 5K Stream',
                  subtitle: 'Sanctuary Services, Confidential Prayer & Ministry Teams',
                  route: 'church-activities',
                  img: ASSETS.churchSanctuary,
                  variant: 'float',
                  overlay: 'meridianArc',
                },
                {
                  title: 'Broadcast 5K & Band Arena',
                  subtitle: '14-Channel Media Switchboard & 24-Bit Concert Stage',
                  route: 'broadcast',
                  img: ASSETS.broadcastStudioStage,
                  variant: 'orbitPulse',
                  overlay: 'opticScan',
                },
                {
                  title: 'Market Hub Mall (26 Wings & Casino)',
                  subtitle: 'Supermarkets, Luxury Fashion, Electronics, 5-Star Hotels & Gaming Zone',
                  route: 'market-mall',
                  img: ASSETS.marketHubCombinedMall,
                  variant: 'prismPulse',
                  overlay: 'specular',
                },
                {
                  title: 'Global Research Observatory',
                  subtitle: 'Continuous Scientific Briefings, Citation Feeds & Live Synthesis',
                  route: 'research-hub',
                  img: ASSETS.researchHubObservatory,
                  variant: 'horizonSweep',
                  overlay: 'telemetryGrid',
                },
                {
                  title: 'Cyber Fortress & Zero-Error Ops',
                  subtitle: 'Hardware Fingerprint Auth, Anti-Bribery Ledger & ROI Engine',
                  route: 'solutions',
                  img: ASSETS.enterpriseCyberFortress,
                  variant: 'vaultLockSpin',
                  overlay: 'vaultRadar',
                },
              ] as {
                title: string;
                subtitle: string;
                route: AppRoute;
                tab?: WorkspaceTab;
                img: string;
                variant: AnimatedImageVariant;
                overlay: AnimatedOverlayMode;
              }[]
            ).map((card, idx) => (
              <motion.div
                key={card.title}
                role="button"
                tabIndex={0}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.25) }}
                whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                onClick={() => onNavigate(card.route, card.tab)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigate(card.route, card.tab);
                  }
                }}
                className="group cursor-pointer text-left overflow-hidden rounded-xl border border-white/15 bg-[#0C0F1A] transition-colors hover:border-[#D4AF37]/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <AnimatedImage
                  src={card.img}
                  alt={card.title}
                  loading="lazy"
                  variant={card.variant}
                  overlayMode={card.overlay}
                  showMotionToggle
                  containerClassName="aspect-[16/10] w-full border-b border-white/10"
                />
                <div className="p-3.5">
                  <p className="text-xs font-semibold text-[#FAFAFA] group-hover:text-[#D4AF37] transition-colors">
                    {card.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#CBD5E1] line-clamp-2">
                    {card.subtitle}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Front-End Market Hub Mall & Gaming Zone Live Flagship Banner */}
        <div className="mt-10 space-y-5 rounded-2xl border border-emerald-400/35 bg-[#101622] p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <Store className="h-3.5 w-3.5" />
                <span>Front-End Storefront · 26 Wings · Business Centre · Gaming Zone &amp; Casino</span>
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
                SMARTFORX Market Hub Mall Combined Tower — Open on the Front End
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#CBD5E1]">
                Shop global electronics, luxury boutique fashion, fresh groceries, 5-star hotel suites, currency desks, and enter the live/online/offline Gaming Zone &amp; Casino directly from the public front end with instant exact-amount checkout in 161 currencies.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('market-mall')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
              >
                <Store className="h-4 w-4" />
                <span>Shop Market Hub Mall</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('market-mall')}
                className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-4 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-400 hover:text-[#09090B] whitespace-nowrap"
              >
                <Gamepad2 className="h-4 w-4" />
                <span>Enter Gaming Zone &amp; Casino</span>
              </button>
            </div>
          </div>
          <CombinedMallHeroStage
            isOwnerAuthenticated={isOwnerAuthenticated}
            onOpenMarketMall={() => onNavigate('market-mall')}
            initialZoneId="arcade"
          />

          {/* Live Market Hub Mall Website Storefront Listings */}
          <div className="space-y-4 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                  Verified Website Directory · {(mallListingsPreview.length || HOME_MALL_FALLBACK_LISTINGS.length).toLocaleString()} Active Storefront Listings
                </p>
                <h3 className="mt-0.5 font-display text-lg font-bold text-[#FAFAFA]">
                  Featured Market Hub Mall Listings (Nairobi 28-Floor Flagship &amp; 26 Wings)
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <span className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2">
                    <AnimatedSearchIcon size="sm" active={mallListingQuery.trim().length > 0} />
                  </span>
                  <input
                    type="search"
                    aria-label="Filter Market Hub Mall listings"
                    value={mallListingQuery}
                    onChange={(e) => setMallListingQuery(e.target.value)}
                    placeholder="Search mall shops, wing, hotel..."
                    className="w-56 rounded-lg border border-white/15 bg-[#09090B] py-2 pl-9 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('market-mall')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors whitespace-nowrap"
                >
                  View Full Mall Catalog
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Website Mall Listings' },
                  { id: 'flagship', label: 'Market Hub Mall Flagship' },
                  { id: 'retail-food', label: 'Supermarkets & Dining' },
                  { id: 'electronics-fashion', label: 'Electronics & Fashion' },
                  { id: 'hospitality-living', label: 'Hotels, Cinema & Casino' },
                ] as { id: MallFrontListingFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMallListingFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    mallListingFilter === tab.id
                      ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                      : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {frontMallListings.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#09090B] p-6 text-center text-xs text-[#A1A1AA]">
                No Market Hub Mall listings match &ldquo;{mallListingQuery}&rdquo;.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMallListingFilter('all');
                    setMallListingQuery('');
                  }}
                  className="font-semibold text-[#D4AF37] hover:underline"
                >
                  Show all listings
                </button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {frontMallListings.map((item) => {
                  const isFlagship = item.slug === 'MARKET-HUB-MALL';
                  return (
                    <div
                      key={item.id}
                      className={`group flex flex-col justify-between overflow-hidden rounded-xl border bg-[#0C0F1A] transition-colors ${
                        isFlagship
                          ? 'border-[#D4AF37]/65 hover:border-[#D4AF37]'
                          : 'border-white/15 hover:border-[#D4AF37]/55'
                      }`}
                    >
                      <div>
                        <AnimatedImage
                          src={item.imageUrl || ASSETS.marketHubCombinedMall}
                          alt={item.title}
                          loading="lazy"
                          variant={isFlagship ? 'cinematicParallax' : 'panRight'}
                          overlayMode="specular"
                          containerClassName="aspect-[16/10] w-full border-b border-white/10"
                        >
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C0F1A] via-transparent to-transparent"
                          />
                          <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2 text-[11px] font-mono">
                            <span className="truncate font-semibold text-[#D4AF37]">{item.wing}</span>
                            <span className="text-emerald-300 tabular-nums shrink-0">{item.stockQty} available</span>
                          </div>
                        </AnimatedImage>
                        <div className="p-4 pb-2">
                          <p className="text-[11px] font-medium text-[#A1A1AA] truncate">{item.vendorName}</p>
                          <h4 className="mt-1 font-display text-sm font-bold text-[#FAFAFA] line-clamp-2 group-hover:text-[#D4AF37] transition-colors">
                            {item.title}
                          </h4>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1] line-clamp-2">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
                        <div>
                          <p className="font-mono text-sm font-bold text-[#D4AF37] tabular-nums">
                            {formatMoney(item.priceUsd, currencyCode)}
                          </p>
                          <p className="font-mono text-[10px] text-[#71717A] tabular-nums">
                            {item.slug}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenMallListing(item.slug)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/45 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>{isFlagship ? 'Open Market Hub Mall' : 'Open Listing'}</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        </div>
      </section>

      {/* Executive Mission Control & Live Platform Pulse */}
      <MissionControlSection onNavigate={onNavigate} isOwnerAuthenticated={isOwnerAuthenticated} />

      {/* Complex Autonomous Command Suites Quick-Launch */}
      <section className="mx-auto max-w-[1200px] px-6 py-20">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium text-[#D4AF37]">
              SMARTFORX INTELLIGENT · C.E.O THE FOUNDER · Interactive Tools
            </p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
              style={{ textWrap: 'balance' }}
            >
              Four live tools you can run right now—click any module to try it
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
              Resolve active disputes, stress-test emergencies, build step-by-step automation rules, or scan spreadsheets for hidden errors in one click.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('omni-core', 'simulator')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
          >
            Open Full Command Workspace
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {COMPLEX_SUITES.map((suite) => {
            const Icon = suite.icon;
            return (
              <div
                key={suite.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#111114]"
              >
                <AnimatedImage
                  src={suite.image}
                  alt={suite.imageAlt}
                  loading="lazy"
                  variant={suite.variant}
                  overlayMode={suite.overlayMode}
                  containerClassName="aspect-[16/10] w-full"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111114] via-transparent to-transparent"
                  />
                  <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-md border border-[#D4AF37]/40 bg-[#09090B]/85 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#D4AF37] backdrop-blur-sm">
                    <Icon className="h-3.5 w-3.5" />
                    <span>{suite.metric}</span>
                  </div>
                </AnimatedImage>

                <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                  <div>
                    <p className="font-mono text-xs text-[#D4AF37]">{suite.kicker}</p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#FAFAFA]">{suite.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">{suite.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('omni-core', suite.tab)}
                    className="inline-flex w-fit items-center gap-2 rounded-lg border border-[#D4AF37]/60 px-4 py-2 text-xs font-semibold text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
                  >
                    Launch Module
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Visual Operations Gallery & 5-Axis Readiness Radar */}
      <ComplexCommandGallery onNavigate={onNavigate} />

      {/* Next-Gen Capabilities & Animated Holographic Features Suite */}
      <section className="mx-auto max-w-[1200px] px-6 py-16">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              NEXT-GEN TECHNOLOGY &amp; SILENT SENTINEL UPGRADE
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
              Hyper-Speed Architecture, Holographic Features &amp; Owner CCTV
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
              Explore the upgraded high-speed core featuring pre-warmed caches, GPU-accelerated animated visuals, continuous all-system security sweeps, and live Owner CCTV telemetry.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('activity')}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 py-2 text-xs font-semibold text-[#FCD34D] transition-colors hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
          >
            <span>Open Owner CCTV &amp; Security</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {NEXT_GEN_FEATURE_DECK.map((feat) => (
            <div
              key={feat.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#111114] transition-colors hover:border-[#D4AF37]/50"
            >
              <AnimatedImage
                src={feat.image}
                alt={feat.alt}
                loading="lazy"
                variant={feat.variant}
                overlayMode={feat.overlayMode}
                containerClassName="aspect-[16/10] w-full"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111114] via-transparent to-transparent"
                />
                <span className="absolute left-3 top-3 rounded-md border border-[#D4AF37]/40 bg-[#09090B]/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FCD34D] backdrop-blur-sm">
                  {feat.tag}
                </span>
              </AnimatedImage>

              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div>
                  <h3 className="font-display text-base font-bold text-[#FAFAFA]">{feat.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">{feat.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(feat.route, feat.tab)}
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#D4AF37]/55 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
                >
                  <span>{feat.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* The Cost of Error + Asymmetric OMNI CORE Pillars */}
      <section className="mx-auto max-w-[1200px] px-6 py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#D4AF37]">The Cost of Friction</p>
            <h2
              className="mt-3 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
              style={{ textWrap: 'balance' }}
            >
              Global enterprises lose $4.7 trillion annually to preventable error.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#A1A1AA]">
              Conventional software logs anomalies after budgets are overrun or shelves run empty. OMNI CORE intercepts operational drift two weeks early and executes verified remediation workflows automatically.
            </p>

            <AnimatedImage
              src={ASSETS.omniArchitecture}
              alt="Precision matte black and brushed brass compute module for SMARTFORX INTELLIGENT · C.E.O THE FOUNDER"
              loading="lazy"
              variant="orbitPulse"
              overlayMode="vaultRadar"
              containerClassName="mt-8 rounded-xl border border-white/10"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-between gap-6 lg:col-span-7">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35 }}
              className="overflow-hidden rounded-xl border border-white/15 bg-[#121626]"
            >
              <div className="grid sm:grid-cols-12">
                <AnimatedImage
                  src={ASSETS.crisisWarRoom}
                  alt="14-day crisis trajectory modeling and autonomous shock defense"
                  loading="lazy"
                  variant="cinematicParallax"
                  overlayMode="telemetryGrid"
                  showMotionToggle
                  containerClassName="aspect-[16/10] sm:aspect-auto sm:h-full sm:col-span-5"
                />
                <div className="p-7 sm:col-span-7">
                  <p className="font-mono text-xs text-[#D4AF37]">01 · Stress-Test</p>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[#FAFAFA]">
                    14-Day Crisis Trajectory Modeling
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                    Simulates simultaneous FX shocks, clinic supply delays, and utility brownouts before service interruption impacts operations.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('omni-core', 'simulator')}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#D4AF37] hover:underline whitespace-nowrap"
                  >
                    Open Crisis War Room
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>

            <div className="grid gap-6 sm:grid-cols-2">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: 0.05 }}
                className="overflow-hidden rounded-xl border border-white/15 bg-[#121626]"
              >
                <AnimatedImage
                  src={ASSETS.enterpriseAutonomousCommand}
                  alt="Self-healing operations agent fleet executing 90% automated remediation"
                  loading="lazy"
                  variant="orbitPulse"
                  overlayMode="opticScan"
                  containerClassName="aspect-[16/9] w-full border-b border-white/10"
                />
                <div className="p-6">
                  <p className="font-mono text-xs text-sky-300">02 · Automate</p>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[#FAFAFA]">
                    Self-Healing Operations
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                    Resolves up to 90% of repetitive finance, HR onboarding, compliance reporting, and escalation queues with human-in-the-loop oversight reserved for strategic exceptions.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('omni-core', 'orchestrator')}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#D4AF37] hover:underline whitespace-nowrap"
                  >
                    Open Agent Fleet
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="overflow-hidden rounded-xl border border-white/15 bg-[#121626]"
              >
                <AnimatedImage
                  src={ASSETS.globalCampus}
                  alt="Global 48-hour regional campus and subsidiary rollout command"
                  loading="lazy"
                  variant="horizonSweep"
                  overlayMode="quantumMesh"
                  containerClassName="aspect-[16/9] w-full border-b border-white/10"
                />
                <div className="p-6">
                  <p className="font-mono text-xs text-emerald-300">03 · Scale</p>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[#FAFAFA]">
                    48-Hour Global Expansion
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                    Launch isolated regional workspaces across counties or international subsidiaries with localized KES/USD billing, verified audit trails, and instant executive PDF briefings.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('omni-core', 'government')}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#D4AF37] hover:underline whitespace-nowrap"
                  >
                    View Regional Command
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Animated Visual Showcase */}
      <section className="mx-auto max-w-[1200px] px-6 py-20 space-y-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium text-[#D4AF37]">Interactive Architecture &amp; Stock Gallery</p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
              style={{ textWrap: 'balance' }}
            >
              Inspect every layer of the self-optimizing stack.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
              Explore 18 live operational layers uniting predictive stock replenishment, optical hardware metrology, autonomous agents, and sovereign settlement security.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="mr-2 font-mono text-xs text-[#A1A1AA] tabular-nums">
              {String(showcaseIndex + 1).padStart(2, '0')} / {String(CAPABILITY_SHOWCASE.length).padStart(2, '0')} Layers
            </span>
            <button
              type="button"
              aria-label="Previous architecture module"
              onClick={() =>
                setShowcaseIndex(
                  (prev) => (prev - 1 + CAPABILITY_SHOWCASE.length) % CAPABILITY_SHOWCASE.length,
                )
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#111114] text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsShowcasePaused((prev) => !prev)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-2.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
            >
              {isShowcasePaused ? (
                <Play className="h-3 w-3 text-[#D4AF37]" />
              ) : (
                <Pause className="h-3 w-3 text-[#D4AF37]" />
              )}
              <span>{isShowcasePaused ? 'Paused' : 'Auto'}</span>
            </button>
            <button
              type="button"
              aria-label="Next architecture module"
              onClick={() =>
                setShowcaseIndex((prev) => (prev + 1) % CAPABILITY_SHOWCASE.length)
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#111114] text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Layer Category Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex flex-wrap gap-1.5">
            {STACK_LAYER_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setStackCategoryFilter(cat.id);
                  if (cat.id !== 'all') {
                    const firstInGroup = CAPABILITY_SHOWCASE.findIndex(
                      (layer) => STACK_CATEGORY_BY_ID[layer.id] === cat.id,
                    );
                    if (firstInGroup >= 0) setShowcaseIndex(firstInGroup);
                  }
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  stackCategoryFilter === cat.id
                    ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                    : 'border border-white/10 bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-[#111114] p-1">
            {(
              [
                { id: 'overview', label: 'Overview & Visual' },
                { id: 'telemetry', label: 'Layer Telemetry' },
                { id: 'stock-guard', label: 'Stock Optimizer' },
              ] as { id: StackInspectorMode; label: string }[]
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setStackInspectorMode(mode.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  stackInspectorMode === mode.id
                    ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className="grid gap-8 lg:grid-cols-12 lg:items-stretch"
          onMouseEnter={() => setIsShowcasePaused(true)}
          onMouseLeave={() => setIsShowcasePaused(false)}
        >
          {/* Left Layer Selector with Miniature Animated Image Thumbnails */}
          <div className="flex max-h-[590px] flex-col gap-2 overflow-y-auto pr-1 lg:col-span-5">
            {filteredStackLayers.map(({ item, globalIdx }) => {
              const selected = globalIdx === showcaseIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setShowcaseIndex(globalIdx)}
                  className={`relative flex items-center gap-3 overflow-hidden rounded-xl border p-2.5 text-left transition-colors ${
                    selected
                      ? 'border-[#D4AF37] bg-[#16161B]'
                      : 'border-white/10 bg-[#111114] hover:border-white/25'
                  }`}
                >
                  <AnimatedImage
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    variant={item.variant}
                    overlayMode={item.overlayMode}
                    interactiveTilt={false}
                    containerClassName="h-12 w-16 shrink-0 rounded-lg border border-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-[11px] text-[#D4AF37] truncate">
                        {item.index} · {item.kicker}
                      </span>
                      <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums shrink-0">
                        {item.metricValue}
                      </span>
                    </div>
                    <h3 className="mt-0.5 font-display text-sm font-semibold text-[#FAFAFA] truncate">
                      {item.title}
                    </h3>
                  </div>
                  {selected && !isShowcasePaused && (
                    <motion.div
                      key={`bar-${showcaseIndex}`}
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-[#D4AF37]"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 5.5, ease: 'linear' }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Animated Inspection Stage + 3-Mode Telemetry / Stock Optimizer */}
          <div className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#111114] lg:col-span-7">
            <motion.div
              key={activeShowcase.id}
              initial={{ opacity: 0.68 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex h-full flex-col justify-between"
            >
                <AnimatedImage
                  src={activeShowcase.image}
                  alt={activeShowcase.imageAlt}
                  loading="lazy"
                  variant={activeShowcase.variant}
                  overlayMode={activeShowcase.overlayMode}
                  containerClassName="aspect-[16/9] max-h-[340px] w-full"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111114] via-[#09090B]/20 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-6 pb-4">
                    <span className="font-mono text-xs font-medium text-[#D4AF37] tabular-nums">
                      Layer {activeShowcase.index} / {CAPABILITY_SHOWCASE.length}
                    </span>
                    <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                      {activeShowcase.secondaryMetricValue}
                    </span>
                  </div>
                </AnimatedImage>

                <div className="flex flex-1 flex-col justify-between gap-5 p-6 md:p-7">
                  {stackInspectorMode === 'overview' && (
                    <div>
                      <p className="text-xs font-medium text-[#D4AF37]">{activeShowcase.kicker}</p>
                      <h3 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">{activeShowcase.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#D4D4D8]">{activeShowcase.description}</p>
                    </div>
                  )}

                  {stackInspectorMode === 'telemetry' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#D4AF37]">
                          Live Telemetry Profile — {activeShowcase.title}
                        </p>
                        <span className="font-mono text-xs text-emerald-400 tabular-nums">100.000% SLA</span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {[
                          { label: 'Signal Accuracy', pct: 99 - (showcaseIndex % 3) * 0.2 },
                          { label: '14-Day Pre-Alert Recall', pct: 96 + (showcaseIndex % 4) * 0.8 },
                          { label: 'Autonomous Dispatch Rate', pct: 91 + (showcaseIndex % 5) * 1.4 },
                          { label: 'Zero-Error Parity', pct: 99.8 },
                        ].map((bar) => (
                          <div key={bar.label} className="rounded-lg border border-white/10 bg-[#09090B] p-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#A1A1AA]">{bar.label}</span>
                              <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                                {bar.pct.toFixed(1)}%
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-sm bg-white/10">
                              <motion.div
                                className="h-full bg-[#D4AF37]"
                                initial={{ width: 0 }}
                                animate={{ width: `${bar.pct}%` }}
                                transition={{ duration: 0.35 }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {stackInspectorMode === 'stock-guard' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#D4AF37]">
                          Self-Optimizing Stock &amp; Replenishment Guard
                        </p>
                        <span className="font-mono text-xs text-emerald-400 tabular-nums">
                          Auto-Reorder Day +{stockShieldMetrics.autoTriggerDay}
                        </span>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <div className="flex items-center justify-between text-xs">
                            <label htmlFor="stack-buffer-days" className="text-[#A1A1AA]">
                              Safety Buffer Horizon
                            </label>
                            <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                              {stockBufferDays} Days
                            </span>
                          </div>
                          <input
                            id="stack-buffer-days"
                            type="range"
                            min={7}
                            max={30}
                            step={1}
                            value={stockBufferDays}
                            onChange={(e) => setStockBufferDays(Number(e.target.value))}
                            className="mt-2 w-full accent-[#D4AF37]"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-xs">
                            <label htmlFor="stack-demand-surge" className="text-[#A1A1AA]">
                              Demand Surge Stress
                            </label>
                            <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">
                              +{demandSurgePct}%
                            </span>
                          </div>
                          <input
                            id="stack-demand-surge"
                            type="range"
                            min={10}
                            max={60}
                            step={5}
                            value={demandSurgePct}
                            onChange={(e) => setDemandSurgePct(Number(e.target.value))}
                            className="mt-2 w-full accent-[#D4AF37]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs">
                        <div>
                          <p className="text-[#71717A]">Stockout Guard</p>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                            {stockShieldMetrics.preventionPct}%
                          </p>
                        </div>
                        <div>
                          <p className="text-[#71717A]">Capital Freed</p>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                            ${stockShieldMetrics.capitalFreedUsd.toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#71717A]">Reorder Lead</p>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-[#FAFAFA] tabular-nums">
                            Day +{stockShieldMetrics.autoTriggerDay}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                    <div className="flex items-center gap-6">
                      <div>
                        <p className="text-xs text-[#71717A]">{activeShowcase.metricLabel}</p>
                        <p className="font-mono text-base font-semibold text-[#D4AF37] tabular-nums">
                          {activeShowcase.metricValue}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#71717A]">{activeShowcase.secondaryMetricLabel}</p>
                        <p className="font-mono text-base font-semibold text-[#FAFAFA] tabular-nums">
                          {activeShowcase.secondaryMetricValue}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate(activeShowcase.targetRoute, activeShowcase.targetTab)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                    >
                      {activeShowcase.ctaLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
            </motion.div>
          </div>
        </div>

        {/* 6-Card Animated Stack & Stock Layer Filmstrip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {[12, 13, 1, 6, 16, 17].map((idx) => {
            const tile = CAPABILITY_SHOWCASE[idx] ?? CAPABILITY_SHOWCASE[0];
            const isSelected = idx === showcaseIndex;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => setShowcaseIndex(idx)}
                className={`flex flex-col overflow-hidden rounded-xl border text-left transition-colors ${
                  isSelected
                    ? 'border-[#D4AF37] bg-[#16161B]'
                    : 'border-white/10 bg-[#111114] hover:border-[#D4AF37]/50'
                }`}
              >
                <AnimatedImage
                  src={tile.image}
                  alt={tile.imageAlt}
                  loading="lazy"
                  variant={tile.variant}
                  overlayMode={tile.overlayMode}
                  containerClassName="aspect-[16/10] w-full border-b border-white/10"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/25 to-transparent"
                  />
                  <span className="absolute bottom-2 left-2.5 font-mono text-[10px] font-semibold text-[#D4AF37] tabular-nums">
                    {tile.index}
                  </span>
                </AnimatedImage>
                <div className="p-3">
                  <p className="font-display text-xs font-semibold text-[#FAFAFA] line-clamp-1">{tile.title}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#A1A1AA] tabular-nums">{tile.metricValue}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* The Global Complex with Animated Geodesic Routing Topology + All 195 Countries */}
      <section className="mx-auto max-w-[1200px] px-6 py-20 space-y-12">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium text-[#D4AF37]">
              SMARTFORX INTELLIGENT · C.E.O THE FOUNDER · 195-Country Intelligent Backbone
            </p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
              style={{ textWrap: 'balance' }}
            >
              From Kenya to international markets. One intelligent backbone.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
              Upgraded ultra-low edge latency across our 6 flagship regional relays (2–6 ms) powering all 195 recognized countries worldwide under 100.000% SLA reliability.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('industries')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#D4AF37] hover:underline whitespace-nowrap shrink-0 tabular-nums"
          >
            Explore {TOTAL_SECTOR_COUNT.toLocaleString()} Sector Playbooks
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Main Reactive Geodesic Stage + Upgraded 6 Flagship Country Hubs with Animated Images */}
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
          <motion.div
            key={activeCountry ? `country-${activeCountry.code}` : `hub-${activeHub.id}`}
            initial={{ opacity: 0.75 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
              <AnimatedImage
                src={stageImage}
                alt={stageAlt}
                loading="lazy"
                variant={stageVariant}
                overlayMode={stageOverlay}
                containerClassName="aspect-[16/9] max-h-[430px] w-full"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/35 to-[#09090B]/25"
                />

                {/* Animated SVG Geodesic Hub-to-Hub Routing Topology */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 900 320"
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-85"
                >
                  {GLOBAL_HUBS.map((hub) => {
                    const pt = HUB_COORDS[hub.id] ?? hqPoint;
                    const isSelected = hub.id === activeHub.id;
                    const ctrlX = (hqPoint.x + pt.x) / 2;
                    const ctrlY = Math.min(hqPoint.y, pt.y) - 48;
                    const arcD = `M ${hqPoint.x} ${hqPoint.y} Q ${ctrlX} ${ctrlY} ${pt.x} ${pt.y}`;
                    return (
                      <g key={hub.id}>
                        {hub.id !== 'nairobi-hq' && (
                          <motion.path
                            d={arcD}
                            fill="none"
                            stroke={isSelected ? '#D4AF37' : 'rgba(212,175,55,0.28)'}
                            strokeWidth={isSelected ? 2.4 : 1.1}
                            strokeDasharray={isSelected ? undefined : '4 4'}
                            initial={prefersReducedMotion ? undefined : { pathLength: 0.2, opacity: 0.4 }}
                            animate={
                              prefersReducedMotion
                                ? undefined
                                : { pathLength: 1, opacity: isSelected ? 0.95 : 0.45 }
                            }
                            transition={{ duration: 0.9, ease: 'easeOut' }}
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isSelected ? 5.5 : 3.2}
                          fill={isSelected ? '#D4AF37' : '#FAFAFA'}
                          fillOpacity={isSelected ? 1 : 0.65}
                        />
                        {isSelected && !prefersReducedMotion && (
                          <motion.circle
                            cx={pt.x}
                            cy={pt.y}
                            r={12}
                            fill="none"
                            stroke="#D4AF37"
                            strokeWidth="1.2"
                            initial={{ scale: 0.7, opacity: 0.85 }}
                            animate={{ scale: [0.8, 1.45, 0.8], opacity: [0.85, 0.15, 0.85] }}
                            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                          />
                        )}
                      </g>
                    );
                  })}

                  {activeHub.id !== 'nairobi-hq' && !prefersReducedMotion && (
                    <motion.line
                      x1={hqPoint.x}
                      y1={hqPoint.y}
                      x2={activePoint.x}
                      y2={activePoint.y}
                      stroke="#D4AF37"
                      strokeOpacity="0.25"
                      strokeWidth="1"
                      strokeDasharray="2 4"
                    />
                  )}
                </svg>

                <div className="absolute bottom-0 left-0 right-0 flex flex-wrap items-end justify-between gap-4 p-6 md:p-8">
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">{stageRegionText}</p>
                    <p className="mt-1 font-display text-xl font-semibold text-[#FAFAFA]">
                      {stageTitleText}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-xs text-[#D4D4D8] tabular-nums">
                    <Globe2 className="h-4 w-4 text-[#D4AF37]" />
                    <span>{stageUptime} SLA</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#D4AF37]">{stageLatencyMs} ms edge</span>
                    {activeCountry && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => setSelectedCountryCode(null)}
                          className="text-xs text-[#A1A1AA] underline hover:text-[#FAFAFA] whitespace-nowrap"
                        >
                          Back to Hub View
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </AnimatedImage>
          </motion.div>

          {/* 6 Upgraded Nairobi Hubs with Animated Images & Upgraded 2–3 ms Latency */}
          <div className="grid divide-y divide-white/10 border-t border-white/10 sm:grid-cols-2 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {GLOBAL_HUBS.map((hub) => {
              const isSelected = !activeCountry && hub.id === activeHub.id;
              const visual = HUB_VISUALS[hub.id] ?? HUB_VISUALS['nairobi-hq'];
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => {
                    setSelectedCountryCode(null);
                    setSelectedHubId(hub.id);
                  }}
                  className={`group flex flex-col text-left transition-colors ${
                    isSelected ? 'bg-[#16161B]' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <AnimatedImage
                    src={visual.image}
                    alt={visual.alt}
                    loading="lazy"
                    variant={visual.variant}
                    overlayMode={visual.overlayMode}
                    containerClassName="h-28 w-full border-b border-white/10"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/35 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-5 pb-2.5">
                      <span className="font-mono text-[11px] font-medium text-[#D4AF37]">
                        {hub.uptime} SLA
                      </span>
                      <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                        {hub.latencyMs} ms upgraded
                      </span>
                    </div>
                  </AnimatedImage>

                  <div className="p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3
                        className={`font-display text-base font-semibold ${
                          isSelected ? 'text-[#D4AF37]' : 'text-[#FAFAFA]'
                        }`}
                      >
                        {hub.city}
                      </h3>
                      <span className="font-mono text-xs font-semibold text-[#D4AF37] tabular-nums">
                        {hub.latencyMs} ms
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#A1A1AA]">{hub.region}</p>
                    <p className="mt-2 text-sm text-[#D4D4D8]">{hub.role}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5 Continental Corridors Visual Strip */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#D4AF37]">Continental Corridor Coverage</p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
                All 195 Sovereign Countries on One Unified Fabric
              </h3>
            </div>
            <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">
              54 Africa · 44 Europe · 35 Americas · 47 Asia-Pacific · 15 Middle East
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {CONTINENTAL_CORRIDORS.map((corridor) => {
              const isRegionSelected = marketRegionFilter === corridor.region;
              return (
                <button
                  key={corridor.region}
                  type="button"
                  onClick={() => {
                    setMarketRegionFilter(isRegionSelected ? 'all' : corridor.region);
                    setMarketPage(1);
                  }}
                  className={`flex flex-col overflow-hidden rounded-xl border text-left transition-colors ${
                    isRegionSelected
                      ? 'border-[#D4AF37] bg-[#16161B]'
                      : 'border-white/10 bg-[#111114] hover:border-[#D4AF37]/50'
                  }`}
                >
                  <AnimatedImage
                    src={corridor.image}
                    alt={corridor.imageAlt}
                    loading="lazy"
                    variant={corridor.variant}
                    overlayMode={corridor.overlayMode}
                    containerClassName="h-24 w-full border-b border-white/10"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/30 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-3.5 pb-2">
                      <span className="font-mono text-[11px] font-semibold text-[#D4AF37] tabular-nums">
                        {corridor.count} Countries
                      </span>
                      <span className="font-mono text-[11px] text-emerald-400 tabular-nums">
                        {corridor.avgLatencyMs} ms avg
                      </span>
                    </div>
                  </AnimatedImage>
                  <div className="p-3.5">
                    <p className="font-display text-sm font-semibold text-[#FAFAFA]">{corridor.region}</p>
                    <p className="mt-0.5 text-[11px] text-[#A1A1AA] line-clamp-1">{corridor.gateway}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Full 195-Country International Markets Directory with Animated Images & Upgraded Edge ms */}
        <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-6">
          <div className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `All ${INTERNATIONAL_MARKET_COUNTRIES.length} Countries` },
                  { id: 'Africa', label: 'Africa · 54' },
                  { id: 'Europe', label: 'Europe · 44' },
                  { id: 'Americas', label: 'Americas · 35' },
                  { id: 'Asia-Pacific', label: 'Asia-Pacific · 47' },
                  { id: 'Middle East', label: 'Middle East · 15' },
                ] as { id: 'all' | HolidayRegion; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMarketRegionFilter(tab.id);
                    setMarketPage(1);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    marketRegionFilter === tab.id
                      ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                      : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[230px] flex-1 sm:flex-none">
                <span className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2">
                  <AnimatedSearchIcon size="sm" active={marketSearch.trim().length > 0} />
                </span>
                <input
                  type="search"
                  aria-label="Search all 195 international market countries"
                  value={marketSearch}
                  onChange={(e) => {
                    setMarketSearch(e.target.value);
                    setMarketPage(1);
                  }}
                  placeholder="Search country, ISO, or hub..."
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2 pl-9 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAllCountries((prev) => !prev)}
                className="rounded-lg border border-[#D4AF37]/50 bg-[#09090B] px-3.5 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0 tabular-nums"
              >
                {showAllCountries
                  ? 'Show 12 / Page'
                  : `View All ${filteredCountries.length} Countries`}
              </button>
            </div>
          </div>

          {visibleMarketCountries.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#09090B] p-8 text-center text-sm text-[#A1A1AA]">
              No country nodes matched &ldquo;{marketSearch}&rdquo;.{' '}
              <button
                type="button"
                onClick={() => {
                  setMarketSearch('');
                  setMarketRegionFilter('all');
                  setMarketPage(1);
                }}
                className="ml-1 font-medium text-[#D4AF37] hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {visibleMarketCountries.map((country) => {
                const isSelected = activeCountry?.code === country.code;
                return (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => {
                      setSelectedCountryCode(country.code);
                      const matchingHub = GLOBAL_HUBS.find((h) => h.city === country.gatewayCity);
                      if (matchingHub) setSelectedHubId(matchingHub.id);
                    }}
                    className={`flex flex-col justify-between overflow-hidden rounded-xl border text-left transition-colors ${
                      isSelected
                        ? 'border-[#D4AF37] bg-[#16161B]'
                        : 'border-white/10 bg-[#09090B] hover:border-[#D4AF37]/50'
                    }`}
                  >
                    <div>
                      <AnimatedImage
                        src={country.image}
                        alt={country.imageAlt}
                        loading="lazy"
                        variant={country.variant}
                        overlayMode={country.overlayMode}
                        containerClassName="h-24 w-full border-b border-white/10"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/30 to-transparent"
                        />
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-3.5 pb-2">
                          <span className="font-mono text-[10px] text-[#A1A1AA]">
                            {country.code} · {country.region}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#D4AF37] tabular-nums">
                            {country.latencyMs} ms
                          </span>
                        </div>
                      </AnimatedImage>

                      <div className="p-3.5 pb-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-display text-sm font-semibold text-[#FAFAFA] truncate">
                            <span className="mr-1.5" aria-hidden="true">
                              {country.flag}
                            </span>
                            {country.name}
                          </h4>
                          <span className="font-mono text-[11px] text-emerald-400 tabular-nums whitespace-nowrap shrink-0">
                            {country.uptime}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#A1A1AA] line-clamp-2">
                          {country.corridorRole}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/10 px-3.5 py-2 text-[11px] font-mono tabular-nums">
                      <span className="text-[#71717A] truncate">Via {country.gatewayCity}</span>
                      <span className="text-emerald-400 whitespace-nowrap shrink-0">
                        {country.previousLatencyMs} ms → {country.latencyMs} ms
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {!showAllCountries && totalMarketPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
              <span className="font-mono text-[#A1A1AA] tabular-nums">
                Showing {((clampedMarketPage - 1) * MARKET_COUNTRIES_PAGE_SIZE + 1).toLocaleString()}–
                {Math.min(clampedMarketPage * MARKET_COUNTRIES_PAGE_SIZE, filteredCountries.length).toLocaleString()} of{' '}
                {filteredCountries.length.toLocaleString()} Sovereign Countries
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={clampedMarketPage <= 1}
                  onClick={() => setMarketPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
                  {clampedMarketPage} / {totalMarketPages}
                </span>
                <button
                  type="button"
                  disabled={clampedMarketPage >= totalMarketPages}
                  onClick={() => setMarketPage((p) => Math.min(totalMarketPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Value & Zero-Error Simulator */}
      <section className="mx-auto max-w-[1200px] px-6 py-20">
        <div className="grid gap-10 rounded-xl border border-white/15 bg-[#111524] p-7 md:p-9 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
              <Calculator className="h-4 w-4" />
              <span>Instant Impact Estimator</span>
            </div>
            <h2
              className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl"
              style={{ textWrap: 'balance' }}
            >
              Quantify prevented losses across your organization.
            </h2>
            <p className="text-sm leading-relaxed text-[#CBD5E1]">
              Select your operational sector and branch footprint to preview projected annual savings under 100.000% SLA reliability.
            </p>
            <motion.div
              key={simIndustry.id}
              initial={prefersReducedMotion ? false : { opacity: 0.65 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden rounded-xl border border-white/15"
            >
                <AnimatedImage
                  src={
                    simIndustry.id === 'healthcare'
                      ? ASSETS.hospitalCenter
                      : simIndustry.id === 'finance'
                        ? ASSETS.treasuryMatrix
                        : simIndustry.id === 'government'
                          ? ASSETS.executiveBoardroom
                          : simIndustry.id === 'ngo'
                            ? ASSETS.diplomaticSummitHall
                            : simIndustry.id === 'energy'
                              ? ASSETS.renewableGridNexus
                              : simIndustry.id === 'maritime'
                                ? ASSETS.maritimeAutonomousCorridor
                                : ASSETS.enterpriseSupplyTelemetry
                  }
                  alt={`${simIndustry.name} live ROI telemetry visual`}
                  loading="lazy"
                  variant="auroraDrift"
                  overlayMode="telemetryGrid"
                  showMotionToggle
                  containerClassName="aspect-[16/9] w-full"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3.5">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                      {simIndustry.name} · {simSites} Active Sites
                    </p>
                    <p className="mt-0.5 text-xs text-[#FAFAFA] line-clamp-1">{simIndustry.impactMetric}</p>
                  </div>
                </AnimatedImage>
            </motion.div>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('solutions')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/60 px-4 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
              >
                Full ROI Calculator
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('omni-core', 'simulator')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
              >
                Launch Crisis Simulator
              </button>
            </div>
          </div>

          <div className="space-y-5 rounded-xl border border-white/10 bg-[#09090B] p-6 lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="home-sim-sector" className="block text-xs font-medium text-[#A1A1AA]">
                  Sector Vertical
                </label>
                <select
                  id="home-sim-sector"
                  value={simIndustryId}
                  onChange={(e) => setSimIndustryId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind.id} value={ind.id}>
                      {ind.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col justify-between">
                <label htmlFor="home-sim-currency" className="text-xs font-medium text-[#A1A1AA]">
                  {t('currency.selectorLabel', 'Currency')} ({ALL_WORLD_CURRENCIES.length})
                </label>
                <select
                  id="home-sim-currency"
                  data-no-translate="true"
                  value={currencyCode}
                  onChange={(e) => setCurrency(e.target.value, 'overview')}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs font-semibold text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {ALL_WORLD_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol}) — {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col justify-between">
                <label htmlFor="home-sim-language" className="text-xs font-medium text-[#A1A1AA]">
                  {t('lang.selectorLabel', 'Language')} ({ALL_WORLD_LANGUAGES.length})
                </label>
                <select
                  id="home-sim-language"
                  data-no-translate="true"
                  value={languageCode}
                  onChange={(e) => setLanguage(e.target.value, 'overview')}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs font-semibold text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {ALL_WORLD_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between text-xs">
                <label htmlFor="home-sim-sites" className="text-[#A1A1AA]">
                  Connected Branches / Facilities
                </label>
                <span className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                  {simSites} nodes
                </span>
              </div>
              <input
                id="home-sim-sites"
                type="range"
                min={1}
                max={40}
                value={simSites}
                onChange={(e) => setSimSites(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#D4AF37]"
              />
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
              <div>
                <p className="text-xs text-[#71717A]">
                  Est. Annual Savings ({currencyCode})
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-[#D4AF37] tabular-nums sm:text-2xl">
                  <AnimatedNumber
                    value={displaySavingsAmount}
                    prefix={`${displayCurrencyMeta.symbol} `}
                    duration={0.55}
                  />
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-[#71717A] tabular-nums">
                  {formatMoney(estimatedAnnualSavingsUsd, currencyCode)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A]">Verified Uptime</p>
                <p className="mt-1 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums sm:text-2xl">
                  100.000%
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A]">Target Error Rate</p>
                <p className="mt-1 font-mono text-xl font-bold text-emerald-400 tabular-nums sm:text-2xl">
                  0.0000%
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Neural Mesh, Stress Calibrator & Real Device Speed Check */}
      <NeuralTechCommandDock onNavigate={onNavigate} />

      {/* Next-Generation Gadgets, Edge Silicon & Cyber Infrastructure */}
      <FuturisticTechShowcase onNavigate={onNavigate} />

      {/* International Autonomous Equipment & Technology Grid */}
      <section className="sfx-section-lazy mx-auto max-w-[1200px] px-6 py-14">
        <GlobalEquipmentTechGrid variant="compact" onNavigate={onNavigate} />
      </section>

      {/* Interactive Deployment Blueprints & Animated Executive Showcase */}
      <section className="sfx-section-lazy mx-auto max-w-[1200px] px-6 py-20">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium text-[#D4AF37]">
              Architecture Deployment Blueprints
            </p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
              style={{ textWrap: 'balance' }}
            >
              Compare rollout footprints before signing off.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
              Switch between Division Pilot, County Cluster, and Sovereign National Cloud configurations to inspect exact capacity specs and visual command environments.
            </p>
          </div>

          <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#111114] p-1.5 shrink-0">
            {DEPLOYMENT_BLUEPRINTS.map((bp) => (
              <button
                key={bp.id}
                type="button"
                onClick={() => setSelectedBlueprintId(bp.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedBlueprintId === bp.id
                    ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {bp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-between gap-4 lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
              <motion.div
                key={activeBlueprint.id}
                initial={{ opacity: 0.65 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                  <AnimatedImage
                    src={activeBlueprint.image}
                    alt={activeBlueprint.alt}
                    loading="lazy"
                    variant={activeBlueprint.variant}
                    overlayMode={activeBlueprint.overlayMode}
                    containerClassName="aspect-[16/9] max-h-[340px] w-full"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/25 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-6">
                      <p className="font-mono text-xs text-[#D4AF37]">{activeBlueprint.rolloutWindow} Target Rollout</p>
                      <h3 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
                        {activeBlueprint.tierTitle}
                      </h3>
                    </div>
                  </AnimatedImage>
              </motion.div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {DEPLOYMENT_BLUEPRINTS.map((bp) => {
                const isSelected = bp.id === activeBlueprint.id;
                return (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => setSelectedBlueprintId(bp.id)}
                    className={`group overflow-hidden rounded-lg border text-left transition-colors ${
                      isSelected
                        ? 'border-[#D4AF37] bg-[#16161B]'
                        : 'border-white/10 bg-[#111114] hover:border-white/25'
                    }`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#09090B]">
                      <img
                        src={bp.image}
                        alt={bp.alt}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="pointer-events-none h-full w-full select-none object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-2.5">
                      <p className={`truncate text-xs font-semibold ${isSelected ? 'text-[#D4AF37]' : 'text-[#FAFAFA]'}`}>
                        {bp.label}
                      </p>
                      <p className="font-mono text-[11px] text-[#71717A] tabular-nums">{bp.rolloutWindow}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-7 lg:col-span-5">
            <div className="space-y-5">
              <div>
                <p className="font-mono text-xs text-[#D4AF37]">Architecture Specification</p>
                <p className="mt-2 text-sm leading-relaxed text-[#D4D4D8]">{activeBlueprint.summary}</p>
              </div>

              <div className="divide-y divide-white/10 border-y border-white/10 text-xs">
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <span className="text-[#71717A]">Rollout Speed</span>
                  <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">{activeBlueprint.rolloutWindow}</span>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <span className="text-[#71717A]">Capacity Scope</span>
                  <span className="text-right font-medium text-[#FAFAFA]">{activeBlueprint.coverageScope}</span>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <span className="text-[#71717A]">Agent Fleet</span>
                  <span className="text-right font-medium text-[#FAFAFA]">{activeBlueprint.agentFleet}</span>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <span className="text-[#71717A]">Cryptographic Seal</span>
                  <span className="text-right font-mono text-emerald-400">{activeBlueprint.auditSeal}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('demo')}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
              >
                Book {activeBlueprint.label}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('omni-core', 'orchestrator')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-4 py-2.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap shrink-0"
              >
                Inspect Fleet
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Verified Leadership Endorsements & Referral Hub */}
      <EndorsementShowcase onNavigate={onNavigate} />

      {/* Tiered Paid Advertising & Cross-Platform Syndication ($49 Starter to $4,800 Premium) */}
      <SelfMarketingEngine isOwnerAuthenticated={isOwnerAuthenticated} />

      {/* VIP Founding Circle & Private Executive Reserve */}
      <VipConciergeSection isOwnerAuthenticated={isOwnerAuthenticated} />

      {/* Corruption-Free Zone & Criminal Anti-Hacking / Anti-Copying Charter */}
      <CorruptionFreeCharter
        isOwnerAuthenticated={isOwnerAuthenticated}
        onOpenLegal={onOpenLegal}
      />

      {/* Customer Care, Community Chat, Suggestions & Settled Data Protection / IP Hub */}
      <CustomerCareAndCommunityHub
        onNavigate={onNavigate}
        userAccount={userAccount}
        onOpenLegal={onOpenLegal}
      />

      {/* Instant Mobile & Executive QR Access + Final CTA */}
      <section className="sfx-section-lazy mx-auto max-w-[1200px] px-6 py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
              <ShieldCheck className="h-4 w-4" />
              <span>Instant Field &amp; Board Access</span>
            </div>
            <h2
              className="mt-3 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
              style={{ textWrap: 'balance' }}
            >
              Ready to run an organization with zero operational friction?
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#A1A1AA]">
              Share instant scannable access cards for executive demos, field CSV pilots, or investor briefings—or schedule a live architecture review directly.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('demo')}
                className="rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
              >
                Book Strategic Demo
              </button>
              <button
                type="button"
                onClick={() => onNavigate('lab')}
                className="rounded-lg border border-white/20 px-5 py-2.5 text-sm font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap"
              >
                View Investor Pitch Deck
              </button>
              <PWAInstallButton onOpenStoreGuide={() => onNavigate('demo')} />
            </div>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <AnimatedImage
              src={ASSETS.demoSovereignPavilion}
              alt="SMARTFORX Sovereign Executive Pavilion and mobile field deployment hub"
              loading="lazy"
              variant="cinematicParallax"
              overlayMode="quantumMesh"
              showMotionToggle
              containerClassName="aspect-[16/7] w-full rounded-xl border border-white/15"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/85 via-transparent to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                  SMARTFORX INTELLIGENT · Play Store &amp; Apple App Store Instant Web App
                </p>
                <p className="mt-0.5 text-xs text-[#FAFAFA]">
                  Scan either executive card below to launch on Android, iOS, or boardroom tablets.
                </p>
              </div>
            </AnimatedImage>

            <div className="grid gap-4 sm:grid-cols-2">
              <QrCodeCard
                title="Strategic Demo Booking"
                subtitle="Direct scan to schedule a 14-day pilot consultation."
                targetPath="/#demo"
                isOwnerAuthenticated={isOwnerAuthenticated}
              />
              <QrCodeCard
                title="OMNI CORE Workspace"
                subtitle="Direct scan to launch the live OMNI CORE workspace."
                targetPath="/#omni-core"
                isOwnerAuthenticated={isOwnerAuthenticated}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
