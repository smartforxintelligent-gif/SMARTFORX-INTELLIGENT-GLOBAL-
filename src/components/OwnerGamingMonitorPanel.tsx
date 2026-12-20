import { useCallback, useEffect, useState } from 'react';
import {
  Coins,
  Download,
  Gamepad2,
  Loader2,
  Pause,
  Play,
  Power,
  RefreshCw,
  Save,
  Shield,
  Store,
  Trophy,
} from 'lucide-react';
import type { GamingLiveRoom, GamingZoneConfig, OwnerGamingMonitorSnapshot } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { downloadCsvFile } from '../utils/qrAndExport';

interface OwnerGamingMonitorPanelProps {
  boardToken: string | null;
  refreshSignal?: number;
  onOpenMarketMall?: () => void;
  onSessionExpired?: () => void;
}

export default function OwnerGamingMonitorPanel({
  boardToken,
  refreshSignal = 0,
  onOpenMarketMall,
  onSessionExpired,
}: OwnerGamingMonitorPanelProps) {
  const [snapshot, setSnapshot] = useState<OwnerGamingMonitorSnapshot | null>(null);
  const [draftConfig, setDraftConfig] = useState<GamingZoneConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [updatingRoomId, setUpdatingRoomId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadMonitor = useCallback(async () => {
    if (!boardToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/owner/gaming-monitor', {
        headers: getOperatorHeaders({ Authorization: `Bearer ${boardToken}` }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = (await res.json()) as OwnerGamingMonitorSnapshot;
      if (!res.ok) throw new Error((data as unknown as { error?: string })?.error || 'Failed to load Gaming Monitor.');
      setSnapshot(data);
      setDraftConfig(data.config);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load Gaming Monitor telemetry.',
      });
    } finally {
      setLoading(false);
    }
  }, [boardToken, onSessionExpired]);

  useEffect(() => {
    void loadMonitor();
  }, [loadMonitor, refreshSignal]);

  const handleSaveConfig = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!boardToken || !draftConfig || savingConfig) return;
    setSavingConfig(true);
    setNotice(null);
    try {
      const res = await fetch('/api/owner/gaming/config', {
        method: 'PATCH',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify(draftConfig),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to save Gaming Zone configuration.');
      setDraftConfig(data.config as GamingZoneConfig);
      setSnapshot((prev) => (prev ? { ...prev, config: data.config as GamingZoneConfig } : prev));
      setNotice({
        type: 'success',
        text: 'Gaming Zone & Casino Master Controls permanently saved.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save Gaming Zone controls.',
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRoomStatus = async (room: GamingLiveRoom, status: 'LIVE' | 'PAUSED' | 'CLOSED') => {
    if (!boardToken || updatingRoomId) return;
    setUpdatingRoomId(room.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/gaming/rooms/${encodeURIComponent(room.id)}/status`, {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not update room status.');
      if (Array.isArray(data.liveRooms)) {
        setSnapshot((prev) => (prev ? { ...prev, liveRooms: data.liveRooms as GamingLiveRoom[] } : prev));
      }
      setNotice({ type: 'success', text: `Room "${room.title}" set to ${status}.` });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update room status.',
      });
    } finally {
      setUpdatingRoomId(null);
    }
  };

  const handleExportCsv = () => {
    if (!snapshot || snapshot.recentPlays.length === 0) return;
    const headers = ['Session ID', 'Player', 'Game', 'Category', 'Mode', 'Score', 'Wagered Chips', 'Won Chips', 'Net Chips', 'Outcome', 'Created At'];
    const rows = snapshot.recentPlays.map((p) => [
      p.id,
      p.playerName,
      p.gameTitle,
      p.category,
      p.mode,
      String(p.score),
      String(p.wageredChips),
      String(p.wonChips),
      String(p.netChips),
      p.outcome,
      p.createdAt,
    ]);
    downloadCsvFile('smartforx-gaming-casino-telemetry.csv', headers, rows);
  };

  if (!boardToken) {
    return (
      <div className="rounded-xl border border-[#D4AF37]/40 bg-[#111114] p-6 text-xs text-[#D4D4D8]">
        Authenticate as Private Owner to view live Gaming Zone &amp; Casino telemetry and controls.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/35 bg-[#111114] p-5">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
            <Shield className="h-3.5 w-3.5" />
            <span>Strictly Owner-Only · Market Hub Mall Gaming &amp; Casino Telemetry</span>
          </p>
          <h3 className="font-display text-lg font-bold text-white">
            Live Gaming Zone, Casino Floor &amp; Offline Sync Monitor
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {onOpenMarketMall && (
            <button
              type="button"
              onClick={onOpenMarketMall}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
            >
              <Store className="h-3.5 w-3.5" />
              <span>Open Mall Studio</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!snapshot || snapshot.recentPlays.length === 0}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#09090B] px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void loadMonitor()}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Live</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs ${
            notice.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* KPI Metrics Row */}
      {snapshot && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <p className="text-xs text-[#A1A1AA]">Total Matches Tracked</p>
            <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
              {snapshot.summary.totalPlays.toLocaleString()}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
              Live {snapshot.summary.livePlays} · Online {snapshot.summary.onlinePlays} · Offline {snapshot.summary.offlineSyncedPlays}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <p className="text-xs text-[#A1A1AA]">Active Live Arena Rooms</p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
              {snapshot.summary.activeRoomsCount} / {snapshot.liveRooms.length}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
              Paused: {snapshot.summary.pausedRoomsCount} room(s)
            </p>
          </div>

          <div className="rounded-xl border border-[#D4AF37]/35 bg-[#111114] p-4">
            <p className="text-xs text-[#A1A1AA]">Casino Wagered / Paid Out</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
              {snapshot.summary.totalChipsWagered.toLocaleString()} / {snapshot.summary.totalChipsWon.toLocaleString()}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
              House Net: {snapshot.summary.houseNetChips >= 0 ? '+' : ''}{snapshot.summary.houseNetChips.toLocaleString()} chips
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <p className="text-xs text-[#A1A1AA]">Play Mix by Wing</p>
            <p className="mt-1 font-mono text-2xl font-bold text-sky-300 tabular-nums">
              {snapshot.summary.casinoPlays} Casino
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
              Arcade {snapshot.summary.arcadePlays} · Strategy {snapshot.summary.strategyPlays}
            </p>
          </div>
        </div>
      )}

      {/* Owner Master Gaming & Casino Controls */}
      {draftConfig && (
        <form
          onSubmit={handleSaveConfig}
          className="rounded-xl border border-[#D4AF37]/40 bg-[#111114] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-[#D4AF37]" />
              <h4 className="font-display text-sm font-bold text-white">
                Master Gaming Zone &amp; Casino Configuration (Saved Permanently)
              </h4>
            </div>
            <span className="font-mono text-[10px] text-[#71717A]">
              Last saved by {draftConfig.updatedBy}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                { key: 'enabled', label: 'Gaming Zone Active' },
                { key: 'casinoEnabled', label: 'Casino Floor Inside Zone' },
                { key: 'liveArenaEnabled', label: 'Live Multiplayer Rooms' },
                { key: 'offlineModeEnabled', label: 'Offline Play & Auto-Sync' },
              ] as const
            ).map((toggle) => {
              const active = Boolean(draftConfig[toggle.key]);
              return (
                <button
                  key={toggle.key}
                  type="button"
                  onClick={() =>
                    setDraftConfig((prev) =>
                      prev ? { ...prev, [toggle.key]: !prev[toggle.key] } : prev,
                    )
                  }
                  className={`flex min-h-[48px] items-center justify-between rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-red-400/40 bg-red-500/10 text-red-200'
                  }`}
                >
                  <span>{toggle.label}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold">
                    <Power className="h-3.5 w-3.5" />
                    {active ? 'ON' : 'PAUSED'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[11px] text-[#A1A1AA]">Default Starting Chips</label>
              <input
                type="number"
                min={100}
                max={100000}
                value={draftConfig.defaultStartingChips}
                onChange={(e) =>
                  setDraftConfig((prev) =>
                    prev ? { ...prev, defaultStartingChips: Number(e.target.value) || 100 } : prev,
                  )
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA]">Max Casino Bet (Chips)</label>
              <input
                type="number"
                min={25}
                max={50000}
                value={draftConfig.maxCasinoBetChips}
                onChange={(e) =>
                  setDraftConfig((prev) =>
                    prev ? { ...prev, maxCasinoBetChips: Number(e.target.value) || 25 } : prev,
                  )
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA]">Tournament Prize Pool (USD)</label>
              <input
                type="number"
                min={0}
                max={10000000}
                value={draftConfig.tournamentPrizePoolUsd}
                onChange={(e) =>
                  setDraftConfig((prev) =>
                    prev ? { ...prev, tournamentPrizePoolUsd: Number(e.target.value) || 0 } : prev,
                  )
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA]">Casino House Edge (%)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={15}
                value={draftConfig.houseEdgePct}
                onChange={(e) =>
                  setDraftConfig((prev) =>
                    prev ? { ...prev, houseEdgePct: Number(e.target.value) || 0 } : prev,
                  )
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
          >
            {savingConfig ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{savingConfig ? 'Saving Controls...' : 'Save Gaming Controls Permanently'}</span>
          </button>
        </form>
      )}

      {/* Live Challenge & Casino Tables + Leaderboard */}
      {snapshot && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-white/10 bg-[#111114] p-5 lg:col-span-7">
            <h4 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <Gamepad2 className="h-4 w-4 text-[#D4AF37]" />
              <span>Live Challenge Rooms &amp; Casino Tables ({snapshot.liveRooms.length})</span>
            </h4>
            <div className="space-y-2.5">
              {snapshot.liveRooms.map((room) => (
                <div
                  key={room.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold text-white truncate">{room.title}</p>
                    <p className="text-[11px] text-[#71717A] tabular-nums">
                      {room.category.toUpperCase()} · {room.playersCount} players · Top: {room.topPlayerName} ({room.topScore.toLocaleString()})
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={updatingRoomId === room.id || room.status === 'LIVE'}
                      onClick={() => void handleRoomStatus(room, 'LIVE')}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-[11px] font-semibold ${
                        room.status === 'LIVE'
                          ? 'bg-emerald-500 text-[#09090B]'
                          : 'border border-white/15 bg-[#111114] text-emerald-300'
                      }`}
                    >
                      <Play className="h-3 w-3" />
                      <span>LIVE</span>
                    </button>
                    <button
                      type="button"
                      disabled={updatingRoomId === room.id || room.status === 'PAUSED'}
                      onClick={() => void handleRoomStatus(room, 'PAUSED')}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-[11px] font-semibold ${
                        room.status === 'PAUSED'
                          ? 'bg-amber-400 text-[#09090B]'
                          : 'border border-white/15 bg-[#111114] text-amber-200'
                      }`}
                    >
                      <Pause className="h-3 w-3" />
                      <span>PAUSE</span>
                    </button>
                    <button
                      type="button"
                      disabled={updatingRoomId === room.id || room.status === 'CLOSED'}
                      onClick={() => void handleRoomStatus(room, 'CLOSED')}
                      className={`rounded px-2.5 py-1.5 text-[11px] font-semibold ${
                        room.status === 'CLOSED'
                          ? 'bg-red-500 text-white'
                          : 'border border-white/15 bg-[#111114] text-red-300'
                      }`}
                    >
                      CLOSE
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-white/10 bg-[#111114] p-5 lg:col-span-5">
            <h4 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#D4AF37]" />
              <span>Per-Game Breakdown &amp; Top Players</span>
            </h4>
            <div className="space-y-2">
              {snapshot.gameBreakdown.map((g) => (
                <div
                  key={g.gameId}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{g.gameTitle}</p>
                    <p className="text-[10px] text-[#71717A] tabular-nums">
                      {g.plays} play(s) · Avg {g.avgScore.toLocaleString()} · High {g.highestScore.toLocaleString()}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#D4AF37] tabular-nums shrink-0">
                    Net {g.netChips >= 0 ? '+' : ''}{g.netChips}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recent Live / Online / Offline-Synced Match Feed */}
      {snapshot && (
        <div className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-3">
          <h4 className="font-display text-sm font-bold text-white">
            Recent Gaming &amp; Casino Match Telemetry ({snapshot.recentPlays.length})
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase text-[#71717A]">
                  <th className="py-2 pr-3">Player</th>
                  <th className="py-2 pr-3">Game (Wing)</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2 pr-3 text-right">Score</th>
                  <th className="py-2 pr-3 text-right">Chips Net</th>
                  <th className="py-2 text-right">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {snapshot.recentPlays.slice(0, 20).map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-3 font-semibold text-white">{p.playerName}</td>
                    <td className="py-2 pr-3 text-[#D4D4D8]">
                      {p.gameTitle} <span className="text-[#71717A]">({p.category})</span>
                    </td>
                    <td className="py-2 pr-3 font-mono text-[11px] uppercase text-sky-300">{p.mode}</td>
                    <td className="py-2 pr-3 text-right font-mono text-[#D4AF37] tabular-nums">
                      {p.score.toLocaleString()}
                    </td>
                    <td className="py-2 pr-3 text-right font-mono tabular-nums text-emerald-300">
                      {p.netChips >= 0 ? '+' : ''}{p.netChips.toLocaleString()}
                    </td>
                    <td className="py-2 text-right font-mono text-[11px] uppercase text-[#A1A1AA]">
                      {p.outcome}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
