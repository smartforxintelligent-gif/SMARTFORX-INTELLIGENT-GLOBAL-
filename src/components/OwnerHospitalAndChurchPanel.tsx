import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  BedDouble,
  CalendarPlus,
  Church,
  HeartHandshake,
  Hospital,
  Lock,
  Pill,
  Radio,
  RefreshCw,
  Users,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import type {
  ActivityEvent,
  AppRoute,
  ChurchOutreachRecord,
  ChurchPrayerRequest,
  ChurchPrayerStatus,
  ChurchRsvpRecord,
  ChurchServiceCategory,
  ChurchServiceItem,
  HospitalAppointmentRecord,
  HospitalAppointmentStatus,
  HospitalDepartmentRecord,
  HospitalDepartmentStatus,
  WorkspaceTab,
} from '../types';
import AnimatedImage from './AnimatedImage';

interface OwnerHospitalAndChurchPanelProps {
  mode: 'hospital' | 'church';
  boardToken: string;
  refreshSignal?: number;
  onSessionExpired?: () => void;
  onActivityChanged?: () => void;
  onNavigate?: (route: AppRoute, workspaceTab?: WorkspaceTab, industryId?: string) => void;
}

interface HospitalMonitorPayload {
  departments: HospitalDepartmentRecord[];
  appointments: HospitalAppointmentRecord[];
  emergencyAlertActive: boolean;
  stats: {
    departmentsCount: number;
    appointmentsCount: number;
    pendingTriageCount: number;
    totalBeds: number;
    availableBeds: number;
  };
  events: ActivityEvent[];
}

interface ChurchMonitorPayload {
  livestreamLive: boolean;
  services: ChurchServiceItem[];
  rsvps: ChurchRsvpRecord[];
  prayers: ChurchPrayerRequest[];
  outreach: ChurchOutreachRecord[];
  events: ActivityEvent[];
}

const DEPT_STATUSES: HospitalDepartmentStatus[] = ['Operational', 'High Load', 'Critical Diversion'];
const APPT_STATUSES: HospitalAppointmentStatus[] = [
  'Triage Pending',
  'Admitted',
  'In Treatment',
  'Discharged',
];
const PRAYER_STATUSES: ChurchPrayerStatus[] = ['Received', 'Prayed Over', 'Pastoral Follow-Up'];
const SERVICE_CATEGORIES: ChurchServiceCategory[] = [
  'Worship Service',
  'Bible Study',
  'Choir & Praise',
  'Outreach & Charity',
  'Youth & Family',
];

