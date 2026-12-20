import { useEffect, useState } from 'react';
import {
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { AppRoute, LoggedInSession, UserAccountProfile } from '../types';
import type { LegalModalTab } from './LegalAndAccountModal';

export type AuthModalTab = 'account-login' | 'register' | 'forgot-password' | 'team-session' | 'reviewer-sandbox';

interface OperatorSessionModalProps {
  isOpen: boolean;
  initialTab?: AuthModalTab;
  onClose: () => void;
  currentRoute: AppRoute;
  activeSession: LoggedInSession | null;
  userAccount: UserAccountProfile | null;
  onSignedIn: (token: string, session: LoggedInSession) => void;
  onSignedOut: () => Promise<void>;
  onAccountAuth: (token: string, account: UserAccountProfile) => void;
  onAccountSignedOut: () => Promise<void>;
  onOpenLegal: (tab: LegalModalTab) => void;
}

const OPERATOR_ROLES = [
  'Director',
  'Manager',
  'HR',
  'Secretary',
  'Treasurer',
  'ICT Technician',
  'Spokesman',
  'P.A (Personal Assistant)',
  'Operations Analyst',
  'Regional Director',
  'Clinical Supply Lead',
  'Treasury Controller',
  'Partner Agent',
  'Systems Architect',
];

export default function OperatorSessionModal({
  isOpen,
  initialTab = 'account-login',
  onClose,
  currentRoute,
  activeSession,
  userAccount,
  onSignedIn,
  onSignedOut,
  onAccountAuth,
  onAccountSignedOut,
  onOpenLegal,
}: OperatorSessionModalProps) {
  const [tab, setTab] = useState<AuthModalTab>(initialTab);

  // Team session fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [role, setRole] = useState(OPERATOR_ROLES[0]);
  const [region, setRegion] = useState('');

  // Standard Member Account fields
  const [acctName, setAcctName] = useState('');
  const [acctEmail, setAcctEmail] = useState('');
  const [acctPassword, setAcctPassword] = useState('');
  const [acctOrg, setAcctOrg] = useState('');
  const [acctRegion, setAcctRegion] = useState('');
  const [acceptedLegal, setAcceptedLegal] = useState(false);

  // Forgot / Reset Password fields
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetStage, setResetStage] = useState<'request' | 'confirm'>('request');

  // Reviewer Sandbox field
  const [reviewerAccessCode, setReviewerAccessCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setError(null);
      setSuccessMsg(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const handleAccountLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/accounts/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: acctEmail.trim(), password: acctPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not sign in.');
      onAccountAuth(data.accountToken as string, data.account as UserAccountProfile);
      setAcctPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Account sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/accounts/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: acctName.trim(),
          email: acctEmail.trim(),
          password: acctPassword,
          organization: acctOrg.trim() || 'Global Organization',
          region: acctRegion.trim() || 'International',
          acceptedLegal,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create account.');
      onAccountAuth(data.accountToken as string, data.account as UserAccountProfile);
      setAcctPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/accounts/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to process recovery request.');
      setResetStage('confirm');
      setSuccessMsg(
        data.message || 'Recovery request logged. Enter your verified recovery code and new password below.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not request password reset.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/accounts/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetEmail.trim(),
          resetCode: resetCode.trim(),
          newPassword: resetNewPass,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Password reset failed.');
      onAccountAuth(data.accountToken as string, data.account as UserAccountProfile);
      setResetNewPass('');
      setResetStage('request');
      setSuccessMsg(data.message || 'Password updated and signed in cleanly.');
      window.setTimeout(() => onClose(), 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  const handleTeamSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/sessions/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || 'Operations Desk Operator',
          email,
          organization: organization.trim() || 'International',
          role,
          region: region.trim() || 'International',
          currentRoute,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start operator session.');
      onSignedIn(data.operatorToken as string, data.session as LoggedInSession);
      setName('');
      setOrganization('');
      setRegion('');
      setEmail('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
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
        body: JSON.stringify({ accessCode: reviewerAccessCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start Reviewer Sandbox session.');
      onSignedIn(data.operatorToken as string, data.session as LoggedInSession);
      if (data.accountToken && data.account) {
        onAccountAuth(data.accountToken as string, data.account as UserAccountProfile);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reviewer Sandbox failed.');
    } finally {
      setLoading(false);
    }
  };

  const isSignedIn = Boolean(userAccount || activeSession);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="operator-session-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030408]/76 p-4 backdrop-blur-md"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/[0.12] bg-[#070910]/92 p-6 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">
              SMARTFORX INTELLIGENT · Account, Recovery &amp; Store Review
            </p>
            <h2 id="operator-session-title" className="mt-1 font-display text-lg font-bold text-[#FAFAFA]">
              {isSignedIn ? 'Active Platform Account & Session' : 'Sign In or Create Account'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close account and session dialog"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-white/5 hover:text-[#FAFAFA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isSignedIn ? (
          <div className="mt-5 space-y-4">
            {userAccount && (
              <div className="rounded-xl border border-[#D4AF37]/35 bg-[#09090B] p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#D4AF37]">
                    <UserCheck className="h-4 w-4" />
                    <span className="font-semibold">{userAccount.name}</span>
                  </div>
                  <span className="rounded border border-white/15 px-2 py-0.5 font-mono text-[10px] text-[#E4E4E7]">
                    {userAccount.isReviewer ? 'Store Reviewer Sandbox' : userAccount.role}
                  </span>
                </div>
                <p className="text-xs text-[#A1A1AA]">{userAccount.email}</p>
                <p className="text-xs text-[#D4D4D8]">
                  {userAccount.organization} · {userAccount.region}
                </p>
                {userAccount.unlockedSkus.length > 0 && (
                  <p className="font-mono text-[11px] text-emerald-300">
                    Active Entitlements: {userAccount.unlockedSkus.join(', ')}
                  </p>
                )}
              </div>
            )}

            {activeSession && (
              <div className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-1.5 text-sm">
                <div className="flex items-center gap-2 text-emerald-300">
                  <Users className="h-4 w-4" />
                  <span className="font-semibold">Team Presence: {activeSession.name}</span>
                </div>
                <p className="text-xs text-[#A1A1AA]">{activeSession.email}</p>
                <p className="text-xs text-[#D4D4D8]">
                  {activeSession.role} · {activeSession.organization} · Actions: {activeSession.actionsCount}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLegal('deletion');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Request Removal (Owner-Only)</span>
              </button>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    setLoading(true);
                    if (userAccount) await onAccountSignedOut();
                    if (activeSession) await onSignedOut();
                    setLoading(false);
                    onClose();
                  }}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-[#D4AF37]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                >
                  Continue Working
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Clean 5-mode navigation */}
            <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
              {[
                { id: 'account-login' as AuthModalTab, label: 'Sign In', Icon: LogIn },
                { id: 'register' as AuthModalTab, label: 'Create Account', Icon: UserPlus },
                { id: 'forgot-password' as AuthModalTab, label: 'Reset Password', Icon: KeyRound },
                { id: 'team-session' as AuthModalTab, label: 'Team Desk', Icon: Users },
                { id: 'reviewer-sandbox' as AuthModalTab, label: 'Store Reviewer', Icon: Store },
              ].map((item) => {
                const TabIcon = item.Icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap ${
                      active
                        ? 'bg-[#D4AF37] text-[#09090B]'
                        : 'border border-white/15 bg-[#09090B] text-[#D4D4D8] hover:border-[#D4AF37]/50'
                    }`}
                  >
                    <TabIcon className="h-3 w-3" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {tab === 'account-login' && (
              <form onSubmit={handleAccountLogin} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA]">Email Address</label>
                  <input
                    type="email"
                    required
                    value={acctEmail}
                    onChange={(e) => setAcctEmail(e.target.value)}
                    placeholder="you@organization.com"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA]">Password</label>
                  <input
                    type="password"
                    required
                    value={acctPassword}
                    onChange={(e) => setAcctPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setTab('forgot-password')}
                    className="text-[#D4AF37] hover:underline"
                  >
                    Forgot your password?
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('register')}
                    className="text-[#A1A1AA] hover:text-white"
                  >
                    New user? Create account
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                  <span>{loading ? 'Signing In...' : 'Sign In to SMARTFORX'}</span>
                </button>
              </form>
            )}

            {tab === 'register' && (
              <form onSubmit={handleRegisterAccount} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA]">Full Name</label>
                    <input
                      type="text"
                      required
                      value={acctName}
                      onChange={(e) => setAcctName(e.target.value)}
                      placeholder="Full Name"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA]">Email Address</label>
                    <input
                      type="email"
                      required
                      value={acctEmail}
                      onChange={(e) => setAcctEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA]">Password (8+ chars)</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={acctPassword}
                      onChange={(e) => setAcctPassword(e.target.value)}
                      placeholder="Strong password"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA]">Organization</label>
                    <input
                      type="text"
                      value={acctOrg}
                      onChange={(e) => setAcctOrg(e.target.value)}
                      placeholder="Company or Institution"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA]">Region / Country</label>
                  <input
                    type="text"
                    value={acctRegion}
                    onChange={(e) => setAcctRegion(e.target.value)}
                    placeholder="Kenya / UK / US / Global"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <label className="flex items-start gap-2 rounded-lg border border-white/10 bg-[#09090B] p-2.5 text-[11px] text-[#D4D4D8]">
                  <input
                    type="checkbox"
                    checked={acceptedLegal}
                    onChange={(e) => setAcceptedLegal(e.target.checked)}
                    className="mt-0.5 accent-[#D4AF37]"
                  />
                  <span>
                    I accept the{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegal('privacy')}
                      className="font-semibold text-[#D4AF37] underline"
                    >
                      Privacy Policy
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegal('terms')}
                      className="font-semibold text-[#D4AF37] underline"
                    >
                      Terms &amp; Conditions
                    </button>
                    .
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                  <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
                </button>
              </form>
            )}

            {tab === 'forgot-password' && (
              <div className="space-y-3.5">
                {resetStage === 'request' ? (
                  <form onSubmit={handleRequestReset} className="space-y-3">
                    <p className="text-xs text-[#A1A1AA]">
                      Enter your registered email to generate a 15-minute password recovery code.
                    </p>
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
                    >
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                      <span>Generate Recovery Code</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmReset} className="space-y-3">
                    <input
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="Recovery Code (e.g. RST-XXXXXX)"
                      className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={resetNewPass}
                      onChange={(e) => setResetNewPass(e.target.value)}
                      placeholder="New Password (minimum 8 characters)"
                      className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setResetStage('request')}
                        className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#D4D4D8]"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-emerald-300"
                      >
                        {loading ? 'Updating Password...' : 'Set New Password & Sign In'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {tab === 'team-session' && (
              <form onSubmit={handleTeamSignIn} className="space-y-3">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Work Email"
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    {OPERATOR_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Organization"
                    className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="Region (e.g. East Africa / International)"
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A]"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
                  <span>Start Team Desk Presence</span>
                </button>
              </form>
            )}

            {tab === 'reviewer-sandbox' && (
              <form onSubmit={handleReviewerLogin} className="space-y-3.5">
                <div className="rounded-xl border border-sky-400/35 bg-sky-500/10 p-3.5 text-xs leading-relaxed text-sky-100 space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Google Play &amp; Apple App Review Sandbox Account</span>
                  </p>
                  <p>
                    Starts an isolated, strictly non-Owner <strong>Store Reviewer</strong> account with pre-enabled payment/IAP, notifications, password reset, and Owner-controlled removal requests. Zero Owner console access is granted.
                  </p>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A1A1AA]">
                    Optional Reviewer Access Code (leave blank in open sandbox mode)
                  </label>
                  <input
                    type="text"
                    value={reviewerAccessCode}
                    onChange={(e) => setReviewerAccessCode(e.target.value)}
                    placeholder="Optional STORE_REVIEWER_ACCESS_CODE"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-400 px-5 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-sky-300 disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Store className="h-4 w-4" />}
                  <span>{loading ? 'Provisioning Reviewer Sandbox...' : 'Sign In as Store Reviewer (Sandbox)'}</span>
                </button>
              </form>
            )}

            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                {successMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-[#71717A]">
              <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[#D4AF37]">
                Privacy Policy
              </button>
              <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[#D4AF37]">
                Terms &amp; Conditions
              </button>
              <button type="button" onClick={() => onOpenLegal('deletion')} className="hover:text-[#D4AF37]">
                Account Removal Policy
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
