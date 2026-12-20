import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Church,
  Copyright,
  ExternalLink,
  Headphones,
  Hospital,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  Music2,
  Phone,
  Pin,
  Radio,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  AppRoute,
  CommunityCommentCategory,
  CommunityCommentEntry,
  CustomerCareChannel,
  CustomerCareTicket,
  UserAccountProfile,
  WebSecurityPostureSnapshot,
} from '../types';
import { toTelHref, useSiteContent } from '../utils/siteContentConfig';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { safeMailtoHref } from '../utils/safeUrl';
import type { LegalModalTab } from './LegalAndAccountModal';

interface CustomerCareAndCommunityHubProps {
  onNavigate: (route: AppRoute) => void;
  userAccount?: UserAccountProfile | null;
  onOpenLegal?: (tab: LegalModalTab) => void;
}

const PLATFORM_GUIDE_CARDS: {
  id: string;
  title: string;
  route: AppRoute;
  cta: string;
  summary: string;
  icon: 'building' | 'mall' | 'hospital' | 'church' | 'studio' | 'care';
}[] = [
  {
    id: 'enterprise',
    title: '195-Country Enterprise AI & Research',
    route: 'omni-core',
    cta: 'Open OMNI CORE',
    summary:
      'Run multi-agent forecasting, Conflict ZOPA mediation, Crisis War Room simulations, and Ask OMNI CORE 24/7 with live clocks and world briefings.',
    icon: 'building',
  },
  {
    id: 'mall',
    title: '26-Wing Market Hub Mall Commerce',
    route: 'market-mall',
    cta: 'Enter Mall',
    summary:
      'Browse Supermarkets, Clothes & Electronics, 5-Star Hotels, Forex, Banks, Cinemas, Bakery, Apartments & Casino with verified checkout.',
    icon: 'mall',
  },
  {
    id: 'hospital',
    title: 'Central Hospital & Pharmacy Network',
    route: 'solutions',
    cta: 'View Wards',
    summary:
      'Inspect live clinical triage capacity, ICU & emergency beds, and book appointments with real-time Owner clinical monitoring.',
    icon: 'hospital',
  },
  {
    id: 'church',
    title: 'Global Church Sanctuary & 5K Ministry',
    route: 'church-activities',
    cta: 'Visit Sanctuary',
    summary:
      'Reserve worship seats, send confidential pastoral prayer requests, coordinate humanitarian charity outreach, and stream 5K sanctuary services.',
    icon: 'church',
  },
  {
    id: 'studio',
    title: 'Pro Band Recording & 5K Broadcast Studios',
    route: 'band-music',
    cta: 'Open Studios',
    summary:
      'Record music with a live multi-track studio console (+48V Phantom, 3-Band EQ, Reverb FX, BPM Click) or broadcast across 14 channels.',
    icon: 'studio',
  },
  {
    id: 'launch',
    title: 'Mobile Apps, Security & Legal Compliance',
    route: 'demo',
    cta: 'Launch Hub',
    summary:
      'Install on Android, iOS or Desktop, confirm policies, contact Customer Care by phone/inbox, or review Store & Data Protection seals.',
    icon: 'care',
  },
];

