import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RotateCcw,
} from 'lucide-react';
import { getInMemoryFpPermission } from '../utils/ownerAuthMemory';

type LockdownAuthTab = 'verify' | 'create' | 'forgot';

interface LockdownPasswordControlProps {
  boardToken: string;
  hasPasswordSet: boolean;
  passcodeValue: string;
  onPasscodeChange: (value: string) => void;
  onSetBoardToken?: (token: string | null) => void;
  onPasswordUpdated?: (newPasscode: string) => void;
  onHide?: () => void;
  idPrefix?: string;
}

export default function LockdownPasswordControl({
  boardToken,
  hasPasswordSet,
  passcodeValue,
  onPasscodeChange,
  onSetBoardToken,
  onPasswordUpdated,
  onHide,
  idPrefix = 'lockdown',
}: LockdownPasswordControlProps) {
  const [tab, setTab] = useState<LockdownAuthTab>(() => (hasPasswordSet ? 'verify' : 'create'));
  const [localHasPassword, setLocalHasPassword] = useState(hasPasswordSet);
  const [showPasswords, setShowPasswords] = useState(false);

  // Create New Password + Confirm New Password state
  const [createNewPass, setCreateNewPass] = useState('');
  const [createConfirmPass, setCreateConfirmPass] = useState('');

  // Forgot Password state (Old Password -> New Password -> Confirm Password, plus Recovery Key option)
  const [forgotViaRecoveryKey, setForgotViaRecoveryKey] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotConfirmPass, setForgotConfirmPass] = useState('');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setLocalHasPassword(hasPasswordSet);
  }, [hasPasswordSet]);

  const handleCreatePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const nextPass = createNewPass.trim();
    const confirmPass = createConfirmPass.trim();

    if (nextPass.length < 8) {
      setFeedback({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (nextPass !== confirmPass) {
      setFeedback({ type: 'error', text: 'New password and confirm new password do not match.' });
      return;
    }

    setBusy(true);
    try {
      const fpPerm = getInMemoryFpPermission();
      const res = await fetch('/api/security/lockdown-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          newPasscode: nextPass,
          confirmNewPasscode: confirmPass,
          ...(fpPerm.token ? { fpPermissionToken: fpPerm.token } : {}),
          ...(passcodeValue.trim() ? { currentPasscode: passcodeValue.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401 && data?.requiresOldPasswordOrFingerprint) {
          setTab('forgot');
          setForgotNewPass(nextPass);
          setForgotConfirmPass(confirmPass);
          throw new Error(
            'A password is already set. Enter your Old Password below to update to your New Password.',
          );
        }
        throw new Error(data?.error || 'Could not save new password.');
      }

      if (typeof data.token === 'string' && data.token) {
        onSetBoardToken?.(data.token);
      }
      setLocalHasPassword(true);
      setCreateNewPass('');
      setCreateConfirmPass('');
      onPasscodeChange(nextPass);
      onPasswordUpdated?.(nextPass);
      setTab('verify');
      setFeedback({
        type: 'success',
        text: data?.message || 'New password created & confirmed! Click your Lockdown button now.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save Lockdown password.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const nextPass = forgotNewPass.trim();
    const confirmPass = forgotConfirmPass.trim();

    if (!forgotViaRecoveryKey && !oldPass.trim()) {
      setFeedback({ type: 'error', text: 'Please enter your Old Password.' });
      return;
    }
    if (forgotViaRecoveryKey && !recoveryKey.trim()) {
      setFeedback({ type: 'error', text: 'Please enter your Sovereign Recovery Key.' });
      return;
    }
    if (nextPass.length < 8) {
      setFeedback({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (nextPass !== confirmPass) {
      setFeedback({ type: 'error', text: 'New password and confirmation password do not match.' });
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'smartforxintelligent@gmail.com',
          ...(forgotViaRecoveryKey
            ? { recoveryKey: recoveryKey.trim() }
            : { oldPasscode: oldPass.trim() }),
          newPasscode: nextPass,
          confirmNewPasscode: confirmPass,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not update password.');
      }

      if (typeof data.token === 'string' && data.token) {
        onSetBoardToken?.(data.token);
      }
      setLocalHasPassword(true);
      setOldPass('');
      setRecoveryKey('');
      setForgotNewPass('');
      setForgotConfirmPass('');
      onPasscodeChange(nextPass);
      onPasswordUpdated?.(nextPass);
      setTab('verify');
      setFeedback({
        type: 'success',
        text: 'Password updated! Your new password is ready — click your Lockdown button now.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to reset Lockdown password.',
      });
    } finally {
      setBusy(false);
    }
  };

  const createMatches =
    createNewPass.trim().length >= 8 && createNewPass.trim() === createConfirmPass.trim();
  const forgotMatches =
    forgotNewPass.trim().length >= 8 && forgotNewPass.trim() === forgotConfirmPass.trim();

  return (
    <div className="rounded-xl border border-[#D4AF37]/35 bg-[#111114] p-3.5 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-[#FAFAFA]">
          <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />
          <span>Lockdown Password &amp; Recovery</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            {showPasswords ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            <span>{showPasswords ? 'Hide' : 'Show'}</span>
          </button>
          {onHide && (
            <button
              type="button"
              onClick={onHide}
              className="text-[11px] text-[#71717A] hover:text-[#FAFAFA]"
            >
              Hide
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-[#09090B] p-1">
        <button
          type="button"
          onClick={() => {
            setTab('verify');
            setFeedback(null);
          }}
          className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
            tab === 'verify'
              ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
              : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
          }`}
        >
          Verify Password
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('create');
            setFeedback(null);
          }}
          className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
            tab === 'create'
              ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
              : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
          }`}
        >
          Create New Password
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('forgot');
            setFeedback(null);
          }}
          className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
            tab === 'forgot'
              ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
              : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
          }`}
        >
          Forgot Password
        </button>
      </div>

      {tab === 'verify' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-verify-pass`} className="text-[11px] font-medium text-[#A1A1AA]">
              Enter Owner Password to Confirm Lockdown
            </label>
            <button
              type="button"
              onClick={() => {
                setTab('forgot');
                setFeedback(null);
              }}
              className="text-[11px] font-semibold text-[#D4AF37] hover:underline"
            >
              Forgot Password?
            </button>
          </div>
          <input
            id={`${idPrefix}-verify-pass`}
            type={showPasswords ? 'text' : 'password'}
            value={passcodeValue}
            onChange={(e) => onPasscodeChange(e.target.value)}
            placeholder="Enter your Owner password, then click Lockdown"
            className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
          />
          {!localHasPassword && (
            <button
              type="button"
              onClick={() => setTab('create')}
              className="text-[11px] font-medium text-[#D4AF37] hover:underline"
            >
              No password created yet? Click Create New Password
            </button>
          )}
        </div>
      )}

      {tab === 'create' && (
        <form onSubmit={handleCreatePasswordSubmit} className="space-y-3">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor={`${idPrefix}-create-new`} className="block text-[11px] font-medium text-[#A1A1AA]">
                Create New Password (min 8 chars)
              </label>
              <input
                id={`${idPrefix}-create-new`}
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                value={createNewPass}
                onChange={(e) => setCreateNewPass(e.target.value)}
                placeholder="Create new password"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-create-confirm`}
                className="block text-[11px] font-medium text-[#A1A1AA]"
              >
                Confirm New Password
              </label>
              <input
                id={`${idPrefix}-create-confirm`}
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                value={createConfirmPass}
                onChange={(e) => setCreateConfirmPass(e.target.value)}
                placeholder="Confirm new password"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          {createNewPass.trim().length > 0 && createConfirmPass.trim().length > 0 && (
            <p className={`text-[11px] font-medium ${createMatches ? 'text-emerald-400' : 'text-amber-300'}`}>
              {createMatches
                ? 'Passwords match and ready to save.'
                : createNewPass.trim() === createConfirmPass.trim()
                  ? 'Passwords match — please use at least 8 characters.'
                  : 'Passwords do not match yet.'}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="submit"
              disabled={busy}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                createMatches
                  ? 'bg-emerald-400 text-[#09090B] hover:bg-emerald-300'
                  : 'bg-[#D4AF37] text-[#09090B] hover:bg-[#E0BE4A]'
              }`}
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              <span>{busy ? 'Saving Password...' : 'Save & Confirm Password'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('forgot');
                setFeedback(null);
              }}
              className="text-[11px] font-medium text-[#D4AF37] hover:underline"
            >
              Forgot Password?
            </button>
          </div>
        </form>
      )}

      {tab === 'forgot' && (
        <form onSubmit={handleForgotPasswordSubmit} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D4AF37]">
              <KeyRound className="h-3 w-3" />
              <span>Forgot Password · Old → New → Confirm</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setForgotViaRecoveryKey((prev) => !prev);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] hover:text-[#D4AF37]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{forgotViaRecoveryKey ? 'Use Old Password instead' : 'Use Recovery Key'}</span>
            </button>
          </div>

          {!forgotViaRecoveryKey ? (
            <div>
              <label htmlFor={`${idPrefix}-forgot-old`} className="block text-[11px] font-medium text-[#A1A1AA]">
                Old Password
              </label>
              <input
                id={`${idPrefix}-forgot-old`}
                type={showPasswords ? 'text' : 'password'}
                required
                value={oldPass}
                onChange={(e) => setOldPass(e.target.value)}
                placeholder="Enter your old password"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <label htmlFor={`${idPrefix}-forgot-rk`} className="block text-[11px] font-medium text-[#A1A1AA]">
                Sovereign Recovery Key
              </label>
              <input
                id={`${idPrefix}-forgot-rk`}
                type="text"
                required
                value={recoveryKey}
                onChange={(e) => setRecoveryKey(e.target.value)}
                placeholder="SFX-XXXX-XXXX-XXXX-XXXX"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor={`${idPrefix}-forgot-new`} className="block text-[11px] font-medium text-[#A1A1AA]">
                New Password (min 8 chars)
              </label>
              <input
                id={`${idPrefix}-forgot-new`}
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                value={forgotNewPass}
                onChange={(e) => setForgotNewPass(e.target.value)}
                placeholder="Enter new password"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-forgot-confirm`}
                className="block text-[11px] font-medium text-[#A1A1AA]"
              >
                Confirm Password
              </label>
              <input
                id={`${idPrefix}-forgot-confirm`}
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                value={forgotConfirmPass}
                onChange={(e) => setForgotConfirmPass(e.target.value)}
                placeholder="Confirm new password"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          {forgotNewPass.trim().length > 0 && forgotConfirmPass.trim().length > 0 && (
            <p className={`text-[11px] font-medium ${forgotMatches ? 'text-emerald-400' : 'text-amber-300'}`}>
              {forgotMatches
                ? 'New password and confirmation match.'
                : forgotNewPass.trim() === forgotConfirmPass.trim()
                  ? 'Passwords match — please use at least 8 characters.'
                  : 'Passwords do not match yet.'}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
            <span>{busy ? 'Updating Password...' : 'Update Password & Unlock Lockdown'}</span>
          </button>
        </form>
      )}

      {feedback && (
        <div
          className={`rounded-lg border px-3 py-2 text-[11px] ${
            feedback.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
}
