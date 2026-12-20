import { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Globe2,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ASSETS } from '../data/smartforxData';
import type { UserAccountProfile } from '../types';
import {
  ALL_WORLD_CURRENCIES,
  ALL_WORLD_LANGUAGES,
  useGlobalLocaleCurrency,
} from '../utils/globalLocaleAndCurrency';
import AnimatedImage from './AnimatedImage';
import type { LegalModalTab } from './LegalAndAccountModal';
import SmartforxLogo from './SmartforxLogo';

interface MembersOnlyAccessGateProps {
  alarmLightStatus: 'red' | 'green';
  openReviewerSandbox?: boolean;
  blockedNotice?: { reason: string; blockedAt?: string } | null;
  onAccountAuth: (accountToken: string, account: UserAccountProfile) => void;
  onOpenLegal: (tab: LegalModalTab) => void;
}

type GateTab = 'signin' | 'register' | 'reviewer';

export default function MembersOnlyAccessGate({
  alarmLightStatus,
  openReviewerSandbox = false,
  blockedNotice = null,
  onAccountAuth,
  onOpenLegal,
}: MembersOnlyAccessGateProps) {
  const { languageCode, currencyCode, setLanguage, setCurrency, t } = useGlobalLocaleCurrency();
  const prefersReducedMotion = useReducedMotion();
  const [tab, setTab] = useState<GateTab>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [region, setRegion] = useState('');
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [reviewerCode, setReviewerCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/accounts/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid credentials.');
      onAccountAuth(data.accountToken as string, data.account as UserAccountProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/accounts/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          organization: organization.trim() || 'Member Organization',
          region: region.trim() || 'International',
          acceptedLegal,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create member account.');
      onAccountAuth(data.accountToken as string, data.account as UserAccountProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleReviewerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/sessions/reviewer-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessCode: reviewerCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid reviewer access code.');
      onAccountAuth(data.accountToken as string, data.account as UserAccountProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reviewer sign-in unavailable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      data-smartforx-protected-gate="true"
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12 sm:px-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_50%_at_18%_18%,rgba(212,175,55,0.14),transparent_62%),radial-gradient(ellipse_55%_45%_at_84%_82%,rgba(255,255,255,0.06),transparent_62%)]"
      />
      <motion.div
        initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 mx-auto grid w-full max-w-[1160px] overflow-hidden rounded-3xl border border-white/[0.1] bg-[#080A11]/82 shadow-[0_36px_120px_-28px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl lg:grid-cols-12"
      >
        {/* Left Visual & Security Policy Side */}
        <div className="flex flex-col justify-between border-b border-white/[0.08] p-7 sm:p-9 lg:col-span-6 lg:border-b-0 lg:border-r">
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <SmartforxLogo size={38} tone="gold" decorative />
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                    SMARTFORX INTELLIGENT
                  </p>
                  <p className="font-display text-sm font-semibold text-[#FAFAFA]">
                    Members-Only Perimeter
                  </p>
                </div>
              </div>

              <div
                className={`inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${
                  alarmLightStatus === 'red' ? 'text-red-300' : 'text-emerald-300'
                }`}
              >
                {alarmLightStatus === 'red' ? (
                  <ShieldAlert className="h-3.5 w-3.5 text-red-400" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                )}
                <span>{alarmLightStatus === 'red' ? 'Alarm Active' : 'Shield Armed'}</span>
              </div>
            </div>

            <div>
              <h1 className="font-display text-3xl font-bold tracking-[-0.025em] leading-[1.1] text-[#FAFAFA] sm:text-4xl">
                {t('gate.title', 'Authorized Users & Verified Owner Access Only')}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
                Non-user browsing is blocked to protect client records, financial vaults, clinical data, studios, and proprietary systems against unauthorized access or scraping.
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#06070B]">
              <AnimatedImage
                src={ASSETS.securityBiometricVault}
                alt="SMARTFORX Cryptographic Biometric Access Vault"
                variant="orbitPulse"
                overlayMode="telemetryGrid"
                containerClassName="aspect-[16/9]"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 border-t border-white/[0.08] pt-5 text-xs sm:grid-cols-2">
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Anti-Hacker Perimeter</span>
                </p>
                <p className="text-[11px] leading-relaxed text-[#94A3B8]">
                  Real-time attack blocking, auto-quarantine bans, and instant Owner red/green alarm monitoring.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-[#FCD34D]">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Global Data &amp; IP Shield</span>
                </p>
                <p className="text-[11px] leading-relaxed text-[#94A3B8]">
                  Operates under Kenya DPA 2019, GDPR &amp; Worldwide IP Protection with corruption-free charter enforcement.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4 border-t border-white/[0.08] pt-4 text-[11px] text-[#71717A]">
            <button type="button" onClick={() => onOpenLegal('privacy')} className="transition-colors hover:text-[#FCD34D]">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onOpenLegal('terms')} className="transition-colors hover:text-[#FCD34D]">
              Terms &amp; Conditions
            </button>
            <button type="button" onClick={() => onOpenLegal('data-protection')} className="transition-colors hover:text-[#FCD34D]">
              Data Protection
            </button>
            <button type="button" onClick={() => onOpenLegal('copyright-ip')} className="transition-colors hover:text-[#FCD34D]">
              Copyright &amp; IP
            </button>
          </div>
        </div>

        {/* Right Sign-In / Registration / Owner Unlock Form */}
        <div className="flex flex-col justify-center bg-[#06070B]/45 p-7 sm:p-9 lg:col-span-6">
          <div className="mb-5 grid gap-2.5 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-[10px] font-medium text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-sky-300">
                <Globe2 className="h-3 w-3" />
                <span>Language ({ALL_WORLD_LANGUAGES.length}+)</span>
              </span>
              <select
                aria-label="Choose platform language"
                data-no-translate="true"
                value={languageCode}
                onChange={(e) => setLanguage(e.target.value, 'gate')}
                className="h-9 rounded-lg border border-white/[0.1] bg-white/[0.03] px-2.5 text-xs text-[#FAFAFA] transition-colors focus:border-[#D4AF37]/70 focus:outline-none"
              >
                {ALL_WORLD_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-[#0B0D14] text-[#FAFAFA]">
                    {l.name} — {l.nativeName}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-[10px] font-medium text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-emerald-300">
                <Coins className="h-3 w-3" />
                <span>Currency ({ALL_WORLD_CURRENCIES.length}+)</span>
              </span>
              <select
                aria-label="Choose display currency"
                data-no-translate="true"
                value={currencyCode}
                onChange={(e) => setCurrency(e.target.value, 'gate')}
                className="h-9 rounded-lg border border-white/[0.1] bg-white/[0.03] px-2.5 text-xs text-[#FAFAFA] transition-colors focus:border-[#D4AF37]/70 focus:outline-none"
              >
                {ALL_WORLD_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code} className="bg-[#0B0D14] text-[#FAFAFA]">
                    {c.code} ({c.symbol}) — {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mb-6 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1">
            {(
              [
                { id: 'signin', label: t('gate.signIn', 'User Sign In'), Icon: LogIn },
                { id: 'register', label: t('gate.register', 'Create User'), Icon: UserPlus },
                { id: 'reviewer', label: t('gate.accessCode', 'Access Code'), Icon: KeyRound },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTab(id);
                    setError(null);
                  }}
                  className={`relative inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    active ? 'font-semibold text-[#06070B]' : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sfx-gate-tab"
                      transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 480, damping: 36 }}
                      className="absolute inset-0 rounded-lg bg-[#D4AF37] shadow-[0_6px_18px_-6px_rgba(212,175,55,0.65)]"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          {blockedNotice && (
            <div className="mb-4 rounded-lg border border-red-500/60 bg-red-950/50 p-3.5 text-xs text-red-100">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <div className="space-y-1">
                  <p className="font-semibold text-red-200">Access Blocked by Security Perimeter</p>
                  <p className="text-red-100/90 leading-relaxed">{blockedNotice.reason}</p>
                  {blockedNotice.blockedAt && (
                    <p className="font-mono text-[10px] text-red-300/80 tabular-nums">
                      Recorded: {new Date(blockedNotice.blockedAt).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-500/45 bg-red-500/10 p-3 text-xs text-red-200">
              <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label htmlFor="gate-signin-email" className="block text-xs font-medium text-[#A1A1AA]">
                  Registered User Email
                </label>
                <input
                  id="gate-signin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@company.com"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="gate-signin-pass" className="block text-xs font-medium text-[#A1A1AA]">
                  Account Password
                </label>
                <input
                  id="gate-signin-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#111114] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                <span>{loading ? 'Verifying Credentials...' : 'Sign In & Enter Website'}</span>
              </button>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Organization (Optional)"
                  className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="Country / Region"
                  className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Strong Password (8+ characters)"
                className="w-full rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
              <label className="flex items-start gap-2 rounded-lg border border-white/10 bg-[#111114] p-2.5 text-[11px] text-[#D4D4D8]">
                <input
                  type="checkbox"
                  checked={acceptedLegal}
                  onChange={(e) => setAcceptedLegal(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-[#D4AF37]"
                />
                <span>
                  I agree to the SMARTFORX Privacy Policy, Terms &amp; Conditions, Data Protection, and Copyright rules.
                </span>
              </label>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                <span>{loading ? 'Creating Protected Account...' : 'Create User Account & Enter'}</span>
              </button>
            </form>
          )}

          {tab === 'reviewer' && (
            <form onSubmit={handleReviewerLogin} className="space-y-4">
              <p className="text-xs text-[#A1A1AA]">
                {openReviewerSandbox
                  ? 'Preview Sandbox Mode is open, or enter an Owner-issued access code to unlock the platform immediately.'
                  : 'Enter an authorized access code issued by the Owner to unlock the platform immediately.'}
              </p>
              <input
                type="password"
                required={!openReviewerSandbox}
                value={reviewerCode}
                onChange={(e) => setReviewerCode(e.target.value)}
                placeholder={
                  openReviewerSandbox
                    ? 'Optional Preview Code (Leave Blank for Open Sandbox)'
                    : 'Authorized Reviewer / Access Code'
                }
                className="w-full rounded-lg border border-white/15 bg-[#111114] px-3.5 py-2.5 font-mono text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                <span>
                  {openReviewerSandbox && !reviewerCode.trim()
                    ? 'Enter Platform (Preview Sandbox)'
                    : 'Verify Access Code'}
                </span>
              </button>
            </form>
          )}

        </div>
      </motion.div>
    </section>
  );
}
