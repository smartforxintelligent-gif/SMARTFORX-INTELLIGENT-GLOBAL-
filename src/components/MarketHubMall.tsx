import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Copyright,
  CreditCard,
  Download,
  ExternalLink,
  Gamepad2,
  Gavel,
  Hash,
  ImagePlus,
  Layers,
  Link2,
  Loader2,
  Lock,
  Minus,
  PackageCheck,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS } from '../data/smartforxData';
import { loadOfflineSnapshot, postWithOfflineQueue, saveOfflineSnapshot } from '../utils/offlineEngine';
import type {
  AppRoute,
  CurrencyCode,
  MallBrandConfig,
  MallBusinessActivity,
  MallChannelControlConfig,
  MallFlyerItem,
  MallListing,
  MallMarketplaceId,
  MallOrder,
  MallSocialChannelId,
  MallVendorSuite,
  PaymentMethodType,
  PlatformNotificationItem,
  WorkspaceTab,
} from '../types';
import { createDefaultMallFlyers } from '../data/mallFlyersCatalog';
import AnimatedImage from './AnimatedImage';
import AnimatedSearchIcon from './AnimatedSearchIcon';
import {
  MARKETPLACE_CHANNEL_LIST,
  MarketplaceChannelLogo,
  SOCIAL_CHANNEL_LIST,
  SocialChannelLogo,
} from './ChannelLogos';
import CorruptionFreeCharter from './CorruptionFreeCharter';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';
import type { GlobalModalTab } from './GlobalLanguageMoneyModal';
import type { LegalModalTab } from './LegalAndAccountModal';
import MallFlyersHub from './MallFlyersHub';
import PaymentExactAmountPromptModal from './PaymentExactAmountPromptModal';
import MallGamingZone from './MallGamingZone';
import SmartforxLogo from './SmartforxLogo';
import { collectFingerprintAssertion } from '../utils/biometricAndVoice';
import { emitBuyerPaymentNotification } from '../utils/buyerNotifications';
import {
  ALL_WORLD_CURRENCIES,
  formatUsdInCurrency,
  useGlobalLocaleCurrency,
} from '../utils/globalLocaleAndCurrency';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { getInMemoryFpPermission, setInMemoryFpPermission } from '../utils/ownerAuthMemory';
import { getPublicOrigin } from '../utils/publicDomain';
import { copyToClipboardSafely, downloadCsvFile } from '../utils/qrAndExport';

interface MarketHubMallProps {
  onNavigate?: (route: AppRoute, workspaceTab?: WorkspaceTab, industryId?: string) => void;
  initialMarketSlug?: string | null;
  focusedMode?: boolean;
  boardToken?: string | null;
  onSetBoardToken?: (token: string | null) => void;
  onOpenGlobalModal?: (tab?: GlobalModalTab) => void;
  onOpenLegal?: (tab: LegalModalTab) => void;
}

type MallViewTab = 'create' | 'storefront' | 'flyers' | 'gaming-zone' | 'business-centre' | 'activity';
type PreviewTarget = MallSocialChannelId | 'marketplaces';

const SOCIAL_CHANNELS = SOCIAL_CHANNEL_LIST;
const MARKETPLACE_CHANNELS = MARKETPLACE_CHANNEL_LIST;

type WingGroupId = 'all' | 'retail' | 'tech' | 'finance' | 'hospitality' | 'living';

const WING_GROUP_OPTIONS: { id: WingGroupId; label: string; accent: string }[] = [
  { id: 'all', label: 'All 26 Wings', accent: 'border-amber-400/50 text-amber-200' },
  { id: 'retail', label: 'Supermarkets & Fashion', accent: 'border-emerald-400/50 text-emerald-200' },
  { id: 'tech', label: 'Electronics & Phones', accent: 'border-sky-400/50 text-sky-200' },
  { id: 'finance', label: 'Banks, Forex & Plazas', accent: 'border-violet-400/50 text-violet-200' },
  { id: 'hospitality', label: '5-Star Hotels, Bakery & Coffee', accent: 'border-rose-400/50 text-rose-200' },
  { id: 'living', label: 'Apartments, Cinemas & Gaming Zone (Incl. Casino)', accent: 'border-cyan-400/50 text-cyan-200' },
];

const MALL_WINGS = [
  'Supermarkets',
  'Clothes & Fashion Shops',
  'Electronics',
  'Phone Accessories',
  'Fountains',
  'Forex & Money Exchange',
  'Banks',
  '5-Star Hotels & Restaurants',
  'Courts',
  'Coffee Shops',
  'Bakeries',
  'Apartments',
  'Cinemas',
  'Gaming Zone & Casino',
  'Grocery & Pantry',
  'Food & Fresh Dining',
  'Worldwide Cooking Academy',
  'Boutique',
  'Gym & Exercise',
  'Fuel Activity',
  'Executive Luxury',
  'Flagship Electronics',
  'B2B Trade Desk',
  'Fashion & Lifestyle',
  'Agri & Logistics',
  'Professional Services',
];

const STARTER_PRODUCT_IMAGES = [
  { label: 'Supermarket Plaza', url: ASSETS.mallSupermarketPlaza, wing: 'Supermarkets' },
  { label: 'Fashion & Tech Wing', url: ASSETS.mallFashionElectronics, wing: 'Clothes & Fashion Shops' },
  { label: '5-Star Hotel & Bakery', url: ASSETS.mallHotelBakeryCoffee, wing: '5-Star Hotels & Restaurants' },
  { label: 'Bank & Forex Plaza', url: ASSETS.mallBankForexPlaza, wing: 'Banks' },
  { label: 'Cinema & Casino VIP', url: ASSETS.mallCinemaCasinoVip, wing: 'Cinemas' },
  { label: 'Apartments & Courts', url: ASSETS.mallApartmentsCourts, wing: 'Apartments' },
  { label: 'Worldwide Cooking Academy', url: ASSETS.mallWorldwideCooking, wing: 'Worldwide Cooking Academy' },
  { label: 'Luxury Boutique Showroom', url: ASSETS.mallLuxuryBoutique, wing: 'Boutique' },
  { label: 'Gym & Exercise Suite', url: ASSETS.mallGymExercise, wing: 'Gym & Exercise' },
  { label: 'Fuel Activity Station', url: ASSETS.mallFuelActivity, wing: 'Fuel Activity' },
  { label: 'Grocery Pantry Hamper', url: ASSETS.mallGroceryHamper, wing: 'Grocery & Pantry' },
  { label: 'Gourmet Food Platter', url: ASSETS.mallFoodFineDining, wing: 'Food & Fresh Dining' },
  { label: 'Bakery & Cold Juices', url: ASSETS.mallBakeryBeverages, wing: 'Bakeries' },
  { label: 'Executive Watch', url: ASSETS.mallProductWatch, wing: 'Executive Luxury' },
  { label: 'Studio Audio Hub', url: ASSETS.mallProductAudio, wing: 'Electronics' },
];

const SHOWROOM_WINGS: {
  wing: string;
  group: Exclude<WingGroupId, 'all'>;
  title: string;
  highlight: string;
  image: string;
  variant: 'kenBurns' | 'prismBreathe' | 'orbitPulse' | 'panRight' | 'horizonSweep' | 'float' | 'auroraDrift';
  accentColor: string;
}[] = [
  {
    wing: 'Supermarkets',
    group: 'retail',
    title: 'Multi-Aisle SMARTFORX Hypermarket & Fresh Mart',
    highlight: 'Organic produce, chilled meats, household bulk staples & express home delivery crates.',
    image: ASSETS.mallSupermarketPlaza,
    variant: 'kenBurns',
    accentColor: 'text-emerald-300',
  },
  {
    wing: 'Clothes & Fashion Shops',
    group: 'retail',
    title: 'Designer Fashion Boutiques, Couture & Runway Attire',
    highlight: 'Men’s & women’s tailored suits, evening wear, luxury leather handbags, and personal stylists.',
    image: ASSETS.mallFashionElectronics,
    variant: 'prismBreathe',
    accentColor: 'text-rose-300',
  },
  {
    wing: 'Electronics',
    group: 'tech',
    title: 'OLED Displays, Laptops & Smart Command Hardware',
    highlight: 'Authorized 5K OLED TVs, workstations, acoustic home theaters & official manufacturer warranty.',
    image: ASSETS.mallProductAudio,
    variant: 'orbitPulse',
    accentColor: 'text-sky-300',
  },
  {
    wing: 'Phone Accessories',
    group: 'tech',
    title: 'Flagship Smartphones, MagSafe Audio & Armor Cases',
    highlight: 'Fast GaN chargers, studio earbuds, armored Kevlar cases & instant flagship device screen care.',
    image: ASSETS.mallFashionElectronics,
    variant: 'panRight',
    accentColor: 'text-cyan-300',
  },
  {
    wing: 'Fountains',
    group: 'finance',
    title: 'Grand Crystal Water Fountain Court & Amphitheatre',
    highlight: 'Choreographed musical light fountains anchoring family relaxation, VIP unveilings & live events.',
    image: ASSETS.mallBankForexPlaza,
    variant: 'auroraDrift',
    accentColor: 'text-sky-300',
  },
  {
    wing: 'Forex & Money Exchange',
    group: 'finance',
    title: 'Licensed Multi-Currency Forex & Instant Remittance',
    highlight: 'Live USD, EUR, GBP, AED & KES spreads with zero hidden fees and verified corporate settlements.',
    image: ASSETS.mallBankForexPlaza,
    variant: 'horizonSweep',
    accentColor: 'text-amber-300',
  },
  {
    wing: 'Banks',
    group: 'finance',
    title: 'Private Wealth Banking Lounges & Multi-Currency ATMs',
    highlight: 'Executive account advisory, treasury escrow desks, safe-deposit vaults & 24/7 smart cash terminals.',
    image: ASSETS.mallBankForexPlaza,
    variant: 'prismBreathe',
    accentColor: 'text-violet-300',
  },
  {
    wing: '5-Star Hotels & Restaurants',
    group: 'hospitality',
    title: '5-Star Penthouse Suites & Skyline Michelin-Grade Dining',
    highlight: 'Executive sky-suites, rooftop teppanyaki & coastal fine dining reservations synced 24/7.',
    image: ASSETS.mallHotelBakeryCoffee,
    variant: 'kenBurns',
    accentColor: 'text-amber-300',
  },
  {
    wing: 'Courts',
    group: 'living',
    title: 'International Food Courts, Padel & Sports Atrium',
    highlight: 'Panoramic food hall dining pavilions paired with rooftop padel, tennis & sports fitness courts.',
    image: ASSETS.mallApartmentsCourts,
    variant: 'horizonSweep',
    accentColor: 'text-emerald-300',
  },
  {
    wing: 'Coffee Shops',
    group: 'hospitality',
    title: 'Single-Origin Kenyan AA Espresso Roastery & Lounge',
    highlight: 'Pour-over highland blends, executive Wi-Fi booths & cold-brew signature tonics.',
    image: ASSETS.mallHotelBakeryCoffee,
    variant: 'float',
    accentColor: 'text-amber-200',
  },
  {
    wing: 'Bakeries',
    group: 'hospitality',
    title: 'Artisan French Boulangerie, Croissants & Celebration Cakes',
    highlight: 'Stone-baked sourdough loaves, butter croissants, pastries & custom celebratory patisserie tiers.',
    image: ASSETS.mallBakeryBeverages,
    variant: 'panRight',
    accentColor: 'text-rose-200',
  },
  {
    wing: 'Apartments',
    group: 'living',
    title: 'Serviced Luxury Sky Residences & Corporate Suites',
    highlight: 'Furnished smart 1-to-4 bedroom residences above the Mall with concierge & biometric lift access.',
    image: ASSETS.mallApartmentsCourts,
    variant: 'kenBurns',
    accentColor: 'text-sky-300',
  },
  {
    wing: 'Cinemas',
    group: 'living',
    title: '8K IMAX Laser Cinema Domes & VIP Recliner Theatres',
    highlight: 'Dolby Atmos premieres, private family screening suites & instant QR seat reservations.',
    image: ASSETS.mallCinemaCasinoVip,
    variant: 'auroraDrift',
    accentColor: 'text-violet-300',
  },
  {
    wing: 'Gaming Zone & Casino',
    group: 'living',
    title: 'Gaming Zone & Sovereign Casino Salon (Live, Online & Offline)',
    highlight: 'Interactive Arcade, Strategy & Casino Floor housed inside the Gaming Zone — Roulette, Blackjack 21, 777 Slots, Orbital Dodger, Connect-4 & Vault 2048.',
    image: ASSETS.mallCinemaCasinoVip,
    variant: 'orbitPulse',
    accentColor: 'text-amber-300',
  },
  {
    wing: 'Worldwide Cooking Academy',
    group: 'hospitality',
    title: 'Global Culinary Masterclasses & Live Kitchen Studios',
    highlight: 'Learn how to cook worldwide — Swahili Coastal, Italian Pasta, Levantine Feast & Japanese Kaiseki chef sessions.',
    image: ASSETS.mallWorldwideCooking,
    variant: 'kenBurns',
    accentColor: 'text-amber-300',
  },
  {
    wing: 'Boutique',
    group: 'retail',
    title: 'Curated Designer Couture, Handbags & Evening Wear',
    highlight: 'Private fitting suites, silk scarves, bespoke tailoring & runway accessories synchronized live.',
    image: ASSETS.mallLuxuryBoutique,
    variant: 'prismBreathe',
    accentColor: 'text-rose-300',
  },
  {
    wing: 'Gym & Exercise',
    group: 'living',
    title: 'Athletic Performance Club, Strength & HIIT Coaching',
    highlight: 'Olympic biomechanics, cardio conditioning passes, personal training & recovery plans inside the Mall.',
    image: ASSETS.mallGymExercise,
    variant: 'orbitPulse',
    accentColor: 'text-sky-300',
  },
  {
    wing: 'Fuel Activity',
    group: 'tech',
    title: 'Smart Fleet Refueling, LPG Refills & EV Supercharging',
    highlight: 'Corporate petrol/diesel card top-ups, fast DC EV credits & bulk generator fuel dispatches.',
    image: ASSETS.mallFuelActivity,
    variant: 'panRight',
    accentColor: 'text-orange-300',
  },
  {
    wing: 'Grocery & Pantry',
    group: 'retail',
    title: 'Fresh Highland Produce, Coffee & Organic Pantry',
    highlight: 'Same-day cold-chain vegetables, Hass avocados, single-origin Kenyan AA coffee, raw honey & whole staples.',
    image: ASSETS.mallGroceryHamper,
    variant: 'kenBurns',
    accentColor: 'text-emerald-300',
  },
  {
    wing: 'Food & Fresh Dining',
    group: 'hospitality',
    title: 'Chef-Prepared Hot Meals, Artisan Bakery & Fresh Juices',
    highlight: 'Seared prime platters, fragrant saffron rice, sourdough boules, flaky croissants & cold-pressed fruit juices.',
    image: ASSETS.mallFoodFineDining,
    variant: 'panRight',
    accentColor: 'text-amber-300',
  },
  {
    wing: 'Executive Luxury',
    group: 'retail',
    title: 'Horology, Bespoke Leather & Sovereign Reserve',
    highlight: 'Swiss automatic chronographs, fine calfskin folios, and reserve concierge fulfillment.',
    image: ASSETS.mallShowroomPavilion,
    variant: 'prismBreathe',
    accentColor: 'text-amber-300',
  },
  {
    wing: 'Flagship Electronics',
    group: 'tech',
    title: 'Acoustic Studios & Precision Command Hardware',
    highlight: 'Reference-grade audio rigs, edge compute nodes, and executive conference suites.',
    image: ASSETS.mallProductAudio,
    variant: 'orbitPulse',
    accentColor: 'text-sky-300',
  },
  {
    wing: 'B2B Trade Desk',
    group: 'finance',
    title: 'Cross-Corridor Wholesale & Institutional Lots',
    highlight: 'Direct Nairobi HQ (Central, Westlands & JKIA) freight synchronization across 5 marketplaces.',
    image: ASSETS.mallProductFolio,
    variant: 'horizonSweep',
    accentColor: 'text-cyan-300',
  },
  {
    wing: 'Fashion & Lifestyle',
    group: 'retail',
    title: 'Atelier Collections & Curated Executive Editions',
    highlight: 'Limited-run tailored goods synchronized with live stock and regional express courier.',
    image: ASSETS.mallProductWatch,
    variant: 'float',
    accentColor: 'text-rose-300',
  },
];

function sanitizeImageSrc(src: string | null | undefined, fallback: string): string {
  if (!src) return fallback;
  const trimmed = src.trim();
  if (trimmed.startsWith('/src/assets/images/') && !trimmed.includes('..')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    // Ignore invalid URL
  }
  return fallback;
}

function isValidFacebookUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const candidate = trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `https://${trimmed}`;
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      (host === 'facebook.com' || host === 'www.facebook.com' || host === 'fb.com' || host === 'm.facebook.com') &&
      parsed.pathname.length > 1
    );
  } catch {
    return false;
  }
}

