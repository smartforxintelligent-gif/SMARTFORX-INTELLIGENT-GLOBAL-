import { getOperatorHeaders } from './operatorHeaders';
import {
  ALARM_SIREN_PROFILES,
  type AlarmSirenMode,
  type AlarmSirenProfileId,
} from '../data/securityRules';

export function base64UrlToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = padded.length % 4 === 0 ? 0 : 4 - (padded.length % 4);
  const raw = atob(padded + '='.repeat(padLen));
  const buffer = new ArrayBuffer(raw.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

export function arrayBufferToBase64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function pickSupportedRecordingMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate)) return candidate;
  }
  return '';
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export function base64AudioToBlobUrl(audioBase64: string, mimeType = 'audio/wav'): string {
  const clean = audioBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return audioBytesFromBase64(audioBase64, mimeType);
}

function audioBytesFromBase64(audioBase64: string, mimeType = 'audio/wav'): string {
  const clean = audioBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function base64ToArrayBuffer(audioBase64: string): ArrayBuffer {
  const clean = audioBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  const binary = atob(clean);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export const SECURITY_ALARM_STATE_EVENT = 'smartforx:security-alarm-state';
export const ROBOT_VOICE_TELEMETRY_EVENT = 'smartforx:robot-voice-telemetry';

export interface RobotVoiceTelemetryDetail {
  synthesizing: boolean;
  speaking: boolean;
  alarmActive: boolean;
  voiceLevel: number;
  text: string;
}

let sharedAudioUnlockCtx: AudioContext | null = null;
let sharedUnlockedAudioEl: HTMLAudioElement | null = null;
let sharedAudioPrimed = false;
let speechKeepAliveTimer: number | null = null;
let activeUtteranceRef: SpeechSynthesisUtterance | null = null;
let speechSessionNonce = 0;

let activeWebAudioVoiceSrc: AudioBufferSourceNode | null = null;
let activeWebAudioVoiceRaf: number | null = null;
let activeFallbackPulseRaf: number | null = null;

let alarmIntervalTimer: number | null = null;
let alarmSirenActive = false;
let alarmSirenMode: AlarmSirenMode = 'rotate';
let alarmCurrentProfile: AlarmSirenProfileId = 'abyssal-klaxon';
let alarmRotationIndex = 0;
let activeAlarmMasterGain: GainNode | null = null;
let cachedDistortionCurve: Float32Array<ArrayBuffer> | null = null;

const clientWavCache = new Map<string, string>();
const CLIENT_WAV_CACHE_MAX = 32;

const currentTelemetry: RobotVoiceTelemetryDetail = {
  synthesizing: false,
  speaking: false,
  alarmActive: false,
  voiceLevel: 0,
  text: '',
};

function emitTelemetry(patch: Partial<RobotVoiceTelemetryDetail>): void {
  Object.assign(currentTelemetry, patch);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<RobotVoiceTelemetryDetail>(ROBOT_VOICE_TELEMETRY_EVENT, {
        detail: { ...currentTelemetry },
      }),
    );
  }
}

export function getRobotVoiceTelemetrySnapshot(): RobotVoiceTelemetryDetail {
  return { ...currentTelemetry };
}

// Tiny 44-byte valid silent WAV used strictly inside a user tap to unlock Safari/Chrome/iframe HTMLAudioElement playback
const SILENT_UNLOCK_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export function ensureRobotAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!sharedAudioUnlockCtx || sharedAudioUnlockCtx.state === 'closed') {
      sharedAudioUnlockCtx = new AudioCtor();
    }
    if (sharedAudioUnlockCtx.state === 'suspended') {
      void sharedAudioUnlockCtx.resume().catch(() => {});
    }
    return sharedAudioUnlockCtx;
  } catch {
    return null;
  }
}

export function getUnlockedRobotAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!sharedUnlockedAudioEl) {
    sharedUnlockedAudioEl = new Audio();
    sharedUnlockedAudioEl.preload = 'auto';
  }
  return sharedUnlockedAudioEl;
}

export function unlockBrowserAudioGesture(): void {
  if (typeof window === 'undefined') return;
  ensureRobotAudioContext();

  try {
    const el = getUnlockedRobotAudioElement();
    if (el && !sharedAudioPrimed) {
      sharedAudioPrimed = true;
      el.muted = true;
      el.src = SILENT_UNLOCK_WAV;
      const playAttempt = el.play();
      if (playAttempt && typeof playAttempt.then === 'function') {
        void playAttempt
          .then(() => {
            el.pause();
            el.currentTime = 0;
            el.muted = false;
          })
          .catch(() => {
            sharedAudioPrimed = false;
            el.muted = false;
          });
      } else {
        el.muted = false;
      }
    }
  } catch {
    // Optional HTMLAudioElement priming
  }

  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  } catch {
    // Optional speech synthesis warm-up
  }
}

export function playRobotActivationChime(): void {
  const ctx = ensureRobotAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  } catch {
    // Ignore optional chime errors
  }
}

function getAlarmDistortionCurve(): Float32Array<ArrayBuffer> {
  if (cachedDistortionCurve) return cachedDistortionCurve;
  const samples = 256;
  const buffer = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT);
  const curve = new Float32Array(buffer);
  const k = 18;
  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  cachedDistortionCurve = curve;
  return curve;
}

