import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Globe2,
  Loader2,
  Megaphone,
  Radio,
  RefreshCw,
  Rss,
  Share2,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS, INDUSTRIES } from '../data/smartforxData';
import type {
  AdTierId,
  AdvertisingFeeTier,
  MarketingAutopilotState,
  MarketingCampaignPack,
  MarketingPlatformId,
  SyndicatedDispatch,
} from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { getPublicOrigin } from '../utils/publicDomain';
import { copyToClipboardSafely } from '../utils/qrAndExport';
import AnimatedImage from './AnimatedImage';
import OfficialBrandCard from './OfficialBrandCard';

const PLATFORM_TABS: { id: MarketingPlatformId; label: string; channelRole: string }[] = [
  { id: 'linkedin', label: 'LinkedIn', channelRole: 'B2B Authority' },
  { id: 'x', label: 'X / Twitter', channelRole: 'Executive Thread' },
  { id: 'whatsapp', label: 'WhatsApp', channelRole: 'Direct Channel' },
  { id: 'reddit', label: 'Reddit', channelRole: 'Technical Brief' },
  { id: 'medium', label: 'Medium / Substack', channelRole: 'SEO Long-Form' },
  { id: 'shortVideo', label: 'Shorts / Reels', channelRole: '30s Video Hook' },
];

const DEFAULT_AD_TIERS: AdvertisingFeeTier[] = [
  {
    id: 'starter',
    name: 'Starter Boost',
    tagline: 'Lower entry ad slot for rapid sector validation',
    feeUsd: 49,
    cadence: 'per campaign',
    platformsCount: 2,
    platformsIncluded: ['linkedin', 'x'],
    reachSummary: '2 Social Channels · Standard RSS & Search Indexing',
    placementLabel: 'Standard Search & Feed',
  },
  {
    id: 'growth',
    name: 'Growth Accelerator',
    tagline: 'Full 6-channel commercial distribution pack',
    feeUsd: 290,
    cadence: 'per campaign',
    platformsCount: 6,
    platformsIncluded: ['linkedin', 'x', 'whatsapp', 'reddit', 'medium', 'shortVideo'],
    reachSummary: 'All 6 Platforms · Priority XML Sitemap & RSS Hub',
    placementLabel: 'Priority 6-Network Reach',
  },
  {
    id: 'enterprise',
    name: 'Enterprise Showcase',
    tagline: 'Regional corridor visibility & Mall showcase sync',
    feeUsd: 1200,
    cadence: 'per campaign',
    platformsCount: 6,
    platformsIncluded: ['linkedin', 'x', 'whatsapp', 'reddit', 'medium', 'shortVideo'],
    reachSummary: 'All 6 Platforms · Market Hub Mall Spotlight & Analytics',
    placementLabel: 'Mall Spotlight & Regional Push',
  },
  {
    id: 'premium',
    name: 'Sovereign Premium',
    tagline: 'Flagship global authority, Auto-Pilot & partner network spotlight',
    feeUsd: 4800,
    cadence: 'per campaign',
    platformsCount: 6,
    platformsIncluded: ['linkedin', 'x', 'whatsapp', 'reddit', 'medium', 'shortVideo'],
    reachSummary: 'Full Global Network · Priority Auto-Pilot & Executive Feed',
    placementLabel: 'Flagship Global Sovereign Slot',
  },
];

