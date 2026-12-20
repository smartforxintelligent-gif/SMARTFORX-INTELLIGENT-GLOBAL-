import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Crown,
  DollarSign,
  FileText,
  Loader2,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import type {
  PrivateOfficeAppointment,
  PrivateOfficeMemo,
  PrivateOfficeSnapshot,
} from '../types';
import AnimatedImage from './AnimatedImage';
import CorporateGovernancePanel from './CorporateGovernancePanel';

interface OwnerPrivateOfficePanelProps {
  boardToken: string;
  refreshSignal?: number;
  onSessionExpired?: () => void;
  onActivityUpdated?: () => void;
}

const OFFICE_SCENES = [
  {
    id: 'sanctum',
    label: 'Owner Sanctum Desk',
    image: ASSETS.ownerLiveSanctum,
    caption: 'C.E.O Founding Desk · Live Telemetry & Executive Control',
  },
  {
    id: 'boardroom',
    label: 'Founding Boardroom',
    image: ASSETS.executiveBoardroom,
    caption: '195-Country Summit Table · Diplomatic & Treasury Briefings',
  },
  {
    id: 'vip',
    label: 'Diplomatic VIP Lounge',
    image: ASSETS.vipSanctum,
    caption: 'Private Appointments & PT-999.5 Concierge Chamber',
  },
] as const;

const STAFF_ROLES_OPTIONS = [
  'All Staff Roles',
  'Director',
  'Manager',
  'HR',
  'Secretary',
  'Treasurer',
  'ICT Technician',
  'Spokesperson',
  'P.A. Personal Assistant',
];

const MEMO_CATEGORIES: PrivateOfficeMemo['category'][] = [
  'Executive Decision',
  'Treasury & Vault',
  'Staff Directive',
  'Confidential Note',
];

const MEMO_PRIORITIES: PrivateOfficeMemo['priority'][] = ['Standard', 'High', 'Urgent'];
const APPT_STATUSES: PrivateOfficeAppointment['status'][] = [
  'Confirmed',
  'Pending',
  'Completed',
  'Cancelled',
];

function priorityBadgeClass(priority: PrivateOfficeMemo['priority']): string {
  if (priority === 'Urgent') return 'border-rose-400/50 bg-rose-500/15 text-rose-200';
  if (priority === 'High') return 'border-amber-400/50 bg-amber-500/15 text-amber-200';
  return 'border-sky-400/40 bg-sky-500/15 text-sky-200';
}

function categoryBadgeClass(category: PrivateOfficeMemo['category']): string {
  switch (category) {
    case 'Treasury & Vault':
      return 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200';
    case 'Staff Directive':
      return 'border-violet-400/45 bg-violet-500/15 text-violet-200';
    case 'Confidential Note':
      return 'border-amber-400/45 bg-amber-500/15 text-amber-200';
    default:
      return 'border-sky-400/45 bg-sky-500/15 text-sky-200';
  }
}

function appointmentStatusClass(status: PrivateOfficeAppointment['status']): string {
  switch (status) {
    case 'Confirmed':
      return 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200';
    case 'Completed':
      return 'border-sky-400/50 bg-sky-500/15 text-sky-200';
    case 'Cancelled':
      return 'border-rose-400/45 bg-rose-500/15 text-rose-200';
    default:
      return 'border-amber-400/45 bg-amber-500/15 text-amber-200';
  }
}