function getProfileMeta(id: AlarmSirenProfileId) {
  return ALARM_SIREN_PROFILES.find((p) => p.id === id) || ALARM_SIREN_PROFILES[0];
}

function emitAlarmStateEvent(): void {
  if (typeof window === 'undefined') return;
  const meta = getProfileMeta(alarmCurrentProfile);
  window.dispatchEvent(
    new CustomEvent<{
      active: boolean;
      mode: AlarmSirenMode;
      currentProfile: AlarmSirenProfileId;
      profileLabel: string;
    }>(SECURITY_ALARM_STATE_EVENT, {
      detail: {
        active: alarmSirenActive,
        mode: alarmSirenMode,
        currentProfile: alarmCurrentProfile,
        profileLabel: meta.shortLabel,
      },
    }),
  );
}

function playScaryAlarmSirenProfile(profile: AlarmSirenProfileId): number {
  const meta = getProfileMeta(profile);
  const ctx = ensureRobotAudioContext();
  if (!ctx) return meta.intervalMs;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const master = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    shaper.curve = getAlarmDistortionCurve();
    shaper.oversample = '2x';
    master.gain.setValueAtTime(0.001, now);
    master.gain.exponentialRampToValueAtTime(0.18, now + 0.04);
    shaper.connect(master);
    master.connect(ctx.destination);
    activeAlarmMasterGain = master;

    if (profile === 'abyssal-klaxon') {
      // Deep menacing war-horn blast + sub-bass dread rumble
      const sub = ctx.createOscillator();
      const hornA = ctx.createOscillator();
      const hornB = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();

      sub.type = 'triangle';
      sub.frequency.setValueAtTime(72, now);
      sub.frequency.exponentialRampToValueAtTime(52, now + 1.0);
      sub.frequency.setValueAtTime(76, now + 1.15);
      sub.frequency.exponentialRampToValueAtTime(48, now + 2.2);

      hornA.type = 'sawtooth';
      hornA.frequency.setValueAtTime(148, now);
      hornA.frequency.linearRampToValueAtTime(132, now + 0.95);
      hornA.frequency.setValueAtTime(155, now + 1.15);
      hornA.frequency.linearRampToValueAtTime(124, now + 2.2);

      hornB.type = 'square';
      hornB.frequency.setValueAtTime(156, now); // eerie slight dissonance
      hornB.frequency.linearRampToValueAtTime(139, now + 0.95);
      hornB.frequency.setValueAtTime(164, now + 1.15);
      hornB.frequency.linearRampToValueAtTime(130, now + 2.2);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      filter.Q.setValueAtTime(5.5, now);

      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.65, now + 0.06);
      g.gain.setValueAtTime(0.55, now + 0.9);
      g.gain.exponentialRampToValueAtTime(0.02, now + 1.08);
      g.gain.exponentialRampToValueAtTime(0.7, now + 1.2);
      g.gain.setValueAtTime(0.5, now + 2.0);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.38);

      sub.connect(filter);
      hornA.connect(filter);
      hornB.connect(filter);
      filter.connect(g);
      g.connect(shaper);
      sub.start(now);
      hornA.start(now);
      hornB.start(now);
      sub.stop(now + 2.42);
      hornA.stop(now + 2.42);
      hornB.stop(now + 2.42);
    } else if (profile === 'air-raid-wail') {
      // Haunting dual-detuned sweeping air-raid dread wail
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();

      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(220, now);
      oscA.frequency.exponentialRampToValueAtTime(790, now + 1.15);
      oscA.frequency.exponentialRampToValueAtTime(195, now + 2.5);

      oscB.type = 'sawtooth';
      oscB.frequency.setValueAtTime(233, now); // minor-second dread tension
      oscB.frequency.exponentialRampToValueAtTime(840, now + 1.15);
      oscB.frequency.exponentialRampToValueAtTime(206, now + 2.5);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(1900, now + 1.15);
      filter.frequency.exponentialRampToValueAtTime(480, now + 2.5);
      filter.Q.setValueAtTime(2.6, now);

      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.75, now + 0.25);
      g.gain.setValueAtTime(0.68, now + 1.85);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.58);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(g);
      g.connect(shaper);
      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + 2.62);
      oscB.stop(now + 2.62);
    } else if (profile === 'lockdown-strobe') {
      // Rapid high-tension industrial dual-tone lockdown strobe
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      oscA.type = 'square';
      oscB.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2100, now);
      filter.Q.setValueAtTime(4.0, now);

      const hits = 8;
      const step = 0.25;
      for (let i = 0; i < hits; i += 1) {
        const t = now + i * step;
        const hi = i % 2 === 0;
        oscA.frequency.setValueAtTime(hi ? 932 : 622, t);
        oscB.frequency.setValueAtTime(hi ? 987 : 659, t); // dissonant tritone edge
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.72, t + 0.02);
        g.gain.setValueAtTime(0.6, t + step * 0.62);
        g.gain.exponentialRampToValueAtTime(0.005, t + step * 0.92);
      }

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(g);
      g.connect(shaper);
      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + hits * step + 0.05);
      oscB.stop(now + hits * step + 0.05);
    } else if (profile === 'sonar-screech') {
      // Metallic perimeter breach shriek + accelerating warning ticks
      const shriek = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const sg = ctx.createGain();

      shriek.type = 'sawtooth';
      shriek.frequency.setValueAtTime(1480, now);
      shriek.frequency.exponentialRampToValueAtTime(340, now + 1.05);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(2220, now);
      overtone.frequency.exponentialRampToValueAtTime(510, now + 1.05);

      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1750, now);
      bp.frequency.exponentialRampToValueAtTime(480, now + 1.05);
      bp.Q.setValueAtTime(6.0, now);

      sg.gain.setValueAtTime(0.001, now);
      sg.gain.exponentialRampToValueAtTime(0.85, now + 0.03);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 1.12);

      shriek.connect(bp);
      overtone.connect(bp);
      bp.connect(sg);
      sg.connect(shaper);
      shriek.start(now);
      overtone.start(now);
      shriek.stop(now + 1.15);
      overtone.stop(now + 1.15);

      const tickTimes = [1.18, 1.46, 1.68, 1.86, 2.0, 2.12, 2.22];
      tickTimes.forEach((offset, idx) => {
        const tick = ctx.createOscillator();
        const tg = ctx.createGain();
        tick.type = 'square';
        tick.frequency.setValueAtTime(880 + idx * 95, now + offset);
        tg.gain.setValueAtTime(0.001, now + offset);
        tg.gain.exponentialRampToValueAtTime(0.55, now + offset + 0.01);
        tg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.075);
        tick.connect(tg);
        tg.connect(shaper);
        tick.start(now + offset);
        tick.stop(now + offset + 0.085);
      });
    } else {
      // Phantom cyber siren: choppy tremolo sweeping horn
      const carrier = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const g = ctx.createGain();
      const baseGain = ctx.createGain();
      const hp = ctx.createBiquadFilter();

      carrier.type = 'sawtooth';
      carrier.frequency.setValueAtTime(310, now);
      carrier.frequency.exponentialRampToValueAtTime(1120, now + 0.72);
      carrier.frequency.exponentialRampToValueAtTime(190, now + 1.5);
      carrier.frequency.exponentialRampToValueAtTime(980, now + 2.15);
      carrier.frequency.exponentialRampToValueAtTime(240, now + 2.48);

      lfo.type = 'square';
      lfo.frequency.setValueAtTime(14, now);
      lfoGain.gain.setValueAtTime(0.32, now);
      baseGain.gain.setValueAtTime(0.42, now);

      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1100, now);
      hp.Q.setValueAtTime(1.8, now);

      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.85, now + 0.08);
      g.gain.setValueAtTime(0.75, now + 2.15);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

      lfo.connect(lfoGain);
      lfoGain.connect(baseGain.gain);
      carrier.connect(hp);
      hp.connect(baseGain);
      baseGain.connect(g);
      g.connect(shaper);

      carrier.start(now);
      lfo.start(now);
      carrier.stop(now + 2.54);
      lfo.stop(now + 2.54);
    }

    master.gain.setValueAtTime(0.18, now + Math.max(0.1, meta.intervalMs / 1000 - 0.14));
    master.gain.exponentialRampToValueAtTime(0.0001, now + meta.intervalMs / 1000);
  } catch {
    // Ignore optional siren failures
  }
  return meta.intervalMs;
}