export default function OwnerHospitalAndChurchPanel({
  mode,
  boardToken,
  refreshSignal = 0,
  onSessionExpired,
  onActivityChanged,
  onNavigate,
}: OwnerHospitalAndChurchPanelProps) {
  const [hospitalData, setHospitalData] = useState<HospitalMonitorPayload | null>(null);
  const [churchData, setChurchData] = useState<ChurchMonitorPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // Editable department drafts
  const [deptDrafts, setDeptDrafts] = useState<
    Record<string, { bedsAvailable: number; pharmacyStockPct: number; avgWaitMinutes: number; status: HospitalDepartmentStatus }>
  >({});

  // New church service creator
  const [newTitle, setNewTitle] = useState('');
  const [newDayTime, setNewDayTime] = useState('Fridays · 18:00 EAT');
  const [newLocation, setNewLocation] = useState('Main Sanctuary Hall');
  const [newMinister, setNewMinister] = useState('Senior Pastoral Team');
  const [newCategory, setNewCategory] = useState<ChurchServiceCategory>('Worship Service');
  const [newCapacity, setNewCapacity] = useState<number>(350);
  const [newStreamReady, setNewStreamReady] = useState<boolean>(true);

  // Pastor notes draft per prayer
  const [pastorNotes, setPastorNotes] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    if (!boardToken) return;
    setLoading(true);
    try {
      const endpoint = mode === 'hospital' ? '/api/owner/hospital/monitor' : '/api/owner/church/monitor';
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'err', text: data?.error || 'Could not load owner monitor stream.' });
        return;
      }
      if (mode === 'hospital') {
        const payload = data as HospitalMonitorPayload;
        setHospitalData(payload);
        const nextDrafts: Record<
          string,
          { bedsAvailable: number; pharmacyStockPct: number; avgWaitMinutes: number; status: HospitalDepartmentStatus }
        > = {};
        for (const dept of payload.departments || []) {
          nextDrafts[dept.id] = {
            bedsAvailable: dept.bedsAvailable,
            pharmacyStockPct: dept.pharmacyStockPct,
            avgWaitMinutes: dept.avgWaitMinutes,
            status: dept.status,
          };
        }
        setDeptDrafts(nextDrafts);
      } else {
        const payload = data as ChurchMonitorPayload;
        setChurchData(payload);
        const notesMap: Record<string, string> = {};
        for (const p of payload.prayers || []) {
          notesMap[p.id] = p.pastorNote || '';
        }
        setPastorNotes(notesMap);
      }
    } catch {
      setNotice({ tone: 'err', text: 'Connection error loading backend monitor.' });
    } finally {
      setLoading(false);
    }
  }, [boardToken, mode, onSessionExpired]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshSignal]);

  async function handleRestockAllPharmacies() {
    setBusyKey('hosp-restock');
    setNotice(null);
    try {
      const res = await fetch('/api/owner/systems-control/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ action: 'restock_hospital_pharmacies' }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'err', text: data?.error || 'Could not restock clinical pharmacies.' });
        return;
      }
      setNotice({
        tone: 'ok',
        text: data?.message || 'All Hospital cold-chain pharmacies restocked to 95%+.',
      });
      await loadData();
      onActivityChanged?.();
    } catch {
      setNotice({ tone: 'err', text: 'Failed to restock pharmacies.' });
    } finally {
      setBusyKey(null);
    }
  }

  // Hospital Actions
  async function handleToggleHospitalAlert() {
    if (!hospitalData) return;
    setBusyKey('hosp-alert');
    setNotice(null);
    try {
      const res = await fetch('/api/owner/hospital/alert', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ emergencyAlertActive: !hospitalData.emergencyAlertActive }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'err', text: data?.error || 'Failed to update trauma alert.' });
        return;
      }
      setNotice({
        tone: 'ok',
        text: data.emergencyAlertActive
          ? 'Hospital Emergency Trauma Diversion Alert ACTIVATED across all wards.'
          : 'Hospital Emergency Diversion cleared — wards back on standard protocol.',
      });
      await loadData();
      onActivityChanged?.();
    } catch {
      setNotice({ tone: 'err', text: 'Failed to toggle trauma alert.' });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSaveDepartment(deptId: string) {
    const draft = deptDrafts[deptId];
    if (!draft) return;
    setBusyKey(`dept-${deptId}`);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/hospital/departments/${encodeURIComponent(deptId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify(draft),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'err', text: data?.error || 'Could not save department telemetry.' });
        return;
      }
      setNotice({ tone: 'ok', text: `Updated ward "${data.department?.name || deptId}" capacity & pharmacy.` });
      await loadData();
      onActivityChanged?.();
    } catch {
      setNotice({ tone: 'err', text: 'Failed updating hospital ward.' });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUpdateAppointmentStatus(apptId: string, status: HospitalAppointmentStatus) {
    setBusyKey(`appt-${apptId}`);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/hospital/appointments/${encodeURIComponent(apptId)}`, {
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
      if (!res.ok) {
        setNotice({ tone: 'err', text: data?.error || 'Could not update patient ticket.' });
        return;
      }
      setNotice({ tone: 'ok', text: `Ticket ${data.appointment?.ticketCode} moved to ${status}.` });
      await loadData();
      onActivityChanged?.();
    } catch {
      setNotice({ tone: 'err', text: 'Failed updating triage ticket.' });
    } finally {
      setBusyKey(null);
    }
  }

  // Church Actions
  async function handleToggleLivestream() {
    if (!churchData) return;
    setBusyKey('church-stream');
    setNotice(null);
    try {
      const res = await fetch('/api/owner/church/livestream', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({ livestreamLive: !churchData.livestreamLive }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'err', text: data?.error || 'Could not toggle Sanctuary 5K stream.' });
        return;
      }
      setNotice({
        tone: 'ok',
        text: data.livestreamLive ? 'Sanctuary 5K Livestream is now LIVE globally.' : 'Sanctuary 5K Livestream set to standby.',
      });
      await loadData();
      onActivityChanged?.();
    } catch {
      setNotice({ tone: 'err', text: 'Failed to toggle sanctuary livestream.' });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCreateService(e: FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newDayTime.trim() || !newLocation.trim()) return;
    setBusyKey('church-create');
    setNotice(null);
    try {
      const res = await fetch('/api/owner/church/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          title: newTitle.trim(),
          dayTime: newDayTime.trim(),
          location: newLocation.trim(),
          leadMinister: newMinister.trim() || 'Senior Pastoral Team',
          category: newCategory,
          capacity: newCapacity,
          livestream5kReady: newStreamReady,
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'err', text: data?.error || 'Could not schedule church activity.' });
        return;
      }
      setNotice({ tone: 'ok', text: `Published service "${data.service?.title}" to Church Activities.` });
      setNewTitle('');
      await loadData();
      onActivityChanged?.();
    } catch {
      setNotice({ tone: 'err', text: 'Failed creating church gathering.' });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUpdatePrayer(prayerId: string, status: ChurchPrayerStatus) {
    setBusyKey(`prayer-${prayerId}`);
    setNotice(null);
    try {
      const res = await fetch(`/api/owner/church/prayer/${encodeURIComponent(prayerId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          status,
          pastorNote: pastorNotes[prayerId]?.trim() || undefined,
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: 'err', text: data?.error || 'Could not update prayer status.' });
        return;
      }
      setNotice({ tone: 'ok', text: `Prayer request updated to "${status}".` });
      await loadData();
      onActivityChanged?.();
    } catch {
      setNotice({ tone: 'err', text: 'Failed updating pastoral prayer record.' });
    } finally {
      setBusyKey(null);
    }
  }

  if (mode === 'hospital') {
    return (
      <div className="space-y-6">
        <div className="grid overflow-hidden rounded-2xl border border-rose-400/35 bg-gradient-to-r from-[#14192B] via-[#1B172B] to-[#14192B] lg:grid-cols-12">
          <div className="lg:col-span-4">
            <AnimatedImage
              src={ASSETS.hospitalCenter}
              alt="SMARTFORX Central Hospital Medical Center"
              variant="auroraDrift"
              overlayMode="specular"
              showMotionToggle
              containerClassName="aspect-[16/10] h-full min-h-[170px] w-full"
            >
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1220]/90 via-transparent to-transparent" />
              <span className="absolute bottom-3 left-3 rounded border border-rose-400/45 bg-rose-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-rose-200">
                Clinical Ops &amp; Cold-Chain
              </span>
            </AnimatedImage>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 p-5 lg:col-span-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
                <Hospital className="h-4 w-4" />
                <span>Private Owner Hospital Command &amp; Ward Telemetry</span>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold text-white">
                Hospital Wards, Pharmacy Cold-Chain &amp; Triage Queue
              </h3>
              <p className="mt-1 text-xs text-[#CBD5E1]">
                Adjust ICU bed availability, cold-chain pharmacy percentages, wait times, and emergency trauma diversion live.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('industries')}
                  className="rounded-lg border border-sky-400/35 bg-[#0E1220] px-3 py-2 text-xs font-medium text-sky-200 hover:border-amber-400 hover:text-amber-300"
                >
                  View Public Hospital Page
                </button>
              )}
              <button
                type="button"
                disabled={busyKey === 'hosp-restock' || !hospitalData}
                onClick={handleRestockAllPharmacies}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
              >
                <Pill className="h-3.5 w-3.5" />
                <span>{busyKey === 'hosp-restock' ? 'Restocking...' : 'Restock Pharmacies 95%+'}</span>
              </button>
              <button
                type="button"
                disabled={busyKey === 'hosp-alert' || !hospitalData}
                onClick={handleToggleHospitalAlert}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                  hospitalData?.emergencyAlertActive
                    ? 'bg-red-500 text-white hover:bg-red-400'
                    : 'border border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {hospitalData?.emergencyAlertActive ? 'Clear Trauma Diversion Alert' : 'Activate Trauma Diversion'}
              </button>
              <button
                type="button"
                onClick={() => void loadData()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0E1220] px-3 py-2 text-xs text-white hover:border-sky-400"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Sync
              </button>
            </div>
          </div>
        </div>

        {notice && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs ${
              notice.tone === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-red-500/40 bg-red-500/10 text-red-200'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Stats strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <p className="text-xs text-[#A1A1AA]">Clinical Wards</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
              {hospitalData?.stats.departmentsCount ?? '—'}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <p className="text-xs text-[#A1A1AA]">Beds Available / Total</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
              {hospitalData ? `${hospitalData.stats.availableBeds} / ${hospitalData.stats.totalBeds}` : '—'}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <p className="text-xs text-[#A1A1AA]">Pending Triage Tickets</p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-300 tabular-nums">
              {hospitalData?.stats.pendingTriageCount ?? '—'}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
            <p className="text-xs text-[#A1A1AA]">Trauma Protocol</p>
            <p
              className={`mt-1 font-mono text-lg font-bold ${
                hospitalData?.emergencyAlertActive ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {hospitalData?.emergencyAlertActive ? 'TRAUMA DIVERSION' : 'NORMAL TRIAGE'}
            </p>
          </div>
        </div>

        {/* Editable Departments */}
        <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
            <BedDouble className="h-4 w-4 text-[#D4AF37]" />
            Hospital Ward Controls &amp; Pharmacy Inventory
          </h4>
          <div className="grid gap-4 lg:grid-cols-2">
            {(hospitalData?.departments || []).map((dept) => {
              const draft = deptDrafts[dept.id] || {
                bedsAvailable: dept.bedsAvailable,
                pharmacyStockPct: dept.pharmacyStockPct,
                avgWaitMinutes: dept.avgWaitMinutes,
                status: dept.status,
              };
              const bedPct = dept.bedsTotal > 0 ? Math.min(100, Math.round((draft.bedsAvailable / dept.bedsTotal) * 100)) : 0;
              return (
                <div key={dept.id} className="rounded-xl border border-sky-400/20 bg-[#0E1220] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-white">{dept.name}</p>
                      <p className="text-xs text-[#CBD5E1]">
                        {dept.wingCode} · Lead: {dept.leadDoctor} · Total Beds: {dept.bedsTotal}
                      </p>
                    </div>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDeptDrafts((prev) => ({
                          ...prev,
                          [dept.id]: { ...draft, status: e.target.value as HospitalDepartmentStatus },
                        }))
                      }
                      className="rounded-md border border-white/15 bg-[#14192B] px-2.5 py-1 text-xs text-white"
                    >
                      {DEPT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-[10px]">
                    <div>
                      <div className="flex justify-between text-sky-200">
                        <span>Open Beds Ratio</span>
                        <span className="font-mono font-semibold">{bedPct}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="h-full bg-sky-400 transition-all" style={{ width: `${bedPct}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-emerald-200">
                        <span>Pharmacy Stock</span>
                        <span className="font-mono font-semibold">{draft.pharmacyStockPct}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="h-full bg-emerald-400 transition-all" style={{ width: `${Math.min(100, draft.pharmacyStockPct)}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-xs">
                    <div>
                      <label className="text-[#71717A]">Beds Open</label>
                      <input
                        type="number"
                        min={0}
                        max={dept.bedsTotal}
                        value={draft.bedsAvailable}
                        onChange={(e) =>
                          setDeptDrafts((prev) => ({
                            ...prev,
                            [dept.id]: { ...draft, bedsAvailable: Number(e.target.value) || 0 },
                          }))
                        }
                        className="mt-1 w-full rounded border border-white/15 bg-[#111114] px-2 py-1 text-[#FAFAFA] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1 text-[#71717A]">
                        <Pill className="h-3 w-3" />
                        Pharmacy %
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draft.pharmacyStockPct}
                        onChange={(e) =>
                          setDeptDrafts((prev) => ({
                            ...prev,
                            [dept.id]: { ...draft, pharmacyStockPct: Number(e.target.value) || 0 },
                          }))
                        }
                        className="mt-1 w-full rounded border border-white/15 bg-[#111114] px-2 py-1 text-[#FAFAFA] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[#71717A]">Wait (min)</label>
                      <input
                        type="number"
                        min={1}
                        max={240}
                        value={draft.avgWaitMinutes}
                        onChange={(e) =>
                          setDeptDrafts((prev) => ({
                            ...prev,
                            [dept.id]: { ...draft, avgWaitMinutes: Number(e.target.value) || 1 },
                          }))
                        }
                        className="mt-1 w-full rounded border border-white/15 bg-[#111114] px-2 py-1 text-[#FAFAFA] tabular-nums"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busyKey === `dept-${dept.id}`}
                    onClick={() => void handleSaveDepartment(dept.id)}
                    className="w-full rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                  >
                    {busyKey === `dept-${dept.id}` ? 'Saving Ward...' : 'Save Ward Telemetry'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Patient Appointments Queue */}
        <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
            <Activity className="h-4 w-4 text-[#D4AF37]" />
            Hospital Patient Triage &amp; Admissions Queue ({hospitalData?.appointments.length ?? 0})
          </h4>
          {!hospitalData?.appointments.length ? (
            <p className="text-xs text-[#71717A]">
              No patient intake tickets yet. Bookings submitted from the Hospital Intake section appear here immediately.
            </p>
          ) : (
            <div className="space-y-3">
              {hospitalData.appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#09090B] p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#D4AF37]">{appt.ticketCode}</span>
                      <span className="font-semibold text-[#FAFAFA]">{appt.patientName}</span>
                      <span className="text-[#71717A]">{appt.contactMasked}</span>
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                          appt.urgency === 'Emergency'
                            ? 'bg-red-500/20 text-red-300'
                            : appt.urgency === 'Priority'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-white/10 text-[#A1A1AA]'
                        }`}
                      >
                        {appt.urgency}
                      </span>
                    </div>
                    <p className="text-xs text-[#A1A1AA]">
                      Ward: {appt.departmentName} {appt.notes ? `· ${appt.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {APPT_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busyKey === `appt-${appt.id}`}
                        onClick={() => void handleUpdateAppointmentStatus(appt.id, st)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                          appt.status === st
                            ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                            : 'border border-white/10 bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // CHURCH OWNER CONSOLE
  return (
    <div className="space-y-6">
      <div className="grid overflow-hidden rounded-2xl border border-violet-400/35 bg-gradient-to-r from-[#14192B] via-[#1C1838] to-[#14192B] lg:grid-cols-12">
        <div className="lg:col-span-4">
          <AnimatedImage
            src={ASSETS.churchSanctuary}
            alt="SMARTFORX Global Sanctuary Worship Hall"
            variant="auroraDrift"
            overlayMode="specular"
            showMotionToggle
            containerClassName="aspect-[16/10] h-full min-h-[170px] w-full"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1220]/90 via-transparent to-transparent" />
            <span className="absolute bottom-3 left-3 rounded border border-violet-400/45 bg-violet-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-violet-200">
              Sanctuary 5K · {churchData?.livestreamLive ? 'ON AIR' : 'STANDBY'}
            </span>
          </AnimatedImage>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 lg:col-span-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
              <Church className="h-4 w-4" />
              <span>Private Owner Church &amp; Pastoral Command</span>
            </div>
            <h3 className="mt-1 font-display text-xl font-bold text-white">
              Sanctuary Services, Confidential Prayers, RSVPs &amp; Outreach
            </h3>
            <p className="mt-1 text-xs text-[#CBD5E1]">
              Broadcast 5K worship streams, publish outreach gatherings, coordinate volunteer teams, and shepherd private prayer intentions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('church-activities')}
                className="rounded-lg border border-sky-400/35 bg-[#0E1220] px-3 py-2 text-xs font-medium text-sky-200 hover:border-amber-400 hover:text-amber-300"
              >
                Open Public Church Page
              </button>
            )}
            <button
              type="button"
              disabled={busyKey === 'church-stream' || !churchData}
              onClick={handleToggleLivestream}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                churchData?.livestreamLive
                  ? 'bg-red-500 text-white hover:bg-red-400'
                  : 'bg-gradient-to-r from-[#E0B83E] to-[#D4AF37] text-[#09090B] hover:brightness-110'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              {churchData?.livestreamLive ? 'End 5K Livestream' : 'Go Live: Sanctuary 5K'}
            </button>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0E1220] px-3 py-2 text-xs text-white hover:border-sky-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Sync
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs ${
            notice.tone === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Schedule New Service */}
      <form onSubmit={handleCreateService} className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-4">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
          <CalendarPlus className="h-4 w-4 text-[#D4AF37]" />
          Publish New Sanctuary Gathering or Outreach Event
        </h4>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Service or Mission Title"
            className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
          />
          <input
            type="text"
            required
            value={newDayTime}
            onChange={(e) => setNewDayTime(e.target.value)}
            placeholder="Day & Time (e.g. Sundays 09:00 EAT)"
            className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
          />
          <input
            type="text"
            required
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
            placeholder="Location / Hall"
            className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
          />
          <input
            type="text"
            value={newMinister}
            onChange={(e) => setNewMinister(e.target.value)}
            placeholder="Lead Minister"
            className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as ChurchServiceCategory)}
            className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
          >
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={10}
              max={5000}
              value={newCapacity}
              onChange={(e) => setNewCapacity(Number(e.target.value) || 200)}
              className="w-24 rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 text-xs text-[#FAFAFA] tabular-nums"
              title="Capacity"
            />
            <label className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
              <input
                type="checkbox"
                checked={newStreamReady}
                onChange={(e) => setNewStreamReady(e.target.checked)}
                className="accent-[#D4AF37]"
              />
              5K Stream
            </label>
            <button
              type="submit"
              disabled={busyKey === 'church-create'}
              className="ml-auto rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
            >
              Publish
            </button>
          </div>
        </div>
      </form>

      {/* Confidential Prayer Queue */}
      <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
          <HeartHandshake className="h-4 w-4 text-[#D4AF37]" />
          Pastoral Prayer Altar Queue ({churchData?.prayers.length ?? 0})
        </h4>
        {!churchData?.prayers.length ? (
          <p className="text-xs text-[#71717A]">No prayer intentions logged yet.</p>
        ) : (
          <div className="space-y-3">
            {churchData.prayers.map((prayer) => (
              <div key={prayer.id} className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#FAFAFA]">{prayer.requesterName}</span>
                    <span className="text-[#D4AF37]">{prayer.category}</span>
                    {prayer.confidential && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#D4AF37]/15 px-2 py-0.5 text-[11px] font-medium text-[#D4AF37]">
                        <Lock className="h-3 w-3" />
                        Confidential
                      </span>
                    )}
                  </div>
                  <span className="text-[#71717A]">{new Date(prayer.createdAt).toLocaleString()}</span>
                </div>

                <p className="text-xs leading-relaxed text-[#D4D4D8]">{prayer.message}</p>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={pastorNotes[prayer.id] ?? ''}
                    onChange={(e) => setPastorNotes((prev) => ({ ...prev, [prayer.id]: e.target.value }))}
                    placeholder="Private pastoral note..."
                    className="min-w-[220px] flex-1 rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                  {PRAYER_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={busyKey === `prayer-${prayer.id}`}
                      onClick={() => void handleUpdatePrayer(prayer.id, st)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                        prayer.status === st
                          ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                          : 'border border-white/10 bg-[#111114] text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RSVPs + Outreach Roster */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-3">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
            <Church className="h-4 w-4 text-[#D4AF37]" />
            Recent Seat Reservations ({churchData?.rsvps.length ?? 0})
          </h4>
          {!churchData?.rsvps.length ? (
            <p className="text-xs text-[#71717A]">No service RSVPs recorded yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {churchData.rsvps.map((r) => (
                <div key={r.id} className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#FAFAFA]">{r.attendeeName}</span>
                    <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                      {r.seats} seat{r.seats > 1 ? 's' : ''}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#A1A1AA]">
                    {r.serviceTitle} · {r.contactMasked}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-3">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
            <Users className="h-4 w-4 text-[#D4AF37]" />
            Ministry &amp; Charity Volunteers ({churchData?.outreach.length ?? 0})
          </h4>
          {!churchData?.outreach.length ? (
            <p className="text-xs text-[#71717A]">No outreach volunteers registered yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {churchData.outreach.map((v) => (
                <div key={v.id} className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#FAFAFA]">{v.volunteerName}</span>
                    <span className="text-emerald-400">{v.availability}</span>
                  </div>
                  <p className="mt-0.5 text-[#A1A1AA]">
                    {v.ministryTeam} · {v.contactMasked}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
