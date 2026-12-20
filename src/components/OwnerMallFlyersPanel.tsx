import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Star,
  Store,
  Trash2,
} from 'lucide-react';
import {
  FLYER_CATEGORY_OPTIONS,
  FLYER_IMAGE_PRESETS,
} from '../data/mallFlyersCatalog';
import type {
  MallFlyerAnimationPreset,
  MallFlyerCategory,
  MallFlyerEventRecord,
  MallFlyerItem,
  MallFlyerMetric,
  MallFlyerPriceRow,
  OwnerMallFlyersSnapshot,
} from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import AnimatedImage from './AnimatedImage';

interface OwnerMallFlyersPanelProps {
  boardToken: string;
  refreshSignal?: number;
  onOpenMarketMall?: () => void;
  onSessionExpired?: () => void;
}

const ANIMATION_PRESETS: { id: MallFlyerAnimationPreset; label: string }[] = [
  { id: 'kenBurns', label: 'Ken Burns Cinematic' },
  { id: 'auroraDrift', label: 'Aurora Drift Glow' },
  { id: 'prismBreathe', label: 'Prism Breathe' },
  { id: 'horizonSweep', label: 'Horizon Sweep' },
  { id: 'orbitPulse', label: 'Orbit Pulse' },
  { id: 'prismPulse', label: 'Prism Pulse' },
  { id: 'cinematicParallax', label: 'Cinematic Parallax' },
  { id: 'panLeft', label: 'Pan Left' },
  { id: 'panRight', label: 'Pan Right' },
];

