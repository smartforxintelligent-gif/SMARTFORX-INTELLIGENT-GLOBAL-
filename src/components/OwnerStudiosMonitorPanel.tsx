import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Cpu,
  Disc3,
  Download,
  ExternalLink,
  Flame,
  Headphones,
  Loader2,
  Lock,
  MapPin,
  Mic,
  Music2,
  Pause,
  Play,
  Power,
  Radio,
  RefreshCw,
  Rss,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Star,
  Ticket,
  Trash2,
  Tv,
  Zap,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import type {
  AppRoute,
  BandBookingRecord,
  BandPlatformChannel,
  BandRecordingSessionTake,
  BroadcastChannelLink,
  OwnerStudiosOverviewResponse,
  StudioEquipmentStatus,
  StudioEquipmentUnit,
} from '../types';
import { downloadCsvFile } from '../utils/qrAndExport';
import { safeHttpHref } from '../utils/safeUrl';
import AnimatedImage from './AnimatedImage';
import { StudioPlatformLogo } from './ChannelLogos';

interface OwnerStudiosMonitorPanelProps {
  mode: 'broadcast' | 'band';
  boardToken: string;
  refreshSignal?: number;
  onNavigate?: (route: AppRoute) => void;
  onAuditUpdated?: () => void;
  onSessionExpired?: () => void;
}

