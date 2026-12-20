import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe2,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import { getSafeExternalHref } from '../utils/safeImageUrl';
import type {
  AppRoute,
  ResearchBriefRecord,
  ResearchDepthMode,
  ResearchQueryResponse,
  ResearchRegionFilter,
  ResearchSourceLink,
  ResearchTopicCategory,
  WorldPulseItem,
  WorldPulseResponse,
} from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { useOwnerAuthStatus } from '../utils/ownerAuthMemory';
import { copyToClipboardSafely, downloadCsvFile, downloadExecutiveBriefingHtml } from '../utils/qrAndExport';
import { useSiteContent } from '../utils/siteContentConfig';
import AnimatedImage from './AnimatedImage';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';

interface ResearchHubViewProps {
  onNavigate: (route: AppRoute) => void;
  boardToken?: string | null;
  allowInlineEdit?: boolean;
}

const REGION_OPTIONS: ResearchRegionFilter[] = [
  'Global',
  'Nairobi & Africa',
  'Americas',
  'Europe',
  'Asia-Pacific',
  'Middle East',
];

const CATEGORY_OPTIONS: { id: ResearchTopicCategory; label: string }[] = [
  { id: 'all', label: 'All Topics' },
  { id: 'geopolitics', label: 'Geopolitics' },
  { id: 'markets', label: 'Markets & Macro' },
  { id: 'tech', label: 'Tech & AI' },
  { id: 'energy', label: 'Energy & Climate' },
  { id: 'health', label: 'Global Health' },
];

const RESEARCH_OBSERVATORY_SCENES = [
  {
    id: 'observatory',
    label: 'Nairobi Observatory',
    src: ASSETS.researchHubObservatory,
    alt: 'SMARTFORX INTELLIGENT Research Hub Nairobi global telemetry observatory',
  },
  {
    id: 'world-pulse',
    label: 'World Pulse Screen',
    src: ASSETS.researchWorldPulse,
    alt: 'Live World Pulse global breaking feed monitor',
  },
  {
    id: 'deep-archive',
    label: 'Deep Dossier Vault',
    src: ASSETS.researchDeepArchive,
    alt: 'Executive multi-citation deep research vault',
  },
  {
    id: 'nairobi-hq',
    label: 'Nairobi Global HQ',
    src: ASSETS.nairobiHqCommand,
    alt: 'Nairobi International Command Center skyline',
  },
  {
    id: 'quantum-compute',
    label: 'OMNI Quantum Array',
    src: ASSETS.omniQuantumCore,
    alt: 'OMNI CORE quantum cryogenic compute rack powering deep citation synthesis',
  },
  {
    id: 'orbital-telemetry',
    label: 'Orbital Satellite Relay',
    src: ASSETS.aerospaceDroneDepot,
    alt: 'Global orbital telemetry antenna and autonomous sensor drone relay',
  },
  {
    id: 'tactile-console',
    label: 'Tactile Brief Console',
    src: ASSETS.tactileHoloWorkstation,
    alt: 'Holographic executive intelligence briefing workstation',
  },
];

const SUGGESTED_RESEARCH_PROMPTS: string[] = [
  'What are the fastest breaking developments across global markets and geopolitics today?',
  'Latest AI computing, cloud infrastructure, and semiconductor shifts impacting East Africa & Nairobi',
  'Global renewable energy, carbon markets, and grid battery breakthroughs this week',
  'East Africa trade corridors, currency trends, and Nairobi sovereign digital infrastructure',
];

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatZoneClock(now: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(now);
  } catch {
    return now.toLocaleTimeString();
  }
}