function safeExternalLink(raw: string): string | null {
  try {
    const candidate = raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    // Invalid
  }
  return null;
}

async function compressImageFile(file: File, maxDim: number, quality = 0.84): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a supported image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function MarketHubMall({
  onNavigate,
  initialMarketSlug = null,
  focusedMode = false,
  boardToken = null,
  onSetBoardToken,
  onOpenGlobalModal,
  onOpenLegal,
}: MarketHubMallProps) {
  const [activeTab, setActiveTab] = useState<MallViewTab>('create');
  const [showBrandDrawer, setShowBrandDrawer] = useState(false);

  const buildMallAuthHeaders = (): Record<string, string> => {
    const base = getOperatorHeaders({ 'Content-Type': 'application/json' });
    if (boardToken) {
      base.Authorization = `Bearer ${boardToken}`;
    }
    return base;
  };

  const [brand, setBrand] = useState<MallBrandConfig>({
    mallName: 'SMARTFORX INTELLIGENT MARKET HUB MALL',
    domain: 'smartforxintelligent.com',
    logoDataUrl: null,
    facebookPageUrl: '',
    facebookConnected: false,
    instagramHandle: '@smartforx',
    whatsappBusinessNumber: '+254 700 000 000',
    updatedAt: new Date().toISOString(),
  });

  // Brand form inputs
  const [brandMallName, setBrandMallName] = useState('SMARTFORX INTELLIGENT MARKET HUB MALL');
  const [brandDomain, setBrandDomain] = useState('smartforxintelligent.com');
  const [brandLogoDataUrl, setBrandLogoDataUrl] = useState<string | null>(null);
  const [brandFacebookUrl, setBrandFacebookUrl] = useState('');
  const [brandInstagram, setBrandInstagram] = useState('@smartforx');
  const [savingBrand, setSavingBrand] = useState(false);
  const [brandNotice, setBrandNotice] = useState<string | null>(null);

  // Catalog, Vendors, Orders, Activities
  const [listings, setListings] = useState<MallListing[]>([]);
  const [vendors, setVendors] = useState<MallVendorSuite[]>([]);
  const [orders, setOrders] = useState<MallOrder[]>([]);
  const [activities, setActivities] = useState<MallBusinessActivity[]>([]);
  const [flyers, setFlyers] = useState<MallFlyerItem[]>(() => createDefaultMallFlyers());
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Composer state
  const [postTitle, setPostTitle] = useState('SMARTFORX Executive Smart Package');
  const [postDesc, setPostDesc] = useState(
    'Direct from SMARTFORX INTELLIGENT MARKET HUB MALL — flagship commercial quality with instant multi-marketplace delivery & warranty.',
  );
  const [postPrice, setPostPrice] = useState('395');
  const [postCurrency, setPostCurrency] = useState<CurrencyCode>('USD');
  const [postStock, setPostStock] = useState('25');
  const [postWing, setPostWing] = useState('Executive Luxury');
  const [postVendor, setPostVendor] = useState('SMARTFORX Flagship Atelier');
  const [postImageUrl, setPostImageUrl] = useState<string>(ASSETS.mallProductWatch);
  const [customImageUrlInput, setCustomImageUrlInput] = useState('');
  const [postHashtags, setPostHashtags] = useState<string[]>([
    '#SMARTFORXMall',
    '#OMNICORE',
    '#BusinessCentre',
    '#Jumia',
    '#Kilimall',
  ]);
  const [selectedSocials, setSelectedSocials] = useState<MallSocialChannelId[]>([]);
  const [selectedMarketplaces, setSelectedMarketplaces] = useState<MallMarketplaceId[]>([]);
  const [channelControl, setChannelControl] = useState<MallChannelControlConfig | null>(null);
  const [savingChannelControl, setSavingChannelControl] = useState(false);
  const [channelControlNotice, setChannelControlNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [editingPrivateChannel, setEditingPrivateChannel] = useState<{ kind: 'social' | 'marketplace'; id: string } | null>(null);
  const [channelDraftUrl, setChannelDraftUrl] = useState('');
  const [channelDraftHandle, setChannelDraftHandle] = useState('');
  const [autoSyncInventoryPrice, setAutoSyncInventoryPrice] = useState(true);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget>('instagram');

  const [generatingTags, setGeneratingTags] = useState(false);
  const [writingCopy, setWritingCopy] = useState(false);
  const [publishingPost, setPublishingPost] = useState(false);
  const [sharingAll, setSharingAll] = useState(false);
  const [generatedListing, setGeneratedListing] = useState<MallListing | null>(null);
  const [publishedFingerprint, setPublishedFingerprint] = useState<string | null>(null);
  const [composerFeedback, setComposerFeedback] = useState<string | null>(null);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [orderQueueNotice, setOrderQueueNotice] = useState<string | null>(null);
  const [activityFilter, setActivityFilter] = useState<'all' | 'commerce' | 'broadcast' | 'sync' | 'vendor'>('all');

  // Storefront search/filter & modals
  const [storeSearch, setStoreSearch] = useState('');
  const [storeWingFilter, setStoreWingFilter] = useState('All Wings');
  const [wingGroupFilter, setWingGroupFilter] = useState<WingGroupId>('all');
  const [featuredWings, setFeaturedWings] = useState<string[]>([
    'Supermarkets',
    'Clothes & Fashion Shops',
    '5-Star Hotels & Restaurants',
    'Banks',
    'Cinemas',
  ]);
  const [gamingFloorHint, setGamingFloorHint] = useState<{
    floor: 'casino' | 'arcade' | 'strategy' | 'live';
    seq: number;
  }>({ floor: 'casino', seq: 0 });
  const [togglingWing, setTogglingWing] = useState<string | null>(null);
  const { currencyCode: displayCurrency, setCurrency: setGlobalDisplayCurrency, convertFromUsd } =
    useGlobalLocaleCurrency();
  const [activeListingModal, setActiveListingModal] = useState<MallListing | null>(null);
  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [editTitleInput, setEditTitleInput] = useState('');
  const [editWingInput, setEditWingInput] = useState('');
  const [editPriceInput, setEditPriceInput] = useState('');
  const [editStockInput, setEditStockInput] = useState('');
  const [savingSyncId, setSavingSyncId] = useState<string | null>(null);
  const [storeSyncNotice, setStoreSyncNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Order / reservation modal & multi-item Shopping Bag state
  const [orderBuyerName, setOrderBuyerName] = useState('');
  const [orderContact, setOrderContact] = useState('');
  const [orderQty, setOrderQty] = useState('1');
  const [orderNotes, setOrderNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [payingNow, setPayingNow] = useState(false);
  const [orderPayMethod, setOrderPayMethod] = useState<PaymentMethodType>('card');
  const [exactPromptOpen, setExactPromptOpen] = useState(false);
  const [orderResult, setOrderResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [bagItems, setBagItems] = useState<{ listing: MallListing; qty: number }[]>([]);
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [bagBuyerName, setBagBuyerName] = useState('');
  const [bagContact, setBagContact] = useState('');
  const [bagNotes, setBagNotes] = useState('');
  const [bagSubmitting, setBagSubmitting] = useState(false);
  const [bagResult, setBagResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Register Business Suite state
  const [vendorBizName, setVendorBizName] = useState('');
  const [vendorOwnerName, setVendorOwnerName] = useState('');
  const [vendorCategory, setVendorCategory] = useState(MALL_WINGS[0]);
  const [vendorEmail, setVendorEmail] = useState('');
  const [vendorPhone, setVendorPhone] = useState('');
  const [registeringVendor, setRegisteringVendor] = useState(false);
  const [vendorFeedback, setVendorFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const productImgInputRef = useRef<HTMLInputElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rawHash = window.location.hash;
    const qIdx = rawHash.indexOf('?');
    const searchStr = qIdx >= 0 ? rawHash.slice(qIdx) : window.location.search;
    if (!searchStr) return;
    const params = new URLSearchParams(searchStr);
    const wingParam = params.get('wing');
    if (wingParam && MALL_WINGS.includes(wingParam)) {
      setStoreWingFilter(wingParam);
      setActiveTab('storefront');
    }
  }, []);

  useEffect(() => {
    let active = true;
    const applyOverviewData = (data: Record<string, unknown>) => {
      if (!active) return;
      if (data.brand) {
        const loadedBrand = data.brand as MallBrandConfig;
        setBrand(loadedBrand);
        setBrandMallName(loadedBrand.mallName);
        setBrandDomain(loadedBrand.domain);
        setBrandLogoDataUrl(loadedBrand.logoDataUrl);
        setBrandFacebookUrl(loadedBrand.facebookPageUrl);
        setBrandInstagram(loadedBrand.instagramHandle);
      }
      if (Array.isArray(data.listings)) {
        const loadedListings = data.listings as MallListing[];
        setListings(loadedListings);
        if (initialMarketSlug) {
          const matched = loadedListings.find(
            (item) => item.slug.toLowerCase() === initialMarketSlug.toLowerCase(),
          );
          if (matched) {
            setActiveListingModal(matched);
            setActiveTab('storefront');
          }
        }
      }
      if (Array.isArray(data.vendors)) setVendors(data.vendors as MallVendorSuite[]);
      if (Array.isArray(data.orders)) setOrders(data.orders as MallOrder[]);
      if (Array.isArray(data.activities)) setActivities(data.activities as MallBusinessActivity[]);
      if (Array.isArray(data.featuredWings)) {
        setFeaturedWings(data.featuredWings as string[]);
      }
      if (Array.isArray(data.flyers) && data.flyers.length > 0) {
        setFlyers(data.flyers as MallFlyerItem[]);
      }
      if (data.channelControl) {
        const ctrl = data.channelControl as MallChannelControlConfig;
        setChannelControl(ctrl);
        setSelectedSocials(SOCIAL_CHANNEL_LIST.filter((c) => ctrl.socials[c.id]?.activated).map((c) => c.id));
        setSelectedMarketplaces(
          MARKETPLACE_CHANNEL_LIST.filter((m) => ctrl.marketplaces[m.id]?.activated).map((m) => m.id),
        );
      }
    };

    const loadOverview = async () => {
      try {
        const headers: Record<string, string> = {};
        if (boardToken) {
          headers.Authorization = `Bearer ${boardToken}`;
        }
        const res = await fetch('/api/mall/overview', { headers });
        const data = (await res.json()) as Record<string, unknown>;
        if (!active || !res.ok) return;
        applyOverviewData(data);
        if (!boardToken) {
          void saveOfflineSnapshot('mall-overview', data);
        }
      } catch {
        const cached = await loadOfflineSnapshot<Record<string, unknown>>('mall-overview');
        if (cached?.data) {
          applyOverviewData(cached.data);
        }
      } finally {
        if (active) setLoadingOverview(false);
      }
    };
    loadOverview();
    return () => {
      active = false;
    };
  }, [initialMarketSlug, boardToken, onSetBoardToken]);

  const bagTotalCount = useMemo(() => bagItems.reduce((sum, item) => sum + item.qty, 0), [bagItems]);
  const bagTotalUsd = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.listing.priceUsd * item.qty, 0),
    [bagItems],
  );
  const bagTotalKes = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.listing.priceKes * item.qty, 0),
    [bagItems],
  );

  const handleAddToBag = (listing: MallListing) => {
    setBagResult(null);
    setBagItems((prev) => {
      const existing = prev.find((entry) => entry.listing.id === listing.id);
      const maxStock = Math.max(1, listing.stockQty || 1);
      if (existing) {
        return prev.map((entry) =>
          entry.listing.id === listing.id
            ? { ...entry, qty: Math.min(maxStock, entry.qty + 1) }
            : entry,
        );
      }
      return [...prev, { listing, qty: 1 }];
    });
    setStoreSyncNotice({ type: 'success', text: `Added "${listing.title}" to your Mall Shopping Bag.` });
  };

  const handleUpdateBagQty = (listingId: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((entry) => {
          if (entry.listing.id !== listingId) return entry;
          const nextQty = Math.min(Math.max(1, entry.listing.stockQty || 1), entry.qty + delta);
          return nextQty <= 0 ? null : { ...entry, qty: entry.qty + delta <= 0 ? 0 : nextQty };
        })
        .filter((entry): entry is { listing: MallListing; qty: number } => Boolean(entry && entry.qty > 0)),
    );
  };

  const handleCheckoutBag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bagItems.length === 0) return;
    setBagSubmitting(true);
    setBagResult(null);
    try {
      const createdOrders: MallOrder[] = [];
      let queuedCount = 0;
      for (const entry of bagItems) {
        const result = await postWithOfflineQueue<{
          order?: MallOrder;
          listing?: MallListing;
          activity?: MallBusinessActivity;
          buyerNotification?: PlatformNotificationItem;
        }>({
          url: `/api/mall/listings/${encodeURIComponent(entry.listing.id)}/inquire`,
          headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
          label: `Mall Order: ${entry.listing.title} (x${entry.qty})`,
          body: {
            buyerName: bagBuyerName.trim(),
            contact: bagContact.trim(),
            quantity: entry.qty,
            notes: bagNotes.trim(),
          },
        });
        if (result.queuedOffline) {
          queuedCount += 1;
          continue;
        }
        const data = result.data;
        if (data.order) createdOrders.push(data.order);
        if (data.buyerNotification) {
          emitBuyerPaymentNotification(data.buyerNotification);
        }
        if (data.listing) {
          const updated = data.listing;
          setListings((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        }
        if (data.activity) {
          setActivities((prev) => [data.activity!, ...prev]);
        }
      }
      if (createdOrders.length > 0) {
        setOrders((prev) => [...createdOrders, ...prev]);
      }
      setBagItems([]);
      setBagNotes('');
      setBagResult({
        type: 'success',
        text:
          queuedCount > 0
            ? `Offline Mode: Saved ${queuedCount} Mall order${queuedCount === 1 ? '' : 's'} locally in Outbox — will auto-sync as soon as connection returns.`
            : `Submitted ${createdOrders.length} Mall order${createdOrders.length === 1 ? '' : 's'} & updated 5-marketplace stock levels.`,
      });
    } catch (err) {
      setBagResult({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to complete Mall Shopping Bag checkout.',
      });
    } finally {
      setBagSubmitting(false);
    }
  };

  const liveFbConnected = useMemo(
    () => isValidFacebookUrl(brandFacebookUrl),
    [brandFacebookUrl],
  );

  const liveInstagram = useMemo(() => {
    const clean = brandInstagram.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
    return clean ? `@${clean}` : '@smartforx';
  }, [brandInstagram]);

  const liveDomain = useMemo(() => {
    const clean = brandDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    return clean || 'smartforxintelligent.com';
  }, [brandDomain]);

  const activeShareUrl = useMemo(() => {
    const code = generatedListing?.slug || 'PREVIEW';
    return `https://${liveDomain}/market/${code}`;
  }, [liveDomain, generatedListing]);

  const localRuntimePreviewUrl = useMemo(() => {
    const code = generatedListing?.slug || listings[0]?.slug || 'SFX-2401';
    return `${getPublicOrigin()}/#market/${code}`;
  }, [generatedListing, listings]);

  const formattedPostPrice = useMemo(() => {
    const num = Number(postPrice) || 0;
    if (postCurrency === 'KES') {
      return `KSh ${Math.round(num).toLocaleString()} ($${Math.round((num / 130) * 100) / 100})`;
    }
    return `$${num.toLocaleString()} (KSh ${Math.round(num * 130).toLocaleString()})`;
  }, [postPrice, postCurrency]);

  const filteredListings = useMemo(() => {
    const q = storeSearch.trim().toLowerCase();
    return listings.filter((item) => {
      const matchesWing = storeWingFilter === 'All Wings' || item.wing === storeWingFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.vendorName.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q);
      return matchesWing && matchesQuery;
    });
  }, [listings, storeSearch, storeWingFilter]);

  const currentComposerFingerprint = useMemo(
    () =>
      JSON.stringify({
        postTitle,
        postDesc,
        postPrice,
        postCurrency,
        postStock,
        postWing,
        postVendor,
        postImageUrl,
        postHashtags,
        selectedSocials,
        selectedMarketplaces,
        autoSyncInventoryPrice,
      }),
    [
      postTitle,
      postDesc,
      postPrice,
      postCurrency,
      postStock,
      postWing,
      postVendor,
      postImageUrl,
      postHashtags,
      selectedSocials,
      selectedMarketplaces,
      autoSyncInventoryPrice,
    ],
  );

  const copyToClipboard = async (key: string, value: string): Promise<boolean> => {
    const copied = await copyToClipboardSafely(value);
    if (copied) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
      return true;
    }
    return false;
  };

  const isSocialActivated = (id: MallSocialChannelId) => Boolean(channelControl?.socials[id]?.activated);
  const isMarketplaceActivated = (id: MallMarketplaceId) => Boolean(channelControl?.marketplaces[id]?.activated);

  const handleUpdateChannelControl = async (payload: {
    activateAllSocials?: boolean;
    activateAllMarketplaces?: boolean;
    socials?: Partial<Record<MallSocialChannelId, { activated?: boolean; privateUrl?: string; handle?: string }>>;
    marketplaces?: Partial<Record<MallMarketplaceId, { activated?: boolean; privateUrl?: string; handle?: string }>>;
  }) => {
    if (!boardToken) {
      setChannelControlNotice({
        type: 'error',
        text: 'Owner Only Lock: Sign in via Private Owner Live Activity to activate or edit the 7 socials and 5 marketplace channels.',
      });
      return;
    }
    setSavingChannelControl(true);
    setChannelControlNotice(null);
    try {
      const res = await fetch('/api/mall/channels/control', {
        method: 'PATCH',
        headers: buildMallAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        onSetBoardToken?.(null);
        throw new Error('Owner session expired. Sign in via Private Owner Live Activity to manage channels.');
      }
      if (!res.ok || !data.channelControl) {
        throw new Error((data as { error?: string }).error || 'Unable to update private channel settings.');
      }
      const nextCtrl = data.channelControl as MallChannelControlConfig;
      setChannelControl(nextCtrl);
      setSelectedSocials(SOCIAL_CHANNEL_LIST.filter((c) => nextCtrl.socials[c.id]?.activated).map((c) => c.id));
      setSelectedMarketplaces(
        MARKETPLACE_CHANNEL_LIST.filter((m) => nextCtrl.marketplaces[m.id]?.activated).map((m) => m.id),
      );
      if (data.activity) {
        setActivities((prev) => [data.activity as MallBusinessActivity, ...prev].slice(0, 40));
      }
      setEditingPrivateChannel(null);
      setChannelControlNotice({
        type: 'success',
        text: `Private channel controls saved: ${nextCtrl.activatedSocialsCount}/7 socials active · ${nextCtrl.activatedMarketplacesCount}/5 marketplaces active.`,
      });
    } catch (err) {
      setChannelControlNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save channel activation.',
      });
    } finally {
      setSavingChannelControl(false);
    }
  };

  const toggleSocial = (id: MallSocialChannelId) => {
    if (!boardToken) {
      setComposerError('Private Lock Active: Sign in as Owner (#activity) to activate or select social platforms.');
      return;
    }
    if (!isSocialActivated(id)) {
      setComposerError(`Activate ${SOCIAL_CHANNELS.find((s) => s.id === id)?.label || id} in your Private Channel Vault above first.`);
      return;
    }
    setSelectedSocials((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleMarketplace = (id: MallMarketplaceId) => {
    if (!boardToken) {
      setComposerError('Private Lock Active: Sign in as Owner (#activity) to activate or select marketplace sync channels.');
      return;
    }
    if (!isMarketplaceActivated(id)) {
      setComposerError(`Activate ${MARKETPLACE_CHANNELS.find((m) => m.id === id)?.label || id} in your Private Channel Vault above first.`);
      return;
    }
    setSelectedMarketplaces((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBrandNotice(null);
    try {
      const compressed = await compressImageFile(file, 260, 0.9);
      setBrandLogoDataUrl(compressed);
      setBrandNotice('Logo loaded — click Save Connections to apply across all previews & Mall listings.');
    } catch (err) {
      setBrandNotice(err instanceof Error ? err.message : 'Unable to process logo file.');
    }
  };

  const handleProductFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setComposerError(null);
    try {
      const compressed = await compressImageFile(file, 960, 0.84);
      setPostImageUrl(compressed);
      setCustomImageUrlInput('');
      setComposerFeedback('Product photo uploaded into live multi-platform preview.');
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Could not load product image.');
    }
  };

  const handleSaveBrand = async (e?: React.FormEvent, clearLogo = false) => {
    if (e) e.preventDefault();
    if (!boardToken) {
      setBrandNotice('Owner Lock Active: Only the authenticated Owner in Private Live Activity can modify brand settings.');
      return;
    }
    setSavingBrand(true);
    setBrandNotice(null);
    try {
      const sendBrandPatch = async (extraProof?: { fingerprintAssertion?: unknown }) => {
        const cachedFp = getInMemoryFpPermission();
        const headers = buildMallAuthHeaders();
        if (cachedFp.token) {
          headers['x-fp-permission-token'] = cachedFp.token;
        }
        const res = await fetch('/api/mall/brand', {
          method: 'PATCH',
          headers,
          body: JSON.stringify({
            mallName: brandMallName,
            domain: brandDomain,
            logoDataUrl: clearLogo ? null : brandLogoDataUrl,
            clearLogo,
            facebookPageUrl: brandFacebookUrl,
            instagramHandle: brandInstagram,
            ...(cachedFp.token ? { fpPermissionToken: cachedFp.token } : {}),
            ...(extraProof?.fingerprintAssertion ? { fingerprintAssertion: extraProof.fingerprintAssertion } : {}),
          }),
        });
        const data = await res.json().catch(() => ({}));
        return { res, data };
      };

      let { res, data } = await sendBrandPatch();
      if (res.status === 401 && data?.requiresFingerprint) {
        const fingerprintAssertion = await collectFingerprintAssertion(boardToken);
        ({ res, data } = await sendBrandPatch({ fingerprintAssertion }));
      }

      if (res.status === 401) {
        throw new Error(data?.error || 'Owner Sign-In and Fingerprint confirmation required to save Mall brand settings.');
      }
      if (!res.ok) throw new Error(data.error || 'Could not update brand settings.');
      if (typeof data?.fpPermissionToken === 'string' && typeof data?.fpPermissionExpiresAt === 'number') {
        setInMemoryFpPermission(data.fpPermissionToken, data.fpPermissionExpiresAt);
      }
      if (data.brand) {
        const updated = data.brand as MallBrandConfig;
        setBrand(updated);
        setBrandMallName(updated.mallName);
        setBrandDomain(updated.domain);
        setBrandLogoDataUrl(updated.logoDataUrl);
        setBrandFacebookUrl(updated.facebookPageUrl);
        setBrandInstagram(updated.instagramHandle);
      }
      if (data.activity) {
        setActivities((prev) => [data.activity as MallBusinessActivity, ...prev].slice(0, 40));
      }
      setBrandNotice('Brand connections saved & locked to Owner — Logo, Domain, Facebook Page & Instagram handle are live.');
    } catch (err) {
      setBrandNotice(err instanceof Error ? err.message : 'Failed to save brand settings.');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleOmniHashtags = async () => {
    setGeneratingTags(true);
    setComposerError(null);
    try {
      const res = await fetch('/api/mall/omni-hashtags', {
        method: 'POST',
        headers: buildMallAuthHeaders(),
        body: JSON.stringify({
          title: postTitle,
          description: postDesc,
          wing: postWing,
          priceLabel: formattedPostPrice,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'OMNI CORE hashtag generator failed.');
      if (Array.isArray(data.hashtags)) {
        setPostHashtags(data.hashtags as string[]);
        setComposerFeedback(
          `OMNI CORE generated ${data.hashtags.length} targeted commerce hashtags (${data.engine || 'AI'}).`,
        );
      }
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Could not generate hashtags.');
    } finally {
      setGeneratingTags(false);
    }
  };

  const handleOmniWriteCopy = async () => {
    setWritingCopy(true);
    setComposerError(null);
    try {
      const res = await fetch('/api/mall/omni-copy', {
        method: 'POST',
        headers: buildMallAuthHeaders(),
        body: JSON.stringify({
          title: postTitle,
          wing: postWing,
          vendorName: postVendor,
          priceLabel: formattedPostPrice,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'OMNI CORE copywriter failed.');
      if (typeof data.description === 'string' && data.description.trim()) {
        setPostDesc(data.description.trim());
      }
      if (Array.isArray(data.hashtags) && data.hashtags.length > 0) {
        setPostHashtags(data.hashtags as string[]);
      }
      setComposerFeedback(
        `OMNI CORE drafted high-converting multi-channel product copy & hashtags (${data.engine || 'AI'}).`,
      );
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Could not generate product copy.');
    } finally {
      setWritingCopy(false);
    }
  };

  const handleStepPreviewTarget = (delta: -1 | 1) => {
    const targets: PreviewTarget[] = [...SOCIAL_CHANNELS.map((s) => s.id), 'marketplaces'];
    const idx = targets.indexOf(previewTarget);
    const current = idx === -1 ? 0 : idx;
    setPreviewTarget(targets[(current + delta + targets.length) % targets.length]);
  };

  const handleStepMallTab = (delta: -1 | 1) => {
    const order: MallViewTab[] = ['create', 'storefront', 'flyers', 'gaming-zone', 'business-centre', 'activity'];
    const idx = order.indexOf(activeTab);
    const current = idx === -1 ? 0 : idx;
    setActiveTab(order[(current + delta + order.length) % order.length]);
  };

  const handleRemixListing = (item: MallListing) => {
    setPostTitle(`${item.title} (Edition)`);
    setPostDesc(item.description);
    setPostPrice(String(item.priceUsd));
    setPostCurrency('USD');
    setPostStock(String(item.stockQty));
    setPostWing(MALL_WINGS.includes(item.wing) ? item.wing : MALL_WINGS[0]);
    setPostVendor(item.vendorName);
    setPostImageUrl(item.imageUrl);
    setPostHashtags(item.hashtags.length ? item.hashtags : ['#SMARTFORXMall', '#OMNICORE']);
    if (item.socialChannels.length) setSelectedSocials(item.socialChannels);
    if (item.marketplaces.length) setSelectedMarketplaces(item.marketplaces);
    setAutoSyncInventoryPrice(item.autoSyncInventoryPrice);
    setGeneratedListing(null);
    setPublishedFingerprint(null);
    setComposerFeedback(`Loaded "${item.title}" into Composer — customize details and publish or Share to All.`);
    setComposerError(null);
    setActiveTab('create');
    tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDeleteListing = async (item: MallListing) => {
    if (!boardToken) {
      setStoreSyncNotice({
        type: 'error',
        text: 'Owner Sign-In required to remove Mall listings.',
      });
      return;
    }
    setDeletingId(item.id);
    setStoreSyncNotice(null);
    try {
      const res = await fetch(`/api/mall/listings/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: buildMallAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        onSetBoardToken?.(null);
        throw new Error('Owner Sign-In required to delete Mall listings.');
      }
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || 'Could not remove listing.');
      }
      setListings((prev) => prev.filter((l) => l.id !== item.id));
      if (activeListingModal?.id === item.id) setActiveListingModal(null);
      if (generatedListing?.id === item.id) setGeneratedListing(null);
      if (data.activity) {
        setActivities((prev) => [data.activity as MallBusinessActivity, ...prev].slice(0, 40));
      }
      setStoreSyncNotice({
        type: 'success',
        text: `Removed "${item.title}" from active Mall storefront.`,
      });
    } catch (err) {
      setStoreSyncNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete listing.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: MallOrder['status']) => {
    if (!boardToken) {
      setOrderQueueNotice('Owner Sign-In required in Private Live Activity (#activity) to confirm or dispatch orders.');
      return;
    }
    setUpdatingOrderId(orderId);
    setOrderQueueNotice(null);
    try {
      const res = await fetch(`/api/mall/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: buildMallAuthHeaders(),
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        onSetBoardToken?.(null);
        throw new Error('Owner Sign-In required to update order status.');
      }
      if (!res.ok || !data.order) {
        throw new Error((data as { error?: string }).error || 'Could not update order.');
      }
      const updatedOrder = data.order as MallOrder;
      setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
      if (data.activity) {
        setActivities((prev) => [data.activity as MallBusinessActivity, ...prev].slice(0, 40));
      }
      setOrderQueueNotice(`Order ${updatedOrder.orderRef} updated to "${updatedOrder.status}".`);
    } catch (err) {
      setOrderQueueNotice(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleExportCatalogCsv = () => {
    downloadCsvFile(
      'smartforx-mall-catalog.csv',
      ['Code', 'Title', 'Wing', 'Vendor', 'Price USD', 'Price KES', 'Stock', 'Socials', 'Marketplaces', 'Link'],
      filteredListings.map((item) => [
        item.slug,
        item.title,
        item.wing,
        item.vendorName,
        item.priceUsd,
        item.priceKes,
        item.stockQty,
        item.socialChannels.length,
        item.marketplaces.length,
        `https://${liveDomain}/market/${item.slug}`,
      ]),
    );
  };

  const handleExportOrdersCsv = () => {
    downloadCsvFile(
      'smartforx-mall-orders.csv',
      ['Order Ref', 'Product', 'Buyer', 'Contact', 'Qty', 'Total USD', 'Total KES', 'Status', 'Created'],
      orders.map((o) => [
        o.orderRef,
        o.listingTitle,
        o.buyerName,
        o.contact,
        o.quantity,
        o.totalUsd,
        o.totalKes,
        o.status,
        o.createdAt,
      ]),
    );
  };

  const handleExportActivityCsv = () => {
    downloadCsvFile(
      'smartforx-mall-activity-log.csv',
      ['Timestamp', 'Type', 'Title', 'Detail', 'Socials', 'Marketplaces', 'Digest'],
      activities.map((a) => [
        a.timestamp,
        a.activityType,
        a.title,
        a.detail,
        a.channelsCount,
        a.marketplacesCount,
        a.digest,
      ]),
    );
  };

  const handleGeneratePostLink = async (): Promise<MallListing | null> => {
    if (!boardToken) {
      setComposerError('Owner Only Lock: Sign in via Private Owner Live Activity (#activity) to publish listings and activate social/marketplace sync.');
      return null;
    }
    setPublishingPost(true);
    setComposerError(null);
    setComposerFeedback(null);
    try {
      const res = await fetch('/api/mall/listings', {
        method: 'POST',
        headers: buildMallAuthHeaders(),
        body: JSON.stringify({
          title: postTitle,
          description: postDesc,
          price: Number(postPrice),
          currency: postCurrency,
          stockQty: Number(postStock) || 10,
          wing: postWing,
          vendorName: postVendor,
          imageUrl: postImageUrl,
          hashtags: postHashtags,
          socialChannels: selectedSocials,
          marketplaces: selectedMarketplaces,
          autoSyncInventoryPrice,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate Mall post link.');
      const created = data.listing as MallListing;
      setGeneratedListing(created);
      setPublishedFingerprint(currentComposerFingerprint);
      setListings((prev) => [created, ...prev]);
      if (data.activity) {
        setActivities((prev) => [data.activity as MallBusinessActivity, ...prev].slice(0, 40));
      }
      setComposerFeedback(
        `Post link created: https://${liveDomain}/market/${created.slug} · Synced with ${created.socialChannels.length} socials & ${created.marketplaces.length} marketplaces.`,
      );
      return created;
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Unable to generate post link.');
      return null;
    } finally {
      setPublishingPost(false);
    }
  };

  const handleShareToAll = async () => {
    if (!boardToken) {
      setComposerError('Owner Only Lock: Sign in via Private Owner Live Activity (#activity) to broadcast across your 7 socials & 5 marketplaces.');
      return;
    }
    setSharingAll(true);
    setComposerError(null);
    try {
      let target =
        generatedListing && publishedFingerprint === currentComposerFingerprint ? generatedListing : null;
      if (!target) {
        target = await handleGeneratePostLink();
      }
      if (!target) return;

      const res = await fetch(`/api/mall/listings/${encodeURIComponent(target.id)}/share`, {
        method: 'POST',
        headers: buildMallAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Broadcast failed.');
      const updated = data.listing as MallListing;
      setGeneratedListing(updated);
      setPublishedFingerprint(currentComposerFingerprint);
      setListings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (data.activity) {
        setActivities((prev) => [data.activity as MallBusinessActivity, ...prev].slice(0, 40));
      }

      const fullCopy = `${updated.title} — ${formattedPostPrice}\n${updated.description}\n\nOrder direct at: https://${liveDomain}/market/${updated.slug}\n${updated.hashtags.join(' ')}`;
      const copied = await copyToClipboard('share-all', fullCopy);

      setComposerFeedback(
        copied
          ? `Broadcast dispatched to ${updated.socialChannels.length} socials + ${updated.marketplaces.length} marketplaces! Post copy & link copied to clipboard.`
          : `Broadcast dispatched to ${updated.socialChannels.length} socials + ${updated.marketplaces.length} marketplaces! Ready link: https://${liveDomain}/market/${updated.slug}`,
      );
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Could not complete Share to All broadcast.');
    } finally {
      setSharingAll(false);
    }
  };

  const handleToggleWingSpotlight = async (wingName: string) => {
    if (!boardToken) return;
    setTogglingWing(wingName);
    try {
      const res = await fetch('/api/owner/mall/wings/toggle-feature', {
        method: 'POST',
        headers: buildMallAuthHeaders(),
        body: JSON.stringify({ wing: wingName }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.featuredWings)) {
        setFeaturedWings(data.featuredWings as string[]);
        setStoreSyncNotice({
          type: 'success',
          text: `${wingName} spotlight updated in Market Hub Mall.`,
        });
      }
    } catch {
      // Non-fatal
    } finally {
      setTogglingWing(null);
    }
  };

  const handleSaveMarketplaceSync = async (listing: MallListing) => {
    if (!boardToken) {
      setStoreSyncNotice({
        type: 'error',
        text: 'Owner Sign-In required to adjust marketplace prices or stock levels.',
      });
      return;
    }
    setSavingSyncId(listing.id);
    setStoreSyncNotice(null);
    try {
      const nextPriceUsd = Number(editPriceInput);
      const nextStock = Number(editStockInput);
      const res = await fetch(`/api/owner/mall/listings/${encodeURIComponent(listing.id)}`, {
        method: 'PATCH',
        headers: buildMallAuthHeaders(),
        body: JSON.stringify({
          title: editTitleInput.trim() || listing.title,
          wing: editWingInput.trim() || listing.wing,
          priceUsd: Number.isFinite(nextPriceUsd) && nextPriceUsd > 0 ? nextPriceUsd : listing.priceUsd,
          stockQty: Number.isFinite(nextStock) && nextStock >= 0 ? nextStock : listing.stockQty,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        throw new Error('Owner Sign-In required to save marketplace inventory & price sync.');
      }
      if (!res.ok || !data.listing) {
        throw new Error((data as { error?: string }).error || 'Could not sync marketplace listing.');
      }
      const updated = data.listing as MallListing;
      setListings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setGeneratedListing((prev) => (prev?.id === updated.id ? updated : prev));
      setActiveListingModal((prev) => (prev?.id === updated.id ? updated : prev));
      if (data.activity) {
        setActivities((prev) => [data.activity as MallBusinessActivity, ...prev].slice(0, 40));
      }
      setEditingListingId(null);
      setStoreSyncNotice({
        type: 'success',
        text: `${updated.title} (${updated.wing}) updated & synced ($${updated.priceUsd.toLocaleString()} · ${updated.stockQty} in stock).`,
      });
    } catch (err) {
      setStoreSyncNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to sync marketplace listing.',
      });
    } finally {
      setSavingSyncId(null);
    }
  };

  const handlePlaceOrderInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeListingModal) return;
    setSubmittingOrder(true);
    setOrderResult(null);
    try {
      const res = await fetch(`/api/mall/listings/${encodeURIComponent(activeListingModal.id)}/inquire`, {
        method: 'POST',
        headers: buildMallAuthHeaders(),
        body: JSON.stringify({
          buyerName: orderBuyerName,
          contact: orderContact,
          quantity: Number(orderQty) || 1,
          notes: orderNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit reservation.');
      const updated = data.listing as MallListing;
      setListings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setGeneratedListing((prev) => (prev?.id === updated.id ? updated : prev));
      setActiveListingModal(updated);
      if (data.order) {
        setOrders((prev) => [data.order as MallOrder, ...prev]);
      }
      if (data.activity) {
        setActivities((prev) => [data.activity as MallBusinessActivity, ...prev].slice(0, 40));
      }
      setOrderResult({
        type: 'success',
        text: `Order Request ${data.orderRef} logged in Mall Business Centre! ${updated.autoSyncInventoryPrice ? `Inventory updated to ${updated.stockQty} units across marketplaces.` : ''}`,
      });
      setOrderBuyerName('');
      setOrderContact('');
      setOrderNotes('');
    } catch (err) {
      setOrderResult({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to submit order request.',
      });
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleInstantMallPayment = () => {
    if (!activeListingModal) return;
    const cleanBuyer = orderBuyerName.trim();
    const cleanEmail = orderContact.trim();
    if (!cleanBuyer || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setOrderResult({
        type: 'error',
        text: 'Enter your Full Name and a valid email address in the Contact field to issue your verified receipt.',
      });
      return;
    }
    setOrderResult(null);
    setExactPromptOpen(true);
  };

  const handleConfirmMallExactPayment = async (confirmedAmount: number, mpesaPhone?: string) => {
    if (!activeListingModal) return;
    const cleanBuyer = orderBuyerName.trim();
    const cleanEmail = orderContact.trim();
    setPayingNow(true);
    setOrderResult(null);
    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: buildMallAuthHeaders(),
        body: JSON.stringify({
          listingId: activeListingModal.id,
          buyerName: cleanBuyer,
          buyerEmail: cleanEmail,
          quantity: Number(orderQty) || 1,
          currency: displayCurrency === 'KES' ? 'KES' : 'USD',
          displayCurrency,
          confirmedExactAmount: confirmedAmount,
          mpesaPhone,
          paymentMethod: orderPayMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment checkout failed.');
      const tx = data.transaction;
      setListings((prev) =>
        prev.map((item) =>
          item.id === activeListingModal.id
            ? {
                ...item,
                stockQty: item.autoSyncInventoryPrice
                  ? Math.max(0, item.stockQty - (Number(orderQty) || 1))
                  : item.stockQty,
                inquiryCount: item.inquiryCount + 1,
              }
            : item,
        ),
      );
      setExactPromptOpen(false);
      if (data.buyerNotification) {
        emitBuyerPaymentNotification(data.buyerNotification as PlatformNotificationItem);
      }
      setOrderResult({
        type: 'success',
        text: `Paid Receipt ${tx.txRef} verified (${orderPayMethod === 'mpesa' ? 'M-Pesa Express' : orderPayMethod}) · Buyer notification sent · Seal: ${tx.receiptSeal}`,
      });
    } catch (err) {
      setOrderResult({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to settle payment.',
      });
    } finally {
      setPayingNow(false);
    }
  };

  const handleRegisterVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisteringVendor(true);
    setVendorFeedback(null);
    try {
      const res = await fetch('/api/mall/vendors', {
        method: 'POST',
        headers: buildMallAuthHeaders(),
        body: JSON.stringify({
          businessName: vendorBizName,
          ownerName: vendorOwnerName,
          category: vendorCategory,
          contactEmail: vendorEmail,
          phone: vendorPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not open business suite.');
      if (data.vendor) {
        const created = data.vendor as MallVendorSuite;
        setVendors((prev) => [created, ...prev]);
        setPostVendor(created.businessName);
      }
      if (data.activity) {
        setActivities((prev) => [data.activity as MallBusinessActivity, ...prev].slice(0, 40));
      }
      setVendorFeedback({
        type: 'success',
        text: `Suite ${data.vendor?.suiteCode} opened in ${brand.mallName}!`,
      });
      setVendorBizName('');
      setVendorOwnerName('');
      setVendorEmail('');
      setVendorPhone('');
    } catch (err) {
      setVendorFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Registration failed.',
      });
    } finally {
      setRegisteringVendor(false);
    }
  };

  const buildChannelIntentHref = (channel: MallSocialChannelId, slug: string): string => {
    const shareLink = encodeURIComponent(`https://${liveDomain}/market/${slug}`);
    const shareCopy = encodeURIComponent(
      `${postTitle} — ${formattedPostPrice}\n${postDesc.slice(0, 160)}\n${postHashtags.join(' ')}`,
    );
    switch (channel) {
      case 'whatsapp':
        return `https://wa.me/?text=${encodeURIComponent(`${postTitle} (${formattedPostPrice})\n${postDesc}\nhttps://${liveDomain}/market/${slug}`)}`;
      case 'facebook':
        return `https://www.facebook.com/sharer/sharer.php?u=${shareLink}`;
      case 'x':
        return `https://twitter.com/intent/tweet?text=${shareCopy}&url=${shareLink}`;
      case 'linkedin':
        return `https://www.linkedin.com/sharing/share-offsite/?url=${shareLink}`;
      case 'telegram':
        return `https://t.me/share/url?url=${shareLink}&text=${shareCopy}`;
      case 'instagram':
        return `https://www.instagram.com/${liveInstagram.replace(/^@/, '')}/`;
      case 'tiktok':
        return `https://www.tiktok.com/upload`;
    }
  };

  const previewHeadline = postTitle.trim() || 'SMARTFORX Flagship Offer';
  const previewCaption = `${postDesc.trim()}\n\nShop Direct: ${activeShareUrl}\n${postHashtags.join(' ')}`;

  return (
    <section
      id="market-hub-mall"
      data-protected-enclave="market-hub-mall"
      aria-label="SMARTFORX INTELLIGENT MARKET HUB MALL"
      className={`border-b border-white/[0.08] bg-transparent ${focusedMode ? 'py-10 sm:py-14' : 'pt-8 pb-16 sm:pt-12 sm:pb-20'}`}
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Top Branded Mall Header & Architectural Showcase — Mobile-first spacious layout */}
        <div className="overflow-hidden rounded-3xl border border-white/[0.1] bg-[#080A11]/82 shadow-[0_32px_90px_-28px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl">
          <div className="relative">
            <AnimatedImage
              src={ASSETS.mallAtriumHero}
              alt="SMARTFORX INTELLIGENT MARKET HUB MALL black and gold commercial atrium"
              fetchPriority="high"
              loading="eager"
              variant="kenBurns"
              overlayMode="opticScan"
              containerClassName="h-[240px] w-full sm:h-[290px]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080A11] via-[#06070B]/68 to-[#06070B]/30"
              />
              <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div className="flex items-start gap-3.5 sm:items-center sm:gap-4">
                    {/* Uploaded Custom Logo or Gold Sovereign Crest */}
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-[#06070B]/85 shadow-lg backdrop-blur-md sm:h-14 sm:w-14">
                      {brandLogoDataUrl ? (
                        <img
                          src={sanitizeImageSrc(brandLogoDataUrl, ASSETS.mallProductWatch)}
                          alt="SMARTFORX Mall Brand Logo"
                          draggable={false}
                          referrerPolicy="no-referrer"
                          className="pointer-events-none h-full w-full select-none object-cover"
                        />
                      ) : (
                        <SmartforxLogo size={42} tone="gold" decorative />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                        <span>Central Business Centre</span>
                        <span aria-hidden="true" className="text-white/25">·</span>
                        <span className="text-[#CBD5E1]">{liveDomain}</span>
                      </div>
                      <h2
                        className="mt-1 font-display text-xl font-bold leading-snug tracking-[-0.025em] text-[#FAFAFA] sm:text-3xl lg:text-4xl"
                        style={{ textWrap: 'balance' }}
                      >
                        {brandMallName}
                      </h2>
                      <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                        One unified business mall where all commercial activities are held—post once to 7 socials, sync 5 marketplaces, run vendor pavilions, and fulfill orders from one hub.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowBrandDrawer((prev) => !prev)}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#06070B]/80 px-4 text-xs font-semibold text-[#FCD34D] backdrop-blur-md transition-colors hover:bg-[#D4AF37] hover:text-[#06070B] whitespace-nowrap shrink-0"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span>{showBrandDrawer ? 'Hide Brand Setup' : 'Brand & Social Setup'}</span>
                    </button>
                    {(
                      [
                        { label: 'Supermarkets', wing: 'Supermarkets', style: 'border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/25' },
                        { label: 'Fashion Shops', wing: 'Clothes & Fashion Shops', style: 'border-rose-400/60 text-rose-200 hover:bg-rose-500/25' },
                        { label: 'Electronics', wing: 'Electronics', style: 'border-sky-400/60 text-sky-200 hover:bg-sky-500/25' },
                        { label: '5-Star Hotels', wing: '5-Star Hotels & Restaurants', style: 'border-amber-400/60 text-amber-200 hover:bg-amber-500/25' },
                        { label: 'Banks & Forex', wing: 'Banks', style: 'border-violet-400/60 text-violet-200 hover:bg-violet-500/25' },
                        { label: 'Cinemas', wing: 'Cinemas', style: 'border-cyan-400/60 text-cyan-200 hover:bg-cyan-500/25' },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.wing}
                        type="button"
                        onClick={() => {
                          setStoreWingFilter(btn.wing);
                          setActiveTab('storefront');
                          tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className={`inline-flex min-h-[40px] items-center rounded-lg border bg-[#0E1220]/90 px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${btn.style}`}
                      >
                        <span>{btn.label}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('flyers');
                        tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/70 bg-[#D4AF37]/20 px-3.5 py-2 text-xs font-bold text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>14 Official Flyers</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGamingFloorHint((prev) => ({ floor: 'casino', seq: prev.seq + 1 }));
                        setActiveTab('gaming-zone');
                        tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-400 hover:text-[#09090B] whitespace-nowrap shrink-0"
                    >
                      <Gamepad2 className="h-3.5 w-3.5" />
                      <span>Gaming Zone &amp; Casino</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStoreWingFilter('All Wings');
                        setActiveTab('storefront');
                        tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>Browse Mall ({listings.length})</span>
                    </button>
                  </div>
                </div>
              </div>
            </AnimatedImage>
          </div>

          {/* Live Brand & Channel Telemetry Strip (Clean, unboxed typographic strip) */}
          <div className="grid grid-cols-2 gap-4 border-t border-white/10 bg-[#09090B]/80 px-5 py-3.5 text-xs sm:grid-cols-4 sm:px-8">
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-[#71717A]">Mall Domain &amp; Instagram</span>
              <span className="truncate font-mono font-semibold text-[#FAFAFA]">
                {liveDomain} · {liveInstagram}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-[#71717A]">Facebook Page Status</span>
              <div className="flex items-center gap-2 font-medium">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${liveFbConnected ? 'bg-emerald-400' : 'bg-zinc-500'}`}
                />
                <span className={liveFbConnected ? 'text-emerald-300' : 'text-[#A1A1AA]'}>
                  {liveFbConnected ? 'Connected' : 'Not linked yet'}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-[#71717A]">Syndication Reach (Owner Private)</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                  {channelControl?.activatedSocialsCount ?? selectedSocials.length}/7 Socials ·{' '}
                  {channelControl?.activatedMarketplacesCount ?? selectedMarketplaces.length}/5 Marketplaces
                </span>
                <span className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#D4AF37]">
                  <Lock className="h-2.5 w-2.5" />
                  <span>{boardToken ? 'Owner Unlocked' : 'Owner Only'}</span>
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-[#71717A]">Active Mall Businesses</span>
              <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">
                {vendors.length} Suites · {listings.length} Listings
              </span>
            </div>
          </div>

          {/* Market Hub Mall Legal Enclave Bar: Corruption-Free Zone, Global Data Protection & Criminal Anti-Hacking / Anti-Copying */}
          <div className="flex flex-col gap-3 border-t border-white/10 bg-[#09090B] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div className="min-w-0 space-y-0.5">
              <p className="font-mono text-[11px] font-semibold text-emerald-300">
                Corruption-Free Zone · Global Data Protection (Kenya DPA 2019 · GDPR · ISO 27001) · Worldwide IP Protected
              </p>
              <p className="text-xs text-[#A1A1AA]">
                All Market Hub Mall shops, 14 official flyers, orders, and media are legally sealed — hacking and unauthorized copying are enforced as serious criminal offenses.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpenLegal && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('data-protection')}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-[#111114] px-3 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/15 whitespace-nowrap shrink-0"
                  >
                    <Lock className="h-3 w-3" />
                    <span>Global Data Protection</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('copyright-ip')}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#111114] px-3 py-1.5 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
                  >
                    <Copyright className="h-3 w-3" />
                    <span>IP &amp; Anti-Copy Shield</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() =>
                  document.getElementById('mall-corruption-free-zone')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/10 px-3 py-1.5 text-[11px] font-semibold text-red-200 hover:bg-red-500/20 whitespace-nowrap shrink-0"
              >
                <Gavel className="h-3 w-3" />
                <span>Criminal Offense Charter</span>
              </button>
            </div>
          </div>

          {/* Expandable REAL BRAND CONNECTION Drawer */}
          {showBrandDrawer && (
            <form
              onSubmit={(e) => handleSaveBrand(e, false)}
              className="border-t border-[#D4AF37]/25 bg-[#16161B] p-5 sm:p-8 space-y-5"
            >
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#FAFAFA]">
                    Real Brand Connection · Logo, Domain, Facebook Page &amp; Instagram
                  </h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Plug in your real SMARTFORX logo, domain, Facebook Page URL, and Instagram handle—live previews and generated Mall links update instantly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBrandDrawer(false)}
                  className="self-start rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  Close
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="mall-brand-name" className="block text-xs font-medium text-[#A1A1AA]">
                    Mall / Business Centre Title
                  </label>
                  <input
                    id="mall-brand-name"
                    type="text"
                    value={brandMallName}
                    onChange={(e) => setBrandMallName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="mall-domain-input" className="block text-xs font-medium text-[#A1A1AA]">
                    Real Domain (Editable)
                  </label>
                  <input
                    id="mall-domain-input"
                    type="text"
                    value={brandDomain}
                    onChange={(e) => setBrandDomain(e.target.value)}
                    placeholder="smartforxintelligent.com"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0E1220] px-3 py-2 font-mono text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="mall-fb-input" className="block text-xs font-medium text-[#A1A1AA]">
                      Facebook Page URL
                    </label>
                    <span className="inline-flex items-center gap-1.5 text-[11px]">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${liveFbConnected ? 'bg-emerald-400' : 'bg-zinc-600'}`}
                      />
                      <span className={liveFbConnected ? 'text-emerald-300 font-semibold' : 'text-[#71717A]'}>
                        {liveFbConnected ? 'Connected' : 'Pending URL'}
                      </span>
                    </span>
                  </div>
                  <input
                    id="mall-fb-input"
                    type="url"
                    value={brandFacebookUrl}
                    onChange={(e) => setBrandFacebookUrl(e.target.value)}
                    placeholder="https://facebook.com/smartforx"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="mall-ig-input" className="block text-xs font-medium text-[#A1A1AA]">
                    Instagram Handle (@)
                  </label>
                  <input
                    id="mall-ig-input"
                    type="text"
                    value={brandInstagram}
                    onChange={(e) => setBrandInstagram(e.target.value)}
                    placeholder="@smartforx"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/20 bg-[#09090B] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>Upload SMARTFORX Logo</span>
                  </button>
                  {brandLogoDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setBrandLogoDataUrl(null);
                        handleSaveBrand(undefined, true);
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-[#A1A1AA] hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove Logo</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingBrand || !boardToken}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
                  >
                    {savingBrand ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    <span>
                      {savingBrand
                        ? 'Saving Brand Connections...'
                        : boardToken
                          ? 'Save Real Brand Connections'
                          : 'Locked to Verified Owner'}
                    </span>
                  </button>
                </div>
              </div>

              {brandNotice && (
                <p className="rounded-lg border border-[#D4AF37]/30 bg-[#09090B] px-3.5 py-2.5 text-xs text-[#FAFAFA]">
                  {brandNotice}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Business Centre Navigation Segmented Tabs */}
        <div ref={tabsRef} className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#111114] p-1.5">
            <button
              type="button"
              onClick={() => handleStepMallTab(-1)}
              aria-label="Previous Mall section"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-white/10 bg-[#09090B] px-2.5 py-2 text-xs font-medium text-[#D4AF37] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            {(
              [
                { id: 'create', label: 'Create & Share Post (7 Socials + 5 Marketplaces)', icon: Share2 },
                { id: 'storefront', label: `Mall Storefront (${listings.length})`, icon: ShoppingBag },
                { id: 'flyers', label: `14 Mall Flyers (${flyers.filter((f) => f.published !== false).length})`, icon: Sparkles },
                { id: 'gaming-zone', label: 'Gaming Zone & Casino (Live + Offline)', icon: Gamepad2 },
                { id: 'business-centre', label: `Business Centre (${vendors.length} Suites · ${orders.length} Orders)`, icon: Building2 },
                { id: 'activity', label: `Activity & Sync Log (${activities.length})`, icon: Layers },
              ] as { id: MallViewTab; label: string; icon: typeof Share2 }[]
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleStepMallTab(1)}
              aria-label="Next Mall section"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-white/10 bg-[#09090B] px-2.5 py-2 text-xs font-medium text-[#D4AF37] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* TAB 1: CREATE ONCE -> 7 SOCIALS + 5 MARKETPLACES + LIVE PREVIEW */}
        {activeTab === 'create' && (
          <div className="mt-6 space-y-6">
            {/* Private Owner-Only 7 Socials & 5 Marketplaces Activation Vault */}
            <div className="rounded-xl border border-[#D4AF37]/35 bg-[#111114] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Private Owner Channel Activation Vault · Strictly Owner Only</span>
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-[#FAFAFA] sm:text-lg">
                    7 Social Platforms &amp; 5 Marketplace Sync Channels (
                    {channelControl?.activatedSocialsCount ?? 0}/7 Socials ·{' '}
                    {channelControl?.activatedMarketplacesCount ?? 0}/5 Marketplaces Active)
                  </h3>
                  <p className="mt-0.5 text-xs text-[#A1A1AA]">
                    {boardToken
                      ? 'Only your signed-in Owner session can view private handles/links or activate and pause these 12 commercial distribution channels.'
                      : 'All 7 social links and 5 marketplace sync channels are locked and hidden in Owner-only standby. Sign in to Private Live Activity to activate them.'}
                  </p>
                </div>

                {!boardToken ? (
                  <span className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4AF37]/30 bg-[#09090B] px-3.5 py-2 text-xs font-semibold text-[#D4AF37] whitespace-nowrap shrink-0">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Protected Mode</span>
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={savingChannelControl}
                      onClick={() =>
                        handleUpdateChannelControl({
                          activateAllSocials: (channelControl?.activatedSocialsCount ?? 0) < 7,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#09090B] px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-50"
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>
                        {(channelControl?.activatedSocialsCount ?? 0) < 7 ? 'Activate All 7 Socials' : 'Pause All 7 Socials'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={savingChannelControl}
                      onClick={() =>
                        handleUpdateChannelControl({
                          activateAllMarketplaces: (channelControl?.activatedMarketplacesCount ?? 0) < 5,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-[#09090B] px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>
                        {(channelControl?.activatedMarketplacesCount ?? 0) < 5
                          ? 'Activate All 5 Marketplaces'
                          : 'Pause All 5 Marketplaces'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {channelControlNotice && (
                <p
                  className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                    channelControlNotice.type === 'success'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/40 bg-red-500/10 text-red-200'
                  }`}
                >
                  {channelControlNotice.text}
                </p>
              )}

              <div className="grid gap-4 lg:grid-cols-12">
                {/* 7 Social Platform Logos & Private Activation */}
                <div className="space-y-2.5 lg:col-span-7">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                    7 Social Platforms
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {SOCIAL_CHANNELS.map((ch) => {
                      const rule = channelControl?.socials[ch.id];
                      const active = Boolean(rule?.activated);
                      const isEditingLink =
                        editingPrivateChannel?.kind === 'social' && editingPrivateChannel.id === ch.id;
                      return (
                        <div
                          key={ch.id}
                          className={`rounded-lg border p-2.5 transition-colors ${
                            active ? 'border-[#D4AF37]/60 bg-[#09090B]' : 'border-white/10 bg-[#09090B]/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <SocialChannelLogo id={ch.id} size={26} className="shrink-0" />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#FAFAFA]">{ch.label}</p>
                                <p className="truncate font-mono text-[10px] text-[#71717A]">
                                  {boardToken
                                    ? rule?.handle || rule?.privateUrl || 'Private link protected'
                                    : active
                                      ? 'Owner Active'
                                      : 'Locked · Private'}
                                </p>
                              </div>
                            </div>

                            {boardToken ? (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingLink) {
                                      setEditingPrivateChannel(null);
                                    } else {
                                      setEditingPrivateChannel({ kind: 'social', id: ch.id });
                                      setChannelDraftUrl(rule?.privateUrl || '');
                                      setChannelDraftHandle(rule?.handle || '');
                                    }
                                  }}
                                  className="rounded border border-white/15 px-2 py-1 text-[10px] text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA]"
                                >
                                  Link
                                </button>
                                <button
                                  type="button"
                                  disabled={savingChannelControl}
                                  onClick={() =>
                                    handleUpdateChannelControl({
                                      socials: { [ch.id]: { activated: !active } },
                                    })
                                  }
                                  className={`rounded px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                                    active
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                      : 'bg-white/5 text-[#A1A1AA] border border-white/15 hover:text-[#FAFAFA]'
                                  }`}
                                >
                                  {active ? 'ACTIVE' : 'PAUSED'}
                                </button>
                              </div>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] shrink-0 ${
                                  active
                                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                                    : 'border-white/10 bg-white/5 text-[#71717A]'
                                }`}
                              >
                                <Lock className="h-2.5 w-2.5" />
                                <span>{active ? 'Active' : 'Locked'}</span>
                              </span>
                            )}
                          </div>

                          {boardToken && isEditingLink && (
                            <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">
                              <input
                                type="url"
                                value={channelDraftUrl}
                                onChange={(e) => setChannelDraftUrl(e.target.value)}
                                placeholder={`https://... private ${ch.label} URL`}
                                className="w-full rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 text-[11px] text-[#FAFAFA]"
                              />
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={channelDraftHandle}
                                  onChange={(e) => setChannelDraftHandle(e.target.value)}
                                  placeholder="Private @handle"
                                  className="flex-1 rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 text-[11px] text-[#FAFAFA]"
                                />
                                <button
                                  type="button"
                                  disabled={savingChannelControl}
                                  onClick={() =>
                                    handleUpdateChannelControl({
                                      socials: {
                                        [ch.id]: {
                                          privateUrl: channelDraftUrl,
                                          handle: channelDraftHandle,
                                        },
                                      },
                                    })
                                  }
                                  className="rounded bg-[#D4AF37] px-3 py-1 text-[11px] font-semibold text-[#09090B]"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 5 Marketplace Sync Logos & Private Activation */}
                <div className="space-y-2.5 lg:col-span-5">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                    5 Marketplace Sync Channels
                  </p>
                  <div className="space-y-2">
                    {MARKETPLACE_CHANNELS.map((mp) => {
                      const rule = channelControl?.marketplaces[mp.id];
                      const active = Boolean(rule?.activated);
                      const isEditingLink =
                        editingPrivateChannel?.kind === 'marketplace' && editingPrivateChannel.id === mp.id;
                      return (
                        <div
                          key={mp.id}
                          className={`rounded-lg border p-2.5 transition-colors ${
                            active ? 'border-emerald-500/45 bg-[#09090B]' : 'border-white/10 bg-[#09090B]/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <MarketplaceChannelLogo id={mp.id} size={26} className="shrink-0" />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#FAFAFA]">{mp.label}</p>
                                <p className="truncate font-mono text-[10px] text-[#71717A]">
                                  {boardToken
                                    ? rule?.handle || rule?.privateUrl || mp.region
                                    : active
                                      ? 'Owner Active'
                                      : 'Locked · Private'}
                                </p>
                              </div>
                            </div>

                            {boardToken ? (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingLink) {
                                      setEditingPrivateChannel(null);
                                    } else {
                                      setEditingPrivateChannel({ kind: 'marketplace', id: mp.id });
                                      setChannelDraftUrl(rule?.privateUrl || '');
                                      setChannelDraftHandle(rule?.handle || '');
                                    }
                                  }}
                                  className="rounded border border-white/15 px-2 py-1 text-[10px] text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA]"
                                >
                                  Link
                                </button>
                                <button
                                  type="button"
                                  disabled={savingChannelControl}
                                  onClick={() =>
                                    handleUpdateChannelControl({
                                      marketplaces: { [mp.id]: { activated: !active } },
                                    })
                                  }
                                  className={`rounded px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                                    active
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                      : 'bg-white/5 text-[#A1A1AA] border border-white/15 hover:text-[#FAFAFA]'
                                  }`}
                                >
                                  {active ? 'ACTIVE' : 'PAUSED'}
                                </button>
                              </div>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] shrink-0 ${
                                  active
                                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                                    : 'border-white/10 bg-white/5 text-[#71717A]'
                                }`}
                              >
                                <Lock className="h-2.5 w-2.5" />
                                <span>{active ? 'Active' : 'Locked'}</span>
                              </span>
                            )}
                          </div>

                          {boardToken && isEditingLink && (
                            <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">
                              <input
                                type="url"
                                value={channelDraftUrl}
                                onChange={(e) => setChannelDraftUrl(e.target.value)}
                                placeholder={`https://... private ${mp.label} store URL`}
                                className="w-full rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 text-[11px] text-[#FAFAFA]"
                              />
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={channelDraftHandle}
                                  onChange={(e) => setChannelDraftHandle(e.target.value)}
                                  placeholder="Private store ID / handle"
                                  className="flex-1 rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 text-[11px] text-[#FAFAFA]"
                                />
                                <button
                                  type="button"
                                  disabled={savingChannelControl}
                                  onClick={() =>
                                    handleUpdateChannelControl({
                                      marketplaces: {
                                        [mp.id]: {
                                          privateUrl: channelDraftUrl,
                                          handle: channelDraftHandle,
                                        },
                                      },
                                    })
                                  }
                                  className="rounded bg-[#D4AF37] px-3 py-1 text-[11px] font-semibold text-[#09090B]"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left: Composer & Sync Controls */}
              <div className="space-y-6 rounded-xl border border-white/10 bg-[#111114] p-5 sm:p-7 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
                      Create Once · Link Everywhere
                    </h3>
                    <p className="text-xs text-[#A1A1AA]">
                      Publish one product or business offer across your Owner-activated 7 social networks and 5 marketplaces with instant inventory &amp; price sync.
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#D4AF37]">OMNI CORE SYNC</span>
                </div>

              {/* Product Details */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="mall-post-title" className="block text-xs font-medium text-[#A1A1AA]">
                    Product or Business Offer Title
                  </label>
                  <input
                    id="mall-post-title"
                    type="text"
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="e.g. Executive Smart Titanium Watch"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="mall-post-desc" className="block text-xs font-medium text-[#A1A1AA]">
                      Description &amp; Offer Terms
                    </label>
                    <button
                      type="button"
                      onClick={handleOmniWriteCopy}
                      disabled={writingCopy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 bg-[#09090B] px-2.5 py-1 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-60"
                    >
                      {writingCopy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
                      <span>{writingCopy ? 'Writing Copy...' : 'OMNI AI Write Copy + Tags'}</span>
                    </button>
                  </div>
                  <textarea
                    id="mall-post-desc"
                    rows={3}
                    value={postDesc}
                    onChange={(e) => setPostDesc(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="mall-post-price" className="block text-xs font-medium text-[#A1A1AA]">
                    Price &amp; Currency
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="mall-post-price"
                      type="number"
                      min={1}
                      step="any"
                      value={postPrice}
                      onChange={(e) => setPostPrice(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
                    />
                    <select
                      aria-label="Currency"
                      value={postCurrency}
                      onChange={(e) => setPostCurrency(e.target.value as CurrencyCode)}
                      className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs font-semibold text-[#D4AF37] focus:border-[#D4AF37] focus:outline-none"
                    >
                      <option value="USD">USD</option>
                      <option value="KES">KES</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="mall-post-stock" className="block text-xs font-medium text-[#A1A1AA]">
                    Available Stock Quantity
                  </label>
                  <input
                    id="mall-post-stock"
                    type="number"
                    min={0}
                    value={postStock}
                    onChange={(e) => setPostStock(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="mall-post-wing" className="block text-xs font-medium text-[#A1A1AA]">
                    Mall Pavilion / Category Wing
                  </label>
                  <select
                    id="mall-post-wing"
                    value={postWing}
                    onChange={(e) => setPostWing(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  >
                    {MALL_WINGS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="mall-post-vendor" className="block text-xs font-medium text-[#A1A1AA]">
                    Vendor / Business Suite Name
                  </label>
                  <input
                    id="mall-post-vendor"
                    type="text"
                    value={postVendor}
                    onChange={(e) => setPostVendor(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              {/* Product Image Upload + Starter Visual Picker */}
              <div className="space-y-3 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#A1A1AA]">Product / Campaign Image</span>
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={productImgInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleProductFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => productImgInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>Upload Product Photo</span>
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-wrap gap-2">
                    {STARTER_PRODUCT_IMAGES.map((sample) => (
                      <button
                        key={sample.label}
                        type="button"
                        onClick={() => {
                          setPostImageUrl(sample.url);
                          setPostWing(sample.wing);
                        }}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                          postImageUrl === sample.url
                            ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                            : 'border-white/15 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                        }`}
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={customImageUrlInput}
                      onChange={(e) => setCustomImageUrlInput(e.target.value)}
                      placeholder="Or paste https:// product image URL"
                      className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const safe = sanitizeImageSrc(customImageUrlInput, '');
                        if (safe) {
                          setPostImageUrl(safe);
                          setComposerError(null);
                        } else {
                          setComposerError('Please enter a valid https:// image URL or upload an image file.');
                        }
                      }}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] whitespace-nowrap"
                    >
                      Use URL
                    </button>
                  </div>
                </div>
              </div>

              {/* OMNI CORE Hashtags */}
              <div className="space-y-2.5 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#D4AF37]">
                    <Hash className="h-3.5 w-3.5" />
                    <span>Powered by OMNI CORE · Auto-Hashtags</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyToClipboard('tags-only', postHashtags.join(' '))}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                    >
                      {copiedKey === 'tags-only' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3 text-[#D4AF37]" />}
                      <span>{copiedKey === 'tags-only' ? 'Copied' : 'Copy Tags'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOmniHashtags}
                      disabled={generatingTags}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-60"
                    >
                      {generatingTags ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      <span>{generatingTags ? 'Generating...' : 'Auto-Generate Hashtags'}</span>
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  aria-label="Editable Hashtags"
                  value={postHashtags.join(' ')}
                  onChange={(e) =>
                    setPostHashtags(
                      e.target.value
                        .split(/\s+/)
                        .map((t) => t.trim())
                        .filter(Boolean)
                        .map((t) => (t.startsWith('#') ? t : `#${t}`)),
                    )
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-[#D4AF37] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {/* 7 Social Toggles with Brand Logos */}
              <div className="space-y-2.5 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#FAFAFA]">
                    Link Everywhere · 7 Social Platforms ({selectedSocials.length}/7 ON)
                  </span>
                  {boardToken && (
                    <button
                      type="button"
                      onClick={() => {
                        const activatedIds = SOCIAL_CHANNELS.filter((c) => isSocialActivated(c.id)).map((c) => c.id);
                        if (activatedIds.length === 0) {
                          setComposerError('Activate at least one social channel in the Private Owner Activation Vault above.');
                          return;
                        }
                        setSelectedSocials(
                          selectedSocials.length === activatedIds.length ? [] : activatedIds,
                        );
                      }}
                      className="text-xs font-medium text-[#D4AF37] hover:underline"
                    >
                      {selectedSocials.length > 0 ? 'Clear Active' : 'Select Owner-Active'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SOCIAL_CHANNELS.map((channel) => {
                    const activated = isSocialActivated(channel.id);
                    const isOn = activated && selectedSocials.includes(channel.id);
                    return (
                      <button
                        key={channel.id}
                        type="button"
                        onClick={() => toggleSocial(channel.id)}
                        title={activated ? channel.label : `${channel.label} (Owner Locked)`}
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                          isOn
                            ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAFAFA]'
                            : activated
                              ? 'border-white/15 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                              : 'border-white/10 bg-[#09090B]/60 text-[#71717A] opacity-80'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <SocialChannelLogo id={channel.id} size={20} className="shrink-0" />
                          <span className="truncate font-medium">{channel.label}</span>
                        </div>
                        <span
                          className={`font-mono text-[10px] font-semibold shrink-0 ${
                            isOn ? 'text-[#D4AF37]' : activated ? 'text-[#71717A]' : 'text-amber-300/80'
                          }`}
                        >
                          {isOn ? 'ON' : activated ? 'OFF' : 'LOCK'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5 Marketplace Sync Toggles with Brand Logos */}
              <div className="space-y-3 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#FAFAFA]">
                    Marketplace Sync · 5 Channels ({selectedMarketplaces.length}/5 ON)
                  </span>
                  <button
                    type="button"
                    onClick={() => setAutoSyncInventoryPrice((prev) => !prev)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                      autoSyncInventoryPrice
                        ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-300'
                        : 'border-white/15 bg-[#09090B] text-[#A1A1AA]'
                    }`}
                  >
                    <PackageCheck className="h-3.5 w-3.5" />
                    <span>Auto Sync Inventory + Price: {autoSyncInventoryPrice ? 'ON' : 'OFF'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {MARKETPLACE_CHANNELS.map((mp) => {
                    const activated = isMarketplaceActivated(mp.id);
                    const isOn = activated && selectedMarketplaces.includes(mp.id);
                    return (
                      <button
                        key={mp.id}
                        type="button"
                        onClick={() => toggleMarketplace(mp.id)}
                        title={activated ? mp.label : `${mp.label} (Owner Locked)`}
                        className={`flex min-h-[46px] items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                          isOn
                            ? 'border-[#D4AF37]/80 bg-[#D4AF37]/10 text-[#FAFAFA]'
                            : activated
                              ? 'border-white/15 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                              : 'border-white/10 bg-[#09090B]/60 text-[#71717A] opacity-80'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <MarketplaceChannelLogo id={mp.id} size={20} className="shrink-0" />
                          <span className="truncate font-medium">{mp.label}</span>
                        </div>
                        <span
                          className={`font-mono text-[10px] font-semibold shrink-0 ${
                            isOn ? 'text-emerald-300' : activated ? 'text-[#71717A]' : 'text-amber-300/80'
                          }`}
                        >
                          {isOn ? 'SYNC' : activated ? 'OFF' : 'LOCK'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons: Generate Post Link + Share to All */}
              <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={handleGeneratePostLink}
                  disabled={publishingPost}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4AF37] bg-[#09090B] px-5 py-2.5 text-xs font-semibold text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-60 whitespace-nowrap"
                >
                  {publishingPost ? <Loader2 className="h-4 w-4 animate-spin" /> : !boardToken ? <Lock className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                  <span>
                    {publishingPost
                      ? 'Generating Link...'
                      : !boardToken
                        ? 'Owner Only · Generate Post Link'
                        : 'Generate Post Link'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleShareToAll}
                  disabled={sharingAll || publishingPost}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
                >
                  {sharingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : !boardToken ? <Lock className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                  <span>
                    {sharingAll
                      ? 'Broadcasting...'
                      : !boardToken
                        ? 'Owner Sign-In to Broadcast'
                        : `Share to All (${selectedSocials.length} Socials + ${selectedMarketplaces.length} Marketplaces)`}
                  </span>
                </button>
              </div>

              {composerError && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                  <span>{composerError}</span>
                </div>
              )}

              {composerFeedback && (
                <div className="space-y-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-100">
                  <p className="font-medium">{composerFeedback}</p>
                  {generatedListing && (
                    <div className="space-y-2.5 border-t border-emerald-500/25 pt-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#09090B] px-3 py-2">
                        <span className="font-mono text-xs font-semibold text-[#D4AF37]">
                          https://{liveDomain}/market/{generatedListing.slug}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard(
                                'link-only',
                                `https://${liveDomain}/market/${generatedListing.slug}`,
                              )
                            }
                            className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-[11px] text-[#FAFAFA] hover:border-[#D4AF37]"
                          >
                            {copiedKey === 'link-only' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedKey === 'link-only' ? 'Copied' : 'Copy Link'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveListingModal(generatedListing)}
                            className="inline-flex items-center gap-1 rounded bg-[#D4AF37] px-2.5 py-1 text-[11px] font-semibold text-[#09090B]"
                          >
                            <span>Open Mall Card</span>
                          </button>
                        </div>
                      </div>

                      {/* 1-Click Real Social Launch Strip (Owner & Activated Channels Only, Brand Logos) */}
                      {boardToken && generatedListing.socialChannels.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {generatedListing.socialChannels
                            .filter((ch) => isSocialActivated(ch))
                            .map((ch) => {
                              const meta = SOCIAL_CHANNELS.find((s) => s.id === ch);
                              const customRule = channelControl?.socials[ch]?.privateUrl;
                              const targetHref =
                                safeExternalLink(customRule || '') ||
                                safeExternalLink(buildChannelIntentHref(ch, generatedListing.slug));
                              if (!targetHref) return null;
                              return (
                                <a
                                  key={ch}
                                  href={targetHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#09090B] px-2.5 py-1 text-[11px] font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                                >
                                  <SocialChannelLogo id={ch} size={16} />
                                  <span>{meta?.label || ch}</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Live Multi-Platform Preview */}
            <div className="space-y-5 rounded-xl border border-white/10 bg-[#111114] p-5 sm:p-7 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">Preview Live</h3>
                  <p className="text-xs text-[#A1A1AA]">
                    See how your post renders with your logo and Owner-activated social &amp; marketplace channels.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] p-1">
                  <button
                    type="button"
                    onClick={() => handleStepPreviewTarget(-1)}
                    aria-label="Previous channel preview"
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#FAFAFA] hover:text-[#D4AF37]"
                  >
                    <ChevronLeft className="h-3 w-3" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepPreviewTarget(1)}
                    aria-label="Next channel preview"
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#FAFAFA] hover:text-[#D4AF37]"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Platform Logo Selector */}
              <div className="flex flex-wrap gap-1.5 rounded-lg border border-white/10 bg-[#09090B] p-1.5">
                {SOCIAL_CHANNELS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setPreviewTarget(ch.id)}
                    title={ch.label}
                    aria-label={`Preview ${ch.label}`}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      previewTarget === ch.id
                        ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                        : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    <SocialChannelLogo id={ch.id} size={16} />
                    <span>{ch.shortLabel}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPreviewTarget('marketplaces')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    previewTarget === 'marketplaces'
                      ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <span className="flex -space-x-1">
                    {MARKETPLACE_CHANNELS.slice(0, 3).map((m) => (
                      <MarketplaceChannelLogo key={m.id} id={m.id} size={14} />
                    ))}
                  </span>
                  <span>5 Markets</span>
                </button>
              </div>

              {previewTarget === 'marketplaces' ? (
                <div className="space-y-3 rounded-xl border border-white/10 bg-[#09090B] p-5">
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-xs font-semibold text-[#D4AF37]">
                      MARKETPLACE AUTO-SYNC FEED
                    </p>
                    <span className="text-[11px] font-medium text-emerald-300">
                      {autoSyncInventoryPrice ? 'Inventory + Price Synced' : 'Manual Mode'}
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A1AA]">
                    {previewHeadline} · {formattedPostPrice} · {postStock} units ready
                  </p>
                  <div className="divide-y divide-white/10 border-t border-white/10">
                    {MARKETPLACE_CHANNELS.map((mp) => {
                      const active = isMarketplaceActivated(mp.id) && selectedMarketplaces.includes(mp.id);
                      const ownerUnlocked = isMarketplaceActivated(mp.id);
                      return (
                        <div key={mp.id} className="flex items-center justify-between py-2.5 text-xs">
                          <div className="flex items-center gap-2.5">
                            <MarketplaceChannelLogo id={mp.id} size={22} className="shrink-0" />
                            <div>
                              <p className="font-semibold text-[#FAFAFA]">{mp.label}</p>
                              <p className="text-[11px] text-[#71717A]">{mp.region}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p
                              className={`font-mono text-[11px] font-semibold ${
                                active
                                  ? 'text-emerald-300'
                                  : ownerUnlocked
                                    ? 'text-[#71717A]'
                                    : 'text-amber-300'
                              }`}
                            >
                              {active ? (autoSyncInventoryPrice ? 'AUTO SYNCED' : 'LISTED') : ownerUnlocked ? 'PAUSED' : 'OWNER LOCKED'}
                            </p>
                            <p className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                              {active ? `${postStock} qty · ${postCurrency} ${postPrice}` : '—'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Authentic Social Card Preview */
                <div className="overflow-hidden rounded-xl border border-white/15 bg-[#09090B]">
                  {/* Social Header */}
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#D4AF37]/60 bg-[#111114]">
                        {brandLogoDataUrl ? (
                          <img
                            src={sanitizeImageSrc(brandLogoDataUrl, ASSETS.mallProductWatch)}
                            alt="Brand preview avatar"
                            draggable={false}
                            referrerPolicy="no-referrer"
                            className="pointer-events-none h-full w-full select-none object-cover"
                          />
                        ) : (
                          <SmartforxLogo size={24} tone="gold" decorative />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#FAFAFA]">
                          {previewTarget === 'instagram'
                            ? boardToken ? liveInstagram : '@smartforx'
                            : previewTarget === 'facebook' && liveFbConnected
                            ? `${brandMallName} · Facebook Page`
                            : brandMallName}
                        </p>
                        <p className="flex items-center gap-1.5 truncate font-mono text-[10px] text-[#A1A1AA]">
                          <SocialChannelLogo id={previewTarget} size={14} />
                          <span>{SOCIAL_CHANNELS.find((s) => s.id === previewTarget)?.label} · {postWing}</span>
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#D4AF37] shrink-0">
                      {postCurrency === 'KES' ? `KSh ${Number(postPrice || 0).toLocaleString()}` : `$${postPrice || '0'}`}
                    </span>
                  </div>

                  {/* Product Visual */}
                  <AnimatedImage
                    src={sanitizeImageSrc(postImageUrl, ASSETS.mallProductWatch)}
                    alt={previewHeadline}
                    variant="kenBurns"
                    overlayMode="specular"
                    containerClassName="aspect-[4/3] w-full bg-[#16161B]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/85 via-transparent to-transparent"
                    />
                    <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#D4AF37]">
                        {liveDomain}/market/{generatedListing?.slug || 'NEW'}
                      </span>
                      <span className="font-mono text-[11px] text-[#FAFAFA] tabular-nums">
                        {postStock} in stock
                      </span>
                    </div>
                  </AnimatedImage>

                  {/* Social Body */}
                  <div className="space-y-2.5 p-4">
                    <h4 className="font-display text-sm font-semibold text-[#FAFAFA]">{previewHeadline}</h4>
                    <p className="whitespace-pre-line text-xs leading-relaxed text-[#D4D4D8]">{previewCaption}</p>
                    <div className="flex items-center justify-between border-t border-white/10 pt-3">
                      <button
                        type="button"
                        onClick={() => copyToClipboard('preview-copy', `${previewHeadline}\n${previewCaption}`)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37] hover:underline"
                      >
                        {copiedKey === 'preview-copy' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedKey === 'preview-copy' ? 'Copied Preview Text' : 'Copy Post Text'}</span>
                      </button>
                      <a
                        href={localRuntimePreviewUrl}
                        onClick={(e) => {
                          e.preventDefault();
                          const targetModal = generatedListing ?? listings[0] ?? null;
                          if (targetModal) {
                            setActiveListingModal(targetModal);
                            setOrderResult(null);
                          } else {
                            setActiveTab('storefront');
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                      >
                        <span>Inspect Mall Link</span>
                        <ArrowRight className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
            </div>
          </div>
        )}

        {/* TAB 2: MALL STOREFRONT & MARKETPLACE INVENTORY SYNC */}
        {activeTab === 'storefront' && (
          <div className="mt-6 space-y-6">
            {/* Flagship Showroom Pavilion Showcase + 26-Wing Interactive Animated Concourse */}
            {(() => {
              const activeShowroom =
                SHOWROOM_WINGS.find((w) => w.wing === storeWingFilter) ?? SHOWROOM_WINGS[0];
              const featuredImage =
                storeWingFilter === 'All Wings' ? ASSETS.mallNightGala : activeShowroom.image;
              const visibleWings =
                wingGroupFilter === 'all'
                  ? SHOWROOM_WINGS
                  : SHOWROOM_WINGS.filter((w) => w.group === wingGroupFilter);
              return (
                <div className="space-y-4">
                  <div className="grid overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#14192B] lg:grid-cols-12">
                    <div className="lg:col-span-5">
                      <AnimatedImage
                        src={featuredImage}
                        alt={`SMARTFORX Market Hub Mall — ${storeWingFilter === 'All Wings' ? 'Vibrant Grand Atrium & All 26 Wings' : activeShowroom.wing}`}
                        variant={storeWingFilter === 'All Wings' ? 'auroraDrift' : activeShowroom.variant}
                        overlayMode="specular"
                        showMotionToggle
                        containerClassName="aspect-[16/9] h-full min-h-[240px] w-full"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1220]/70 via-transparent to-transparent"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-5">
                          <p className="font-mono text-[11px] font-semibold text-amber-300">
                            {storeWingFilter === 'All Wings' ? 'Grand Luminous Atrium · 26 Vibrant Mall Wings' : activeShowroom.wing}
                          </p>
                          <p className="mt-1 font-display text-base font-bold text-white">
                            {storeWingFilter === 'All Wings' ? 'Supermarkets, Fashion, Tech, Hotels, Banks, Forex, Cinemas & Casino' : activeShowroom.title}
                          </p>
                        </div>
                      </AnimatedImage>
                    </div>
                    <div className="flex flex-col justify-between gap-4 p-6 lg:col-span-7">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-mono text-xs font-semibold text-sky-300">
                            Interactive 26-Wing Explorer · {listings.length} Live Products &amp; Venues
                          </p>
                          {boardToken && storeWingFilter !== 'All Wings' && (
                            <button
                              type="button"
                              disabled={togglingWing === storeWingFilter}
                              onClick={() => handleToggleWingSpotlight(storeWingFilter)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                featuredWings.includes(storeWingFilter)
                                  ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                                  : 'border-white/20 bg-[#0E1220] text-[#E4E4D7] hover:border-amber-400'
                              }`}
                            >
                              <Star className="h-3 w-3" />
                              <span>
                                {featuredWings.includes(storeWingFilter) ? 'Owner Spotlight ON' : 'Spotlight Wing'}
                              </span>
                            </button>
                          )}
                        </div>
                        <h3 className="mt-1 font-display text-xl font-bold text-white">
                          Explore All Mall Wings, Luxury Shops, Plazas &amp; Dining
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                          {activeShowroom.highlight} Filter by category group or click any wing card below.
                        </p>
                      </div>

                      {/* Category Group Tabs */}
                      <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
                        {WING_GROUP_OPTIONS.map((grp) => {
                          const isGrpActive = wingGroupFilter === grp.id;
                          return (
                            <button
                              key={grp.id}
                              type="button"
                              onClick={() => setWingGroupFilter(grp.id)}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                isGrpActive
                                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                                  : `${grp.accent} bg-[#0E1220]/90 hover:bg-white/10`
                              }`}
                            >
                              {grp.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                        <button
                          type="button"
                          onClick={() => setStoreWingFilter('All Wings')}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            storeWingFilter === 'All Wings'
                              ? 'border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#09090B]'
                              : 'border-white/15 bg-[#0E1220] text-slate-200 hover:text-white'
                          }`}
                        >
                          All Wings ({listings.length})
                        </button>
                        {visibleWings.map((w) => {
                          const count = listings.filter((item) => item.wing === w.wing).length;
                          const isFeatured = featuredWings.includes(w.wing);
                          return (
                            <button
                              key={w.wing}
                              type="button"
                              onClick={() => setStoreWingFilter(w.wing)}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                                storeWingFilter === w.wing
                                  ? 'border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#09090B]'
                                  : isFeatured
                                    ? 'border-amber-400/40 bg-[#0E1220] text-amber-200 hover:border-amber-300'
                                    : 'border-white/15 bg-[#0E1220] text-slate-200 hover:border-sky-400 hover:text-white'
                              }`}
                            >
                              {isFeatured ? '★ ' : ''}
                              {w.wing} ({count})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Vibrant Animated Wing Showcase Cards */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {visibleWings.map((w) => {
                      const isActive = storeWingFilter === w.wing;
                      const skuCount = listings.filter((item) => item.wing === w.wing).length;
                      const isSpotlight = featuredWings.includes(w.wing);
                      return (
                        <button
                          key={`card-${w.wing}`}
                          type="button"
                          onClick={() => {
                            if (w.wing === 'Gaming Zone & Casino') {
                              setGamingFloorHint((prev) => ({ floor: 'casino', seq: prev.seq + 1 }));
                              setActiveTab('gaming-zone');
                              tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              return;
                            }
                            setStoreWingFilter(isActive ? 'All Wings' : w.wing);
                          }}
                          className={`group overflow-hidden rounded-xl border text-left transition-all ${
                            isActive
                              ? 'border-[#D4AF37] bg-[#D4AF37]/15 ring-1 ring-[#D4AF37]/60'
                              : 'border-white/15 bg-[#14192B] hover:border-sky-400/60'
                          }`}
                        >
                          <AnimatedImage
                            src={w.image}
                            alt={w.wing}
                            loading="lazy"
                            variant={w.variant}
                            overlayMode="specular"
                            containerClassName="aspect-[4/3] w-full border-b border-white/10"
                          />
                          <div className="p-2.5">
                            <p className={`truncate text-[11px] font-semibold ${isActive ? 'text-[#D4AF37]' : w.accentColor}`}>
                              {isSpotlight ? '★ ' : ''}
                              {w.wing}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] text-slate-300 tabular-nums">
                              {skuCount} active item{skuCount === 1 ? '' : 's'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#111114] p-5 sm:flex-row sm:items-center">
              <div className="relative flex-1 max-w-md">
                <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2">
                  <AnimatedSearchIcon size="sm" active={storeSearch.trim().length > 0} />
                </span>
                <input
                  type="text"
                  value={storeSearch}
                  onChange={(e) => setStoreSearch(e.target.value)}
                  placeholder="Search Mall products, suites, or codes (e.g. SFX-2401)..."
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2.5 pl-10 pr-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filter by Mall Wing"
                  value={storeWingFilter}
                  onChange={(e) => setStoreWingFilter(e.target.value)}
                  className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="All Wings">All Mall Wings</option>
                  {MALL_WINGS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Select Market Hub Mall display currency"
                  value={displayCurrency}
                  onChange={(e) => setGlobalDisplayCurrency(e.target.value, 'market-mall')}
                  className="rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 text-xs font-semibold text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {ALL_WORLD_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setBagResult(null);
                    setBagDrawerOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0 tabular-nums"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>
                    Bag ({bagTotalCount})
                    {bagTotalCount > 0 ? ` · ${formatUsdInCurrency(bagTotalUsd, displayCurrency)}` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleExportCatalogCsv}
                  disabled={filteredListings.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#09090B] px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-40 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Catalog CSV</span>
                </button>
              </div>
            </div>

            {storeSyncNotice && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs ${
                  storeSyncNotice.type === 'success'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-red-500/40 bg-red-500/10 text-red-200'
                }`}
              >
                <span>{storeSyncNotice.text}</span>
              </div>
            )}

            {loadingOverview ? (
              <div className="rounded-xl border border-white/10 bg-[#111114] p-12 text-center font-mono text-xs text-[#D4AF37]">
                Loading SMARTFORX INTELLIGENT MARKET HUB MALL catalog...
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#111114] p-10 text-center text-sm text-[#A1A1AA]">
                No Mall listings match that filter. Create a new listing in the Create &amp; Share Post tab!
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredListings.map((item, idx) => {
                  const isEditing = editingListingId === item.id;
                  const priceLabel = formatUsdInCurrency(item.priceUsd, displayCurrency);
                  return (
                    <motion.article
                      key={item.id}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.22) }}
                      whileHover={{ y: -3 }}
                      className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#111114] transition-colors hover:border-[#D4AF37]/50"
                    >
                      <div>
                        <AnimatedImage
                          src={sanitizeImageSrc(item.imageUrl, ASSETS.mallProductWatch)}
                          alt={item.title}
                          loading="lazy"
                          variant="float"
                          overlayMode="specular"
                          interactiveTilt
                          containerClassName="aspect-[4/3] w-full bg-[#18181B]"
                        />

                        <div className="space-y-3 p-5">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#A1A1AA]">
                            <span className="truncate">{item.wing} · {item.vendorName}</span>
                            <span className="font-mono text-[#D4AF37] shrink-0">{item.slug}</span>
                          </div>

                          <h3 className="font-display text-base font-semibold text-[#FAFAFA]">{item.title}</h3>
                          <p className="line-clamp-2 text-xs leading-relaxed text-[#A1A1AA]">{item.description}</p>

                          <div className="flex items-baseline justify-between border-t border-white/10 pt-3">
                            <span className="font-mono text-lg font-bold text-[#D4AF37] tabular-nums">
                              {priceLabel}
                            </span>
                            <span className="font-mono text-xs text-[#D4D4D8] tabular-nums">
                              {item.stockQty} in stock
                            </span>
                          </div>

                          <p className="text-[11px] text-emerald-300/90">
                            {item.syncStatusSummary}
                          </p>
                          {(item.socialChannels.length > 0 || item.marketplaces.length > 0) && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {item.socialChannels.slice(0, 7).map((ch) => (
                                <SocialChannelLogo key={ch} id={ch} size={15} />
                              ))}
                              {item.marketplaces.slice(0, 5).map((mp) => (
                                <MarketplaceChannelLogo key={mp} id={mp} size={15} />
                              ))}
                            </div>
                          )}
                          <p className="truncate font-mono text-[11px] text-[#71717A]">
                            https://{liveDomain}/market/{item.slug}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3 border-t border-white/10 bg-[#0E1220]/90 p-4">
                        {isEditing ? (
                          <div className="space-y-2">
                            <div>
                              <label className="text-[10px] text-slate-300">Product / Venue Title</label>
                              <input
                                type="text"
                                value={editTitleInput}
                                onChange={(e) => setEditTitleInput(e.target.value)}
                                className="mt-1 w-full rounded border border-white/15 bg-[#14192B] px-2 py-1 text-xs text-white"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-300">Mall Wing</label>
                              <select
                                value={editWingInput}
                                onChange={(e) => setEditWingInput(e.target.value)}
                                className="mt-1 w-full rounded border border-white/15 bg-[#14192B] px-2 py-1 text-xs text-white"
                              >
                                {MALL_WINGS.map((w) => (
                                  <option key={w} value={w}>{w}</option>
                                ))}
                              </select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[10px] text-slate-300">Price (USD)</label>
                                <input
                                  type="number"
                                  min={1}
                                  value={editPriceInput}
                                  onChange={(e) => setEditPriceInput(e.target.value)}
                                  className="mt-1 w-full rounded border border-white/15 bg-[#14192B] px-2 py-1 font-mono text-xs text-white"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-slate-300">Stock Qty</label>
                                <input
                                  type="number"
                                  min={0}
                                  value={editStockInput}
                                  onChange={(e) => setEditStockInput(e.target.value)}
                                  className="mt-1 w-full rounded border border-white/15 bg-[#14192B] px-2 py-1 font-mono text-xs text-white"
                                />
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveMarketplaceSync(item)}
                                disabled={savingSyncId === item.id}
                                className="flex-1 rounded bg-[#D4AF37] py-1.5 text-xs font-semibold text-[#09090B]"
                              >
                                {savingSyncId === item.id ? 'Saving...' : 'Save & Sync Channels'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingListingId(null)}
                                className="rounded border border-white/15 px-3 py-1.5 text-xs text-slate-300"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveListingModal(item);
                                setOrderResult(null);
                              }}
                              className="flex-1 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
                            >
                              Order / View Details
                            </button>
                            <button
                              type="button"
                              disabled={item.autoSyncInventoryPrice && item.stockQty <= 0}
                              onClick={() => handleAddToBag(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-400/50 bg-[#0E1220] px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 disabled:opacity-40 whitespace-nowrap shrink-0"
                            >
                              <ShoppingBag className="h-3.5 w-3.5" />
                              <span>Add to Bag</span>
                            </button>
                            {boardToken && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingListingId(item.id);
                                  setEditTitleInput(item.title);
                                  setEditWingInput(MALL_WINGS.includes(item.wing) ? item.wing : MALL_WINGS[0]);
                                  setEditPriceInput(String(item.priceUsd));
                                  setEditStockInput(String(item.stockQty));
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 px-3 py-2 text-xs text-emerald-200 hover:border-emerald-300"
                                title="Owner Edit Title, Wing, Price & Sync"
                              >
                                <Pencil className="h-3.5 w-3.5 text-emerald-300" />
                                <span>Edit</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemixListing(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                              title="Remix in Composer"
                            >
                              <Wand2 className="h-3.5 w-3.5 text-[#D4AF37]" />
                              <span>Remix</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                copyToClipboard(
                                  `card-${item.id}`,
                                  `https://${liveDomain}/market/${item.slug}`,
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                              title="Copy Post Link"
                            >
                              {copiedKey === `card-${item.id}` ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="h-3.5 w-3.5 text-[#D4AF37]" />
                              )}
                            </button>
                            {boardToken && (
                              <button
                                type="button"
                                onClick={() => handleDeleteListing(item)}
                                disabled={deletingId === item.id}
                                aria-label={`Remove ${item.title}`}
                                title="Remove Listing (Owner Only)"
                                className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs text-[#A1A1AA] hover:border-red-500/50 hover:text-red-300 disabled:opacity-40"
                              >
                                {deletingId === item.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}

            {/* Spotlight 14-Flyer Gold & Obsidian Showcase inside Storefront Front End */}
            <MallFlyersHub
              flyers={flyers}
              compactPreview
              onFilterStoreWing={(wing) => {
                setStoreWingFilter(wing);
                setActiveTab('storefront');
                tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onOpenBusinessCentre={() => {
                setActiveTab('business-centre');
                tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onOpenGamingZone={() => {
                setGamingFloorHint((prev) => ({ floor: 'casino', seq: prev.seq + 1 }));
                setActiveTab('gaming-zone');
                tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onOpenGlobalModal={onOpenGlobalModal}
              onViewAllFlyers={() => {
                setActiveTab('flyers');
                tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          </div>
        )}

        {/* TAB 2B: ALL 14 OFFICIAL MARKET HUB MALL FLYERS (NAIROBI & INTERNATIONAL) */}
        {activeTab === 'flyers' && (
          <div className="mt-6">
            <MallFlyersHub
              flyers={flyers}
              onFilterStoreWing={(wing) => {
                setStoreWingFilter(wing);
                setActiveTab('storefront');
                tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onOpenBusinessCentre={() => {
                setActiveTab('business-centre');
                tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onOpenGamingZone={() => {
                setGamingFloorHint((prev) => ({ floor: 'casino', seq: prev.seq + 1 }));
                setActiveTab('gaming-zone');
                tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onOpenGlobalModal={onOpenGlobalModal}
            />
          </div>
        )}

        {/* TAB 3: GAMING ZONE & CASINO (LIVE + ONLINE + OFFLINE) */}
        {activeTab === 'gaming-zone' && (
          <MallGamingZone
            initialFloor={gamingFloorHint.floor}
            floorSignal={gamingFloorHint.seq}
            boardToken={boardToken}
          />
        )}

        {/* TAB 4: BUSINESS CENTRE SUITES & ALL COMMERCIAL ACTIVITIES */}
        {activeTab === 'business-centre' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Left: Active Vendor Pavilions & Business Centre Desks */}
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
                      Active Mall Business Suites &amp; Pavilions
                    </h3>
                    <p className="text-xs text-[#A1A1AA]">
                      Verified shops, B2B suppliers, logistics desks, and service suites operating inside {brand.mallName}.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#D4AF37] tabular-nums">{vendors.length} Active</span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {vendors.map((v) => (
                    <div key={v.id} className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-[#D4AF37] font-semibold">{v.suiteCode}</span>
                        <span className="text-emerald-300">{v.status}</span>
                      </div>
                      <h4 className="font-display text-sm font-semibold text-[#FAFAFA]">{v.businessName}</h4>
                      <p className="text-xs text-[#A1A1AA]">{v.category}</p>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <p className="truncate text-[11px] text-[#71717A]">
                          Lead: {v.ownerName}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setPostVendor(v.businessName);
                            if (MALL_WINGS.includes(v.category)) setPostWing(v.category);
                            setComposerFeedback(`Active vendor suite switched to ${v.businessName} (${v.suiteCode}).`);
                            setActiveTab('create');
                            tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className="rounded border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] shrink-0"
                        >
                          Post as Suite
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Buyer Orders & Revenue Fulfillment Queue */}
              <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
                      Live Mall Buyer Orders &amp; Fulfillment Queue
                    </h3>
                    <p className="text-xs text-[#A1A1AA]">
                      Track buyer inquiries &amp; confirm dispatch across {orders.length} active orders (${orders.reduce((s, o) => s + o.totalUsd, 0).toLocaleString()} total volume).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportOrdersCsv}
                    disabled={orders.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 px-3 py-1.5 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export Orders CSV</span>
                  </button>
                </div>

                {orderQueueNotice && (
                  <p className="rounded-lg border border-[#D4AF37]/30 bg-[#09090B] px-3.5 py-2 text-xs text-[#FAFAFA]">
                    {orderQueueNotice}
                  </p>
                )}

                {!boardToken ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D4AF37]/25 bg-[#09090B] p-4 text-xs text-[#A1A1AA]">
                    <span>
                      Customer order details and fulfillment actions are protected for Owner review. Buyers can place orders directly on any product card in the Storefront.
                    </span>
                  </div>
                ) : orders.length === 0 ? (
                  <p className="text-xs text-[#A1A1AA]">No Mall buyer reservations submitted yet.</p>
                ) : (
                  <div className="max-h-[360px] divide-y divide-white/10 overflow-y-auto">
                    {orders.map((ord) => (
                      <div key={ord.id} className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center">
                        <div className="space-y-0.5 text-xs">
                          <div className="flex flex-wrap items-center gap-2 font-mono">
                            <span className="font-semibold text-[#D4AF37]">{ord.orderRef}</span>
                            <span className="rounded border border-white/15 bg-[#09090B] px-2 py-0.5 text-[10px] text-[#FAFAFA]">
                              {ord.status}
                            </span>
                            <span className="text-[#A1A1AA] tabular-nums">
                              Qty {ord.quantity} · ${ord.totalUsd.toLocaleString()}
                            </span>
                          </div>
                          <p className="font-semibold text-[#FAFAFA]">{ord.listingTitle}</p>
                          <p className="text-[#A1A1AA]">
                            Buyer: {ord.buyerName} · {ord.contact}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {(['Confirmed', 'Dispatched', 'Fulfilled'] as MallOrder['status'][]).map((nextStatus) => (
                            <button
                              key={nextStatus}
                              type="button"
                              disabled={updatingOrderId === ord.id || ord.status === nextStatus}
                              onClick={() => handleUpdateOrderStatus(ord.id, nextStatus)}
                              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                ord.status === nextStatus
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                  : 'border-white/15 bg-[#09090B] text-[#FAFAFA] hover:border-[#D4AF37]'
                              } disabled:opacity-50`}
                            >
                              {nextStatus === 'Confirmed' ? 'Confirm' : nextStatus === 'Dispatched' ? 'Dispatch' : 'Fulfill'}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Integrated Business Centre Operations Desk (Connects directly to OMNI CORE) */}
              {onNavigate && (
                <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-4">
                  <h3 className="font-display text-base font-semibold text-[#FAFAFA]">
                    Business Centre Executive Operations Desk
                  </h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Run your business accounting checks, supplier dispute settlements, 14-day risk forecasts, and partner contracts right from this central mall hub.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('omni-core', 'forensics')}
                      className="flex items-center justify-between rounded-lg border border-white/15 bg-[#09090B] p-3.5 text-left text-xs hover:border-[#D4AF37]"
                    >
                      <div>
                        <p className="font-semibold text-[#FAFAFA]">Invoice &amp; Ledger Fraud Audit</p>
                        <p className="mt-0.5 text-[11px] text-[#A1A1AA]">Scan CSV payments &amp; receipts</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#D4AF37] shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('omni-core', 'conflict')}
                      className="flex items-center justify-between rounded-lg border border-white/15 bg-[#09090B] p-3.5 text-left text-xs hover:border-[#D4AF37]"
                    >
                      <div>
                        <p className="font-semibold text-[#FAFAFA]">Trade &amp; Supplier Dispute Desk</p>
                        <p className="mt-0.5 text-[11px] text-[#A1A1AA]">Generate fair written settlements</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#D4AF37] shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('omni-core', 'predict')}
                      className="flex items-center justify-between rounded-lg border border-white/15 bg-[#09090B] p-3.5 text-left text-xs hover:border-[#D4AF37]"
                    >
                      <div>
                        <p className="font-semibold text-[#FAFAFA]">14-Day Inventory &amp; Cash Forecast</p>
                        <p className="mt-0.5 text-[11px] text-[#A1A1AA]">Spot stockouts before they hit</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#D4AF37] shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('demo')}
                      className="flex items-center justify-between rounded-lg border border-white/15 bg-[#09090B] p-3.5 text-left text-xs hover:border-[#D4AF37]"
                    >
                      <div>
                        <p className="font-semibold text-[#FAFAFA]">Partner &amp; 100% Commission Desk</p>
                        <p className="mt-0.5 text-[11px] text-[#A1A1AA]">Open a regional franchise hub</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#D4AF37] shrink-0" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Open a Business Suite Form */}
            <form
              onSubmit={handleRegisterVendor}
              className="space-y-4 rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-5 h-fit"
            >
              <div className="border-b border-white/10 pb-3">
                <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
                  Open a Business Suite in the Mall
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Register your shop, agency, or B2B desk inside {brand.mallName} to post across all 7 socials and 5 marketplaces.
                </p>
              </div>

              <div>
                <label htmlFor="vendor-biz-name" className="block text-xs font-medium text-[#A1A1AA]">
                  Business / Shop Name
                </label>
                <input
                  id="vendor-biz-name"
                  type="text"
                  required
                  value={vendorBizName}
                  onChange={(e) => setVendorBizName(e.target.value)}
                  placeholder="e.g. Horizon Solar & Electronics Ltd"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="vendor-owner-name" className="block text-xs font-medium text-[#A1A1AA]">
                  Owner / Manager Full Name
                </label>
                <input
                  id="vendor-owner-name"
                  type="text"
                  required
                  value={vendorOwnerName}
                  onChange={(e) => setVendorOwnerName(e.target.value)}
                  placeholder="Full name"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="vendor-category" className="block text-xs font-medium text-[#A1A1AA]">
                  Mall Wing / Sector
                </label>
                <select
                  id="vendor-category"
                  value={vendorCategory}
                  onChange={(e) => setVendorCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {MALL_WINGS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="vendor-email" className="block text-xs font-medium text-[#A1A1AA]">
                    Business Email
                  </label>
                  <input
                    id="vendor-email"
                    type="email"
                    required
                    value={vendorEmail}
                    onChange={(e) => setVendorEmail(e.target.value)}
                    placeholder="desk@business.com"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="vendor-phone" className="block text-xs font-medium text-[#A1A1AA]">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="vendor-phone"
                    type="tel"
                    value={vendorPhone}
                    onChange={(e) => setVendorPhone(e.target.value)}
                    placeholder="+254 7..."
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={registeringVendor}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
              >
                {registeringVendor ? <Loader2 className="h-4 w-4 animate-spin" /> : <Building2 className="h-4 w-4" />}
                <span>{registeringVendor ? 'Opening Suite...' : 'Register Business Suite in Mall'}</span>
              </button>

              {vendorFeedback && (
                <p
                  className={`rounded-lg border p-3 text-xs ${
                    vendorFeedback.type === 'success'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/40 bg-red-500/10 text-red-200'
                  }`}
                >
                  {vendorFeedback.text}
                </p>
              )}
            </form>
          </div>
        )}

        {/* TAB 4: MALL ACTIVITY & SYNC LEDGER */}
        {activeTab === 'activity' && (
          <div className="mt-6 rounded-xl border border-white/10 bg-[#111114] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
                  Business Centre Activity &amp; Marketplace Sync Ledger
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Every Mall post link created, 7-social broadcast, 5-marketplace price/stock sync, and buyer order stamped with tamper-evident verification.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportActivityCsv}
                  disabled={activities.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 px-3 py-1.5 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Activity CSV</span>
                </button>
                <span className="font-mono text-xs text-[#D4AF37] tabular-nums">{activities.length} Events</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Events' },
                  { id: 'commerce', label: 'Orders & Listings' },
                  { id: 'broadcast', label: 'Social Broadcasts' },
                  { id: 'sync', label: 'Marketplace Syncs' },
                  { id: 'vendor', label: 'Vendor Suites' },
                ] as { id: 'all' | 'commerce' | 'broadcast' | 'sync' | 'vendor'; label: string }[]
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setActivityFilter(chip.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    activityFilter === chip.id
                      ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                      : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="divide-y divide-white/10">
              {activities
                .filter((act) => {
                  if (activityFilter === 'all') return true;
                  if (activityFilter === 'commerce') {
                    return act.activityType === 'buyer_order' || act.activityType === 'listing_published';
                  }
                  if (activityFilter === 'broadcast') return act.activityType === 'social_broadcast';
                  if (activityFilter === 'sync') return act.activityType === 'marketplace_sync';
                  if (activityFilter === 'vendor') {
                    return act.activityType === 'vendor_registered' || act.activityType === 'brand_updated';
                  }
                  return true;
                })
                .map((act) => (
                  <div key={act.id} className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="text-[#D4AF37] font-semibold">{act.digest}</span>
                        <span aria-hidden="true" className="text-white/25">·</span>
                        <span className="text-[#A1A1AA]">{new Date(act.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#FAFAFA]">{act.title}</p>
                      <p className="text-xs text-[#A1A1AA]">{act.detail}</p>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[11px] text-[#D4D4D8] shrink-0 tabular-nums">
                      <span>{act.channelsCount} Socials</span>
                      <span aria-hidden="true" className="text-white/25">/</span>
                      <span>{act.marketplacesCount} Marketplaces</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Mall & Global Equipment Telemetry Showcase */}
        <div className="pt-4">
          <GlobalEquipmentTechGrid
            variant="compact"
            onNavigate={onNavigate}
            heading="Market Hub Mall Autonomous Hardware, Security & Retail Tech Grid"
            subheading="Real-time optical turnstiles, POS enclaves, cold-chain sensors, 5K cinema projection racks, and Quantum WAF perimeter nodes running 24/7 inside Market Hub Mall."
          />
        </div>

        {/* Market Hub Mall Embedded Corruption-Free Zone, Global Data Protection & IP Criminal Enforcement Enclave */}
        <div className="mt-8">
          <CorruptionFreeCharter
            isOwnerAuthenticated={Boolean(boardToken)}
            scopeTitle="MARKET HUB MALL"
            sectionId="mall-corruption-free-zone"
            onOpenLegal={onOpenLegal}
          />
        </div>
      </div>

      {/* Shareable Listing Detail & Order / Reservation Modal */}
      {activeListingModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeListingModal.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D4AF37]/40 bg-[#111114] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold text-[#D4AF37]">
                  https://{liveDomain}/market/{activeListingModal.slug}
                </p>
                <h3 className="truncate font-display text-lg font-bold text-[#FAFAFA]">
                  {activeListingModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveListingModal(null)}
                aria-label="Close listing modal"
                className="rounded-lg border border-white/15 p-2 text-[#A1A1AA] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-6 p-6 md:grid-cols-2">
              <div className="space-y-3">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
                  <img
                    src={sanitizeImageSrc(activeListingModal.imageUrl, ASSETS.mallProductWatch)}
                    alt={activeListingModal.title}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="pointer-events-none h-full w-full select-none object-cover"
                  />
                </div>
                <div className="space-y-1.5 text-xs">
                  <p className="font-mono text-lg font-bold text-[#D4AF37] tabular-nums">
                    ${activeListingModal.priceUsd.toLocaleString()} · KSh {activeListingModal.priceKes.toLocaleString()}
                  </p>
                  <p className="text-[#D4D4D8]">{activeListingModal.description}</p>
                  <p className="font-mono text-[11px] text-emerald-300">
                    {activeListingModal.stockQty} units available · {activeListingModal.syncStatusSummary}
                  </p>
                  <p className="font-mono text-[11px] text-[#D4AF37]">
                    {activeListingModal.hashtags.join(' ')}
                  </p>
                </div>

                {(activeListingModal.socialChannels.length > 0 || activeListingModal.marketplaces.length > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {activeListingModal.socialChannels.map((ch) => (
                      <SocialChannelLogo key={ch} id={ch} size={17} />
                    ))}
                    {activeListingModal.marketplaces.map((mp) => (
                      <MarketplaceChannelLogo key={mp} id={mp} size={17} />
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  {boardToken && brand.facebookConnected && safeExternalLink(brand.facebookPageUrl) && (
                    <a
                      href={safeExternalLink(brand.facebookPageUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1 text-[11px] text-[#FAFAFA] hover:border-[#D4AF37]"
                    >
                      <SocialChannelLogo id="facebook" size={14} />
                      <span>Facebook Page</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        'modal-share',
                        `https://${liveDomain}/market/${activeListingModal.slug}`,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/50 px-2.5 py-1 text-[11px] text-[#D4AF37]"
                  >
                    {copiedKey === 'modal-share' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedKey === 'modal-share' ? 'Link Copied' : 'Copy Share Link'}</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handlePlaceOrderInquiry} className="space-y-3 rounded-xl border border-white/10 bg-[#09090B] p-4">
                <h4 className="font-display text-sm font-semibold text-[#FAFAFA]">
                  Order or Reserve in Mall Business Centre
                </h4>
                <p className="text-[11px] text-[#A1A1AA]">
                  Sold by <strong className="text-[#FAFAFA]">{activeListingModal.vendorName}</strong> ({activeListingModal.wing}). Submitting auto-updates marketplace stock.
                </p>
                <div>
                  <label className="block text-[11px] text-[#A1A1AA]">Your Full Name</label>
                  <input
                    type="text"
                    required
                    value={orderBuyerName}
                    onChange={(e) => setOrderBuyerName(e.target.value)}
                    placeholder="Buyer or company name"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#A1A1AA]">Phone / WhatsApp or Email</label>
                  <input
                    type="text"
                    required
                    value={orderContact}
                    onChange={(e) => setOrderContact(e.target.value)}
                    placeholder="+254... or buyer@email.com"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#A1A1AA]">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, activeListingModal.stockQty)}
                    value={orderQty}
                    onChange={(e) => setOrderQty(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#A1A1AA]">Delivery / Business Notes (Optional)</label>
                  <textarea
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Delivery address, wholesale inquiry, or pickup preference"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA]"
                  />
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400" />
                  <span>
                    Buyer Protection Active: Verified Mall suite escrow tracking and encrypted customer contact handling.
                  </span>
                </div>

                <div className="space-y-2 rounded-lg border border-white/10 bg-[#111114] p-3">
                  <label className="block text-[11px] font-medium text-[#A1A1AA]">
                    Instant Payment Method
                  </label>
                  <select
                    value={orderPayMethod}
                    onChange={(e) => setOrderPayMethod(e.target.value as PaymentMethodType)}
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
                  >
                    <option value="card">Card Checkout</option>
                    <option value="mpesa">M-Pesa Express (Exact Money Prompt)</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="wire_settlement">Institutional Wire</option>
                    <option value="google_play_iap">Google Play IAP</option>
                    <option value="apple_storekit_iap">Apple StoreKit 2</option>
                  </select>
                  <p className="flex items-center gap-1.5 font-mono text-[10px] text-[#D4D4D8]">
                    {orderPayMethod === 'mpesa' ? (
                      <Smartphone className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Building2 className="h-3 w-3 text-[#D4AF37]" />
                    )}
                    <span>
                      {orderPayMethod === 'mpesa'
                        ? 'M-Pesa will prompt buyer for exact displayed money + send notification'
                        : 'Exact displayed money verification + instant buyer notification'}
                    </span>
                  </p>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={
                      payingNow ||
                      (activeListingModal.autoSyncInventoryPrice && activeListingModal.stockQty <= 0)
                    }
                    onClick={handleInstantMallPayment}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-emerald-300 disabled:opacity-60"
                  >
                    {payingNow ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />}
                    <span>{payingNow ? 'Verifying...' : 'Pay & Verify Receipt'}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={
                      submittingOrder ||
                      (activeListingModal.autoSyncInventoryPrice && activeListingModal.stockQty <= 0)
                    }
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                  >
                    {submittingOrder ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShoppingBag className="h-3.5 w-3.5" />}
                    <span>
                      {activeListingModal.autoSyncInventoryPrice && activeListingModal.stockQty <= 0
                        ? 'Out of Stock'
                        : submittingOrder
                          ? 'Reserving...'
                          : 'Reserve Inquiry'}
                    </span>
                  </button>
                </div>

                {orderResult && (
                  <p
                    className={`rounded-lg border p-2.5 text-[11px] ${
                      orderResult.type === 'success'
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                        : 'border-red-500/40 bg-red-500/10 text-red-200'
                    }`}
                  >
                    {orderResult.text}
                  </p>
                )}
              </form>
            </div>
          </div>
        </div>
      )}
      {/* Multi-Item Shopping Bag Slide-Over Drawer */}
      {bagDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mall Shopping Bag"
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
        >
          <div className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-[#D4AF37]/35 bg-[#111114] p-6 shadow-2xl">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-[#D4AF37]" />
                  <h3 className="font-display text-lg font-bold text-[#FAFAFA]">
                    Mall Shopping Bag ({bagTotalCount})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setBagDrawerOpen(false)}
                  aria-label="Close shopping bag"
                  className="rounded-lg border border-white/15 p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {bagItems.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#09090B] p-8 text-center text-xs text-[#A1A1AA]">
                  Your Mall bag is empty. Add products from the Storefront Catalog to place a combined order.
                </div>
              ) : (
                <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#09090B]">
                  {bagItems.map((entry) => (
                    <div key={entry.listing.id} className="flex items-center gap-3 p-3.5">
                      <img
                        src={sanitizeImageSrc(entry.listing.imageUrl, ASSETS.mallProductWatch)}
                        alt={entry.listing.title}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className="pointer-events-none h-14 w-14 shrink-0 select-none rounded-lg border border-white/10 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#FAFAFA]">{entry.listing.title}</p>
                        <p className="font-mono text-[11px] text-[#D4AF37] tabular-nums">
                          {formatUsdInCurrency(entry.listing.priceUsd * entry.qty, displayCurrency)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${entry.listing.title}`}
                          onClick={() => handleUpdateBagQty(entry.listing.id, -1)}
                          className="rounded border border-white/15 p-1 text-[#FAFAFA] hover:border-[#D4AF37]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-mono text-xs text-[#FAFAFA] tabular-nums">
                          {entry.qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity for ${entry.listing.title}`}
                          onClick={() => handleUpdateBagQty(entry.listing.id, 1)}
                          className="rounded border border-white/15 p-1 text-[#FAFAFA] hover:border-[#D4AF37]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {bagItems.length > 0 && (
                <form onSubmit={handleCheckoutBag} className="space-y-3 rounded-xl border border-white/10 bg-[#09090B] p-4">
                  <div className="flex items-baseline justify-between border-b border-white/10 pb-2 text-xs">
                    <span className="text-[#A1A1AA]">Combined Subtotal</span>
                    <span className="font-mono text-base font-bold text-[#D4AF37] tabular-nums">
                      {formatUsdInCurrency(bagTotalUsd, displayCurrency)}
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    value={bagBuyerName}
                    onChange={(e) => setBagBuyerName(e.target.value)}
                    placeholder="Your Full Name or Company"
                    className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA]"
                  />
                  <input
                    type="text"
                    required
                    value={bagContact}
                    onChange={(e) => setBagContact(e.target.value)}
                    placeholder="Phone / WhatsApp or Email"
                    className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA]"
                  />
                  <textarea
                    rows={2}
                    value={bagNotes}
                    onChange={(e) => setBagNotes(e.target.value)}
                    placeholder="Delivery destination or pickup instructions (optional)"
                    className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA]"
                  />
                  <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400" />
                    <span>
                      Safe Mall Checkout: Tamper-evident order hash &amp; encrypted buyer protection included.
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={bagSubmitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                  >
                    {bagSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PackageCheck className="h-3.5 w-3.5" />}
                    <span>{bagSubmitting ? 'Submitting Orders...' : 'Place Combined Mall Order'}</span>
                  </button>
                </form>
              )}

              {bagResult && (
                <p
                  className={`rounded-lg border p-3 text-xs ${
                    bagResult.type === 'success'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/40 bg-red-500/10 text-red-200'
                  }`}
                >
                  {bagResult.text}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {activeListingModal && (
        <PaymentExactAmountPromptModal
          isOpen={exactPromptOpen}
          itemTitle={`${activeListingModal.title} x ${Math.max(1, Number(orderQty) || 1)}`}
          exactDisplayAmount={
            displayCurrency === 'KES'
              ? activeListingModal.priceKes * Math.max(1, Number(orderQty) || 1)
              : displayCurrency === 'USD'
                ? activeListingModal.priceUsd * Math.max(1, Number(orderQty) || 1)
                : convertFromUsd(
                    activeListingModal.priceUsd * Math.max(1, Number(orderQty) || 1),
                    displayCurrency,
                  )
          }
          displayCurrency={displayCurrency}
          paymentMethod={orderPayMethod}
          submitting={payingNow}
          onCancel={() => !payingNow && setExactPromptOpen(false)}
          onConfirm={(amt, phone) => void handleConfirmMallExactPayment(amt, phone)}
        />
      )}
    </section>
  );
}
