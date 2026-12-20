import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Copyright,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  LegalAgreementRecord,
  LoggedInSession,
  UserAccountProfile,
  WebSecurityPostureSnapshot,
} from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { copyToClipboardSafely } from '../utils/qrAndExport';

export type LegalModalTab = 'privacy' | 'terms' | 'data-protection' | 'copyright-ip' | 'deletion';

interface LegalAndAccountModalProps {
  isOpen: boolean;
  initialTab?: LegalModalTab;
  onClose: () => void;
  userAccount: UserAccountProfile | null;
  operatorSession: LoggedInSession | null;
  onAccountDeleted: () => void;
  onOperatorSessionDeleted: () => void;
  onOpenAuthModal: () => void;
}

interface LegalDocSection {
  heading: string;
  body: string;
}

interface LegalDocumentsPayload {
  updatedAt: string;
  companyName: string;
  officialDomain: string;
  contactEmail: string;
  ipSettlementSummary?: {
    copyrightOwner: string;
    copyrightYears: string;
    registeredMarks: string[];
    treaties: string;
    dpoContact: string;
    ipSettlementSeal: string;
  };
  privacyPolicy: LegalDocSection[];
  termsAndConditions: LegalDocSection[];
  dataProtection?: LegalDocSection[];
  copyrightAndIp?: LegalDocSection[];
  accountDeletionSteps: LegalDocSection[];
}

const AGREEMENT_STORAGE_KEY = 'sfx_legal_agreement_receipt';

