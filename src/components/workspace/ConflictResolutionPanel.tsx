import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Handshake,
  Layers,
  Loader2,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ASSETS } from '../../data/smartforxData';
import type { ConflictResolutionResult } from '../../types';
import { getOperatorHeaders } from '../../utils/operatorHeaders';
import { copyToClipboardSafely, downloadExecutiveBriefingHtml } from '../../utils/qrAndExport';
import AnimatedImage from '../AnimatedImage';
import AnimatedNumber from '../AnimatedNumber';

type ChamberBackdropMode = 'basalt' | 'sanctum' | 'meridian';

const BACKDROP_MODES: { id: ChamberBackdropMode; label: string }[] = [
  { id: 'basalt', label: 'Fluted Basalt Wall' },
  { id: 'sanctum', label: 'Equilibrium Sanctum' },
  { id: 'meridian', label: 'Geodesic Grid' },
];

interface ConflictResolutionPanelProps {
  boardToken?: string | null;
  onSetBoardToken?: (token: string | null) => void;
  onAuditUpdated?: () => void;
}

const CONFLICT_PRESETS = [
  {
    disputeTitle: 'Cross-Border Cold-Chain Customs Hold',
    conflictCategory: 'International Trade & Regulatory Dispute',
    partyAName: 'Kenya Cold-Chain Export Consortium',
    partyAObjectives: 'Immediate 4-hour perishable port clearance and digital phytosanitary recognition.',
    partyARedLines: 'Zero spoilage exposure beyond 6 hours; no unreceipted demurrage penalties.',
    partyALeverage: 62,
    partyBName: 'Regional Border & Revenue Customs Authority',
    partyBObjectives: '100% tariff compliance, cryptographic cargo manifest integrity, zero contraband drift.',
    partyBRedLines: 'Mandatory SHA-256 pre-arrival telemetry verification on all refrigerated containers.',
    partyBLeverage: 78,
    contextNotes:
      '18 refrigerated hospital pharmaceutical and agricultural trucks stalled at border checkpoint over tariff classification mismatch and manual manifest inspection delays.',
    urgencyPct: 86,
  },
  {
    disputeTitle: 'County Hospital Union & Treasury Allocation Accord',
    conflictCategory: 'Public Sector Labor & Budget Arbitration',
    partyAName: 'Regional Clinical Practitioners Union',
    partyAObjectives: 'Clear 45-day arrears schedule and guaranteed 14-day pharmaceutical stock safety.',
    partyARedLines: 'Zero deferred emergency shift allowances beyond Q1; uninterrupted clinic safety gear.',
    partyALeverage: 68,
    partyBName: 'County Health & Treasury Directorate',
    partyBObjectives: 'Maintain balanced fiscal ceiling while preventing outpatient service interruption.',
    partyBRedLines: 'Disbursements must tie directly to biometric shift reconciliation and verified patient SLA.',
    partyBLeverage: 72,
    contextNotes:
      'Stalemate threatening clinical service slowdown across 24 regional health facilities due to delayed payroll reconciliation and supply shortfalls.',
    urgencyPct: 91,
  },
  {
    disputeTitle: 'Enterprise Vendor SLA Breach & Settlement',
    conflictCategory: 'Commercial Supply & Contract Arbitration',
    partyAName: 'Meridian Financial Infrastructure Group',
    partyAObjectives: 'Recover $140,000 latency penalty and enforce real-time active-active failover.',
    partyARedLines: 'Zero single-point settlement outages above 30 seconds; binding escrow penalty clause.',
    partyALeverage: 74,
    partyBName: 'Core Cloud Clearing Vendor',
    partyBObjectives: 'Preserve 3-year enterprise license contract and phase hardware upgrade over 30 days.',
    partyBRedLines: 'Cap liquidated damages at 15% of annual contract fee with cure window.',
    partyBLeverage: 58,
    contextNotes:
      'Payment clearing downtime triggered reconciliation variance across 4 regional treasury desks; both parties seek structured non-litigation resolution.',
    urgencyPct: 74,
  },
  {
    disputeTitle: 'Humanitarian Relief Corridor Access Pact',
    conflictCategory: 'Multi-Agency Humanitarian & Infrastructure Accord',
    partyAName: 'East Africa Humanitarian Logistics Alliance',
    partyAObjectives: 'Uninterrupted weekly relief convoy transit to 14 rural nutrition depots.',
    partyARedLines: 'Verified neutral corridor telemetry with zero diversion of hospital pharmaceutical consignments.',
    partyALeverage: 60,
    partyBName: 'Municipal Transit & Security Coordinating Desk',
    partyBObjectives: 'De-congest trunk highway bottlenecks and track verified checkpoint sign-offs.',
    partyBRedLines: '24-hour advance manifest sealing and automated GPS corridor check-ins.',
    partyBLeverage: 66,
    contextNotes:
      'Seasonal flood rerouting created overlapping transit bottlenecks delaying donor-funded grain and cold-chain vaccine deliveries.',
    urgencyPct: 84,
  },
];