export function getAlarmSirenMode(): AlarmSirenMode {
  return alarmSirenMode;
}

export function getActiveAlarmSirenProfile(): AlarmSirenProfileId {
  return alarmCurrentProfile;
}

export function setAlarmSirenMode(mode: AlarmSirenMode): void {
  alarmSirenMode = mode;
  if (mode !== 'rotate') {
    alarmCurrentProfile = mode;
  }
  emitAlarmStateEvent();
}

export function previewAlarmSirenProfile(profile: AlarmSirenProfileId): void {
  if (typeof window === 'undefined') return;
  unlockBrowserAudioGesture();
  ensureRobotAudioContext();
  alarmCurrentProfile = profile;
  playScaryAlarmSirenProfile(profile);
  emitAlarmStateEvent();
}

export function isSecurityAlarmPlaying(): boolean {
  return alarmSirenActive;
}

function scheduleNextAlarmCycle(): void {
  if (!alarmSirenActive || typeof window === 'undefined') return;
  const chosen: AlarmSirenProfileId =
    alarmSirenMode === 'rotate'
      ? ALARM_SIREN_PROFILES[alarmRotationIndex % ALARM_SIREN_PROFILES.length].id
      : alarmSirenMode;

  alarmCurrentProfile = chosen;
  if (alarmSirenMode === 'rotate') {
    alarmRotationIndex = (alarmRotationIndex + 1) % ALARM_SIREN_PROFILES.length;
  }

  emitAlarmStateEvent();
  const waitMs = playScaryAlarmSirenProfile(chosen);
  alarmIntervalTimer = window.setTimeout(() => {
    if (!alarmSirenActive) return;
    scheduleNextAlarmCycle();
  }, waitMs);
}

export function startSecurityAlarmLoop(modeOverride?: AlarmSirenMode): void {
  if (typeof window === 'undefined') return;
  ensureRobotAudioContext();
  if (modeOverride) {
    alarmSirenMode = modeOverride;
  }
  if (alarmIntervalTimer !== null) {
    window.clearTimeout(alarmIntervalTimer);
    alarmIntervalTimer = null;
  }
  alarmSirenActive = true;
  scheduleNextAlarmCycle();
  emitTelemetry({ alarmActive: true });
}

