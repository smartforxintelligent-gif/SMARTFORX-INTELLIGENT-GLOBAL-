import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Send,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import type { AppRoute, AutoFixCategory, UserAccountProfile } from '../types';
import {
  runAutoFixAndNotifyOwner,
  type AutoFixExecutionResult,
} from '../utils/autoFixEngine';
import { sendDirectOwnerFeedback } from '../utils/visitorTelemetry';

interface AutoFixFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoute: AppRoute;
  initialCategory?: AutoFixCategory;
  userAccount?: UserAccountProfile | null;
  onRepairClient?: () => string[];
}

const CATEGORIES: { id: AutoFixCategory; label: string }[] = [
  { id: 'state-sync', label: 'Full Website Auto-Fix' },
  { id: 'ui-repair', label: 'Page / Screen Layout' },
  { id: 'audio-repair', label: 'Audio / Microphone' },
  { id: 'api-recovery', label: 'Data & Sync Recovery' },
  { id: 'user-feedback', label: 'Direct Owner Feedback' },
];

export default function AutoFixFeedbackModal({
  isOpen,
  onClose,
  currentRoute,
  initialCategory = 'state-sync',
  userAccount,
  onRepairClient,
}: AutoFixFeedbackModalProps) {
  const [category, setCategory] = useState<AutoFixCategory>(initialCategory);
  const [reporterName, setReporterName] = useState(userAccount?.name || '');
  const [reporterEmail, setReporterEmail] = useState(userAccount?.email || '');
  const [issueDetected, setIssueDetected] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<AutoFixExecutionResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCategory(initialCategory);
      setFeedbackError(null);
    }
  }, [isOpen, initialCategory]);

  useEffect(() => {
    if (userAccount) {
      if (!reporterName) setReporterName(userAccount.name);
      if (!reporterEmail) setReporterEmail(userAccount.email);
    }
  }, [userAccount, reporterName, reporterEmail]);

  if (!isOpen) return null;

  const handleRunAndSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setFeedbackError(null);
    const hasFeedback = Boolean(feedbackMessage.trim());

    if (category === 'user-feedback') {
      if (!hasFeedback || feedbackMessage.trim().length < 3) {
        setFeedbackError('Please enter your feedback note (at least 3 characters) to send to the Owner.');
        setRunning(false);
        return;
      }
      try {
        const directRes = await sendDirectOwnerFeedback({
          message: feedbackMessage.trim(),
          category: issueDetected.trim() || 'Direct Owner Feedback',
          rating,
          route: currentRoute,
          name: reporterName.trim() || undefined,
          email: reporterEmail.trim() || undefined,
        });
        setResult({
          ok: true,
          message: directRes.message,
          repairedCount: 0,
          clientNotes: [],
          checks: [
            {
              area: 'Private Owner Live Activity',
              status: 'healthy',
              detail: `Delivered live on #${currentRoute} (${directRes.feedbackRef || 'FB-LIVE'}) with rating ★${rating}/5.`,
            },
          ],
        });
        setFeedbackMessage('');
        setIssueDetected('');
      } catch (err) {
        setFeedbackError(err instanceof Error ? err.message : 'Unable to send feedback.');
      } finally {
        setRunning(false);
      }
      return;
    }

    const outcome = await runAutoFixAndNotifyOwner({
      triggerSource: hasFeedback ? 'user-feedback' : 'manual-repair',
      category: hasFeedback && category === 'state-sync' ? 'user-feedback' : category,
      issueDetected:
        issueDetected.trim() ||
        (hasFeedback
          ? 'User feedback & website check requested'
          : `User initiated full Auto-Fix on #${currentRoute}`),
      feedbackMessage: feedbackMessage.trim() || undefined,
      route: currentRoute,
      reporterName: reporterName.trim() || undefined,
      reporterEmail: reporterEmail.trim() || undefined,
      onRepairClient,
    });
    setResult(outcome);
    if (outcome.ok) {
      setFeedbackMessage('');
      setIssueDetected('');
    }
    setRunning(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="autofix-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030408]/76 p-4 backdrop-blur-md"
    >
      <div className="relative w-full max-w-xl rounded-3xl border border-white/[0.12] bg-[#070910]/92 p-6 text-[#FAFAFA] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10">
              <Wrench className="h-5 w-5 text-[#D4AF37]" />
            </div>
            <div>
              <h2 id="autofix-modal-title" className="font-display text-lg font-bold text-[#FAFAFA]">
                Website Auto-Fix &amp; Owner Live Feedback
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Repairs screen, sync, audio, and backend state instantly · Logs live inside Private Owner Live Activity
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Auto-Fix & Feedback dialog"
            className="rounded-lg border border-white/10 p-1.5 text-[#A1A1AA] hover:border-white/25 hover:text-[#FAFAFA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleRunAndSend} className="mt-5 space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-[#D4D4D8]">What should Auto-Fix inspect?</p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    category === cat.id
                      ? 'bg-[#D4AF37] text-[#09090B]'
                      : 'border border-white/15 bg-[#09090B] text-[#A1A1AA] hover:border-[#D4AF37]/50 hover:text-[#FAFAFA]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="af-name" className="block text-xs text-[#A1A1AA]">
                Your Name
              </label>
              <input
                id="af-name"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Your name (optional)"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="af-email" className="block text-xs text-[#A1A1AA]">
                Contact Email
              </label>
              <input
                id="af-email"
                type="email"
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
                placeholder="you@domain.com (optional)"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="af-issue" className="block text-xs text-[#A1A1AA]">
              Issue Noticed (optional — leave blank for automatic full-site sweep)
            </label>
            <input
              id="af-issue"
              type="text"
              value={issueDetected}
              onChange={(e) => setIssueDetected(e.target.value)}
              placeholder={`e.g. Page slow or audio locked on #${currentRoute}`}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          {category === 'user-feedback' && (
            <div>
              <p className="mb-1.5 text-xs text-[#A1A1AA]">Experience Rating</p>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${
                      rating >= star
                        ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#D4AF37]'
                        : 'border-white/15 bg-[#09090B] text-[#71717A]'
                    }`}
                  >
                    ★ {star}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="af-feedback" className="block text-xs text-[#A1A1AA]">
              Feedback for Private Owner Live Activity
            </label>
            <textarea
              id="af-feedback"
              rows={3}
              value={feedbackMessage}
              onChange={(e) => setFeedbackMessage(e.target.value)}
              placeholder="Write direct feedback, feature wishes, or issue notes for the Owner..."
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          {feedbackError && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
              {feedbackError}
            </div>
          )}

          {result && (
            <div className="rounded-xl border border-emerald-500/35 bg-[#09090B] p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{result.message}</span>
                </span>
                {result.report && (
                  <span className="font-mono text-[11px] text-[#D4AF37] tabular-nums">
                    {result.report.reportRef} · {result.report.latencyMs}ms
                  </span>
                )}
              </div>
              <div className="divide-y divide-white/10 border-t border-white/10 pt-1">
                {result.checks.map((chk) => (
                  <div key={chk.area} className="flex items-start justify-between gap-3 py-1.5 text-[11px]">
                    <div>
                      <p className="font-semibold text-[#FAFAFA]">{chk.area}</p>
                      <p className="text-[#A1A1AA]">{chk.detail}</p>
                    </div>
                    <span
                      className={`font-mono text-[10px] uppercase shrink-0 ${
                        chk.status === 'repaired'
                          ? 'text-[#D4AF37]'
                          : chk.status === 'healthy'
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                      }`}
                    >
                      {chk.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Active route: #{currentRoute}</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/15 px-3.5 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={running}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50 whitespace-nowrap"
              >
                {running ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>
                  {running
                    ? category === 'user-feedback'
                      ? 'Sending Feedback...'
                      : 'Running Auto-Fix...'
                    : category === 'user-feedback'
                      ? 'Send Feedback to Owner Live Activity'
                      : 'Run Auto-Fix & Send to Owner'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
