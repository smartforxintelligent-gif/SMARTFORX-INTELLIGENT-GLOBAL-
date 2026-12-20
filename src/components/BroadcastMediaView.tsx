import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  Globe2,
  Headphones,
  Layers,
  Mic,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Rss,
  Send,
  Settings2,
  Share2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Tv,
  Video,
  Volume2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS, INDUSTRIES } from '../data/smartforxData';
import type {
  AppRoute,
  BroadcastChannelLink,
  BroadcastFormatId,
  BroadcastMediaDispatch,
  BroadcastPlatformCategory,
  BroadcastProductionResponse,
} from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { getPublicOrigin } from '../utils/publicDomain';
import { copyToClipboardSafely, downloadCsvFile, generateQrDataUrl } from '../utils/qrAndExport';
import { base64AudioToBlobUrl, unlockBrowserAudioGesture } from '../utils/biometricAndVoice';
import { useSiteContent } from '../utils/siteContentConfig';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';
import AnimatedNumber from './AnimatedNumber';
import LiveBroadcastRecorder from './LiveBroadcastRecorder';
import StudioEquipmentRack from './StudioEquipmentRack';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';

function safeHttpUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fallback handled below
  }
  return '#';
}

interface BroadcastMediaViewProps {
  onNavigate: (route: AppRoute) => void;
  boardToken?: string | null;
  allowInlineEdit?: boolean;
}

const STUDIO_VISUAL_SUITES: {
  id: string;
  label: string;
  caption: string;
  src: string;
  defaultVariant: AnimatedImageVariant;
  defaultOverlay: AnimatedOverlayMode;
}[] = [
  {
    id: 'stage',
    label: '5K Broadcast Command Stage',
    caption: 'Obsidian glass keynote newsroom with wide telemetry wave wall and jib cinema crane',
    src: ASSETS.broadcastStudioStage,
    defaultVariant: 'cinematicParallax',
    defaultOverlay: 'opticScan',
  },
  {
    id: 'uplink',
    label: 'Global 5K Satellite Uplink Wall',
    caption: 'Curved meridian signal master control room routing low-latency video across 195 nations',
    src: ASSETS.broadcastSatelliteUplink,
    defaultVariant: 'horizonSweep',
    defaultOverlay: 'meridianArc',
  },
  {
    id: 'interview',
    label: 'Executive Interview Lounge',
    caption: 'Sculpted charcoal leather chairs, brushed brass lighting & 5K cinema pedestal camera',
    src: ASSETS.broadcastInterviewLounge,
    defaultVariant: 'panRight',
    defaultOverlay: 'specular',
  },
  {
    id: 'mastering',
    label: '510 kbps Vocal Mastering Console',
    caption: 'Warm VU studio analog-digital console for crisp high-definition voice clarity',
    src: ASSETS.broadcastMasteringAudio,
    defaultVariant: 'float',
    defaultOverlay: 'vaultRadar',
  },
  {
    id: 'podcast',
    label: 'Executive Podcast & Audio Suite',
    caption: 'Acoustic walnut spatial audio suite with twin brushed-gold broadcast condenser mics',
    src: ASSETS.broadcastPodcastSuite,
    defaultVariant: 'orbitPulse',
    defaultOverlay: 'meridianArc',
  },
  {
    id: 'control',
    label: 'Live Streaming Control Wall',
    caption: 'Multi-camera live tally desk with motorized mixing faders and global feed routing',
    src: ASSETS.broadcastLiveControl,
    defaultVariant: 'kenBurns',
    defaultOverlay: 'telemetryGrid',
  },
  {
    id: 'reels',
    label: 'Vertical Reels & Shorts Rig',
    caption: 'Precision vertical mirrorless cinema rig with wireless dual lavaliers for 60s dispatches',
    src: ASSETS.broadcastMobileRig,
    defaultVariant: 'prismBreathe',
    defaultOverlay: 'vaultRadar',
  },
  {
    id: 'holo-telemetry-desk',
    label: 'Holographic Director Control Desk',
    caption: 'Tactile spatial switcher routing multi-cam 5K ISO streams and live AI subtitling',
    src: ASSETS.tactileHoloWorkstation,
    defaultVariant: 'orbitPulse',
    defaultOverlay: 'telemetryGrid',
  },
  {
    id: 'orbital-relay-pod',
    label: 'Autonomous Orbital Telecom Relay',
    caption: 'Low-orbit Ka-band & fiber redundancy array carrying encrypted international newsroom feeds',
    src: ASSETS.aerospaceDroneDepot,
    defaultVariant: 'horizonSweep',
    defaultOverlay: 'meridianArc',
  },
];

const ANIMATION_MODES: { id: AnimatedImageVariant; label: string }[] = [
  { id: 'cinematicParallax', label: 'Parallax Drift' },
  { id: 'kenBurns', label: 'Ken Burns Zoom' },
  { id: 'orbitPulse', label: 'Orbit Breathe' },
  { id: 'horizonSweep', label: 'Horizon Pan' },
  { id: 'prismBreathe', label: 'Prism Tilt' },
  { id: 'panRight', label: 'Dolly Track' },
  { id: 'float', label: 'Studio Float' },
];