export function stopSecurityAlarmLoop(): void {
  alarmSirenActive = false;
  if (typeof window !== 'undefined' && alarmIntervalTimer !== null) {
    window.clearTimeout(alarmIntervalTimer);
    alarmIntervalTimer = null;
  }
  if (activeAlarmMasterGain) {
    try {
      activeAlarmMasterGain.disconnect();
    } catch {
      // ignore disconnect errors
    }
    activeAlarmMasterGain = null;
  }
  emitTelemetry({ alarmActive: false });
  emitAlarmStateEvent();
}

export function stopBrowserSpeechFallback(): void {
  speechSessionNonce += 1;
  activeUtteranceRef = null;
  if (speechKeepAliveTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(speechKeepAliveTimer);
    speechKeepAliveTimer = null;
  }
  if (activeFallbackPulseRaf !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(activeFallbackPulseRaf);
    activeFallbackPulseRaf = null;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Non-fatal
  }
}

export function stopWebAudioRobotVoice(): void {
  if (activeWebAudioVoiceRaf !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(activeWebAudioVoiceRaf);
    activeWebAudioVoiceRaf = null;
  }
  if (activeWebAudioVoiceSrc) {
    try {
      activeWebAudioVoiceSrc.onended = null;
      activeWebAudioVoiceSrc.stop();
      activeWebAudioVoiceSrc.disconnect();
    } catch {
      // already stopped
    }
    activeWebAudioVoiceSrc = null;
  }
}

export function stopAllRobotSpeech(alsoStopAlarm = false): void {
  stopWebAudioRobotVoice();
  stopBrowserSpeechFallback();
  const el = sharedUnlockedAudioEl;
  if (el) {
    try {
      el.pause();
      el.currentTime = 0;
    } catch {
      // ignore
    }
  }
  if (alsoStopAlarm) {
    stopSecurityAlarmLoop();
  }
  emitTelemetry({ synthesizing: false, speaking: false, voiceLevel: 0 });
}

export async function playWavBase64ThroughWebAudio(
  audioBase64: string,
  options?: {
    onLevel?: (level: number) => void;
    onEnded?: () => void;
  },
): Promise<boolean> {
  const ctx = ensureRobotAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const arrayBuf = base64ToArrayBuffer(audioBase64);
    const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));

    stopWebAudioRobotVoice();

    const source = ctx.createBufferSource();
    source.buffer = decoded;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(1.0, ctx.currentTime);

    source.connect(analyser);
    analyser.connect(gain);
    gain.connect(ctx.destination);

    activeWebAudioVoiceSrc = source;
    const samples = new Uint8Array(analyser.fftSize);

    const tick = () => {
      if (activeWebAudioVoiceSrc !== source) return;
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (let i = 0; i < samples.length; i += 1) {
        const centered = (samples[i] - 128) / 128;
        sum += centered * centered;
      }
      const rms = Math.sqrt(sum / samples.length);
      const level = Math.max(0.22, Math.min(1, rms * 3.8 + 0.16));
      options?.onLevel?.(level);
      emitTelemetry({ speaking: true, voiceLevel: level });
      activeWebAudioVoiceRaf = window.requestAnimationFrame(tick);
    };

    source.onended = () => {
      if (activeWebAudioVoiceSrc === source) {
        stopWebAudioRobotVoice();
        emitTelemetry({ speaking: false, voiceLevel: 0 });
        options?.onEnded?.();
      }
    };

    source.start(0);
    activeWebAudioVoiceRaf = window.requestAnimationFrame(tick);
    return true;
  } catch {
    stopWebAudioRobotVoice();
    return false;
  }
}

function pickPreferredSpeechVoice(voiceHint?: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = englishVoices.length > 0 ? englishVoices : voices;

  const hint = (voiceHint || '').toLowerCase();
  const preferFemale = hint === 'kore' || hint === 'zephyr';
  const matchNames = preferFemale
    ? ['natural', 'aria', 'samantha', 'karen', 'zira', 'google us english', 'female']
    : ['natural', 'guy', 'daniel', 'alex', 'davis', 'google uk english male', 'david', 'mark'];

  for (const key of matchNames) {
    const found = pool.find((v) => v.name.toLowerCase().includes(key));
    if (found) return found;
  }
  return pool.find((v) => !v.localService) || pool[0] || null;
}

