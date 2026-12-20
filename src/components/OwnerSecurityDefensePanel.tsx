import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Eye,
  Fingerprint,
  Loader2,
  Lock,
  Radio,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Terminal,
  Unlock,
  Users,
  Zap,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import type { SecurityAlarmStatus, ThreatEventRecord } from '../types';
import { collectFingerprintAssertion } from '../utils/biometricAndVoice';
import { getInMemoryFpPermission, setInMemoryFpPermission } from '../utils/ownerAuthMemory';
import AnimatedImage from './AnimatedImage';
import LockdownPasswordControl from './LockdownPasswordControl';
import OwnerAegisLatticePanel from './OwnerAegisLatticePanel';
import OwnerBlockedAndCheckInPanel from './OwnerBlockedAndCheckInPanel';
import SecurityStatusBeacon from './SecurityStatusBeacon';

interface OwnerSecurityDefensePanelProps {
  boardToken: string;
  liveAlarm: SecurityAlarmStatus | null;
  onAlarmUpdated: (alarm: SecurityAlarmStatus) => void;
  onSessionExpired?: () => void;
  onSetBoardToken?: (token: string | null) => void;
  refreshSignal?: number;
}

type ThreatSourceFilter = 'all' | 'unacked' | 'backend-waf' | 'client-shield' | 'auth-guard' | 'honeypot';

interface QuantumPostureTelemetry {
  wafDeepBodyInspection: boolean;
  csrfOriginEnforcement: boolean;
  ownerFounderEmailLock: string;
  cryptoHashAlgorithm: string;
  blockedThreatsCount: number;
  quarantinedIpsCount: number;
  securityEpoch: number;
  lockdownMode: boolean;
  membersOnlyGate: boolean;
  capturedAt: string;
}

