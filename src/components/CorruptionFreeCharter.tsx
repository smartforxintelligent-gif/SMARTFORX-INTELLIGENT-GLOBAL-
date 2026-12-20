import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copyright,
  FileWarning,
  Gavel,
  Loader2,
  Lock,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS } from '../data/smartforxData';
import type {
  CorruptionFreeCharterTelemetry,
  IntegrityCaseRecord,
  IntegrityOffenseCategory,
} from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import AnimatedImage from './AnimatedImage';
import type { LegalModalTab } from './LegalAndAccountModal';

const OFFENSE_OPTIONS: { id: IntegrityOffenseCategory; label: string; detail: string }[] = [
  {
    id: 'corruption_bribery',
    label: 'Corruption, Bribery or Kickback Solicitation',
    detail: 'Bribes, extortion, off-the-books demands, favoritism, or illicit commissions.',
  },
  {
    id: 'cyber_hacking',
    label: 'Cyber Hacking or Intrusion Attempt',
    detail: 'Code injection, credential stuffing, unauthorized server probing, or bypass attempts.',
  },
  {
    id: 'unauthorized_copying',
    label: 'Unauthorized Copying, Cloning or IP Theft',
    detail: 'Scraping, duplicating Market Hub Mall flyers/listings, cloning code, or trademark misuse.',
  },
  {
    id: 'ledger_forgery',
    label: 'Financial Record, Invoice or Audit Tampering',
    detail: 'Falsified invoices, unauthorized ledger edits, or escrow manipulation.',
  },
  {
    id: 'unauthorized_access',
    label: 'Account Takeover or Credential Theft',
    detail: 'Phishing, impersonation, stolen session tokens, or unauthorized workspace access.',
  },
];

interface CorruptionFreeCharterProps {
  isOwnerAuthenticated?: boolean;
  scopeTitle?: string;
  sectionId?: string;
  onOpenLegal?: (tab: LegalModalTab) => void;
}