function splitSpeechSentences(cleaned: string): string[] {
  const parts = cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [cleaned];
  const chunks: string[] = [];
  let current = '';
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if ((current + ' ' + trimmed).trim().length <= 190) {
      current = (current + ' ' + trimmed).trim();
    } else {
      if (current) chunks.push(current);
      current = trimmed.slice(0, 220);
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [cleaned.slice(0, 220)];
}

export function speakBrowserFallback(
  text: string,
  onEnd?: () => void,
  voiceHint?: string,
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    return false;
  }
  try {
    const cleaned = text
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[`*_#]/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 850);
    if (!cleaned) return false;

    stopBrowserSpeechFallback();
    const currentNonce = speechSessionNonce;
    const chunks = splitSpeechSentences(cleaned);
    const chosenVoice = pickPreferredSpeechVoice(voiceHint);
    let idx = 0;
    let finished = false;

    const finish = () => {
      if (finished || currentNonce !== speechSessionNonce) return;
      finished = true;
      activeUtteranceRef = null;
      if (speechKeepAliveTimer !== null) {
        window.clearInterval(speechKeepAliveTimer);
        speechKeepAliveTimer = null;
      }
      if (activeFallbackPulseRaf !== null) {
        window.cancelAnimationFrame(activeFallbackPulseRaf);
        activeFallbackPulseRaf = null;
      }
      emitTelemetry({ speaking: false, voiceLevel: 0 });
      onEnd?.();
    };

    const pulseTick = (t: number) => {
      if (finished || currentNonce !== speechSessionNonce) return;
      const lvl = Math.max(0.22, Math.min(0.95, 0.45 + 0.25 * Math.sin(t * 0.018) + 0.16 * Math.cos(t * 0.041)));
      emitTelemetry({ speaking: true, voiceLevel: lvl });
      activeFallbackPulseRaf = window.requestAnimationFrame(pulseTick);
    };
    activeFallbackPulseRaf = window.requestAnimationFrame(pulseTick);

    speechKeepAliveTimer = window.setInterval(() => {
      if (currentNonce !== speechSessionNonce) {
        if (speechKeepAliveTimer !== null) {
          window.clearInterval(speechKeepAliveTimer);
          speechKeepAliveTimer = null;
        }
        return;
      }
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {
        // ignore
      }
    }, 3000);

    const speakNext = () => {
      if (currentNonce !== speechSessionNonce || idx >= chunks.length) {
        finish();
        return;
      }
      const chunk = chunks[idx++];
      const utterance = new SpeechSynthesisUtterance(chunk);
      activeUtteranceRef = utterance;
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }
      utterance.rate = 1.02;
      utterance.pitch = voiceHint === 'Fenrir' ? 0.92 : voiceHint === 'Kore' ? 1.06 : 1.0;
      utterance.volume = 1;
      utterance.onend = () => {
        if (currentNonce === speechSessionNonce) {
          speakNext();
        }
      };
      utterance.onerror = () => {
        finish();
      };
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
    };

    speakNext();
    return true;
  } catch {
    return false;
  }
}

export async function speakRobotViaUnifiedEngine(
  text: string,
  options?: {
    voiceName?: string;
    raiseAlarmWhileSpeaking?: boolean;
    onEnded?: () => void;
    onLevel?: (level: number) => void;
  },
): Promise<boolean> {
  const clean = text.trim();
  if (!clean) return false;
  const voiceName = options?.voiceName || 'Charon';

  unlockBrowserAudioGesture();
  stopAllRobotSpeech(false);

  if (options?.raiseAlarmWhileSpeaking) {
    startSecurityAlarmLoop();
  }

  const cacheKey = `${voiceName}|${clean.slice(0, 400)}`;
  const cachedBase64 = clientWavCache.get(cacheKey);
  if (cachedBase64) {
    emitTelemetry({ synthesizing: false, speaking: true, text: clean });
    const playedCached = await playWavBase64ThroughWebAudio(cachedBase64, {
      onLevel: options?.onLevel,
      onEnded: options?.onEnded,
    });
    if (playedCached) return true;
  }

  playRobotActivationChime();
  emitTelemetry({ synthesizing: true, speaking: false, text: clean });

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 6500);
  try {
    const res = await fetch('/api/chat/tts', {
      method: 'POST',
      headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ text: clean, voiceName }),
      signal: ctrl.signal,
    });
    const data = await res.json();
    if (res.ok && typeof data?.audioBase64 === 'string' && data.audioBase64) {
      if (clientWavCache.size >= CLIENT_WAV_CACHE_MAX) {
        const oldest = clientWavCache.keys().next().value;
        if (oldest) clientWavCache.delete(oldest);
      }
      clientWavCache.set(cacheKey, data.audioBase64);
      emitTelemetry({ synthesizing: false, speaking: true, text: clean });

      const playedWebAudio = await playWavBase64ThroughWebAudio(data.audioBase64, {
        onLevel: options?.onLevel,
        onEnded: options?.onEnded,
      });
      if (playedWebAudio) return true;
    }
  } catch {
    // Fallback to browser SpeechSynthesis below
  } finally {
    window.clearTimeout(timer);
    emitTelemetry({ synthesizing: false });
  }

  const fallbackStarted = speakBrowserFallback(clean, options?.onEnded, voiceName);
  if (fallbackStarted) {
    emitTelemetry({ synthesizing: false, speaking: true, text: clean });
  }
  return fallbackStarted;
}

export async function playBase64Audio(audioBase64?: string | null, mimeType = 'audio/wav'): Promise<void> {
  if (!audioBase64) return;
  const played = await playWavBase64ThroughWebAudio(audioBase64);
  if (played) return;
  let objectUrl: string | null = null;
  try {
    objectUrl = base64AudioToBlobUrl(audioBase64, mimeType);
    const audio = new Audio(objectUrl);
    audio.onended = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    audio.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    await audio.play();
  } catch {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function checkPlatformFingerprintSupport(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) {
    return false;
  }
  try {
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      const platformOk = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      return platformOk || true;
    }
    return true;
  } catch {
    return true;
  }
}

function shouldFallbackUniversalWebAuthn(err: unknown): boolean {
  if (!(err instanceof DOMException)) return false;
  return (
    err.name === 'NotSupportedError' ||
    err.name === 'ConstraintError' ||
    err.name === 'NotAllowedError' ||
    err.name === 'SecurityError' ||
    err.name === 'UnknownError'
  );
}

function mapWebAuthnError(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError') {
      return isEmbeddedIframe()
        ? 'The fingerprint prompt was cancelled or blocked by this preview frame. Click "Open Full Browser Tab" below so Chrome/Safari/Edge talks directly to your fingerprint sensor, or use Emergency Text.'
        : 'Fingerprint prompt timed out or was cancelled. Tap your device fingerprint sensor / Face ID / Windows Hello again to unlock.';
    }
    if (err.name === 'SecurityError') {
      return 'Embedded preview blocked direct hardware access. Open this page in a direct HTTPS browser tab for one-touch fingerprint unlock, or use Emergency Text.';
    }
    if (err.name === 'InvalidStateError') {
      return 'This device fingerprint is already bound for this Owner account.';
    }
    if (err.name === 'NotSupportedError') {
      return 'Switched to universal device passkey mode — tap your fingerprint sensor or device PIN to complete.';
    }
  }
  return err instanceof Error ? err.message : 'Fingerprint authentication failed.';
}

export interface FingerprintAssertionPayload {
  challengeId: string;
  credentialId: string;
  clientDataJSON: string;
  authenticatorData: string;
  signature: string;
}

export async function collectFingerprintAssertion(boardToken?: string): Promise<FingerprintAssertionPayload> {
  if (!window.PublicKeyCredential || !navigator.credentials) {
    throw new Error('This browser does not support device Fingerprint / WebAuthn.');
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (boardToken) {
    headers.Authorization = `Bearer ${boardToken}`;
  }
  const optRes = await fetch('/api/auth/fingerprint/login-options', {
    method: 'POST',
    headers,
    body: JSON.stringify(boardToken ? { purpose: 'owner-verify' } : {}),
  });
  const optData = await optRes.json();
  if (!optRes.ok) {
    throw new Error(optData?.error || 'Fingerprint verification is not ready.');
  }

  const rawOpts = optData.options;
  const baseAllowCredentials: PublicKeyCredentialDescriptor[] = Array.isArray(rawOpts.allowCredentials)
    ? rawOpts.allowCredentials.map((c: { type: 'public-key'; id: string; transports?: AuthenticatorTransport[] }) => ({
        type: 'public-key' as const,
        id: base64UrlToUint8Array(c.id),
        transports:
          Array.isArray(c.transports) && c.transports.length > 0
            ? c.transports
            : (['internal', 'hybrid', 'usb', 'nfc', 'ble'] as AuthenticatorTransport[]),
      }))
    : [];

  const requestOptions: PublicKeyCredentialRequestOptions = {
    challenge: base64UrlToUint8Array(rawOpts.challenge),
    rpId: rawOpts.rpId,
    timeout: rawOpts.timeout || 120000,
    userVerification: rawOpts.userVerification || 'preferred',
    allowCredentials: baseAllowCredentials,
  };

  let assertion: Credential | null = null;
  try {
    assertion = await navigator.credentials.get({ publicKey: requestOptions });
  } catch (err) {
    // 1. Cross-subdomain rpId retry without overriding rpId
    if (err instanceof DOMException && err.name === 'SecurityError' && requestOptions.rpId) {
      try {
        const retryOpts: PublicKeyCredentialRequestOptions = { ...requestOptions };
        delete retryOpts.rpId;
        assertion = await navigator.credentials.get({ publicKey: retryOpts });
      } catch (retryErr) {
        throw new Error(mapWebAuthnError(retryErr));
      }
    } else if (
      err instanceof DOMException &&
      (err.name === 'NotSupportedError' || err.name === 'ConstraintError' || err.name === 'UnknownError') &&
      baseAllowCredentials.length > 0
    ) {
      // 2. Retry with universal discoverable credential lookup + preferred verification (handles Touch ID / Android / Hybrid passkeys)
      try {
        assertion = await navigator.credentials.get({
          publicKey: {
            challenge: base64UrlToUint8Array(rawOpts.challenge),
            rpId: rawOpts.rpId,
            timeout: rawOpts.timeout || 120000,
            userVerification: 'preferred',
          },
        });
      } catch (fallbackErr) {
        throw new Error(mapWebAuthnError(fallbackErr));
      }
    } else {
      throw new Error(mapWebAuthnError(err));
    }
  }

  if (!assertion || !(assertion instanceof PublicKeyCredential)) {
    throw new Error('Device did not return a fingerprint assertion.');
  }
  const authRes = assertion.response as AuthenticatorAssertionResponse;

  return {
    challengeId: optData.challengeId,
    credentialId: arrayBufferToBase64Url(assertion.rawId),
    clientDataJSON: arrayBufferToBase64Url(authRes.clientDataJSON),
    authenticatorData: arrayBufferToBase64Url(authRes.authenticatorData),
    signature: arrayBufferToBase64Url(authRes.signature),
  };
}

export async function authorizeFingerprintChange(boardToken: string): Promise<{
  changeAuthToken: string;
  fpPermissionToken?: string;
  fpPermissionExpiresAt?: number;
  credentialLabel?: string;
}> {
  const fingerprintAssertion = await collectFingerprintAssertion(boardToken);
  const res = await fetch('/api/auth/fingerprint/authorize-change', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${boardToken}`,
    },
    body: JSON.stringify({ fingerprintAssertion }),
  });
  const data = await res.json();
  if (!res.ok || !data?.changeAuthToken) {
    throw new Error(data?.error || 'Only-Me Owner fingerprint confirmation failed.');
  }
  return {
    changeAuthToken: data.changeAuthToken as string,
    fpPermissionToken: typeof data.fpPermissionToken === 'string' ? data.fpPermissionToken : undefined,
    fpPermissionExpiresAt: typeof data.fpPermissionExpiresAt === 'number' ? data.fpPermissionExpiresAt : undefined,
    credentialLabel: typeof data.credentialLabel === 'string' ? data.credentialLabel : undefined,
  };
}