export default function ResearchHubView({ onNavigate, boardToken, allowInlineEdit = false }: ResearchHubViewProps) {
  const siteContent = useSiteContent();
  const isOwnerAuthenticated = useOwnerAuthStatus() || Boolean(boardToken);
  const [nowClock, setNowClock] = useState<Date>(() => new Date());
  const localTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';
    } catch {
      return 'Africa/Nairobi';
    }
  }, []);

  const [region, setRegion] = useState<ResearchRegionFilter>('Global');
  const [category, setCategory] = useState<ResearchTopicCategory>('all');
  const [pulseLoading, setPulseLoading] = useState<boolean>(true);
  const [pulseError, setPulseError] = useState<string | null>(null);
  const [pulseData, setPulseData] = useState<WorldPulseResponse | null>(null);
  const [autoRefreshPulse, setAutoRefreshPulse] = useState<boolean>(true);

  const [queryText, setQueryText] = useState<string>('');
  const [depthMode, setDepthMode] = useState<ResearchDepthMode>('flash-world');
  const [queryLoading, setQueryLoading] = useState<boolean>(false);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [activeBrief, setActiveBrief] = useState<ResearchBriefRecord | null>(null);
  const [history, setHistory] = useState<ResearchBriefRecord[]>([]);
  const [historyFilter, setHistoryFilter] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const filteredHistory = useMemo(() => {
    const q = historyFilter.trim().toLowerCase();
    return history.filter((item) => {
      if (showSavedOnly && !bookmarkedIds.includes(item.id)) return false;
      if (!q) return true;
      return (
        item.headline.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [history, historyFilter, showSavedOnly, bookmarkedIds]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadWorldPulse = useCallback(
    async (forceRefresh = false) => {
      setPulseLoading(true);
      setPulseError(null);
      try {
        const params = new URLSearchParams({
          region,
          category,
          ...(forceRefresh ? { refresh: '1' } : {}),
        });
        const res = await fetch(`/api/research/world-pulse?${params.toString()}`, {
          headers: getOperatorHeaders(),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Could not retrieve live World Pulse.');
        setPulseData(data as WorldPulseResponse);
      } catch (err) {
        setPulseError(err instanceof Error ? err.message : 'Unable to fetch World Pulse updates.');
      } finally {
        setPulseLoading(false);
      }
    },
    [region, category],
  );

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/research/history', {
        headers: getOperatorHeaders(),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.history)) {
        const list = data.history as ResearchBriefRecord[];
        setHistory(list);
        setActiveBrief((prev) => prev || list[0] || null);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    void loadWorldPulse(false);
  }, [loadWorldPulse]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (!autoRefreshPulse) return;
    const timer = window.setInterval(() => {
      void loadWorldPulse(false);
    }, 60000);
    return () => window.clearInterval(timer);
  }, [autoRefreshPulse, loadWorldPulse]);

  const runResearchQuery = async (customPrompt?: string) => {
    const targetQuery = (customPrompt ?? queryText).trim();
    if (targetQuery.length < 3 || queryLoading) return;
    if (customPrompt) setQueryText(customPrompt);
    setQueryLoading(true);
    setQueryError(null);
    try {
      const res = await fetch('/api/research/query', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          query: targetQuery,
          region,
          category,
          mode: depthMode,
        }),
      });
      const data = (await res.json()) as ResearchQueryResponse & { error?: string };
      if (!res.ok || !data?.brief) {
        throw new Error(data?.error || 'Research synthesis failed.');
      }
      setActiveBrief(data.brief);
      setHistory((prev) => [data.brief, ...prev.filter((item) => item.id !== data.brief.id)].slice(0, 30));
    } catch (err) {
      setQueryError(err instanceof Error ? err.message : 'Unable to complete research synthesis.');
    } finally {
      setQueryLoading(false);
    }
  };

  const handleSubmitQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    await runResearchQuery();
  };

  const handleCopyBrief = async (brief: ResearchBriefRecord) => {
    const formatted = [
      `SMARTFORX INTELLIGENT RESEARCH HUB`,
      `Headline: ${brief.headline}`,
      `Region: ${brief.region} | Category: ${brief.category} | Latency: ${brief.latencyMs}ms`,
      '',
      `Executive Summary:\n${brief.executiveSummary}`,
      brief.backgroundContext ? `\nBackground Context:\n${brief.backgroundContext}` : '',
      '',
      `Key Developments:\n${brief.keyDevelopments.map((d, i) => `${i + 1}. ${d}`).join('\n')}`,
      brief.timelineOutlook?.length
        ? `\nTimeline & Outlook (Data-Based Estimates):\n${brief.timelineOutlook.map((t) => `- ${t}`).join('\n')}`
        : '',
      brief.risksAndOpenQuestions?.length
        ? `\nRisks & Open Questions:\n${brief.risksAndOpenQuestions.map((r) => `- ${r}`).join('\n')}`
        : '',
      brief.actionableTakeaways?.length
        ? `\nActionable Takeaways:\n${brief.actionableTakeaways.map((a) => `- ${a}`).join('\n')}`
        : '',
      '',
      `Nairobi & Global Strategic Impact:\n${brief.nairobiGlobalImpact}`,
      '',
      `Watchpoints:\n${brief.watchpoints.map((w) => `- ${w}`).join('\n')}`,
      brief.sources.length > 0
        ? `\nVerified Sources:\n${brief.sources.map((s) => `- ${s.title}: ${s.uri}`).join('\n')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const ok = await copyToClipboardSafely(formatted, {
      title: `Research Dossier · ${brief.headline}`,
      format: 'research-brief',
      sourceRoute: 'research-hub',
    });
    if (ok) {
      setCopiedId(brief.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const handleExportBriefHtml = (brief: ResearchBriefRecord) => {
    downloadExecutiveBriefingHtml({
      title: brief.headline,
      organization: 'SMARTFORX INTELLIGENT RESEARCH HUB · Nairobi HQ',
      subtitle: `${brief.region} · ${brief.category.toUpperCase()} · ${brief.mode === 'deep-dossier' ? 'Deep Executive Dossier' : 'Fast Flash Brief'} · ${brief.latencyMs}ms`,
      metrics: [
        { label: 'Region Focus', value: brief.region },
        { label: 'Verified Sources', value: String(brief.sources.length) },
        { label: 'Synthesis Speed', value: `${brief.latencyMs} ms` },
      ],
      sections: [
        { heading: 'Executive Summary', body: brief.executiveSummary },
        ...(brief.backgroundContext
          ? [{ heading: 'Background Context', body: brief.backgroundContext }]
          : []),
        { heading: 'Verified Key Developments', body: brief.keyDevelopments.map((d, i) => `${i + 1}. ${d}`).join('\n') },
        ...(brief.timelineOutlook?.length
          ? [{ heading: 'Timeline & Outlook (Estimates)', body: brief.timelineOutlook.map((t) => `• ${t}`).join('\n') }]
          : []),
        ...(brief.risksAndOpenQuestions?.length
          ? [{ heading: 'Risks & Open Questions', body: brief.risksAndOpenQuestions.map((r) => `• ${r}`).join('\n') }]
          : []),
        ...(brief.actionableTakeaways?.length
          ? [{ heading: 'Actionable Takeaways', body: brief.actionableTakeaways.map((a) => `• ${a}`).join('\n') }]
          : []),
        { heading: 'Nairobi HQ & Global Strategic Impact', body: brief.nairobiGlobalImpact },
        { heading: 'Forward Watchpoints', body: brief.watchpoints.map((w) => `• ${w}`).join('\n') },
        ...(brief.sources.length > 0
          ? [
              {
                heading: 'Grounded Web Citations',
                body: brief.sources.map((s) => `${s.title} (${s.domain}) — ${s.uri}`).join('\n'),
              },
            ]
          : []),
      ],
      filename: `smartforx-research-${brief.id}.html`,
    });
  };

  const handleExportWorldPulseCsv = () => {
    const items: WorldPulseItem[] = pulseData?.items || [];
    downloadCsvFile(
      `smartforx-world-pulse-${region.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
      ['Headline', 'Region', 'Category', 'Urgency', 'Published Window', 'Summary', 'Global & Nairobi Impact'],
      items.map((item) => [
        item.headline,
        item.region,
        item.category,
        item.urgency,
        item.publishedWindow,
        item.summary,
        item.impactNote,
      ]),
      {
        title: `World Pulse Briefings (${region})`,
        sourceRoute: 'research-hub',
      },
    );
  };

  const handleExportHistoryCsv = () => {
    downloadCsvFile(
      'smartforx-research-saved-briefs.csv',
      ['Created', 'Region', 'Mode', 'Headline', 'Sources Count', 'Summary'],
      history.map((item) => [
        item.createdAt,
        item.region,
        item.mode,
        item.headline,
        String(item.sources.length),
        item.executiveSummary,
      ]),
      {
        title: `Research Hub Saved Briefs (${history.length})`,
        sourceRoute: 'research-hub',
      },
    );
  };

  const handleDeleteHistoryItem = async (id: string) => {
    if (!boardToken) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/research/history/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.ok) {
        setHistory((prev) => prev.filter((item) => item.id !== id));
        if (activeBrief?.id === id) setActiveBrief(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-12 space-y-12">
      {/* Hero Banner */}
      <section className="grid gap-10 overflow-hidden rounded-3xl border border-white/[0.1] bg-[#080A11]/82 p-7 shadow-[0_32px_90px_-28px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl sm:p-10 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-semibold text-[#D4AF37]">
            <span className="inline-flex items-center gap-1.5 uppercase tracking-[0.2em]">
              <Globe2 className="h-3.5 w-3.5" />
              <span>Nairobi HQ · Real-Time Global Research Engine</span>
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-[-0.025em] leading-[1.08] text-[#FAFAFA] sm:text-4xl lg:text-5xl">
            {siteContent.researchHubTitle}
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            {siteContent.researchHubSubtitle}
          </p>

          {/* Live World Time Strip */}
          <div className="grid grid-cols-3 divide-x divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#06070B]/70 text-xs font-mono">
            <div className="p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-[#71717A]">Nairobi HQ (EAT)</p>
              <p className="mt-1 font-semibold text-[#FCD34D] tabular-nums">
                {formatZoneClock(nowClock, 'Africa/Nairobi')}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-[#71717A]">Your Local Clock</p>
              <p className="mt-1 font-semibold text-[#FAFAFA] tabular-nums">
                {formatZoneClock(nowClock, localTimeZone)}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-[#71717A]">UTC Reference</p>
              <p className="mt-1 font-semibold text-emerald-300 tabular-nums">
                {formatZoneClock(nowClock, 'UTC')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#research-engine-form"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#06070B] shadow-[0_10px_28px_-10px_rgba(212,175,55,0.65)] transition-all hover:bg-[#E5C65C]"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Start Deep Research</span>
            </a>
            <button
              type="button"
              onClick={() => void loadWorldPulse(true)}
              disabled={pulseLoading}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.03] px-4 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#D4AF37]/50 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#D4AF37] ${pulseLoading ? 'animate-spin' : ''}`} />
              <span>Refresh World Updates Now</span>
            </button>
            <div className="inline-flex h-10 items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
              <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>All Downloads &amp; Copies Protected</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-2.5">
          <AnimatedImage
            key={RESEARCH_OBSERVATORY_SCENES[activeSceneIdx].id}
            src={RESEARCH_OBSERVATORY_SCENES[activeSceneIdx].src}
            alt={RESEARCH_OBSERVATORY_SCENES[activeSceneIdx].alt}
            variant="cinematicParallax"
            overlayMode="specular"
            showMotionToggle
            containerClassName="aspect-[4/3] w-full rounded-2xl border border-white/[0.12] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.88)]"
          />
          <div className="grid grid-cols-4 gap-1.5">
            {RESEARCH_OBSERVATORY_SCENES.map((scene, idx) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => setActiveSceneIdx(idx)}
                className={`overflow-hidden rounded-xl border p-1 text-left transition-all ${
                  idx === activeSceneIdx
                    ? 'border-[#D4AF37]/70 bg-[#D4AF37]/[0.12] text-[#FCD34D]'
                    : 'border-white/[0.08] bg-white/[0.02] text-[#94A3B8] hover:border-white/25'
                }`}
              >
                <img
                  src={scene.src}
                  alt={scene.label}
                  draggable={false}
                  className="pointer-events-none aspect-video w-full select-none rounded-lg object-cover"
                />
                <p className="mt-1 truncate font-mono text-[9px] font-medium">{scene.label}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Live World Pulse */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-end">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
              <Zap className="h-3.5 w-3.5" />
              <span>Fast Live Grounded Stream · World Pulse</span>
            </p>
            <h2 className="font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl">
              What&apos;s Happening Across the World Right Now
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Grounded directly in live global search indices with clickable source citations and Nairobi/East Africa strategic context.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAutoRefreshPulse((v) => !v)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                autoRefreshPulse
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-white/15 bg-[#111114] text-[#A1A1AA]'
              }`}
            >
              {autoRefreshPulse ? 'Auto-Sync: Every 60s' : 'Auto-Sync: Paused'}
            </button>
            <button
              type="button"
              onClick={handleExportWorldPulseCsv}
              disabled={!pulseData?.items?.length}
              title={isOwnerAuthenticated ? 'Export & Archive World Pulse CSV' : 'Private Owner Only — Unlock to Download'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-50 whitespace-nowrap"
            >
              {isOwnerAuthenticated ? <FileSpreadsheet className="h-3.5 w-3.5 text-[#D4AF37]" /> : <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />}
              <span>Export Pulse CSV</span>
            </button>
            <button
              type="button"
              disabled={pulseLoading}
              onClick={() => void loadWorldPulse(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${pulseLoading ? 'animate-spin' : ''}`} />
              <span>Sync Now</span>
            </button>
          </div>
        </div>

        {/* Region & Topic Filters */}
        <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#111114] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {REGION_OPTIONS.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegion(reg)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  region === reg
                    ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                    : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat.id
                    ? 'border border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#D4AF37]'
                    : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {pulseError && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
            {pulseError}
          </div>
        )}

        {pulseLoading && !pulseData ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-48 animate-pulse rounded-xl border border-white/10 bg-[#111114] p-5" />
            ))}
          </div>
        ) : pulseData ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#71717A] tabular-nums">
              <span>
                Updated {new Date(pulseData.updatedAt).toLocaleTimeString()} · {pulseData.items.length} Live Briefs ({pulseData.region})
              </span>
              <span>
                {pulseData.latencyMs} ms · {pulseData.cached ? 'Fast Edge Cache' : 'Fresh Grounded Sync'}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {pulseData.items.map((item, idx) => (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  whileHover={{ y: -3 }}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#111114] p-5 transition-colors hover:border-[#D4AF37]/40"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                      <span
                        className={
                          item.urgency === 'BREAKING'
                            ? 'font-semibold text-red-400'
                            : item.urgency === 'HIGH'
                              ? 'font-semibold text-[#D4AF37]'
                              : 'text-emerald-400'
                        }
                      >
                        {item.urgency} · {item.publishedWindow}
                      </span>
                      <span className="text-[#71717A]">{item.region}</span>
                    </div>

                    <h3 className="font-display text-base font-semibold leading-snug text-[#FAFAFA]">
                      {item.headline}
                    </h3>

                    <p className="text-xs leading-relaxed text-[#A1A1AA]">{item.summary}</p>
                    <p className="rounded-lg border border-white/10 bg-[#09090B] p-2.5 text-[11px] leading-relaxed text-[#E4E4D7]">
                      <strong className="text-[#D4AF37]">Nairobi &amp; Global Impact:</strong> {item.impactNote}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => void runResearchQuery(`Deep dive analysis: ${item.headline} (${item.region})`)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37] hover:underline"
                    >
                      <span>Research Deeply</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>

                    {item.sources.length > 0 && isSafeHttpUrl(item.sources[0].uri) && (
                      <a
                        href={getSafeExternalHref(item.sources[0].uri)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-[#A1A1AA] hover:text-[#FAFAFA]"
                      >
                        <span className="truncate max-w-[130px]">{item.sources[0].domain}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Custom Multi-Depth Research Query Synthesizer */}
      <section
        id="research-engine-form"
        className="grid gap-8 rounded-2xl border border-[#D4AF37]/30 bg-[#111114] p-6 sm:p-8 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-5">
          <AnimatedImage
            src={ASSETS.researchWorldPulse}
            alt="Global world news telemetry monitor anchored in Nairobi"
            variant="horizonSweep"
            overlayMode="telemetryGrid"
            containerClassName="aspect-[16/9] w-full rounded-xl border border-white/10"
          />

          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#D4AF37]">
              Custom Research Synthesizer
            </p>
            <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">
              Research Any Topic Worldwide
            </h2>
            <p className="text-xs leading-relaxed text-[#A1A1AA]">
              Switch between <strong className="text-[#FAFAFA]">Fast Flash Brief</strong> (rapid verified briefing) and{' '}
              <strong className="text-[#FAFAFA]">Deep Executive Dossier</strong> (comprehensive evidence report with forward watchpoints).
            </p>
          </div>

          <form onSubmit={handleSubmitQuery} className="space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-white/10 bg-[#09090B] p-1">
              <button
                type="button"
                onClick={() => setDepthMode('flash-world')}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                  depthMode === 'flash-world'
                    ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                Fast Flash Brief
              </button>
              <button
                type="button"
                onClick={() => setDepthMode('deep-dossier')}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                  depthMode === 'deep-dossier'
                    ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                Deep Executive Dossier
              </button>
            </div>

            <div>
              <label htmlFor="research-topic-input" className="block text-xs font-medium text-[#A1A1AA]">
                Research Topic, Market, Policy or Breaking Event
              </label>
              <textarea
                id="research-topic-input"
                rows={3}
                required
                minLength={3}
                maxLength={400}
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Ask anything happening across the world, technology, finance, energy, science, or Kenya & Nairobi..."
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] p-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={queryLoading || queryText.trim().length < 3}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
            >
              {queryLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>
                {queryLoading
                  ? 'Synthesizing Grounded Research...'
                  : depthMode === 'deep-dossier'
                    ? 'Generate Deep Executive Dossier'
                    : 'Run Fast Flash Research'}
              </span>
            </button>
          </form>

          <div className="space-y-2 border-t border-white/10 pt-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
              Quick Research Prompts
            </p>
            <div className="flex flex-col gap-1.5">
              {SUGGESTED_RESEARCH_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={queryLoading}
                  onClick={() => void runResearchQuery(prompt)}
                  className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-left text-xs text-[#D4D4D8] hover:border-[#D4AF37]/50 hover:text-[#FAFAFA] disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Active Research Output & Archive */}
        <div className="space-y-6 lg:col-span-7">
          {queryError && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
              {queryError}
            </div>
          )}

          {activeBrief ? (
            <div className="space-y-5 rounded-xl border border-white/10 bg-[#09090B] p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                    <span>{activeBrief.mode === 'deep-dossier' ? 'Deep Executive Dossier' : 'Fast Flash Brief'}</span>
                    <span className="text-[#71717A]">·</span>
                    <span>{activeBrief.region}</span>
                    <span className="text-[#71717A]">·</span>
                    <span className="tabular-nums">{activeBrief.latencyMs} ms</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#FAFAFA]">{activeBrief.headline}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(activeBrief.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      bookmarkedIds.includes(activeBrief.id)
                        ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#FCD34D]'
                        : 'border-white/15 bg-[#111114] text-[#FAFAFA] hover:border-[#D4AF37]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>{bookmarkedIds.includes(activeBrief.id) ? 'Saved' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('omni-core')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    <TrendingUp className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>Model Scenario</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyBrief(activeBrief)}
                    title={isOwnerAuthenticated ? 'Copy & Archive Privately' : 'Private Owner Only — Unlock to Copy'}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    {isOwnerAuthenticated ? <Copy className="h-3.5 w-3.5 text-[#D4AF37]" /> : <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />}
                    <span>{copiedId === activeBrief.id ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportBriefHtml(activeBrief)}
                    title={isOwnerAuthenticated ? 'Download & Archive HTML Briefing' : 'Private Owner Only — Unlock to Download'}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                  >
                    {isOwnerAuthenticated ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    <span>Export Brief</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">Executive Summary</p>
                <p className="text-sm leading-relaxed text-[#E4E4D7]">{activeBrief.executiveSummary}</p>
              </div>

              {activeBrief.backgroundContext && (
                <div className="space-y-2 border-t border-white/10 pt-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#FCD34D]">Background Context</p>
                  <p className="text-xs leading-relaxed text-[#CBD5E1]">{activeBrief.backgroundContext}</p>
                </div>
              )}

              {activeBrief.keyDevelopments.length > 0 && (
                <div className="space-y-2 border-t border-white/10 pt-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">Key Verified Findings</p>
                  <ul className="space-y-2 text-xs leading-relaxed text-[#D4D4D8]">
                    {activeBrief.keyDevelopments.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="font-mono text-[#D4AF37] tabular-nums">0{idx + 1}.</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeBrief.timelineOutlook && activeBrief.timelineOutlook.length > 0 && (
                <div className="space-y-2 border-t border-white/10 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-sky-300">
                      Timeline &amp; Outlook
                    </p>
                    <span className="font-mono text-[10px] text-[#94A3B8]">
                      Data-based scenario estimates
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                    {activeBrief.timelineOutlook.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-sky-400">▸</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-2">
                {activeBrief.risksAndOpenQuestions && activeBrief.risksAndOpenQuestions.length > 0 && (
                  <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.04] p-4 space-y-2">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-rose-300">
                      Risks &amp; Open Questions
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#E2E8F0]">
                      {activeBrief.risksAndOpenQuestions.map((r, idx) => (
                        <li key={idx}>• {r}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {activeBrief.actionableTakeaways && activeBrief.actionableTakeaways.length > 0 && (
                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.04] p-4 space-y-2">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                      Actionable Takeaways
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#E2E8F0]">
                      {activeBrief.actionableTakeaways.map((a, idx) => (
                        <li key={idx}>• {a}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-4 space-y-1.5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                  Nairobi HQ &amp; Global Operational Impact
                </p>
                <p className="text-xs leading-relaxed text-[#FAFAFA]">{activeBrief.nairobiGlobalImpact}</p>
              </div>

              {activeBrief.watchpoints.length > 0 && (
                <div className="space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]">Forward Watchpoints</p>
                  <ul className="space-y-1.5 text-xs text-[#A1A1AA]">
                    {activeBrief.watchpoints.map((wp, idx) => (
                      <li key={idx}>• {wp}</li>
                    ))}
                  </ul>
                </div>
              )}

              {activeBrief.sources.length > 0 && (
                <div className="space-y-2 border-t border-white/10 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                      Verified Search Citations ({activeBrief.sources.length})
                    </p>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-300">
                      <ShieldCheck className="h-3 w-3" />
                      Verified Safe HTTPS Links
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {activeBrief.sources
                      .filter((src: ResearchSourceLink) => isSafeHttpUrl(src.uri))
                      .map((src: ResearchSourceLink) => (
                        <a
                          key={src.uri}
                          href={getSafeExternalHref(src.uri)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#111114] px-3 py-2 text-xs text-[#E4E4D7] hover:border-[#D4AF37]"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#FAFAFA]">{src.title}</p>
                            <p className="truncate font-mono text-[10px] text-[#71717A]">{src.domain}</p>
                          </div>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                        </a>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#09090B] p-10 text-center space-y-4">
              <AnimatedImage
                src={ASSETS.researchDeepArchive}
                alt="SMARTFORX deep research archive"
                variant="float"
                overlayMode="meridianArc"
                containerClassName="aspect-[16/9] w-full max-w-md rounded-xl border border-white/10"
              />
              <div>
                <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
                  Ready for Instant World Research
                </h3>
                <p className="mt-1 max-w-md text-xs text-[#A1A1AA]">
                  Enter any question on the left or click &ldquo;Research Deeply&rdquo; on any World Pulse breaking headline to generate a cited research brief.
                </p>
              </div>
            </div>
          )}

          {/* Research History Archive */}
          {history.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-[#09090B] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-amber-300">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Recent Research Archive ({history.length})</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportHistoryCsv}
                    className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20"
                  >
                    <FileSpreadsheet className="h-3 w-3" />
                    <span>Export Saved Briefs CSV</span>
                  </button>
                  <span className="font-mono text-[10px] text-slate-400">Click dossier</span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <input
                  type="text"
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                  placeholder="Filter saved dossiers by keyword, region, or category..."
                  className="flex-1 rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setShowSavedOnly((v) => !v)}
                    className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                      showSavedOnly
                        ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                        : 'border border-white/10 bg-[#111114] text-[#FCD34D] hover:border-[#D4AF37]/50'
                    }`}
                  >
                    Saved ({bookmarkedIds.length})
                  </button>
                  {['All', 'Nairobi', 'Markets', 'Tech', 'Energy'].map((tag) => {
                    const active = (tag === 'All' && !historyFilter) || historyFilter.toLowerCase() === tag.toLowerCase();
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setHistoryFilter(tag === 'All' ? '' : tag)}
                        className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                          active
                            ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                            : 'border border-white/10 bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="max-h-72 divide-y divide-white/10 overflow-y-auto">
                {filteredHistory.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveBrief(item)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className={`truncate font-semibold ${activeBrief?.id === item.id ? 'text-[#D4AF37]' : 'text-[#FAFAFA] hover:text-[#D4AF37]'}`}>
                        {item.headline}
                      </p>
                      <p className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-[#71717A] tabular-nums">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(item.createdAt).toLocaleString()}</span>
                        <span>· {item.region}</span>
                        <span>· {item.sources.length} sources</span>
                      </p>
                    </button>

                    {allowInlineEdit && boardToken && (
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => void handleDeleteHistoryItem(item.id)}
                        aria-label={`Delete ${item.headline}`}
                        className="rounded border border-white/10 p-1.5 text-[#71717A] hover:border-red-500/40 hover:text-red-300 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <GlobalEquipmentTechGrid
        variant="compact"
        focusDomain="Aerospace & Telecom"
        onNavigate={onNavigate}
        heading="International Telemetry Satellites & Quantum Research Hardware"
        subheading="Deep-research verification runs across orbital sensor arrays, quantum inference racks, and forensic clinical telemetry instruments."
      />
    </div>
  );
}