const OVERLAY_MODES: { id: AnimatedOverlayMode; label: string }[] = [
  { id: 'opticScan', label: 'Optic Scanline' },
  { id: 'telemetryGrid', label: 'Telemetry Grid' },
  { id: 'meridianArc', label: 'Meridian Arcs' },
  { id: 'vaultRadar', label: 'Radar Rings' },
  { id: 'specular', label: 'Gold Sweep' },
];

const FORMAT_OPTIONS: { id: BroadcastFormatId; label: string; badge: string }[] = [
  { id: 'omni-drop', label: 'All-Platforms Drop', badge: '14 Channels' },
  { id: 'live-tv', label: 'Live Broadcast / Keynote', badge: '5K Simulcast' },
  { id: 'podcast', label: 'Executive Podcast', badge: 'Spatial Audio' },
  { id: 'short-video', label: 'Short-Form Reels & TikTok', badge: 'Vertical 9:16' },
  { id: 'press-wire', label: 'Global Press Wire', badge: 'Syndicated XML' },
];

const CATEGORY_FILTERS: ('All' | BroadcastPlatformCategory)[] = [
  'All',
  'Video & Live',
  'Social & Community',
  'Audio & Podcasts',
  'Publishing & Feeds',
];

const VOICE_OPTIONS = [
  { id: 'Charon', label: 'Charon · Lead News Anchor' },
  { id: 'Kore', label: 'Kore · Executive Host' },
  { id: 'Fenrir', label: 'Fenrir · Keynote Commander' },
  { id: 'Zephyr', label: 'Zephyr · Podcast Narration' },
  { id: 'Puck', label: 'Puck · Short-Form Host' },
];

function getPlatformIcon(category: BroadcastPlatformCategory) {
  switch (category) {
    case 'Video & Live':
      return Tv;
    case 'Audio & Podcasts':
      return Headphones;
    case 'Publishing & Feeds':
      return Rss;
    case 'Social & Community':
    default:
      return Share2;
  }
}

