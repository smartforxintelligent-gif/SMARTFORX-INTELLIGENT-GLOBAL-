import { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Film,
  Gamepad2,
  Globe2,
  Hotel,
  Layers,
  Loader2,
  MapPin,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  Store,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  BUILDING_28_FLOORS,
  FLYER_CATEGORY_OPTIONS,
  NATIONWIDE_MALL_METRICS,
} from '../data/mallFlyersCatalog';
import type {
  MallFlyerCategory,
  MallFlyerCtaAction,
  MallFlyerItem,
} from '../types';
import {
  formatKesInCurrency,
  useGlobalLocaleCurrency,
} from '../utils/globalLocaleAndCurrency';
import { copyToClipboardSafely } from '../utils/qrAndExport';
import AnimatedImage from './AnimatedImage';
import type { GlobalModalTab } from './GlobalLanguageMoneyModal';

interface MallFlyersHubProps {
  flyers: MallFlyerItem[];
  compactPreview?: boolean;
  onFilterStoreWing: (wing: string) => void;
  onOpenBusinessCentre: () => void;
  onOpenGamingZone: () => void;
  onOpenGlobalModal?: (tab?: GlobalModalTab) => void;
  onViewAllFlyers?: () => void;
  onTrackEvent?: (flyerId: string, actionType: 'view' | 'cta' | 'job_apply', detail?: string) => void;
}

const HIRING_POSITIONS = [
  'Retail & 280-Shop Sales Executive',
  'Hospitality, Chef & 5-Star Hotel Concierge',
  'IMAX 4K VIP Cinema & Kids Arena Host',
  'Forex Bureau & Treasury Teller',
  'Mall Operations, Security & Facility Engineer',
];

