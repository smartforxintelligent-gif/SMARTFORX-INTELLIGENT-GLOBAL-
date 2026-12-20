import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Calendar,
  CheckCircle2,
  Church,
  HeartHandshake,
  Lock,
  Pause,
  Play,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS } from '../data/smartforxData';
import type {
  AppRoute,
  ChurchOverviewResponse,
  ChurchPrayerRequest,
  ChurchServiceCategory,
  ChurchServiceItem,
  WorkspaceTab,
} from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { fetchWithOfflineCache, postWithOfflineQueue } from '../utils/offlineEngine';
import { useSiteContent } from '../utils/siteContentConfig';
import AnimatedImage from './AnimatedImage';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';

interface ChurchActivitiesViewProps {
  onNavigate?: (route: AppRoute, workspaceTab?: WorkspaceTab, industryId?: string) => void;
  boardToken?: string | null;
}

const SERVICE_CATEGORIES: Array<'All' | ChurchServiceCategory> = [
  'All',
  'Worship Service',
  'Bible Study',
  'Choir & Praise',
  'Outreach & Charity',
  'Youth & Family',
];

const PRAYER_CATEGORIES: ChurchPrayerRequest['category'][] = [
  'Healing & Hospital',
  'Family & Peace',
  'Thanksgiving',
  'Guidance & Provision',
  'Private Pastoral Care',
];

const MINISTRY_TEAMS = [
  'Sanctuary Choir & Worship',
  'Hospital Visitation & Care',
  'Community Outreach & Pantry',
  'Sanctuary 5K Media & Livestream',
  'Youth & Family Fellowship',
  'Ushering & Hospitality',
];