export default function LegalAndAccountModal({
  isOpen,
  initialTab = 'privacy',
  onClose,
  userAccount,
  operatorSession,
  onAccountDeleted,
  onOperatorSessionDeleted,
  onOpenAuthModal,
}: LegalAndAccountModalProps) {
  const [tab, setTab] = useState<LegalModalTab>(initialTab);
  const [docs, setDocs] = useState<LegalDocumentsPayload | null>(null);
  const [securityPosture, setSecurityPosture] = useState<WebSecurityPostureSnapshot | null>(null);
  const [loadingDocs, setLoadingDocs] = useState(false);

  // Agreement Tick & Owner Feedback State
  const [agreedAllPolicies, setAgreedAllPolicies] = useState(false);
  const [agreeName, setAgreeName] = useState('');
  const [agreeEmail, setAgreeEmail] = useState('');
  const [agreeFeedback, setAgreeFeedback] = useState('');
  const [agreeSubmitting, setAgreeSubmitting] = useState(false);
  const [agreeError, setAgreeError] = useState<string | null>(null);
  const [confirmedRecord, setConfirmedRecord] = useState<LegalAgreementRecord | null>(() => {
    try {
      const raw = window.localStorage.getItem(AGREEMENT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as LegalAgreementRecord) : null;
    } catch {
      return null;
    }
  });

  // Account Removal Request State (Owner-Only Execution)
  const [confirmEmail, setConfirmEmail] = useState('');
  const [removalReason, setRemovalReason] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
    setDeleteFeedback(null);
    setAgreeError(null);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (userAccount) {
      setAgreeName((prev) => prev || userAccount.name);
      setAgreeEmail((prev) => prev || userAccount.email);
    } else if (operatorSession) {
      setAgreeName((prev) => prev || operatorSession.name);
      setAgreeEmail((prev) => prev || operatorSession.email);
    }
  }, [userAccount, operatorSession]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    if (!docs) {
      setLoadingDocs(true);
      fetch('/api/legal/documents')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data && Array.isArray(data.privacyPolicy)) {
            setDocs(data as LegalDocumentsPayload);
          }
        })
        .catch(() => {
          // Non-fatal fallback
        })
        .finally(() => {
          if (!cancelled) setLoadingDocs(false);
        });
    }
    if (!securityPosture) {
      fetch('/api/security/posture')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data && Array.isArray(data.securityControls)) {
            setSecurityPosture(data as WebSecurityPostureSnapshot);
          }
        })
        .catch(() => {
          // Non-fatal fallback
        });
    }
    return () => {
      cancelled = true;
    };
  }, [isOpen, docs, securityPosture]);

  if (!isOpen) return null;

  const domain = docs?.officialDomain || 'smartforxintelligent.com';
  const routeSuffix =
    tab === 'privacy'
      ? '/privacy-policy'
      : tab === 'terms'
        ? '/terms-and-conditions'
        : tab === 'data-protection'
          ? '/data-protection'
          : tab === 'copyright-ip'
            ? '/copyright-ip'
            : '/account-deletion';
  const canonicalUrl = `https://${domain}${routeSuffix}`;

  const handleCopyUrl = async () => {
    const ok = await copyToClipboardSafely(canonicalUrl, {
      title: `Legal Policy Link · ${routeSuffix}`,
      format: 'url',
    });
    if (ok) {
      setCopiedUrl(canonicalUrl);
      window.setTimeout(() => setCopiedUrl(null), 2000);
    }
  };

  const handleAcceptPolicies = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedAllPolicies) {
      setAgreeError(
        'Please tick the agreement checkbox to confirm Privacy Policy, Terms & Conditions, Data Protection, and Copyright & IP.',
      );
      return;
    }
    setAgreeSubmitting(true);
    setAgreeError(null);
    const surface =
      tab === 'terms'
        ? 'terms-modal'
        : tab === 'data-protection'
          ? 'data-protection-modal'
          : tab === 'copyright-ip'
            ? 'copyright-ip-modal'
            : 'privacy-modal';
    try {
      const res = await fetch('/api/legal/accept', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          agreedPrivacy: true,
          agreedTerms: true,
          agreedDataProtection: true,
          agreedCopyrightIp: true,
          fullName: agreeName.trim() || userAccount?.name || operatorSession?.name || 'Platform Visitor',
          email:
            agreeEmail.trim() ||
            userAccount?.email ||
            operatorSession?.email ||
            'visitor@smartforxintelligent.com',
          feedbackNote: agreeFeedback.trim(),
          surface,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data as { error?: string }).error || 'Could not log agreement.');
      const saved = (data as { agreement: LegalAgreementRecord }).agreement;
      setConfirmedRecord(saved);
      setAgreeFeedback('');
      try {
        window.localStorage.setItem(AGREEMENT_STORAGE_KEY, JSON.stringify(saved));
      } catch {
        // Ignore storage error
      }
    } catch (err) {
      setAgreeError(err instanceof Error ? err.message : 'Unable to save agreement confirmation.');
    } finally {
      setAgreeSubmitting(false);
    }
  };

  const handleRequestOwnerRemoval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userAccount && !operatorSession) return;
    setDeleting(true);
    setDeleteFeedback(null);
    try {
      const res = await fetch('/api/accounts/request-removal', {
        method: 'POST',
        headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          confirmEmail: confirmEmail.trim() || userAccount?.email || operatorSession?.email || '',
          reason: removalReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data as { error?: string }).error || 'Could not submit removal request.');
      setConfirmEmail('');
      setRemovalReason('');
      setDeleteFeedback({
        type: 'success',
        text:
          (data as { message?: string }).message ||
          'Removal request forwarded to the Verified Owner (smartforxintelligent@gmail.com). Only the Owner can execute account removal.',
      });
    } catch (err) {
      setDeleteFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send removal request.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const sections =
    tab === 'privacy'
      ? docs?.privacyPolicy || []
      : tab === 'terms'
        ? docs?.termsAndConditions || []
        : tab === 'data-protection'
          ? docs?.dataProtection || []
          : tab === 'copyright-ip'
            ? docs?.copyrightAndIp || []
            : docs?.accountDeletionSteps || [];

  const showAgreementBox = tab !== 'deletion';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030408]/78 p-4 backdrop-blur-md"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/[0.12] bg-[#070910]/92 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] bg-[#06070B]/60 px-6 py-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
              {docs?.companyName || 'SMARTFORX INTELLIGENT LTD'} · Legal Data Protection, Security &amp; IP
            </p>
            <h2 id="legal-modal-title" className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
              {tab === 'privacy'
                ? 'Privacy Policy & User Consent'
                : tab === 'terms'
                  ? 'Terms & Conditions'
                  : tab === 'data-protection'
                    ? 'Legal Data Protection & Web Security Charter'
                    : tab === 'copyright-ip'
                      ? 'Copyright, Trademarks & IP Ownership Settlement'
                      : 'Account & Data Deletion'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal and compliance dialog"
            className="rounded-lg border border-white/15 p-2 text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#09090B] px-6 py-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTab('privacy')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                tab === 'privacy'
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/15 text-[#D4D4D8] hover:border-[#D4AF37]/50'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Privacy Policy</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('terms')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                tab === 'terms'
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/15 text-[#D4D4D8] hover:border-[#D4AF37]/50'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Terms</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('data-protection')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                tab === 'data-protection'
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/15 text-[#D4D4D8] hover:border-[#D4AF37]/50'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Data Protection</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('copyright-ip')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                tab === 'copyright-ip'
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/15 text-[#D4D4D8] hover:border-[#D4AF37]/50'
              }`}
            >
              <Copyright className="h-3.5 w-3.5" />
              <span>Copyright &amp; IP</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('deletion')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                tab === 'deletion'
                  ? 'bg-red-500/90 text-white'
                  : 'border border-red-500/35 text-red-200 hover:bg-red-500/15'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Account Removal</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 font-mono text-[11px] text-[#D4D4D8] hover:border-[#D4AF37] whitespace-nowrap"
            >
              {copiedUrl === canonicalUrl ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              <span>{copiedUrl === canonicalUrl ? 'Copied URL' : routeSuffix}</span>
            </button>
            <a
              href={routeSuffix}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10 whitespace-nowrap"
            >
              <span>Public HTTPS Page</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Verified IP Settlement Header Strip when on Copyright & IP */}
          {tab === 'copyright-ip' && docs?.ipSettlementSummary && (
            <div className="rounded-xl border border-[#D4AF37]/35 bg-[#09090B] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#D4AF37]">
                  100% Settled Copyright &amp; IP Ownership Registry
                </span>
                <span className="font-mono text-[11px] text-emerald-300 tabular-nums">
                  SEAL: {docs.ipSettlementSummary.ipSettlementSeal}
                </span>
              </div>
              <p className="text-xs text-[#E4E4E7]">
                © {docs.ipSettlementSummary.copyrightYears} {docs.ipSettlementSummary.copyrightOwner} · All Rights Reserved Worldwide
              </p>
              <p className="text-[11px] text-[#A1A1AA]">
                Marks: {docs.ipSettlementSummary.registeredMarks.join(' · ')}
              </p>
              <p className="text-[11px] text-[#71717A]">
                Treaties &amp; Frameworks: {docs.ipSettlementSummary.treaties}
              </p>
            </div>
          )}

          {/* Live Web Security Posture Strip when on Data Protection */}
          {tab === 'data-protection' && securityPosture && (
            <div className="rounded-xl border border-emerald-500/35 bg-[#09090B] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-emerald-300">
                  Live Web Security &amp; Data Protection Controls
                </p>
                <a
                  href="/.well-known/security.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[11px] text-[#D4AF37] hover:underline"
                >
                  /.well-known/security.txt
                </a>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {securityPosture.securityControls.map((ctrl) => (
                  <div key={ctrl.id} className="rounded-lg border border-white/10 bg-[#111114] p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#FAFAFA]">{ctrl.name}</span>
                      <span className="font-mono text-[10px] font-semibold text-emerald-400">{ctrl.status}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#A1A1AA]">{ctrl.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {loadingDocs ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-[#A1A1AA]">
              <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
              <span>Loading compliance documentation...</span>
            </div>
          ) : (
            <div className="space-y-3">
              {sections.map((sec) => (
                <div key={sec.heading} className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-1.5">
                  <h3 className="font-display text-sm font-semibold text-[#D4AF37]">{sec.heading}</h3>
                  <p className="text-xs leading-relaxed text-[#E4E4E7]">{sec.body}</p>
                </div>
              ))}
            </div>
          )}

          {/* Agreement Tick + Feedback Form Sent Live into Private Owner Live Activity */}
          {showAgreementBox && (
            <form
              onSubmit={handleAcceptPolicies}
              className="rounded-xl border border-[#D4AF37]/35 bg-[#09090B] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#FAFAFA]">
                    Policy, Data Protection &amp; IP Agreement Confirmation
                  </h3>
                  <p className="mt-0.5 text-xs text-[#A1A1AA]">
                    Tick to confirm your agreement and optionally send feedback directly to Private Owner Live Activity.
                  </p>
                </div>
                {confirmedRecord && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      Agreed · {confirmedRecord.agreementRef}
                    </span>
                  </span>
                )}
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-white/10 bg-[#111114] p-3.5 text-xs text-[#E4E4E7]">
                <input
                  type="checkbox"
                  checked={agreedAllPolicies}
                  onChange={(e) => setAgreedAllPolicies(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#D4AF37]"
                />
                <span>
                  I confirm I have read and agree to the SMARTFORX Privacy Policy, Terms &amp; Conditions, Legal Data Protection Policy, and Global Copyright &amp; IP Ownership Terms.
                </span>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="agree-name" className="block text-[11px] font-medium text-[#A1A1AA]">
                    Full Name
                  </label>
                  <input
                    id="agree-name"
                    type="text"
                    value={agreeName}
                    onChange={(e) => setAgreeName(e.target.value)}
                    placeholder="Your name or organization"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="agree-email" className="block text-[11px] font-medium text-[#A1A1AA]">
                    Contact Email
                  </label>
                  <input
                    id="agree-email"
                    type="email"
                    value={agreeEmail}
                    onChange={(e) => setAgreeEmail(e.target.value)}
                    placeholder="you@organization.com"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="agree-feedback" className="block text-[11px] font-medium text-[#A1A1AA]">
                  Feedback or Legal/Security Note for Owner (Optional)
                </label>
                <textarea
                  id="agree-feedback"
                  rows={2}
                  value={agreeFeedback}
                  onChange={(e) => setAgreeFeedback(e.target.value)}
                  placeholder="Share any review feedback, compliance question, or confirmation note..."
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {agreeError && (
                <p className="rounded-lg border border-red-500/40 bg-red-500/10 p-2.5 text-xs text-red-200">
                  {agreeError}
                </p>
              )}

              {confirmedRecord && (
                <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  Confirmed &amp; logged cleanly as <strong>{confirmedRecord.agreementRef}</strong> · Seal{' '}
                  <span className="font-mono">{confirmedRecord.receiptDigest}</span> · Synced to Private Owner Live Activity.
                </div>
              )}

              <button
                type="submit"
                disabled={agreeSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
              >
                {agreeSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{agreeSubmitting ? 'Submitting Confirmation...' : 'Confirm Agreement & Send Feedback'}</span>
              </button>
            </form>
          )}

          {tab === 'deletion' && (
            <div className="rounded-xl border border-[#D4AF37]/35 bg-[#09090B] p-5 space-y-4">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    Owner-Only Client &amp; Employee Removal Control
                  </h3>
                  <p className="mt-1 text-xs text-[#D4D4D8]">
                    For workspace governance and audit integrity, registered clients and employees cannot delete their own system accounts or session records. Only the Verified Owner (<span className="font-mono text-[#D4AF37]">smartforxintelligent@gmail.com</span>) can permanently remove registered accounts and team sessions inside Private Owner Live Activity.
                  </p>
                </div>
              </div>

              {userAccount || (operatorSession && !operatorSession.isOwner) ? (
                <form onSubmit={handleRequestOwnerRemoval} className="space-y-3">
                  <div className="rounded-lg border border-white/10 bg-[#111114] px-3 py-2 text-xs text-[#D4D4D8]">
                    Signed in as{' '}
                    <strong className="text-white">
                      {userAccount?.name || operatorSession?.name}
                    </strong>{' '}
                    ({userAccount?.email || operatorSession?.email})
                  </div>
                  <input
                    type="email"
                    required
                    value={confirmEmail}
                    onChange={(e) => setConfirmEmail(e.target.value)}
                    placeholder={`Confirm ${userAccount?.email || operatorSession?.email || 'your email'}`}
                    className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={removalReason}
                    onChange={(e) => setRemovalReason(e.target.value)}
                    placeholder="Reason or note for Owner review (optional)"
                    className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={deleting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                  >
                    {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    <span>
                      {deleting
                        ? 'Sending Removal Request to Owner...'
                        : 'Send Account Removal Request to Owner'}
                    </span>
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#111114] p-3.5">
                  <p className="text-xs text-[#D4D4D8]">
                    Sign in to a client, employee, or team session to submit an account removal request directly to the Verified Owner.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuthModal();
                    }}
                    className="rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap shrink-0"
                  >
                    Open Sign-In / Account
                  </button>
                </div>
              )}

              {deleteFeedback && (
                <p
                  className={`rounded-lg border p-3 text-xs ${
                    deleteFeedback.type === 'success'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/40 bg-red-500/15 text-red-200'
                  }`}
                >
                  {deleteFeedback.text}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
