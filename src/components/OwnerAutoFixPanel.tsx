import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  MessageSquarePlus,
  RefreshCw,
  ShieldAlert,
  Wrench,
  Zap,
} from 'lucide-react';
import type { AutoFixReportRecord, AutoFixTriggerSource } from '../types';

interface OwnerAutoFixPanelProps {
  boardToken: string;
  refreshSignal?: number;
  liveReports?: AutoFixReportRecord[];
  onReportsUpdated?: (reports: AutoFixReportRecord[]) => void;
  onSessionExpired?: () => void;
  onActivityChanged?: () => void;
}

type AutoFixFilterTab = 'all' | 'unacked' | 'repairs' | 'feedback';

function getTriggerLabel(src: AutoFixTriggerSource): string {
  switch (src) {
    case 'auto-watchdog':
      return 'Auto Watchdog';
    case 'error-boundary':
      return 'Crash Shield Recovery';
    case 'manual-repair':
      return 'Manual One-Click Fix';
    case 'scheduled-sweep':
      return 'Backend Sweep';
    case 'user-feedback':
      return 'User Feedback';
    default:
      return 'Auto-Fix';
  }
}

export default function OwnerAutoFixPanel({
  boardToken,
  refreshSignal = 0,
  liveReports,
  onReportsUpdated,
  onSessionExpired,
  onActivityChanged,
}: OwnerAutoFixPanelProps) {
  const [reports, setReports] = useState<AutoFixReportRecord[]>(liveReports ?? []);
  const [loading, setLoading] = useState(!liveReports);
  const [sweepBusy, setSweepBusy] = useState(false);
  const [ackBusyId, setAckBusyId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<AutoFixFilterTab>('all');
  const [notice, setNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (liveReports) {
      setReports(liveReports);
      setLoading(false);
    }
  }, [liveReports]);

  const loadReports = useCallback(
    async (manual = false) => {
      if (manual) setLoading(true);
      try {
        const res = await fetch('/api/owner/autofix/reports', {
          headers: { Authorization: `Bearer ${boardToken}` },
        });
        if (res.status === 401) {
          onSessionExpired?.();
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { reports?: AutoFixReportRecord[] };
          const list = Array.isArray(data.reports) ? data.reports : [];
          setReports(list);
          onReportsUpdated?.(list);
        }
      } catch (err) {
        setNotice({
          tone: 'err',
          text: err instanceof Error ? err.message : 'Unable to fetch Auto-Fix reports.',
        });
      } finally {
        setLoading(false);
      }
    },
    [boardToken, onReportsUpdated, onSessionExpired],
  );

  useEffect(() => {
    void loadReports(false);
  }, [loadReports, refreshSignal]);

  const handleRunSweep = async () => {
    setSweepBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/owner/autofix/run-sweep', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({}),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        repairedCount?: number;
        report?: AutoFixReportRecord;
        message?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not run backend Auto-Fix sweep.');

      await loadReports(false);
      onActivityChanged?.();
      setNotice({
        tone: 'ok',
        text:
          data.message ||
          `Backend integrity sweep completed (${data.repairedCount ?? 0} repair${
            data.repairedCount === 1 ? '' : 's'
          } verified).`,
      });
    } catch (err) {
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Unable to execute Auto-Fix sweep.',
      });
    } finally {
      setSweepBusy(false);
    }
  };

  const handleAcknowledge = async (target?: { id?: string; all?: boolean }) => {
    const busyKey = target?.all ? '__all__' : target?.id || '__all__';
    setAckBusyId(busyKey);
    setNotice(null);
    try {
      const res = await fetch('/api/owner/autofix/acknowledge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify(target?.all ? { all: true } : { id: target?.id }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        acknowledgedCount?: number;
        reports?: AutoFixReportRecord[];
      };
      if (!res.ok) throw new Error(data.error || 'Unable to acknowledge report.');

      if (Array.isArray(data.reports)) {
        setReports(data.reports);
        onReportsUpdated?.(data.reports);
      } else {
        await loadReports(false);
      }
      onActivityChanged?.();
      setNotice({
        tone: 'ok',
        text: target?.all
          ? `Acknowledged ${data.acknowledgedCount ?? 0} Auto-Fix & feedback reports.`
          : 'Auto-Fix report marked reviewed & acknowledged.',
      });
    } catch (err) {
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Unable to acknowledge Auto-Fix entry.',
      });
    } finally {
      setAckBusyId(null);
    }
  };

  const stats = useMemo(() => {
    const unacked = reports.filter((r) => !r.acknowledged).length;
    const totalRepairs = reports.reduce((acc, r) => acc + (r.repairedCount || 0), 0);
    const feedbackCount = reports.filter(
      (r) => Boolean(r.feedbackMessage?.trim()) || r.triggerSource === 'user-feedback',
    ).length;
    return {
      total: reports.length,
      unacked,
      totalRepairs,
      feedbackCount,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    switch (filterTab) {
      case 'unacked':
        return reports.filter((r) => !r.acknowledged);
      case 'repairs':
        return reports.filter(
          (r) =>
            r.triggerSource === 'auto-watchdog' ||
            r.triggerSource === 'error-boundary' ||
            r.triggerSource === 'manual-repair' ||
            r.triggerSource === 'scheduled-sweep' ||
            r.repairedCount > 0,
        );
      case 'feedback':
        return reports.filter(
          (r) => Boolean(r.feedbackMessage?.trim()) || r.triggerSource === 'user-feedback',
        );
      default:
        return reports;
    }
  }, [reports, filterTab]);

  return (
    <div className="space-y-4">
      {/* Header & Primary Owner Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111114] p-4">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            <Wrench className="h-3.5 w-3.5" />
            <span>Autonomous Website Auto-Fix &amp; Owner Live Feedback</span>
          </p>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Every automatic client/runtime self-heal, scheduled backend sweep, and direct visitor feedback note streams here live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={sweepBusy}
            onClick={() => void handleRunSweep()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {sweepBusy ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5" />
            )}
            <span>{sweepBusy ? 'Running Backend Sweep...' : 'Run Full Auto-Fix Sweep Now'}</span>
          </button>

          {stats.unacked > 0 && (
            <button
              type="button"
              disabled={ackBusyId === '__all__'}
              onClick={() => void handleAcknowledge({ all: true })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>Acknowledge All ({stats.unacked})</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 font-mono tabular-nums">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-3.5">
          <p className="text-[11px] text-[#A1A1AA]">Logged Events</p>
          <p className="mt-1 text-xl font-bold text-[#FAFAFA]">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-3.5">
          <p className="text-[11px] text-[#A1A1AA]">Unacknowledged Alerts</p>
          <p className={`mt-1 text-xl font-bold ${stats.unacked > 0 ? 'text-amber-300' : 'text-emerald-400'}`}>
            {stats.unacked}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-3.5">
          <p className="text-[11px] text-[#A1A1AA]">Verified Repairs</p>
          <p className="mt-1 text-xl font-bold text-emerald-400">{stats.totalRepairs}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-3.5">
          <p className="text-[11px] text-[#A1A1AA]">Direct Owner Feedback</p>
          <p className="mt-1 text-xl font-bold text-[#D4AF37]">{stats.feedbackCount}</p>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
            notice.tone === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {notice.tone === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `All (${reports.length})` },
              { id: 'unacked', label: `Unacknowledged (${stats.unacked})` },
              { id: 'repairs', label: 'Auto-Repairs' },
              { id: 'feedback', label: `User Feedback (${stats.feedbackCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filterTab === tab.id
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/10 bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadReports(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-2.5 py-1.5 text-[11px] font-medium text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA] whitespace-nowrap"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync Reports</span>
        </button>
      </div>

      {/* Report Stream */}
      {loading && reports.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-center font-mono text-xs text-[#D4AF37]">
          Syncing Auto-Fix &amp; Live Feedback telemetry...
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-center text-xs text-[#71717A]">
          No Auto-Fix events or user feedback items match this filter yet. Every crash recovery, scroll/route repair, scheduled sweep, or user feedback note appears here immediately.
        </div>
      ) : (
        <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
          {filteredReports.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-4 space-y-2.5 ${
                item.acknowledged
                  ? 'border-white/10 bg-[#111114]'
                  : 'border-[#D4AF37]/45 bg-[#111114]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  <span className="font-bold text-[#D4AF37]">{item.reportRef}</span>
                  <span className="text-[11px] text-emerald-300">{getTriggerLabel(item.triggerSource)}</span>
                  <span className="text-[11px] text-[#71717A]">· #{item.route} · {item.category}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#71717A] tabular-nums">
                    <Clock className="h-3 w-3" />
                    {new Date(item.createdAt).toLocaleString()}
                  </span>

                  {item.acknowledged ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                      <span>Reviewed</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={ackBusyId === item.id}
                      onClick={() => void handleAcknowledge({ id: item.id })}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Check className="h-3 w-3" />
                      <span>Acknowledge</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-white/10 bg-[#09090B] p-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                    Issue Detected
                  </p>
                  <p className="mt-1 text-[#FAFAFA]">{item.issueDetected}</p>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#09090B] p-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                    Auto-Fix Applied ({item.repairedCount} repaired · {item.latencyMs}ms)
                  </p>
                  <p className="mt-1 text-[#D4D4D8]">{item.fixApplied}</p>
                </div>
              </div>

              {item.feedbackMessage && (
                <div className="rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-3 text-xs">
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    <MessageSquarePlus className="h-3 w-3" />
                    <span>
                      Direct Feedback from {item.reporterName}
                      {item.reporterEmail ? ` (${item.reporterEmail})` : ''}
                    </span>
                  </p>
                  <p className="mt-1 text-[#FAFAFA]">{item.feedbackMessage}</p>
                </div>
              )}

              {!item.feedbackMessage && (
                <p className="font-mono text-[10px] text-[#71717A]">
                  Reporter: {item.reporterName}
                  {item.reporterEmail ? ` (${item.reporterEmail})` : ''}
                  {item.userAgentShort ? ` · ${item.userAgentShort}` : ''}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