export default function OwnerMallFlyersPanel({
  boardToken,
  refreshSignal = 0,
  onOpenMarketMall,
  onSessionExpired,
}: OwnerMallFlyersPanelProps) {
  const [snapshot, setSnapshot] = useState<OwnerMallFlyersSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  // Draft fields when editing a flyer
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [draftTagline, setDraftTagline] = useState('');
  const [draftLocation, setDraftLocation] = useState('');
  const [draftAudience, setDraftAudience] = useState('');
  const [draftWebsite, setDraftWebsite] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [draftHighlights, setDraftHighlights] = useState('');
  const [draftMetricsText, setDraftMetricsText] = useState('');
  const [draftPricesText, setDraftPricesText] = useState('');
  const [draftImageUrl, setDraftImageUrl] = useState(FLYER_IMAGE_PRESETS[0].url);
  const [draftAnimation, setDraftAnimation] = useState<MallFlyerAnimationPreset>('kenBurns');
  const [draftCategory, setDraftCategory] = useState<Exclude<MallFlyerCategory, 'all'>>('main-website');

  // Create new custom flyer drawer
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newTagline, setNewTagline] = useState('NEW OFFICIAL PROMOTION · NAIROBI, KENYA');
  const [newSummary, setNewSummary] = useState('');
  const [newCategory, setNewCategory] = useState<Exclude<MallFlyerCategory, 'all'>>('main-website');
  const [newImageUrl, setNewImageUrl] = useState(FLYER_IMAGE_PRESETS[0].url);
  const [newAnimation, setNewAnimation] = useState<MallFlyerAnimationPreset>('auroraDrift');
  const [creating, setCreating] = useState(false);

  const loadFlyers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/owner/mall/flyers', {
        headers: getOperatorHeaders({ Authorization: `Bearer ${boardToken}` }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) throw new Error('Unable to load Mall Flyers monitoring feed.');
      const data = (await res.json()) as OwnerMallFlyersSnapshot;
      setSnapshot(data);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to fetch Mall Flyers backend.',
      });
    } finally {
      setLoading(false);
    }
  }, [boardToken, onSessionExpired]);

  useEffect(() => {
    void loadFlyers();
  }, [loadFlyers, refreshSignal]);

  const beginEdit = (flyer: MallFlyerItem) => {
    setEditingId(flyer.id);
    setDraftTitle(flyer.title);
    setDraftSubtitle(flyer.subtitle);
    setDraftTagline(flyer.tagline);
    setDraftLocation(flyer.locationBadge);
    setDraftAudience(flyer.audienceTag);
    setDraftWebsite(flyer.websiteUrl);
    setDraftSummary(flyer.summary);
    setDraftHighlights(flyer.highlights.join('\n'));
    setDraftMetricsText(flyer.metrics.map((m) => `${m.value} | ${m.label}`).join('\n'));
    setDraftPricesText(
      (flyer.priceRows || [])
        .map((r) => `${r.label} | ${r.sub || ''} | ${r.kesAmount} | ${r.displayOverride || ''}`)
        .join('\n'),
    );
    setDraftImageUrl(flyer.imageUrl);
    setDraftAnimation(flyer.animationVariant);
    setDraftCategory(flyer.category);
    setNotice(null);
  };

  const handleSaveEdit = async (flyerId: string) => {
    setSavingId(flyerId);
    setNotice(null);
    try {
      const metrics: MallFlyerMetric[] = draftMetricsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [value, label] = line.split('|').map((s) => s.trim());
          return { value: value || '-', label: label || 'Metric' };
        });

      const priceRows: MallFlyerPriceRow[] = draftPricesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [label, sub, kesStr, overrideStr] = line.split('|').map((s) => s.trim());
          return {
            label: label || 'Rate',
            ...(sub ? { sub } : {}),
            kesAmount: Math.max(0, Number(kesStr) || 0),
            ...(overrideStr ? { displayOverride: overrideStr } : {}),
          };
        });

      const highlights = draftHighlights
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch(`/api/owner/mall/flyers/${encodeURIComponent(flyerId)}`, {
        method: 'PATCH',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify({
          title: draftTitle,
          subtitle: draftSubtitle,
          tagline: draftTagline,
          locationBadge: draftLocation,
          audienceTag: draftAudience,
          websiteUrl: draftWebsite,
          summary: draftSummary,
          highlights,
          metrics,
          priceRows,
          imageUrl: draftImageUrl,
          animationVariant: draftAnimation,
          category: draftCategory,
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Failed to save flyer updates.');
      setEditingId(null);
      setNotice({ type: 'success', text: `Saved changes to "${draftTitle}" live on Market Hub Mall.` });
      await loadFlyers();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save flyer updates.',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleFlag = async (
    flyer: MallFlyerItem,
    field: 'published' | 'featuredOnFrontEnd',
  ) => {
    setSavingId(flyer.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/mall/flyers/${encodeURIComponent(flyer.id)}`, {
        method: 'PATCH',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify({ [field]: !flyer[field] }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) throw new Error('Unable to toggle flyer visibility.');
      await loadFlyers();
      setNotice({
        type: 'success',
        text: `Updated ${flyer.flyerNo} ${field === 'published' ? 'publish status' : 'front-end spotlight'}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Update failed.',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleCreateFlyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim() || creating) return;
    setCreating(true);
    setNotice(null);
    try {
      const res = await fetch('/api/owner/mall/flyers', {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify({
          title: newTitle.trim(),
          subtitle: newSubtitle.trim() || 'NAIROBI, KENYA · INTERNATIONAL',
          tagline: newTagline.trim(),
          summary: newSummary.trim(),
          category: newCategory,
          imageUrl: newImageUrl,
          animationVariant: newAnimation,
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Could not create custom flyer.');
      setNewTitle('');
      setNewSubtitle('');
      setNewSummary('');
      setShowCreateForm(false);
      setNotice({ type: 'success', text: 'Created and published new Market Hub Mall flyer.' });
      await loadFlyers();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Creation failed.',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteFlyer = async (flyer: MallFlyerItem) => {
    setSavingId(flyer.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/mall/flyers/${encodeURIComponent(flyer.id)}`, {
        method: 'DELETE',
        headers: getOperatorHeaders({ Authorization: `Bearer ${boardToken}` }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) throw new Error('Unable to delete flyer.');
      setNotice({ type: 'success', text: `Deleted flyer "${flyer.title}".` });
      await loadFlyers();
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setSavingId(null);
    }
  };

  const handleResetDefaults = async () => {
    setResetting(true);
    setNotice(null);
    try {
      const res = await fetch('/api/owner/mall/flyers/reset', {
        method: 'POST',
        headers: getOperatorHeaders({ Authorization: `Bearer ${boardToken}` }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) throw new Error('Reset failed.');
      setNotice({
        type: 'success',
        text: 'Restored all 14 Official MARKET HUB MALL Flyers (Nairobi, Kenya) cleanly.',
      });
      await loadFlyers();
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Reset error.' });
    } finally {
      setResetting(false);
    }
  };

  const flyers = snapshot?.flyers || [];
  const events: MallFlyerEventRecord[] = snapshot?.recentEvents || [];
  const summary = snapshot?.summary;

  return (
    <div className="space-y-6 rounded-2xl border border-[#D4AF37]/40 bg-[#09090B] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-[#D4AF37]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Private Owner Command · 14-Flyer Studio &amp; Backend Monitor</span>
          </p>
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            Market Hub Mall Flyers — Live Monitor, Editor &amp; Action Telemetry
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Edit copy, prices, animations, images, and front-end spotlight flags across all 14 Nairobi &amp; International flyers, and monitor client clicks and job applications in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenMarketMall && (
            <button
              type="button"
              onClick={onOpenMarketMall}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#111114] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#D4AF37]"
            >
              <Store className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>View Mall Front End</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#D4AF37] px-3.5 py-2 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Custom Flyer</span>
          </button>
          <button
            type="button"
            onClick={() => void handleResetDefaults()}
            disabled={resetting}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} />
            <span>Reset 14 Defaults</span>
          </button>
          <button
            type="button"
            onClick={() => void loadFlyers()}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#111114] px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:border-[#D4AF37]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Telemetry Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-3.5">
          <p className="font-mono text-[10px] uppercase text-[#71717A]">Total Flyers</p>
          <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {summary?.totalFlyers ?? flyers.length}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-3.5">
          <p className="font-mono text-[10px] uppercase text-[#71717A]">Published Live</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
            {summary?.publishedCount ?? flyers.filter((f) => f.published).length}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-3.5">
          <p className="font-mono text-[10px] uppercase text-[#71717A]">Front-End Spotlight</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
            {summary?.featuredCount ?? flyers.filter((f) => f.featuredOnFrontEnd).length}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-3.5">
          <p className="font-mono text-[10px] uppercase text-[#71717A]">CTA Actions</p>
          <p className="mt-1 font-mono text-2xl font-bold text-sky-300 tabular-nums">
            {(summary?.totalClicks ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-3.5">
          <p className="font-mono text-[10px] uppercase text-[#71717A]">Job Applications</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-300 tabular-nums">
            {summary?.jobApplicationsCount ?? 0}
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs ${
            notice.type === 'success'
              ? 'border-emerald-400/45 bg-emerald-500/10 text-emerald-100'
              : 'border-red-500/45 bg-red-500/10 text-red-100'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice.text}</span>
          </span>
          <button type="button" onClick={() => setNotice(null)} className="font-mono text-[10px] uppercase underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Create New Custom Flyer Form */}
      {showCreateForm && (
        <form onSubmit={handleCreateFlyer} className="space-y-4 rounded-2xl border border-[#D4AF37]/45 bg-[#111114] p-5">
          <h3 className="font-display text-base font-bold text-white">Create New Custom Market Hub Mall Flyer</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Flyer Title (e.g. NAIROBI VIP NIGHT MARKET)"
              className="rounded-xl border border-white/15 bg-[#09090B] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              type="text"
              value={newSubtitle}
              onChange={(e) => setNewSubtitle(e.target.value)}
              placeholder="Subtitle (e.g. 280 Shops Open Late)"
              className="rounded-xl border border-white/15 bg-[#09090B] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              type="text"
              value={newTagline}
              onChange={(e) => setNewTagline(e.target.value)}
              placeholder="Gold Tagline"
              className="rounded-xl border border-white/15 bg-[#09090B] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as Exclude<MallFlyerCategory, 'all'>)}
              className="rounded-xl border border-white/15 bg-[#09090B] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            >
              {FLYER_CATEGORY_OPTIONS.filter((c) => c.id !== 'all').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#09090B] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            >
              {FLYER_IMAGE_PRESETS.map((p) => (
                <option key={p.url} value={p.url}>
                  Image: {p.label}
                </option>
              ))}
            </select>
            <select
              value={newAnimation}
              onChange={(e) => setNewAnimation(e.target.value as MallFlyerAnimationPreset)}
              className="rounded-xl border border-white/15 bg-[#09090B] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            >
              {ANIMATION_PRESETS.map((a) => (
                <option key={a.id} value={a.id}>
                  Motion: {a.label}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            required
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
            placeholder="Flyer promotional copy..."
            className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="min-h-[40px] rounded-xl border border-white/15 px-4 text-xs text-[#D4D4D8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-bold text-[#09090B] disabled:opacity-60"
            >
              {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              <span>Publish Flyer Now</span>
            </button>
          </div>
        </form>
      )}

      {/* Main Layout: Left Flyers Control Cards + Right Live Activity Stream */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {flyers.map((flyer) => {
            const isEditing = editingId === flyer.id;
            return (
              <div
                key={flyer.id}
                className="rounded-2xl border border-white/15 bg-[#111114] p-4 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-28 shrink-0 overflow-hidden rounded-xl border border-[#D4AF37]/40">
                      <AnimatedImage
                        src={isEditing ? draftImageUrl : flyer.imageUrl}
                        alt={flyer.title}
                        variant={isEditing ? draftAnimation : flyer.animationVariant}
                        overlayMode="specular"
                        containerClassName="aspect-[16/10] w-full"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-[#D4AF37]">{flyer.flyerNo}</span>
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                            flyer.published ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-700/60 text-zinc-300'
                          }`}
                        >
                          {flyer.published ? 'PUBLISHED' : 'PAUSED'}
                        </span>
                        {flyer.featuredOnFrontEnd && (
                          <span className="rounded bg-[#D4AF37]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#D4AF37]">
                            SPOTLIGHT
                          </span>
                        )}
                      </div>
                      <h4 className="font-display text-base font-bold text-white truncate">{flyer.title}</h4>
                      <p className="text-xs text-[#A1A1AA]">
                        {flyer.subtitle} · {flyer.clicksCount} actions · {flyer.viewsCount} views
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={savingId === flyer.id}
                      onClick={() => void handleToggleFlag(flyer, 'published')}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-2.5 text-[11px] font-semibold text-white hover:border-[#D4AF37]"
                    >
                      {flyer.published ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      <span>{flyer.published ? 'Pause' : 'Publish'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={savingId === flyer.id}
                      onClick={() => void handleToggleFlag(flyer, 'featuredOnFrontEnd')}
                      className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold ${
                        flyer.featuredOnFrontEnd
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-white/15 bg-[#09090B] text-[#A1A1AA]'
                      }`}
                    >
                      <Star className="h-3 w-3" />
                      <span>Front End</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingId(null) : beginEdit(flyer))}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#D4AF37] px-3 text-[11px] font-bold text-[#09090B] hover:bg-[#E0BE4A]"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>{isEditing ? 'Close' : 'Edit Flyer'}</span>
                    </button>
                    {!flyer.id.startsWith('mall-flyer-') && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteFlyer(flyer)}
                        className="inline-flex min-h-[36px] items-center rounded-lg border border-red-500/35 bg-[#09090B] px-2.5 text-red-300 hover:bg-red-500/20"
                        aria-label={`Delete ${flyer.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isEditing && (
                  <div className="space-y-3 border-t border-white/10 pt-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] mb-1">Flyer Title</label>
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] mb-1">Subtitle</label>
                        <input
                          type="text"
                          value={draftSubtitle}
                          onChange={(e) => setDraftSubtitle(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] mb-1">Gold Tagline</label>
                        <input
                          type="text"
                          value={draftTagline}
                          onChange={(e) => setDraftTagline(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] mb-1">Location Badge</label>
                        <input
                          type="text"
                          value={draftLocation}
                          onChange={(e) => setDraftLocation(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] mb-1">Image Preset</label>
                        <select
                          value={draftImageUrl}
                          onChange={(e) => setDraftImageUrl(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                        >
                          {FLYER_IMAGE_PRESETS.map((p) => (
                            <option key={p.url} value={p.url}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] mb-1">Animation Motion</label>
                        <select
                          value={draftAnimation}
                          onChange={(e) => setDraftAnimation(e.target.value as MallFlyerAnimationPreset)}
                          className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                        >
                          {ANIMATION_PRESETS.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#A1A1AA] mb-1">Summary Copy</label>
                      <textarea
                        rows={2}
                        value={draftSummary}
                        onChange={(e) => setDraftSummary(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] mb-1">
                          Highlights (one per line)
                        </label>
                        <textarea
                          rows={4}
                          value={draftHighlights}
                          onChange={(e) => setDraftHighlights(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-[11px] text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#A1A1AA] mb-1">
                          Pricing Rows (Label | Sub | KES Amount | Optional Override)
                        </label>
                        <textarea
                          rows={4}
                          value={draftPricesText}
                          onChange={(e) => setDraftPricesText(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-[11px] text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#A1A1AA] mb-1">
                        Metrics (Value | Label, one per line)
                      </label>
                      <textarea
                        rows={2}
                        value={draftMetricsText}
                        onChange={(e) => setDraftMetricsText(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-[11px] text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-[38px] rounded-xl border border-white/15 px-4 text-xs text-[#D4D4D8]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={savingId === flyer.id}
                        onClick={() => void handleSaveEdit(flyer.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500 px-5 text-xs font-bold text-[#09090B] hover:bg-emerald-400 disabled:opacity-50"
                      >
                        {savingId === flyer.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span>Save Live Adjustments</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Real-Time Flyer Clicks, Edits & Hiring Stream */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-white/15 bg-[#111114] p-4 space-y-3">
            <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#D4AF37]" />
              <span>Live Flyer Activity &amp; Job Applications</span>
            </h3>
            {events.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-[#09090B] p-4 text-xs text-[#71717A]">
                Customer flyer button clicks, wallet actions, and job applications will appear here immediately.
              </p>
            ) : (
              <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
                {events.map((ev) => (
                  <div key={ev.id} className="rounded-xl border border-white/10 bg-[#09090B] p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="font-bold text-[#D4AF37] uppercase">{ev.actionType}</span>
                      <span className="text-[#71717A]">{new Date(ev.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="font-semibold text-white">{ev.flyerTitle}</p>
                    <p className="text-[11px] text-[#A1A1AA]">{ev.detail}</p>
                    {ev.applicantName && (
                      <p className="font-mono text-[10px] text-emerald-300">
                        Applicant: {ev.applicantName} ({ev.applicantContact}) · {ev.roleApplied}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
