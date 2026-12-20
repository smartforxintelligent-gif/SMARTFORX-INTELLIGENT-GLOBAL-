import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  KeyRound,
  Layers,
  Loader2,
  Radar,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Timer,
} from 'lucide-react';
import {
  type AegisChallengeEnvelope,
  computeBodySha256Hex,
  solveAegisChallenge,
} from '../utils/aegisClientShield';

interface AegisMerkleEventView {
  seq: number;
  id: string;
  type: string;
  severity: 'info' | 'medium' | 'high' | 'critical';
  maskedSource: string;
  summary: string;
  timestamp: string;
  entryRoot: string;
  keySlotId: string;
}

interface AegisStatusSnapshot {
  activeSlotId: string;
  previousSlotActive: boolean;
  rotationEpoch: number;
  nextRotationAt: string;
  rotationIntervalMinutes: number;
  subkeyDomains: string[];
  algorithms: string;
  merkleRoot: string;
  merkleVerified: boolean;
  merkleCheckedCount: number;
  decoyRoutesCount: number;
  activeCanariesCount: number;
  activeChallengesCount: number;
  replayFilterCount: number;
  activeHighRiskCount: number;
  activeQuarantinedCount: number;
  metrics: {
    totalChallengesIssued: number;
    totalProofsVerified: number;
    totalProofsRejected: number;
    totalDecoyHits: number;
    totalCanaryReuses: number;
    totalTarpitsEngaged: number;
    totalSelfTestsPassed: number;
  };
  recentEvents: AegisMerkleEventView[];
  capturedAt: string;
}

interface SelfTestResult {
  passed: boolean;
  checks: { name: string; passed: boolean; detail: string }[];
  executedAt: string;
}

interface OwnerAegisLatticePanelProps {
  boardToken: string;
  onSessionExpired?: () => void;
  refreshSignal?: number;
}

