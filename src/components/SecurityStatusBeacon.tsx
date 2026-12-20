import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Loader2,
  Lock,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { SecurityAlarmStatus } from '../types';

interface SecurityStatusBeaconProps {
  alarm: SecurityAlarmStatus | null;
  boardToken: string;
  compactHeaderOnly?: boolean;
  onAcknowledgeSuccess?: (updatedAlarm: SecurityAlarmStatus) => void;
  onOpenIntrusionRadar?: () => void;
}

export default function SecurityStatusBeacon({
  alarm,
  boardToken,
  compactHeaderOnly = false,
  onAcknowledgeSuccess,
  onOpenIntrusionRadar,
}: SecurityStatusBeaconProps) {
  const shouldReduceMotion = useReducedMotion();
  const [acknowledging, setAcknowledging] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [ackFeedback, setAckFeedback] = useState<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const isDanger = Boolean(alarm?.blinkingRed || alarm?.lightStatus === 'red');
  const activeCount = alarm?.activeAlarmCount ?? 0;
  const lastThreat = alarm?.lastThreat ?? null;

  // Synthesize brief clean Web Audio attention pulse when active danger arrives & sound is enabled
  useEffect(() => {
    if (!isDanger || !soundEnabled || compactHeaderOnly) return;
    if (typeof window === 'undefined') return;

    const triggerChime = () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(660, now + 0.14);
        osc.frequency.setValueAtTime(880, now + 0.28);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.055, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.44);
      } catch {
        // Ignore audio context autoplay restrictions cleanly
      }
    };

    triggerChime();
    const timer = window.setInterval(triggerChime, 8500);
    return () => window.clearInterval(timer);
  }, [isDanger, soundEnabled, compactHeaderOnly, lastThreat?.id]);

  const handleAcknowledge = async () => {
    setAcknowledging(true);
    setAckFeedback(null);
    try {
      const res = await fetch('/api/security/alarm/acknowledge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.securityAlarm) {
        onAcknowledgeSuccess?.(data.securityAlarm as SecurityAlarmStatus);
        setAckFeedback('Alarm acknowledged — system light restored to GREEN OK.');
      }
    } catch {
      setAckFeedback('Could not reach alarm controller.');
    } finally {
      setAcknowledging(false);
    }
  };

  // Compact Hardware Dual-Light Module for Owner Header
  if (compactHeaderOnly) {
    return (
      <button
        type="button"
        onClick={onOpenIntrusionRadar}
        title={
          isDanger
            ? `SECURITY DANGER ALARM (${activeCount} active threat warning(s)) — Click to inspect`
            : 'SYSTEM SECURITY OK — Dual optical beacon healthy'
        }
        className={`inline-flex items-center gap-3 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
          isDanger
            ? 'border-red-500/70 bg-red-950/60 text-red-100 hover:border-red-400'
            : 'border-emerald-500/45 bg-emerald-950/35 text-emerald-100 hover:border-emerald-400'
        }`}
      >
        <div className="flex items-center gap-1.5 rounded border border-white/15 bg-[#09090B] px-2 py-1">
          {/* RED DANGER LAMP */}
          <span className="relative flex h-3.5 w-3.5 items-center justify-center">
            {isDanger && !shouldReduceMotion ? (
              <motion.span
                aria-hidden="true"
                animate={{ opacity: [1, 0.18, 1], scale: [1, 1.18, 1] }}
                transition={{ duration: 0.72, repeat: Infinity, ease: 'easeInOut' }}
                className="h-3 w-3 rounded-full bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.95)]"
              />
            ) : (
              <span
                aria-hidden="true"
                className={`h-3 w-3 rounded-full ${
                  isDanger
                    ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.9)]'
                    : 'bg-red-950/80 ring-1 ring-red-500/20'
                }`}
              />
            )}
          </span>
          {/* GREEN OK LAMP */}
          <span className="relative flex h-3.5 w-3.5 items-center justify-center">
            <span
              aria-hidden="true"
              className={`h-3 w-3 rounded-full transition-opacity ${
                !isDanger
                  ? 'bg-emerald-400 shadow-[0_0_11px_rgba(52,211,153,0.92)]'
                  : 'bg-emerald-950/60 ring-1 ring-emerald-500/20 opacity-45'
              }`}
            />
          </span>
        </div>

        <span className="font-mono text-[11px] font-semibold tracking-wide tabular-nums">
          {isDanger ? `RED ALARM · ${activeCount || 1} THREAT` : 'GREEN · SYSTEM OK'}
        </span>
      </button>
    );
  }

  return (
    <div
      className={`rounded-xl border p-5 transition-colors ${
        isDanger
          ? 'border-red-500/65 bg-gradient-to-r from-[#22090D] via-[#17090C] to-[#111114] shadow-[0_0_40px_rgba(239,68,68,0.16)]'
          : 'border-emerald-500/35 bg-gradient-to-r from-[#071B14] via-[#0B1413] to-[#111114]'
      }`}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Physical Dual Optical Beacon Unit + Primary Status */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5 self-start rounded-xl border border-white/15 bg-[#09090B] px-4 py-3 shadow-inner">
            {/* RED LAMP */}
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`relative flex h-9 w-9 items-center justify-center rounded-full border ${
                  isDanger ? 'border-red-400/70 bg-red-950/80' : 'border-white/10 bg-[#141417]'
                }`}
              >
                {isDanger && !shouldReduceMotion ? (
                  <motion.div
                    aria-label="Red danger indicator blinking"
                    animate={{
                      opacity: [1, 0.16, 1],
                      scale: [1, 1.14, 1],
                    }}
                    transition={{ duration: 0.68, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-5 w-5 rounded-full bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.95)]"
                  />
                ) : (
                  <div
                    className={`h-5 w-5 rounded-full ${
                      isDanger
                        ? 'bg-red-500 shadow-[0_0_18px_rgba(239,68,68,0.95)]'
                        : 'bg-red-950/60 opacity-40'
                    }`}
                  />
                )}
              </div>
              <span
                className={`font-mono text-[9px] font-semibold uppercase tracking-wider ${
                  isDanger ? 'text-red-300' : 'text-[#52525B]'
                }`}
              >
                DANGER
              </span>
            </div>

            <div className="h-10 w-px bg-white/10" aria-hidden="true" />

            {/* GREEN LAMP */}
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`relative flex h-9 w-9 items-center justify-center rounded-full border ${
                  !isDanger ? 'border-emerald-400/70 bg-emerald-950/70' : 'border-white/10 bg-[#141417]'
                }`}
              >
                <div
                  className={`h-5 w-5 rounded-full transition-all ${
                    !isDanger
                      ? 'bg-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.92)]'
                      : 'bg-emerald-950/60 opacity-35'
                  }`}
                />
              </div>
              <span
                className={`font-mono text-[9px] font-semibold uppercase tracking-wider ${
                  !isDanger ? 'text-emerald-300' : 'text-[#52525B]'
                }`}
              >
                SYS OK
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {isDanger ? (
                <ShieldAlert className="h-4 w-4 text-red-400" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
              )}
              <span
                className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${
                  isDanger ? 'text-red-300' : 'text-emerald-300'
                }`}
              >
                {isDanger
                  ? alarm?.lockdownMode
                    ? 'SECURITY ALARM & EMERGENCY LOCKDOWN ACTIVE'
                    : `INTRUSION ALARM TRIGGERED · ${activeCount} ACTIVE WARNING${activeCount === 1 ? '' : 'S'}`
                  : 'ALL PERIMETER DEFENSES ARMED · SYSTEM OK'}
              </span>
            </div>

            <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
              {isDanger
                ? 'Blocked Hacking Attempt — Owner Attention Required'
                : 'Green Status Active — Zero Unacknowledged Threats'}
            </h2>

            <p className="text-xs text-[#A1A1AA] font-mono tabular-nums">
              Blocked Probes: <strong className="text-[#FAFAFA]">{alarm?.totalBlockedCount ?? 0}</strong> ·{' '}
              Banned IPs: <strong className="text-[#FAFAFA]">{alarm?.quarantinedIpsCount ?? 0}</strong> ·{' '}
              Non-User Gate:{' '}
              <strong className={alarm?.membersOnlyGate ? 'text-[#D4AF37]' : 'text-emerald-300'}>
                {alarm?.membersOnlyGate ? 'MEMBERS-ONLY LOCKED' : 'PUBLIC OPEN'}
              </strong>
            </p>
          </div>
        </div>

        {/* Right: Alarm Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            title={soundEnabled ? 'Mute warning tone' : 'Enable audible warning tone'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#D4D4D8] hover:border-[#D4AF37]"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#D4AF37]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#71717A]" />
            )}
            <span>{soundEnabled ? 'Alarm Tone On' : 'Muted'}</span>
          </button>

          {onOpenIntrusionRadar && (
            <button
              type="button"
              onClick={onOpenIntrusionRadar}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3.5 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] whitespace-nowrap"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Intrusion Radar</span>
            </button>
          )}

          {isDanger && !alarm?.lockdownMode && (
            <button
              type="button"
              disabled={acknowledging}
              onClick={() => void handleAcknowledge()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-emerald-300 disabled:opacity-60 whitespace-nowrap"
            >
              {acknowledging ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>Acknowledge &amp; Set Green OK</span>
            </button>
          )}
        </div>
      </div>

      {/* Attention Details Box Showing WHERE They Are Hacking & WHAT They Are Doing */}
      {isDanger && lastThreat && (
        <div className="mt-4 grid gap-3 rounded-lg border border-red-500/35 bg-[#09090B]/90 p-4 text-xs md:grid-cols-3">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-red-400">
              Where They Targeted
            </p>
            <p className="mt-1 font-semibold text-[#FAFAFA]">{lastThreat.targetArea}</p>
            <p className="mt-0.5 font-mono text-[11px] text-[#A1A1AA]">
              {lastThreat.method} {lastThreat.path}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-red-400">
              What They Attempted
            </p>
            <p className="mt-1 font-semibold text-[#FAFAFA]">{lastThreat.attackVector}</p>
            {lastThreat.payloadPreview && (
              <p className="mt-0.5 truncate font-mono text-[11px] text-amber-200">
                {lastThreat.payloadPreview}
              </p>
            )}
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
              Automated Defense Response
            </p>
            <p className="mt-1 font-semibold text-emerald-300">
              {lastThreat.action === 'quarantined'
                ? 'Blocked & Auto-Quarantined (30m Ban)'
                : lastThreat.action === 'lockdown_rejected'
                  ? 'Rejected by Emergency Lockdown'
                  : 'Blocked Instantly · Data Protected'}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[#A1A1AA] tabular-nums">
              Source: {lastThreat.maskedSource} · {new Date(lastThreat.timestamp).toLocaleTimeString()}
            </p>
          </div>
        </div>
      )}

      {!isDanger && alarm?.membersOnlyGate && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-emerald-200/90">
          <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />
          <span>
            Non-User Website Blocker is enforced: only authenticated registered Members and verified Owner sessions can enter platform pages.
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-emerald-300">
            <Radio className="h-3 w-3" /> Real-time intrusion telemetry armed
          </span>
        </div>
      )}

      {ackFeedback && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>{ackFeedback}</span>
        </p>
      )}
    </div>
  );
}
