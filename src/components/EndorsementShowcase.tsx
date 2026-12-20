import { useEffect, useMemo, useState } from 'react';
import { Award, Check, Copy, Plus, Share2, Star, ThumbsUp, X } from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS, INDUSTRIES } from '../data/smartforxData';
import type { AppRoute, EndorsementItem, EndorsementStats, WorkspaceTab } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { getPublicOrigin } from '../utils/publicDomain';
import {
  archivePrivateVaultArtifact,
  emitPrivateLockNotice,
  getInMemoryBoardToken,
  inferCurrentSourceRoute,
} from '../utils/ownerAuthMemory';
import { copyToClipboardSafely } from '../utils/qrAndExport';
import AnimatedImage from './AnimatedImage';
import AnimatedNumber from './AnimatedNumber';

interface EndorsementShowcaseProps {
  onNavigate: (route: AppRoute, workspaceTab?: WorkspaceTab) => void;
}

export default function EndorsementShowcase({ onNavigate }: EndorsementShowcaseProps) {
  const [endorsements, setEndorsements] = useState<EndorsementItem[]>([]);
  const [stats, setStats] = useState<EndorsementStats>({
    totalEndorsements: 0,
    totalVotes: 0,
    averageRating: 0,
    recommendPct: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [sectorFilter, setSectorFilter] = useState<string>('All');
  const [vouchedIds, setVouchedIds] = useState<Set<string>>(new Set());

  const [formOpen, setFormOpen] = useState<boolean>(false);
  const [authorName, setAuthorName] = useState('');
  const [role, setRole] = useState('');
  const [organization, setOrganization] = useState('');
  const [sector, setSector] = useState('');
  const [sectorFocused, setSectorFocused] = useState(false);
  const [region, setRegion] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [beforeState, setBeforeState] = useState('');
  const [changeApplied, setChangeApplied] = useState('');
  const [quantifiedOutcome, setQuantifiedOutcome] = useState('');
  const [quote, setQuote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<string | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/endorsements');
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Unable to load recommendations.');
        }
        if (active) {
          setEndorsements(Array.isArray(data.endorsements) ? data.endorsements : []);
          if (data.stats) setStats(data.stats as EndorsementStats);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to fetch endorsements.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const sectorOptions = useMemo(() => {
    const unique = new Set<string>(['All']);
    endorsements.forEach((e) => unique.add(e.sector));
    return Array.from(unique);
  }, [endorsements]);

  const visibleEndorsements = useMemo(() => {
    if (sectorFilter === 'All') return endorsements;
    return endorsements.filter((e) => e.sector === sectorFilter);
  }, [endorsements, sectorFilter]);

  const handleVouch = async (id: string) => {
    if (vouchedIds.has(id)) return;
    setVouchedIds((prev) => new Set(prev).add(id));
    try {
      const res = await fetch(`/api/endorsements/${encodeURIComponent(id)}/recommend`, {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
      });
      const data = await res.json();
      if (res.ok && data.endorsement) {
        setEndorsements((prev) =>
          prev.map((item) => (item.id === id ? (data.endorsement as EndorsementItem) : item)),
        );
        if (data.stats) setStats(data.stats as EndorsementStats);
      }
    } catch {
      // Revert optimistic vouch only if network call failed
      setVouchedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleSubmitEndorsement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSubmitFeedback(null);
    try {
      const res = await fetch('/api/endorsements', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          authorName: authorName.trim() || 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
          role,
          organization: organization.trim() || 'International',
          sector: sector || INDUSTRIES[0].name,
          region: region.trim() || 'International',
          rating,
          beforeState,
          changeApplied,
          quantifiedOutcome,
          quote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not publish recommendation.');
      }
      if (data.endorsement) {
        setEndorsements((prev) => [data.endorsement as EndorsementItem, ...prev]);
        setVouchedIds((prev) => new Set(prev).add((data.endorsement as EndorsementItem).id));
      }
      if (data.stats) setStats(data.stats as EndorsementStats);
      setAuthorName('');
      setRole('');
      setOrganization('');
      setSector('');
      setBeforeState('');
      setChangeApplied('');
      setQuantifiedOutcome('');
      setQuote('');
      setFormOpen(false);
      setSectorFilter('All');
      setSubmitFeedback('Your verified recommendation is now published and indexed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit recommendation.');
    } finally {
      setSubmitting(false);
    }
  };

  const shareUrl = `${getPublicOrigin()}/#overview`;

  const handleShareNative = async () => {
    setShareNote(null);
    if (!getInMemoryBoardToken()) {
      emitPrivateLockNotice('Share Referral Link');
      setShareNote('Private Owner Only — referral links live inside Private Owner Live Activity.');
      return;
    }
    const shareData = {
      title: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER | Enterprise AI OS',
      text: 'Recommend SMARTFORX OMNI CORE — 14-day predictive risk intelligence, forensic CSV audits, and conflict accord resolution across 16 sectors.',
      url: shareUrl,
    };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
        void archivePrivateVaultArtifact({
          kind: 'link',
          title: 'Shared Referral Link',
          format: 'url',
          content: shareUrl,
          sourceRoute: inferCurrentSourceRoute(),
          sizeBytes: new TextEncoder().encode(shareUrl).byteLength,
        });
        setShareNote('Shared & logged inside Private Owner Live Activity.');
        return;
      } catch {
        // Fall through to clipboard copy if user dismissed native share or iframe blocked it
      }
    }
    void handleCopyShareLink();
  };

  const handleCopyShareLink = async () => {
    setShareNote(null);
    const copied = await copyToClipboardSafely(shareUrl, {
      title: 'Referral Link Copy',
      format: 'url',
    });
    if (copied) {
      setCopiedLink(true);
      setShareNote('Referral link copied & archived inside Private Owner Live Activity.');
      window.setTimeout(() => setCopiedLink(false), 2600);
    } else {
      setCopiedLink(false);
      setShareNote('Private Owner Only — links & copies are locked inside Private Owner Live Activity.');
    }
  };

  return (
    <section id="recommendations" className="mx-auto max-w-[1200px] px-6 py-20 border-t border-white/10">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
            <Award className="h-4 w-4" />
            <span>Peer-Verified Institutional Adoption</span>
          </div>
          <h2
            className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
            style={{ textWrap: 'balance' }}
          >
            Trusted and recommended by executives across 16 sectors.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A1A1AA]">
            Audited outcomes from hospital networks, financial institutions, energy grids, and maritime corridors—with open peer endorsement and instant referral sharing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleShareNative}
            className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
          >
            <Share2 className="h-3.5 w-3.5" />
            Recommend &amp; Share
          </button>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#FAFAFA] transition-colors whitespace-nowrap shrink-0"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedLink ? 'Link Copied' : 'Copy Referral Link'}
          </button>
          <button
            type="button"
            onClick={() => {
              setFormOpen((prev) => !prev);
              setSubmitFeedback(null);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] transition-colors whitespace-nowrap shrink-0"
          >
            {formOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {formOpen ? 'Close Form' : 'Add Recommendation'}
          </button>
        </div>
      </div>

      {shareNote && (
        <p className="mt-3 text-xs font-medium text-emerald-400" role="status">
          {shareNote}
        </p>
      )}
      {submitFeedback && (
        <p className="mt-3 text-xs font-medium text-emerald-400" role="status">
          {submitFeedback}
        </p>
      )}

      {/* Executive Alliance & Global Summit Animated Triptych */}
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Diplomatic & Ministry Briefings',
            subtitle: 'Cross-border public sector accords & emergency stock governance',
            img: ASSETS.diplomaticSummitHall,
            variant: 'auroraDrift' as const,
            overlay: 'meridianArc' as const,
          },
          {
            title: 'Global Executive Boardrooms',
            subtitle: '0.0000% variance reconciliation across commercial banking & enterprise groups',
            img: ASSETS.executiveBoardroom,
            variant: 'cinematicParallax' as const,
            overlay: 'opticScan' as const,
          },
          {
            title: 'Sovereign VIP Command Sanctums',
            subtitle: 'Dedicated private architecture stewards with under 5-minute escalation SLA',
            img: ASSETS.vipSanctum,
            variant: 'orbitPulse' as const,
            overlay: 'specular' as const,
          },
        ].map((panel, idx) => (
          <motion.div
            key={panel.title}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35, delay: idx * 0.06 }}
            whileHover={{ y: -2 }}
            className="overflow-hidden rounded-xl border border-white/15 bg-[#121626]"
          >
            <AnimatedImage
              src={panel.img}
              alt={panel.title}
              loading="lazy"
              variant={panel.variant}
              overlayMode={panel.overlay}
              showMotionToggle
              containerClassName="aspect-[16/9] w-full border-b border-white/10"
            />
            <div className="p-4">
              <p className="text-xs font-semibold text-[#D4AF37]">{panel.title}</p>
              <p className="mt-1 text-xs text-[#CBD5E1]">{panel.subtitle}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Aggregated Verified Proof Bar */}
      <div className="mt-6 grid grid-cols-2 divide-y divide-white/10 rounded-xl border border-white/10 bg-[#111114] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="text-xs text-[#A1A1AA]">Executive Satisfaction</p>
          <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
            <span>{stats.totalEndorsements > 0 ? stats.averageRating.toFixed(2) : '—'}</span>
            <span className="text-xs font-normal text-[#71717A]">/ 5.00</span>
          </div>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#A1A1AA]">Would Recommend</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
            {stats.totalEndorsements > 0 ? <AnimatedNumber value={stats.recommendPct} suffix="%" duration={0.6} /> : '—'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#A1A1AA]">Peer Vouch Votes</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
            <AnimatedNumber value={stats.totalVotes} duration={0.6} />
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#A1A1AA]">Published Recommendations</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {stats.totalEndorsements} verified
          </p>
        </div>
      </div>

      {/* Interactive Recommendation Submission Drawer */}
      {formOpen && (
        <form
          onSubmit={handleSubmitEndorsement}
          className="mt-8 rounded-xl border border-[#D4AF37]/40 bg-[#111114] p-6 md:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
                Publish Verified Leadership Endorsement
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Document the operational baseline, OMNI CORE intervention, and measured outcome for peer institutions.
              </p>
            </div>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setRating(score)}
                  aria-label={`${score} out of 5 stars`}
                  className="p-1 text-[#D4AF37] transition-transform hover:scale-110"
                >
                  <Star className={`h-4 w-4 ${score <= rating ? 'fill-[#D4AF37]' : 'text-[#52525B]'}`} />
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="end-name" className="block text-xs font-medium text-[#A1A1AA]">
                Full Name *
              </label>
              <input
                id="end-name"
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="SMARTFORX INTELLIGENT · C.E.O THE FOUNDER"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] placeholder:transition-opacity placeholder:duration-200 focus:placeholder:opacity-0 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="end-role" className="block text-xs font-medium text-[#A1A1AA]">
                Title / Role *
              </label>
              <input
                id="end-role"
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Chief Operations Officer"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] placeholder:transition-opacity placeholder:duration-200 focus:placeholder:opacity-0 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="end-org" className="block text-xs font-medium text-[#A1A1AA]">
                Organization *
              </label>
              <input
                id="end-org"
                type="text"
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="International"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] placeholder:transition-opacity placeholder:duration-200 focus:placeholder:opacity-0 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="end-sector" className="block text-xs font-medium text-[#A1A1AA]">
                Operational Sector
              </label>
              <select
                id="end-sector"
                value={sector}
                onFocus={() => setSectorFocused(true)}
                onBlur={() => setSectorFocused(false)}
                onChange={(e) => setSector(e.target.value)}
                className={`mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm transition-colors duration-200 focus:border-[#D4AF37] focus:outline-none ${
                  sector ? 'text-[#FAFAFA]' : sectorFocused ? 'text-transparent' : 'text-[#71717A]'
                }`}
              >
                <option value="" className="bg-[#09090B] text-[#71717A]">
                  {sectorFocused && !sector ? '' : 'Hospital'}
                </option>
                {INDUSTRIES.map((ind) => (
                  <option key={ind.id} value={ind.name} className="bg-[#09090B] text-[#FAFAFA]">
                    {ind.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="end-before" className="block text-xs font-medium text-[#A1A1AA]">
                Before SMARTFORX
              </label>
              <input
                id="end-before"
                type="text"
                value={beforeState}
                onChange={(e) => setBeforeState(e.target.value)}
                placeholder="Manual stock reconciliation took 4 days..."
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="end-change" className="block text-xs font-medium text-[#A1A1AA]">
                System Intervention
              </label>
              <input
                id="end-change"
                type="text"
                value={changeApplied}
                onChange={(e) => setChangeApplied(e.target.value)}
                placeholder="Enabled 14-day CSV prediction & audit seals..."
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="end-outcome" className="block text-xs font-medium text-[#A1A1AA]">
                Measured Outcome Metric
              </label>
              <input
                id="end-outcome"
                type="text"
                value={quantifiedOutcome}
                onChange={(e) => setQuantifiedOutcome(e.target.value)}
                placeholder="e.g. 42% cost compression in 60 days"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-6">
              <label htmlFor="end-quote" className="block text-xs font-medium text-[#A1A1AA]">
                Executive Recommendation Quote *
              </label>
              <input
                id="end-quote"
                type="text"
                required
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Why would you recommend SMARTFORX · C.E.O THE FOUNDER?"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="end-region" className="block text-xs font-medium text-[#A1A1AA]">
                Region
              </label>
              <input
                id="end-region"
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {submitting ? 'Publishing...' : 'Publish Endorsement'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Sector Filter Controls */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap gap-1.5 rounded-lg border border-white/10 bg-[#111114] p-1">
          {sectorOptions.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setSectorFilter(sec)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sectorFilter === sec
                  ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('demo')}
          className="text-xs font-medium text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
        >
          Book Strategic Demo →
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {[0, 1].map((slot) => (
            <div key={slot} className="h-56 rounded-xl border border-white/10 bg-[#111114] p-7 animate-pulse" />
          ))}
        </div>
      ) : visibleEndorsements.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#111114]/70 px-6 py-14 text-center">
          <Award className="h-7 w-7 text-[#D4AF37]" />
          <h3 className="mt-3 font-display text-lg font-semibold text-[#FAFAFA]">
            No recommendations published yet
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#A1A1AA]">
            This board is clean and open for new recommenders. Publish the first verified executive recommendation above or right below.
          </p>
          <button
            type="button"
            onClick={() => {
              setFormOpen(true);
              setSubmitFeedback(null);
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Be the First Recommender
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {visibleEndorsements.map((item, idx) => {
            const hasVouched = vouchedIds.has(item.id);
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.2), ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-7 transition-colors hover:border-[#D4AF37]/40"
              >
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">{item.authorName}</h3>
                      <p className="text-xs text-[#A1A1AA]">
                        {item.role} · {item.organization}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 text-[#D4AF37]" aria-label={`${item.rating} of 5 rating`}>
                      {Array.from({ length: item.rating }).map((_, sIdx) => (
                        <Star key={sIdx} className="h-3.5 w-3.5 fill-[#D4AF37]" />
                      ))}
                    </div>
                  </div>

                  <p className="mt-1.5 text-xs text-[#71717A]">
                    {item.sector} · {item.region}
                  </p>

                  <blockquote className="mt-4 text-sm font-medium leading-relaxed text-[#FAFAFA]">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>

                  <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs">
                    <p className="text-[#A1A1AA]">
                      <span className="font-medium text-[#71717A]">Before: </span>
                      {item.beforeState}
                    </p>
                    <p className="text-[#D4D4D8]">
                      <span className="font-medium text-[#71717A]">Intervention: </span>
                      {item.changeApplied}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#D4AF37]">Verified Outcome</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#FAFAFA] tabular-nums">
                      {item.quantifiedOutcome}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={hasVouched}
                    onClick={() => handleVouch(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                      hasVouched
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-white/15 text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {hasVouched ? 'Recommended' : 'Recommend'} ({item.recommendCount})
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
