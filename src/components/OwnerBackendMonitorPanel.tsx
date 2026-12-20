import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Church,
  Cpu,
  CreditCard,
  Database,
  Download,
  Fingerprint,
  GitBranch,
  Globe,
  HardDrive,
  Hospital,
  Layers,
  Loader2,
  Lock,
  Music2,
  Pause,
  Play,
  Power,
  Radio,
  RefreshCw,
  Save,
  Scale,
  Server,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Unlock,
  Users,
  Volume2,
  Wrench,
  Zap,
} from 'lucide-react';
import { ASSETS } from '../data/smartforxData';
import type {
  BackendTelemetrySnapshot,
  OwnerModuleId,
  OwnerSystemsControlSnapshot,
} from '../types';
import { collectFingerprintAssertion } from '../utils/biometricAndVoice';
import { getInMemoryFpPermission, setInMemoryFpPermission } from '../utils/ownerAuthMemory';
import LockdownPasswordControl from './LockdownPasswordControl';
import AnimatedImage from './AnimatedImage';

interface OwnerBackendMonitorPanelProps {
  boardToken: string;
  refreshSignal?: number;
  liveTelemetry: BackendTelemetrySnapshot | null;
  streamConnected: boolean;
  onTelemetryUpdated: (telemetry: BackendTelemetrySnapshot) => void;
  onProbeLogged?: () => void;
  onSessionExpired?: () => void;
  onSetBoardToken?: (token: string | null) => void;
  onSelectOwnerModule?: (module: OwnerModuleId) => void;
}