export default function SelfMarketingEngine({ isOwnerAuthenticated = false }: { isOwnerAuthenticated?: boolean }) {
  const [adTiers, setAdTiers] = useState<AdvertisingFeeTier[]>(DEFAULT_AD_TIERS);
  const [selectedTierId, setSelectedTierId] = useState<AdTierId>('starter');
  const [sector, setSector] = useState(INDUSTRIES[0].name);
  const [angle, setAngle] = useState(
    'Zero-error 14-day risk forecasting, tamper-evident telemetry, and 100% partner recurring commissions',
  );
  const [advertiserEmail, setAdvertiserEmail] = useState('');

  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [runningCycle, setRunningCycle] = useState(false);
  const [updatingAutopilotTier, setUpdatingAutopilotTier] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [campaign, setCampaign] = useState<MarketingCampaignPack | null>(null);
  const [activePlatform, setActivePlatform] = useState<MarketingPlatformId>('linkedin');
  const [dispatches, setDispatches] = useState<SyndicatedDispatch[]>([]);
  const [totalAllocatedUsd, setTotalAllocatedUsd] = useState<number>(6000);
  const [autopilot, setAutopilot] = useState<MarketingAutopilotState>({
    enabled: true,
    intervalHours: 6,
    cyclesCompleted: 2,
    lastRunAt: null,
    nextSector: INDUSTRIES[2].name,
    tierId: 'premium',
    tierName: 'Sovereign Premium',
    feeUsd: 4800,
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedTier = useMemo(
    () => adTiers.find((t) => t.id === selectedTierId) ?? adTiers[0],
    [adTiers, selectedTierId],
  );

  const loadAdvertisingState = async () => {
    try {
      const res = await fetch('/api/marketing/dispatches');
      const data = await res.json();
      if (res.ok) {
        if (Array.isArray(data.adTiers) && data.adTiers.length > 0) {
          setAdTiers(data.adTiers as AdvertisingFeeTier[]);
        }
        if (Array.isArray(data.dispatches)) {
          setDispatches(data.dispatches as SyndicatedDispatch[]);
        }
        if (typeof data.totalAllocatedUsd === 'number') {
          setTotalAllocatedUsd(data.totalAllocatedUsd);
        }
        if (data.autopilot) {
          setAutopilot(data.autopilot as MarketingAutopilotState);
        }
      }
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    loadAdvertisingState();
  }, []);

  const handleSelectTier = (tierId: AdTierId) => {
    setSelectedTierId(tierId);
    setError(null);
    const tierObj = adTiers.find((t) => t.id === tierId);
    if (tierObj && !tierObj.platformsIncluded.includes(activePlatform)) {
      setActivePlatform(tierObj.platformsIncluded[0] || 'linkedin');
    }
  };

  const handleGenerateCampaign = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setGenerating(true);
    setError(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/marketing/generate', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          tierId: selectedTier.id,
          sector,
          angle,
          advertiserEmail: advertiserEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate advertising campaign.');
      const pack = data as MarketingCampaignPack;
      setCampaign(pack);
      if (pack.posts.length > 0 && !pack.posts.some((p) => p.platform === activePlatform)) {
        setActivePlatform(pack.posts[0].platform);
      }
      setStatusNotice(
        `${pack.tierName} ($${pack.feeUsd.toLocaleString()}) campaign prepared across ${pack.posts.length} platform${pack.posts.length === 1 ? '' : 's'} for ${sector}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate advertising campaign.');
    } finally {
      setGenerating(false);
    }
  };

  const handlePublishToFeed = async () => {
    if (!campaign) return;
    setPublishing(true);
    setError(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/marketing/publish', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          tierId: campaign.tierId,
          sector: campaign.sector,
          headline: campaign.headline,
          summary: campaign.summary,
          advertiserEmail: advertiserEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not publish paid ad dispatch.');
      if (data.dispatch) {
        const created = data.dispatch as SyndicatedDispatch;
        setDispatches((prev) => [created, ...prev].slice(0, 20));
        if (typeof data.totalAllocatedUsd === 'number') {
          setTotalAllocatedUsd(data.totalAllocatedUsd);
        }
        setStatusNotice(
          `Published ${created.tierName} dispatch ($${created.feeUsd.toLocaleString()}) to RSS (/feed.xml) and Search Sitemap (/sitemap.xml).`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish paid ad dispatch.');
    } finally {
      setPublishing(false);
    }
  };

  const handleToggleAutopilot = async () => {
    setError(null);
    try {
      const res = await fetch('/api/marketing/autopilot', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ enabled: !autopilot.enabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update Auto-Pilot scheduler.');
      if (data.autopilot) setAutopilot(data.autopilot as MarketingAutopilotState);
      setStatusNotice(
        !autopilot.enabled
          ? `Scheduled ad syndication enabled (${autopilot.tierName} · $${autopilot.feeUsd.toLocaleString()} / cycle every 6h).`
          : 'Scheduled Auto-Pilot paused (manual campaign publishing active).',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update Auto-Pilot scheduler.');
    }
  };

  const handleChangeAutopilotTier = async (nextTierId: AdTierId) => {
    setUpdatingAutopilotTier(true);
    setError(null);
    try {
      const res = await fetch('/api/marketing/autopilot', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ tierId: nextTierId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update Auto-Pilot tier.');
      if (data.autopilot) {
        const updated = data.autopilot as MarketingAutopilotState;
        setAutopilot(updated);
        setStatusNotice(
          `Auto-Pilot tier set to ${updated.tierName} ($${updated.feeUsd.toLocaleString()} ${selectedTier.cadence}).`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update Auto-Pilot tier.');
    } finally {
      setUpdatingAutopilotTier(false);
    }
  };

  const handleRunAutopilotCycleNow = async () => {
    setRunningCycle(true);
    setError(null);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/marketing/autopilot', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ runNow: true, tierId: selectedTier.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Scheduled ad cycle failed.');
      if (data.dispatch) {
        const created = data.dispatch as SyndicatedDispatch;
        setDispatches((prev) => [created, ...prev].slice(0, 20));
        setStatusNotice(
          `${created.tierName} ad cycle completed ($${created.feeUsd.toLocaleString()}): ${created.sector} published live.`,
        );
      }
      if (typeof data.totalAllocatedUsd === 'number') {
        setTotalAllocatedUsd(data.totalAllocatedUsd);
      }
      if (data.autopilot) setAutopilot(data.autopilot as MarketingAutopilotState);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run scheduled ad cycle.');
    } finally {
      setRunningCycle(false);
    }
  };

  const activePost = useMemo(() => {
    if (!campaign) return null;
    return campaign.posts.find((p) => p.platform === activePlatform) ?? campaign.posts[0] ?? null;
  }, [campaign, activePlatform]);

  const handleCopyText = async (id: string, text: string) => {
    const copied = await copyToClipboardSafely(text);
    if (copied) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } else {
      setStatusNotice('Copy shortcut blocked by browser frame — select and copy text manually.');
    }
  };

  const shareOrigin = getPublicOrigin();

  const buildShareIntentUrl = (platform: MarketingPlatformId, headline: string, body: string, ctaUrl: string): string => {
    const encodedUrl = encodeURIComponent(ctaUrl);
    const shortText = encodeURIComponent(`${headline}\n\n${body.slice(0, 200)}`);
    switch (platform) {
      case 'linkedin':
        return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
      case 'x':
        return `https://twitter.com/intent/tweet?text=${encodeURIComponent(body.slice(0, 250))}&url=${encodedUrl}`;
      case 'whatsapp':
        return `https://wa.me/?text=${encodeURIComponent(body)}`;
      case 'reddit':
        return `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodeURIComponent(headline)}`;
      case 'medium':
        return `https://medium.com/new-story`;
      default:
        return `mailto:?subject=${encodeURIComponent(headline)}&body=${shortText}`;
    }
  };

  return (
    <section id="self-marketing" className="mx-auto max-w-[1200px] px-6 py-20 border-t border-white/10">
      {/* Header & Commercial Advertising Controls */}
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
            <Megaphone className="h-4 w-4" />
            <span>Tiered Advertising Engine · From $49 Starter to $4,800 Premium</span>
          </div>
          <h2
            className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
            style={{ textWrap: 'balance' }}
          >
            Scale your campaigns from lower-entry ad slots to flagship global syndication.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A1A1AA]">
            Select an advertising tier below—starting at $49 Starter Boost up to $4,800 Sovereign Premium—to generate multi-platform ad copy, allocate campaign placement, and syndicate directly to Google Search and RSS discovery channels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleAutopilot}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              autopilot.enabled
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-white/15 bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span>Auto-Pilot: {autopilot.enabled ? 'ON (Every 6h)' : 'PAUSED'}</span>
          </button>

          <button
            type="button"
            onClick={handleRunAutopilotCycleNow}
            disabled={runningCycle}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap shrink-0 tabular-nums"
          >
            {runningCycle ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            <span>
              {runningCycle
                ? 'Publishing...'
                : `Publish ${selectedTier.name} ($${selectedTier.feeUsd.toLocaleString()})`}
            </span>
          </button>
        </div>
      </div>

      {/* Official Social Brand Card + Animated Global Ad Studio Previews */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-6">
          <OfficialBrandCard isOwnerAuthenticated={isOwnerAuthenticated} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
          <motion.div
            whileHover={{ y: -2 }}
            className="overflow-hidden rounded-xl border border-white/15 bg-[#121626]"
          >
            <AnimatedImage
              src={ASSETS.broadcastStudioStage}
              alt="5K Broadcast & Social Media Syndication Control Room"
              loading="lazy"
              variant="orbitPulse"
              overlayMode="opticScan"
              showMotionToggle
              containerClassName="aspect-[16/10] w-full border-b border-white/10"
            />
            <div className="p-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                6-Platform Auto-Syndication
              </p>
              <p className="mt-1 text-xs text-[#CBD5E1]">
                Instant ad distribution across LinkedIn, X, WhatsApp, Reddit, Shorts &amp; Google RSS feeds.
              </p>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            className="overflow-hidden rounded-xl border border-white/15 bg-[#121626]"
          >
            <AnimatedImage
              src={ASSETS.mallGrandPlazaAtrium}
              alt="Market Hub Mall Billboard & Commercial Atrium Network"
              loading="lazy"
              variant="prismPulse"
              overlayMode="quantumMesh"
              showMotionToggle
              containerClassName="aspect-[16/10] w-full border-b border-white/10"
            />
            <div className="p-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                26-Wing Mall &amp; Search Reach
              </p>
              <p className="mt-1 text-xs text-[#CBD5E1]">
                Promotes across Supermarkets, Fashion, Banks, Hotels &amp; Cinemas at smartforxintelligent.com.
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Lower-to-Premium Advertising Fee Tier Selector */}
      <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <p className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">
            Advertising Rate Card · Lower Entry to Sovereign Premium
          </p>
          <p className="font-mono text-xs text-[#D4AF37] tabular-nums">
            Active Selection: {selectedTier.name} (${selectedTier.feeUsd.toLocaleString()} {selectedTier.cadence})
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {adTiers.map((tier) => {
            const isSelected = tier.id === selectedTier.id;
            const isPremium = tier.id === 'premium';
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => handleSelectTier(tier.id)}
                className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                    : 'border-white/10 bg-[#111114] hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                      {tier.id === 'starter'
                        ? 'Lower Tier'
                        : isPremium
                          ? 'Premium Flagship'
                          : `${tier.platformsCount}-Network Tier`}
                    </span>
                    <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                      {tier.platformsCount} {tier.platformsCount === 1 ? 'Channel' : 'Channels'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold text-[#FAFAFA]">{tier.name}</h3>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
                      ${tier.feeUsd.toLocaleString()}
                    </span>
                    <span className="text-xs text-[#71717A]">{tier.cadence}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">{tier.tagline}</p>
                </div>

                <div className="mt-4 border-t border-white/10 pt-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#D4D4D8]">{tier.placementLabel}</span>
                  <span
                    className={`font-mono text-[11px] font-semibold whitespace-nowrap ${
                      isSelected ? 'text-[#D4AF37]' : 'text-[#71717A] group-hover:text-[#FAFAFA]'
                    }`}
                  >
                    {isSelected ? 'Selected' : 'Select'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Commercial KPI & Discovery Telemetry Strip */}
      <div className="mt-8 grid gap-6 border-y border-white/10 py-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs text-[#71717A]">Selected Campaign Fee</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
            ${selectedTier.feeUsd.toLocaleString()}
          </p>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            {selectedTier.name} · {selectedTier.platformsCount} channels included
          </p>
        </div>
        <div>
          <p className="text-xs text-[#71717A]">Allocated Ad Spend Ledger</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
            ${totalAllocatedUsd.toLocaleString()}
          </p>
          <p className="mt-0.5 text-xs text-[#A1A1AA] tabular-nums">
            Across {dispatches.length} active ad dispatches
          </p>
        </div>
        <div>
          <p className="text-xs text-[#71717A]">Scheduled Auto-Pilot Rate</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
            ${autopilot.feeUsd.toLocaleString()}
          </p>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#A1A1AA]">
            <span>{autopilot.cyclesCompleted} cycles ·</span>
            <select
              aria-label="Auto-Pilot Advertising Tier"
              value={autopilot.tierId}
              disabled={updatingAutopilotTier}
              onChange={(e) => handleChangeAutopilotTier(e.target.value as AdTierId)}
              className="rounded border border-white/15 bg-[#09090B] px-1.5 py-0.5 font-mono text-[11px] text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            >
              {adTiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (${t.feeUsd.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <p className="text-xs text-[#71717A]">Public Discovery Feeds (Click to Inspect)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a
              href="/feed.xml"
              target="_blank"
              rel="noopener noreferrer"
              title="Public RSS news feed syndicated to partner networks"
              className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/40 bg-[#09090B] px-2.5 py-1 font-mono text-[11px] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
            >
              <Rss className="h-3 w-3" />
              News Feed
            </a>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              title="Search engine page map for Google and Bing"
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#09090B] px-2.5 py-1 font-mono text-[11px] text-[#FAFAFA] hover:border-[#D4AF37] whitespace-nowrap"
            >
              <Globe2 className="h-3 w-3" />
              Search Map
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              title="Crawler directives for search and indexing networks"
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#09090B] px-2.5 py-1 font-mono text-[11px] text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA] whitespace-nowrap"
            >
              Crawler Rules
            </a>
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Left Campaign Builder | Right Paid Advertising Ledger */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left: Tiered Ad Campaign Builder & Multi-Channel Preview */}
        <div className="rounded-xl border border-white/10 bg-[#111114] p-7 lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FAFAFA]">
                Step 1 · Configure Paid Ad Campaign ({selectedTier.name})
              </h3>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">{selectedTier.reachSummary}</p>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-xs text-[#D4AF37] tabular-nums">
              <CreditCard className="h-3.5 w-3.5" />
              <span>Fee: ${selectedTier.feeUsd.toLocaleString()}</span>
            </div>
          </div>

          <form onSubmit={handleGenerateCampaign} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="mkt-sector" className="block text-xs font-medium text-[#A1A1AA]">
                  Industry to Promote
                </label>
                <select
                  id="mkt-sector"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind.id} value={ind.name}>
                      {ind.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="mkt-email" className="block text-xs font-medium text-[#A1A1AA]">
                  Billing Contact Email (Optional)
                </label>
                <input
                  id="mkt-email"
                  type="email"
                  value={advertiserEmail}
                  onChange={(e) => setAdvertiserEmail(e.target.value)}
                  placeholder="campaigns@organization.com"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="mkt-angle" className="block text-xs font-medium text-[#A1A1AA]">
                Campaign Offer &amp; Key Message
              </label>
              <input
                id="mkt-angle"
                type="text"
                value={angle}
                onChange={(e) => setAngle(e.target.value)}
                placeholder="14-day forecasting & 100% partner commissions"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={generating}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap shrink-0 tabular-nums"
              >
                {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>
                  {generating
                    ? 'Preparing Ad Creative...'
                    : `Create ${selectedTier.name} Ad ($${selectedTier.feeUsd.toLocaleString()})`}
                </span>
              </button>

              {campaign && (
                <button
                  type="button"
                  onClick={handlePublishToFeed}
                  disabled={publishing}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/60 px-4 py-2.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-60 whitespace-nowrap shrink-0 tabular-nums"
                >
                  {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rss className="h-3.5 w-3.5" />}
                  <span>
                    {publishing
                      ? 'Publishing Dispatch...'
                      : `Publish ${campaign.tierName} ($${campaign.feeUsd.toLocaleString()})`}
                  </span>
                </button>
              )}
            </div>
          </form>

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">{error}</div>
          )}
          {statusNotice && (
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              {statusNotice}
            </div>
          )}

          {/* Platform Tabs & Paid Placement Preview */}
          {campaign && activePost ? (
            <div className="space-y-4 border-t border-white/10 pt-5">
              <div className="flex flex-wrap gap-1.5 rounded-lg border border-white/10 bg-[#09090B] p-1">
                {PLATFORM_TABS.filter((tab) => campaign.posts.some((p) => p.platform === tab.id)).map((tab) => {
                  const active = tab.id === activePost.platform;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActivePlatform(tab.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active ? 'bg-[#D4AF37] text-[#09090B] font-semibold' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border border-white/10 bg-[#09090B] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                    {activePost.label} · {campaign.campaignId}
                  </span>
                  <span className="font-mono text-[11px] text-emerald-400 tabular-nums">
                    {campaign.tierName} · ${campaign.feeUsd.toLocaleString()} {campaign.cadence}
                  </span>
                </div>

                <h3 className="font-display text-base font-semibold text-[#FAFAFA]">{activePost.headline}</h3>
                <p className="whitespace-pre-line text-xs leading-relaxed text-[#D4D4D8]">{activePost.body}</p>

                {activePost.hashtags.length > 0 && (
                  <p className="font-mono text-[11px] text-[#D4AF37]">{activePost.hashtags.join(' ')}</p>
                )}

                <div className="flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        activePost.platform,
                        `${activePost.body}\n\n${activePost.hashtags.join(' ')}`.trim(),
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
                  >
                    {copiedId === activePost.platform ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#D4AF37]" />
                    )}
                    <span>{copiedId === activePost.platform ? 'Copied Post + Link' : 'Copy Ad Copy & Link'}</span>
                  </button>

                  <a
                    href={buildShareIntentUrl(
                      activePost.platform,
                      activePost.headline,
                      activePost.body,
                      activePost.ctaUrl || `${shareOrigin}/?utm_source=${activePost.platform}&utm_medium=paid_ad`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Launch on {PLATFORM_TABS.find((t) => t.id === activePost.platform)?.label}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-white/10 bg-[#09090B] p-5 text-xs leading-relaxed text-[#A1A1AA]">
              Choose any tier from <strong className="text-[#FAFAFA]">Starter Boost ($49)</strong> up to{' '}
              <strong className="text-[#FAFAFA]">Sovereign Premium ($4,800)</strong> above, then click{' '}
              <strong className="text-[#FAFAFA]">
                Create {selectedTier.name} Ad (${selectedTier.feeUsd.toLocaleString()})
              </strong>{' '}
              to generate commercial creative and publish directly to the live syndication feed (
              <code className="text-[#D4AF37]">/feed.xml</code>).
            </div>
          )}
        </div>

        {/* Right: Live Advertising & Syndication Ledger */}
        <div className="rounded-xl border border-white/10 bg-[#111114] p-7 lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FAFAFA]">
                Live Advertising &amp; Fee Ledger
              </h3>
              <p className="text-xs text-[#71717A]">
                Verified placements, fee allocations, and active search syndication pings
              </p>
            </div>
            <Rss className="h-4 w-4 text-[#D4AF37]" />
          </div>

          <div className="max-h-[460px] space-y-4 overflow-y-auto pr-1">
            {dispatches.map((item) => (
              <article key={item.id} className="border-b border-white/10 pb-4 last:border-b-0">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-[#D4AF37]">
                    {item.sector} · {item.tierName}
                  </span>
                  <span className="text-emerald-400 tabular-nums">
                    ${(item.feeUsd || 0).toLocaleString()} · {item.billingStatus}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#71717A]">
                  <span>
                    {item.sourceMode === 'autopilot' ? 'AUTO-PILOT' : 'MANUAL'} ·{' '}
                    {new Date(item.publishedAt).toLocaleDateString()}
                  </span>
                  {item.advertiserEmailMasked && <span>Billing: {item.advertiserEmailMasked}</span>}
                </div>
                <h4 className="mt-1.5 font-display text-sm font-semibold text-[#FAFAFA]">{item.headline}</h4>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">{item.summary}</p>
                <div className="mt-2 space-y-1">
                  {item.pingResults.map((ping) => (
                    <p key={ping.channel} className="font-mono text-[10px] text-emerald-400/90">
                      ✓ {ping.channel}: {ping.status}
                    </p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
