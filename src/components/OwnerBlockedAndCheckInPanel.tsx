import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserX,
} from 'lucide-react';
import type {
  BlockedEntityRecord,
  BlockedSubjectType,
  OwnerBlockedUsersResponse,
  SilentSecurityFeedbackItem,
  UserCheckInRecord,
} from '../types';

interface OwnerBlockedAndCheckInPanelProps {
  boardToken: string;
  onSessionExpired?: () => void;
  refreshSignal?: number;
}

type ConsoleTab = 'blocked' | 'checkin' | 'silent';

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const remSec = s % 60;
  if (mins < 60) return `${mins}m ${remSec}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

export default function OwnerBlockedAndCheckInPanel({
  boardToken,
  onSessionExpired,
  refreshSignal = 0,
}: OwnerBlockedAndCheckInPanelProps) {
  const [data, setData] = useState<OwnerBlockedUsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ConsoleTab>('blocked');
  const [showAllBlockedHistory, setShowAllBlockedHistory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Manual block form state
  const [blockType, setBlockType] = useState<BlockedSubjectType>('email');
  const [blockIdentifier, setBlockIdentifier] = useState('');
  const [blockUserName, setBlockUserName] = useState('');
  const [blockReason, setBlockReason] = useState('');
  const [blockDuration, setBlockDuration] = useState<'30' | '60' | '1440' | 'permanent'>('60');

  const fetchConsoleData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/security/blocked-users', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = (await res.json()) as OwnerBlockedUsersResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Could not load blocked users & check-in ledger.');
      }
      setData(json);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to reach Owner security feed.');
    } finally {
      setLoading(false);
    }
  }, [boardToken, onSessionExpired]);

  useEffect(() => {
    void fetchConsoleData();
  }, [fetchConsoleData, refreshSignal]);

  const handleManualBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockIdentifier.trim()) return;
    setBusyId('manual-block');
    setActionMessage(null);
    try {
      const permanent = blockDuration === 'permanent';
      const res = await fetch('/api/security/blocked-users/block', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          subjectType: blockType,
          identifier: blockIdentifier.trim(),
          userName: blockUserName.trim() || undefined,
          reason: blockReason.trim() || 'Unauthorized user blocked by Owner Security Console',
          permanent,
          durationMinutes: permanent ? 0 : Number(blockDuration),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) throw new Error(json.error || 'Block action failed.');
      setBlockIdentifier('');
      setBlockUserName('');
      setBlockReason('');
      setActionMessage({ type: 'success', text: json.message || 'User / target blocked cleanly.' });
      await fetchConsoleData();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not block user.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickBlockFromCheckIn = async (record: UserCheckInRecord) => {
    if (record.subjectKey.startsWith('owner:')) return;
    setBusyId(`blk-${record.id}`);
    setActionMessage(null);
    try {
      const subjectType: BlockedSubjectType =
        record.accountId || (record.userEmail && !record.userEmail.endsWith('@visitor.smartforx'))
          ? 'email'
          : record.sessionId
            ? 'session'
            : 'email';
      const identifier = subjectType === 'session' && record.sessionId ? record.sessionId : record.userEmail;
      const res = await fetch('/api/security/blocked-users/block', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          subjectType,
          identifier,
          userName: record.userName,
          reason: `Blocked directly from Check-In Monitor by Owner`,
          permanent: true,
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) throw new Error(json.error || 'Failed to block user.');
      setActionMessage({
        type: 'success',
        text: json.message || `Blocked ${record.userName}.`,
      });
      await fetchConsoleData();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to block user.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleUnblock = async (entry: BlockedEntityRecord) => {
    setBusyId(entry.id);
    setActionMessage(null);
    try {
      const res = await fetch(`/api/security/blocked-users/${encodeURIComponent(entry.id)}/unblock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) throw new Error(json.error || 'Failed to restore access.');
      setActionMessage({
        type: 'success',
        text: json.message || `Restored access for ${entry.maskedIdentifier}.`,
      });
      await fetchConsoleData();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unblock failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredBlocked = useMemo(() => {
    const list = data?.blockedUsers || [];
    return list.filter((b) => {
      if (!showAllBlockedHistory && !b.active) return false;
      if (!q) return true;
      return (
        b.maskedIdentifier.toLowerCase().includes(q) ||
        b.identifier.toLowerCase().includes(q) ||
        (b.userName || '').toLowerCase().includes(q) ||
        (b.userEmail || '').toLowerCase().includes(q) ||
        b.reason.toLowerCase().includes(q) ||
        b.attackVector.toLowerCase().includes(q)
      );
    });
  }, [data?.blockedUsers, showAllBlockedHistory, q]);

  const filteredCheckIns = useMemo(() => {
    const list = data?.checkInLogs || [];
    if (!q) return list;
    return list.filter(
      (c) =>
        c.userName.toLowerCase().includes(q) ||
        c.userEmail.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.maskedIp.toLowerCase().includes(q) ||
        c.currentRoute.toLowerCase().includes(q),
    );
  }, [data?.checkInLogs, q]);

  const filteredSilent = useMemo(() => {
    const list = data?.silentFeedbacks || [];
    if (!q) return list;
    return list.filter(
      (f) =>
        f.userName.toLowerCase().includes(q) ||
        f.userEmail.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q) ||
        f.detail.toLowerCase().includes(q) ||
        f.route.toLowerCase().includes(q),
    );
  }, [data?.silentFeedbacks, q]);

  const stats = data?.stats;

  return (
    <section
      aria-label="Owner Blocked Users, Check-In/Out Attendance, and Silent Monitoring Console"
      className="space-y-5 rounded-xl border border-white/10 bg-[#111114] p-5"
    >
      {/* Console Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-medium text-[#D4AF37]">
            Owner Access Ledger &amp; Silent Security Surveillance
          </p>
          <h3 className="mt-1 font-display text-base font-semibold text-[#FAFAFA]">
            Blocked Users Registry, Check-In / Check-Out &amp; Silent Feedback
          </h3>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            Every user login and logout is checked in/out automatically while silent background monitoring reports directly to you and blocks unauthorized callers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchConsoleData()}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#09090B] px-4 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Ledger</span>
        </button>
      </div>

      {/* 4 Tabular Summary Metrics */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
          <p className="text-xs text-[#A1A1AA]">Active Blocked Users / IPs</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-red-400 tabular-nums">
            {stats?.activeBlockedCount ?? 0}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
            {stats?.totalBlockedHistoryCount ?? 0} total historical blocks
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
          <p className="text-xs text-[#A1A1AA]">Currently Checked In</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {stats?.checkedInNowCount ?? 0}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
            {stats?.checkedOutTotalCount ?? 0} completed check-outs
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
          <p className="text-xs text-[#A1A1AA]">Silent Owner Feedbacks</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#FAFAFA] tabular-nums">
            {stats?.silentAlertsCount ?? 0}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
            Live silent user activity digests
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
          <p className="text-xs text-[#A1A1AA]">Critical Auto-Blocks</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
            {stats?.criticalSilentCount ?? 0}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
            Unauthorized tokens &amp; tamper blocks
          </p>
        </div>
      </div>

      {/* Navigation Tabs & Filter Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Security registry views"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#09090B] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'blocked'}
            onClick={() => setActiveTab('blocked')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'blocked'
                ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            <Ban className="h-3.5 w-3.5" />
            <span>Blocked Users ({stats?.activeBlockedCount ?? 0})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'checkin'}
            onClick={() => setActiveTab('checkin')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'checkin'
                ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>Check-In &amp; Check-Out ({data?.checkInLogs.length ?? 0})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'silent'}
            onClick={() => setActiveTab('silent')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'silent'
                ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Silent Feedback ({data?.silentFeedbacks.length ?? 0})</span>
          </button>
        </div>

        <label className="relative flex min-w-[240px] flex-1 max-w-xs items-center">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#71717A]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search user, email, IP, or route..."
            className="min-h-[40px] w-full rounded-lg border border-white/15 bg-[#09090B] pl-9 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />
        </label>
      </div>

      {actionMessage && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs ${
            actionMessage.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          <span>{actionMessage.text}</span>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="text-[11px] font-medium underline hover:opacity-80 whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {loadError && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
          <p className="font-semibold">Unable to load registry</p>
          <p className="mt-1 text-red-200/80">{loadError}</p>
        </div>
      )}

      {/* TAB 1: Blocked Users & Intruders */}
      {activeTab === 'blocked' && (
        <div className="space-y-4">
          {/* Manual Owner Block Action Form */}
          <form
            onSubmit={handleManualBlock}
            className="grid gap-3 rounded-lg border border-white/10 bg-[#09090B] p-4 md:grid-cols-12 md:items-end"
          >
            <div className="md:col-span-2">
              <label htmlFor="blk-type" className="block text-[11px] font-medium text-[#A1A1AA]">
                Target Type
              </label>
              <select
                id="blk-type"
                value={blockType}
                onChange={(e) => setBlockType(e.target.value as BlockedSubjectType)}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-white/15 bg-[#111114] px-2.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="email">User Email</option>
                <option value="ip">IP Address</option>
                <option value="account">Account ID</option>
                <option value="session">Session ID</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="blk-identifier" className="block text-[11px] font-medium text-[#A1A1AA]">
                Email / IP / ID to Block
              </label>
              <input
                id="blk-identifier"
                type="text"
                required
                value={blockIdentifier}
                onChange={(e) => setBlockIdentifier(e.target.value)}
                placeholder={blockType === 'ip' ? 'e.g. 198.51.100.14' : 'e.g. intruder@domain.com'}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-white/15 bg-[#111114] px-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="blk-reason" className="block text-[11px] font-medium text-[#A1A1AA]">
                Security Reason
              </label>
              <input
                id="blk-reason"
                type="text"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Unauthorized access or policy breach"
                className="mt-1 min-h-[40px] w-full rounded-lg border border-white/15 bg-[#111114] px-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="blk-duration" className="block text-[11px] font-medium text-[#A1A1AA]">
                Duration
              </label>
              <select
                id="blk-duration"
                value={blockDuration}
                onChange={(e) =>
                  setBlockDuration(e.target.value as '30' | '60' | '1440' | 'permanent')
                }
                className="mt-1 min-h-[40px] w-full rounded-lg border border-white/15 bg-[#111114] px-2.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="30">30 Minutes</option>
                <option value="60">60 Minutes</option>
                <option value="1440">24 Hours</option>
                <option value="permanent">Permanent</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={busyId === 'manual-block'}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-60 whitespace-nowrap"
              >
                {busyId === 'manual-block' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UserX className="h-3.5 w-3.5" />
                )}
                <span>Block Access</span>
              </button>
            </div>
          </form>

          {/* Active vs Historical Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#A1A1AA]">
              Showing <strong className="text-[#FAFAFA] tabular-nums">{filteredBlocked.length}</strong>{' '}
              {showAllBlockedHistory ? 'total blocked records' : 'currently blocked entities'}
            </span>
            <button
              type="button"
              onClick={() => setShowAllBlockedHistory((prev) => !prev)}
              className="min-h-[36px] rounded-md border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#D4AF37] hover:border-[#D4AF37] whitespace-nowrap"
            >
              {showAllBlockedHistory ? 'Show Active Blocks Only' : 'Show Full Block History'}
            </button>
          </div>

          {loading && !data ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg border border-white/10 bg-[#09090B]" />
              ))}
            </div>
          ) : filteredBlocked.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#09090B] p-8 text-center">
              <ShieldCheck className="mx-auto h-7 w-7 text-emerald-400" />
              <p className="mt-2 font-display text-sm font-semibold text-[#FAFAFA]">
                No Blocked Users Matching Filter
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Any unauthorized sign-ins, tampered sessions, or Owner-enforced blocks appear here for inspection and instant restoration.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10 bg-[#09090B]">
              {filteredBlocked.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-3 p-4 text-xs transition-colors hover:bg-white/[0.02] lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          entry.active ? 'text-red-400' : 'text-emerald-400'
                        }`}
                      >
                        {entry.active ? 'BLOCKED' : 'UNBLOCKED'}
                      </span>
                      <span aria-hidden="true" className="text-[#52525B]">·</span>
                      <span className="font-semibold text-[#FAFAFA]">
                        {entry.userName ? `${entry.userName} (${entry.maskedIdentifier})` : entry.maskedIdentifier}
                      </span>
                      <span aria-hidden="true" className="text-[#52525B]">·</span>
                      <span className="font-mono text-[11px] text-[#A1A1AA]">
                        {entry.subjectType.toUpperCase()}
                      </span>
                      <span aria-hidden="true" className="text-[#52525B]">·</span>
                      <span className="font-mono text-[11px] text-amber-300 tabular-nums">
                        {entry.blockedAttemptsCount} blocked hit{entry.blockedAttemptsCount === 1 ? '' : 's'}
                      </span>
                    </div>

                    <p className="text-[#D4D4D8]">{entry.reason}</p>

                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#71717A] tabular-nums">
                      <span>Vector: {entry.attackVector}</span>
                      {entry.endpointAttempted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Target: {entry.endpointAttempted}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>By: {entry.blockedBy}</span>
                      <span aria-hidden="true">·</span>
                      <span>Blocked: {new Date(entry.blockedAt).toLocaleString()}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {entry.permanent
                          ? 'Permanent Block'
                          : entry.expiresAt
                            ? `Expires: ${new Date(entry.expiresAt).toLocaleString()}`
                            : 'Timed Block'}
                      </span>
                      {!entry.active && entry.unblockedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-300">
                            Restored {new Date(entry.unblockedAt).toLocaleTimeString()} by {entry.unblockedBy || 'Owner'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {entry.active && (
                    <button
                      type="button"
                      disabled={busyId === entry.id}
                      onClick={() => void handleUnblock(entry)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {busyId === entry.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>Unblock Access</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: User Check-In & Check-Out Attendance Ledger */}
      {activeTab === 'checkin' && (
        <div>
          {loading && !data ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg border border-white/10 bg-[#09090B]" />
              ))}
            </div>
          ) : filteredCheckIns.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#09090B] p-8 text-center">
              <Clock className="mx-auto h-7 w-7 text-[#D4AF37]" />
              <p className="mt-2 font-display text-sm font-semibold text-[#FAFAFA]">
                No Check-In / Check-Out Entries Yet
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Every member, reviewer, operator, and owner login records an automatic Check-In and pairs it with Check-Out timing when they sign out or close their session.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10 bg-[#09090B]">
              {filteredCheckIns.map((rec) => {
                const isOwnerRow = rec.subjectKey.startsWith('owner:');
                return (
                  <div
                    key={rec.id}
                    className="flex flex-col gap-3 p-4 text-xs transition-colors hover:bg-white/[0.02] lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold ${
                            rec.status === 'checked_in'
                              ? 'text-emerald-400'
                              : rec.status === 'blocked'
                                ? 'text-red-400'
                                : 'text-[#A1A1AA]'
                          }`}
                        >
                          {rec.status === 'checked_in' ? (
                            <LogIn className="h-3 w-3" />
                          ) : rec.status === 'blocked' ? (
                            <Ban className="h-3 w-3" />
                          ) : (
                            <LogOut className="h-3 w-3" />
                          )}
                          <span>
                            {rec.status === 'checked_in'
                              ? 'CHECKED IN'
                              : rec.status === 'blocked'
                                ? 'BLOCKED OUT'
                                : 'CHECKED OUT'}
                          </span>
                        </span>
                        <span aria-hidden="true" className="text-[#52525B]">·</span>
                        <span className="font-semibold text-[#FAFAFA]">{rec.userName}</span>
                        <span aria-hidden="true" className="text-[#52525B]">·</span>
                        <span className="font-mono text-[11px] text-[#A1A1AA]">{rec.userEmail}</span>
                        <span aria-hidden="true" className="text-[#52525B]">·</span>
                        <span className="text-[#D4AF37]">{rec.authMethod}</span>
                      </div>

                      <p className="text-[#D4D4D8]">{rec.silentFeedbackSummary}</p>

                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#71717A] tabular-nums">
                        <span>In: {new Date(rec.checkInAt).toLocaleString()}</span>
                        {rec.checkOutAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              Out ({rec.checkOutReason || 'logout'}):{' '}
                              {new Date(rec.checkOutAt).toLocaleString()}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>Duration: {formatDuration(rec.durationSec)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Pages ({rec.routesVisited.length}): #{rec.currentRoute}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.deviceLabel} · {rec.maskedIp}</span>
                      </div>
                    </div>

                    {!isOwnerRow && rec.status !== 'blocked' && (
                      <button
                        type="button"
                        disabled={busyId === `blk-${rec.id}`}
                        onClick={() => void handleQuickBlockFromCheckIn(rec)}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        {busyId === `blk-${rec.id}` ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Ban className="h-3.5 w-3.5" />
                        )}
                        <span>Block User</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Silent Owner Monitoring Feedback */}
      {activeTab === 'silent' && (
        <div>
          {loading && !data ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg border border-white/10 bg-[#09090B]" />
              ))}
            </div>
          ) : filteredSilent.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#09090B] p-8 text-center">
              <ShieldAlert className="mx-auto h-7 w-7 text-sky-400" />
              <p className="mt-2 font-display text-sm font-semibold text-[#FAFAFA]">
                No Silent Monitor Feedback Recorded Yet
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Silent monitoring evaluates route changes, tab switches, idle windows, and unauthorized token probes in the background and streams reports here.
              </p>
            </div>
          ) : (
            <div className="max-h-[460px] divide-y divide-white/10 overflow-y-auto rounded-lg border border-white/10 bg-[#09090B]">
              {filteredSilent.map((item: SilentSecurityFeedbackItem) => (
                <div key={item.id} className="space-y-1 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-mono text-[11px] font-semibold uppercase ${
                          item.severity === 'critical'
                            ? 'text-red-400'
                            : item.severity === 'warning'
                              ? 'text-amber-300'
                              : 'text-emerald-300'
                        }`}
                      >
                        {item.severity} · {item.signalType.replace(/_/g, ' ')}
                      </span>
                      <span aria-hidden="true" className="text-[#52525B]">·</span>
                      <span className="font-semibold text-[#FAFAFA]">{item.userName}</span>
                      <span aria-hidden="true" className="text-[#52525B]">·</span>
                      <span className="font-mono text-[11px] text-[#A1A1AA]">#{item.route}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="font-medium text-[#FAFAFA]">{item.summary}</p>
                  <p className="font-mono text-[11px] text-[#A1A1AA]">
                    {item.detail} · Source: {item.maskedIp}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