export default function ConflictResolutionPanel({
  boardToken = null,
  onSetBoardToken,
  onAuditUpdated,
}: ConflictResolutionPanelProps) {
  const [disputeTitle, setDisputeTitle] = useState(CONFLICT_PRESETS[0].disputeTitle);
  const [conflictCategory, setConflictCategory] = useState(CONFLICT_PRESETS[0].conflictCategory);
  const [partyAName, setPartyAName] = useState(CONFLICT_PRESETS[0].partyAName);
  const [partyAObjectives, setPartyAObjectives] = useState(CONFLICT_PRESETS[0].partyAObjectives);
  const [partyARedLines, setPartyARedLines] = useState(CONFLICT_PRESETS[0].partyARedLines);
  const [partyALeverage, setPartyALeverage] = useState(CONFLICT_PRESETS[0].partyALeverage);

  const [partyBName, setPartyBName] = useState(CONFLICT_PRESETS[0].partyBName);
  const [partyBObjectives, setPartyBObjectives] = useState(CONFLICT_PRESETS[0].partyBObjectives);
  const [partyBRedLines, setPartyBRedLines] = useState(CONFLICT_PRESETS[0].partyBRedLines);
  const [partyBLeverage, setPartyBLeverage] = useState(CONFLICT_PRESETS[0].partyBLeverage);

  const [contextNotes, setContextNotes] = useState(CONFLICT_PRESETS[0].contextNotes);
  const [urgencyPct, setUrgencyPct] = useState(CONFLICT_PRESETS[0].urgencyPct);

  const prefersReducedMotion = useReducedMotion();
  const [backdropMode, setBackdropMode] = useState<ChamberBackdropMode>('basalt');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ConflictResolutionResult | null>(null);
  const [savedAccords, setSavedAccords] = useState<ConflictResolutionResult[]>([]);
  const [selectedTierIdx, setSelectedTierIdx] = useState(1);
  const [copiedAccord, setCopiedAccord] = useState(false);

  const loadSavedAccords = async () => {
    if (!boardToken) return;
    try {
      const res = await fetch('/api/omni/conflicts', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSetBoardToken?.(null);
        return;
      }
      const data = await res.json();
      if (res.ok && Array.isArray(data.conflicts)) {
        setSavedAccords(data.conflicts as ConflictResolutionResult[]);
        if (!result && data.conflicts.length > 0) {
          setResult(data.conflicts[0] as ConflictResolutionResult);
        }
      }
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    loadSavedAccords();
  }, [boardToken]);

  const applyPreset = (p: (typeof CONFLICT_PRESETS)[number]) => {
    setDisputeTitle(p.disputeTitle);
    setConflictCategory(p.conflictCategory);
    setPartyAName(p.partyAName);
    setPartyAObjectives(p.partyAObjectives);
    setPartyARedLines(p.partyARedLines);
    setPartyALeverage(p.partyALeverage);
    setPartyBName(p.partyBName);
    setPartyBObjectives(p.partyBObjectives);
    setPartyBRedLines(p.partyBRedLines);
    setPartyBLeverage(p.partyBLeverage);
    setContextNotes(p.contextNotes);
    setUrgencyPct(p.urgencyPct);
  };

  const handleResolveConflict = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSelectedTierIdx(1);
    try {
      const headers = getOperatorHeaders({ 'Content-Type': 'application/json' });
      if (boardToken) {
        headers.Authorization = `Bearer ${boardToken}`;
      }
      const res = await fetch('/api/omni/conflict', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          disputeTitle,
          conflictCategory,
          partyAName,
          partyAObjectives,
          partyARedLines,
          partyALeverage,
          partyBName,
          partyBObjectives,
          partyBRedLines,
          partyBLeverage,
          contextNotes,
          urgencyPct,
        }),
      });
      if (res.status === 401) {
        onSetBoardToken?.(null);
        throw new Error('Owner Sign-In required to execute Conflict ZOPA Engine.');
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Conflict resolution synthesis failed.');
      }
      const accord = data as ConflictResolutionResult;
      setResult(accord);
      setSavedAccords((prev) => [accord, ...prev.filter((c) => c.id !== accord.id)].slice(0, 12));
      onAuditUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to execute conflict mediation.');
    } finally {
      setLoading(false);
    }
  };

  const selectedOption =
    result?.settlementOptions[selectedTierIdx] ?? result?.settlementOptions[0] ?? null;

  const stepSavedAccord = (direction: -1 | 1) => {
    if (savedAccords.length === 0) return;
    const idx = result ? savedAccords.findIndex((a) => a.id === result.id) : 0;
    const nextIdx = idx === -1 ? 0 : (idx + direction + savedAccords.length) % savedAccords.length;
    setResult(savedAccords[nextIdx]);
    setSelectedTierIdx(1);
  };

  const handleCopyAccord = async () => {
    if (!result) return;
    const ok = await copyToClipboardSafely(
      `${result.disputeTitle} (${result.convergenceScore}% ZOPA)\n${result.executiveSummary}\n\n${result.accordDraft}\nSHA-256 Digest: ${result.accordDigest}`,
    );
    if (ok) {
      setCopiedAccord(true);
      setTimeout(() => setCopiedAccord(false), 2200);
    }
  };

  const ambientBackdropImage =
    backdropMode === 'sanctum' ? ASSETS.conflictChamber : ASSETS.conflictBackdrop;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#09090B] p-5 sm:p-7 space-y-8">
      {/* Architectural Conflict Chamber Ambient Background Layer */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {backdropMode !== 'meridian' ? (
          <motion.img
            key={ambientBackdropImage}
            src={ambientBackdropImage}
            alt=""
            referrerPolicy="no-referrer"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={
              prefersReducedMotion
                ? { opacity: 0.22, scale: 1 }
                : { opacity: 0.24, scale: [1.02, 1.07, 1.02] }
            }
            transition={{
              opacity: { duration: 0.45 },
              scale: { duration: 22, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div
            className="h-full w-full opacity-35"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(212,175,55,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,175,55,0.12) 1px, transparent 1px)',
              backgroundSize: '56px 56px',
            }}
          />
        )}

        {/* Geodesic Calibration Concentric Rings */}
        <svg
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full opacity-30"
        >
          <circle cx="600" cy="300" r="210" fill="none" stroke="rgba(212, 175, 55, 0.22)" strokeDasharray="4 8" />
          <circle cx="600" cy="300" r="340" fill="none" stroke="rgba(255, 255, 255, 0.08)" />
          <path d="M 0 420 Q 600 180 1200 420" fill="none" stroke="rgba(212, 175, 55, 0.16)" strokeWidth="1.2" />
        </svg>

        {/* Measured Contrast Scrim keeping all foreground panels razor-sharp */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/80 via-[#09090B]/75 to-[#09090B]/95" />
      </div>

      {/* Bespoke Animated Mediation Chamber Hero */}
      <div className="relative z-10 grid gap-6 overflow-hidden rounded-xl border border-white/15 bg-[#111114]/92 backdrop-blur-md lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AnimatedImage
            src={ASSETS.conflictChamber}
            alt="SMARTFORX INTELLIGENT · C.E.O THE FOUNDER sovereign arbitration and equilibrium chamber"
            variant="cinematicParallax"
            overlayMode="meridianArc"
            containerClassName="h-full min-h-[250px] w-full"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/20 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                Sovereign Arbitration Sanctum
              </p>
              <p className="mt-1 text-xs text-[#FAFAFA]">
                Multi-Party ZOPA Synthesis &amp; Sealed Settlement Accords
              </p>
            </div>
          </AnimatedImage>
        </div>

        <div className="flex flex-col justify-between gap-4 p-6 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
                <Scale className="h-4 w-4" />
                <span>Autonomous Conflict Resolution &amp; Accord Engine</span>
              </div>

              {/* Chamber Background Selector */}
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#09090B]/90 p-1">
                <span className="inline-flex items-center gap-1 px-2 text-[11px] text-[#71717A] whitespace-nowrap">
                  <Layers className="h-3 w-3 text-[#D4AF37]" />
                  Backdrop
                </span>
                {BACKDROP_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setBackdropMode(mode.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      backdropMode === mode.id
                        ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                        : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <h2 className="mt-2 font-display text-2xl font-bold text-[#FAFAFA]">
              Resolve Institutional, Trade &amp; Multi-Party Deadlocks
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Map opposing stakeholder objectives and red lines to compute overlapping Zones of Possible Agreement (ZOPA), tiered arbitration frameworks, escalation circuit-breakers, and SHA-256 sealed settlement accords.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
            {CONFLICT_PRESETS.map((preset) => (
              <button
                key={preset.disputeTitle}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs text-[#D4D4D8] hover:border-[#D4AF37] hover:text-[#D4AF37] whitespace-nowrap shrink-0"
              >
                {preset.disputeTitle}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: Stakeholder Inputs + Live Mediation Accord Output */}
      <div className="relative z-10 grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleResolveConflict}
          className="space-y-5 rounded-xl border border-white/15 bg-[#111114]/92 backdrop-blur-md p-6 lg:col-span-5"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
            <Handshake className="h-4 w-4 text-[#D4AF37]" />
            <span>1. Stakeholder Positions &amp; Red Lines</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cf-title" className="block text-xs text-[#A1A1AA]">
                Dispute Title
              </label>
              <input
                id="cf-title"
                type="text"
                required
                value={disputeTitle}
                onChange={(e) => setDisputeTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cf-cat" className="block text-xs text-[#A1A1AA]">
                Domain / Category
              </label>
              <input
                id="cf-cat"
                type="text"
                value={conflictCategory}
                onChange={(e) => setConflictCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          {/* Party A */}
          <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#09090B] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-[#D4AF37]">PARTY A STAKEHOLDER</span>
              <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">Leverage {partyALeverage}%</span>
            </div>
            <input
              type="text"
              required
              value={partyAName}
              onChange={(e) => setPartyAName(e.target.value)}
              placeholder="Party A Organization"
              className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              type="text"
              value={partyAObjectives}
              onChange={(e) => setPartyAObjectives(e.target.value)}
              placeholder="Primary Objectives"
              className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs text-[#D4D4D8] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              type="text"
              value={partyARedLines}
              onChange={(e) => setPartyARedLines(e.target.value)}
              placeholder="Non-Negotiable Red Lines"
              className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs text-[#D4D4D8] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              type="range"
              min={10}
              max={100}
              value={partyALeverage}
              onChange={(e) => setPartyALeverage(Number(e.target.value))}
              aria-label="Party A Leverage"
              className="w-full accent-[#D4AF37]"
            />
          </div>

          {/* Party B */}
          <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#09090B] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-[#FAFAFA]">PARTY B COUNTERPARTY</span>
              <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">Leverage {partyBLeverage}%</span>
            </div>
            <input
              type="text"
              required
              value={partyBName}
              onChange={(e) => setPartyBName(e.target.value)}
              placeholder="Party B Organization"
              className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              type="text"
              value={partyBObjectives}
              onChange={(e) => setPartyBObjectives(e.target.value)}
              placeholder="Primary Objectives"
              className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs text-[#D4D4D8] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              type="text"
              value={partyBRedLines}
              onChange={(e) => setPartyBRedLines(e.target.value)}
              placeholder="Non-Negotiable Red Lines"
              className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-1.5 text-xs text-[#D4D4D8] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              type="range"
              min={10}
              max={100}
              value={partyBLeverage}
              onChange={(e) => setPartyBLeverage(Number(e.target.value))}
              aria-label="Party B Leverage"
              className="w-full accent-[#D4AF37]"
            />
          </div>

          <div>
            <label htmlFor="cf-context" className="block text-xs text-[#A1A1AA]">
              Dispute Context &amp; Escalation Brief
            </label>
            <textarea
              id="cf-context"
              rows={3}
              required
              value={contextNotes}
              onChange={(e) => setContextNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="cf-urgency" className="text-[#A1A1AA]">
                Escalation Urgency
              </label>
              <span className="font-mono font-semibold text-amber-400 tabular-nums">{urgencyPct}%</span>
            </div>
            <input
              id="cf-urgency"
              type="range"
              min={10}
              max={100}
              value={urgencyPct}
              onChange={(e) => setUrgencyPct(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#D4AF37]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Synthesizing Binding Accord...
              </>
            ) : (
              'Synthesize Conflict Resolution Accord'
            )}
          </button>

          {savedAccords.length > 0 && (
            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-[#A1A1AA]">Recent Sealed Accords ({savedAccords.length})</p>
              <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto">
                {savedAccords.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setResult(acc)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      result?.id === acc.id
                        ? 'border-[#D4AF37] bg-[#16161B] text-[#FAFAFA]'
                        : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-white/25'
                    }`}
                  >
                    <span className="truncate font-medium">{acc.disputeTitle}</span>
                    <span className="font-mono text-[10px] text-emerald-400 shrink-0 tabular-nums">
                      {acc.convergenceScore}% ZOPA
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Output Mediation Column */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-white/15 bg-[#111114]/92 backdrop-blur-md p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-medium text-[#D4AF37]">2. ZOPA Synthesis &amp; Binding Accord</p>
                <h3 className="mt-0.5 font-display text-lg font-semibold text-[#FAFAFA]">
                  {result ? result.disputeTitle : 'Ready for Multi-Party Mediation'}
                </h3>
              </div>

              {result && (
                <div className="flex flex-wrap items-center gap-2">
                  {savedAccords.length > 1 && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => stepSavedAccord(-1)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                        title="Previous Saved Accord"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Prev
                      </button>
                      <button
                        type="button"
                        onClick={() => stepSavedAccord(1)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
                        title="Next Saved Accord"
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyAccord}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    {copiedAccord ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedAccord ? 'Copied' : 'Copy Accord'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadExecutiveBriefingHtml({
                        title: `Mediation Accord — ${result.disputeTitle}`,
                        organization: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
                        subtitle: `${result.partyAName} ↔ ${result.partyBName} · SHA-256 ${result.accordDigest.slice(0, 16)}...`,
                        metrics: [
                          { label: 'Settlement Convergence', value: `${result.convergenceScore}%` },
                          { label: 'De-escalation Window', value: `${result.deescalationDays} Days` },
                          { label: 'Accord Seal', value: result.accordDigest.slice(0, 12).toUpperCase() },
                        ],
                        sections: [
                          { heading: 'Mediator Executive Diagnosis', body: result.executiveSummary },
                          {
                            heading: 'ZOPA Bridge Terms',
                            body: result.zopaZones
                              .map(
                                (z) =>
                                  `[${z.issue} · +${z.mutualGainPct}% mutual gain]\n${result.partyAName}: ${z.partyAPosition}\n${result.partyBName}: ${z.partyBPosition}\nBridge Terms: ${z.bridgeTerms}`,
                              )
                              .join('\n\n'),
                          },
                          { heading: 'Formal Mediation Accord Draft', body: result.accordDraft },
                        ],
                        filename: `${result.disputeTitle}-Mediation-Accord.html`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Sealed Accord
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
                {error}
              </div>
            )}

            {!error && !result && !loading && (
              <div className="py-16 text-center text-sm text-[#A1A1AA]">
                Choose a dispute preset or enter stakeholder objectives and red lines, then click <strong className="text-[#FAFAFA]">Synthesize Conflict Resolution Accord</strong>.
              </div>
            )}

            {loading && (
              <div className="space-y-4 py-12">
                <div className="h-28 w-full rounded-lg bg-white/5" />
                <div className="h-36 w-full rounded-lg bg-white/5" />
                <div className="h-24 w-full rounded-lg bg-white/5" />
              </div>
            )}

            {result && !loading && (
              <div className="mt-5 space-y-6">
                {/* Summary KPIs */}
                <div className="grid grid-cols-3 gap-4 rounded-lg border border-white/10 bg-[#09090B] p-4">
                  <div>
                    <p className="text-xs text-[#A1A1AA]">ZOPA Convergence</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                      <AnimatedNumber value={result.convergenceScore} suffix="%" />
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A1A1AA]">Target De-escalation</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
                      <AnimatedNumber value={result.deescalationDays} suffix=" Days" />
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A1A1AA]">Accord Verification</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-emerald-400">
                      SHA-256 Sealed
                    </p>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#E4E4D7]">{result.executiveSummary}</p>

                {/* Animated Dual-Party Equilibrium SVG Visualizer */}
                <div className="rounded-lg border border-white/10 bg-[#09090B] p-4">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#D4AF37] truncate max-w-[38%]">{result.partyAName}</span>
                    <span className="text-emerald-400">ZOPA Equilibrium Bridge</span>
                    <span className="text-[#FAFAFA] truncate max-w-[38%] text-right">{result.partyBName}</span>
                  </div>
                  <svg viewBox="0 0 560 120" className="h-28 w-full">
                    <motion.path
                      d="M 48 25 C 160 25, 200 60, 280 60"
                      fill="none"
                      stroke="#D4AF37"
                      strokeWidth="2.4"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.75, ease: 'easeOut' }}
                    />
                    <motion.path
                      d="M 48 95 C 160 95, 200 60, 280 60"
                      fill="none"
                      stroke="#D4AF37"
                      strokeOpacity="0.65"
                      strokeWidth="2"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
                    />
                    <motion.path
                      d="M 512 25 C 400 25, 360 60, 280 60"
                      fill="none"
                      stroke="#FAFAFA"
                      strokeWidth="2.4"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.75, ease: 'easeOut' }}
                    />
                    <motion.path
                      d="M 512 95 C 400 95, 360 60, 280 60"
                      fill="none"
                      stroke="#FAFAFA"
                      strokeOpacity="0.65"
                      strokeWidth="2"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
                    />
                    <circle cx="48" cy="25" r="5" fill="#D4AF37" />
                    <circle cx="48" cy="95" r="5" fill="#D4AF37" />
                    <circle cx="512" cy="25" r="5" fill="#FAFAFA" />
                    <circle cx="512" cy="95" r="5" fill="#FAFAFA" />
                    <polygon
                      points="280,36 304,60 280,84 256,60"
                      fill="#111114"
                      stroke="#34D399"
                      strokeWidth="2"
                    />
                    <text
                      x="280"
                      y="64"
                      textAnchor="middle"
                      fill="#34D399"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {result.convergenceScore}%
                    </text>
                  </svg>
                </div>

                {/* ZOPA Bridge Matrix */}
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-[#A1A1AA]">ZOPA Issue-by-Issue Bridge Terms</p>
                  {result.zopaZones.map((zone, idx) => (
                    <div key={idx} className="rounded-lg border border-white/10 bg-[#09090B] p-4 text-xs">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-[#FAFAFA]">{zone.issue}</span>
                        <span className="font-mono text-emerald-400 tabular-nums">
                          +{zone.mutualGainPct}% Mutual Gain
                        </span>
                      </div>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2 text-[#A1A1AA]">
                        <p>
                          <strong className="text-[#D4AF37]">Party A:</strong> {zone.partyAPosition}
                        </p>
                        <p>
                          <strong className="text-[#FAFAFA]">Party B:</strong> {zone.partyBPosition}
                        </p>
                      </div>
                      <p className="mt-2 border-t border-white/10 pt-2 text-[#E4E4D7]">
                        <strong className="text-emerald-400">Bridge Accord:</strong> {zone.bridgeTerms}
                      </p>
                    </div>
                  ))}
                </div>

                {/* 3 Tiered Settlement Frameworks */}
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#A1A1AA]">Arbitration &amp; Settlement Frameworks</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {result.settlementOptions.map((opt, idx) => {
                      const active = idx === selectedTierIdx;
                      return (
                        <button
                          key={opt.tierLabel + idx}
                          type="button"
                          onClick={() => setSelectedTierIdx(idx)}
                          className={`rounded-lg border p-3 text-left text-xs transition-colors ${
                            active
                              ? 'border-[#D4AF37] bg-[#16161B]'
                              : 'border-white/10 bg-[#09090B] hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="font-mono text-[11px] text-[#D4AF37]">{opt.tierLabel}</span>
                            <span className="font-mono text-[11px] text-emerald-400 tabular-nums">
                              {opt.acceptanceProbabilityPct}%
                            </span>
                          </div>
                          <p className="mt-1 font-semibold text-[#FAFAFA]">{opt.title}</p>
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption && (
                    <div className="rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-4 text-xs space-y-2">
                      <p className="font-semibold text-[#D4AF37]">
                        {selectedOption.tierLabel} — {selectedOption.title}
                      </p>
                      <p className="text-[#FAFAFA] leading-relaxed">{selectedOption.termsSummary}</p>
                      <p className="text-[#D4D4D8]">
                        <strong>Mutual Tradeoffs:</strong> {selectedOption.tradeoffs}
                      </p>
                      <p className="text-emerald-300">
                        <strong>Enforcement Guarantee:</strong> {selectedOption.complianceGuarantees}
                      </p>
                    </div>
                  )}
                </div>

                {/* Binding Safeguard Milestones */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#A1A1AA]">
                    <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
                    <span>Binding Implementation Milestones &amp; Drift Circuit-Breakers</span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {result.bindingMilestones.map((m, i) => (
                      <div key={i} className="rounded-lg border border-white/10 bg-[#09090B] p-3.5 text-xs">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-[#FAFAFA]">{m.phase}</span>
                          <span className="font-mono text-[#D4AF37] tabular-nums">Day +{m.deadlineDays}</span>
                        </div>
                        <p className="mt-1.5 text-[#D4D4D8]">
                          <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
                          {m.verificationRule}
                        </p>
                        <p className="mt-1 text-amber-300/90">
                          <ShieldAlert className="mr-1 inline h-3.5 w-3.5" />
                          Breaker: {m.escalationCircuitBreaker}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Formal Sealed Accord Digest */}
                <div className="rounded-lg border border-white/10 bg-[#09090B] p-4 space-y-2">
                  <p className="font-mono text-[11px] font-semibold text-[#D4AF37]">
                    FORMAL MEDIATION ACCORD MEMO
                  </p>
                  <p className="text-xs leading-relaxed text-[#D4D4D8] whitespace-pre-line">
                    {result.accordDraft}
                  </p>
                  <p className="border-t border-white/10 pt-2 font-mono text-[11px] text-[#71717A] break-all">
                    <span className="text-[#D4AF37]">SHA-256 Accord Digest:</span> {result.accordDigest}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
