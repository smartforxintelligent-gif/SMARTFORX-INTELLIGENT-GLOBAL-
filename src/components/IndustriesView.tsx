import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowLeftRight,
  BedDouble,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Hospital,
  Loader2,
  Pill,
  Play,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS, INDUSTRIES } from '../data/smartforxData';
import type { AppRoute, CaseStudyBriefing, HospitalOverviewResponse, WorkspaceTab } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { fetchWithOfflineCache, postWithOfflineQueue } from '../utils/offlineEngine';
import { downloadExecutiveBriefingHtml } from '../utils/qrAndExport';
import {
  MACRO_DOMAINS,
  PROCEDURAL_SECTOR_COUNT,
  TOTAL_SECTOR_COUNT,
  getSectorById,
  queryGlobalSectors,
} from '../utils/sectorCatalog';
import { useSiteContent } from '../utils/siteContentConfig';
import AnimatedImage, { type AnimatedImageVariant, type AnimatedOverlayMode } from './AnimatedImage';
import AnimatedSearchIcon from './AnimatedSearchIcon';
import GlobalEquipmentTechGrid from './GlobalEquipmentTechGrid';

interface IndustriesViewProps {
  onNavigate: (route: AppRoute, workspaceTab?: WorkspaceTab, industryId?: string) => void;
}

type SectorGroup = 'all' | 'flagship' | 'public' | 'infrastructure' | 'enterprise';

const PAGE_SIZE = 12;

interface SectorVisualSpec {
  src: string;
  variant: AnimatedImageVariant;
  overlayMode: AnimatedOverlayMode;
}

const FLAGSHIP_SECTOR_VISUALS: Record<string, SectorVisualSpec> = {
  healthcare: { src: ASSETS.biotechDiagnosticsRig, variant: 'panLeft', overlayMode: 'opticScan' },
  finance: { src: ASSETS.treasuryMatrix, variant: 'float', overlayMode: 'vaultRadar' },
  government: { src: ASSETS.executiveBoardroom, variant: 'kenBurns', overlayMode: 'telemetryGrid' },
  ngo: { src: ASSETS.globalCampus, variant: 'panRight', overlayMode: 'meridianArc' },
  logistics: { src: ASSETS.logisticsCorridor, variant: 'cinematicParallax', overlayMode: 'meridianArc' },
  manufacturing: { src: ASSETS.roboticsAutomationBay, variant: 'orbitPulse', overlayMode: 'opticScan' },
  education: { src: ASSETS.tactileHoloWorkstation, variant: 'panLeft', overlayMode: 'specular' },
  research: { src: ASSETS.omniQuantumCore, variant: 'orbitPulse', overlayMode: 'opticScan' },
  energy: { src: ASSETS.energyFusionMicrogrid, variant: 'orbitPulse', overlayMode: 'telemetryGrid' },
  agriculture: { src: ASSETS.sectorAgriSupply, variant: 'panRight', overlayMode: 'opticScan' },
  telecom: { src: ASSETS.omniControlStage, variant: 'horizonSweep', overlayMode: 'telemetryGrid' },
  aviation: { src: ASSETS.aerospaceDroneDepot, variant: 'horizonSweep', overlayMode: 'meridianArc' },
  retail: { src: ASSETS.mallShowroomPavilion, variant: 'kenBurns', overlayMode: 'specular' },
  mining: { src: ASSETS.sovereignVault, variant: 'float', overlayMode: 'vaultRadar' },
  construction: { src: ASSETS.heroComplex, variant: 'panRight', overlayMode: 'telemetryGrid' },
  diplomacy: { src: ASSETS.diplomaticSummitHall, variant: 'orbitPulse', overlayMode: 'vaultRadar' },
};

const FALLBACK_VISUAL_POOL: SectorVisualSpec[] = [
  { src: ASSETS.aviationTelecomHub, variant: 'horizonSweep', overlayMode: 'meridianArc' },
  { src: ASSETS.renewableGridNexus, variant: 'prismBreathe', overlayMode: 'telemetryGrid' },
  { src: ASSETS.maritimeAutonomousCorridor, variant: 'panRight', overlayMode: 'meridianArc' },
  { src: ASSETS.autonomousTreasuryVault, variant: 'float', overlayMode: 'vaultRadar' },
  { src: ASSETS.overviewPavilion, variant: 'cinematicParallax', overlayMode: 'telemetryGrid' },
  { src: ASSETS.omniControlStage, variant: 'orbitPulse', overlayMode: 'opticScan' },
];

function getIndustryVisual(id: string): SectorVisualSpec {
  if (FLAGSHIP_SECTOR_VISUALS[id]) return FLAGSHIP_SECTOR_VISUALS[id];
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % FALLBACK_VISUAL_POOL.length;
  }
  return FALLBACK_VISUAL_POOL[Math.abs(hash) % FALLBACK_VISUAL_POOL.length];
}

