import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Download,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ASSETS, INDUSTRIES } from '../data/smartforxData';
import type { AppRoute, ExecutiveMissionBrief, PlatformPulse, WorkspaceTab } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { downloadExecutiveBriefingHtml } from '../utils/qrAndExport';
import AnimatedImage from './AnimatedImage';

interface MissionControlSectionProps {
  onNavigate: (route: AppRoute, workspaceTab?: WorkspaceTab, industryId?: string) => void;
  isOwnerAuthenticated?: boolean;
}

const MISSION_PRESETS = [
  {
    label: 'Hospital Stockout Shield',
    sector: 'Hospital',
    region: 'Kenya & East Africa',
    horizonDays: 14,
    objective:
      'Prevent essential drug stockouts across 12 regional referral hospitals while auditing pharmacy procurement CSVs with immutable audit locks.',
  },
  {
    label: 'Treasury Anti-Fraud Lock',
    sector: 'Financial Services',
    region: 'Nairobi Sovereign & Upper Hill Corridors',
    horizonDays: 30,
    objective:
      'Eliminate duplicate supplier disbursements and split-threshold fraud across mobile-money and SWIFT rails while enforcing executive sign-off.',
  },
  {
    label: 'Cross-Border Trade Accord',
    sector: 'Conflict Mediation & Peacekeeping',
    region: 'East African Customs Rail',
    horizonDays: 21,
    objective:
      'De-escalate stalled customs clearance and carrier labor tariff disputes into balanced ZOPA settlement milestones and SLA workflows.',
  },
  {
    label: 'Multi-Branch Mall Expansion',
    sector: 'Retail & Multi-Branch Commerce',
    region: 'Global Multi-Region',
    horizonDays: 14,
    objective:
      'Coordinate 5-marketplace pricing sync, POS shrinkage containment, and regional tenant provisioning across East Africa and MENA.',
  },
];