export default function BroadcastMediaView({ onNavigate, boardToken = null, allowInlineEdit = false }: BroadcastMediaViewProps) {
  const siteContent = useSiteContent();
  const [channels, setChannels] = useState<BroadcastChannelLink[]>([]);
  const [dispatches, setDispatches] = useState<BroadcastMediaDispatch[]>([]);
  const [stats, setStats] = useState({
    connectedPlatforms: 14,
    totalPlatforms: 14,
    totalDispatches: 2,
    rssFeedUrl: '/feed.xml',
    sitemapUrl: '/sitemap.xml',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Gallery animation preview & show clock state
  const [activeSuiteId, setActiveSuiteId] = useState<string>('stage');
  const [activeAnimation, setActiveAnimation] = useState<AnimatedImageVariant>('cinematicParallax');
  const [activeOverlay, setActiveOverlay] = useState<AnimatedOverlayMode>('opticScan');
  const [autoReel, setAutoReel] = useState<boolean>(true);
  const [showTimerSec, setShowTimerSec] = useState<number>(900);
  const [showTimerRunning, setShowTimerRunning] = useState<boolean>(false);
  const [broadcastQrUrl, setBroadcastQrUrl] = useState<string | null>(null);

  // Platform directory filter & owner editor
  const [categoryFilter, setCategoryFilter] = useState<'All' | BroadcastPlatformCategory>('All');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingChannelId, setEditingChannelId] = useState<string | null>(null);
  const [editHandle, setEditHandle] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [savingChannel, setSavingChannel] = useState(false);

  // Broadcast producer state
  const [format, setFormat] = useState<BroadcastFormatId>('omni-drop');
  const [title, setTitle] = useState('SMARTFORX Global Launch: 195-Country Intelligent Backbone & Market Hub');
  const [sector, setSector] = useState(INDUSTRIES[0]?.name || 'Hospital');
  const [keyMessage, setKeyMessage] = useState(
    'Uniting 195 national edge corridors, 18-layer predictive replenishment, and multi-platform Market Hub commerce in real time.',
  );
  const [producing, setProducing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);
  const [production, setProduction] = useState<BroadcastProductionResponse | null>(null);

  // Teleprompter + Audio Voiceover state
  const [teleprompterText, setTeleprompterText] = useState(
    'Good evening to enterprise operators and partners across 195 countries. Welcome to the SMARTFORX INTELLIGENT Broadcast Studio. Today we demonstrate how one intelligent backbone synchronizes real-time predictive telemetry, automated Market Hub logistics, and direct multi-platform communications across every major media channel simultaneously.',
  );
  const [prompterPlaying, setPrompterPlaying] = useState(false);
  const [prompterWpm, setPrompterWpm] = useState(115);
  const [prompterMirror, setPrompterMirror] = useState(false);
  const [voiceName, setVoiceName] = useState('Charon');
  const [synthesizingAudio, setSynthesizingAudio] = useState(false);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [audioLatencyMs, setAudioLatencyMs] = useState<number | null>(null);
  const [activeBriefTab, setActiveBriefTab] = useState<'teleprompter' | 'podcast' | 'reels' | 'press'>('teleprompter');

  const prompterBoxRef = useRef<HTMLDivElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/broadcast/overview');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load broadcast studio overview.');
      setChannels(Array.isArray(data.channels) ? data.channels : []);
      setDispatches(Array.isArray(data.dispatches) ? data.dispatches : []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Broadcast Media backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  // Generate QR code for direct mobile broadcast link sharing
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const shareTarget = `${getPublicOrigin()}/#broadcast`;
    generateQrDataUrl(shareTarget)
      .then((url) => setBroadcastQrUrl(url))
      .catch(() => {});
  }, []);

  // Auto-cycle studio animated suites reel
  useEffect(() => {
    if (!autoReel) return;
    const timer = window.setInterval(() => {
      setActiveSuiteId((prevId) => {
        const idx = STUDIO_VISUAL_SUITES.findIndex((s) => s.id === prevId);
        const next = STUDIO_VISUAL_SUITES[(idx + 1) % STUDIO_VISUAL_SUITES.length];
        setActiveAnimation(next.defaultVariant);
        setActiveOverlay(next.defaultOverlay);
        return next.id;
      });
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoReel]);

  // Run-of-show broadcast timer
  useEffect(() => {
    if (!showTimerRunning) return;
    const timer = window.setInterval(() => {
      setShowTimerSec((prev) => {
        if (prev <= 1) {
          setShowTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [showTimerRunning]);

  // Smooth auto-scroll teleprompter interval
  useEffect(() => {
    if (!prompterPlaying) return;
    const pixelsPerTick = Math.max(0.6, (prompterWpm / 110) * 1.45);
    const timer = window.setInterval(() => {
      const el = prompterBoxRef.current;
      if (!el) return;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        setPrompterPlaying(false);
        return;
      }
      el.scrollTop += pixelsPerTick;
    }, 35);
    return () => window.clearInterval(timer);
  }, [prompterPlaying, prompterWpm]);

  const activeSuite = useMemo(
    () => STUDIO_VISUAL_SUITES.find((s) => s.id === activeSuiteId) || STUDIO_VISUAL_SUITES[0],
    [activeSuiteId],
  );

  const filteredChannels = useMemo(() => {
    if (categoryFilter === 'All') return channels;
    return channels.filter((c) => c.category === categoryFilter);
  }, [channels, categoryFilter]);

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyToClipboardSafely(text);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2200);
    }
  };

  const buildShareLinkForChannel = (ch: BroadcastChannelLink): string => {
    const postMatch = production?.platformPosts.find((p) => p.channelId === ch.id);
    if (postMatch?.launchShareUrl) return postMatch.launchShareUrl;

    const origin = getPublicOrigin();
    const pageUrl = `${origin}/#broadcast`;
    if (ch.shareUrlTemplate.startsWith('/')) {
      return `${origin}${ch.shareUrlTemplate}`;
    }
    const shareMsg = `${title} — ${keyMessage}`.slice(0, 220);
    return ch.shareUrlTemplate
      .replace(/\{url\}/g, encodeURIComponent(pageUrl))
      .replace(/\{title\}/g, encodeURIComponent(title))
      .replace(/\{text\}/g, encodeURIComponent(shareMsg));
  };

  const handleProducePack = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setProducing(true);
    setError(null);
    setPublishNotice(null);
    try {
      const res = await fetch('/api/broadcast/produce', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ format, title, sector, keyMessage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not produce broadcast package.');
      const prod = data as BroadcastProductionResponse;
      setProduction(prod);
      setTeleprompterText(prod.teleprompterScript);
      if (prompterBoxRef.current) prompterBoxRef.current.scrollTop = 0;
      setPublishNotice(`Produced synchronized pack (${prod.productionId}) across ${prod.platformPosts.length} platforms.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate broadcast script.');
    } finally {
      setProducing(false);
    }
  };

  const handlePublishDispatch = async () => {
    setPublishing(true);
    setError(null);
    setPublishNotice(null);
    try {
      const summary = production?.summary || `${title} — ${keyMessage}`;
      const connectedIds = channels.filter((c) => c.connected).map((c) => c.id);
      const res = await fetch('/api/broadcast/dispatch', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          format,
          title,
          sector,
          summary,
          teleprompterScript: teleprompterText,
          channelsTargeted: connectedIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish broadcast dispatch.');
      if (data.dispatch) {
        setDispatches((prev) => [data.dispatch as BroadcastMediaDispatch, ...prev]);
        setStats((prev) => ({
          ...prev,
          totalDispatches: typeof data.totalDispatches === 'number' ? data.totalDispatches : prev.totalDispatches + 1,
        }));
        setPublishNotice(
          `Broadcast archived & synced (${(data.dispatch as BroadcastMediaDispatch).digest}) across ${(data.dispatch as BroadcastMediaDispatch).platformsCount} connected platforms.`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to dispatch broadcast.');
    } finally {
      setPublishing(false);
    }
  };

  const handleSynthesizeVoice = async () => {
    unlockBrowserAudioGesture();
    setSynthesizingAudio(true);
    setError(null);
    try {
      const res = await fetch('/api/broadcast/voice-preview', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          script: teleprompterText,
          voiceName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Voiceover synthesis unavailable.');
      if (data.audioBase64) {
        const mime = typeof data.mimeType === 'string' ? data.mimeType : 'audio/wav';
        const blobUrl = base64AudioToBlobUrl(data.audioBase64 as string, mime);
        if (audioSrc && audioSrc.startsWith('blob:')) {
          URL.revokeObjectURL(audioSrc);
        }
        setAudioSrc(blobUrl);
        setAudioLatencyMs(typeof data.latencyMs === 'number' ? data.latencyMs : null);
        window.setTimeout(() => {
          audioElRef.current?.play().catch(() => {});
        }, 60);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to synthesize broadcast audio.');
    } finally {
      setSynthesizingAudio(false);
    }
  };

  const handleSaveChannelEdit = async (channelId: string) => {
    if (!boardToken) return;
    setSavingChannel(true);
    setError(null);
    try {
      const res = await fetch(`/api/broadcast/channels/${encodeURIComponent(channelId)}`, {
        method: 'PATCH',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          'X-Board-Token': boardToken,
        }),
        body: JSON.stringify({
          handleOrEndpoint: editHandle,
          channelUrl: editUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update channel link.');
      if (data.channel) {
        setChannels((prev) => prev.map((c) => (c.id === channelId ? (data.channel as BroadcastChannelLink) : c)));
      }
      setEditingChannelId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update channel link.');
    } finally {
      setSavingChannel(false);
    }
  };

  const handleToggleChannelConnected = async (ch: BroadcastChannelLink) => {
    if (!boardToken) return;
    try {
      const res = await fetch(`/api/broadcast/channels/${encodeURIComponent(ch.id)}`, {
        method: 'PATCH',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          'X-Board-Token': boardToken,
        }),
        body: JSON.stringify({ connected: !ch.connected }),
      });
      const data = await res.json();
      if (res.ok && data.channel) {
        setChannels((prev) => {
          const updated = prev.map((c) => (c.id === ch.id ? (data.channel as BroadcastChannelLink) : c));
          setStats((st) => ({ ...st, connectedPlatforms: updated.filter((u) => u.connected).length }));
          return updated;
        });
      }
    } catch {
      // Non-fatal
    }
  };

  const handleExportPressKitCsv = () => {
    const headers = [
      'DispatchID',
      'Format',
      'Title',
      'Sector',
      'PlatformsTargeted',
      'Channels',
      'Digest',
      'PublishedAt',
      'Summary',
    ];
    const rows = dispatches.map((d) => [
      d.id,
      d.formatLabel,
      d.title,
      d.sector,
      d.platformsCount,
      d.channelsTargeted.join(' | '),
      d.digest,
      d.publishedAt,
      d.summary,
    ]);
    downloadCsvFile('smartforx-broadcast-media-archive.csv', headers, rows);
  };

  return (
    <div className="bg-transparent text-[#FAFAFA]">
      {/* Hero Animated Broadcast Stage */}
      <section className="mx-auto max-w-[1280px] px-6 pt-12 pb-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              <Radio className="h-3.5 w-3.5" />
              <span>Global Broadcast Media Studio</span>
            </div>
            <h1
              className="font-display text-3xl font-bold tracking-[-0.025em] leading-[1.08] text-[#FAFAFA] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              {siteContent.broadcastTitle}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
              {siteContent.broadcastSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => document.getElementById('live-studio-recorder')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#06070B] shadow-[0_10px_28px_-10px_rgba(212,175,55,0.65)] transition-all hover:bg-[#E5C65C] whitespace-nowrap shrink-0"
              >
                <Video className="h-4 w-4" />
                <span>5K Live Video &amp; Audio Recorder</span>
              </button>
              <button
                type="button"
                onClick={() => document.getElementById('broadcast-platforms')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.03] px-4 text-sm font-medium text-[#FAFAFA] backdrop-blur-md transition-colors hover:border-[#D4AF37]/50 hover:text-[#FCD34D] whitespace-nowrap shrink-0"
              >
                <Globe2 className="h-4 w-4 text-[#D4AF37]" />
                <span>All 14 Platform Links</span>
              </button>
              <button
                type="button"
                onClick={() => document.getElementById('broadcast-producer')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.1] bg-transparent px-4 text-sm font-medium text-[#CBD5E1] transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-4 w-4 text-[#D4AF37]" />
                <span>Script &amp; Teleprompter</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-2 shadow-[0_32px_90px_-28px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
              <AnimatedImage
                src={ASSETS.broadcastStudioStage}
                alt="SMARTFORX 5K Broadcast Television & Obsidian Command Studio"
                variant="cinematicParallax"
                overlayMode="opticScan"
                fetchPriority="high"
                containerClassName="aspect-video w-full rounded-xl"
              >
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#06070B] via-[#06070B]/65 to-transparent p-5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FCD34D]">
                    Studio Stage 01 · 5K UHD Simulcast Wall
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#FAFAFA]">
                    5K Cinema Recording · 510 kbps Studio Audio · 14-Platform Link Dispatch
                  </p>
                </div>
              </AnimatedImage>
            </div>
          </div>
        </div>

        {/* Single-Level Proof Strip */}
        <div className="mt-10 grid grid-cols-2 divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080A11]/82 backdrop-blur-xl sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Linked Media Platforms</p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#FCD34D] tabular-nums">
              <AnimatedNumber value={stats.connectedPlatforms} duration={0.6} /> / {stats.totalPlatforms}
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Published Broadcasts</p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
              <AnimatedNumber value={stats.totalDispatches} duration={0.6} />
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Animated Studio Rigs</p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-300 tabular-nums">7 Live Suites</p>
          </div>
          <div className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Open Syndication Feeds</p>
            <div className="mt-1.5 flex items-center gap-3 text-xs font-mono">
              <a
                href={stats.rssFeedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#D4AF37] hover:underline"
              >
                RSS <ExternalLink className="h-3 w-3" />
              </a>
              <span className="text-white/25">/</span>
              <a
                href={stats.sitemapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#FAFAFA] hover:text-[#D4AF37] hover:underline"
              >
                Sitemap <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Hardware-Grade 5K Live Studio Video & Vocal DSP Recorder */}
      <LiveBroadcastRecorder broadcastTitle={title} broadcastSector={sector} />

      {/* Interactive Animated Studio Imagery Showcase */}
      <section className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
              Animated 5K Studio Suites &amp; Motion Reel
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
              7 interactive broadcast environments with custom camera motion &amp; optical overlays.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoReel((r) => !r)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                autoReel
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                  : 'border-white/15 bg-[#111114] text-[#FAFAFA] hover:border-[#D4AF37]'
              }`}
            >
              {autoReel ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{autoReel ? 'Auto-Reel Active' : 'Play Auto-Reel'}</span>
            </button>
          </div>
        </div>

        {false && (
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-white/10 bg-[#111114] p-1">
            {ANIMATION_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setAutoReel(false);
                  setActiveAnimation(mode.id);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeAnimation === mode.id
                    ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-white/10 bg-[#111114] p-1">
            {OVERLAY_MODES.map((ov) => (
              <button
                key={ov.id}
                type="button"
                onClick={() => {
                  setAutoReel(false);
                  setActiveOverlay(ov.id);
                }}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeOverlay === ov.id
                    ? 'border border-[#D4AF37]/60 bg-[#18181D] text-[#D4AF37]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {ov.label}
              </button>
            ))}
          </div>
        </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-xl border border-white/10 bg-[#111114] p-2">
              <AnimatedImage
                key={`${activeSuite.id}-${activeAnimation}-${activeOverlay}`}
                src={activeSuite.src}
                alt={activeSuite.label}
                variant={activeAnimation}
                overlayMode={activeOverlay}
                showMotionToggle
                containerClassName="aspect-[4/3] w-full rounded-lg"
              >
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0E1220]/85 via-[#0E1220]/30 to-transparent p-5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber-300">
                    {activeSuite.label} · {ANIMATION_MODES.find((m) => m.id === activeAnimation)?.label}
                  </p>
                  <p className="mt-1 text-sm text-white">{activeSuite.caption}</p>
                </div>
              </AnimatedImage>
            </div>

            {/* Live Show Clock + Broadcast Room QR Link Strip */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                    Run-of-Show Timer
                  </span>
                  <div className="flex items-center gap-1 text-[11px] font-mono">
                    {[300, 900, 1800].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => {
                          setShowTimerRunning(false);
                          setShowTimerSec(sec);
                        }}
                        className="rounded border border-white/15 px-2 py-0.5 text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA]"
                      >
                        {sec / 60}m
                      </button>
                    ))}
                  </div>
                </div>
                <p className="mt-2 font-mono text-3xl font-bold text-[#FAFAFA] tabular-nums">
                  {String(Math.floor(showTimerSec / 60)).padStart(2, '0')}:
                  {String(showTimerSec % 60).padStart(2, '0')}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTimerRunning((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                  >
                    {showTimerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{showTimerRunning ? 'Hold Clock' : 'Start Show Clock'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTimerRunning(false);
                      setShowTimerSec(900);
                    }}
                    className="rounded-md border border-white/15 px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#111114] p-4">
                {broadcastQrUrl && (
                  <img
                    src={broadcastQrUrl}
                    alt="QR code linking to SMARTFORX Broadcast Media Studio"
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="pointer-events-none h-20 w-20 shrink-0 select-none rounded-lg border border-white/15 bg-white p-1"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                    Broadcast Studio Link &amp; QR
                  </p>
                  <p className="text-xs text-[#A1A1AA]">
                    Share one link or scan to open all 14 live media channels on mobile.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('studio-qr-link', `${getPublicOrigin()}/#broadcast`)
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                  >
                    {copiedKey === 'studio-qr-link' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === 'studio-qr-link' ? 'Studio Link Copied' : 'Copy Broadcast Hub URL'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 grid max-h-[600px] overflow-y-auto pr-1 grid-cols-1 gap-3">
            {STUDIO_VISUAL_SUITES.map((suite) => {
              const selected = suite.id === activeSuiteId;
              return (
                <button
                  key={suite.id}
                  type="button"
                  onClick={() => {
                    setAutoReel(false);
                    setActiveSuiteId(suite.id);
                    setActiveAnimation(suite.defaultVariant);
                    setActiveOverlay(suite.defaultOverlay);
                  }}
                  className={`group flex items-center gap-3.5 rounded-xl border p-2.5 text-left transition-colors ${
                    selected
                      ? 'border-[#D4AF37] bg-[#18181D]'
                      : 'border-white/10 bg-[#111114] hover:border-white/25'
                  }`}
                >
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-white/10">
                    <AnimatedImage
                      src={suite.src}
                      alt={suite.label}
                      variant={suite.defaultVariant}
                      overlayMode="specular"
                      interactiveTilt={false}
                      containerClassName="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-semibold text-[#FAFAFA] group-hover:text-[#D4AF37]">
                      {suite.label}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#A1A1AA] line-clamp-2">{suite.caption}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* All Platforms Direct Links Directory */}
      <section id="broadcast-platforms" className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
              All-Platforms Direct Link Hub
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
              Direct links to all 14 video, audio, social &amp; press platforms.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
              Open any destination channel directly, jump into its creator studio, or launch a pre-filled broadcast share intent carrying your headline and copy.
            </p>
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Verified Safe HTTPS Links · Protocol Checked</span>
            </div>
          </div>

          <div className="inline-flex flex-wrap gap-1.5 rounded-lg border border-white/10 bg-[#111114] p-1">
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">{error}</div>
        )}

        {loading ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div key={idx} className="h-44 rounded-xl border border-white/10 bg-[#111114] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredChannels.map((ch, idx) => {
              const Icon = getPlatformIcon(ch.category);
              const launchUrl = buildShareLinkForChannel(ch);
              const postMatch = production?.platformPosts.find((p) => p.channelId === ch.id);
              const copyPayload = postMatch
                ? `${postMatch.headline}\n\n${postMatch.caption}\n${postMatch.hashtags.join(' ')}`
                : `${title}\n${keyMessage}\n#SMARTFORX #OMNICORE`;
              const isEditing = editingChannelId === ch.id;

              return (
                <motion.article
                  key={ch.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.24) }}
                  className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-5 transition-colors hover:border-[#D4AF37]/45"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#18181D] text-[#D4AF37]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-sm font-semibold text-[#FAFAFA]">{ch.platform}</h3>
                          <p className="truncate font-mono text-[11px] text-[#A1A1AA]">
                            {ch.category} · {ch.handleOrEndpoint}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-mono font-medium shrink-0 ${
                          ch.connected ? 'text-emerald-400' : 'text-[#71717A]'
                        }`}
                      >
                        {ch.connected ? 'Linked' : 'Paused'}
                      </span>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-[#A1A1AA]">{ch.audienceReachLabel}</p>

                    {isEditing && boardToken && (
                      <div className="mt-3 space-y-2 rounded-lg border border-[#D4AF37]/35 bg-[#09090B] p-3">
                        <input
                          type="text"
                          value={editHandle}
                          onChange={(e) => setEditHandle(e.target.value)}
                          placeholder="Handle or Channel Label"
                          className="w-full rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={editUrl}
                          onChange={(e) => setEditUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={savingChannel}
                            onClick={() => handleSaveChannelEdit(ch.id)}
                            className="rounded bg-[#D4AF37] px-2.5 py-1 text-[11px] font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                          >
                            {savingChannel ? 'Saving...' : 'Save URL'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingChannelId(null)}
                            className="rounded border border-white/15 px-2.5 py-1 text-[11px] text-[#A1A1AA] hover:text-[#FAFAFA]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5">
                    <a
                      href={safeHttpUrl(ch.channelUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Open Channel</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href={safeHttpUrl(launchUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Send className="h-3 w-3" />
                      <span>Post Now</span>
                    </a>
                    <a
                      href={safeHttpUrl(ch.studioUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:border-white/25 hover:text-[#FAFAFA] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Studio</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(ch.id, copyPayload)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:border-[#D4AF37]/50 hover:text-[#FAFAFA] transition-colors whitespace-nowrap shrink-0"
                    >
                      {copiedKey === ch.id ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedKey === ch.id ? 'Copied' : 'Copy'}</span>
                    </button>

                    {allowInlineEdit && boardToken && (
                      <div className="ml-auto flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleChannelConnected(ch)}
                          className="rounded border border-white/10 px-2 py-1 text-[10px] font-mono text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA]"
                        >
                          {ch.connected ? 'Pause' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit ${ch.platform} link`}
                          onClick={() => {
                            setEditingChannelId(isEditing ? null : ch.id);
                            setEditHandle(ch.handleOrEndpoint);
                            setEditUrl(ch.channelUrl);
                          }}
                          className="rounded border border-white/10 p-1 text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                        >
                          <Settings2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      <StudioEquipmentRack mode="broadcast" boardToken={boardToken} />

      {/* AI Broadcast Production Studio & Interactive Teleprompter + Audio Voiceover */}
      <section id="broadcast-producer" className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
              Broadcast Production Desk &amp; Teleprompter
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
              Generate scripts, rehearse with rolling teleprompter &amp; voiceover audio.
            </h2>
          </div>
        </div>

        {publishNotice && (
          <div
            role="status"
            className="mt-6 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-300"
          >
            {publishNotice}
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Left Composer Form */}
          <form
            onSubmit={handleProducePack}
            className="lg:col-span-5 space-y-5 rounded-xl border border-white/10 bg-[#111114] p-6"
          >
            <div>
              <p className="text-xs font-medium text-[#A1A1AA]">Broadcast Format</p>
              <div className="mt-2 grid grid-cols-1 gap-2">
                {FORMAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormat(opt.id)}
                    className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors ${
                      format === opt.id
                        ? 'border-[#D4AF37] bg-[#18181D] text-[#FAFAFA]'
                        : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-white/25'
                    }`}
                  >
                    <span className="font-medium">{opt.label}</span>
                    <span className="font-mono text-[11px] text-[#D4AF37]">{opt.badge}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="bcast-title" className="block text-xs font-medium text-[#A1A1AA]">
                Broadcast Title / Episode Headline
              </label>
              <input
                id="bcast-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="bcast-sector" className="block text-xs font-medium text-[#A1A1AA]">
                Industry / Editorial Desk
              </label>
              <select
                id="bcast-sector"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="Global Enterprise & Retail">Global Enterprise &amp; Retail</option>
                {INDUSTRIES.map((ind) => (
                  <option key={ind.id} value={ind.name}>
                    {ind.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bcast-msg" className="block text-xs font-medium text-[#A1A1AA]">
                Core Story Brief &amp; Talking Points
              </label>
              <textarea
                id="bcast-msg"
                rows={3}
                value={keyMessage}
                onChange={(e) => setKeyMessage(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400" />
              <span>
                Broadcast Content Safety: AI scripts pass moderation &amp; brand integrity screening prior to syndication.
              </span>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="submit"
                disabled={producing}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                <span>{producing ? 'Producing Multi-Platform Pack...' : 'Produce Full Broadcast Pack'}</span>
              </button>

              <button
                type="button"
                disabled={publishing}
                onClick={handlePublishDispatch}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-4 py-2.5 text-sm font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="h-4 w-4" />
                <span>{publishing ? 'Syndicating Dispatch...' : 'Publish & Archive Broadcast Dispatch'}</span>
              </button>
            </div>
          </form>

          {/* Right Teleprompter, Voiceover TTS & Production Output */}
          <div className="lg:col-span-7 flex flex-col rounded-xl border border-white/10 bg-[#111114] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="inline-flex flex-wrap gap-1 rounded-lg border border-white/10 bg-[#09090B] p-1">
                {(
                  [
                    { id: 'teleprompter', label: 'Teleprompter & Audio', icon: Video },
                    { id: 'podcast', label: 'Podcast Notes', icon: Mic },
                    { id: 'reels', label: 'Reels Shot List', icon: Film },
                    { id: 'press', label: 'Press Lead', icon: Layers },
                  ] as const
                ).map((tab) => {
                  const TabIcon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveBriefTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        activeBriefTab === tab.id
                          ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      <TabIcon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => handleCopy('script-active', teleprompterText)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap shrink-0"
              >
                {copiedKey === 'script-active' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedKey === 'script-active' ? 'Script Copied' : 'Copy Script'}</span>
              </button>
            </div>

            {activeBriefTab === 'teleprompter' && (
              <div className="mt-5 flex flex-1 flex-col gap-4">
                {/* Teleprompter Transport Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPrompterPlaying((p) => !p)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                    >
                      {prompterPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      <span>{prompterPlaying ? 'Pause Cue' : 'Roll Cue'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPrompterPlaying(false);
                        if (prompterBoxRef.current) prompterBoxRef.current.scrollTop = 0;
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrompterMirror((m) => !m)}
                      className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                        prompterMirror
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-white/15 text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      Mirror Rig
                    </button>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                    <Sliders className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <label htmlFor="prompter-speed" className="font-mono tabular-nums">
                      {prompterWpm} WPM
                    </label>
                    <input
                      id="prompter-speed"
                      type="range"
                      min={60}
                      max={200}
                      step={5}
                      value={prompterWpm}
                      onChange={(e) => setPrompterWpm(Number(e.target.value))}
                      className="w-24 accent-[#D4AF37]"
                    />
                  </div>
                </div>

                {/* Scrolling Prompter Glass */}
                <div
                  ref={prompterBoxRef}
                  className={`h-52 overflow-y-auto rounded-lg border border-[#D4AF37]/30 bg-[#09090B] p-6 leading-relaxed transition-transform ${
                    prompterMirror ? '-scale-x-100' : ''
                  }`}
                >
                  <p className="font-display text-lg font-medium text-[#FAFAFA] sm:text-xl whitespace-pre-wrap">
                    {teleprompterText}
                  </p>
                  <div className="h-28" aria-hidden="true" />
                </div>

                <textarea
                  aria-label="Edit teleprompter script"
                  rows={3}
                  value={teleprompterText}
                  onChange={(e) => setTeleprompterText(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs text-[#D4D4D8] focus:border-[#D4AF37] focus:outline-none"
                />

                {/* Live Anchor Voiceover Synthesizer */}
                <div className="rounded-lg border border-white/10 bg-[#09090B] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
                      <Volume2 className="h-4 w-4" />
                      <span>OMNI Broadcast Anchor Voiceover (Studio Audio)</span>
                    </div>
                    {audioLatencyMs !== null && (
                      <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                        Rendered in {audioLatencyMs} ms
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      aria-label="Select broadcast anchor voice"
                      value={voiceName}
                      onChange={(e) => setVoiceName(e.target.value)}
                      className="rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    >
                      {VOICE_OPTIONS.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={synthesizingAudio}
                      onClick={handleSynthesizeVoice}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#18181D] border border-[#D4AF37]/50 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>{synthesizingAudio ? 'Synthesizing Studio Audio...' : 'Synthesize Anchor Audio'}</span>
                    </button>
                  </div>

                  {audioSrc && (
                    <audio ref={audioElRef} controls src={audioSrc} className="w-full h-9 mt-2" />
                  )}
                </div>
              </div>
            )}

            {activeBriefTab === 'podcast' && (
              <div className="mt-5 space-y-4">
                <div className="rounded-lg border border-white/10 bg-[#09090B] p-5">
                  <p className="font-mono text-xs uppercase tracking-wider text-[#D4AF37]">
                    Spotify &amp; Apple Podcasts Show Notes
                  </p>
                  <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#E4E4E7]">
                    {production?.podcastShowNotes ||
                      `Episode: ${title}\nDesk: ${sector}\n\nHighlights:\n• ${keyMessage}\n• Direct platform links across YouTube, Spotify, Apple Podcasts & RSS\n• Automated omni-channel distribution with SHA-256 verification`}
                  </pre>
                </div>
              </div>
            )}

            {activeBriefTab === 'reels' && (
              <div className="mt-5 space-y-3">
                <p className="font-mono text-xs uppercase tracking-wider text-[#D4AF37]">
                  60-Second Vertical Reels, YouTube Shorts &amp; TikTok Shot List
                </p>
                {(
                  production?.reelsShotList || [
                    '00:00–00:05 | Cold Open: Studio wide frame + headline kinetic title overlay',
                    `00:05–00:24 | Core Story: Direct anchor delivery covering ${sector}`,
                    '00:24–00:44 | Screen Capture: Live SMARTFORX Market Hub & global metrics',
                    '00:44–00:60 | Call-to-Action: Link in bio to YouTube, WhatsApp Channel & Market Hub Mall',
                  ]
                ).map((shot, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-white/10 bg-[#09090B] px-4 py-3 text-xs text-[#FAFAFA]"
                  >
                    {shot}
                  </div>
                ))}
              </div>
            )}

            {activeBriefTab === 'press' && (
              <div className="mt-5 space-y-4">
                <div className="rounded-lg border border-white/10 bg-[#09090B] p-5">
                  <p className="font-mono text-xs uppercase tracking-wider text-[#D4AF37]">
                    Syndicated Wire Press Release Lead
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#FAFAFA]">
                    {production?.pressReleaseLead ||
                      `FOR IMMEDIATE RELEASE — SMARTFORX INTELLIGENT · C.E.O THE FOUNDER announces "${title}" across ${sector}, connecting 14 global broadcast, audio, social, and RSS syndication platforms.`}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Broadcast Dispatch Archive & Press Kit Export */}
      <section className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
              Verified Broadcast Log
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA]">
              Published Dispatches &amp; Press Kit Export
            </h2>
          </div>

          <button
            type="button"
            onClick={handleExportPressKitCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Broadcast Archive CSV</span>
          </button>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {dispatches.map((disp, idx) => (
            <motion.article
              key={disp.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
              whileHover={{ y: -2 }}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-6 transition-colors hover:border-[#D4AF37]/40"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-[#D4AF37]">{disp.formatLabel}</span>
                  <span className="text-[#71717A] tabular-nums">{disp.digest}</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#FAFAFA]">{disp.title}</h3>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  {disp.sector} · {disp.estimatedReachLabel}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#D4D4D8]">{disp.summary}</p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5 text-xs">
                <span className="font-mono text-[#71717A] tabular-nums">
                  {new Date(disp.publishedAt).toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTeleprompterText(disp.teleprompterScript);
                    setTitle(disp.title);
                    setActiveBriefTab('teleprompter');
                    document.getElementById('broadcast-producer')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="font-medium text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
                >
                  Load into Teleprompter →
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <GlobalEquipmentTechGrid
        variant="compact"
        focusDomain="Aerospace & Telecom"
        onNavigate={onNavigate}
        heading="Global Broadcast Uplink & Studio Signal Hardware"
        subheading="Monitor orbital Ka-band satellite relays, holographic switchers, and low-latency fiber uplinks across international broadcast nodes."
      />
    </div>
  );
}