export default function IndustriesView({ onNavigate }: IndustriesViewProps) {
  const siteContent = useSiteContent();
  const [sectorFilter, setSectorFilter] = useState<SectorGroup>('all');
  const [macroDomainId, setMacroDomainId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [jumpInput, setJumpInput] = useState<string>('');

  const [selectedIndustry, setSelectedIndustry] = useState<string>(INDUSTRIES[0].name);
  const [companyName, setCompanyName] = useState<string>('Nairobi Regional Hospital Network');
  const [region, setRegion] = useState<string>('East Africa');
  const [customSectorInput, setCustomSectorInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [briefing, setBriefing] = useState<CaseStudyBriefing | null>(null);
  const [compareLeftId, setCompareLeftId] = useState<string>('healthcare');
  const [compareRightId, setCompareRightId] = useState<string>('aviation');
  const [scaleMultiplier, setScaleMultiplier] = useState<number>(3);
  const directoryTopRef = useRef<HTMLDivElement>(null);

  // Live Hospital Intake & Ward Telemetry
  const [hospitalOverview, setHospitalOverview] = useState<HospitalOverviewResponse | null>(null);
  const [wardStatusFilter, setWardStatusFilter] = useState<'all' | 'open' | 'high'>('all');
  const [patientName, setPatientName] = useState('');
  const [patientContact, setPatientContact] = useState('');
  const [patientDeptId, setPatientDeptId] = useState('');
  const [patientUrgency, setPatientUrgency] = useState<'Routine' | 'Priority' | 'Emergency'>('Routine');
  const [patientNotes, setPatientNotes] = useState('');
  const [submittingHospital, setSubmittingHospital] = useState(false);
  const [hospitalTicketBanner, setHospitalTicketBanner] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);

  const loadHospitalOverview = useCallback(async () => {
    try {
      const { data: typed } = await fetchWithOfflineCache<HospitalOverviewResponse>(
        '/api/hospital/overview',
        'hospital-overview',
      );
      setHospitalOverview(typed);
      if (typed.departments.length > 0) {
        setPatientDeptId((prev) => prev || typed.departments[0].id);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    void loadHospitalOverview();
  }, [loadHospitalOverview]);

  const handleBookHospitalAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !patientContact.trim() || !patientDeptId) return;
    setSubmittingHospital(true);
    setHospitalTicketBanner(null);
    try {
      const result = await postWithOfflineQueue<{
        ticketCode?: string;
        departmentName?: string;
        urgency?: string;
        estimatedWaitMinutes?: number;
      }>({
        url: '/api/hospital/appointments',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        label: `Hospital Triage Booking: ${patientName.trim()}`,
        body: {
          patientName: patientName.trim(),
          contact: patientContact.trim(),
          departmentId: patientDeptId,
          urgency: patientUrgency,
          notes: patientNotes.trim(),
        },
      });
      if (result.queuedOffline) {
        setHospitalTicketBanner({
          tone: 'ok',
          text: 'Offline Mode: Triage intake saved safely in your Encrypted Outbox and will auto-sync to Hospital Command once internet returns.',
        });
      } else {
        const data = result.data;
        setHospitalTicketBanner({
          tone: 'ok',
          text: `Triage Ticket ${data.ticketCode} issued for ${data.departmentName} (${data.urgency} · est. wait ${data.estimatedWaitMinutes} min). Monitored in Private Owner Hospital Console.`,
        });
        await loadHospitalOverview();
      }
      setPatientName('');
      setPatientContact('');
      setPatientNotes('');
    } catch (err) {
      setHospitalTicketBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Could not schedule hospital triage appointment.',
      });
    } finally {
      setSubmittingHospital(false);
    }
  };

  const compareLeftSector = useMemo(
    () => INDUSTRIES.find((i) => i.id === compareLeftId) ?? INDUSTRIES[0],
    [compareLeftId],
  );
  const compareRightSector = useMemo(
    () => INDUSTRIES.find((i) => i.id === compareRightId) ?? INDUSTRIES[11] ?? INDUSTRIES[1],
    [compareRightId],
  );

  const queryResult = useMemo(
    () =>
      queryGlobalSectors({
        categoryGroup: sectorFilter,
        macroDomainId,
        searchQuery,
        page: currentPage,
        pageSize: PAGE_SIZE,
      }),
    [sectorFilter, macroDomainId, searchQuery, currentPage],
  );

  const visibleIndustries = queryResult.items;

  const handleJumpToSector = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpInput.replace(/[^0-9]/g, ''));
    if (!Number.isFinite(num) || num < 1) return;
    const clamped = Math.min(TOTAL_SECTOR_COUNT, Math.max(1, Math.floor(num)));
    setSectorFilter('all');
    setMacroDomainId('all');
    setSearchQuery('');
    setCurrentPage(Math.ceil(clamped / PAGE_SIZE));
  };

  const handleRandomMicroSector = () => {
    const randomSectorNum = INDUSTRIES.length + 1 + Math.floor(Math.random() * PROCEDURAL_SECTOR_COUNT);
    const picked = getSectorById(`sfx-sec-${randomSectorNum}`);
    setSectorFilter('all');
    setMacroDomainId('all');
    setSearchQuery(`#${randomSectorNum}`);
    setCurrentPage(1);
    setJumpInput(String(randomSectorNum));
    setSelectedIndustry(picked.name);
  };

  const goToDirectoryPage = (pageNum: number) => {
    setCurrentPage(pageNum);
    directoryTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleGenerateBriefing = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/case-study', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ industry: selectedIndustry, companyName, region }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate case study briefing.');
      }
      setBriefing(data as CaseStudyBriefing);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate case study.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadBriefing = () => {
    if (!briefing) return;
    downloadExecutiveBriefingHtml({
      title: briefing.title,
      organization: briefing.companyName,
      subtitle: `${briefing.industry} · ${briefing.region}`,
      metrics: [
        { label: 'Projected Annual Savings', value: `$${briefing.annualSavingsUsd.toLocaleString()}` },
        { label: 'Payback Horizon', value: `${briefing.paybackMonths} months` },
        { label: 'Target SLA', value: '100.000% Uptime' },
      ],
      sections: [
        { heading: 'Operational Challenge', body: briefing.problemStatement },
        { heading: 'OMNI CORE Architecture', body: briefing.omniSolution },
        { heading: 'Quantified 90-Day Outcome', body: briefing.quantifiedOutcome },
      ],
      filename: `${briefing.companyName}-Executive-Case-Study.html`,
    });
  };

  const isCustomSelectedIndustry = !INDUSTRIES.some((ind) => ind.name === selectedIndustry);

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 space-y-16">
      <section>
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37] tabular-nums">
              {TOTAL_SECTOR_COUNT.toLocaleString()} Indexed Sector Playbooks
            </p>
            <h1
              className="mt-3 font-display text-3xl font-bold tracking-[-0.025em] leading-[1.1] text-[#FAFAFA] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              {siteContent.industriesTitle}
            </h1>
            <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#94A3B8]">
              {siteContent.industriesSubtitle}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('omni-core', 'simulator')}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#06070B] shadow-[0_8px_24px_-8px_rgba(212,175,55,0.65)] transition-all hover:bg-[#E5C65C] whitespace-nowrap shrink-0"
              >
                Launch Crisis War Room
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('omni-core', 'workflows')}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.03] px-5 text-xs font-medium text-[#FAFAFA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#FCD34D] whitespace-nowrap shrink-0"
              >
                Open Workflow Rules
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <AnimatedImage
              src={ASSETS.logisticsCorridor}
              alt="International freight port and rail corridor under twilight illumination"
              loading="eager"
              variant="cinematicParallax"
              overlayMode="telemetryGrid"
              showMotionToggle
              containerClassName="h-full min-h-[260px] rounded-2xl border border-white/[0.1] shadow-[0_28px_72px_-24px_rgba(0,0,0,0.88)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070B]/92 via-[#06070B]/25 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FCD34D]">
                  {TOTAL_SECTOR_COUNT.toLocaleString()} Zero-Error Sector Telemetry Nodes
                </p>
                <p className="mt-1 text-sm text-[#E4E4E7]">
                  20 Macro Domains × 20 Automation Functions × 50 Asset Sub-Systems × 50 Global Corridors.
                </p>
              </div>
            </AnimatedImage>
          </div>
        </div>

        {/* Scale Strip */}
        <div className="mt-10 grid grid-cols-2 divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080A11]/82 backdrop-blur-xl sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Total Indexed Playbooks</p>
            <p className="mt-1.5 font-mono text-xl font-bold text-[#FCD34D] tabular-nums">
              {TOTAL_SECTOR_COUNT.toLocaleString()}
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Micro-Vertical Profiles</p>
            <p className="mt-1.5 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums">
              {PROCEDURAL_SECTOR_COUNT.toLocaleString()}
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Active Query Matches</p>
            <p className="mt-1.5 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums">
              {queryResult.totalMatches.toLocaleString()}
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">Directory Depth</p>
            <p className="mt-1.5 font-mono text-xl font-bold text-emerald-300 tabular-nums">
              {queryResult.totalPages.toLocaleString()} pages
            </p>
          </div>
        </div>

        {/* Filter Tabs + Domain Filter + Jump-to-Sector Controls */}
        <div className="mt-8 space-y-4 border-b border-white/[0.08] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1 backdrop-blur-md">
              {(
                [
                  { id: 'all', label: `All ${TOTAL_SECTOR_COUNT.toLocaleString()}` },
                  { id: 'flagship', label: `Flagship ${INDUSTRIES.length}` },
                  { id: 'public', label: 'Public, Health & Diplomacy' },
                  { id: 'infrastructure', label: 'Energy, Agri, Telecom & Ports' },
                  { id: 'enterprise', label: 'Finance, Trade & Industry' },
                ] as { id: SectorGroup; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSectorFilter(tab.id);
                    setCurrentPage(1);
                  }}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    sectorFilter === tab.id
                      ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRandomMicroSector}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Sample Random Micro-Sector
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <span className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2">
                <AnimatedSearchIcon size="sm" active={searchQuery.trim().length > 0} />
              </span>
              <input
                type="search"
                aria-label="Search 1,000,016 sector playbooks"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search keyword or #code (e.g. solar, customs, #482910)..."
                className="w-full rounded-lg border border-white/15 bg-[#111114] py-2.5 pl-9 pr-3 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <select
                aria-label="Filter by macro domain"
                value={macroDomainId}
                onChange={(e) => {
                  setMacroDomainId(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="all">All 20 Macro Domains (50,000+ sectors each)</option>
                {MACRO_DOMAINS.map((dom) => (
                  <option key={dom.id} value={dom.id}>
                    {dom.label}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={handleJumpToSector} className="flex gap-2 md:col-span-3">
              <input
                type="text"
                aria-label="Jump to sector number"
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                placeholder="Jump #1–1,000,016"
                className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 font-mono text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none tabular-nums"
              />
              <button
                type="submit"
                className="rounded-lg border border-white/20 px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap shrink-0"
              >
                Go
              </button>
            </form>
          </div>
        </div>

        {/* Empty State or Paginated Playbook Cards */}
        {visibleIndustries.length === 0 ? (
          <div className="mt-8 rounded-xl border border-white/10 bg-[#111114] p-10 text-center">
            <p className="text-sm text-[#A1A1AA]">
              No sector playbooks match &ldquo;{searchQuery}&rdquo; under the selected filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSectorFilter('all');
                setMacroDomainId('all');
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="mt-4 rounded-lg border border-[#D4AF37]/60 px-4 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
            >
              Reset All Sector Filters
            </button>
          </div>
        ) : (
          <>
            <div ref={directoryTopRef} className="mt-8 grid gap-6 md:grid-cols-2">
              {visibleIndustries.map((ind, idx) => {
                const visual = getIndustryVisual(ind.id);
                return (
                  <motion.div
                    key={ind.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: Math.min(idx * 0.025, 0.2), ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -2 }}
                    className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#111114] transition-colors hover:border-[#D4AF37]/50"
                  >
                    <div>
                      <AnimatedImage
                        src={visual.src}
                        alt={`${ind.name} automated operations preview`}
                        loading="lazy"
                        variant={visual.variant}
                        overlayMode={visual.overlayMode}
                        containerClassName="h-36 w-full border-b border-white/10"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/35 to-transparent"
                        />
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-5 pb-3">
                          <span className="font-mono text-[11px] font-medium text-[#D4AF37] truncate">
                            {ind.sectorTag}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[#FAFAFA] tabular-nums whitespace-nowrap shrink-0">
                            ${ind.avgMonthlySavingsUsd.toLocaleString()}/mo
                          </span>
                        </div>
                      </AnimatedImage>

                      <div className="p-6 pb-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">{ind.name}</h2>
                          <span className="font-mono text-xs text-[#A1A1AA] tabular-nums whitespace-nowrap shrink-0">
                            {ind.defaultTelemetry.monthlyVolume.toLocaleString()} records/mo
                          </span>
                        </div>

                        <div className="mt-4 grid gap-4 border-t border-white/10 pt-4 text-sm">
                          <div>
                            <p className="text-xs font-medium text-[#71717A]">Industry Problem</p>
                            <p className="mt-1 text-[#A1A1AA]">{ind.problem}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-[#71717A]">OMNI CORE Solution</p>
                            <p className="mt-1 text-[#D4D4D8]">{ind.solution}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="m-6 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#D4AF37]">Impact Metric</p>
                        <p className="mt-0.5 text-sm font-medium text-[#FAFAFA]">{ind.impactMetric}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onNavigate('omni-core', 'simulator', ind.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
                        >
                          <Play className="h-3 w-3" />
                          Simulate Sector
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedIndustry(ind.name);
                            document.getElementById('case-study-generator')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
                        >
                          Draft Briefing
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Pagination Footer Bar */}
            {queryResult.totalPages > 1 && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#111114] px-5 py-3.5">
                <p className="font-mono text-xs text-[#A1A1AA] tabular-nums">
                  Page {queryResult.currentPage.toLocaleString()} of {queryResult.totalPages.toLocaleString()} ·{' '}
                  {queryResult.totalMatches.toLocaleString()} playbooks
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={queryResult.currentPage <= 1}
                    onClick={() => goToDirectoryPage(1)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    First
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      goToDirectoryPage(
                        queryResult.currentPage <= 1 ? queryResult.totalPages : queryResult.currentPage - 1,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap shrink-0"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      goToDirectoryPage(
                        queryResult.currentPage >= queryResult.totalPages ? 1 : queryResult.currentPage + 1,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap shrink-0"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={queryResult.currentPage >= queryResult.totalPages}
                    onClick={() => goToDirectoryPage(queryResult.totalPages)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    Last ({queryResult.totalPages.toLocaleString()})
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Animated Sector Operations Visual Gallery */}
        <div className="mt-14 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#D4AF37]">Field-Calibrated Vertical Environments</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
                Interactive Sector Command Snapshots
              </h2>
            </div>
            <span className="text-xs text-[#71717A]">Click any sector visual to load its live CSV pipeline</span>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigate('omni-core', 'simulator', 'energy')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('omni-core', 'simulator', 'energy');
                }
              }}
              className="group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37] rounded-xl"
            >
              <AnimatedImage
                src={ASSETS.sectorEnergyGrid}
                alt="Renewable solar microgrid and high-voltage substation at twilight"
                loading="lazy"
                variant="orbitPulse"
                overlayMode="telemetryGrid"
                containerClassName="aspect-[4/3] max-h-[260px] rounded-xl border border-white/10 transition-colors group-hover:border-[#D4AF37]/60"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">Energy &amp; Power Grids</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#FAFAFA]">
                      43% fewer peak feeder blackouts &amp; thermal drift safeguards.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#D4AF37] whitespace-nowrap shrink-0">
                    Load →
                  </span>
                </div>
              </AnimatedImage>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigate('omni-core', 'simulator', 'agriculture')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('omni-core', 'simulator', 'agriculture');
                }
              }}
              className="group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37] rounded-xl"
            >
              <AnimatedImage
                src={ASSETS.sectorAgriSupply}
                alt="Strategic grain silos and cold-chain agri-supply transport corridor"
                loading="lazy"
                variant="panRight"
                overlayMode="opticScan"
                containerClassName="aspect-[4/3] max-h-[260px] rounded-xl border border-white/10 transition-colors group-hover:border-[#D4AF37]/60"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">Agriculture &amp; Agri-Supply</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#FAFAFA]">
                      31% lower post-harvest spoilage &amp; verified co-op payouts.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#D4AF37] whitespace-nowrap shrink-0">
                    Load →
                  </span>
                </div>
              </AnimatedImage>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigate('omni-core', 'simulator', 'healthcare')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('omni-core', 'simulator', 'healthcare');
                }
              }}
              className="group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37] rounded-xl"
            >
              <AnimatedImage
                src={ASSETS.hospitalCenter}
                alt="SMARTFORX Hospital Complex trauma wards, ICU monitoring and automated clinical pharmacy"
                loading="lazy"
                variant="panLeft"
                overlayMode="opticScan"
                containerClassName="aspect-[4/3] max-h-[260px] rounded-xl border border-white/10 transition-colors group-hover:border-[#D4AF37]/60"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">Hospital &amp; Clinical Operations</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#FAFAFA]">
                      14-day drug stockout prevention &amp; hospital triage automation.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#D4AF37] whitespace-nowrap shrink-0">
                    Load →
                  </span>
                </div>
              </AnimatedImage>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigate('omni-core', 'simulator', 'finance')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('omni-core', 'simulator', 'finance');
                }
              }}
              className="group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37] rounded-xl"
            >
              <AnimatedImage
                src={ASSETS.treasuryMatrix}
                alt="Institutional banking and treasury risk monitoring desk"
                loading="lazy"
                variant="float"
                overlayMode="vaultRadar"
                containerClassName="aspect-[4/3] max-h-[260px] rounded-xl border border-white/10 transition-colors group-hover:border-[#D4AF37]/60"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">Banking &amp; Sovereign Treasury</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#FAFAFA]">
                      0.0000% reconciliation error rate with tamper-evident audit locks.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#D4AF37] whitespace-nowrap shrink-0">
                    Load →
                  </span>
                </div>
              </AnimatedImage>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigate('omni-core', 'simulator', 'aviation')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('omni-core', 'simulator', 'aviation');
                }
              }}
              className="group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37] rounded-xl"
            >
              <AnimatedImage
                src={ASSETS.aviationTelecomHub}
                alt="SMARTFORX aviation tarmac, maritime terminal, and telecom backhaul hub"
                loading="lazy"
                variant="horizonSweep"
                overlayMode="meridianArc"
                containerClassName="aspect-[4/3] max-h-[260px] rounded-xl border border-white/10 transition-colors group-hover:border-[#D4AF37]/60"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">Aviation, Maritime &amp; Telecom</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#FAFAFA]">
                      47% faster cargo clearance &amp; 62% lower demurrage penalties.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#D4AF37] whitespace-nowrap shrink-0">
                    Load →
                  </span>
                </div>
              </AnimatedImage>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigate('omni-core', 'simulator', 'diplomacy')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('omni-core', 'simulator', 'diplomacy');
                }
              }}
              className="group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37] rounded-xl"
            >
              <AnimatedImage
                src={ASSETS.diplomaticSummitHall}
                alt="Conflict mediation summit chamber with bilateral accord matrix"
                loading="lazy"
                variant="orbitPulse"
                overlayMode="vaultRadar"
                containerClassName="aspect-[4/3] max-h-[260px] rounded-xl border border-white/10 transition-colors group-hover:border-[#D4AF37]/60"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">Conflict Mediation &amp; Ministries</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#FAFAFA]">
                      68% faster deadlock resolution &amp; bilateral accord tracking.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#D4AF37] whitespace-nowrap shrink-0">
                    Load →
                  </span>
                </div>
              </AnimatedImage>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Side-by-Side Sector Playbook Comparator */}
      <section className="rounded-xl border border-white/10 bg-[#111114] p-7 md:p-9 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Multi-Vertical Telemetry Benchmark</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
              Side-by-Side Sector Playbook Comparator
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="scale-multiplier" className="text-xs text-[#A1A1AA] whitespace-nowrap">
              Deployment Scale: <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">{scaleMultiplier}x Sites</span>
            </label>
            <input
              id="scale-multiplier"
              type="range"
              min={1}
              max={10}
              step={1}
              value={scaleMultiplier}
              onChange={(e) => setScaleMultiplier(Number(e.target.value))}
              className="w-28 accent-[#D4AF37]"
            />
            <button
              type="button"
              onClick={() => {
                setCompareLeftId(compareRightSector.id);
                setCompareRightId(compareLeftSector.id);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Swap
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {[
            {
              slot: 'Sector A',
              sector: compareLeftSector,
              otherSector: compareRightSector,
              selectedId: compareLeftId,
              onChangeId: setCompareLeftId,
            },
            {
              slot: 'Sector B',
              sector: compareRightSector,
              otherSector: compareLeftSector,
              selectedId: compareRightId,
              onChangeId: setCompareRightId,
            },
          ].map(({ slot, sector, otherSector, selectedId, onChangeId }) => {
            const visual = getIndustryVisual(sector.id);
            const scaledMonthlySavings = sector.avgMonthlySavingsUsd * scaleMultiplier;
            const scaledRecords = sector.defaultTelemetry.monthlyVolume * scaleMultiplier;
            const maxSavings = Math.max(
              compareLeftSector.avgMonthlySavingsUsd * scaleMultiplier,
              compareRightSector.avgMonthlySavingsUsd * scaleMultiplier,
              1,
            );
            const savingsBarPct = Math.round((scaledMonthlySavings / maxSavings) * 100);
            const backlogHoursSaved = Math.round(sector.defaultTelemetry.backlogHours * 0.78 * scaleMultiplier);
            const maxBacklog = Math.max(
              compareLeftSector.defaultTelemetry.backlogHours * scaleMultiplier,
              compareRightSector.defaultTelemetry.backlogHours * scaleMultiplier,
              1,
            );
            const backlogBarPct = Math.min(100, Math.round(((sector.defaultTelemetry.backlogHours * scaleMultiplier) / maxBacklog) * 100));
            const leadsInSavings = scaledMonthlySavings >= otherSector.avgMonthlySavingsUsd * scaleMultiplier;

            return (
              <div key={slot} className="rounded-xl border border-white/10 bg-[#09090B] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#D4AF37]">{slot}</span>
                  <select
                    aria-label={`Select ${slot} industry`}
                    value={selectedId}
                    onChange={(e) => onChangeId(e.target.value)}
                    className="rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  >
                    {INDUSTRIES.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                </div>

                <AnimatedImage
                  src={visual.src}
                  alt={`${sector.name} comparative stage`}
                  loading="lazy"
                  variant={visual.variant}
                  overlayMode={visual.overlayMode}
                  containerClassName="aspect-[16/9] rounded-lg border border-white/10"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/25 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                    <div>
                      <p className="text-[11px] font-medium text-[#D4AF37]">{sector.sectorTag}</p>
                      <p className="font-display text-base font-bold text-[#FAFAFA]">{sector.name}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#FAFAFA] tabular-nums">
                      ${scaledMonthlySavings.toLocaleString()}/mo
                    </span>
                  </div>
                </AnimatedImage>

                <div className="space-y-3 pt-1">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#A1A1AA]">Projected Monthly Savings ({scaleMultiplier}x)</span>
                      <span className={`font-mono font-semibold tabular-nums ${leadsInSavings ? 'text-[#D4AF37]' : 'text-[#FAFAFA]'}`}>
                        ${scaledMonthlySavings.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm bg-white/10">
                      <motion.div
                        className="h-full bg-[#D4AF37]"
                        initial={{ width: 0 }}
                        animate={{ width: `${savingsBarPct}%` }}
                        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#A1A1AA]">Monthly Backlog Reclaimed</span>
                      <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                        {backlogHoursSaved.toLocaleString()} hrs/mo
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm bg-white/10">
                      <motion.div
                        className="h-full bg-emerald-400"
                        initial={{ width: 0 }}
                        animate={{ width: `${backlogBarPct}%` }}
                        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-3 text-xs">
                  <div>
                    <p className="text-[#71717A]">Annualized ROI</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#FAFAFA] tabular-nums">
                      ${(scaledMonthlySavings * 12).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#71717A]">Records / Mo</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#FAFAFA] tabular-nums">
                      {scaledRecords.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#71717A]">Alerts Caught</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#D4AF37] tabular-nums">
                      {(sector.defaultTelemetry.errorIncidents * scaleMultiplier).toLocaleString()} / mo
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('omni-core', 'simulator', sector.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Launch {sector.name.split(' ')[0]} War Room
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIndustry(sector.name);
                      document.getElementById('case-study-generator')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap shrink-0"
                  >
                    Brief This Sector
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Hospital Operations, Ward Telemetry & Triage Intake */}
      <section
        id="hospital-command-hub"
        className="rounded-xl border border-white/10 bg-[#111114] p-7 md:p-9 space-y-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
              <Hospital className="h-4 w-4" />
              <span>{hospitalOverview?.hospitalName || 'SMARTFORX Central Hospital & Trauma Network'}</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]">
              Live Hospital Ward Availability &amp; Patient Triage Intake
            </h2>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Every hospital ward booking and emergency priority ticket routes directly to the Founder’s Private Owner Live Activity Hospital console.
            </p>
          </div>
          {hospitalOverview?.stats.emergencyAlertActive && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200">
              <AlertTriangle className="h-3.5 w-3.5" />
              Trauma Diversion Active — Priority Triage Protocol
            </span>
          )}
        </div>

        {/* Animated 4-Wing Hospital Clinical Theater Visuals */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: 'Emergency & Trauma Ward',
              sub: '24/7 Stabilization · Priority Fast-Track',
              src: ASSETS.hospitalCenter,
              variant: 'auroraDrift' as const,
              overlay: 'laserTrace' as const,
            },
            {
              title: 'ICU & Critical Telemetry',
              sub: 'Continuous Vitals & Bed Readiness',
              src: ASSETS.healthcareNetwork,
              variant: 'orbitPulse' as const,
              overlay: 'opticScan' as const,
            },
            {
              title: 'Cold-Chain Pharmacy Vault',
              sub: '14-Day Replenishment Guard',
              src: ASSETS.forensicVault,
              variant: 'vaultLockSpin' as const,
              overlay: 'quantumMesh' as const,
            },
            {
              title: 'Maternity & Surgical Wing',
              sub: 'Operating Theatre & Sterile Dispatch',
              src: ASSETS.commandSuite,
              variant: 'prismPulse' as const,
              overlay: 'telemetryGrid' as const,
            },
          ].map((ward, idx) => (
            <motion.div
              key={ward.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              whileHover={{ y: -3 }}
              className="overflow-hidden rounded-xl border border-white/10 bg-[#09090B] transition-colors hover:border-[#D4AF37]/45"
            >
              <AnimatedImage
                src={ward.src}
                alt={ward.title}
                loading="lazy"
                variant={ward.variant}
                overlayMode={ward.overlay}
                showMotionToggle
                containerClassName="aspect-[16/9] w-full border-b border-white/10"
              />
              <div className="p-3">
                <p className="text-xs font-semibold text-[#FAFAFA]">{ward.title}</p>
                <p className="mt-0.5 text-[11px] text-[#A1A1AA]">{ward.sub}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
                <p className="text-xs text-[#A1A1AA]">Open Beds</p>
                <p className="mt-1 font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                  {hospitalOverview ? `${hospitalOverview.stats.bedsAvailable} / ${hospitalOverview.stats.totalBeds}` : '—'}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
                <p className="text-xs text-[#A1A1AA]">Pharmacy Readiness</p>
                <p className="mt-1 font-mono text-xl font-bold text-emerald-400 tabular-nums">
                  {hospitalOverview ? `${hospitalOverview.stats.avgPharmacyStockPct}%` : '—'}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
                <p className="text-xs text-[#A1A1AA]">Pending Triage</p>
                <p className="mt-1 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums">
                  {hospitalOverview?.stats.pendingTriageCount ?? '—'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                Hospital Wards &amp; Bed Telemetry
              </span>
              <div className="inline-flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All Wards' },
                    { id: 'open', label: 'Available Beds' },
                    { id: 'high', label: 'High Load / Diversion' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setWardStatusFilter(tab.id)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      wardStatusFilter === tab.id
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                        : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {(hospitalOverview?.departments ?? [])
                .filter((dept) => {
                  if (wardStatusFilter === 'open') return dept.bedsAvailable > 0 && dept.status !== 'Critical Diversion';
                  if (wardStatusFilter === 'high') return dept.status === 'High Load' || dept.status === 'Critical Diversion';
                  return true;
                })
                .map((dept) => {
                const bedAvailPct = dept.bedsTotal > 0 ? Math.round((dept.bedsAvailable / dept.bedsTotal) * 100) : 0;
                return (
                  <div
                    key={dept.id}
                    className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#FAFAFA]">{dept.name}</p>
                        <p className="text-[11px] text-[#A1A1AA]">
                          {dept.wingCode} · {dept.leadDoctor}
                        </p>
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                          dept.status === 'Critical Diversion'
                            ? 'bg-red-500/20 text-red-300'
                            : dept.status === 'High Load'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {dept.status}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#D4AF37] transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(6, bedAvailPct))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#D4D4D8] pt-1 border-t border-white/10">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <BedDouble className="h-3.5 w-3.5 text-[#D4AF37]" />
                        {dept.bedsAvailable}/{dept.bedsTotal} beds
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Pill className="h-3.5 w-3.5 text-emerald-400" />
                        {dept.pharmacyStockPct}% stock
                      </span>
                      <span className="font-mono text-[#A1A1AA] tabular-nums">~{dept.avgWaitMinutes}m wait</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleBookHospitalAppointment}
            className="rounded-xl border border-white/10 bg-[#09090B] p-5 space-y-4 lg:col-span-5"
          >
            <h3 className="font-display text-lg font-bold text-[#FAFAFA]">
              Schedule Hospital Consultation / Triage
            </h3>
            {hospitalTicketBanner && (
              <div
                className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                  hospitalTicketBanner.tone === 'ok'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-red-500/40 bg-red-500/10 text-red-200'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{hospitalTicketBanner.text}</span>
              </div>
            )}

            <div>
              <label htmlFor="hosp-patient" className="block text-xs font-medium text-[#A1A1AA]">
                Patient Full Name
              </label>
              <input
                id="hosp-patient"
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Patient name"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="hosp-contact" className="block text-xs font-medium text-[#A1A1AA]">
                Phone or Email
              </label>
              <input
                id="hosp-contact"
                type="text"
                required
                value={patientContact}
                onChange={(e) => setPatientContact(e.target.value)}
                placeholder="+254 7XX XXX XXX or email"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="hosp-dept" className="block text-xs font-medium text-[#A1A1AA]">
                  Hospital Department
                </label>
                <select
                  id="hosp-dept"
                  value={patientDeptId}
                  onChange={(e) => setPatientDeptId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {(hospitalOverview?.departments ?? []).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hosp-urgency" className="block text-xs font-medium text-[#A1A1AA]">
                  Triage Urgency
                </label>
                <select
                  id="hosp-urgency"
                  value={patientUrgency}
                  onChange={(e) => setPatientUrgency(e.target.value as 'Routine' | 'Priority' | 'Emergency')}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="Routine">Routine Consultation</option>
                  <option value="Priority">Priority Fast-Track</option>
                  <option value="Emergency">Emergency Trauma</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="hosp-notes" className="block text-xs font-medium text-[#A1A1AA]">
                Symptoms or Referral Notes
              </label>
              <input
                id="hosp-notes"
                type="text"
                value={patientNotes}
                onChange={(e) => setPatientNotes(e.target.value)}
                placeholder="Brief clinical intake notes..."
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400" />
              <span>
                Clinical Privacy Guard: Patient intake data is encrypted and restricted to Founder &amp; authorized triage staff.
              </span>
            </div>

            <button
              type="submit"
              disabled={submittingHospital}
              className="w-full rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
            >
              {submittingHospital ? 'Issuing Triage Ticket...' : 'Submit Hospital Triage Request'}
            </button>
          </form>
        </div>
      </section>

      {/* White-Label Case Study Generator */}
      <section id="case-study-generator" className="rounded-xl border border-white/10 bg-[#111114] p-7 md:p-9">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
              <FileText className="h-4 w-4" />
              <span>White-Label Briefing Generator</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA]">
              Generate a custom executive case study in seconds.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
              Enter any target organization, choose any of our {TOTAL_SECTOR_COUNT.toLocaleString()} indexed sector playbooks, and specify an operating region. OMNI CORE synthesizes a tailored Problem → Solution → 90-Day ROI brief ready to download and present.
            </p>

            <form onSubmit={handleGenerateBriefing} className="mt-6 space-y-4">
              <div>
                <label htmlFor="cs-org" className="block text-xs font-medium text-[#A1A1AA]">
                  Organization Name
                </label>
                <input
                  id="cs-org"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cs-industry" className="block text-xs font-medium text-[#A1A1AA]">
                    Sector Vertical
                  </label>
                  <select
                    id="cs-industry"
                    value={selectedIndustry}
                    onChange={(e) => setSelectedIndustry(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  >
                    {isCustomSelectedIndustry && (
                      <option value={selectedIndustry}>{selectedIndustry}</option>
                    )}
                    {INDUSTRIES.map((ind) => (
                      <option key={ind.id} value={ind.name}>
                        {ind.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cs-region" className="block text-xs font-medium text-[#A1A1AA]">
                    Operating Region
                  </label>
                  <input
                    id="cs-region"
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSectorInput}
                  onChange={(e) => setCustomSectorInput(e.target.value)}
                  placeholder="Load any sector #1–1,000,016 or type custom sector..."
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const cleaned = customSectorInput.trim();
                    if (!cleaned) return;
                    const numericMatch = cleaned.match(/^#?(\d+)$/);
                    if (numericMatch) {
                      const num = Math.min(TOTAL_SECTOR_COUNT, Math.max(1, Number(numericMatch[1])));
                      const target = getSectorById(num <= INDUSTRIES.length ? INDUSTRIES[num - 1].id : `sfx-sec-${num}`);
                      setSelectedIndustry(target.name);
                    } else {
                      setSelectedIndustry(cleaned);
                    }
                    setCustomSectorInput('');
                  }}
                  className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-[#D4AF37] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
                >
                  Apply Sector
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Synthesizing Executive Brief...
                  </>
                ) : (
                  'Generate Custom Briefing'
                )}
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#09090B] p-6 lg:col-span-7">
            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
                {error}
              </div>
            )}
            {!error && !briefing && !loading && (
              <div className="flex h-full min-h-[260px] flex-col justify-center text-sm text-[#A1A1AA]">
                Your white-labeled Problem → Solution → ROI briefing will render here, ready for executive download.
              </div>
            )}
            {loading && (
              <div className="space-y-4 py-6">
                <div className="h-5 w-3/4 rounded bg-white/10" />
                <div className="h-3 w-full rounded bg-white/5" />
                <div className="h-3 w-5/6 rounded bg-white/5" />
                <div className="h-24 w-full rounded bg-white/5" />
              </div>
            )}
            {briefing && !loading && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">
                      {briefing.companyName} · {briefing.industry} · {briefing.region}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">{briefing.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadBriefing}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Briefing
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 border-y border-white/10 py-4">
                  <div>
                    <p className="text-xs text-[#A1A1AA]">Estimated Annual Savings</p>
                    <p className="mt-0.5 font-mono text-xl font-semibold text-[#D4AF37] tabular-nums">
                      ${briefing.annualSavingsUsd.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A1A1AA]">Projected Payback</p>
                    <p className="mt-0.5 font-mono text-xl font-semibold text-[#FAFAFA] tabular-nums">
                      {briefing.paybackMonths} months
                    </p>
                  </div>
                </div>

                <div className="space-y-4 text-sm">
                  <div>
                    <p className="text-xs font-medium text-[#71717A]">Operational Challenge</p>
                    <p className="mt-1 leading-relaxed text-[#D4D4D8]">{briefing.problemStatement}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#71717A]">OMNI CORE Solution</p>
                    <p className="mt-1 leading-relaxed text-[#D4D4D8]">{briefing.omniSolution}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">Quantified 90-Day Outcome</p>
                    <p className="mt-1 leading-relaxed text-[#FAFAFA]">{briefing.quantifiedOutcome}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <GlobalEquipmentTechGrid
        variant="compact"
        focusDomain="Clinical & Biotech"
        onNavigate={onNavigate}
        heading="Global Sector Hardware & Critical Equipment Deployments"
        subheading="Inspect autonomous robotics, hospital diagnostics arrays, and fusion microgrids powering mission-critical enterprise sectors globally."
      />
    </div>
  );
}