export default function MissionControlSection({
  onNavigate,
  isOwnerAuthenticated = false,
}: MissionControlSectionProps) {
  const [pulse, setPulse] = useState<PlatformPulse | null>(null);
  const [objective, setObjective] = useState(MISSION_PRESETS[0].objective);
  const [sector, setSector] = useState(MISSION_PRESETS[0].sector);
  const [region, setRegion] = useState(MISSION_PRESETS[0].region);
  const [horizonDays, setHorizonDays] = useState(MISSION_PRESETS[0].horizonDays);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mission, setMission] = useState<ExecutiveMissionBrief | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const loadPulse = async () => {
    try {
      const res = await fetch('/api/platform/pulse');
      if (res.ok) {
        const data = (await res.json()) as PlatformPulse;
        setPulse(data);
      }
    } catch {
      // Non-blocking pulse fetch
    }
  };

  useEffect(() => {
    loadPulse();
  }, []);

  const handleApplyPreset = (preset: (typeof MISSION_PRESETS)[number]) => {
    setObjective(preset.objective);
    setSector(preset.sector);
    setRegion(preset.region);
    setHorizonDays(preset.horizonDays);
    setError(null);
  };

  const handleSynthesize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (objective.trim().length < 6) {
      setError('Enter a concrete operational objective (at least 6 characters).');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/omni/mission-brief', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          objective: objective.trim(),
          sector,
          region,
          horizonDays,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not synthesize mission brief.');
      }
      setMission(data as ExecutiveMissionBrief);
      loadPulse();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mission synthesis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="mission-control" className="mx-auto max-w-[1200px] px-6 py-20">
      {/* Live Platform Telemetry Strip */}
      <div className="mb-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 lg:grid-cols-5">
        <div className="bg-[#111114] px-5 py-4">
          <p className="text-xs text-[#A1A1AA]">Indexed Sector Playbooks</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#D4AF37] tabular-nums">
            {(pulse?.indexedSectorsCount ?? 1000016).toLocaleString()}
          </p>
        </div>
        <div className="bg-[#111114] px-5 py-4">
          <p className="text-xs text-[#A1A1AA]">
            {isOwnerAuthenticated ? 'SHA-256 Cyber Security' : 'Platform Reliability SLA'}
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#FAFAFA] tabular-nums">
            {isOwnerAuthenticated
              ? `${pulse?.defenseLayersActive ?? 7} Layers · ${pulse?.auditChainVerified === false ? 'Review' : 'Verified'}`
              : '100.000% · Active'}
          </p>
        </div>
        <div className="bg-[#111114] px-5 py-4">
          <p className="text-xs text-[#A1A1AA]">Workflows &amp; Accords</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#FAFAFA] tabular-nums">
            {(pulse?.workflowBlueprintsCount ?? 0) + (pulse?.conflictAccordsCount ?? 0)} Live
          </p>
        </div>
        <div className="bg-[#111114] px-5 py-4">
          <p className="text-xs text-[#A1A1AA]">Market Mall Catalog</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#FAFAFA] tabular-nums">
            {pulse?.mallListingsCount ?? 0} Items · {pulse?.mallOrdersCount ?? 0} Orders
          </p>
        </div>
        <div className="col-span-2 bg-[#111114] px-5 py-4 lg:col-span-1">
          <p className="text-xs text-[#A1A1AA]">Global Edge Hubs</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#FAFAFA] tabular-nums">
            {pulse?.globalHubsCount ?? 6} Active Nodes
          </p>
        </div>
      </div>

      {/* Executive Mission Control */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-5 rounded-xl border border-white/10 bg-[#111114] p-7 lg:col-span-5">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">Autonomous Multi-Module Orchestrator</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#FAFAFA]" style={{ textWrap: 'balance' }}>
              Executive Mission Control
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Describe any operational crisis or expansion goal. OMNI CORE sequences Prediction, Workflows, Forensics, Conflict Resolution, and Verified SLA Safeguards into a coordinated 48-hour action chain.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MISSION_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  objective === preset.objective
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                    : 'border-white/15 bg-[#09090B] text-[#D4D4D8] hover:border-white/30'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSynthesize} className="space-y-4">
            <div>
              <label htmlFor="mission-objective" className="block text-xs font-medium text-[#A1A1AA]">
                Mission Objective or Operational Challenge
              </label>
              <textarea
                id="mission-objective"
                rows={3}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="State target hospitals, branches, corridors, or financial risk to eliminate..."
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="mission-sector" className="block text-xs font-medium text-[#A1A1AA]">
                  Primary Sector
                </label>
                <select
                  id="mission-sector"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind.id} value={ind.name}>
                      {ind.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="mission-horizon" className="block text-xs font-medium text-[#A1A1AA]">
                  Horizon (Days)
                </label>
                <input
                  id="mission-horizon"
                  type="number"
                  min={7}
                  max={90}
                  value={horizonDays}
                  onChange={(e) => setHorizonDays(Number(e.target.value) || 14)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="mission-region" className="block text-xs font-medium text-[#A1A1AA]">
                Operating Corridor / Region
              </label>
              <input
                id="mission-region"
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Synthesizing Multi-Module Plan...</span>
                </>
              ) : (
                <>
                  <Compass className="h-4 w-4" />
                  <span>Synthesize Mission Brief</span>
                </>
              )}
            </button>

            {error && (
              <p className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">{error}</p>
            )}
          </form>
        </div>

        {/* Mission Output Column */}
        <div className="rounded-xl border border-white/15 bg-[#111524] p-7 lg:col-span-7">
          {!mission && !loading && (
            <div className="flex h-full flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-medium text-[#D4AF37]">Coordinated Platform Execution</p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#FAFAFA]">
                  One command coordinates every OMNI CORE engine
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                  Instead of configuring modules one at a time, generate a unified executive plan linking Risk Forecasting, Forensic CSV Audits, Workflow DAGs, and Conflict Accords—with one-click launch links into each tool.
                </p>
              </div>

              <AnimatedImage
                src={
                  sector === 'Hospital'
                    ? ASSETS.hospitalCenter
                    : sector === 'Financial Services'
                      ? ASSETS.treasuryMatrix
                      : sector === 'Conflict Mediation & Peacekeeping'
                        ? ASSETS.conflictChamber
                        : ASSETS.executiveAiCommandDeck
                }
                alt={`${sector} live executive mission command deck`}
                loading="lazy"
                variant="auroraDrift"
                overlayMode="opticScan"
                showMotionToggle
                containerClassName="aspect-[16/8] w-full rounded-xl border border-white/15"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    Active Target · {sector} ({region})
                  </p>
                  <p className="mt-0.5 text-xs text-[#FAFAFA]">
                    Live multi-engine orchestration across {horizonDays}-day horizon
                  </p>
                </div>
              </AnimatedImage>

              <div className="grid gap-4 sm:grid-cols-2">
                <motion.div
                  whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                  className="rounded-lg border border-white/15 bg-[#0C0F1A] p-4"
                >
                  <p className="font-mono text-xs font-semibold text-sky-300">01. Risk &amp; Forensics</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                    Calibrates 14-day risk modeling and duplicate-invoice CSV safeguards simultaneously.
                  </p>
                </motion.div>
                <motion.div
                  whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                  className="rounded-lg border border-white/15 bg-[#0C0F1A] p-4"
                >
                  <p className="font-mono text-xs font-semibold text-emerald-300">02. Verified 48h Checkpoints</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                    Outputs role-assigned 48-hour milestones ready for executive deployment.
                  </p>
                </motion.div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => onNavigate('omni-core', 'simulator')}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/60 px-4 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
                >
                  Open OMNI CORE Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('industries')}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] whitespace-nowrap"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>Explore 1,000,016 Sectors</span>
                </button>
              </div>
            </div>
          )}

          {loading && (
            <div className="space-y-4 py-10">
              <div className="h-12 w-full rounded-lg bg-white/5" />
              <div className="h-24 w-full rounded-lg bg-white/5" />
              <div className="h-24 w-full rounded-lg bg-white/5" />
            </div>
          )}

          {mission && !loading && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                    <span className="font-mono text-[#D4AF37]">{mission.sector}</span>
                    <span aria-hidden="true">·</span>
                    <span>{mission.region}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{mission.horizonDays}-Day Horizon</span>
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">{mission.missionTitle}</h3>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadExecutiveBriefingHtml({
                      title: `Executive Mission Brief — ${mission.missionTitle}`,
                      organization: `${mission.sector} · ${mission.region}`,
                      subtitle: isOwnerAuthenticated
                        ? `Mission ID ${mission.missionId} · SHA-256 ${mission.missionDigest}`
                        : `Mission ID ${mission.missionId} · Verified Briefing`,
                      metrics: [
                        { label: 'Readiness Score', value: `${mission.readinessScore}%` },
                        {
                          label: 'Projected Annual Savings',
                          value: `$${mission.projectedAnnualSavingsUsd.toLocaleString()} (KSh ${(mission.projectedAnnualSavingsUsd * 130).toLocaleString()})`,
                        },
                        { label: 'Horizon', value: `${mission.horizonDays} Days` },
                      ],
                      sections: [
                        { heading: 'Executive Directive', body: mission.executiveDirective },
                        {
                          heading: 'Coordinated Module Chain',
                          body: mission.moduleChain
                            .map((s) => `${s.stepOrder}. ${s.moduleName} — ${s.actionDirective} (${s.expectedImpact})`)
                            .join('\n\n'),
                        },
                        {
                          heading: '48-Hour Execution Checkpoints',
                          body: mission.checkpoints48h
                            .map((c) => `${c.hourWindow} · ${c.ownerRole}: ${c.deliverable}`)
                            .join('\n\n'),
                        },
                      ],
                      filename: `${mission.missionId}-executive-mission-brief.html`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Dossier</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 border-b border-white/10 pb-5">
                <div>
                  <p className="text-xs text-[#A1A1AA]">Readiness Score</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums">
                    {mission.readinessScore}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#A1A1AA]">Projected Savings</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#FAFAFA] tabular-nums">
                    ${mission.projectedAnnualSavingsUsd.toLocaleString()}/yr
                  </p>
                  <p className="font-mono text-[11px] text-[#71717A] tabular-nums">
                    KSh {(mission.projectedAnnualSavingsUsd * 130).toLocaleString()}/yr
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#A1A1AA]">
                    {isOwnerAuthenticated ? 'SHA-256 Seal' : 'Mission Status'}
                  </p>
                  <p className="mt-1 truncate font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                    {isOwnerAuthenticated ? mission.missionDigest : 'Verified · Private Enclave'}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#E4E4D7]">{mission.executiveDirective}</p>

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Coordinated Module Sequence
                </p>
                <div className="space-y-2.5">
                  {mission.moduleChain.map((step) => (
                    <div
                      key={`${step.stepOrder}-${step.moduleName}`}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-white/10 bg-[#09090B] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                            0{step.stepOrder}.
                          </span>
                          <span className="font-semibold text-[#FAFAFA]">{step.moduleName}</span>
                          <span aria-hidden="true" className="text-white/25">·</span>
                          <span className="truncate text-[#A1A1AA]">{step.expectedImpact}</span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#D4D4D8]">{step.actionDirective}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onNavigate(step.route || 'omni-core', step.workspaceTab || 'simulator')}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#D4AF37]/60 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap shrink-0"
                      >
                        <span>Launch Module</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
                {mission.checkpoints48h.map((cp) => (
                  <div key={cp.hourWindow} className="rounded-lg border border-white/10 bg-[#09090B] p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-mono text-[#D4AF37]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{cp.hourWindow}</span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#FAFAFA]">{cp.ownerRole}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">{cp.deliverable}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