function formatUptime(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function statusCodeStyle(code: number): string {
  if (code >= 500) return 'border-red-500/40 bg-red-500/10 text-red-300';
  if (code >= 400) return 'border-amber-500/40 bg-amber-500/10 text-amber-300';
  return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
}

export default function OwnerBackendMonitorPanel({
  boardToken,
  refreshSignal = 0,
  liveTelemetry,
  streamConnected,
  onTelemetryUpdated,
  onProbeLogged,
  onSessionExpired,
  onSetBoardToken,
  onSelectOwnerModule,
}: OwnerBackendMonitorPanelProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [probing, setProbing] = useState(false);
  const [systems, setSystems] = useState<OwnerSystemsControlSnapshot | null>(null);
  const [busyActionKey, setBusyActionKey] = useState<string | null>(null);
  const [probeNotice, setProbeNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [emergencyLockdownInput, setEmergencyLockdownInput] = useState('');
  const [showEmergencyInput, setShowEmergencyInput] = useState(false);
  const [routeFilter, setRouteFilter] = useState<
    | 'all'
    | 'accounts'
    | 'payments'
    | 'notifications'
    | 'corporate'
    | 'legal'
    | 'support'
    | 'autofix'
    | 'community'
    | 'studio'
    | 'mall'
    | 'hospital'
    | 'church'
    | 'broadcast'
    | 'band'
    | 'ai'
    | 'auth'
    | 'security'
    | 'system'
  >('all');

  const handleExportTelemetrySnapshot = () => {
    if (!liveTelemetry) return;
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), telemetry: liveTelemetry, systems }, null, 2)],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartforx-backend-telemetry-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fetchSystemsAndTelemetry = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/owner/systems-control', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (res.ok) {
        if (data?.systems) {
          setSystems(data.systems as OwnerSystemsControlSnapshot);
        }
        if (data?.telemetry) {
          onTelemetryUpdated(data.telemetry as BackendTelemetrySnapshot);
        }
      }
    } catch {
      // Non-fatal
    } finally {
      setRefreshing(false);
    }
  }, [boardToken, onSessionExpired, onTelemetryUpdated]);

  useEffect(() => {
    void fetchSystemsAndTelemetry();
  }, [fetchSystemsAndTelemetry, refreshSignal]);

  const executeSystemAction = async (
    actionKey: string,
    payload: {
      action: string;
      targetId?: string;
      enabled?: boolean;
      revokeAllSessions?: boolean;
    },
    requireFingerprintReauth = false,
  ) => {
    setBusyActionKey(actionKey);
    setProbeNotice(null);
    try {
      const extraBody: Record<string, unknown> = {};
      if (requireFingerprintReauth) {
        const cached = getInMemoryFpPermission();
        if (cached.token) {
          extraBody.fpPermissionToken = cached.token;
        } else if (emergencyLockdownInput.trim() && (showEmergencyInput || !systems?.security.fingerprintEnabled)) {
          extraBody.currentPasscode = emergencyLockdownInput.trim();
        } else if (systems?.security.fingerprintEnabled && !showEmergencyInput) {
          extraBody.fingerprintAssertion = await collectFingerprintAssertion(boardToken);
        } else if (emergencyLockdownInput.trim()) {
          extraBody.currentPasscode = emergencyLockdownInput.trim();
        } else if (systems?.security.fingerprintEnabled) {
          extraBody.fingerprintAssertion = await collectFingerprintAssertion(boardToken);
        } else {
          setShowEmergencyInput(true);
          throw new Error('Enter or create your Lockdown password below to confirm Lockdown or Session Kill.');
        }
      }

      const res = await fetch('/api/owner/systems-control/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          ...payload,
          ...extraBody,
        }),
      });
      if (res.status === 401) {
        const errData = await res.json().catch(() => ({}));
        if (errData?.requiresFingerprint) {
          setShowEmergencyInput(true);
          throw new Error(errData.error || 'Fingerprint verification required.');
        }
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not apply system change.');
      }

      if (typeof data.fpPermissionToken === 'string' && data.fpPermissionToken) {
        setInMemoryFpPermission(
          data.fpPermissionToken,
          typeof data.fpPermissionExpiresAt === 'number' ? data.fpPermissionExpiresAt : undefined,
        );
      }
      if (typeof data.token === 'string' && data.token) {
        onSetBoardToken?.(data.token);
      }
      if (data.systems) {
        setSystems(data.systems as OwnerSystemsControlSnapshot);
      }
      if (data.telemetry) {
        onTelemetryUpdated(data.telemetry as BackendTelemetrySnapshot);
      }
      setEmergencyLockdownInput('');
      onProbeLogged?.();
      setProbeNotice({
        type: 'success',
        text: data.message || 'Live system update applied.',
      });
    } catch (err) {
      setProbeNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to execute system control.',
      });
    } finally {
      setBusyActionKey(null);
    }
  };

  const handleRunBackendProbe = async () => {
    setProbing(true);
    setProbeNotice(null);
    try {
      const res = await fetch('/api/activity/backend-health/probe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok || !data?.telemetry) {
        throw new Error(data?.error || 'Backend probe failed.');
      }
      const snapshot = data.telemetry as BackendTelemetrySnapshot;
      onTelemetryUpdated(snapshot);
      await fetchSystemsAndTelemetry();
      onProbeLogged?.();
      setProbeNotice({
        type: 'success',
        text: `Live backend probe verified: ${snapshot.requests.avgLatencyMs}ms avg latency · ${snapshot.memory.heapUsedMb} MB heap · ${snapshot.storeStats.mallListingsCount} Mall SKUs.`,
      });
    } catch (err) {
      setProbeNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to execute backend probe.',
      });
    } finally {
      setProbing(false);
    }
  };

  if (!liveTelemetry) {
    return (
      <div className="rounded-xl border border-[#D4AF37]/30 bg-[#09090B] p-10 text-center font-mono text-xs text-[#D4AF37]">
        Connecting to Owner All-Systems Telemetry &amp; Control Engine...
      </div>
    );
  }

  const heapPct =
    liveTelemetry.memory.heapTotalMb > 0
      ? Math.min(100, Math.round((liveTelemetry.memory.heapUsedMb / liveTelemetry.memory.heapTotalMb) * 100))
      : 0;

  const filteredRequests = liveTelemetry.recentRequests.filter((item) =>
    routeFilter === 'all' ? true : item.category === routeFilter,
  );

  const cachedFpPermission = Boolean(getInMemoryFpPermission().token);

  return (
    <div className="space-y-6 rounded-2xl border border-sky-400/35 bg-[#0E1220] p-6">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
            <Server className="h-3.5 w-3.5" />
            <span>Owner-Only All-Systems Monitor &amp; Live Control Center</span>
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#FAFAFA]">
            Inspect Health &amp; Modify All Platform Systems Live
          </h2>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Control Fingerprint Lockdown, Workflow DAGs, Market Hub Mall channels, Broadcast Studio (14), Band Studio (14), AI Voice cache, and backend persistence without leaving Private Owner Live Activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap ${
              streamConnected
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>{streamConnected ? 'SSE Live Feed On' : 'Polling Mode'}</span>
          </span>

          <button
            type="button"
            onClick={fetchSystemsAndTelemetry}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh All</span>
          </button>

          <button
            type="button"
            onClick={() => executeSystemAction('self-heal', { action: 'run_self_heal' })}
            disabled={busyActionKey === 'self-heal'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-60 whitespace-nowrap"
          >
            {busyActionKey === 'self-heal' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wrench className="h-3.5 w-3.5" />
            )}
            <span>Instant Self-Heal</span>
          </button>

          <button
            type="button"
            onClick={handleExportTelemetrySnapshot}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs font-medium text-[#D4D4D8] hover:border-[#D4AF37] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={handleRunBackendProbe}
            disabled={probing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
          >
            {probing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
            <span>{probing ? 'Running Probe...' : 'Run Live Probe'}</span>
          </button>
        </div>
      </div>

      {probeNotice && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
            probeNotice.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {probeNotice.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{probeNotice.text}</span>
        </div>
      )}

      {/* ALL-SYSTEMS ANIMATED VISUAL FLEET */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {(
          [
            {
              id: 'private-office' as OwnerModuleId,
              title: 'Private Office',
              badge: '8 Staff Roles',
              image: ASSETS.ownerLiveSanctum,
              accent: 'text-amber-300',
            },
            {
              id: 'market-mall' as OwnerModuleId,
              title: '26-Wing Mall',
              badge: 'Full Plaza Sync',
              image: ASSETS.mallSupermarketPlaza,
              accent: 'text-sky-300',
            },
            {
              id: 'hospital-ops' as OwnerModuleId,
              title: 'Hospital Ops',
              badge: 'Wards & Pharmacy',
              image: ASSETS.hospitalCenter,
              accent: 'text-rose-300',
            },
            {
              id: 'church-activities' as OwnerModuleId,
              title: 'Church 5K',
              badge: 'Sanctuary & Altar',
              image: ASSETS.churchSanctuary,
              accent: 'text-violet-300',
            },
            {
              id: 'broadcast-studio' as OwnerModuleId,
              title: 'Broadcast 5K',
              badge: '14 Live Feeds',
              image: ASSETS.broadcastStudioStage,
              accent: 'text-emerald-300',
            },
            {
              id: 'band-studio' as OwnerModuleId,
              title: 'Band Studio',
              badge: 'Masters & Tour',
              image: ASSETS.bandLiveStageArena,
              accent: 'text-amber-200',
            },
          ] as const
        ).map((card, idx) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectOwnerModule?.(card.id)}
            className="group overflow-hidden rounded-xl border border-white/15 bg-[#14192B] text-left transition-all hover:border-sky-400/60"
          >
            <AnimatedImage
              src={card.image}
              alt={card.title}
              variant={idx % 2 === 0 ? 'auroraDrift' : 'orbitPulse'}
              overlayMode="specular"
              containerClassName="h-20 w-full"
            >
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1220]/95 via-[#0E1220]/25 to-transparent" />
              <div className="absolute inset-x-2 bottom-1.5">
                <p className={`truncate text-[10px] font-semibold ${card.accent}`}>{card.badge}</p>
                <p className="truncate text-xs font-bold text-white">{card.title}</p>
              </div>
            </AnimatedImage>
          </button>
        ))}
      </div>

      {/* ALL-SYSTEMS LIVE CONTROL MATRIX */}
      {systems && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <Layers className="h-4 w-4 text-sky-400" />
              <span>All-Systems Interactive Control Matrix</span>
            </h3>
            <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
              Synced {new Date(systems.capturedAt).toLocaleTimeString()}
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* 1. Security, Fingerprint & Panic Lockdown System */}
            <div className="space-y-3 rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                  <Lock className="h-4 w-4 text-[#D4AF37]" />
                  <span>Security &amp; Fingerprint Lockdown</span>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    systems.security.lockdownMode
                      ? 'border-red-500/50 bg-red-500/15 text-red-300'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {systems.security.lockdownMode ? 'LOCKDOWN ACTIVE' : 'GUARDED NORMAL'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-[#09090B] p-3 font-mono text-[11px] tabular-nums">
                <div>
                  <p className="text-[10px] text-[#71717A]">Fingerprints</p>
                  <p className="font-semibold text-[#FAFAFA]">
                    {systems.security.fingerprintCount} ({systems.security.fingerprintGateActive ? 'Armed' : 'Paused'})
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#71717A]">Epoch / 2FA</p>
                  <p className="font-semibold text-[#D4AF37]">
                    #{systems.security.securityEpoch} · {systems.security.totpEnabled ? '2FA' : 'FP'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#71717A]">Quarantined</p>
                  <p className="font-semibold text-[#FAFAFA]">
                    {systems.security.quarantinedIpsCount} IPs · {systems.security.blockedProbes} blocked
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-[#A1A1AA]">
                {cachedFpPermission
                  ? 'Owner Fingerprint Permission active for this session — Lockdown and Session Revoke execute immediately without re-prompting.'
                  : systems.security.fingerprintEnabled
                    ? 'Protected by Owner Fingerprint — click either action to scan your finger cleanly (no code typing).'
                    : 'Confirm with your Emergency Text Passcode.'}
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyActionKey === 'lockdown'}
                  onClick={() =>
                    executeSystemAction(
                      'lockdown',
                      { action: 'toggle_lockdown', enabled: !systems.security.lockdownMode },
                      true,
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    systems.security.lockdownMode
                      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      : 'border-red-500/45 bg-red-500/15 text-red-200 hover:bg-red-500/25'
                  }`}
                >
                  {busyActionKey === 'lockdown' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : systems.security.fingerprintEnabled ? (
                    <Fingerprint className="h-3.5 w-3.5" />
                  ) : systems.security.lockdownMode ? (
                    <Unlock className="h-3.5 w-3.5" />
                  ) : (
                    <Power className="h-3.5 w-3.5" />
                  )}
                  <span>{systems.security.lockdownMode ? 'Lift Lockdown' : 'Fingerprint Lockdown'}</span>
                </button>

                <button
                  type="button"
                  disabled={busyActionKey === 'revoke-sessions'}
                  onClick={() =>
                    executeSystemAction(
                      'revoke-sessions',
                      { action: 'revoke_other_sessions' },
                      true,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#09090B] px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                >
                  <Fingerprint className="h-3.5 w-3.5" />
                  <span>Revoke Other Sessions</span>
                </button>

                <button
                  type="button"
                  disabled={busyActionKey === 'clear-quarantines'}
                  onClick={() => executeSystemAction('clear-quarantines', { action: 'clear_quarantines' })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#E4E4D7] hover:border-[#D4AF37]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Clear Bans</span>
                </button>

                {onSelectOwnerModule && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectOwnerModule('intrusion-defense')}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200 hover:bg-red-500/20"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 text-red-400" />
                      <span>Open Intrusion Radar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectOwnerModule('sha256')}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#D4AF37]"
                    >
                      <span>Open SHA-256 Vault</span>
                    </button>
                  </>
                )}
              </div>

              {systems.security.fingerprintEnabled && !showEmergencyInput && (
                <button
                  type="button"
                  onClick={() => setShowEmergencyInput(true)}
                  className="text-[11px] font-medium text-[#D4AF37] hover:underline"
                >
                  Lockdown Password / Create or Forgot Password?
                </button>
              )}

              {(showEmergencyInput || !systems.security.fingerprintEnabled) && (
                <LockdownPasswordControl
                  boardToken={boardToken}
                  hasPasswordSet={Boolean(systems.security.hasEmergencyPasscode)}
                  passcodeValue={emergencyLockdownInput}
                  onPasscodeChange={setEmergencyLockdownInput}
                  onSetBoardToken={onSetBoardToken}
                  onPasswordUpdated={() => {
                    void fetchSystemsAndTelemetry();
                  }}
                  onHide={systems.security.fingerprintEnabled ? () => setShowEmergencyInput(false) : undefined}
                  idPrefix="backend-lockdown"
                />
              )}
            </div>

            {/* 2. Market Hub Mall & 7 Social / 5 Marketplace Sync */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                  <ShoppingBag className="h-4 w-4 text-[#D4AF37]" />
                  <span>Market Hub Mall · 7 Socials &amp; 5 Marketplaces</span>
                </div>
                <span className="font-mono text-[11px] text-[#D4AF37]">
                  {systems.mall.domain}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-[#09090B] p-3 font-mono text-[11px] tabular-nums">
                <div>
                  <p className="text-[10px] text-[#71717A]">Listings / Synced</p>
                  <p className="font-semibold text-[#FAFAFA]">
                    {systems.mall.listingsCount} ({systems.mall.autoSyncedCount} synced)
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#71717A]">Socials / Markets</p>
                  <p className="font-semibold text-emerald-300">
                    {systems.mall.activatedSocialsCount}/7 · {systems.mall.activatedMarketplacesCount}/5
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#71717A]">Orders / Suites</p>
                  <p className="font-semibold text-[#D4AF37]">
                    {systems.mall.ordersCount} · {systems.mall.vendorsCount}
                  </p>
                </div>
              </div>

              {systems.mall.wingBreakdown && systems.mall.wingBreakdown.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {systems.mall.wingBreakdown.map((wb) => (
                    <span
                      key={wb.wing}
                      className="rounded border border-white/10 bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-[#D4D4D8] tabular-nums"
                    >
                      {wb.wing}: {wb.count} ({wb.totalStock} stock)
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyActionKey === 'mall-socials'}
                  onClick={() =>
                    executeSystemAction('mall-socials', {
                      action: 'toggle_mall_all_socials',
                      enabled: systems.mall.activatedSocialsCount < 7,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                >
                  {systems.mall.activatedSocialsCount < 7 ? (
                    <Play className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Pause className="h-3.5 w-3.5 text-amber-300" />
                  )}
                  <span>
                    {systems.mall.activatedSocialsCount < 7 ? 'Activate All 7 Socials' : 'Pause All 7 Socials'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busyActionKey === 'mall-markets'}
                  onClick={() =>
                    executeSystemAction('mall-markets', {
                      action: 'toggle_mall_all_marketplaces',
                      enabled: systems.mall.activatedMarketplacesCount < 5,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                >
                  {systems.mall.activatedMarketplacesCount < 5 ? (
                    <Play className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Pause className="h-3.5 w-3.5 text-amber-300" />
                  )}
                  <span>
                    {systems.mall.activatedMarketplacesCount < 5
                      ? 'Activate All 5 Markets'
                      : 'Pause All 5 Markets'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busyActionKey === 'mall-sync'}
                  onClick={() => executeSystemAction('mall-sync', { action: 'sync_all_mall_listings' })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-emerald-300 hover:border-emerald-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Force Sync Stock</span>
                </button>

                {onSelectOwnerModule && (
                  <button
                    type="button"
                    onClick={() => onSelectOwnerModule('market-mall')}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                  >
                    <span>Edit Mall Studio</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3. Broadcast Media 5K Studio (Live 14 Channels Toggle) */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                  <Radio className="h-4 w-4 text-[#D4AF37]" />
                  <span>Broadcast Media 5K Channels ({systems.broadcast.connectedChannels}/{systems.broadcast.totalChannels})</span>
                </div>
                {onSelectOwnerModule && (
                  <button
                    type="button"
                    onClick={() => onSelectOwnerModule('broadcast-studio')}
                    className="text-xs font-semibold text-[#D4AF37] hover:underline"
                  >
                    Full Studio
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#A1A1AA]">
                Toggle any Broadcast Media channel live status directly from Private Owner Live Activity ({systems.broadcast.dispatchesCount} dispatches stored).
              </p>
              <div className="flex flex-wrap gap-1.5">
                {systems.broadcast.channels.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    disabled={busyActionKey === `bc-${ch.id}`}
                    onClick={() =>
                      executeSystemAction(`bc-${ch.id}`, {
                        action: 'toggle_broadcast_channel',
                        targetId: ch.id,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      ch.connected
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                        : 'border-white/10 bg-[#09090B] text-[#71717A] hover:border-[#D4AF37]/40 hover:text-[#FAFAFA]'
                    }`}
                  >
                    {ch.connected ? (
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Pause className="h-3 w-3 text-[#71717A]" />
                    )}
                    <span>{ch.platform}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Band Music & 5K Stage Platforms (Live Toggle) */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                  <Music2 className="h-4 w-4 text-[#D4AF37]" />
                  <span>Band Studio Music Platforms ({systems.band.connectedPlatforms}/{systems.band.totalPlatforms})</span>
                </div>
                {onSelectOwnerModule && (
                  <button
                    type="button"
                    onClick={() => onSelectOwnerModule('band-studio')}
                    className="text-xs font-semibold text-[#D4AF37] hover:underline"
                  >
                    Full Studio
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#A1A1AA]">
                {systems.band.tracksCount} studio masters · {systems.band.bookingsCount} private bookings · {systems.band.vipSeatsRemaining} VIP concert seats remaining. Click any platform to toggle live link.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {systems.band.platforms.map((plat) => (
                  <button
                    key={plat.id}
                    type="button"
                    disabled={busyActionKey === `band-${plat.id}`}
                    onClick={() =>
                      executeSystemAction(`band-${plat.id}`, {
                        action: 'toggle_band_platform',
                        targetId: plat.id,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      plat.connected
                        ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#F5D77A] hover:bg-[#D4AF37]/25'
                        : 'border-white/10 bg-[#09090B] text-[#71717A] hover:border-[#D4AF37]/40 hover:text-[#FAFAFA]'
                    }`}
                  >
                    {plat.connected ? (
                      <CheckCircle2 className="h-3 w-3 text-[#D4AF37]" />
                    ) : (
                      <Pause className="h-3 w-3 text-[#71717A]" />
                    )}
                    <span>{plat.platform}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4B. Hospital Operations & Clinical Wards Control */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                  <Hospital className="h-4 w-4 text-[#D4AF37]" />
                  <span>Hospital Operations &amp; Triage Wards</span>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    systems.hospital.emergencyAlertActive
                      ? 'border-red-500/45 bg-red-500/15 text-red-300'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {systems.hospital.emergencyAlertActive ? 'TRAUMA DIVERSION' : 'WARDS NORMAL'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-[#09090B] p-3 font-mono text-[11px] tabular-nums">
                <div>
                  <p className="text-[10px] text-[#71717A]">Beds Available</p>
                  <p className="font-semibold text-[#FAFAFA]">
                    {systems.hospital.availableBeds}/{systems.hospital.totalBeds}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#71717A]">Clinical Wards</p>
                  <p className="font-semibold text-emerald-300">
                    {systems.hospital.departmentsCount} active
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#71717A]">Triage Tickets</p>
                  <p className="font-semibold text-[#D4AF37]">
                    {systems.hospital.pendingTriageCount} pending / {systems.hospital.appointmentsCount}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyActionKey === 'hospital-alert'}
                  onClick={() =>
                    executeSystemAction('hospital-alert', {
                      action: 'toggle_hospital_emergency_alert',
                      enabled: !systems.hospital.emergencyAlertActive,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                    systems.hospital.emergencyAlertActive
                      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                      : 'border-amber-500/45 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>
                    {systems.hospital.emergencyAlertActive ? 'Clear Trauma Alert' : 'Trigger Trauma Alert'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busyActionKey === 'hospital-restock'}
                  onClick={() =>
                    executeSystemAction('hospital-restock', { action: 'restock_hospital_pharmacies' })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-emerald-300 hover:border-emerald-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Restock Pharmacies</span>
                </button>

                {onSelectOwnerModule && (
                  <button
                    type="button"
                    onClick={() => onSelectOwnerModule('hospital-ops')}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                  >
                    <span>Manage Hospital Console</span>
                  </button>
                )}
              </div>
            </div>

            {/* 4C. Church Activities & Sanctuary 5K Stream */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                  <Church className="h-4 w-4 text-[#D4AF37]" />
                  <span>Church Activities &amp; Sanctuary 5K</span>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    systems.church.livestreamLive
                      ? 'border-red-500/45 bg-red-500/15 text-red-300'
                      : 'border-white/15 bg-[#09090B] text-[#A1A1AA]'
                  }`}
                >
                  {systems.church.livestreamLive ? '5K ON AIR' : 'STANDBY'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-[#09090B] p-3 font-mono text-[11px] tabular-nums">
                <div>
                  <p className="text-[10px] text-[#71717A]">Services / RSVPs</p>
                  <p className="font-semibold text-[#FAFAFA]">
                    {systems.church.servicesCount} · {systems.church.rsvpsCount} RSVPs
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#71717A]">Prayer Requests</p>
                  <p className="font-semibold text-[#D4AF37]">
                    {systems.church.pendingPrayersCount} open / {systems.church.totalPrayersCount}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#71717A]">Ministry Volunteers</p>
                  <p className="font-semibold text-emerald-300">
                    {systems.church.outreachCount} active
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyActionKey === 'church-stream'}
                  onClick={() =>
                    executeSystemAction('church-stream', {
                      action: 'toggle_church_livestream',
                      enabled: !systems.church.livestreamLive,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                >
                  <Radio className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>{systems.church.livestreamLive ? 'Stop 5K Stream' : 'Go Live 5K Stream'}</span>
                </button>

                {onSelectOwnerModule && (
                  <button
                    type="button"
                    onClick={() => onSelectOwnerModule('church-activities')}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                  >
                    <span>Manage Church Console</span>
                  </button>
                )}
              </div>
            </div>

            {/* 5. Autonomous Workflows & Marketing Autopilot */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                  <GitBranch className="h-4 w-4 text-[#D4AF37]" />
                  <span>Workflow DAGs ({systems.workflows.length}) &amp; SEO Autopilot</span>
                </div>
                <button
                  type="button"
                  disabled={busyActionKey === 'autopilot'}
                  onClick={() =>
                    executeSystemAction('autopilot', { action: 'toggle_marketing_autopilot' })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                    systems.marketing.autopilotEnabled
                      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                      : 'border-white/15 bg-[#09090B] text-[#A1A1AA]'
                  }`}
                >
                  {systems.marketing.autopilotEnabled ? (
                    <Play className="h-3 w-3" />
                  ) : (
                    <Pause className="h-3 w-3" />
                  )}
                  <span>
                    SEO Autopilot: {systems.marketing.autopilotEnabled ? 'ON' : 'PAUSED'}
                  </span>
                </button>
              </div>

              {systems.workflows.length === 0 ? (
                <p className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs text-[#71717A]">
                  No custom workflow blueprints compiled yet. Generate workflows inside OMNI CORE Workspace to manage them here.
                </p>
              ) : (
                <div className="max-h-44 divide-y divide-white/10 overflow-y-auto rounded-lg border border-white/10 bg-[#09090B]">
                  {systems.workflows.map((wf) => (
                    <div
                      key={wf.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#FAFAFA]">{wf.title}</p>
                        <p className="font-mono text-[10px] text-[#71717A]">
                          {wf.sector} · SLA {wf.slaWindow} ({wf.slaCompliancePct}%)
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyActionKey === `wf-${wf.id}`}
                        onClick={() =>
                          executeSystemAction(`wf-${wf.id}`, {
                            action: 'toggle_workflow',
                            targetId: wf.id,
                          })
                        }
                        className={`shrink-0 rounded border px-2.5 py-1 font-mono text-[10px] font-semibold ${
                          wf.paused
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                            : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        }`}
                      >
                        {wf.paused ? 'PAUSED · Resume' : 'ARMED · Pause'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 6. Research Hub, Ask OMNI Voice Cache & Persistence Controls */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                  <Sparkles className="h-4 w-4 text-[#D4AF37]" />
                  <span>Research Hub, Ask OMNI AI &amp; Vault Persistence</span>
                </div>
                <span
                  className={`font-mono text-[10px] font-semibold ${
                    systems.researchAi.geminiConfigured ? 'text-emerald-300' : 'text-sky-300'
                  }`}
                >
                  {systems.researchAi.geminiConfigured ? 'OMNI AI ONLINE' : 'EDGE READY'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-[#09090B] p-3 font-mono text-[11px] tabular-nums">
                <div>
                  <p className="text-[10px] text-[#71717A]">Research / ZOPA</p>
                  <p className="font-semibold text-[#FAFAFA]">
                    {systems.researchAi.researchHistoryCount} · {systems.researchAi.conflictAccordsCount} accords
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#71717A]">Voice TTS Cache</p>
                  <p className="font-semibold text-[#D4AF37]">
                    {systems.researchAi.ttsCacheEntries} clips
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#71717A]">Private Vault / Leads</p>
                  <p className="font-semibold text-emerald-300">
                    {systems.researchAi.privateVaultCount} · {systems.researchAi.leadsCount} leads
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyActionKey === 'flush-store'}
                  onClick={() => executeSystemAction('flush-store', { action: 'flush_store' })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                >
                  <Save className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>Flush Store to Disk</span>
                </button>

                <button
                  type="button"
                  disabled={busyActionKey === 'clear-tts'}
                  onClick={() => executeSystemAction('clear-tts', { action: 'clear_tts_cache' })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#E4E4D7] hover:border-[#D4AF37]"
                >
                  {busyActionKey === 'clear-tts' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-[#D4AF37]" />
                  )}
                  <span>Reset Voice Cache</span>
                </button>

                {onSelectOwnerModule && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectOwnerModule('vault-archive')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <span>Downloads &amp; Copies ({systems.researchAi.privateVaultCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectOwnerModule('global-holidays')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                    >
                      <span>195-Country Wishes</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* 7. Accounts, Payments & IAP, Notifications, Corporate Permits & Store Legal Monitor */}
            {systems.accountsPaymentsCompliance && (
              <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-[#111114] p-5 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                    <CreditCard className="h-4 w-4 text-[#D4AF37]" />
                    <span>
                      Accounts, Payments &amp; IAP, Notifications, Permits &amp; Store Legal Backend
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-emerald-300">
                    {systems.accountsPaymentsCompliance.corporateEntityName} · {systems.accountsPaymentsCompliance.officialDomain}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3 font-mono text-[11px] sm:grid-cols-5 tabular-nums">
                  <div>
                    <p className="flex items-center gap-1 text-[10px] text-[#71717A]">
                      <Users className="h-3 w-3 text-[#D4AF37]" />
                      <span>Member Accounts</span>
                    </p>
                    <p className="mt-0.5 font-semibold text-[#FAFAFA]">
                      {systems.accountsPaymentsCompliance.userAccountsCount} accounts · {systems.researchAi.activeSessionsCount} active
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1 text-[10px] text-[#71717A]">
                      <CreditCard className="h-3 w-3 text-emerald-400" />
                      <span>Payments &amp; IAP</span>
                    </p>
                    <p className="mt-0.5 font-semibold text-emerald-300">
                      ${systems.accountsPaymentsCompliance.paymentsGrossUsd.toLocaleString()} / KES{' '}
                      {systems.accountsPaymentsCompliance.paymentsGrossKes.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-[#71717A]">
                      {systems.accountsPaymentsCompliance.paymentsCompletedCount} paid ·{' '}
                      {systems.accountsPaymentsCompliance.paymentsRefundedCount} refunded
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1 text-[10px] text-[#71717A]">
                      <Bell className="h-3 w-3 text-sky-400" />
                      <span>Notifications</span>
                    </p>
                    <p className="mt-0.5 font-semibold text-[#FAFAFA]">
                      {systems.accountsPaymentsCompliance.notificationsUnreadCount} unread /{' '}
                      {systems.accountsPaymentsCompliance.notificationsTotalCount} total
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1 text-[10px] text-[#71717A]">
                      <Globe className="h-3 w-3 text-[#D4AF37]" />
                      <span>Permits &amp; Insurance</span>
                    </p>
                    <p className="mt-0.5 font-semibold text-[#D4AF37]">
                      {systems.accountsPaymentsCompliance.permitsActiveCount}/
                      {systems.accountsPaymentsCompliance.permitsTotalCount} permits ·{' '}
                      {systems.accountsPaymentsCompliance.insurancePoliciesCount} policies
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1 text-[10px] text-[#71717A]">
                      <Scale className="h-3 w-3 text-emerald-400" />
                      <span>Legal &amp; Reviewer</span>
                    </p>
                    <p className="mt-0.5 font-semibold text-emerald-300">
                      {systems.accountsPaymentsCompliance.storeReviewerEnabled ? 'Sandbox OPEN' : 'Sandbox Paused'} · HTTPS Ready
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyActionKey === 'reviewer-toggle'}
                    onClick={() =>
                      executeSystemAction('reviewer-toggle', {
                        action: 'toggle_reviewer_sandbox',
                        enabled: !systems.accountsPaymentsCompliance?.storeReviewerEnabled,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>
                      {systems.accountsPaymentsCompliance.storeReviewerEnabled
                        ? 'Pause Reviewer Sandbox'
                        : 'Enable Reviewer Sandbox'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busyActionKey === 'verify-compliance'}
                    onClick={() => executeSystemAction('verify-compliance', { action: 'verify_store_compliance' })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-[#09090B] px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/15"
                  >
                    <Scale className="h-3.5 w-3.5" />
                    <span>Verify Legal, Permits &amp; Deep Links</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyActionKey === 'broadcast-note'}
                    onClick={() =>
                      executeSystemAction('broadcast-note', { action: 'broadcast_system_notification' })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#E4E4D7] hover:border-[#D4AF37]"
                  >
                    <Bell className="h-3.5 w-3.5 text-sky-400" />
                    <span>Dispatch Test System Alert</span>
                  </button>

                  {onSelectOwnerModule && (
                    <button
                      type="button"
                      onClick={() => onSelectOwnerModule('private-office')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                    >
                      <span>Open Corporate &amp; Insurance Hub</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 8. Customer Care Desk, Community Chat/Suggestions, Legal Agreements & Studio Hardware Racks */}
            {systems.supportAndCommunity && (
              <div className="space-y-3 rounded-xl border border-[#D4AF37]/30 bg-[#111114] p-5 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#FAFAFA]">
                    <Wrench className="h-4 w-4 text-[#D4AF37]" />
                    <span>
                      Customer Care, Community Chat, Signed Agreements &amp; Studio Hardware Backend
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-emerald-300">
                    18 SUBSYSTEMS LIVE · RECORDING &amp; 5K RACKS MONITORED
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3 font-mono text-[11px] sm:grid-cols-5 tabular-nums">
                  <div>
                    <p className="text-[10px] text-[#71717A]">Customer Care</p>
                    <p className="mt-0.5 font-semibold text-[#D4AF37]">
                      {systems.supportAndCommunity.careTicketsOpen} open /{' '}
                      {systems.supportAndCommunity.careTicketsTotal} total
                    </p>
                    <p className="text-[10px] text-[#71717A]">
                      {systems.supportAndCommunity.callbacksRequested} callbacks queued
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A]">Community &amp; Ideas</p>
                    <p className="mt-0.5 font-semibold text-[#FAFAFA]">
                      {systems.supportAndCommunity.communityCommentsTotal} posts ·{' '}
                      {systems.supportAndCommunity.suggestionsCount} suggestions
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A]">Legal Agreements</p>
                    <p className="mt-0.5 font-semibold text-emerald-300">
                      {systems.supportAndCommunity.legalAgreementsCount} signed receipts
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A]">Band Studio Gear</p>
                    <p className="mt-0.5 font-semibold text-[#FAFAFA]">
                      {systems.supportAndCommunity.bandEquipmentOnline}/
                      {systems.supportAndCommunity.bandEquipmentTotal} rigs ·{' '}
                      {systems.supportAndCommunity.recordingSessionsCount} takes
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A]">5K Broadcast Racks</p>
                    <p className="mt-0.5 font-semibold text-emerald-300">
                      {systems.supportAndCommunity.broadcastEquipmentOnline}/
                      {systems.supportAndCommunity.broadcastEquipmentTotal} racks active
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyActionKey === 'calibrate-studios'}
                    onClick={() =>
                      executeSystemAction('calibrate-studios', {
                        action: 'calibrate_all_studio_gear',
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-[#09090B] px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/15"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    <span>Calibrate All Studio Gear</span>
                  </button>

                  {onSelectOwnerModule && (
                    <button
                      type="button"
                      onClick={() => onSelectOwnerModule('customer-care')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                    >
                      <span>Open Care, Legal &amp; Reviews</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
          <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
            <span>Server Status</span>
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <p
            className={`mt-2 font-mono text-lg font-bold uppercase ${
              liveTelemetry.status === 'healthy' ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {liveTelemetry.status}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A]">
            {liveTelemetry.nodeVersion} · {liveTelemetry.environment}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
          <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
            <span>Process Uptime</span>
            <Cpu className="h-3.5 w-3.5 text-[#D4AF37]" />
          </div>
          <p className="mt-2 font-mono text-lg font-bold text-[#FAFAFA] tabular-nums">
            {formatUptime(liveTelemetry.uptimeSeconds)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
            {liveTelemetry.requests.activeSseClients} SSE stream(s) open
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
          <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
            <span>API Throughput</span>
            <Activity className="h-3.5 w-3.5 text-[#D4AF37]" />
          </div>
          <p className="mt-2 font-mono text-lg font-bold text-[#D4AF37] tabular-nums">
            {liveTelemetry.requests.requestsLastMinute} req/m
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
            {liveTelemetry.requests.totalApiRequests.toLocaleString()} total API calls
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-4">
          <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
            <span>Latency (Avg / P95)</span>
            <Zap className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-lg font-bold text-[#FAFAFA] tabular-nums">
            {liveTelemetry.requests.avgLatencyMs}ms / {liveTelemetry.requests.p95LatencyMs}ms
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#71717A] tabular-nums">
            5xx: {liveTelemetry.requests.errorCount5xx} · 4xx: {liveTelemetry.requests.clientErrorCount4xx}
          </p>
        </div>

        <div className="col-span-2 rounded-xl border border-white/10 bg-[#111114] p-4 lg:col-span-1">
          <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
            <span>Memory Heap / RSS</span>
            <HardDrive className="h-3.5 w-3.5 text-[#D4AF37]" />
          </div>
          <p className="mt-2 font-mono text-lg font-bold text-[#FAFAFA] tabular-nums">
            {liveTelemetry.memory.heapUsedMb} MB
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-[#D4AF37] transition-all duration-300"
              style={{ width: `${heapPct}%` }}
            />
          </div>
          <p className="mt-1 font-mono text-[10px] text-[#71717A] tabular-nums">
            {heapPct}% of {liveTelemetry.memory.heapTotalMb} MB · RSS {liveTelemetry.memory.rssMb} MB
          </p>
        </div>
      </div>

      {/* Store Persistence, Mall (Grocery & Food), Broadcast Studio & Band Soundstage Footprint */}
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#111114] p-4 sm:grid-cols-4 lg:grid-cols-8 font-mono text-xs tabular-nums">
        <div>
          <p className="flex items-center gap-1 text-[10px] text-[#71717A]">
            <Database className="h-3 w-3 text-[#D4AF37]" />
            <span>Store Size</span>
          </p>
          <p className="mt-1 font-semibold text-[#FAFAFA]">{liveTelemetry.storeStats.storeFileKb} KB</p>
        </div>
        <div>
          <p className="flex items-center gap-1 text-[10px] text-[#71717A]">
            <ShoppingBag className="h-3 w-3 text-[#D4AF37]" />
            <span>Grocery &amp; Mall</span>
          </p>
          <p className="mt-1 font-semibold text-[#FAFAFA]">
            {liveTelemetry.storeStats.mallListingsCount} ({liveTelemetry.storeStats.mallGroceryFoodCount} Food)
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[#71717A]">Mall Orders</p>
          <p className="mt-1 font-semibold text-[#D4AF37]">
            {liveTelemetry.storeStats.mallOrdersCount} · {liveTelemetry.storeStats.mallVendorsCount} suites
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[#71717A]">Broadcast 5K</p>
          <p className="mt-1 font-semibold text-emerald-300">
            {liveTelemetry.storeStats.broadcastChannelsConnected}/{liveTelemetry.storeStats.broadcastChannelsTotal} ·{' '}
            {liveTelemetry.storeStats.broadcastDispatchesCount} drops
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[#71717A]">Band Studio</p>
          <p className="mt-1 font-semibold text-[#D4AF37]">
            {liveTelemetry.storeStats.bandTracksCount} tracks · {liveTelemetry.storeStats.bandTotalPlays.toLocaleString()} plays
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[#71717A]">Band Bookings</p>
          <p className="mt-1 font-semibold text-[#FAFAFA]">
            {liveTelemetry.storeStats.bandBookingsCount} · {liveTelemetry.storeStats.bandVipSeatsRemaining} VIP
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[#71717A]">Audit Chain</p>
          <p className="mt-1 font-semibold text-emerald-300">
            {liveTelemetry.storeStats.auditEntriesCount} sealed
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[#71717A]">Hospital / Church</p>
          <p className="mt-1 font-semibold text-[#D4AF37]">
            {liveTelemetry.storeStats.hospitalDepartmentsCount} wards ({liveTelemetry.storeStats.hospitalAppointmentsCount}) · {liveTelemetry.storeStats.churchServicesCount} svcs ({liveTelemetry.storeStats.churchPrayersCount} prayers)
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[#71717A]">WAF Shield</p>
          <p className="mt-1 font-semibold text-[#FAFAFA]">
            {liveTelemetry.storeStats.blockedThreatsCount} blocked · {liveTelemetry.storeStats.quarantinedIpsCount} banned
          </p>
        </div>
      </div>

      {/* Subsystems Grid + Recent Backend HTTP Traffic */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5 lg:col-span-5">
          <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
            Live Subsystem Diagnostics ({liveTelemetry.subsystems.length})
          </h3>
          <div className="space-y-2.5">
            {liveTelemetry.subsystems.map((sub) => (
              <div
                key={sub.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#FAFAFA]">{sub.name}</p>
                  <p className="mt-0.5 text-[11px] text-[#A1A1AA]">{sub.detail}</p>
                </div>
                <div className="shrink-0 text-right font-mono tabular-nums">
                  <span
                    className={`inline-block rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      sub.status === 'operational'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                    }`}
                  >
                    {sub.status}
                  </span>
                  <p className="mt-1 text-[10px] text-[#71717A]">{sub.latencyMs}ms</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-[#FAFAFA]">
              Live Backend HTTP Request Stream
            </h3>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'accounts', label: 'Accounts' },
                  { id: 'payments', label: 'Payments' },
                  { id: 'notifications', label: 'Notifications' },
                  { id: 'corporate', label: 'Corporate/Store' },
                  { id: 'legal', label: 'Legal' },
                  { id: 'support', label: 'Support' },
                  { id: 'autofix', label: 'Auto-Fix' },
                  { id: 'community', label: 'Community' },
                  { id: 'studio', label: 'Studio' },
                  { id: 'mall', label: 'Mall' },
                  { id: 'hospital', label: 'Hospital' },
                  { id: 'church', label: 'Church' },
                  { id: 'broadcast', label: 'Broadcast' },
                  { id: 'band', label: 'Band Studio' },
                  { id: 'ai', label: 'OMNI AI' },
                  { id: 'auth', label: 'Auth' },
                  { id: 'security', label: 'Security' },
                  { id: 'system', label: 'System' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRouteFilter(tab.id)}
                  className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    routeFilter === tab.id
                      ? 'bg-[#D4AF37] font-semibold text-[#09090B]'
                      : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[380px] divide-y divide-white/10 overflow-y-auto rounded-lg border border-white/10 bg-[#09090B]">
            {filteredRequests.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#71717A]">
                No API requests captured for this filter yet.
              </p>
            ) : (
              filteredRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 font-mono text-[11px] tabular-nums"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="rounded border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#D4AF37]">
                      {req.method}
                    </span>
                    <span className="truncate text-[#FAFAFA]">{req.path}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] uppercase text-[#71717A]">{req.category}</span>
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${statusCodeStyle(req.statusCode)}`}>
                      {req.statusCode}
                    </span>
                    <span className="w-12 text-right text-[#D4D4D8]">{req.latencyMs}ms</span>
                    <span className="text-[10px] text-[#71717A]">
                      {new Date(req.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