export default function OwnerPrivateOfficePanel({
  boardToken,
  refreshSignal = 0,
  onSessionExpired,
  onActivityUpdated,
}: OwnerPrivateOfficePanelProps) {
  const [office, setOffice] = useState<PrivateOfficeSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [activeSceneId, setActiveSceneId] = useState<(typeof OFFICE_SCENES)[number]['id']>('sanctum');

  // Private Desk Note
  const [noteDraft, setNoteDraft] = useState('');

  // Staff Directive Composer
  const [targetRole, setTargetRole] = useState<string>('All Staff Roles');
  const [directivePriority, setDirectivePriority] = useState<PrivateOfficeMemo['priority']>('High');
  const [directiveMsg, setDirectiveMsg] = useState('');

  // Memo Composer
  const [memoTitle, setMemoTitle] = useState('');
  const [memoCategory, setMemoCategory] = useState<PrivateOfficeMemo['category']>('Executive Decision');
  const [memoPriority, setMemoPriority] = useState<PrivateOfficeMemo['priority']>('High');
  const [memoBody, setMemoBody] = useState('');

  // Appointment Composer
  const [apptTitle, setApptTitle] = useState('');
  const [apptCounterparty, setApptCounterparty] = useState('');
  const [apptWhen, setApptWhen] = useState('Tomorrow · 10:00 EAT');
  const [apptLocation, setApptLocation] = useState('Private Executive Office · Nairobi HQ');
  const [apptNotes, setApptNotes] = useState('');

  const loadOffice = useCallback(async () => {
    if (!boardToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/owner/private-office', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'err', text: data?.error || 'Could not load Private Office workspace.' });
        return;
      }
      const snap = data as PrivateOfficeSnapshot;
      setOffice(snap);
      setNoteDraft(snap.privateNote || '');
    } catch {
      setNotice({ tone: 'err', text: 'Connection error loading Owner Private Office.' });
    } finally {
      setLoading(false);
    }
  }, [boardToken, onSessionExpired]);

  useEffect(() => {
    void loadOffice();
  }, [loadOffice, refreshSignal]);

  const sortedMemos = useMemo(() => {
    const items = office?.memos ?? [];
    return [...items].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [office?.memos]);

  const activeScene = OFFICE_SCENES.find((s) => s.id === activeSceneId) ?? OFFICE_SCENES[0];

  const handleDispatchDirective = async (e: FormEvent) => {
    e.preventDefault();
    if (!directiveMsg.trim()) return;
    setBusyKey('directive');
    setNotice(null);
    try {
      const res = await fetch('/api/owner/private-office/directives', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          targetRole,
          priority: directivePriority,
          message: directiveMsg.trim(),
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not dispatch directive.');
      if (data.office) setOffice(data.office as PrivateOfficeSnapshot);
      setDirectiveMsg('');
      setNotice({ tone: 'ok', text: `Executive directive dispatched to ${targetRole}.` });
      onActivityUpdated?.();
    } catch (err) {
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Failed to dispatch staff directive.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveNote = async () => {
    setBusyKey('save-note');
    setNotice(null);
    try {
      const res = await fetch('/api/owner/private-office/note', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ privateNote: noteDraft }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not save desk notepad.');
      if (data.office) setOffice(data.office as PrivateOfficeSnapshot);
      setNotice({ tone: 'ok', text: 'Private Desk Notepad saved securely.' });
    } catch (err) {
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Failed to save Private Desk Notepad.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateMemo = async (e: FormEvent) => {
    e.preventDefault();
    if (!memoTitle.trim() || !memoBody.trim()) return;
    setBusyKey('create-memo');
    setNotice(null);
    try {
      const res = await fetch('/api/owner/private-office/memos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          title: memoTitle.trim(),
          category: memoCategory,
          priority: memoPriority,
          body: memoBody.trim(),
          pinned: true,
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not record executive memo.');
      if (data.office) setOffice(data.office as PrivateOfficeSnapshot);
      setMemoTitle('');
      setMemoBody('');
      setNotice({ tone: 'ok', text: 'Private memo pinned to Executive Board.' });
      onActivityUpdated?.();
    } catch (err) {
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Failed saving private memo.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleMemoPin = async (memo: PrivateOfficeMemo) => {
    setBusyKey(`pin-${memo.id}`);
    try {
      const res = await fetch(`/api/owner/private-office/memos/${encodeURIComponent(memo.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ pinned: !memo.pinned }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (res.ok && data.office) {
        setOffice(data.office as PrivateOfficeSnapshot);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteMemo = async (memoId: string) => {
    setBusyKey(`del-${memoId}`);
    try {
      const res = await fetch(`/api/owner/private-office/memos/${encodeURIComponent(memoId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (res.ok && data.office) {
        setOffice(data.office as PrivateOfficeSnapshot);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateAppointment = async (e: FormEvent) => {
    e.preventDefault();
    if (!apptTitle.trim()) return;
    setBusyKey('create-appt');
    setNotice(null);
    try {
      const res = await fetch('/api/owner/private-office/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          title: apptTitle.trim(),
          counterparty: apptCounterparty.trim() || 'Executive Guest',
          scheduledFor: apptWhen.trim() || 'Scheduled',
          location: apptLocation.trim() || 'Private Executive Office',
          notes: apptNotes.trim(),
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not schedule appointment.');
      if (data.office) setOffice(data.office as PrivateOfficeSnapshot);
      setApptTitle('');
      setApptCounterparty('');
      setApptNotes('');
      setNotice({ tone: 'ok', text: 'VIP appointment added to your Private Office calendar.' });
    } catch (err) {
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Failed creating VIP appointment.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateApptStatus = async (
    id: string,
    status: PrivateOfficeAppointment['status'],
  ) => {
    setBusyKey(`appt-${id}`);
    try {
      const res = await fetch(`/api/owner/private-office/appointments/${encodeURIComponent(id)}`, {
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
      const data = await res.json();
      if (res.ok && data.office) {
        setOffice(data.office as PrivateOfficeSnapshot);
      }
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Animated Private Office Header & Scene Switcher */}
      <div className="grid overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-br from-[#12182C] via-[#17213A] to-[#12182C] lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AnimatedImage
            src={activeScene.image}
            alt={activeScene.caption}
            variant="auroraDrift"
            overlayMode="specular"
            showMotionToggle
            containerClassName="aspect-[16/10] h-full min-h-[220px] w-full"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1220]/95 via-[#0E1220]/30 to-transparent" />
            <div className="absolute inset-x-4 bottom-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/45 bg-amber-500/20 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-200">
                <Crown className="h-3 w-3" />
                <span>{activeScene.label}</span>
              </span>
              <span className="rounded-md border border-emerald-400/45 bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-200">
                Fingerprint Sealed
              </span>
            </div>
          </AnimatedImage>
        </div>

        <div className="flex flex-col justify-between gap-4 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Owner-Only Suite · Private Executive Office</span>
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {office?.officeTitle || 'C.E.O Private Executive Office & Sanctum'}
              </h2>
              <p className="mt-1 text-xs text-[#CBD5E1]">
                Signed in as <strong className="text-amber-300">{office?.ownerName || 'C.E.O THE FOUNDER'}</strong> ({office?.ownerEmail || 'smartforxintelligent@gmail.com'}) — strictly private inside Live Activity.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadOffice()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-[#0E1220] px-3 py-2 text-xs font-semibold text-sky-200 hover:border-amber-400 hover:text-amber-300 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync Office</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
              Office Backdrop:
            </span>
            {OFFICE_SCENES.map((scene) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => setActiveSceneId(scene.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeSceneId === scene.id
                    ? 'border-amber-400 bg-amber-400 text-[#09090B] font-semibold'
                    : 'border-white/15 bg-[#0E1220] text-[#CBD5E1] hover:border-sky-400/50 hover:text-white'
                }`}
              >
                {scene.label}
              </button>
            ))}
          </div>

          {/* Treasury & Active Wings Snapshot */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl border border-emerald-400/35 bg-[#0E1220] p-3">
              <p className="flex items-center gap-1 text-[10px] text-emerald-200">
                <DollarSign className="h-3 w-3 text-emerald-400" />
                <span>Mall Revenue</span>
              </p>
              <p className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                ${(office?.treasury.mallRevenueUsd ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-sky-400/35 bg-[#0E1220] p-3">
              <p className="flex items-center gap-1 text-[10px] text-sky-200">
                <Sparkles className="h-3 w-3 text-sky-400" />
                <span>Ad Syndicate</span>
              </p>
              <p className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                ${(office?.treasury.marketingRevenueUsd ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-amber-400/35 bg-[#0E1220] p-3">
              <p className="flex items-center gap-1 text-[10px] text-amber-200">
                <Building2 className="h-3 w-3 text-amber-400" />
                <span>Mall Wings</span>
              </p>
              <p className="mt-1 font-mono text-base font-bold text-amber-300 tabular-nums">
                {office?.treasury.activeMallWingsCount ?? 26} Active
              </p>
            </div>
            <div className="rounded-xl border border-violet-400/35 bg-[#0E1220] p-3">
              <p className="flex items-center gap-1 text-[10px] text-violet-200">
                <ShieldCheck className="h-3 w-3 text-violet-400" />
                <span>VIP Plates</span>
              </p>
              <p className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                {office?.treasury.vipPlatesCount ?? 0} Orders
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-rose-400/35 bg-[#0E1220] p-3 sm:col-span-1">
              <p className="flex items-center gap-1 text-[10px] text-rose-200">
                <Users className="h-3 w-3 text-rose-400" />
                <span>Live Staff</span>
              </p>
              <p className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                {office?.treasury.activeSessionsCount ?? 0} Online
              </p>
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs ${
            notice.tone === 'ok'
              ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
              : 'border-rose-400/45 bg-rose-500/15 text-rose-100'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 8-Role Staff Roster & Executive Directive Dispatcher + Private Desk Notepad */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleDispatchDirective}
          className="space-y-4 rounded-2xl border border-sky-400/30 bg-[#14192B] p-5 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Send className="h-4 w-4 text-sky-400" />
                <span>Staff Command Roster &amp; Directive Dispatch (8 Executive Roles)</span>
              </h3>
              <p className="mt-0.5 text-xs text-[#CBD5E1]">
                Tap any staff role to select it or send an office-wide directive signed by C.E.O THE FOUNDER.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(office?.staffRoles ?? STAFF_ROLES_OPTIONS.slice(1).map((r) => ({ role: r, activeCount: 0 }))).map(
              (sr) => {
                const active = targetRole === sr.role;
                return (
                  <button
                    key={sr.role}
                    type="button"
                    onClick={() => setTargetRole(active ? 'All Staff Roles' : sr.role)}
                    className={`rounded-xl border p-2.5 text-left transition-all ${
                      active
                        ? 'border-amber-400 bg-amber-500/20 text-white shadow-[0_0_14px_rgba(245,158,11,0.2)]'
                        : 'border-white/10 bg-[#0E1220] text-[#E2E8F5] hover:border-sky-400/50'
                    }`}
                  >
                    <p className="truncate text-xs font-semibold">{sr.role}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-emerald-300 tabular-nums">
                      {sr.activeCount} active
                    </p>
                  </button>
                );
              },
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-sky-200">Target Recipient</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0E1220] px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
              >
                {STAFF_ROLES_OPTIONS.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-amber-200">Priority Level</label>
              <select
                value={directivePriority}
                onChange={(e) => setDirectivePriority(e.target.value as PrivateOfficeMemo['priority'])}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0E1220] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              >
                {MEMO_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            rows={2}
            value={directiveMsg}
            onChange={(e) => setDirectiveMsg(e.target.value)}
            placeholder={`Write executive order for ${targetRole} (e.g. Audit Market Hub Mall 26-wing cashflow & prepare briefing)...`}
            className="w-full rounded-lg border border-white/15 bg-[#0E1220] px-3 py-2 text-xs text-white placeholder:text-[#8E9AB4] focus:border-sky-400 focus:outline-none"
          />

          <button
            type="submit"
            disabled={busyKey === 'directive' || !directiveMsg.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#E0B83E] to-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:brightness-110 disabled:opacity-50"
          >
            {busyKey === 'directive' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>Dispatch Official Executive Directive</span>
          </button>
        </form>

        {/* Private Desk Notepad */}
        <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-violet-400/30 bg-[#14192B] p-5 lg:col-span-5">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <FileText className="h-4 w-4 text-violet-400" />
              <span>C.E.O Private Desk Notepad</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#CBD5E1]">
              Personal scratchpad for private treasury targets, expansion thoughts, and confidential reminders.
            </p>
          </div>

          <textarea
            rows={7}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Write private office notes stored exclusively in your authenticated vault..."
            className="w-full flex-1 rounded-xl border border-white/15 bg-[#0E1220] p-3.5 text-xs leading-relaxed text-white placeholder:text-[#8E9AB4] focus:border-violet-400 focus:outline-none"
          />

          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] text-[#94A3B8]">
              {office?.capturedAt ? `Synced ${new Date(office.capturedAt).toLocaleTimeString()}` : 'Vault ready'}
            </span>
            <button
              type="button"
              disabled={busyKey === 'save-note'}
              onClick={() => void handleSaveNote()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/50 bg-violet-500/20 px-4 py-2 text-xs font-semibold text-violet-100 hover:bg-violet-500/35 disabled:opacity-50"
            >
              {busyKey === 'save-note' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Save Private Note</span>
            </button>
          </div>
        </div>
      </div>

      {/* Executive Memos & VIP Appointments */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Executive Memos & Decisions */}
        <div className="space-y-4 rounded-2xl border border-emerald-400/30 bg-[#14192B] p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <Pin className="h-4 w-4 text-emerald-400" />
              <span>Private Memos &amp; Executive Decisions ({sortedMemos.length})</span>
            </h3>
          </div>

          <form onSubmit={handleCreateMemo} className="space-y-2.5 rounded-xl border border-white/10 bg-[#0E1220] p-3.5">
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                required
                value={memoTitle}
                onChange={(e) => setMemoTitle(e.target.value)}
                placeholder="Memo title..."
                className="rounded-lg border border-white/15 bg-[#14192B] px-2.5 py-1.5 text-xs text-white placeholder:text-[#8E9AB4] focus:border-emerald-400 focus:outline-none sm:col-span-1"
              />
              <select
                value={memoCategory}
                onChange={(e) => setMemoCategory(e.target.value as PrivateOfficeMemo['category'])}
                className="rounded-lg border border-white/15 bg-[#14192B] px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
              >
                {MEMO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={memoPriority}
                onChange={(e) => setMemoPriority(e.target.value as PrivateOfficeMemo['priority'])}
                className="rounded-lg border border-white/15 bg-[#14192B] px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
              >
                {MEMO_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={memoBody}
                onChange={(e) => setMemoBody(e.target.value)}
                placeholder="Write executive decision, treasury policy, or confidential memo..."
                className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#14192B] px-2.5 py-1.5 text-xs text-white placeholder:text-[#8E9AB4] focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busyKey === 'create-memo'}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-emerald-400 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Memo</span>
              </button>
            </div>
          </form>

          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {sortedMemos.length === 0 ? (
              <p className="rounded-lg border border-white/10 bg-[#0E1220] p-4 text-center text-xs text-[#94A3B8]">
                No private memos saved yet. Add your first decision or directive above.
              </p>
            ) : (
              sortedMemos.map((memo) => (
                <div
                  key={memo.id}
                  className={`rounded-xl border p-3.5 text-xs ${
                    memo.pinned
                      ? 'border-amber-400/40 bg-[#0E1220]'
                      : 'border-white/10 bg-[#0E1220]/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-white">{memo.title}</span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${categoryBadgeClass(memo.category)}`}
                        >
                          {memo.category}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${priorityBadgeClass(memo.priority)}`}
                        >
                          {memo.priority}
                        </span>
                      </div>
                      <p className="leading-relaxed text-[#CBD5E1]">{memo.body}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={busyKey === `pin-${memo.id}`}
                        onClick={() => void handleToggleMemoPin(memo)}
                        title={memo.pinned ? 'Unpin memo' : 'Pin memo'}
                        className="rounded p-1 text-amber-300 hover:bg-white/10"
                      >
                        {memo.pinned ? <Pin className="h-3.5 w-3.5" /> : <PinOff className="h-3.5 w-3.5 text-[#94A3B8]" />}
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `del-${memo.id}`}
                        onClick={() => void handleDeleteMemo(memo.id)}
                        title="Delete memo"
                        className="rounded p-1 text-rose-300 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: VIP Executive Appointments */}
        <div className="space-y-4 rounded-2xl border border-amber-400/30 bg-[#14192B] p-5 lg:col-span-6">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <CalendarClock className="h-4 w-4 text-amber-400" />
            <span>VIP Executive Appointments ({office?.appointments.length ?? 0})</span>
          </h3>

          <form onSubmit={handleCreateAppointment} className="space-y-2.5 rounded-xl border border-white/10 bg-[#0E1220] p-3.5">
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                value={apptTitle}
                onChange={(e) => setApptTitle(e.target.value)}
                placeholder="Meeting or briefing title..."
                className="rounded-lg border border-white/15 bg-[#14192B] px-2.5 py-1.5 text-xs text-white placeholder:text-[#8E9AB4] focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={apptCounterparty}
                onChange={(e) => setApptCounterparty(e.target.value)}
                placeholder="VIP Guest / Counterparty"
                className="rounded-lg border border-white/15 bg-[#14192B] px-2.5 py-1.5 text-xs text-white placeholder:text-[#8E9AB4] focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={apptWhen}
                onChange={(e) => setApptWhen(e.target.value)}
                placeholder="Date & Time"
                className="rounded-lg border border-white/15 bg-[#14192B] px-2.5 py-1.5 text-xs text-white placeholder:text-[#8E9AB4] focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={apptLocation}
                onChange={(e) => setApptLocation(e.target.value)}
                placeholder="Location or Suite"
                className="rounded-lg border border-white/15 bg-[#14192B] px-2.5 py-1.5 text-xs text-white placeholder:text-[#8E9AB4] focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={apptNotes}
                onChange={(e) => setApptNotes(e.target.value)}
                placeholder="Agenda or security notes (optional)..."
                className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#14192B] px-2.5 py-1.5 text-xs text-white placeholder:text-[#8E9AB4] focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busyKey === 'create-appt'}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-amber-300 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Schedule</span>
              </button>
            </div>
          </form>

          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {!office?.appointments.length ? (
              <p className="rounded-lg border border-white/10 bg-[#0E1220] p-4 text-center text-xs text-[#94A3B8]">
                No VIP executive meetings scheduled yet.
              </p>
            ) : (
              office.appointments.map((appt) => (
                <div key={appt.id} className="space-y-2 rounded-xl border border-white/10 bg-[#0E1220] p-3.5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-white">{appt.title}</p>
                      <p className="mt-0.5 text-[11px] text-sky-200">
                        {appt.counterparty} · {appt.scheduledFor}
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">{appt.location}</p>
                    </div>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${appointmentStatusClass(appt.status)}`}
                    >
                      {appt.status}
                    </span>
                  </div>
                  {appt.notes && <p className="text-[11px] text-[#CBD5E1]">{appt.notes}</p>}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {APPT_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busyKey === `appt-${appt.id}`}
                        onClick={() => void handleUpdateApptStatus(appt.id, st)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                          appt.status === st
                            ? 'bg-amber-400 font-semibold text-[#09090B]'
                            : 'border border-white/15 bg-[#14192B] text-[#CBD5E1] hover:border-amber-400/50 hover:text-white'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <CorporateGovernancePanel boardToken={boardToken} compactMode />
    </div>
  );
}