export default function OwnerSecurityDefensePanel({
  boardToken,
  liveAlarm,
  onAlarmUpdated,
  onSessionExpired,
  onSetBoardToken,
  refreshSignal = 0,
}: OwnerSecurityDefensePanelProps) {
  const [threats, setThreats] = useState<ThreatEventRecord[]>([]);
  const [panelRefreshTick, setPanelRefreshTick] = useState(0);
  const [alarm, setAlarm] = useState<SecurityAlarmStatus | null>(liveAlarm);
  const [quantumPosture, setQuantumPosture] = useState<QuantumPostureTelemetry | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ThreatSourceFilter>('all');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [fingerprintEnabled, setFingerprintEnabled] = useState(false);
  const [hasPasswordSet, setHasPasswordSet] = useState(true);
  const [reauthPasscode, setReauthPasscode] = useState('');
  const [showPasscodeFallback, setShowPasscodeFallback] = useState(false);

  const loadThreats = useCallback(async () => {
    setLoading(true);
    try {
      const [thrRes, statusRes, quantumRes] = await Promise.all([
        fetch('/api/security/threats', {
          headers: { Authorization: `Bearer ${boardToken}` },
        }),
        fetch('/api/security/status', {
          headers: { Authorization: `Bearer ${boardToken}` },
        }),
        fetch('/api/security/quantum-posture', {
          headers: { Authorization: `Bearer ${boardToken}` },
        }),
      ]);
      if (thrRes.status === 401 || statusRes.status === 401 || quantumRes.status === 401) {
        onSessionExpired?.();
        return;
      }
      const thrData = await thrRes.json().catch(() => ({}));
      const statusData = await statusRes.json().catch(() => ({}));
      const quantumData = quantumRes.ok ? await quantumRes.json().catch(() => null) : null;
      if (thrRes.ok) {
        if (Array.isArray(thrData.threats)) {
          setThreats(thrData.threats as ThreatEventRecord[]);
        }
        if (thrData.securityAlarm) {
          const nextAlarm = thrData.securityAlarm as SecurityAlarmStatus;
          setAlarm(nextAlarm);
          onAlarmUpdated(nextAlarm);
        }
      }
      if (statusRes.ok && statusData.posture) {
        setFingerprintEnabled(Boolean(statusData.posture.fingerprintEnabled));
        setHasPasswordSet(Boolean(statusData.posture.hasEmergencyPasscode));
      }
      if (quantumData) {
        setQuantumPosture(quantumData as QuantumPostureTelemetry);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
      setPanelRefreshTick((n) => n + 1);
    }
  }, [boardToken, onAlarmUpdated, onSessionExpired]);

  useEffect(() => {
    void loadThreats();
  }, [loadThreats]);

  useEffect(() => {
    if (liveAlarm) {
      setAlarm(liveAlarm);
      if (liveAlarm.lastThreat) {
        setThreats((prev) => {
          const incoming = liveAlarm.lastThreat!;
          if (prev.some((t) => t.id === incoming.id)) {
            return prev.map((t) => (t.id === incoming.id ? incoming : t));
          }
          return [incoming, ...prev].slice(0, 80);
        });
      }
    }
  }, [liveAlarm]);

  const handleToggleMembersGate = async (nextEnabled: boolean) => {
    setBusyAction('members-gate');
    setActionNotice(null);
    try {
      const bodyPayload: Record<string, unknown> = { enabled: nextEnabled };
      const cached = getInMemoryFpPermission();
      if (cached.token) {
        bodyPayload.fpPermissionToken = cached.token;
      } else if (reauthPasscode.trim() && (showPasscodeFallback || !fingerprintEnabled)) {
        bodyPayload.currentPasscode = reauthPasscode.trim();
      } else if (fingerprintEnabled && !showPasscodeFallback) {
        bodyPayload.fingerprintAssertion = await collectFingerprintAssertion(boardToken);
      } else if (reauthPasscode.trim()) {
        bodyPayload.currentPasscode = reauthPasscode.trim();
      }

      const res = await fetch('/api/security/members-gate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (res.status === 401) {
        setShowPasscodeFallback(true);
        throw new Error(data.error || 'Owner fingerprint or Password required.');
      }
      if (!res.ok) throw new Error(data.error || 'Failed to update access shield.');
      setReauthPasscode('');
      setShowPasscodeFallback(false);
      if (data.securityAlarm) {
        const nextAlarm = data.securityAlarm as SecurityAlarmStatus;
        setAlarm(nextAlarm);
        onAlarmUpdated(nextAlarm);
      }
      setActionNotice({ type: 'success', text: data.message });
    } catch (err) {
      setActionNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Access gate verification failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleTestAlarm = async () => {
    setBusyAction('test-alarm');
    setActionNotice(null);
    try {
      const res = await fetch('/api/security/test-alarm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not run alarm drill.');
      if (data.securityAlarm) {
        const nextAlarm = data.securityAlarm as SecurityAlarmStatus;
        setAlarm(nextAlarm);
        onAlarmUpdated(nextAlarm);
      }
      await loadThreats();
      setActionNotice({ type: 'success', text: data.message });
    } catch (err) {
      setActionNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Alarm drill failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearQuarantines = async () => {
    setBusyAction('clear-bans');
    setActionNotice(null);
    try {
      const res = await fetch('/api/security/quarantine/clear', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
      });
      if (!res.ok) throw new Error('Unable to clear bans.');
      await loadThreats();
      setActionNotice({ type: 'success', text: 'Cleared temporary IP quarantines & login lockouts.' });
    } catch (err) {
      setActionNotice({ type: 'error', text: err instanceof Error ? err.message : 'Failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleLockdown = async () => {
    setBusyAction('lockdown');
    setActionNotice(null);
    try {
      const bodyPayload: Record<string, unknown> = { enabled: !alarm?.lockdownMode };
      const cached = getInMemoryFpPermission();
      if (cached.token) {
        bodyPayload.fpPermissionToken = cached.token;
      } else if (reauthPasscode.trim() && (showPasscodeFallback || !fingerprintEnabled)) {
        bodyPayload.currentPasscode = reauthPasscode.trim();
      } else if (fingerprintEnabled && !showPasscodeFallback) {
        bodyPayload.fingerprintAssertion = await collectFingerprintAssertion(boardToken);
      } else if (reauthPasscode.trim()) {
        bodyPayload.currentPasscode = reauthPasscode.trim();
      }
      const res = await fetch('/api/security/lockdown', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (res.status === 401) {
        setShowPasscodeFallback(true);
        throw new Error(data.error || 'Owner authorization required to toggle Emergency Lockdown.');
      }
      if (!res.ok) throw new Error(data.error || 'Could not update Lockdown state.');
      if (data.fpPermissionToken) {
        setInMemoryFpPermission(data.fpPermissionToken as string, data.fpPermissionExpiresAt as number);
      }
      setReauthPasscode('');
      setShowPasscodeFallback(false);
      await loadThreats();
      setActionNotice({ type: 'success', text: data.message });
    } catch (err) {
      setActionNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Emergency Lockdown toggle failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const visibleThreats = useMemo(() => {
    return threats.filter((item) => {
      if (filter === 'all') return true;
      if (filter === 'unacked') return !item.acknowledged;
      return item.sourceOrigin === filter;
    });
  }, [threats, filter]);

  return (
    <div className="space-y-6 rounded-xl border border-white/10 bg-[#09090B] p-6">
      {/* Live Dual RED / GREEN Hardware Optical Beacon */}
      <SecurityStatusBeacon
        alarm={alarm}
        boardToken={boardToken}
        onAcknowledgeSuccess={(updated) => {
          setAlarm(updated);
          onAlarmUpdated(updated);
          void loadThreats();
        }}
      />

      {/* Visual Showcase: 3 Dedicated Cyber Defense Graphics with Smooth Motion */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
          <AnimatedImage
            src={ASSETS.securityCommandRadar}
            alt="SMARTFORX Perimeter Intrusion Radar Wall Display"
            variant="orbitPulse"
            overlayMode="telemetryGrid"
            containerClassName="aspect-[16/9]"
          />
          <div className="p-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              Live Attack Mapping
            </p>
            <h3 className="mt-1 font-display text-sm font-bold text-[#FAFAFA]">
              Target Surface &amp; Endpoint Radar
            </h3>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Pinpoints the exact division, route, or client DOM surface attackers probe before blocking &amp; banning.
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
          <AnimatedImage
            src={ASSETS.securityBeaconConsole}
            alt="Dual Red Alarm and Green Safe Optical Indicator Module"
            variant="prismBreathe"
            overlayMode="opticScan"
            containerClassName="aspect-[16/9]"
          />
          <div className="p-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-red-400">
              Dual Optical Hardware Signal
            </p>
            <h3 className="mt-1 font-display text-sm font-bold text-[#FAFAFA]">
              Blinking Red Danger / Steady Green OK
            </h3>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Red blinks instantaneously whenever any attack hits frontend or backend; green confirms total peace.
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
          <AnimatedImage
            src={ASSETS.securityBiometricVault}
            alt="Biometric Cryptographic Obsidian Vault Chamber"
            variant="kenBurns"
            overlayMode="specular"
            containerClassName="aspect-[16/9]"
          />
          <div className="p-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              Zero-Leak Perimeter Vault
            </p>
            <h3 className="mt-1 font-display text-sm font-bold text-[#FAFAFA]">
              Non-User Blocker &amp; Data Encryption
            </h3>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Locks out non-users globally while protecting every Owner secret and client record against exfiltration.
            </p>
          </div>
        </div>
      </div>

      {/* Quantum WAF Tier-4 & Cryptographic Posture Matrix */}
      <div className="grid gap-5 rounded-xl border border-cyan-400/35 bg-gradient-to-br from-[#0A1320] via-[#111114] to-[#09090B] p-5 lg:grid-cols-12 lg:items-center">
        <div className="overflow-hidden rounded-lg border border-cyan-400/30 lg:col-span-4">
          <AnimatedImage
            src={ASSETS.techCyberDefenseMatrix}
            alt="SMARTFORX Quantum WAF Tier-4 Cyber Defense Matrix"
            variant="orbitPulse"
            overlayMode="telemetryGrid"
            containerClassName="aspect-[16/9] w-full"
          />
        </div>
        <div className="space-y-3 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                Quantum WAF Tier-4 · Enclave Inspection
              </p>
              <h3 className="mt-0.5 font-display text-base font-bold text-[#FAFAFA]">
                Whole-System Cryptographic Shield &amp; Founder Email Lock
              </h3>
            </div>
            <span className="font-mono text-[11px] font-semibold text-emerald-300 tabular-nums">
              Epoch #{quantumPosture?.securityEpoch ?? 1} · Active
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs">
              <p className="text-[10px] font-mono text-[#71717A]">Designated Founder Lock</p>
              <p className="mt-1 font-mono font-semibold text-[#D4AF37]">
                {quantumPosture?.ownerFounderEmailLock || 'smartforxintelligent@gmail.com'}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs">
              <p className="text-[10px] font-mono text-[#71717A]">Cryptographic Standard</p>
              <p className="mt-1 font-mono font-semibold text-cyan-300">
                {quantumPosture?.cryptoHashAlgorithm || 'HMAC-SHA256 + Scrypt Per-User Salt + WebAuthn FIDO2'}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs">
              <p className="text-[10px] font-mono text-[#71717A]">Deep Body &amp; Origin Shield</p>
              <p className="mt-1 font-mono font-semibold text-emerald-300">
                {quantumPosture?.wafDeepBodyInspection ? 'Deep WAF Enabled' : 'Standard'} ·{' '}
                {quantumPosture?.csrfOriginEnforcement ? 'CSRF Origin Locked' : 'Origin Guard'}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs tabular-nums">
              <p className="text-[10px] font-mono text-[#71717A]">Mitigated &amp; Quarantined</p>
              <p className="mt-1 font-mono font-semibold text-[#FAFAFA]">
                {quantumPosture?.blockedThreatsCount ?? threats.length} threats scrubbed ·{' '}
                {quantumPosture?.quarantinedIpsCount ?? alarm?.quarantinedIpsCount ?? 0} quarantined
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Aegis Lattice Moving-Target Defense Core */}
      <OwnerAegisLatticePanel
        boardToken={boardToken}
        onSessionExpired={onSessionExpired}
        refreshSignal={refreshSignal + panelRefreshTick}
      />

      {/* Enforcement Control Bar: Members-Only Gate + Lockdown + Safe Alarm Drill */}
      <div className="rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              Active Defense &amp; Access Controls
            </p>
            <h3 className="mt-1 font-display text-base font-bold text-[#FAFAFA]">
              Enforce Non-User Blocking, Emergency Lockdown &amp; Alarm Drills
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleTestAlarm()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-50"
            >
              {busyAction === 'test-alarm' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5 text-red-400" />
              )}
              <span>Test Red Blinking Alarm</span>
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void loadThreats()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] hover:border-[#D4AF37]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync Radar</span>
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* Control 1: Members-Only Non-User Blocker */}
          <div className="rounded-lg border border-white/10 bg-[#09090B] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAFAFA]">
                <Users className="h-4 w-4 text-[#D4AF37]" />
                <span>Non-User Website Blocker</span>
              </span>
              <span
                className={`font-mono text-[10px] font-semibold uppercase ${
                  alarm?.membersOnlyGate ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {alarm?.membersOnlyGate ? 'ENFORCED' : 'PUBLIC OPEN'}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#A1A1AA]">
              When armed, visitors who are not signed-in Users or Verified Owners are strictly blocked from accessing website pages and APIs.
            </p>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleToggleMembersGate(!alarm?.membersOnlyGate)}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                alarm?.membersOnlyGate
                  ? 'border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                  : 'bg-[#D4AF37] text-[#09090B] hover:bg-[#E0BE4A]'
              }`}
            >
              {busyAction === 'members-gate' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : alarm?.membersOnlyGate ? (
                <Unlock className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
              <span>
                {alarm?.membersOnlyGate ? 'Allow Public Browsing' : 'Block Non-Users Now'}
              </span>
            </button>
          </div>

          {/* Control 2: Emergency Lockdown */}
          <div className="rounded-lg border border-white/10 bg-[#09090B] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAFAFA]">
                <ShieldOff className="h-4 w-4 text-red-400" />
                <span>Emergency Lockdown</span>
              </span>
              <span
                className={`font-mono text-[10px] font-semibold uppercase ${
                  alarm?.lockdownMode ? 'text-red-400' : 'text-emerald-300'
                }`}
              >
                {alarm?.lockdownMode ? 'LOCKDOWN ON' : 'STANDBY'}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#A1A1AA]">
              Pauses all public write requests, bookings, checkouts, and external submissions during an active incident.
            </p>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleToggleLockdown()}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                alarm?.lockdownMode
                  ? 'bg-emerald-400 text-[#09090B] hover:bg-emerald-300'
                  : 'border border-red-500/45 bg-red-500/15 text-red-200 hover:bg-red-500/25'
              }`}
            >
              {busyAction === 'lockdown' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" />
              )}
              <span>{alarm?.lockdownMode ? 'Lift Emergency Lockdown' : 'Activate Panic Lockdown'}</span>
            </button>
          </div>

          {/* Control 3: Auto-Ban & Quarantine Clear */}
          <div className="rounded-lg border border-white/10 bg-[#09090B] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAFAFA]">
                <Server className="h-4 w-4 text-sky-400" />
                <span>Auto-Quarantine Shield</span>
              </span>
              <span className="font-mono text-[10px] font-semibold text-sky-300 tabular-nums">
                {alarm?.quarantinedIpsCount ?? 0} BANNED
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#A1A1AA]">
              Any source triggering 3 hostile firewall, honeypot, or DOM tamper strikes is banned automatically for 30 minutes.
            </p>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleClearQuarantines()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs font-semibold text-[#E4E4D7] hover:border-[#D4AF37]"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Clear Active IP Bans</span>
            </button>
          </div>
        </div>

        {!showPasscodeFallback && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowPasscodeFallback(true)}
              className="text-[11px] font-medium text-[#D4AF37] hover:underline"
            >
              Lockdown Password / Create or Forgot Password?
            </button>
          </div>
        )}

        {(showPasscodeFallback || !fingerprintEnabled) && (
          <LockdownPasswordControl
            boardToken={boardToken}
            hasPasswordSet={hasPasswordSet}
            passcodeValue={reauthPasscode}
            onPasscodeChange={setReauthPasscode}
            onSetBoardToken={onSetBoardToken}
            onPasswordUpdated={() => {
              setHasPasswordSet(true);
              void loadThreats();
            }}
            onHide={fingerprintEnabled ? () => setShowPasscodeFallback(false) : undefined}
            idPrefix="defense-lockdown"
          />
        )}

        {actionNotice && (
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
              actionNotice.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-red-500/40 bg-red-500/10 text-red-200'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{actionNotice.text}</span>
          </div>
        )}
      </div>

      {/* Blocked Users Registry, Check-In / Check-Out Ledger & Silent Monitor Feedback */}
      <OwnerBlockedAndCheckInPanel
        boardToken={boardToken}
        onSessionExpired={onSessionExpired}
        refreshSignal={refreshSignal + panelRefreshTick}
      />

      {/* Where Attackers Are Targeting Summary */}
      {alarm?.recentTargets && alarm.recentTargets.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#FAFAFA]">
            <Crosshair className="h-4 w-4 text-red-400" />
            <span>Targeted Perimeter Locations (Where Attackers Hit)</span>
          </h3>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {alarm.recentTargets.map((target) => (
              <div
                key={target.targetArea}
                className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs"
              >
                <p className="font-semibold text-[#FAFAFA] line-clamp-1">{target.targetArea}</p>
                <p className="mt-1 font-mono text-[11px] text-red-300 tabular-nums">
                  {target.count} blocked attempt{target.count === 1 ? '' : 's'}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-[#71717A] tabular-nums">
                  Last: {new Date(target.lastAttackAt).toLocaleTimeString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Attack Feed Table (WHERE + WHAT) */}
      <div className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#FAFAFA]">
              <Terminal className="h-4 w-4 text-[#D4AF37]" />
              <span>Blocked Intrusions &amp; Attacker Forensics ({visibleThreats.length})</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">
              Every SQL/XSS/Command/XXE/SSTI probe, client DOM tamper attempt, and unauthorized admin scan is recorded here cleanly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Attacks' },
                { id: 'unacked', label: 'Active Alarms' },
                { id: 'backend-waf', label: 'Backend WAF' },
                { id: 'client-shield', label: 'Frontend DOM' },
                { id: 'auth-guard', label: 'Login & Access' },
                { id: 'honeypot', label: 'Honeypot Trap' },
              ] as { id: ThreatSourceFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  filter === f.id
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B] font-semibold'
                    : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading && threats.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#A1A1AA]">Loading intrusion telemetry...</div>
        ) : visibleThreats.length === 0 ? (
          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-8 text-center">
            <ShieldCheck className="mx-auto h-7 w-7 text-emerald-400" />
            <p className="mt-2 font-display text-sm font-semibold text-[#FAFAFA]">
              Green Status — Zero Blocked Intrusions Matching Filter
            </p>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Use &ldquo;Test Red Blinking Alarm&rdquo; above at any time to verify real-time alerts and alarm acknowledgement.
            </p>
          </div>
        ) : (
          <div className="max-h-[460px] divide-y divide-white/10 overflow-y-auto rounded-lg border border-white/10 bg-[#09090B]">
            {visibleThreats.map((item) => (
              <div key={item.id} className="space-y-2 p-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        item.acknowledged
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {item.acknowledged ? <CheckCircle2 className="h-3 w-3" /> : <Radio className="h-3 w-3" />}
                      <span>{item.acknowledged ? 'Cleared (Green)' : 'Active Alarm (Red)'}</span>
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                      {item.sourceOrigin} · {item.severity}
                    </span>
                    <span className="font-mono text-[10px] text-[#71717A] tabular-nums">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-red-300">
                    {item.action === 'quarantined' ? 'BLOCKED + AUTO-BANNED 30m' : 'BLOCKED'}
                  </span>
                </div>

                <div className="grid gap-3 pt-1 md:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-mono uppercase text-[#71717A]">Where Targeted</p>
                    <p className="font-semibold text-[#FAFAFA]">{item.targetArea}</p>
                    <p className="font-mono text-[11px] text-[#A1A1AA]">
                      {item.method} {item.path} · Source: {item.maskedSource}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase text-[#71717A]">What Attacker Did</p>
                    <p className="font-semibold text-[#FAFAFA]">{item.attackVector}</p>
                    {item.payloadPreview && (
                      <p className="mt-0.5 break-all rounded border border-white/10 bg-[#111114] px-2 py-1 font-mono text-[11px] text-amber-200">
                        {item.payloadPreview}
                      </p>
                    )}
                  </div>
                </div>

                {item.userAgentShort && (
                  <p className="flex items-center gap-1.5 font-mono text-[10px] text-[#71717A]">
                    <Eye className="h-3 w-3" />
                    <span>Client Agent: {item.userAgentShort}</span>
                    <span aria-hidden="true">·</span>
                    <Activity className="h-3 w-3" />
                    <span>{item.criminalClassification}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