export async function revokeOwnerFingerprintPermission(boardToken: string, fpPermissionToken?: string | null): Promise<void> {
  await fetch('/api/auth/fingerprint/revoke-permission', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${boardToken}`,
    },
    body: JSON.stringify({ fpPermissionToken: fpPermissionToken || undefined }),
  }).catch(() => {});
}

async function startFingerprintRegistrationCeremony(
  boardToken: string,
  mode: 'add' | 'replace',
  attachmentMode: 'platform' | 'any',
  changeAuthToken?: string,
  fpPermissionToken?: string,
): Promise<{ challengeId: string; created: PublicKeyCredential }> {
  const optRes = await fetch('/api/auth/fingerprint/register-options', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${boardToken}`,
    },
    body: JSON.stringify({
      mode,
      attachmentMode,
      changeAuthToken,
      fpPermissionToken,
    }),
  });
  const optData = await optRes.json();
  if (!optRes.ok) {
    throw new Error(optData?.error || 'Could not start fingerprint registration.');
  }

  const rawOpts = optData.options;
  const creationOptions: PublicKeyCredentialCreationOptions = {
    challenge: base64UrlToUint8Array(rawOpts.challenge),
    rp: rawOpts.rp,
    user: {
      id: base64UrlToUint8Array(rawOpts.user.id),
      name: rawOpts.user.name,
      displayName: rawOpts.user.displayName,
    },
    pubKeyCredParams: rawOpts.pubKeyCredParams,
    timeout: rawOpts.timeout || 120000,
    attestation: rawOpts.attestation || 'none',
    authenticatorSelection: rawOpts.authenticatorSelection,
    excludeCredentials: Array.isArray(rawOpts.excludeCredentials)
      ? rawOpts.excludeCredentials.map((c: { type: 'public-key'; id: string }) => ({
          type: 'public-key' as const,
          id: base64UrlToUint8Array(c.id),
        }))
      : [],
  };

  let created: Credential | null = null;
  try {
    created = await navigator.credentials.create({ publicKey: creationOptions });
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'SecurityError' || err.name === 'ConstraintError' || err.name === 'NotSupportedError')) {
      const relaxedSelection: AuthenticatorSelectionCriteria = {
        residentKey: 'preferred',
        userVerification: 'preferred',
      };
      const relaxedRp =
        err.name === 'SecurityError'
          ? { name: rawOpts.rp?.name || 'SMARTFORX INTELLIGENT' }
          : rawOpts.rp;
      created = await navigator.credentials.create({
        publicKey: {
          ...creationOptions,
          rp: relaxedRp,
          authenticatorSelection: relaxedSelection,
        },
      });
    } else {
      throw err;
    }
  }
  if (!created || !(created instanceof PublicKeyCredential)) {
    throw new Error('No biometric credential returned by device.');
  }
  return { challengeId: optData.challengeId, created };
}