export default function OwnerStudiosMonitorPanel({
  mode,
  boardToken,
  refreshSignal = 0,
  onNavigate,
  onAuditUpdated,
  onSessionExpired,
}: OwnerStudiosMonitorPanelProps) {
  const [data, setData] = useState<OwnerStudiosOverviewResponse | null>(null);
  const [equipment, setEquipment] = useState<StudioEquipmentUnit[]>([]);
  const [recordingTakes, setRecordingTakes] = useState<BandRecordingSessionTake[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchOverview = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [res, eqRes] = await Promise.all([
        fetch('/api/owner/studios-overview', {
          headers: { Authorization: `Bearer ${boardToken}` },
        }),
        fetch(`/api/studios/equipment?studio=${mode}`),
      ]);
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const payload = await res.json();
      if (!res.ok) {
        throw new Error((payload as { error?: string }).error || 'Unable to load Owner studio backend.');
      }
      setData(payload as OwnerStudiosOverviewResponse);
      if (eqRes.ok) {
        const eqJson = (await eqRes.json()) as {
          equipment?: StudioEquipmentUnit[];
          recordingSessions?: BandRecordingSessionTake[];
        };
        setEquipment(Array.isArray(eqJson.equipment) ? eqJson.equipment : []);
        setRecordingTakes(Array.isArray(eqJson.recordingSessions) ? eqJson.recordingSessions : []);
      }
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to reach studio backend.',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [boardToken, mode, onSessionExpired]);

  useEffect(() => {
    void fetchOverview(false);
  }, [fetchOverview, refreshSignal]);

  const handleSetEquipmentStatus = async (
    unit: StudioEquipmentUnit,
    status: StudioEquipmentStatus,
  ) => {
    setBusyId(unit.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/studios/equipment/${encodeURIComponent(unit.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((json as { error?: string }).error || 'Failed to update hardware status.');
      }
      await fetchOverview(false);
      onAuditUpdated?.();
      setNotice({
        type: 'success',
        text: `Studio hardware "${unit.name}" updated to ${status}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update hardware rig.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBroadcastChannel = async (ch: BroadcastChannelLink) => {
    setBusyId(ch.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/broadcast/channels/${encodeURIComponent(ch.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ connected: !ch.connected }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error((json as { error?: string }).error || 'Failed to toggle channel.');
      await fetchOverview(false);
      onAuditUpdated?.();
      setNotice({
        type: 'success',
        text: `${ch.platform} is now ${!ch.connected ? 'LIVE & Connected' : 'Paused'} across your Broadcast Studio.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update broadcast channel.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBroadcastDispatch = async (id: string) => {
    setBusyId(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/broadcast/dispatches/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error((json as { error?: string }).error || 'Could not archive broadcast dispatch.');
      }
      await fetchOverview(false);
      onAuditUpdated?.();
      setNotice({ type: 'success', text: 'Broadcast dispatch archived from live feed.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to remove broadcast dispatch.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBandPlatform = async (pl: BandPlatformChannel) => {
    setBusyId(pl.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/band/platforms/${encodeURIComponent(pl.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ connected: !pl.connected }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error((json as { error?: string }).error || 'Failed to update DSP.');
      await fetchOverview(false);
      onAuditUpdated?.();
      setNotice({
        type: 'success',
        text: `${pl.platform} is now ${!pl.connected ? 'Connected' : 'Paused'} for Band Music Studio.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update Band DSP platform.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateBookingStatus = async (
    bookingId: string,
    status: NonNullable<BandBookingRecord['status']>,
  ) => {
    setBusyId(bookingId);
    setNotice(null);
    try {
      const res = await fetch(`/api/band/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error((json as { error?: string }).error || 'Could not update booking status.');
      await fetchOverview(false);
      onAuditUpdated?.();
      setNotice({ type: 'success', text: `Band booking status updated to "${status}".` });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update band booking.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTrack = async (trackId: string, title: string) => {
    setBusyId(trackId);
    setNotice(null);
    try {
      const res = await fetch(`/api/band/tracks/${encodeURIComponent(trackId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error((json as { error?: string }).error || 'Unable to remove track.');
      }
      await fetchOverview(false);
      onAuditUpdated?.();
      setNotice({ type: 'success', text: `Removed track "${title}" from Band Studio catalog.` });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to remove track.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleControlTrack = async (
    trackId: string,
    title: string,
    action: 'hyper-boost' | 'toggle-feature' | 'pause-boost' | 'resume-boost',
  ) => {
    setBusyId(trackId);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/band/tracks/${encodeURIComponent(trackId)}/control`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ action }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((json as { error?: string }).error || 'Unable to update track control.');
      }
      await fetchOverview(false);
      onAuditUpdated?.();
      const label =
        action === 'hyper-boost'
          ? `Triggered 5x Owner Hyper-Boost across all 14 channels for "${title}".`
          : action === 'toggle-feature'
            ? `Updated Main Stage Spotlight status for "${title}".`
            : action === 'pause-boost'
              ? `Paused social boost campaign for "${title}".`
              : `Resumed automatic social boost for "${title}".`;
      setNotice({ type: 'success', text: label });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to apply track boost control.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    if (!data) return;
    if (mode === 'broadcast') {
      downloadCsvFile(
        'smartforx-owner-broadcast-studio.csv',
        ['Published', 'Format', 'Title', 'Sector', 'Channels', 'Digest'],
        data.broadcast.dispatches.map((d) => [
          d.publishedAt,
          d.formatLabel,
          d.title,
          d.sector,
          d.platformsCount,
          d.digest,
        ]),
      );
      return;
    }
    downloadCsvFile(
      'smartforx-owner-band-studio.csv',
      ['Type', 'Title/Ref', 'Detail', 'Metric/City', 'Timestamp/Date'],
      [
        ...data.band.tracks.map((t) => [
          'Master Track',
          t.title,
          `${t.album} · ${t.genre}`,
          `${t.playsCount} plays / ${t.likesCount} likes`,
          t.createdAt,
        ]),
        ...data.band.bookings.map((b) => [
          'Private Booking',
          b.bookingRef,
          `${b.clientName} (${b.email}) · ${b.status || 'New Inquiry'}`,
          `${b.cityCountry} · ${b.eventType}`,
          b.eventDate,
        ]),
      ],
    );
  };

  if (loading || !data) {
    return (
      <div className="rounded-xl border border-[#D4AF37]/30 bg-[#09090B] p-10 text-center font-mono text-xs text-[#D4AF37]">
        Loading Private {mode === 'broadcast' ? 'Broadcast Media' : 'Band Music'} Backend Telemetry...
      </div>
    );
  }

  const recentStudioHttp = data.recentHttp.filter(
    (item) => item.category === mode || item.category === 'studio',
  );
  const events = mode === 'broadcast' ? data.broadcast.recentEvents : data.band.recentEvents;

  return (
    <div className="space-y-6 rounded-xl border border-[#D4AF37]/40 bg-[#09090B] p-6">
      {/* Header + Animated Studio Strip */}
      <div className="grid gap-5 rounded-xl border border-white/10 bg-[#111114] p-5 lg:grid-cols-12 lg:items-center">
        <div className="overflow-hidden rounded-lg border border-white/10 lg:col-span-4">
          <AnimatedImage
            src={mode === 'broadcast' ? ASSETS.broadcastStudioStage : ASSETS.bandLiveStageArena}
            alt={mode === 'broadcast' ? 'Broadcast Media 5K Studio' : 'Band Music 5K Soundstage'}
            variant={mode === 'broadcast' ? 'cinematicParallax' : 'orbitPulse'}
            overlayMode="opticScan"
            containerClassName="aspect-[16/9] w-full"
          />
        </div>

        <div className="space-y-3 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                {mode === 'broadcast' ? <Radio className="h-3.5 w-3.5" /> : <Music2 className="h-3.5 w-3.5" />}
                <span>
                  {mode === 'broadcast'
                    ? 'Private Owner Broadcast Studio Backend'
                    : 'Private Owner Band Music & 5K Soundstage Backend'}
                </span>
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
                {mode === 'broadcast'
                  ? '5K Broadcast Media · 14-Channel Monitor & Dispatch Vault'
                  : '5K Band Soundstage · Streams, Tracks, VIP Tour & Private Bookings'}
              </h2>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                {mode === 'broadcast'
                  ? 'Monitor every live keynote, RSS/XML syndication ping, and all 14 broadcast social & video endpoints right inside your Private Owner console.'
                  : 'Track real-time plays, studio masters, 14 music DSPs, VIP arena seat capacity, and private client booking inquiries restricted strictly to the Owner.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchOverview(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh Backend</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Studio CSV</span>
            </button>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate(mode === 'broadcast' ? 'broadcast' : 'band-music')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
              >
                <span>Open Public {mode === 'broadcast' ? 'Broadcast Studio' : 'Band Music Stage'}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
            notice.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* KPI Row */}
      {mode === 'broadcast' ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
              <span>Connected Channels</span>
              <Tv className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
              {data.broadcast.stats.connectedPlatforms} / {data.broadcast.stats.totalPlatforms}
            </p>
            <p className="mt-1 text-[11px] text-[#71717A]">Owner-controlled endpoints</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
              <span>Published Dispatches</span>
              <Radio className="h-3.5 w-3.5 text-[#D4AF37]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
              {data.broadcast.stats.totalDispatches}
            </p>
            <p className="mt-1 text-[11px] text-[#71717A]">5K simulcast &amp; press wire packs</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
              <span>RSS &amp; XML Feeds</span>
              <Rss className="h-3.5 w-3.5 text-[#D4AF37]" />
            </div>
            <p className="mt-2 font-mono text-sm font-bold text-[#D4AF37]">/feed.xml · /sitemap.xml</p>
            <p className="mt-1 text-[11px] text-[#71717A]">Syndication discovery active</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
              <span>Live Activity Events</span>
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
              {events.length}
            </p>
            <p className="mt-1 text-[11px] text-[#71717A]">{recentStudioHttp.length} recent API hits</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          <div className="rounded-xl border border-amber-400/35 bg-gradient-to-br from-[#191409] via-[#111114] to-[#09090B] p-4">
            <div className="flex items-center justify-between text-[11px] text-amber-200/80">
              <span>Master Tracks</span>
              <Disc3 className="h-3.5 w-3.5 text-[#D4AF37]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
              {data.band.stats.totalTracks}
            </p>
            <p className="mt-1 text-[11px] text-[#A1A1AA] tabular-nums">
              {data.band.stats.recordedTracksCount ?? 0} user recordings
            </p>
          </div>
          <div className="rounded-xl border border-emerald-400/35 bg-gradient-to-br from-[#091A14] via-[#111114] to-[#09090B] p-4">
            <div className="flex items-center justify-between text-[11px] text-emerald-200/80">
              <span>Total Streams</span>
              <Headphones className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
              {data.band.stats.totalPlays.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-[#A1A1AA] tabular-nums">
              {data.band.stats.totalLikes.toLocaleString()} fan likes
            </p>
          </div>
          <div className="rounded-xl border border-cyan-400/35 bg-gradient-to-br from-[#091820] via-[#111114] to-[#09090B] p-4">
            <div className="flex items-center justify-between text-[11px] text-cyan-200/80">
              <span>Social Boost Reach</span>
              <Flame className="h-3.5 w-3.5 text-cyan-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-cyan-300 tabular-nums">
              {(data.band.stats.totalSocialReach ?? 0).toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-[#A1A1AA] tabular-nums">
              {data.band.stats.activeBoostsCount ?? 0} active campaigns
            </p>
          </div>
          <div className="rounded-xl border border-fuchsia-400/35 bg-gradient-to-br from-[#1C0C1D] via-[#111114] to-[#09090B] p-4">
            <div className="flex items-center justify-between text-[11px] text-fuchsia-200/80">
              <span>DSP Platforms</span>
              <Tv className="h-3.5 w-3.5 text-fuchsia-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-fuchsia-300 tabular-nums">
              {data.band.stats.connectedPlatforms} / {data.band.stats.totalPlatforms}
            </p>
            <p className="mt-1 text-[11px] text-[#A1A1AA] tabular-nums">
              {data.band.stats.totalDispatches} release drops
            </p>
          </div>
          <div className="rounded-xl border border-amber-300/30 bg-gradient-to-br from-[#1B130B] via-[#111114] to-[#09090B] p-4">
            <div className="flex items-center justify-between text-[11px] text-amber-200/80">
              <span>VIP Tour Seats</span>
              <Ticket className="h-3.5 w-3.5 text-amber-300" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
              {data.band.stats.vipSeatsRemaining}
            </p>
            <p className="mt-1 text-[11px] text-[#A1A1AA] tabular-nums">
              {data.band.stats.upcomingShows} arena stops
            </p>
          </div>
          <div className="rounded-xl border border-sky-400/30 bg-gradient-to-br from-[#0A1320] via-[#111114] to-[#09090B] p-4">
            <div className="flex items-center justify-between text-[11px] text-sky-200/80">
              <span>Private Bookings</span>
              <Calendar className="h-3.5 w-3.5 text-sky-300" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-sky-300 tabular-nums">
              {data.band.stats.bookingsCount}
            </p>
            <p className="mt-1 text-[11px] text-[#A1A1AA]">Owner-only inquiry desk</p>
          </div>
        </div>
      )}

      {/* Owner Studio Controls + Platform Switchboard */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 14-Platform Switchboard with Logos */}
        <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                {mode === 'broadcast' ? '14 Broadcast Platforms Switchboard' : '14 Band Streaming & Stage DSPs'}
              </h3>
              <p className="text-[11px] text-[#A1A1AA]">
                Activate or pause delivery channels directly from your Private Owner dashboard.
              </p>
            </div>
          </div>

          <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
            {(mode === 'broadcast' ? data.broadcast.channels : data.band.platforms).map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <StudioPlatformLogo platformId={ch.id} category={ch.category} size={28} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#FAFAFA]">{ch.platform}</p>
                    <p className="truncate font-mono text-[10px] text-[#A1A1AA]">
                      {ch.handleOrEndpoint} · {ch.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {safeHttpHref(ch.channelUrl) && (
                    <a
                      href={safeHttpHref(ch.channelUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Open ${ch.platform}`}
                      className="rounded border border-white/15 p-1.5 text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={busyId === ch.id}
                    onClick={() =>
                      mode === 'broadcast'
                        ? void handleToggleBroadcastChannel(ch as BroadcastChannelLink)
                        : void handleToggleBandPlatform(ch as BandPlatformChannel)
                    }
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      ch.connected
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                        : 'border-white/15 bg-[#111114] text-[#71717A] hover:text-[#FAFAFA]'
                    } disabled:opacity-50`}
                  >
                    {busyId === ch.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Power className="h-3 w-3" />
                    )}
                    <span>{ch.connected ? 'ACTIVE' : 'PAUSED'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Dispatches (Broadcast) OR Private Bookings & Tour VIP Seats (Band) */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#111114] p-5 lg:col-span-6">
          {mode === 'broadcast' ? (
            <>
              <div className="border-b border-white/10 pb-3">
                <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                  Published 5K Broadcast Dispatches ({data.broadcast.dispatches.length})
                </h3>
                <p className="text-[11px] text-[#A1A1AA]">
                  Cryptographically digested broadcast drops across all 14 connected platforms.
                </p>
              </div>
              <div className="max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
                {data.broadcast.dispatches.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#71717A]">
                    No broadcast dispatches archived yet.
                  </p>
                ) : (
                  data.broadcast.dispatches.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-lg border border-white/10 bg-[#09090B] p-3.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="text-[#D4AF37] font-semibold">
                          {d.formatLabel} · {d.digest}
                        </span>
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => void handleDeleteBroadcastDispatch(d.id)}
                          aria-label={`Remove ${d.title}`}
                          className="rounded border border-white/10 p-1 text-[#71717A] hover:border-red-500/40 hover:text-red-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="font-semibold text-[#FAFAFA]">{d.title}</p>
                      <p className="text-[11px] text-[#A1A1AA]">{d.summary}</p>
                      <p className="font-mono text-[10px] text-emerald-300">
                        {d.sector} · {d.platformsCount} platforms · {new Date(d.publishedAt).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <>
              <div className="border-b border-white/10 pb-3">
                <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                  Private Band Bookings &amp; Tour VIP Capacity
                </h3>
                <p className="text-[11px] text-[#A1A1AA]">
                  Client event booking requests (private Owner view) and live arena VIP seat counts.
                </p>
              </div>

              {/* Concert VIP Seat Capacity Pills */}
              <div className="grid gap-2 sm:grid-cols-2">
                {data.band.concerts.map((show) => (
                  <div
                    key={show.id}
                    className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#D4AF37]">
                        <MapPin className="h-3 w-3" />
                        {show.city}
                      </span>
                      <span className="text-emerald-300 tabular-nums">
                        {show.vipSeatsRemaining}/{show.vipSeatsTotal} VIP left
                      </span>
                    </div>
                    <p className="mt-1 truncate font-medium text-[#FAFAFA]">{show.venue}</p>
                    <p className="text-[10px] text-[#71717A]">
                      {show.dateLabel} · ${show.ticketPriceUsd}
                    </p>
                  </div>
                ))}
              </div>

              {/* Private Client Bookings */}
              <div className="max-h-[240px] space-y-2.5 overflow-y-auto pr-1">
                {data.band.bookings.length === 0 ? (
                  <div className="rounded-lg border border-white/10 bg-[#09090B] p-5 text-center text-xs text-[#A1A1AA]">
                    No private concert booking inquiries submitted yet. New bookings submitted on Band Music will appear here immediately for Owner approval.
                  </div>
                ) : (
                  data.band.bookings.map((bk) => {
                    const currentStatus = bk.status || 'New Inquiry';
                    return (
                      <div
                        key={bk.id}
                        className="rounded-lg border border-[#D4AF37]/25 bg-[#09090B] p-3.5 text-xs space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="font-semibold text-[#D4AF37]">{bk.bookingRef}</span>
                          <span className="rounded border border-white/15 px-2 py-0.5 text-[#FAFAFA]">
                            {currentStatus}
                          </span>
                        </div>
                        <p className="font-semibold text-[#FAFAFA]">
                          {bk.clientName} · {bk.eventType} ({bk.cityCountry})
                        </p>
                        <p className="text-[11px] text-[#A1A1AA]">
                          {bk.email} · Date: {bk.eventDate}{' '}
                          {bk.needs5kLivestream ? '· 5K Livestream Requested' : ''}
                        </p>
                        {bk.notes && <p className="text-[11px] text-[#D4D4D8]">{bk.notes}</p>}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(['Confirmed', 'Scheduled', 'Completed'] as const).map((nextSt) => (
                            <button
                              key={nextSt}
                              type="button"
                              disabled={busyId === bk.id || currentStatus === nextSt}
                              onClick={() => void handleUpdateBookingStatus(bk.id, nextSt)}
                              className={`rounded border px-2 py-1 text-[10px] font-medium ${
                                currentStatus === nextSt
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                  : 'border-white/15 bg-[#111114] text-[#FAFAFA] hover:border-[#D4AF37]'
                              } disabled:opacity-50`}
                            >
                              {nextSt}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* All-Social Media Boost Campaigns Monitor + Track Control Console (Band Mode) */}
      {mode === 'band' && (
        <>
          <div className="rounded-xl border border-cyan-400/35 bg-gradient-to-br from-[#0A1320] via-[#111114] to-[#150E1D] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#FAFAFA]">
                  <Share2 className="h-4 w-4 text-cyan-400" />
                  <span>
                    All-Social Media Music Boost Engine ({(data.band.boostCampaigns || []).length} Campaigns)
                  </span>
                </h3>
                <p className="mt-0.5 text-[11px] text-[#A1A1AA]">
                  Every recorded and published track is automatically amplified across Spotify, Apple Music, YouTube, TikTok, Instagram, Facebook, X, WhatsApp, and 14 connected endpoints. Trigger 5x Hyper-Boosts or pause directly below.
                </p>
              </div>
              <span className="font-mono text-[11px] font-semibold text-cyan-300 tabular-nums">
                {(data.band.stats.totalSocialReach ?? 0).toLocaleString()} Total Impressions
              </span>
            </div>

            {!data.band.boostCampaigns || data.band.boostCampaigns.length === 0 ? (
              <div className="rounded-lg border border-white/10 bg-[#09090B] p-6 text-center text-xs text-[#A1A1AA]">
                No music boost campaigns active yet. Publish a track or recording from Band Music to launch automatic 14-platform social amplification.
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {data.band.boostCampaigns.map((camp) => {
                  const isPaused = camp.status === 'Paused';
                  const isHyper = camp.status === 'Hyper-Boost x5';
                  const progressPct = Math.min(
                    100,
                    Math.max(18, Math.round((camp.impressionsCount / 40000) * 100)),
                  );
                  return (
                    <div
                      key={camp.id}
                      className={`rounded-xl border p-4 text-xs space-y-3 ${
                        isHyper
                          ? 'border-fuchsia-400/45 bg-[#160F1E]'
                          : isPaused
                            ? 'border-white/10 bg-[#09090B]'
                            : 'border-cyan-400/35 bg-[#0A131C]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-bold text-[#FAFAFA]">
                            {camp.trackTitle}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#A1A1AA]">
                            {camp.artistName} · {camp.genre} · Beat: {camp.beatPackName}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 font-mono text-[10px] font-bold uppercase ${
                            isHyper
                              ? 'text-fuchsia-300'
                              : isPaused
                                ? 'text-[#71717A]'
                                : 'text-emerald-300'
                          }`}
                        >
                          {camp.status} ({camp.boostMultiplier}x)
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                          <span className="text-cyan-300">
                            {camp.impressionsCount.toLocaleString()} impressions · {camp.sharesCount.toLocaleString()} shares
                          </span>
                          <span className="text-amber-300">
                            {camp.clicksCount.toLocaleString()} clicks · {camp.platformsCount} channels
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full transition-all duration-300 ${
                              isHyper
                                ? 'bg-gradient-to-r from-fuchsia-400 via-amber-300 to-cyan-400'
                                : isPaused
                                  ? 'bg-white/25'
                                  : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#A1A1AA]">
                        <span>
                          Voices: {camp.voiceLayers.length > 0 ? camp.voiceLayers.join(' · ') : 'Full Ensemble'}
                        </span>
                        <span>Seal {camp.campaignSeal}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2.5">
                        <button
                          type="button"
                          disabled={busyId === camp.trackId}
                          onClick={() =>
                            void handleControlTrack(camp.trackId, camp.trackTitle, 'hyper-boost')
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-fuchsia-400 to-amber-300 px-2.5 py-1 text-[11px] font-semibold text-[#09090B] hover:brightness-110 disabled:opacity-50"
                        >
                          <Zap className="h-3 w-3" />
                          <span>Hyper-Boost x5</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === camp.trackId}
                          onClick={() =>
                            void handleControlTrack(
                              camp.trackId,
                              camp.trackTitle,
                              isPaused ? 'resume-boost' : 'pause-boost',
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#111114] px-2.5 py-1 text-[11px] font-medium text-[#FAFAFA] hover:border-cyan-400 disabled:opacity-50"
                        >
                          {isPaused ? <Play className="h-3 w-3 text-emerald-300" /> : <Pause className="h-3 w-3 text-amber-300" />}
                          <span>{isPaused ? 'Resume Boost' : 'Pause Boost'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Band Tracks Catalog Table (Band Mode) */}
          <div className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
                  5K Soundstage Master Catalog ({data.band.tracks.length} Tracks)
                </h3>
                <p className="text-[11px] text-[#A1A1AA]">
                  Monitor live stream plays, Bass/Tutter/Altire/Soprano vocal layers, social reach, and stage spotlight status.
                </p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {data.band.tracks.map((track) => (
                <div
                  key={track.id}
                  className={`flex flex-col justify-between gap-2.5 rounded-lg border p-3.5 text-xs ${
                    track.featuredOnStage
                      ? 'border-[#D4AF37]/50 bg-gradient-to-b from-[#1A160B] to-[#09090B]'
                      : 'border-white/10 bg-[#09090B]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#D4AF37]">
                      <span>
                        {track.genre}
                        {track.isUserRecording ? ' · Recorded Live' : ''}
                      </span>
                      <span className="tabular-nums">
                        {track.bpm} BPM · {track.musicalKey}
                      </span>
                    </div>
                    <p className="mt-1 font-semibold text-[#FAFAFA]">{track.title}</p>
                    <p className="text-[11px] text-[#A1A1AA]">
                      {track.album} · {track.featuredArtist}
                    </p>
                    {(track.voiceLayers?.length || track.beatPackName) && (
                      <p className="mt-1 font-mono text-[10px] text-cyan-300">
                        {track.voiceLayers?.length ? track.voiceLayers.join(' · ') : 'Full Ensemble'}
                        {track.beatPackName ? ` / ${track.beatPackName}` : ''}
                      </p>
                    )}
                    <p className="mt-1 font-mono text-[10px] text-fuchsia-300 tabular-nums">
                      Boost: {track.boostStatus || 'Active'} · {(track.socialReachCount || 0).toLocaleString()} reach
                    </p>
                  </div>
                  <div className="space-y-2 border-t border-white/10 pt-2">
                    <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                      <span className="text-emerald-300">
                        {track.playsCount.toLocaleString()} plays · {track.likesCount.toLocaleString()} likes
                      </span>
                      <button
                        type="button"
                        disabled={busyId === track.id}
                        onClick={() => void handleDeleteTrack(track.id, track.title)}
                        aria-label={`Remove ${track.title}`}
                        className="rounded border border-white/15 p-1 text-[#71717A] hover:border-red-500/40 hover:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === track.id}
                        onClick={() => void handleControlTrack(track.id, track.title, 'hyper-boost')}
                        className="inline-flex items-center gap-1 rounded border border-cyan-400/40 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
                      >
                        <Zap className="h-2.5 w-2.5" />
                        <span>Boost x5</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === track.id}
                        onClick={() => void handleControlTrack(track.id, track.title, 'toggle-feature')}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold disabled:opacity-50 ${
                          track.featuredOnStage
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                            : 'border-white/15 bg-[#111114] text-[#FAFAFA] hover:border-[#D4AF37]'
                        }`}
                      >
                        <Star className="h-2.5 w-2.5" />
                        <span>{track.featuredOnStage ? 'Featured' : 'Feature'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Studio Hardware Racks & Sealed Band Recording Takes */}
      <div className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-[#FAFAFA]">
              <Cpu className="h-4 w-4 text-[#D4AF37]" />
              <span>
                {mode === 'broadcast'
                  ? `5K Broadcast Security & Hardware Rack (${equipment.filter((u) => u.status === 'Online').length}/${equipment.length} Online)`
                  : `Pro Band Recording Studio Equipment Rack (${equipment.filter((u) => u.status === 'Online').length}/${equipment.length} Online)`}
              </span>
            </h3>
            <p className="text-[11px] text-[#A1A1AA]">
              Owner-exclusive power &amp; calibration controls plus hardware encryption state for every studio unit.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            HARDWARE SECURITY ACTIVE
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {equipment.map((unit) => (
            <div
              key={unit.id}
              className="flex flex-col justify-between gap-2.5 rounded-lg border border-white/10 bg-[#09090B] p-3.5 text-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="text-[#D4AF37]">{unit.category}</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <Lock className="h-2.5 w-2.5" />
                    {unit.secured ? 'Secured' : 'Standard'}
                  </span>
                </div>
                <p className="mt-1 font-semibold text-[#FAFAFA]">{unit.name}</p>
                <p className="text-[11px] text-[#A1A1AA]">{unit.modelSpec}</p>
                <p className="mt-1 font-mono text-[10px] text-[#71717A]">{unit.signalNote}</p>
              </div>
              <div className="flex flex-wrap gap-1 border-t border-white/10 pt-2">
                {(['Online', 'Calibrating', 'Standby'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={busyId === unit.id}
                    onClick={() => void handleSetEquipmentStatus(unit, st)}
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                      unit.status === st
                        ? st === 'Online'
                          ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                          : st === 'Calibrating'
                            ? 'border-amber-400/45 bg-amber-500/15 text-amber-200'
                            : 'border-white/25 bg-white/10 text-[#FAFAFA]'
                        : 'border-white/10 bg-[#111114] text-[#71717A] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {mode === 'band' && (
          <div className="space-y-2 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between">
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#D4AF37]">
                <Mic className="h-3.5 w-3.5" />
                <span>Sealed Multi-Track Studio Recording Takes ({recordingTakes.length})</span>
              </p>
              <span className="font-mono text-[10px] text-[#71717A]">SHA-256 MASTER SEALS</span>
            </div>
            {recordingTakes.length === 0 ? (
              <p className="rounded-lg border border-white/10 bg-[#09090B] p-4 text-center text-xs text-[#71717A]">
                No sealed studio takes recorded yet. Record a live vocal/instrument take on the Band Recording Studio desk to inspect it here.
              </p>
            ) : (
              <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
                {recordingTakes.slice(0, 9).map((take) => (
                  <div
                    key={take.id}
                    className="rounded-lg border border-[#D4AF37]/25 bg-[#09090B] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="font-bold text-[#D4AF37]">{take.takeRef}</span>
                      <span className="text-emerald-300 tabular-nums">
                        {take.durationSec}s · {take.bpm} BPM
                      </span>
                    </div>
                    <p className="font-semibold text-[#FAFAFA]">{take.title}</p>
                    <p className="text-[11px] text-[#A1A1AA]">
                      Engineer: {take.engineerName} · {take.phantom48V ? '+48V Phantom ON' : 'Line In'}
                    </p>
                    <p className="font-mono text-[10px] text-[#71717A]">
                      {take.eqProfile} · Seal {take.masterSeal}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Studio Activity Stream + Recent HTTP Calls */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
              Live {mode === 'broadcast' ? 'Broadcast Media' : 'Band Studio'} Activity Stream ({events.length})
            </h3>
            <span className="font-mono text-[10px] text-[#D4AF37]">REAL-TIME OWNER LOG</span>
          </div>
          <div className="max-h-[260px] divide-y divide-white/10 overflow-y-auto">
            {events.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#71717A]">
                No recent {mode === 'broadcast' ? 'Broadcast Media' : 'Band Music'} activity events logged yet.
              </p>
            ) : (
              events.map((evt) => (
                <div key={evt.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="font-semibold text-[#D4AF37]">{evt.userName}</span>
                    <span className="text-[#71717A]">{new Date(evt.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <p className="mt-0.5 font-medium text-[#FAFAFA]">{evt.summary}</p>
                  <p className="text-[11px] text-[#A1A1AA]">{evt.detail}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
              Studio API Request Stream ({recentStudioHttp.length})
            </h3>
            <span className="font-mono text-[10px] uppercase text-emerald-300">/{mode}</span>
          </div>
          <div className="max-h-[260px] divide-y divide-white/10 overflow-y-auto">
            {recentStudioHttp.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#71717A]">
                No API traffic recorded yet for /{mode}.
              </p>
            ) : (
              recentStudioHttp.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-2 py-2 font-mono text-[11px] tabular-nums"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="rounded border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                      {req.method}
                    </span>
                    <span className="truncate text-[#FAFAFA]">{req.path}</span>
                  </div>
                  <span className="shrink-0 text-[10px] text-emerald-300">
                    {req.statusCode} · {req.latencyMs}ms
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
