import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copyright,
  Eye,
  EyeOff,
  FileCheck2,
  Lock,
  MessageSquare,
  PhoneCall,
  Pin,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import type {
  AutoFixReportRecord,
  CommunityCommentEntry,
  CustomerCareStatus,
  CustomerCareTicket,
  LegalAgreementRecord,
  WebSecurityPostureSnapshot,
} from '../types';
import OwnerAutoFixPanel from './OwnerAutoFixPanel';

interface OwnerCareAndCommunityPanelProps {
  boardToken: string;
  refreshSignal?: number;
  initialSubTab?: CareSubTab;
  liveAutoFixReports?: AutoFixReportRecord[];
  onAutoFixReportsChange?: (reports: AutoFixReportRecord[]) => void;
  onSessionExpired?: () => void;
  onActivityChanged?: () => void;
}

export type CareSubTab = 'tickets' | 'autofix' | 'community' | 'legal-ip';

const CARE_STATUSES: CustomerCareStatus[] = ['Open', 'Call Scheduled', 'In Review', 'Resolved'];

export default function OwnerCareAndCommunityPanel({
  boardToken,
  refreshSignal = 0,
  initialSubTab = 'tickets',
  liveAutoFixReports,
  onAutoFixReportsChange,
  onSessionExpired,
  onActivityChanged,
}: OwnerCareAndCommunityPanelProps) {
  const [subTab, setSubTab] = useState<CareSubTab>(initialSubTab);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [tickets, setTickets] = useState<CustomerCareTicket[]>([]);
  const [supportPhone, setSupportPhone] = useState('+254797978503 / +254100990718');
  const [contactEmail, setContactEmail] = useState('smartforxintelligent@gmail.com');
  const [comments, setComments] = useState<CommunityCommentEntry[]>([]);
  const [agreements, setAgreements] = useState<LegalAgreementRecord[]>([]);
  const [securityPosture, setSecurityPosture] = useState<WebSecurityPostureSnapshot | null>(null);
  const [autoFixReports, setAutoFixReports] = useState<AutoFixReportRecord[]>(liveAutoFixReports ?? []);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [commentReplyDrafts, setCommentReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (liveAutoFixReports) {
      setAutoFixReports(liveAutoFixReports);
    }
  }, [liveAutoFixReports]);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const loadAll = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const [ticketsRes, commentsRes, agreementsRes, postureRes, autoFixRes] = await Promise.all([
          fetch('/api/owner/support/tickets', {
            headers: { Authorization: `Bearer ${boardToken}` },
          }),
          fetch('/api/owner/community/comments', {
            headers: { Authorization: `Bearer ${boardToken}` },
          }),
          fetch('/api/owner/legal-agreements', {
            headers: { Authorization: `Bearer ${boardToken}` },
          }),
          fetch('/api/security/posture'),
          fetch('/api/owner/autofix/reports', {
            headers: { Authorization: `Bearer ${boardToken}` },
          }),
        ]);

        if (
          ticketsRes.status === 401 ||
          commentsRes.status === 401 ||
          agreementsRes.status === 401 ||
          autoFixRes.status === 401
        ) {
          onSessionExpired?.();
          return;
        }

        if (ticketsRes.ok) {
          const tData = (await ticketsRes.json()) as {
            tickets?: CustomerCareTicket[];
            supportPhone?: string;
            contactEmail?: string;
          };
          setTickets(Array.isArray(tData.tickets) ? tData.tickets : []);
          if (tData.supportPhone) setSupportPhone(tData.supportPhone);
          if (tData.contactEmail) setContactEmail(tData.contactEmail);
        }
        if (commentsRes.ok) {
          const cData = (await commentsRes.json()) as { comments?: CommunityCommentEntry[] };
          setComments(Array.isArray(cData.comments) ? cData.comments : []);
        }
        if (agreementsRes.ok) {
          const aData = (await agreementsRes.json()) as { agreements?: LegalAgreementRecord[] };
          setAgreements(Array.isArray(aData.agreements) ? aData.agreements : []);
        }
        if (postureRes.ok) {
          setSecurityPosture((await postureRes.json()) as WebSecurityPostureSnapshot);
        }
        if (autoFixRes.ok) {
          const afData = (await autoFixRes.json()) as { reports?: AutoFixReportRecord[] };
          const list = Array.isArray(afData.reports) ? afData.reports : [];
          setAutoFixReports(list);
          onAutoFixReportsChange?.(list);
        }
      } catch (err) {
        setNotice({
          tone: 'err',
          text: err instanceof Error ? err.message : 'Unable to reach Customer Care & Legal Owner backend.',
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [boardToken, onAutoFixReportsChange, onSessionExpired],
  );

  useEffect(() => {
    void loadAll(false);
  }, [loadAll, refreshSignal]);

  const handleUpdateTicket = async (ticket: CustomerCareTicket, statusOverride?: CustomerCareStatus) => {
    setBusyId(ticket.id);
    setNotice(null);
    const nextStatus = statusOverride || ticket.status;
    const ownerReply = replyDrafts[ticket.id]?.trim();
    try {
      const res = await fetch(`/api/owner/support/tickets/${encodeURIComponent(ticket.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          status: nextStatus,
          ...(ownerReply ? { ownerReply } : {}),
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error || 'Could not update ticket.');
      if (ownerReply) {
        setReplyDrafts((prev) => {
          const copy = { ...prev };
          delete copy[ticket.id];
          return copy;
        });
      }
      await loadAll(false);
      onActivityChanged?.();
      setNotice({
        tone: 'ok',
        text: `Updated Customer Care ticket ${ticket.ticketRef} to "${nextStatus}". Client notification dispatched.`,
      });
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Unable to update ticket.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleModerateComment = async (
    entry: CommunityCommentEntry,
    patch: { pinned?: boolean; hidden?: boolean; ownerReply?: string },
  ) => {
    setBusyId(entry.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/community/comments/${encodeURIComponent(entry.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error || 'Could not update comment.');
      if (patch.ownerReply) {
        setCommentReplyDrafts((prev) => {
          const copy = { ...prev };
          delete copy[entry.id];
          return copy;
        });
      }
      await loadAll(false);
      onActivityChanged?.();
      setNotice({ tone: 'ok', text: `Community post by ${entry.authorName} updated cleanly.` });
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Unable to moderate post.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteComment = async (entry: CommunityCommentEntry) => {
    setBusyId(entry.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/community/comments/${encodeURIComponent(entry.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error || 'Unable to delete comment.');
      }
      await loadAll(false);
      onActivityChanged?.();
      setNotice({ tone: 'ok', text: `Deleted community entry by ${entry.authorName}.` });
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Unable to remove post.' });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-[#D4AF37]/30 bg-[#09090B] p-10 text-center font-mono text-xs text-[#D4AF37]">
        Loading Private Customer Care, Community Reviews, Data Protection &amp; IP Console...
      </div>
    );
  }

  const openTicketsCount = tickets.filter((t) => t.status !== 'Resolved').length;
  const visibleCommentsCount = comments.filter((c) => !c.hidden).length;

  return (
    <div className="space-y-6 rounded-xl border border-[#D4AF37]/40 bg-[#09090B] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
            <PhoneCall className="h-3.5 w-3.5" />
            <span>Private Owner Care, Community &amp; Legal IP Command</span>
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
            Customer Care Desk, Community Chat &amp; Data Protection / IP Receipts
          </h2>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Direct line {supportPhone} · Inbox {contactEmail} · Reply to inquiries, moderate public suggestions, and audit signed Privacy, Data Protection &amp; Copyright IP acceptances.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAll(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh Live Feed</span>
        </button>
      </div>

      {/* KPI Bar */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
          <p className="text-[11px] text-[#A1A1AA]">Open Care Tickets</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
            {openTicketsCount} / {tickets.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[#71717A]">Calls, Consultations &amp; Inbox</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
          <p className="text-[11px] text-[#A1A1AA]">Community Chat &amp; Ideas</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {visibleCommentsCount} live ({comments.filter((c) => c.pinned).length} pinned)
          </p>
          <p className="mt-0.5 text-[11px] text-[#71717A]">Moderated by Founder</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
          <p className="text-[11px] text-[#A1A1AA]">Legal &amp; Policy Agreements</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
            {agreements.length} signed
          </p>
          <p className="mt-0.5 text-[11px] text-[#71717A]">SHA-256 Policy, DPA &amp; IP Seals</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
          <p className="text-[11px] text-[#A1A1AA]">Copyright &amp; Security Shield</p>
          <p className="mt-1 font-mono text-sm font-bold text-emerald-300">
            {securityPosture?.ipSettlementSeal || 'WIPO-BE-SFX-2026'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#71717A]">
            {securityPosture?.metrics.blockedThreatsCount ?? 0} WAF threats blocked
          </p>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'tickets', label: `Customer Care Tickets (${tickets.length})` },
            {
              id: 'autofix',
              label: `Auto-Fix & Owner Feedback (${autoFixReports.filter((r) => !r.acknowledged).length} new · ${autoFixReports.length})`,
            },
            { id: 'community', label: `Community Chat & Suggestions (${comments.length})` },
            { id: 'legal-ip', label: `Signed Legal, DPA & IP Security (${agreements.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-[#D4AF37] text-[#09090B]'
                : 'border border-white/10 bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            {tab.id === 'autofix' && <Wrench className="h-3.5 w-3.5" />}
            <span>{tab.label}</span>
          </button>
        ))}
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

      {/* 1. Customer Care Tickets */}
      {subTab === 'tickets' && (
        <div className="space-y-3">
          {tickets.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-center text-xs text-[#71717A]">
              No Customer Care tickets submitted yet. Client inquiries, phone callbacks, and consultations appear here live.
            </div>
          ) : (
            tickets.map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <span className="font-bold text-[#D4AF37]">{t.ticketRef}</span>
                    <span className="uppercase text-[#A1A1AA]">{t.channel}</span>
                    <span className="text-amber-300">{t.urgency}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {CARE_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busyId === t.id}
                        onClick={() => void handleUpdateTicket(t, st)}
                        className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                          t.status === st
                            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                            : 'border-white/15 bg-[#09090B] text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold text-[#FAFAFA]">
                    {t.topic} — {t.name}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#A1A1AA]">
                    {t.email} · {t.phone} · Window: {t.preferredWindow} · {new Date(t.createdAt).toLocaleString()}
                  </p>
                  <p className="mt-2 rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs text-[#E4E4D7]">
                    {t.message}
                  </p>
                </div>

                {t.ownerReply && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                    <p className="font-mono text-[10px] font-semibold uppercase text-emerald-300">
                      Previous Owner Reply {t.repliedAt ? `· ${new Date(t.repliedAt).toLocaleString()}` : ''}
                    </p>
                    <p className="mt-1">{t.ownerReply}</p>
                  </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={replyDrafts[t.id] ?? ''}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    placeholder="Write official Customer Care response to send back to this client..."
                    className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={busyId === t.id || !replyDrafts[t.id]?.trim()}
                    onClick={() => void handleUpdateTicket(t)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50 whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Owner Reply</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 2. Autonomous Auto-Fix & Owner Live Feedback */}
      {subTab === 'autofix' && (
        <OwnerAutoFixPanel
          boardToken={boardToken}
          refreshSignal={refreshSignal}
          liveReports={autoFixReports}
          onReportsUpdated={(list) => {
            setAutoFixReports(list);
            onAutoFixReportsChange?.(list);
          }}
          onSessionExpired={onSessionExpired}
          onActivityChanged={onActivityChanged}
        />
      )}

      {/* 3. Community Chat, Comments & Suggestions */}
      {subTab === 'community' && (
        <div className="space-y-3">
          {comments.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-center text-xs text-[#71717A]">
              No community chat messages or suggestions posted yet.
            </div>
          ) : (
            comments.map((c) => (
              <div
                key={c.id}
                className={`rounded-xl border p-5 space-y-3 ${
                  c.hidden
                    ? 'border-red-500/30 bg-red-500/5 opacity-80'
                    : c.pinned
                      ? 'border-[#D4AF37]/45 bg-[#111114]'
                      : 'border-white/10 bg-[#111114]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <MessageSquare className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span className="font-semibold text-[#FAFAFA]">{c.authorName}</span>
                    <span className="text-[11px] text-[#A1A1AA]">
                      {c.authorRole} · {c.category.toUpperCase()} · {c.topicArea}
                    </span>
                    <span className="font-mono text-[11px] text-[#D4AF37] tabular-nums">
                      +{c.upvotes} upvotes
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => void handleModerateComment(c, { pinned: !c.pinned })}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold ${
                        c.pinned
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-white/15 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      <Pin className="h-3 w-3" />
                      <span>{c.pinned ? 'Pinned' : 'Pin'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => void handleModerateComment(c, { hidden: !c.hidden })}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold ${
                        c.hidden
                          ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                          : 'border-white/15 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {c.hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      <span>{c.hidden ? 'Hidden · Unhide' : 'Hide'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => void handleDeleteComment(c)}
                      className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-[#09090B] px-2 py-1 text-[10px] font-semibold text-red-300 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <p className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs text-[#E4E4D7]">
                  {c.message}
                </p>

                {c.ownerReply && (
                  <div className="rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-3 text-xs text-[#FAFAFA]">
                    <p className="font-mono text-[10px] font-semibold uppercase text-[#D4AF37]">
                      C.E.O &amp; Founder Official Reply
                    </p>
                    <p className="mt-1">{c.ownerReply}</p>
                  </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={commentReplyDrafts[c.id] ?? ''}
                    onChange={(e) =>
                      setCommentReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    placeholder="Reply publicly as Founder & Owner..."
                    className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={busyId === c.id || !commentReplyDrafts[c.id]?.trim()}
                    onClick={() =>
                      void handleModerateComment(c, { ownerReply: commentReplyDrafts[c.id]?.trim() })
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50 whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Publish Owner Reply</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 3. Signed Legal, Data Protection & Web Security / Copyright IP Audit */}
      {subTab === 'legal-ip' && (
        <div className="space-y-5">
          {securityPosture && (
            <div className="rounded-xl border border-emerald-500/35 bg-[#111114] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-emerald-300">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Web Security, Data Protection &amp; 100% Settled Copyright IP</span>
                  </p>
                  <p className="mt-1 text-xs text-[#D4D4D8]">
                    {securityPosture.copyrightOwner} · © {securityPosture.copyrightYears} · IP Settlement Seal:{' '}
                    <span className="font-mono font-bold text-[#D4AF37]">{securityPosture.ipSettlementSeal}</span>
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#D4AF37]">
                  <Copyright className="h-3.5 w-3.5" />
                  <span>{securityPosture.registeredMarks.length} Global Trademarks Settled</span>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {securityPosture.securityControls.map((ctrl) => (
                  <div
                    key={ctrl.id}
                    className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#FAFAFA]">{ctrl.name}</span>
                      <span className="font-mono text-[10px] font-semibold text-emerald-400">
                        {ctrl.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A1A1AA]">{ctrl.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                <FileCheck2 className="h-4 w-4 text-[#D4AF37]" />
                <span>Signed User Privacy, Data Protection &amp; IP Agreements ({agreements.length})</span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300">
                <Lock className="h-3 w-3" />
                SHA-256 SEALED
              </span>
            </div>

            {agreements.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#71717A]">
                No signed Policy/Terms agreement receipts submitted yet. When users tick and confirm agreement inside Policy, Terms, Data Protection, or Copyright IP, their receipt &amp; feedback appear here.
              </p>
            ) : (
              <div className="max-h-[360px] divide-y divide-white/10 overflow-y-auto">
                {agreements.map((ag) => (
                  <div key={ag.id} className="py-3 text-xs space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="font-bold text-[#D4AF37]">{ag.agreementRef}</span>
                      <span className="text-emerald-300">
                        Privacy: {ag.agreedPrivacy ? 'YES' : 'NO'} · Terms: {ag.agreedTerms ? 'YES' : 'NO'} · DPA:{' '}
                        {ag.agreedDataProtection ? 'YES' : 'NO'} · IP: {ag.agreedCopyrightIp ? 'YES' : 'NO'}
                      </span>
                    </div>
                    <p className="font-semibold text-[#FAFAFA]">
                      {ag.fullName} ({ag.email})
                    </p>
                    {ag.feedbackNote && (
                      <p className="rounded border border-white/10 bg-[#09090B] px-3 py-2 text-[#D4D4D8]">
                        User Feedback: “{ag.feedbackNote}”
                      </p>
                    )}
                    <p className="font-mono text-[10px] text-[#71717A]">
                      Surface: {ag.surface} · Digest: {ag.receiptDigest} ·{' '}
                      {new Date(ag.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