export async function enrollOwnerFingerprint(
  boardToken: string,
  label: string,
  options?: {
    attachmentMode?: 'platform' | 'any';
    changeAuthToken?: string;
    fpPermissionToken?: string;
  },
) {
  if (!window.PublicKeyCredential || !navigator.credentials) {
    throw new Error('This browser does not support device Fingerprint / WebAuthn.');
  }

  const initialMode = options?.attachmentMode ?? 'any';
  let result: { challengeId: string; created: PublicKeyCredential };
  try {
    result = await startFingerprintRegistrationCeremony(
      boardToken,
      'add',
      initialMode,
      options?.changeAuthToken,
      options?.fpPermissionToken,
    );
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    if (initialMode === 'platform' && !isAbort && (shouldFallbackUniversalWebAuthn(err) || err instanceof DOMException)) {
      try {
        result = await startFingerprintRegistrationCeremony(
          boardToken,
          'add',
          'any',
          options?.changeAuthToken,
          options?.fpPermissionToken,
        );
      } catch (fallbackErr) {
        throw new Error(mapWebAuthnError(fallbackErr));
      }
    } else {
      throw new Error(mapWebAuthnError(err));
    }
  }

  const attRes = result.created.response as AuthenticatorAttestationResponse;

  const verifyRes = await fetch('/api/auth/fingerprint/register-verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${boardToken}`,
    },
    body: JSON.stringify({
      challengeId: result.challengeId,
      label: label.trim() || undefined,
      changeAuthToken: options?.changeAuthToken,
      fpPermissionToken: options?.fpPermissionToken,
      clientDataJSON: arrayBufferToBase64Url(attRes.clientDataJSON),
      attestationObject: arrayBufferToBase64Url(attRes.attestationObject),
    }),
  });
  const verifyData = await verifyRes.json();
  if (!verifyRes.ok) {
    throw new Error(verifyData?.error || 'Fingerprint verification failed.');
  }
  return verifyData;
}