export default function MallFlyersHub({
  flyers,
  compactPreview = false,
  onFilterStoreWing,
  onOpenBusinessCentre,
  onOpenGamingZone,
  onOpenGlobalModal,
  onViewAllFlyers,
  onTrackEvent,
}: MallFlyersHubProps) {
  const { currencyCode } = useGlobalLocaleCurrency();
  const [category, setCategory] = useState<MallFlyerCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [floorsModalOpen, setFloorsModalOpen] = useState(false);
  const [floorsSearch, setFloorsSearch] = useState('');
  const [hiringModalFlyer, setHiringModalFlyer] = useState<MallFlyerItem | null>(null);
  const [jobName, setJobName] = useState('');
  const [jobContact, setJobContact] = useState('');
  const [jobRole, setJobRole] = useState(HIRING_POSITIONS[0]);
  const [jobNote, setJobNote] = useState('');
  const [submittingJob, setSubmittingJob] = useState(false);
  const [jobSuccess, setJobSuccess] = useState<string | null>(null);
  const [copiedFlyerId, setCopiedFlyerId] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const visibleFlyers = useMemo(() => {
    const published = flyers.filter((f) => f.published !== false);
    if (compactPreview) {
      const featured = published.filter((f) => f.featuredOnFrontEnd);
      return (featured.length > 0 ? featured : published).slice(0, 4);
    }
    const q = searchQuery.trim().toLowerCase();
    return published.filter((f) => {
      const catOk = category === 'all' || f.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.subtitle.toLowerCase().includes(q) ||
        f.tagline.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q) ||
        f.highlights.some((h) => h.toLowerCase().includes(q))
      );
    });
  }, [flyers, compactPreview, category, searchQuery]);

  const fireTrack = (flyerId: string, actionType: 'view' | 'cta' | 'job_apply', detail?: string) => {
    if (onTrackEvent) {
      onTrackEvent(flyerId, actionType, detail);
      return;
    }
    void fetch(`/api/mall/flyers/${encodeURIComponent(flyerId)}/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actionType, detail }),
    }).catch(() => {});
  };

  const handleFlyerCta = (flyer: MallFlyerItem, cta: MallFlyerCtaAction) => {
    fireTrack(flyer.id, 'cta', `${cta.label} (${cta.actionType})`);
    switch (cta.actionType) {
      case 'shop':
        onFilterStoreWing(cta.targetWing || 'Clothes & Fashion Shops');
        setActionToast(`${flyer.flyerNo}: Opened 280+ Mall Storefront & Shops.`);
        break;
      case 'food':
        onFilterStoreWing(cta.targetWing || 'Food & Fresh Dining');
        setActionToast(`${flyer.flyerNo}: Opened 95 Restaurants, Pizza, Burger, Nyama Choma & Coffee.`);
        break;
      case 'cinema':
        onFilterStoreWing(cta.targetWing || 'Cinemas');
        setActionToast(`${flyer.flyerNo}: Opened 12 Cinema Halls IMAX 4K VIP & M-Pesa Seat Booking.`);
        break;
      case 'hotel':
        onFilterStoreWing(cta.targetWing || '5-Star Hotels & Restaurants');
        setActionToast(`${flyer.flyerNo}: Opened 440-Room 5-Star Hotel Suites in ${currencyCode}.`);
        break;
      case 'stay-work':
        onFilterStoreWing(cta.targetWing || 'Apartments');
        setActionToast(`${flyer.flyerNo}: Opened 180 Apartments & 350 Offices / Conference Suites.`);
        break;
      case 'rent-shop':
        onOpenBusinessCentre();
        setActionToast(`${flyer.flyerNo}: Opened Business Centre to Rent 1 of 280 Shops.`);
        break;
      case 'wallet':
        if (onOpenGlobalModal) {
          onOpenGlobalModal('wallet');
        } else {
          onFilterStoreWing('Banks');
        }
        setActionToast(`${flyer.flyerNo}: Opened Current Money Wallet & Multi-Currency Top-Up.`);
        break;
      case 'forex':
        onFilterStoreWing(cta.targetWing || 'Forex & Money Exchange');
        setActionToast(`${flyer.flyerNo}: Opened Live Forex & Bank Exchange Desk.`);
        break;
      case 'gaming':
        onOpenGamingZone();
        setActionToast(`${flyer.flyerNo}: Opened Gaming Zone, Kids Fun & Casino Arena.`);
        break;
      case 'floors':
        setFloorsModalOpen(true);
        break;
      case 'hiring':
        setJobSuccess(null);
        setHiringModalFlyer(flyer);
        break;
      default:
        onFilterStoreWing(cta.targetWing || 'All Wings');
        break;
    }
  };

  const handleCopyShareFlyer = async (flyer: MallFlyerItem) => {
    const shareText = `${flyer.flyerNo} · ${flyer.title}\n${flyer.tagline}\n${flyer.summary}\n${flyer.locationBadge} · ${flyer.websiteUrl}`;
    const ok = await copyToClipboardSafely(shareText, {
      title: `Mall Flyer — ${flyer.title}`,
      format: 'text',
      sourceRoute: 'market-mall',
    });
    if (ok) {
      setCopiedFlyerId(flyer.id);
      window.setTimeout(() => setCopiedFlyerId(null), 1800);
    }
  };

  const handleSubmitJobApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hiringModalFlyer || !jobName.trim() || !jobContact.trim() || submittingJob) return;
    setSubmittingJob(true);
    setJobSuccess(null);
    try {
      await fetch(`/api/mall/flyers/${encodeURIComponent(hiringModalFlyer.id)}/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionType: 'job_apply',
          applicantName: jobName.trim(),
          applicantContact: jobContact.trim(),
          roleApplied: jobRole,
          detail: jobNote.trim() || `Applied for ${jobRole} from ${hiringModalFlyer.title}`,
        }),
      });
      setJobSuccess(
        `Application received for ${jobRole}! Logged live into C.E.O Private Live Activity recruitment desk.`,
      );
      setJobName('');
      setJobContact('');
      setJobNote('');
    } finally {
      setSubmittingJob(false);
    }
  };

  const renderCtaIcon = (type: MallFlyerCtaAction['actionType']) => {
    switch (type) {
      case 'shop':
        return <ShoppingBag className="h-3.5 w-3.5" />;
      case 'food':
        return <Utensils className="h-3.5 w-3.5" />;
      case 'cinema':
        return <Film className="h-3.5 w-3.5" />;
      case 'hotel':
        return <Hotel className="h-3.5 w-3.5" />;
      case 'stay-work':
        return <Building2 className="h-3.5 w-3.5" />;
      case 'rent-shop':
        return <Store className="h-3.5 w-3.5" />;
      case 'wallet':
        return <Wallet className="h-3.5 w-3.5" />;
      case 'forex':
        return <CreditCard className="h-3.5 w-3.5" />;
      case 'hiring':
        return <Briefcase className="h-3.5 w-3.5" />;
      case 'gaming':
        return <Gamepad2 className="h-3.5 w-3.5" />;
      case 'floors':
      default:
        return <Layers className="h-3.5 w-3.5" />;
    }
  };

  const filteredFloors = useMemo(() => {
    const q = floorsSearch.trim().toLowerCase();
    if (!q) return BUILDING_28_FLOORS;
    return BUILDING_28_FLOORS.filter(
      (fl) =>
        fl.floor.toLowerCase().includes(q) ||
        fl.building.toLowerCase().includes(q) ||
        fl.zone.toLowerCase().includes(q),
    );
  }, [floorsSearch]);

  return (
    <div className="space-y-6">
      {/* Flagship Header Banner (Gold & Obsidian) */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-[#09090B] p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-3xl">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4AF37]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>MARKET HUB MALL · NAIROBI, KENYA &amp; INTERNATIONAL · BY SMARTFORX INTELLIGENT</span>
            </p>
            <h3 className="font-display text-xl font-bold text-[#FAFAFA] sm:text-2xl">
              {compactPreview
                ? 'Official 14 Gold & Black Mall Flyers — Combined 28-Floor Mega Complex'
                : `All ${flyers.filter((f) => f.published !== false).length} Official MARKET HUB MALL Flyers`}
            </h3>
            <p className="text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
              Wide Base (Building 2: Basement 2 – Floor 5) + Tall Tower (Building 1: Floor 6 – Floor 28) united into ONE Mega Mall · Live pricing auto-converted to{' '}
              <strong className="text-[#D4AF37]">{currencyCode}</strong> with instant Shop, Cinema, Hotel, Wallet, Rent &amp; Career actions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setFloorsModalOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D4AF37]/60 bg-[#111114] px-4 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
            >
              <Layers className="h-4 w-4" />
              <span>Inspect All 28 Floors</span>
            </button>
            {compactPreview && onViewAllFlyers && (
              <button
                type="button"
                onClick={onViewAllFlyers}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A]"
              >
                <span>Open Full 14-Flyer Studio</span>
                <ExternalLink className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Verified Building Architecture Specs Strip */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[#D4AF37]/25 pt-4 sm:grid-cols-3 lg:grid-cols-6">
          {NATIONWIDE_MALL_METRICS.map((m) => (
            <div key={m.label} className="rounded-xl border border-white/10 bg-[#111114] px-3 py-2.5">
              <p className="font-mono text-base font-extrabold text-[#D4AF37] tabular-nums">{m.value}</p>
              <p className="text-[11px] font-medium text-[#A1A1AA]">{m.label}</p>
            </div>
          ))}
        </div>
      </div>

      {actionToast && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-100">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{actionToast}</span>
          </span>
          <button
            type="button"
            onClick={() => setActionToast(null)}
            className="font-mono text-[10px] uppercase text-emerald-300 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Category Filter Bar (shown in full 14-flyer mode) */}
      {!compactPreview && (
        <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#111114] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {FLYER_CATEGORY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCategory(opt.id)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  category === opt.id
                    ? 'bg-[#D4AF37] text-[#09090B]'
                    : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-[#D4AF37]/45 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search flyers, prices, floors..."
              className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2 pl-9 pr-3 text-xs text-white placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Animated Gold & Obsidian Flyers Grid */}
      <div className={`grid gap-6 ${compactPreview ? 'md:grid-cols-2' : 'lg:grid-cols-2'}`}>
        {visibleFlyers.map((flyer, idx) => (
          <motion.article
            key={flyer.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.3) }}
            className="flex flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-[#09090B] shadow-2xl transition-colors hover:border-[#D4AF37]"
          >
            {/* Visual Poster Stage with AnimatedImage */}
            <AnimatedImage
              src={flyer.imageUrl}
              alt={`${flyer.title} — ${flyer.subtitle}`}
              loading={idx < 2 ? 'eager' : 'lazy'}
              variant={flyer.animationVariant}
              overlayMode="specular"
              showMotionToggle
              containerClassName="aspect-[16/9] w-full border-b border-[#D4AF37]/30"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/35 to-transparent"
              />
              <div className="absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 p-4">
                <span className="rounded-md border border-[#D4AF37] bg-[#09090B]/90 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4AF37]">
                  {flyer.flyerNo} · {flyer.audienceTag}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-[#09090B]/90 px-2.5 py-1 font-mono text-[10px] font-semibold text-white">
                  <MapPin className="h-3 w-3 text-[#D4AF37]" />
                  <span>{flyer.locationBadge}</span>
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#D4AF37]">
                  {flyer.tagline}
                </p>
                <h4 className="mt-1 font-display text-lg font-extrabold text-[#FAFAFA] sm:text-xl">
                  {flyer.title}
                </h4>
                <p className="text-xs font-medium text-[#E4E4E7]">{flyer.subtitle}</p>
              </div>
            </AnimatedImage>

            {/* Body: Description, Highlights, Metrics, Live Currency Pricing & Interactive Buttons */}
            <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">{flyer.summary}</p>

                {flyer.metrics.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {flyer.metrics.slice(0, 6).map((m) => (
                      <div
                        key={m.label}
                        className="rounded-lg border border-[#D4AF37]/25 bg-[#111114] px-2.5 py-2"
                      >
                        <p className="font-mono text-xs font-bold text-[#D4AF37] tabular-nums">{m.value}</p>
                        <p className="truncate text-[10px] text-[#A1A1AA]">{m.label}</p>
                      </div>
                    ))}
                  </div>
                )}

                {flyer.priceRows && flyer.priceRows.length > 0 && (
                  <div className="rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#D4AF37]">
                      <span>Verified Rates &amp; Pricing</span>
                      <span>Auto-Converted ({currencyCode})</span>
                    </div>
                    <div className="grid gap-1.5">
                      {flyer.priceRows.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between gap-2 border-b border-white/5 pb-1.5 last:border-b-0 last:pb-0 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[#FAFAFA]">{row.label}</span>
                            {row.sub && (
                              <span className="ml-1.5 text-[11px] text-[#A1A1AA]">· {row.sub}</span>
                            )}
                          </div>
                          <div className="text-right font-mono shrink-0 tabular-nums">
                            {row.displayOverride ? (
                              <span className="font-bold text-emerald-300">{row.displayOverride}</span>
                            ) : (
                              <>
                                <span className="font-bold text-[#D4AF37]">
                                  {formatKesInCurrency(row.kesAmount, currencyCode)}
                                </span>
                                {currencyCode !== 'KES' && (
                                  <span className="ml-1.5 text-[10px] text-[#71717A]">
                                    (KES {row.kesAmount.toLocaleString()})
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {flyer.highlights.length > 0 && (
                  <ul className="grid gap-1.5 text-xs text-[#D4D4D8] sm:grid-cols-2">
                    {flyer.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-3 border-t border-white/10 pt-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  {flyer.ctas.map((cta, ctaIdx) => (
                    <button
                      key={`${flyer.id}-${cta.label}-${ctaIdx}`}
                      type="button"
                      onClick={() => handleFlyerCta(flyer, cta)}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                        ctaIdx === 0
                          ? 'bg-[#D4AF37] text-[#09090B] hover:bg-[#E0BE4A]'
                          : 'border border-[#D4AF37]/50 bg-[#111114] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]'
                      }`}
                    >
                      {renderCtaIcon(cta.actionType)}
                      <span>{cta.label}</span>
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => void handleCopyShareFlyer(flyer)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#111114] px-3 py-2 text-xs font-medium text-[#E4E4E7] hover:border-[#D4AF37]"
                  >
                    <Share2 className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>{copiedFlyerId === flyer.id ? 'Copied Flyer' : 'Share Flyer'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#71717A]">
                  <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
                    <Globe2 className="h-3 w-3 text-[#D4AF37]" />
                    <span>{flyer.websiteUrl}</span>
                  </span>
                  <span className="tabular-nums">
                    {flyer.clicksCount.toLocaleString()} actions · {flyer.viewsCount.toLocaleString()} views
                  </span>
                </div>
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      {/* 28-Floor Combined Building Blueprint Modal */}
      {floorsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="All 28 Floors — Wide Base & Tall Tower Architecture"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/55 bg-[#09090B] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#111114] px-5 py-4">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[#D4AF37]">
                  COMBINED ARCHITECTURE · NAIROBI MEGA COMPLEX
                </p>
                <h3 className="font-display text-lg font-bold text-white">
                  All 28 Floors — Wide Base (B2–F5) + Tall Tower (F6–28)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFloorsModalOpen(false)}
                aria-label="Close floor blueprint"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#09090B] text-white hover:border-[#D4AF37]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-white/10 px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
                <input
                  type="text"
                  value={floorsSearch}
                  onChange={(e) => setFloorsSearch(e.target.value)}
                  placeholder="Search floor (e.g. Cinema, Hotel, Bank, Basement, Penthouse)..."
                  className="w-full rounded-lg border border-white/15 bg-[#111114] py-2 pl-9 pr-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-5">
              {filteredFloors.map((row) => (
                <div
                  key={row.floor}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111114] px-4 py-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#D4AF37]">{row.floor}</span>
                      <span className="rounded border border-[#D4AF37]/30 bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-[#E4E4E7]">
                        {row.building}
                      </span>
                    </div>
                    <p className="font-semibold text-white">{row.zone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFloorsModalOpen(false);
                      onFilterStoreWing('All Wings');
                    }}
                    className="rounded-lg border border-[#D4AF37]/45 px-3 py-1.5 font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                  >
                    Visit Level
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* We Are Hiring Interactive Application Modal */}
      {hiringModalFlyer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Apply for MARKET HUB MALL Careers"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#D4AF37]/55 bg-[#09090B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 bg-[#111114] px-5 py-4">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[#D4AF37]">
                  WE ARE HIRING · NAIROBI, KENYA
                </p>
                <h3 className="font-display text-lg font-bold text-white">
                  Apply to Join MARKET HUB MALL
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHiringModalFlyer(null)}
                aria-label="Close application modal"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#09090B] text-white hover:border-[#D4AF37]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitJobApplication} className="space-y-4 p-5">
              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">
                  Target Mall Department / Position
                </label>
                <select
                  value={jobRole}
                  onChange={(e) => setJobRole(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#111114] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  {HIRING_POSITIONS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={jobName}
                    onChange={(e) => setJobName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-white/15 bg-[#111114] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">
                    Phone or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={jobContact}
                    onChange={(e) => setJobContact(e.target.value)}
                    placeholder="+254... or email"
                    className="w-full rounded-xl border border-white/15 bg-[#111114] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">
                  Experience Summary
                </label>
                <textarea
                  rows={3}
                  value={jobNote}
                  onChange={(e) => setJobNote(e.target.value)}
                  placeholder="Share your skills, certifications, or preferred shift..."
                  className="w-full rounded-xl border border-white/15 bg-[#111114] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {jobSuccess && (
                <p className="rounded-xl border border-emerald-400/45 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-100">
                  {jobSuccess}
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setHiringModalFlyer(null)}
                  className="min-h-[42px] rounded-xl border border-white/15 px-4 text-xs font-semibold text-[#D4D4D8]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={submittingJob}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                >
                  {submittingJob ? <Loader2 className="h-4 w-4 animate-spin" /> : <Briefcase className="h-4 w-4" />}
                  <span>{submittingJob ? 'Submitting...' : 'Submit Application'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