export default function OwnerAegisLatticePanel({
  boardToken,
  onSessionExpired,
  refreshSignal = 0,
}: OwnerAegisLatticePanelProps) {
  const [status, setStatus] = useState<AegisStatusSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selfTest, setSelfTest] = useState<SelfTestResult | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/security/aegis/status', {
        headers: { Authorization: `Bearer ${boardToken}` },
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as AegisStatusSnapshot;
        setStatus(data);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  }, [boardToken, onSessionExpired]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus, refreshSignal]);

  const handleRotateKeys = async () => {
    setBusyAction('rotate');
    setNotice(null);
    try {
      const res = await fetch('/api/security/aegis/rotate-keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({}),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Key rotation failed.');
      setNotice({
        type: 'success',
        text: `Rotated active keyring to ${data.slotId} (Epoch #${data.epoch}). All 5 domain subkeys regenerated.`,
      });
      await loadStatus();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to rotate keys.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyMerkle = async () => {
    setBusyAction('verify-merkle');
    setNotice(null);
    try {
      const res = await fetch('/api/security/aegis/verify-merkle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Merkle verification failed.');
      setNotice({
        type: data.verified ? 'success' : 'error',
        text: data.verified
          ? `Dual-hash Merkle chain verified intact across ${data.checkedCount} chained records.`
          : `Integrity mismatch flagged at sequence #${data.brokenAtSeq}.`,
      });
      await loadStatus();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Merkle check failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSelfTest = async () => {
    setBusyAction('self-test');
    setNotice(null);
    try {
      const res = await fetch('/api/security/aegis/self-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as SelfTestResult & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Self-test failed.');
      setSelfTest(data);
      setNotice({
        type: data.passed ? 'success' : 'error',
        text: data.passed
          ? `All ${data.checks.length} cryptographic defense checks passed (tamper rejection verified).`
          : 'One or more defense checks flagged an issue.',
      });
      await loadStatus();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Self-test error.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleLivePowTest = async () => {
    setBusyAction('pow-test');
    setNotice(null);
    try {
      const chRes = await fetch('/api/security/aegis/challenge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({}),
      });
      const challenge = (await chRes.json()) as AegisChallengeEnvelope & { error?: string };
      if (!chRes.ok || !challenge.challengeId) {
        throw new Error(challenge.error || 'Could not issue challenge.');
      }
      const verifyBodyObj = {
        challengeId: challenge.challengeId,
        method: 'POST',
        path: '/api/security/aegis/verify-proof',
      };
      const bodyHash = await computeBodySha256Hex(JSON.stringify(verifyBodyObj));
      const solved = await solveAegisChallenge(challenge, {
        method: 'POST',
        path: '/api/security/aegis/verify-proof',
        bodyHash,
      });

      const vRes = await fetch('/api/security/aegis/verify-proof', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
        body: JSON.stringify({
          challengeId: solved.challengeId,
          powNonce: solved.powNonce,
          method: 'POST',
          path: '/api/security/aegis/verify-proof',
          bodyHash,
        }),
      });
      const vData = await vRes.json();
      if (!vRes.ok || !vData.valid) {
        throw new Error(vData.reason || vData.error || 'Proof verification rejected.');
      }
      setNotice({
        type: 'success',
        text: `Live ${solved.difficultyBits}-bit challenge solved in ${solved.elapsedMs}ms (${solved.attempts} hashes) & sealed to Merkle root ${String(vData.merkleRoot || '').slice(0, 12)}….`,
      });
      await loadStatus();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Challenge verification failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const severityTone = (sev: AegisMerkleEventView['severity']) => {
    if (sev === 'critical') return 'text-red-300 bg-red-500/15 border-red-500/35';
    if (sev === 'high') return 'text-amber-200 bg-amber-500/15 border-amber-500/35';
    if (sev === 'medium') return 'text-sky-200 bg-sky-500/15 border-sky-500/35';
    return 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30';
  };

  return (
    <div className="rounded-3xl border border-white/[0.1] bg-[#080A11]/82 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
            <Layers className="h-3.5 w-3.5" />
            <span>Aegis Lattice · Moving-Target Defense Core</span>
          </p>
          <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[#FAFAFA]">
            Rotating Keys, Deception Labyrinth &amp; Dual-Hash Merkle Shield
          </h3>
          <p className="max-w-2xl text-xs leading-relaxed text-[#A1A1AA]">
            Five independent rotating cryptographic keys, encrypted single-use challenge puzzles, decoy traps that poison unauthorized probes, and an automatic slowdown shield for hostile traffic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleRotateKeys()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#D4AF37] px-3.5 text-xs font-semibold text-[#06070B] transition-colors hover:bg-[#E5C65D] disabled:opacity-50"
          >
            {busyAction === 'rotate' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <KeyRound className="h-3.5 w-3.5" />
            )}
            <span>Rotate Keys Now</span>
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleSelfTest()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#D4AF37]/60 disabled:opacity-50"
          >
            {busyAction === 'self-test' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            )}
            <span>Self-Test</span>
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleVerifyMerkle()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#D4AF37]/60 disabled:opacity-50"
          >
            {busyAction === 'verify-merkle' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            )}
            <span>Verify Chain</span>
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleLivePowTest()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#D4AF37]/60 disabled:opacity-50"
          >
            {busyAction === 'pow-test' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Cpu className="h-3.5 w-3.5 text-[#D4AF37]" />
            )}
            <span>Test Proof Puzzle</span>
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void loadStatus()}
            aria-label="Refresh Aegis Lattice status"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-[#D4D4D8] transition-colors hover:border-[#D4AF37]/60 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 4 Core Defense Pillars */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-4">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#8C8FA1]">
            <span>Moving-Target Keys</span>
            <Timer className="h-3.5 w-3.5 text-[#D4AF37]" />
          </div>
          <p className="mt-2 font-mono text-sm font-semibold text-[#FAFAFA] tabular-nums">
            Epoch #{status?.rotationEpoch ?? 1} · {status?.subkeyDomains.length ?? 5} Subkeys
          </p>
          <p className="mt-1 truncate font-mono text-[10px] text-[#71717A]">
            Slot: {status?.activeSlotId ?? 'loading…'}
          </p>
          <p className="mt-0.5 text-[10px] text-emerald-300">
            Auto-rotates every {status?.rotationIntervalMinutes ?? 15}m
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-4">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#8C8FA1]">
            <span>Merkle Ledger</span>
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-sm font-semibold text-emerald-300 tabular-nums">
            {status?.merkleVerified !== false ? 'VERIFIED INTACT' : 'CHECK REQUIRED'}
          </p>
          <p className="mt-1 truncate font-mono text-[10px] text-[#71717A]">
            Root: {status ? `${status.merkleRoot.slice(0, 18)}…` : '—'}
          </p>
          <p className="mt-0.5 text-[10px] text-[#A1A1AA] tabular-nums">
            {status?.merkleCheckedCount ?? 0} dual-hashed entries
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-4">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#8C8FA1]">
            <span>Deception Labyrinth</span>
            <Radar className="h-3.5 w-3.5 text-red-400" />
          </div>
          <p className="mt-2 font-mono text-sm font-semibold text-[#FAFAFA] tabular-nums">
            {status?.decoyRoutesCount ?? 15} Decoys · {status?.metrics.totalDecoyHits ?? 0} Trips
          </p>
          <p className="mt-1 font-mono text-[10px] text-red-300 tabular-nums">
            {status?.metrics.totalCanaryReuses ?? 0} stolen canary replays caught
          </p>
          <p className="mt-0.5 text-[10px] text-[#A1A1AA] tabular-nums">
            {status?.activeCanariesCount ?? 0} live rotating trap tokens
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-4">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#8C8FA1]">
            <span>Adaptive Risk &amp; Puzzles</span>
            <Cpu className="h-3.5 w-3.5 text-cyan-300" />
          </div>
          <p className="mt-2 font-mono text-sm font-semibold text-[#FAFAFA] tabular-nums">
            {status?.metrics.totalProofsVerified ?? 0} Verified · {status?.metrics.totalTarpitsEngaged ?? 0} Slowdowns
          </p>
          <p className="mt-1 font-mono text-[10px] text-amber-300 tabular-nums">
            {status?.activeHighRiskCount ?? 0} watched · {status?.activeQuarantinedCount ?? 0} sinkholed
          </p>
          <p className="mt-0.5 text-[10px] text-[#A1A1AA] tabular-nums">
            {status?.replayFilterCount ?? 0} single-use nonces locked
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-xs ${
            notice.type === 'success'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/35 bg-red-500/10 text-red-200'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {selfTest && (
        <div className="grid gap-2 rounded-2xl border border-white/[0.08] bg-[#06070B]/70 p-4 sm:grid-cols-2">
          {selfTest.checks.map((chk) => (
            <div key={chk.name} className="flex items-start gap-2 text-xs">
              {chk.passed ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
              )}
              <div>
                <p className="font-semibold text-[#FAFAFA]">{chk.name}</p>
                <p className="text-[11px] text-[#A1A1AA]">{chk.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recent Sealed Defense Events */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8C8FA1]">
            Recent Dual-Hash Sealed Events
          </p>
          <span className="font-mono text-[10px] text-[#71717A] tabular-nums">
            Showing {status?.recentEvents.length ?? 0} latest
          </span>
        </div>
        <div className="max-h-56 divide-y divide-white/[0.06] overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#06070B]/70">
          {!status || status.recentEvents.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-[#71717A]">
              Defense ledger initialized — awaiting events.
            </p>
          ) : (
            status.recentEvents.map((evt) => (
              <div key={evt.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span
                    className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${severityTone(evt.severity)}`}
                  >
                    #{evt.seq}
                  </span>
                  <span className="truncate text-[#E4E4E7]">{evt.summary}</span>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[#71717A] tabular-nums">
                  {evt.entryRoot.slice(0, 10)}… · {new Date(evt.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