export default function CustomerCareAndCommunityHub({
  onNavigate,
  userAccount = null,
  onOpenLegal,
}: CustomerCareAndCommunityHubProps) {
  // Customer Care Desk State
  const [careTab, setCareTab] = useState<'inbox' | 'callback' | 'lookup'>('inbox');
  const [careChannel, setCareChannel] = useState<CustomerCareChannel>('feedback');
  const [careName, setCareName] = useState('');
  const [careEmail, setCareEmail] = useState('');
  const [carePhone, setCarePhone] = useState('');
  const [careTopic, setCareTopic] = useState('General Platform Inquiry');
  const [careWindow, setCareWindow] = useState('Morning · 09:00–12:00 EAT');
  const [careUrgency, setCareUrgency] = useState<'Standard' | 'Priority' | 'Executive Urgent'>('Standard');
  const [careMessage, setCareMessage] = useState('');
  const [careSubmitting, setCareSubmitting] = useState(false);
  const [careResult, setCareResult] = useState<{ type: 'success' | 'error'; text: string; ticketRef?: string } | null>(
    null,
  );

  // Ticket Lookup
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupTickets, setLookupTickets] = useState<CustomerCareTicket[] | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Community Chat, Comments & Suggestions Board
  const [comments, setComments] = useState<CommunityCommentEntry[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentFilter, setCommentFilter] = useState<'all' | CommunityCommentCategory>('all');
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('Client / Visitor');
  const [postCategory, setPostCategory] = useState<CommunityCommentCategory>('comment');
  const [topicArea, setTopicArea] = useState('Website & App Understanding');
  const [postMessage, setPostMessage] = useState('');
  const [postSubmitting, setPostSubmitting] = useState(false);
  const [postNotice, setPostNotice] = useState<string | null>(null);
  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>({});

  // Live Legal Data Protection, Web Security & IP Settlement Snapshot
  const [securityPosture, setSecurityPosture] = useState<WebSecurityPostureSnapshot | null>(null);

  useEffect(() => {
    if (userAccount) {
      setCareName((prev) => prev || userAccount.name);
      setCareEmail((prev) => prev || userAccount.email);
      setAuthorName((prev) => prev || userAccount.name);
    }
  }, [userAccount]);

  const loadComments = useCallback(async () => {
    setCommentsLoading(true);
    try {
      const res = await fetch('/api/community/comments');
      if (res.ok) {
        const data = (await res.json()) as { comments?: CommunityCommentEntry[] };
        if (Array.isArray(data.comments)) {
          setComments(data.comments);
        }
      }
    } catch {
      // Non-fatal fallback
    } finally {
      setCommentsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadComments();
    fetch('/api/security/posture')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.securityControls)) {
          setSecurityPosture(data as WebSecurityPostureSnapshot);
        }
      })
      .catch(() => {
        // Non-fatal
      });
  }, [loadComments]);

  const siteContent = useSiteContent();

  const filteredComments = useMemo(() => {
    if (commentFilter === 'all') return comments;
    return comments.filter((c) => c.category === commentFilter);
  }, [comments, commentFilter]);

  async function handleSubmitCare(e: FormEvent) {
    e.preventDefault();
    setCareSubmitting(true);
    setCareResult(null);
    const channel: CustomerCareChannel = careTab === 'callback' ? 'consultation' : careChannel;
    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          channel,
          name: careName.trim(),
          email: careEmail.trim(),
          phone: carePhone.trim(),
          topic: careTopic.trim() || 'General Platform Inquiry',
          preferredWindow: careWindow,
          urgency: careUrgency,
          message: careMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data as { error?: string }).error || 'Could not submit inquiry.');
      const ticket = (data as { ticket: CustomerCareTicket }).ticket;
      setCareResult({
        type: 'success',
        text: (data as { message?: string }).message || `Request received (${ticket.ticketRef}).`,
        ticketRef: ticket.ticketRef,
      });
      setLookupQuery(ticket.ticketRef);
      setCareMessage('');
    } catch (err) {
      setCareResult({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send customer care inquiry.',
      });
    } finally {
      setCareSubmitting(false);
    }
  }

  async function handleLookupTickets(e: FormEvent) {
    e.preventDefault();
    const q = lookupQuery.trim();
    if (!q) return;
    setLookupLoading(true);
    setLookupError(null);
    try {
      const isEmail = q.includes('@');
      const param = isEmail
        ? `email=${encodeURIComponent(q)}`
        : `ticketRef=${encodeURIComponent(q.toUpperCase())}`;
      const res = await fetch(`/api/support/tickets/lookup?${param}`);
      const data = await res.json();
      if (!res.ok) throw new Error((data as { error?: string }).error || 'Lookup failed.');
      setLookupTickets(Array.isArray(data.tickets) ? (data.tickets as CustomerCareTicket[]) : []);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Unable to check ticket status.');
    } finally {
      setLookupLoading(false);
    }
  }

  async function handlePostComment(e: FormEvent) {
    e.preventDefault();
    if (!authorName.trim() || !postMessage.trim()) return;
    setPostSubmitting(true);
    setPostNotice(null);
    try {
      const res = await fetch('/api/community/comments', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          authorName: authorName.trim(),
          authorRole: authorRole.trim() || 'Community Member',
          category: postCategory,
          topicArea: topicArea.trim() || 'Platform Feedback',
          message: postMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data as { error?: string }).error || 'Could not post comment.');
      setPostMessage('');
      setPostNotice('Posted cleanly and synced to the Community Board & Private Owner Live Activity.');
      await loadComments();
    } catch (err) {
      setPostNotice(err instanceof Error ? err.message : 'Could not publish comment.');
    } finally {
      setPostSubmitting(false);
    }
  }

  async function handleUpvoteComment(id: string) {
    if (upvotedIds[id]) return;
    setUpvotedIds((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await fetch(`/api/community/comments/${encodeURIComponent(id)}/upvote`, {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const data = (await res.json()) as { upvotes: number };
        setComments((prev) => prev.map((c) => (c.id === id ? { ...c, upvotes: data.upvotes } : c)));
      }
    } catch {
      // Keep optimistic toggle
    }
  }

  function renderGuideIcon(kind: (typeof PLATFORM_GUIDE_CARDS)[number]['icon']) {
    if (kind === 'building') return <Building2 className="h-4 w-4 text-[#D4AF37]" />;
    if (kind === 'mall') return <Sparkles className="h-4 w-4 text-[#D4AF37]" />;
    if (kind === 'hospital') return <Hospital className="h-4 w-4 text-emerald-400" />;
    if (kind === 'church') return <Church className="h-4 w-4 text-[#D4AF37]" />;
    if (kind === 'studio') return <Music2 className="h-4 w-4 text-sky-400" />;
    return <ShieldCheck className="h-4 w-4 text-emerald-400" />;
  }

  return (
    <div className="border-t border-white/10 bg-[#0B0B0E]">
      {/* 1. Plain-English Platform Guide + Settled Data Protection, Security & Copyright / IP */}
      <section id="legal-ip-hub" className="mx-auto max-w-[1200px] px-6 py-16 space-y-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#D4AF37]">
              Clear Guide · Customer Care · Legal Protection &amp; IP
            </p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
              style={{ textWrap: 'balance' }}
            >
              Understand the Entire SMARTFORX Website &amp; App at a Glance
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
              Every module works together 24/7 with live Owner oversight, clear customer care support, and 100% settled data protection, web security, and copyright ownership.
            </p>
          </div>
          {onOpenLegal && (
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenLegal('data-protection')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 whitespace-nowrap"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Data Protection &amp; Web Security</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('copyright-ip')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
              >
                <Copyright className="h-3.5 w-3.5" />
                <span>Copyright &amp; IP Settled</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_GUIDE_CARDS.map((card, idx) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.2) }}
              className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#111114] p-5"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#09090B]">
                    {renderGuideIcon(card.icon)}
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#FAFAFA]">{card.title}</h3>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#A1A1AA]">{card.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(card.route)}
                className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#D4AF37] hover:underline"
              >
                <span>{card.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </div>

        {/* Settled Data Protection, Web Security & IP Verification Bar */}
        {securityPosture && (
          <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <p className="font-mono text-xs font-semibold text-emerald-300">
                  100% Settled Legal Data Protection, Web Security &amp; Intellectual Property
                </p>
                <p className="mt-0.5 text-xs text-[#A1A1AA]">
                  © {securityPosture.copyrightYears} {securityPosture.copyrightOwner} · Registry Seal{' '}
                  <span className="font-mono text-[#D4AF37]">{securityPosture.ipSettlementSeal}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <a
                  href="/data-protection"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#09090B] px-2.5 py-1 text-[#FAFAFA] hover:border-[#D4AF37]"
                >
                  <span>Data Protection</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href="/copyright-ip"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/40 bg-[#09090B] px-2.5 py-1 text-[#D4AF37] hover:bg-[#D4AF37]/10"
                >
                  <span>Copyright &amp; IP</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                {onOpenLegal && (
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="rounded-md bg-[#D4AF37] px-3 py-1 font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                  >
                    Tick Policy Agreement
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {securityPosture.securityControls.map((ctrl) => (
                <div key={ctrl.id} className="rounded-lg border border-white/10 bg-[#09090B] p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#FAFAFA]">{ctrl.name}</span>
                    <span className="font-mono text-[10px] font-semibold text-emerald-400">{ctrl.status}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#A1A1AA]">{ctrl.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Customer Care Service Desk (Call, Feedback Inbox, Consultations & Ticket Tracking) */}
      <section
        id="customer-care"
        className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16 space-y-8"
      >
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#D4AF37]">
              24/7 Client Support &amp; Consultation
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
              Customer Care Service Desk
            </h2>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Send direct feedback, ask questions in our support inbox, request a phone callback or executive consultation, or check live Owner replies using your CARE-XXXX reference.
            </p>

            <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5 text-xs">
              <div className="flex flex-col gap-3 border-b border-white/10 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <p className="font-semibold text-[#FAFAFA]">Direct Client Call Desk</p>
                    <p className="font-mono text-[#D4AF37] tabular-nums">
                      {siteContent.supportPhonePrimary}
                      {siteContent.supportPhoneSecondary ? ` / ${siteContent.supportPhoneSecondary}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={toTelHref(siteContent.supportPhonePrimary)}
                    className="rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-[#09090B] hover:bg-emerald-400 whitespace-nowrap"
                  >
                    Call {siteContent.supportPhonePrimary}
                  </a>
                  {siteContent.supportPhoneSecondary && (
                    <a
                      href={toTelHref(siteContent.supportPhoneSecondary)}
                      className="rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-300 hover:bg-emerald-500/25 whitespace-nowrap"
                    >
                      Call {siteContent.supportPhoneSecondary}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Mail className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[#FAFAFA]">Official Support &amp; DPO Inbox</p>
                    <p className="truncate font-mono text-[#A1A1AA]">{siteContent.contactEmail}</p>
                  </div>
                </div>
                <a
                  href={safeMailtoHref(siteContent.contactEmail) || '#customer-care'}
                  className="rounded-lg border border-white/15 px-3 py-1.5 font-medium text-[#FAFAFA] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
                >
                  Email Desk
                </a>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
              <p className="font-semibold text-emerald-300">Direct Private Owner Monitoring</p>
              <p className="mt-1 leading-relaxed">
                Every Customer Care inquiry, phone callback, and consultation booking triggers an instant Owner notification inside Private Owner Live Activity so nothing is missed.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-7 space-y-5">
            <div className="flex flex-wrap gap-1.5 rounded-lg border border-white/10 bg-[#09090B] p-1">
              <button
                type="button"
                onClick={() => setCareTab('inbox')}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  careTab === 'inbox' ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                Feedback &amp; Inbox
              </button>
              <button
                type="button"
                onClick={() => setCareTab('callback')}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  careTab === 'callback' ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                Book Call / Consultation
              </button>
              <button
                type="button"
                onClick={() => setCareTab('lookup')}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  careTab === 'lookup' ? 'bg-[#D4AF37] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                Track Ticket &amp; Replies
              </button>
            </div>

            {careTab === 'lookup' ? (
              <div className="space-y-4">
                <form onSubmit={handleLookupTickets} className="flex flex-wrap gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#71717A]" />
                    <input
                      type="text"
                      value={lookupQuery}
                      onChange={(e) => setLookupQuery(e.target.value)}
                      placeholder="Enter ticket reference (e.g. CARE-A1B2) or email"
                      className="w-full rounded-lg border border-white/15 bg-[#09090B] py-2 pl-9 pr-3 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
                  >
                    {lookupLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                    <span>Check Status</span>
                  </button>
                </form>

                {lookupError && <p className="text-xs text-red-300">{lookupError}</p>}

                {lookupTickets !== null && (
                  <div className="space-y-2.5">
                    {lookupTickets.length === 0 ? (
                      <p className="rounded-lg border border-white/10 bg-[#09090B] p-4 text-center text-xs text-[#A1A1AA]">
                        No matching support tickets found for that reference or email.
                      </p>
                    ) : (
                      lookupTickets.map((t) => (
                        <div key={t.id} className="rounded-lg border border-white/10 bg-[#09090B] p-4 text-xs space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                            <span className="font-bold text-[#D4AF37]">{t.ticketRef}</span>
                            <span className="text-emerald-300">{t.status}</span>
                          </div>
                          <p className="font-semibold text-[#FAFAFA]">{t.topic}</p>
                          <p className="text-[11px] text-[#A1A1AA]">
                            Channel: {t.channel} · Urgency: {t.urgency} · Window: {t.preferredWindow}
                          </p>
                          {t.ownerReply ? (
                            <div className="rounded-md border border-emerald-500/35 bg-emerald-500/10 p-3 text-emerald-200">
                              <p className="font-semibold">Official Owner Reply:</p>
                              <p className="mt-1">{t.ownerReply}</p>
                            </div>
                          ) : (
                            <p className="text-[11px] text-[#71717A]">
                              Awaiting Owner review — your ticket is queued cleanly inside Private Owner Live Activity.
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitCare} className="space-y-4">
                {careTab === 'inbox' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCareChannel('feedback')}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        careChannel === 'feedback'
                          ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]'
                          : 'border-white/10 bg-[#09090B] text-[#A1A1AA]'
                      }`}
                    >
                      Send Feedback / Review
                    </button>
                    <button
                      type="button"
                      onClick={() => setCareChannel('inbox')}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        careChannel === 'inbox'
                          ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]'
                          : 'border-white/10 bg-[#09090B] text-[#A1A1AA]'
                      }`}
                    >
                      Direct Support Inbox
                    </button>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="care-name" className="block text-[11px] font-medium text-[#A1A1AA]">
                      Your Name
                    </label>
                    <input
                      id="care-name"
                      type="text"
                      required
                      value={careName}
                      onChange={(e) => setCareName(e.target.value)}
                      placeholder="Full name"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="care-email" className="block text-[11px] font-medium text-[#A1A1AA]">
                      Email Address
                    </label>
                    <input
                      id="care-email"
                      type="email"
                      value={careEmail}
                      onChange={(e) => setCareEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="care-phone" className="block text-[11px] font-medium text-[#A1A1AA]">
                      Phone / WhatsApp Number
                    </label>
                    <input
                      id="care-phone"
                      type="text"
                      value={carePhone}
                      onChange={(e) => setCarePhone(e.target.value)}
                      placeholder="+254 7XX XXX XXX"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="care-urgency" className="block text-[11px] font-medium text-[#A1A1AA]">
                      Priority Level
                    </label>
                    <select
                      id="care-urgency"
                      value={careUrgency}
                      onChange={(e) => setCareUrgency(e.target.value as typeof careUrgency)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    >
                      <option value="Standard">Standard Response</option>
                      <option value="Priority">Priority Support</option>
                      <option value="Executive Urgent">Executive Urgent</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="care-topic" className="block text-[11px] font-medium text-[#A1A1AA]">
                      Inquiry Topic
                    </label>
                    <input
                      id="care-topic"
                      type="text"
                      value={careTopic}
                      onChange={(e) => setCareTopic(e.target.value)}
                      placeholder="Enterprise Onboarding, Billing, Legal, Studio..."
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  {careTab === 'callback' && (
                    <div>
                      <label htmlFor="care-window" className="block text-[11px] font-medium text-[#A1A1AA]">
                        Preferred Call / Consultation Time
                      </label>
                      <input
                        id="care-window"
                        type="text"
                        value={careWindow}
                        onChange={(e) => setCareWindow(e.target.value)}
                        placeholder="e.g. Today 14:00 EAT"
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="care-msg" className="block text-[11px] font-medium text-[#A1A1AA]">
                    Message, Feedback or Consultation Details
                  </label>
                  <textarea
                    id="care-msg"
                    rows={3}
                    required
                    value={careMessage}
                    onChange={(e) => setCareMessage(e.target.value)}
                    placeholder="Describe how our Customer Care or executive team can assist you..."
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                {careResult && (
                  <div
                    className={`rounded-lg border p-3 text-xs ${
                      careResult.type === 'success'
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                        : 'border-red-500/40 bg-red-500/10 text-red-200'
                    }`}
                  >
                    <p>{careResult.text}</p>
                    {careResult.ticketRef && (
                      <button
                        type="button"
                        onClick={() => setCareTab('lookup')}
                        className="mt-1.5 font-mono text-[11px] font-semibold text-[#D4AF37] underline"
                      >
                        Track Ticket {careResult.ticketRef}
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={careSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                >
                  {careSubmitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : careTab === 'callback' ? (
                    <Calendar className="h-3.5 w-3.5" />
                  ) : (
                    <Headphones className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {careSubmitting
                      ? 'Sending to Customer Care...'
                      : careTab === 'callback'
                        ? 'Request Phone Callback / Consultation'
                        : 'Submit to Customer Care Inbox'}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 3. Live Community Chat, Comments & Suggestions Board */}
      <section
        id="community-comments"
        className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16 space-y-8"
      >
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#D4AF37]">
              Community Discussion &amp; Ideas
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
              Comments, Community Chat &amp; Feature Suggestions
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
              Chat with fellow visitors, ask how any section of the website or mobile app works, or leave improvement suggestions—monitored and answered inside Private Owner Live Activity.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-lg border border-white/10 bg-[#111114] p-1">
            {(
              [
                { id: 'all', label: 'All Posts' },
                { id: 'chat', label: 'Chat' },
                { id: 'comment', label: 'Comments' },
                { id: 'suggestion', label: 'Suggestions' },
                { id: 'question', label: 'Q&A' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCommentFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  commentFilter === tab.id
                    ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Composer */}
          <form
            onSubmit={handlePostComment}
            className="rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-5 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
              <MessageSquare className="h-4 w-4" />
              <span>Write a Comment, Chat Note or Suggestion</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cmt-name" className="block text-[11px] font-medium text-[#A1A1AA]">
                  Display Name
                </label>
                <input
                  id="cmt-name"
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cmt-role" className="block text-[11px] font-medium text-[#A1A1AA]">
                  Role / City
                </label>
                <input
                  id="cmt-role"
                  type="text"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  placeholder="Merchant, Visitor, Partner..."
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cmt-cat" className="block text-[11px] font-medium text-[#A1A1AA]">
                  Post Type
                </label>
                <select
                  id="cmt-cat"
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value as CommunityCommentCategory)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="comment">Public Comment</option>
                  <option value="chat">Community Chat</option>
                  <option value="suggestion">Feature Suggestion</option>
                  <option value="question">How-To Question</option>
                </select>
              </div>
              <div>
                <label htmlFor="cmt-area" className="block text-[11px] font-medium text-[#A1A1AA]">
                  Section / Topic
                </label>
                <input
                  id="cmt-area"
                  type="text"
                  value={topicArea}
                  onChange={(e) => setTopicArea(e.target.value)}
                  placeholder="Mall, Church, Band Studio, OMNI..."
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cmt-msg" className="block text-[11px] font-medium text-[#A1A1AA]">
                Message
              </label>
              <textarea
                id="cmt-msg"
                rows={4}
                required
                value={postMessage}
                onChange={(e) => setPostMessage(e.target.value)}
                placeholder="Share a question, chat message, or idea to make SMARTFORX even stronger..."
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            {postNotice && <p className="text-xs text-emerald-300">{postNotice}</p>}

            <button
              type="submit"
              disabled={postSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
            >
              {postSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              <span>{postSubmitting ? 'Publishing...' : 'Publish to Community Board'}</span>
            </button>
          </form>

          {/* Right Live Feed */}
          <div className="space-y-3 lg:col-span-7">
            {commentsLoading ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#111114] p-10 text-xs text-[#A1A1AA]">
                <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                <span>Loading community discussion...</span>
              </div>
            ) : filteredComments.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#111114] p-10 text-center text-xs text-[#A1A1AA]">
                No posts in this filter yet. Be the first to start a conversation or suggestion!
              </div>
            ) : (
              filteredComments.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-[#A1A1AA]">
                      <span className="font-semibold text-[#FAFAFA]">{item.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.authorRole}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px] uppercase text-[#D4AF37]">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.topicArea}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#D4AF37]">
                          <Pin className="h-3 w-3" />
                          <span>Pinned Guide</span>
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[#E4E4E7]">{item.message}</p>

                  {item.ownerReply && (
                    <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                      <p className="font-semibold text-emerald-300">Official C.E.O &amp; Owner Response</p>
                      <p className="mt-1 leading-relaxed">{item.ownerReply}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => void handleUpvoteComment(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                        upvotedIds[item.id]
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-white/15 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" />
                      <span className="tabular-nums">{item.upvotes} Helpful</span>
                    </button>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#71717A]">
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                      <span>Monitored in Owner Live Activity</span>
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