export async function replaceOwnerFingerprint(
  boardToken: string,
  targetCredentialId: string,
  newLabel: string,
  attachmentMode: 'platform' | 'any' = 'platform',
  existingFpPermissionToken?: string | null,
) {
  if (!window.PublicKeyCredential || !navigator.credentials) {
    throw new Error('This browser does not support device Fingerprint / WebAuthn.');
  }

  let changeAuthToken: string | undefined;
  let fpPermissionToken = existingFpPermissionToken || undefined;
  if (!fpPermissionToken) {
    const granted = await authorizeFingerprintChange(boardToken);
    changeAuthToken = granted.changeAuthToken;
    fpPermissionToken = granted.fpPermissionToken;
  }

  const initialMode = attachmentMode;
  let result: { challengeId: string; created: PublicKeyCredential };
  try {
    result = await startFingerprintRegistrationCeremony(
      boardToken,
      'replace',
      initialMode,
      changeAuthToken,
      fpPermissionToken,
    );
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    if (initialMode === 'platform' && !isAbort && (shouldFallbackUniversalWebAuthn(err) || err instanceof DOMException)) {
      try {
        result = await startFingerprintRegistrationCeremony(
          boardToken,
          'replace',
          'any',
          changeAuthToken,
          fpPermissionToken,
        );
      } catch (fallbackErr) {
        throw new Error(mapWebAuthnError(fallbackErr));
      }
    } else {
      throw new Error(mapWebAuthnError(err));
    }
  }

  const attRes = result.created.response as AuthenticatorAttestationResponse;

  const replaceRes = await fetch('/api/auth/fingerprint/replace-verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${boardToken}`,
    },
    body: JSON.stringify({
      challengeId: result.challengeId,
      changeAuthToken,
      fpPermissionToken,
      targetCredentialId,
      label: newLabel.trim() || 'Owner Master Fingerprint',
      clientDataJSON: arrayBufferToBase64Url(attRes.clientDataJSON),
      attestationObject: arrayBufferToBase64Url(attRes.attestationObject),
    }),
  });
  const replaceData = await replaceRes.json();
  if (!replaceRes.ok) {
    throw new Error(replaceData?.error || 'Failed to swap Owner fingerprint.');
  }
  return replaceData;
}

export async function toggleFingerprintActivation(
  boardToken: string,
  activated: boolean,
  existingFpPermissionToken?: string | null,
) {
  const fingerprintAssertion = existingFpPermissionToken ? undefined : await collectFingerprintAssertion(boardToken);
  const res = await fetch('/api/auth/fingerprint/activation', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${boardToken}`,
    },
    body: JSON.stringify({
      activated,
      ...(existingFpPermissionToken ? { fpPermissionToken: existingFpPermissionToken } : { fingerprintAssertion }),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Could not update fingerprint activation state.');
  }
  return data;
}

export async function testOwnerFingerprint(boardToken: string) {
  const fingerprintAssertion = await collectFingerprintAssertion(boardToken);
  const res = await fetch('/api/auth/fingerprint/test-verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${boardToken}`,
    },
    body: JSON.stringify({ fingerprintAssertion }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Sensor check failed.');
  }
  return data as {
    ok: true;
    label: string;
    useCount: number;
    lastDeviceLabel: string | null;
    verifiedAt: string;
    fpPermissionToken?: string;
    fpPermissionExpiresAt?: number;
  };
}

export async function deleteOwnerFingerprint(
  boardToken: string,
  id: string,
  existingFpPermissionToken?: string | null,
) {
  const fingerprintAssertion = existingFpPermissionToken ? undefined : await collectFingerprintAssertion(boardToken);
  const res = await fetch(`/api/auth/fingerprint/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${boardToken}`,
    },
    body: JSON.stringify(
      existingFpPermissionToken ? { fpPermissionToken: existingFpPermissionToken } : { fingerprintAssertion },
    ),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Unable to remove Owner fingerprint.');
  }
  return data;
}

export async function rollbackUnpairedSetup(boardToken: string): Promise<void> {
  try {
    await fetch('/api/auth/setup-rollback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${boardToken}`,
      },
      body: JSON.stringify({}),
    });
  } catch {
    // Non-fatal
  }
}

export async function authenticateWithOwnerFingerprint(email?: string, totpCode?: string) {
  const payload = await collectFingerprintAssertion();

  const verifyRes = await fetch('/api/auth/fingerprint/login-verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      email: email?.trim() || undefined,
      totpCode: totpCode?.trim() || undefined,
    }),
  });
  const verifyData = await verifyRes.json();
  if (!verifyRes.ok) {
    const err = new Error(verifyData?.error || 'Fingerprint login failed.') as Error & { requires2fa?: boolean };
    if (verifyData?.requires2fa) err.requires2fa = true;
    throw err;
  }
  return verifyData;
}