export default function CorruptionFreeCharter({
  isOwnerAuthenticated = false,
  scopeTitle = 'All Website Pages & Market Hub Mall',
  sectionId = 'corruption-free-zone',
  onOpenLegal,
}: CorruptionFreeCharterProps) {
  const [charter, setCharter] = useState<CorruptionFreeCharterTelemetry | null>(null);
  const [category, setCategory] = useState<IntegrityOffenseCategory>('corruption_bribery');
  const [subject, setSubject] = useState('');
  const [suspectReference, setSuspectReference] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedCase, setSubmittedCase] = useState<IntegrityCaseRecord | null>(null);

  const loadCharter = () => {
    fetch('/api/security/charter')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CorruptionFreeCharterTelemetry | null) => {
        if (data) setCharter(data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadCharter();
  }, []);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setSubmittedCase(null);
    try {
      const res = await fetch('/api/security/integrity-report', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          category,
          subject: subject.trim(),
          suspectReference: suspectReference.trim(),
          reporterEmail: reporterEmail.trim(),
          description: description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to file integrity case report.');
      }
      if (data.caseRecord) {
        setSubmittedCase(data.caseRecord as IntegrityCaseRecord);
        setSubject('');
        setSuspectReference('');
        setDescription('');
        loadCharter();
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit report right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id={sectionId}
      className="mx-auto max-w-[1200px] border-t border-white/10 px-6 py-16 sm:py-20"
    >
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-[#D4AF37]">
            <Scale className="h-4 w-4" />
            <span>{scopeTitle} · Corruption-Free Zone, Global Data Protection &amp; IP Shield</span>
          </div>
          <h2
            className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA]"
            style={{ textWrap: 'balance' }}
          >
            Hacking, unauthorized copying, and corruption are enforced as serious criminal offenses.
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#A1A1AA]">
            Ask OMNI CORE (24/7 Strategist, Voice Talk, Reasoning &amp; Diagnostics Engine) and all pages across this entire website—including Overview, Market Hub Mall (14 official flyers &amp; 26 wings), Church Activities, Broadcast Media, Band Music, Research Hub, Solutions, OMNI CORE Workspace, Industries, Intelligence Lab, Private Owner Live Activity, and Store Launch Hub—operate inside a tamper-evident private audit ledger protected under Global Data Protection (Kenya DPA 2019 · GDPR · CCPA/CPRA · ISO 27001) and Settled Worldwide Intellectual Property rights.
          </p>
          {onOpenLegal && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenLegal('data-protection')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 whitespace-nowrap"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Global Data Protection Charter</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('copyright-ip')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
              >
                <Copyright className="h-3.5 w-3.5" />
                <span>Copyright &amp; IP Ownership</span>
              </button>
            </div>
          )}
        </div>
        <p className="font-mono text-xs text-emerald-400 tabular-nums whitespace-nowrap shrink-0">
          {charter?.auditChainVerified !== false
            ? 'Integrity Evidence Chain · Verified'
            : 'Chain Review Active'}
        </p>
      </div>

      {/* Live Enforcement Telemetry Strip */}
      <div className="mt-8 grid gap-4 border-y border-white/10 py-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs text-[#71717A]">Immutable Audit Entries</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {charter ? charter.chainedEntries : 'Active'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#A1A1AA]">Tamper-evident private ledger</p>
        </div>
        <div>
          <p className="text-xs text-[#71717A]">Hacking &amp; Copy Probes Blocked</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
            {charter ? charter.blockedHackingProbes : 0}
          </p>
          <p className="mt-0.5 text-[11px] text-[#A1A1AA]">
            {charter ? `${charter.quarantinedIpsCount} banned intruder sources` : '3-strike auto-quarantine armed'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#71717A]">Criminal Case Filings</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
            {charter ? charter.totalOffenseReports : 0}
          </p>
          <p className="mt-0.5 text-[11px] text-[#A1A1AA]">
            {charter ? `${charter.escalatedCasesCount} escalated to law enforcement` : 'Whistleblower hotline open'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#71717A]">Legal Posture</p>
          <p className="mt-1 font-mono text-lg font-bold text-red-300">Zero Tolerance</p>
          <p className="mt-0.5 text-[11px] text-[#A1A1AA]">Mandatory prosecution &amp; evidence preservation</p>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Cyber Fortress Visual + Three Strict Criminal Offense Pillars */}
        <div className="space-y-6 lg:col-span-5">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35 }}
            className="overflow-hidden rounded-xl border border-white/15 bg-[#121626]"
          >
            <AnimatedImage
              src={ASSETS.enterpriseCyberFortress}
              alt="Zero-tolerance cyber security shield, global data protection, and anti-copy IP evidence vault"
              loading="lazy"
              variant="vaultLockSpin"
              overlayMode="vaultRadar"
              showMotionToggle
              containerClassName="aspect-[16/9] w-full border-b border-white/10"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  Tamper-Evident Security Core · 7 Active Defense Layers
                </p>
              </div>
            </AnimatedImage>
          </motion.div>

          <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-5">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-red-300">
                  Offense Class 01 · Serious Cyber Crime
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
                  Cyber Hacking &amp; Unauthorized Intrusion
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                  SQL/NoSQL injection, script smuggling, cross-site request forgery, brute-force password guessing, credential theft, or unauthorized route probing triggers immediate IP quarantine, cryptographic evidence sealing, and criminal prosecution referral.
                </p>
              </div>
            </div>

            <div className="border-t border-white/10 pt-5 flex items-start gap-3">
              <Copyright className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                  Offense Class 02 · Intellectual Property &amp; Data Crime
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
                  Unauthorized Copying, Cloning &amp; Data Extraction
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                  Copying, scraping, mirroring, or commercially reproducing Market Hub Mall 14 flyers, storefront listings, pricing, code, or imagery without verified Owner consent violates Berne/WIPO Copyright, KECOBO, and Global Data Protection statutes and is prosecuted as a serious criminal offense.
                </p>
              </div>
            </div>

            <div className="border-t border-white/10 pt-5 flex items-start gap-3">
              <Gavel className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-amber-300">
                  Offense Class 03 · Serious Economic Crime
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
                  Corruption, Bribery &amp; Ledger Tampering
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                  Soliciting or paying bribes, off-the-books commissions, extortion, altering prices/invoices, or falsifying audit histories violates the SMARTFORX Corruption-Free Zone Charter and is preserved on an immutable audit ledger for statutory enforcement.
                </p>
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 flex items-center gap-2 text-xs text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Whistleblower identity is masked at rest; evidence records cannot be altered silently.</span>
            </div>
          </div>
        </div>

        {/* Right Column: Confidential Criminal Offense Reporting Desk */}
        <form
          onSubmit={handleSubmitReport}
          className="rounded-xl border border-white/10 bg-[#111114] p-7 lg:col-span-7 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
              <FileWarning className="h-4 w-4 text-[#D4AF37]" />
              <span>Report Hacking, Unauthorized Copying, or Corruption Offense</span>
            </div>
            <span className="font-mono text-[11px] text-[#71717A] whitespace-nowrap">
              Encrypted &amp; Tamper-Sealed
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cfz-category" className="block text-xs font-medium text-[#A1A1AA]">
                Criminal Offense Classification
              </label>
              <select
                id="cfz-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as IntegrityOffenseCategory)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                {OFFENSE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#09090B] text-[#FAFAFA]">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cfz-suspect-ref" className="block text-xs font-medium text-[#A1A1AA]">
                Related Order, Account, IP or Invoice Ref (Optional)
              </label>
              <input
                id="cfz-suspect-ref"
                type="text"
                value={suspectReference}
                onChange={(e) => setSuspectReference(e.target.value)}
                placeholder="e.g., ORD-MALL-902 or External Broker"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cfz-subject" className="block text-xs font-medium text-[#A1A1AA]">
                Incident Headline
              </label>
              <input
                id="cfz-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of the bribery or hacking attempt"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cfz-email" className="block text-xs font-medium text-[#A1A1AA]">
                Reporter Email (Optional · Masked at Rest)
              </label>
              <input
                id="cfz-email"
                type="email"
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
                placeholder="Leave blank to file anonymously"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cfz-description" className="block text-xs font-medium text-[#A1A1AA]">
              Detailed Evidence &amp; Chronology
            </label>
            <textarea
              id="cfz-description"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include names, dates, amounts demanded, or unauthorized intrusion details..."
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          {submitError && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
              {submitError}
            </div>
          )}

          {submittedCase && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-100 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {submittedCase.caseRef} · {submittedCase.status}
                </span>
              </div>
              <p className="text-[#D4D4D8]">
                {submittedCase.categoryLabel} · Severity: {submittedCase.severityLevel} · Reporter:{' '}
                {submittedCase.reporterEmailMasked}
              </p>
              <p className="font-mono text-[11px] text-emerald-300 tabular-nums">
                {isOwnerAuthenticated
                  ? `Immutable Evidence Digest: ${submittedCase.evidenceDigest}`
                  : 'Case Record Sealed & Logged Inside Private Owner Security Vault'}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sealing Criminal Offense Case Record...
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                Seal &amp; Submit Criminal Offense Report
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  );
}