export default function ChurchActivitiesView({ onNavigate, boardToken }: ChurchActivitiesViewProps) {
  const siteContent = useSiteContent();
  const [overview, setOverview] = useState<ChurchOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<'All' | ChurchServiceCategory>('All');
  const [statusNotice, setStatusNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // Active RSVP service modal/drawer
  const [activeRsvpService, setActiveRsvpService] = useState<ChurchServiceItem | null>(null);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpContact, setRsvpContact] = useState('');
  const [rsvpSeats, setRsvpSeats] = useState<number>(2);
  const [rsvpNotes, setRsvpNotes] = useState('');
  const [submittingRsvp, setSubmittingRsvp] = useState(false);

  // Prayer Request form
  const [prayerName, setPrayerName] = useState('');
  const [prayerCategory, setPrayerCategory] =
    useState<ChurchPrayerRequest['category']>('Healing & Hospital');
  const [prayerMessage, setPrayerMessage] = useState('');
  const [prayerConfidential, setPrayerConfidential] = useState(true);
  const [submittingPrayer, setSubmittingPrayer] = useState(false);

  // Outreach Volunteer form
  const [volunteerName, setVolunteerName] = useState('');
  const [volunteerContact, setVolunteerContact] = useState('');
  const [volunteerTeam, setVolunteerTeam] = useState(MINISTRY_TEAMS[0]);
  const [volunteerAvailability, setVolunteerAvailability] = useState('Sundays 07:30–13:00');
  const [submittingVolunteer, setSubmittingVolunteer] = useState(false);

  // Interactive Sanctuary Stage & Prayer Fellowship Stand counter
  const [stageIndex, setStageIndex] = useState(0);
  const [fellowshipStandCount, setFellowshipStandCount] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem('sfx_church_prayer_stand');
      return saved ? Number(saved) || 148 : 148;
    } catch {
      return 148;
    }
  });
  const [hasStoodInPrayer, setHasStoodInPrayer] = useState(false);

  // Sanctuary Choir Ambient Harmonium Organ Chord Preview
  const [choirTonePlaying, setChoirTonePlaying] = useState(false);
  const choirAudioCtxRef = useRef<AudioContext | null>(null);
  const choirChordIntervalRef = useRef<number | null>(null);

  const stopChoirHarmonium = useCallback(() => {
    if (choirChordIntervalRef.current !== null) {
      window.clearInterval(choirChordIntervalRef.current);
      choirChordIntervalRef.current = null;
    }
    if (choirAudioCtxRef.current) {
      choirAudioCtxRef.current.close().catch(() => {});
      choirAudioCtxRef.current = null;
    }
    setChoirTonePlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      stopChoirHarmonium();
    };
  }, [stopChoirHarmonium]);

  const toggleChoirHarmonium = () => {
    if (choirTonePlaying) {
      stopChoirHarmonium();
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      choirAudioCtxRef.current = ctx;

      const playWarmChord = (freqs: number[]) => {
        const now = ctx.currentTime;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.001, now);
        master.gain.exponentialRampToValueAtTime(0.08, now + 0.55);
        master.gain.exponentialRampToValueAtTime(0.001, now + 3.4);
        master.connect(ctx.destination);

        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(f, now);
          osc.connect(master);
          osc.start(now);
          osc.stop(now + 3.5);
        });
      };

      const progression = [
        [261.63, 329.63, 392.0, 523.25], // C major sanctuary triad
        [220.0, 261.63, 329.63, 440.0], // Am contemplative chord
        [174.61, 261.63, 349.23, 440.0], // F major warm praise
        [196.0, 293.66, 392.0, 493.88], // G major resolve
      ];
      let step = 0;
      playWarmChord(progression[0]);
      choirChordIntervalRef.current = window.setInterval(() => {
        step = (step + 1) % progression.length;
        playWarmChord(progression[step]);
      }, 3600);
      setChoirTonePlaying(true);
    } catch {
      stopChoirHarmonium();
    }
  };

  const SANCTUARY_STAGE_VISUALS = useMemo(
    () => [
      {
        label: 'Main Sanctuary Hall',
        caption: 'Simultaneous 5K Worship, Mid-Week Study & Sanctuary Fellowship',
        src: ASSETS.churchSanctuary,
        variant: 'auroraDrift' as const,
        overlay: 'meridianArc' as const,
      },
      {
        label: 'Choir & Organ Praise',
        caption: 'Golden sanctuary choir acoustic robes & grand piano worship ensemble',
        src: ASSETS.churchChoirSanctuary,
        variant: 'prismBreathe' as const,
        overlay: 'specular' as const,
      },
      {
        label: '5K Global Broadcast Desk',
        caption: 'Sanctuary sermon feed encrypted & synced to 14 streaming & TV platforms',
        src: ASSETS.broadcastStudioStage,
        variant: 'orbitPulse' as const,
        overlay: 'opticScan' as const,
      },
      {
        label: 'Outreach & Charity Care',
        caption: 'Hospital bedside visitation teams & food pantry humanitarian dispatch',
        src: ASSETS.churchOutreachCompassion,
        variant: 'horizonSweep' as const,
        overlay: 'quantumMesh' as const,
      },
      {
        label: 'Tactile Sanctuary Control Desk',
        caption: 'Holographic lyrics, multi-language captioning & sanctuary lighting console',
        src: ASSETS.tactileHoloWorkstation,
        variant: 'prismBreathe' as const,
        overlay: 'telemetryGrid' as const,
      },
      {
        label: 'Global Orbital 5K Uplink Pod',
        caption: 'Autonomous international fellowship satellite relay linking Nairobi HQ to 195 nations',
        src: ASSETS.aerospaceDroneDepot,
        variant: 'orbitPulse' as const,
        overlay: 'meridianArc' as const,
      },
    ],
    [],
  );

  const handleStandInPrayer = () => {
    const next = hasStoodInPrayer ? fellowshipStandCount : fellowshipStandCount + 1;
    setFellowshipStandCount(next);
    setHasStoodInPrayer(true);
    try {
      window.localStorage.setItem('sfx_church_prayer_stand', String(next));
    } catch {
      // ignore storage quota errors
    }
    setStatusNotice({
      tone: 'ok',
      text: `Thank you for standing together in prayer with ${next.toLocaleString()} Sanctuary fellowship believers today.`,
    });
  };

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await fetchWithOfflineCache<ChurchOverviewResponse>(
        '/api/church/overview',
        'church-overview',
      );
      setOverview(data);
    } catch {
      // Non-fatal fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const filteredServices = useMemo(() => {
    const list = overview?.services ?? [];
    if (selectedCategory === 'All') return list;
    return list.filter((s) => s.category === selectedCategory);
  }, [overview, selectedCategory]);

  async function handleRsvpSubmit(e: FormEvent) {
    e.preventDefault();
    if (!activeRsvpService || !rsvpName.trim() || !rsvpContact.trim()) return;
    setSubmittingRsvp(true);
    setStatusNotice(null);
    try {
      const result = await postWithOfflineQueue({
        url: '/api/church/rsvp',
        headers: {
          'Content-Type': 'application/json',
          ...getOperatorHeaders(),
        },
        label: `Church RSVP: ${activeRsvpService.title}`,
        body: {
          serviceId: activeRsvpService.id,
          attendeeName: rsvpName.trim(),
          contact: rsvpContact.trim(),
          seats: rsvpSeats,
          notes: rsvpNotes.trim() || undefined,
        },
      });
      setStatusNotice({
        tone: 'ok',
        text: result.queuedOffline
          ? `Offline Mode: Saved reservation for "${activeRsvpService.title}" in Outbox — will auto-sync when online.`
          : `Reserved ${rsvpSeats} seat${rsvpSeats > 1 ? 's' : ''} for "${activeRsvpService.title}". Logged to Sanctuary & Owner Console.`,
      });
      setRsvpName('');
      setRsvpContact('');
      setRsvpNotes('');
      setRsvpSeats(2);
      setActiveRsvpService(null);
      if (!result.queuedOffline) await loadOverview();
    } catch (err) {
      setStatusNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Could not reserve service seats.' });
    } finally {
      setSubmittingRsvp(false);
    }
  }

  async function handlePrayerSubmit(e: FormEvent) {
    e.preventDefault();
    if (!prayerMessage.trim()) return;
    setSubmittingPrayer(true);
    setStatusNotice(null);
    try {
      const result = await postWithOfflineQueue({
        url: '/api/church/prayer',
        headers: {
          'Content-Type': 'application/json',
          ...getOperatorHeaders(),
        },
        label: 'Confidential Church Prayer Request',
        body: {
          requesterName: prayerName.trim() || 'Anonymous Member',
          category: prayerCategory,
          message: prayerMessage.trim(),
          confidential: prayerConfidential,
        },
      });
      setStatusNotice({
        tone: 'ok',
        text: result.queuedOffline
          ? 'Offline Mode: Prayer request sealed locally and queued for automatic pastoral delivery once online.'
          : prayerConfidential
            ? 'Confidential prayer request sealed and routed directly to Private Pastoral Care.'
            : 'Prayer request received by the Sanctuary Pastoral Ministry.',
      });
      setPrayerName('');
      setPrayerMessage('');
      if (!result.queuedOffline) await loadOverview();
    } catch (err) {
      setStatusNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Could not submit prayer request.' });
    } finally {
      setSubmittingPrayer(false);
    }
  }

  async function handleVolunteerSubmit(e: FormEvent) {
    e.preventDefault();
    if (!volunteerName.trim() || !volunteerContact.trim()) return;
    setSubmittingVolunteer(true);
    setStatusNotice(null);
    try {
      const result = await postWithOfflineQueue({
        url: '/api/church/outreach/join',
        headers: {
          'Content-Type': 'application/json',
          ...getOperatorHeaders(),
        },
        label: `Church Ministry Volunteer: ${volunteerName.trim()}`,
        body: {
          volunteerName: volunteerName.trim(),
          contact: volunteerContact.trim(),
          ministryTeam: volunteerTeam,
          availability: volunteerAvailability.trim() || 'Flexible',
        },
      });
      setStatusNotice({
        tone: 'ok',
        text: result.queuedOffline
          ? `Offline Mode: Volunteer registration for ${volunteerTeam} saved locally and queued for sync.`
          : `Welcome ${volunteerName.trim()} to ${volunteerTeam}. Your ministry schedule is active.`,
      });
      setVolunteerName('');
      setVolunteerContact('');
      if (!result.queuedOffline) await loadOverview();
    } catch (err) {
      setStatusNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Could not register volunteer.' });
    } finally {
      setSubmittingVolunteer(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-12 px-6 py-12">
      {/* Sanctuary Hero */}
      <section className="grid items-center gap-10 rounded-3xl border border-white/[0.1] bg-[#080A11]/82 p-7 shadow-[0_32px_90px_-28px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl lg:grid-cols-12 lg:p-10">
        <div className="space-y-5 lg:col-span-6">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
            <Church className="h-3.5 w-3.5" />
            <span>{overview?.churchName || 'SMARTFORX Global Sanctuary & Fellowship'}</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.025em] leading-[1.08] text-[#FAFAFA] sm:text-4xl lg:text-5xl">
            {siteContent.churchTitle}
          </h1>
          <p className="text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            {siteContent.churchSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {overview?.livestreamLive ? (
              <button
                type="button"
                onClick={() => onNavigate?.('broadcast')}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#06070B] shadow-[0_10px_28px_-10px_rgba(212,175,55,0.65)] transition-all hover:bg-[#E5C65C]"
              >
                <Radio className="h-4 w-4" />
                Sanctuary 5K Livestream ON AIR — Watch Studio
              </button>
            ) : (
              <button
                type="button"
                onClick={() => document.getElementById('church-services-grid')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#06070B] shadow-[0_10px_28px_-10px_rgba(212,175,55,0.65)] transition-all hover:bg-[#E5C65C]"
              >
                <Calendar className="h-4 w-4" />
                Reserve Service Seats
              </button>
            )}

            <button
              type="button"
              onClick={() => document.getElementById('church-prayer-card')?.scrollIntoView({ behavior: 'smooth' })}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.03] px-4 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#FCD34D]"
            >
              <HeartHandshake className="h-4 w-4 text-[#D4AF37]" />
              Submit Prayer Request
            </button>

            <button
              type="button"
              onClick={toggleChoirHarmonium}
              className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-medium transition-colors ${
                choirTonePlaying
                  ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#FCD34D]'
                  : 'border-white/[0.1] bg-transparent text-[#CBD5E1] hover:border-[#D4AF37]/45 hover:text-white'
              }`}
            >
              {choirTonePlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 text-[#D4AF37]" />}
              <span>{choirTonePlaying ? 'Stop Sanctuary Organ' : 'Play Sanctuary Harmonium'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-white/[0.08] pt-4 text-[11px] text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Sanctuary Pastoral Encryption Active</span>
            </span>
            <span>
              AES-256 Confidential Prayer Altar · SHA-256 Seat RSVP Receipts · Zero-Trust Ledger
            </span>
          </div>
        </div>

        <div className="space-y-3 lg:col-span-6">
          {(() => {
            const activeStage = SANCTUARY_STAGE_VISUALS[stageIndex] ?? SANCTUARY_STAGE_VISUALS[0];
            return (
              <>
                <AnimatedImage
                  src={activeStage.src}
                  alt={activeStage.label}
                  variant={activeStage.variant}
                  overlayMode={activeStage.overlay}
                  showMotionToggle
                  containerClassName="aspect-[16/10] rounded-2xl border border-white/[0.1] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.88)]"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070B]/92 via-transparent to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 p-4">
                    <div>
                      <p className="text-xs font-semibold text-[#D4AF37]">{activeStage.label}</p>
                      <p className="text-xs text-[#D4D4D8]">{activeStage.caption}</p>
                    </div>
                    <span
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        overview?.livestreamLive
                          ? 'border-red-500/50 bg-red-500/20 text-red-200'
                          : 'border-white/15 bg-[#09090B]/80 text-[#A1A1AA]'
                      }`}
                    >
                      {overview?.livestreamLive ? 'LIVE 5K ON AIR' : 'SANCTUARY SCHEDULE'}
                    </span>
                  </div>
                </AnimatedImage>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SANCTUARY_STAGE_VISUALS.map((stage, idx) => (
                    <button
                      key={stage.label}
                      type="button"
                      onClick={() => setStageIndex(idx)}
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        stageIndex === idx
                          ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]'
                          : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      <p className="truncate text-[11px] font-semibold">{stage.label}</p>
                    </button>
                  ))}
                </div>
              </>
            );
          })()}
        </div>
      </section>

      {/* Live Fellowship KPI Bar */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
          <p className="text-xs text-[#A1A1AA]">Active Gatherings</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {overview?.stats.servicesCount ?? '—'}
          </p>
          <p className="mt-1 text-xs text-[#71717A]">Worship, Choir, Bible Study &amp; Youth</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
          <p className="text-xs text-[#A1A1AA]">Seats Reserved</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
            {overview?.stats.totalRsvps ?? '—'}
          </p>
          <p className="mt-1 text-xs text-[#71717A]">Confirmed congregation attendance</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[#A1A1AA]">United Prayer Stand</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
              {fellowshipStandCount.toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            onClick={handleStandInPrayer}
            className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2.5 py-1 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors"
          >
            <HeartHandshake className="h-3.5 w-3.5" />
            {hasStoodInPrayer ? 'Standing in Prayer' : 'Stand in Prayer +1'}
          </button>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
          <p className="text-xs text-[#A1A1AA]">Outreach Volunteers</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
            {overview?.stats.outreachVolunteersCount ?? '—'}
          </p>
          <p className="mt-1 text-xs text-[#71717A]">Serving hospitals, food pantry &amp; choir</p>
        </div>
      </section>

      {statusNotice && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-5 py-3.5 text-sm ${
            statusNotice.tone === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-xs text-current/70 hover:text-current"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Services & Fellowships Grid */}
      <section id="church-services-grid" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">Weekly Fellowship Schedule</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
              Sanctuary Services, Bible Study &amp; Charity Missions
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SERVICE_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === category
                    ? 'bg-[#D4AF37] text-[#09090B]'
                    : 'border border-white/10 bg-[#111114] text-[#A1A1AA] hover:border-[#D4AF37]/50 hover:text-[#FAFAFA]'
                }`}
              >
                {category}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111114] px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
              title="Refresh schedule"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((service, idx) => {
            const pct = Math.min(100, Math.round((service.rsvpCount / Math.max(1, service.capacity)) * 100));
            const seatsRemaining = Math.max(0, service.capacity - service.rsvpCount);
            const cardImage =
              service.category === 'Choir & Praise'
                ? ASSETS.churchChoirSanctuary
                : service.category === 'Outreach & Charity'
                  ? ASSETS.churchOutreachCompassion
                  : service.livestream5kReady
                    ? ASSETS.broadcastStudioStage
                    : ASSETS.churchSanctuary;
            return (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.3, delay: Math.min(idx * 0.05, 0.25) }}
                whileHover={{ y: -3 }}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#111114] transition-colors hover:border-[#D4AF37]/45"
              >
                <div>
                  <AnimatedImage
                    src={cardImage}
                    alt={`${service.title} sanctuary wing`}
                    loading="lazy"
                    variant={service.livestream5kReady ? 'orbitPulse' : 'horizonSweep'}
                    overlayMode="specular"
                    containerClassName="aspect-[16/8] w-full border-b border-white/10"
                  />
                  <div className="p-6 pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#D4AF37]">{service.category}</span>
                      {service.livestream5kReady && (
                        <span className="text-[11px] font-medium text-emerald-400">5K Stream Ready</span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-[#FAFAFA]">{service.title}</h3>
                    <p className="mt-1 text-xs font-medium text-[#D4D4D8]">{service.dayTime}</p>
                    <p className="mt-2 text-xs text-[#A1A1AA]">
                      {service.location} · Led by {service.leadMinister}
                    </p>
                  </div>
                </div>

                <div className="m-6 mt-5 space-y-3 border-t border-white/10 pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#A1A1AA]">Sanctuary Seating</span>
                    <span className="font-mono font-semibold text-[#FAFAFA] tabular-nums">
                      {service.rsvpCount} / {service.capacity} ({seatsRemaining} open)
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-[#D4AF37]" style={{ width: `${pct}%` }} />
                  </div>
                  <button
                    type="button"
                    disabled={seatsRemaining === 0}
                    onClick={() => setActiveRsvpService(service)}
                    className="w-full rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
                  >
                    {seatsRemaining === 0 ? 'Sanctuary Full' : 'Reserve Seats'}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Inline RSVP Box */}
        {activeRsvpService && (
          <form
            onSubmit={handleRsvpSubmit}
            className="rounded-xl border border-[#D4AF37]/50 bg-[#111114] p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <p className="text-xs font-medium text-[#D4AF37]">Seat Reservation</p>
                <h3 className="font-display text-lg font-bold text-[#FAFAFA]">
                  {activeRsvpService.title} · {activeRsvpService.dayTime}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveRsvpService(null)}
                className="rounded-lg border border-white/15 px-3 py-1 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
              >
                Cancel
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="rsvp-name" className="block text-xs font-medium text-[#A1A1AA]">
                  Full Name
                </label>
                <input
                  id="rsvp-name"
                  type="text"
                  required
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="e.g. Grace Wanjiku"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="rsvp-contact" className="block text-xs font-medium text-[#A1A1AA]">
                  Phone or Email
                </label>
                <input
                  id="rsvp-contact"
                  type="text"
                  required
                  value={rsvpContact}
                  onChange={(e) => setRsvpContact(e.target.value)}
                  placeholder="+254 7XX XXX XXX or email"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="rsvp-seats" className="block text-xs font-medium text-[#A1A1AA]">
                  Number of Seats
                </label>
                <input
                  id="rsvp-seats"
                  type="number"
                  min={1}
                  max={25}
                  value={rsvpSeats}
                  onChange={(e) => setRsvpSeats(Math.max(1, Math.min(25, Number(e.target.value) || 1)))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rsvp-notes" className="block text-xs font-medium text-[#A1A1AA]">
                Accessibility, Choir Guest or Special Note (Optional)
              </label>
              <input
                id="rsvp-notes"
                type="text"
                value={rsvpNotes}
                onChange={(e) => setRsvpNotes(e.target.value)}
                placeholder="Wheelchair space, family seating, children ministry..."
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingRsvp}
                className="rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
              >
                {submittingRsvp ? 'Confirming Seats...' : 'Confirm Sanctuary Reservation'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Prayer Request + Outreach Volunteer Dual Forms */}
      <section className="grid gap-8 lg:grid-cols-2">
        {/* Prayer Intake */}
        <form
          id="church-prayer-card"
          onSubmit={handlePrayerSubmit}
          className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-7 space-y-5"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
              <Sparkles className="h-4 w-4" />
              <span>Pastoral Prayer Altar</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">Submit a Prayer Request</h2>
            <p className="text-xs leading-relaxed text-[#A1A1AA]">
              Share a healing intention (including hospital patients), thanksgiving, or family request. Confidential requests remain encrypted and visible only inside the Founder’s Private Owner Live Activity console.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prayer-name" className="block text-xs font-medium text-[#A1A1AA]">
                  Your Name (Optional)
                </label>
                <input
                  id="prayer-name"
                  type="text"
                  value={prayerName}
                  onChange={(e) => setPrayerName(e.target.value)}
                  placeholder="Optional or Anonymous"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prayer-cat" className="block text-xs font-medium text-[#A1A1AA]">
                  Prayer Focus
                </label>
                <select
                  id="prayer-cat"
                  value={prayerCategory}
                  onChange={(e) => setPrayerCategory(e.target.value as ChurchPrayerRequest['category'])}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {PRAYER_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="prayer-msg" className="block text-xs font-medium text-[#A1A1AA]">
                Prayer Request Message
              </label>
              <textarea
                id="prayer-msg"
                rows={4}
                required
                value={prayerMessage}
                onChange={(e) => setPrayerMessage(e.target.value)}
                placeholder="Write your prayer request or healing petition..."
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs text-[#D4D4D8] cursor-pointer">
              <input
                type="checkbox"
                checked={prayerConfidential}
                onChange={(e) => setPrayerConfidential(e.target.checked)}
                className="mt-0.5 accent-[#D4AF37]"
              />
              <span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#FAFAFA]">
                  <Lock className="h-3 w-3 text-[#D4AF37]" />
                  Keep Strictly Confidential (Pastoral &amp; Founder Eyes Only)
                </span>
                <span className="mt-0.5 block text-[#71717A]">
                  Hidden from public rosters; monitored exclusively in Private Owner Live Activity.
                </span>
              </span>
            </label>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400" />
              <span>
                Pastoral Safety Guarantee: Private petitions stay encrypted and never leave the sanctuary console.
              </span>
            </div>
            <button
              type="submit"
              disabled={submittingPrayer}
              className="w-full rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
            >
              {submittingPrayer ? 'Sending to Sanctuary...' : 'Send Prayer Request'}
            </button>
          </div>
        </form>

        {/* Ministry & Hospital Charity Outreach */}
        <form
          onSubmit={handleVolunteerSubmit}
          className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-7 space-y-5"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
              <Users className="h-4 w-4" />
              <span>Ministry &amp; Compassion Outreach</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">Join a Ministry &amp; Charity Team</h2>
            <p className="text-xs leading-relaxed text-[#A1A1AA]">
              Volunteer for sanctuary worship, 5K media broadcasting, charity pantry packing, or hospital patient bedside companionship across our partner medical centers.
            </p>

            <div>
              <label htmlFor="vol-name" className="block text-xs font-medium text-[#A1A1AA]">
                Volunteer Full Name
              </label>
              <input
                id="vol-name"
                type="text"
                required
                value={volunteerName}
                onChange={(e) => setVolunteerName(e.target.value)}
                placeholder="e.g. Samuel Kiprop"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="vol-contact" className="block text-xs font-medium text-[#A1A1AA]">
                Phone Number or Email
              </label>
              <input
                id="vol-contact"
                type="text"
                required
                value={volunteerContact}
                onChange={(e) => setVolunteerContact(e.target.value)}
                placeholder="+254 7XX XXX XXX"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="vol-team" className="block text-xs font-medium text-[#A1A1AA]">
                  Ministry Department
                </label>
                <select
                  id="vol-team"
                  value={volunteerTeam}
                  onChange={(e) => setVolunteerTeam(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {MINISTRY_TEAMS.map((team) => (
                    <option key={team} value={team}>
                      {team}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="vol-avail" className="block text-xs font-medium text-[#A1A1AA]">
                  Weekly Availability
                </label>
                <input
                  id="vol-avail"
                  type="text"
                  value={volunteerAvailability}
                  onChange={(e) => setVolunteerAvailability(e.target.value)}
                  placeholder="Sundays / Wednesdays"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingVolunteer}
            className="w-full rounded-lg border border-[#D4AF37] bg-transparent px-5 py-2.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-60"
          >
            {submittingVolunteer ? 'Enrolling Volunteer...' : 'Join Ministry Outreach Team'}
          </button>
        </form>
      </section>

      <GlobalEquipmentTechGrid
        variant="compact"
        focusDomain="Spatial & Studio Hardware"
        onNavigate={onNavigate}
        heading="Sanctuary 5K Audio-Visual & Global Fellowship Hardware"
        subheading="Inspect the encrypted broadcast rigs, tactile translation consoles, and solar microgrid telemetry keeping global sanctuary services online 24/7."
      />
    </div>
  );
}
