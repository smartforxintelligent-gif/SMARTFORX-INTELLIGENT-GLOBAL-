import { useCallback, useEffect, useState } from 'react';
import type { AppRoute, EmpatheticToneMode } from '../types';

export type ComplexityMode = 'deep-matrix' | 'standard';
export type SyncedReasoningDepth = 'deep' | 'fast';

export const COMPLEXITY_MODE_EVENT = 'smartforx:complexity-mode-change';
export const REASONING_DEPTH_EVENT = 'smartforx:reasoning-depth-change';
export const TONE_MODE_EVENT = 'smartforx:tone-mode-change';
export const OMNI_SYNC_EVENT = 'smartforx:omni-sync-update';

const STORAGE_KEY = 'smartforx_complexity_mode_v1';
const REASONING_DEPTH_KEY = 'smartforx_reasoning_depth_v1';
const TONE_MODE_KEY = 'smartforx_tone_mode_v1';
const SYNC_TIMESTAMP_KEY = 'smartforx_omni_sync_ts_v1';
const SYNC_CHANNEL_NAME = 'smartforx_omni_sync_v1';

const VALID_TONE_MODES: ReadonlySet<EmpatheticToneMode> = new Set([
  'balanced',
  'calm',
  'warm',
  'encouraging',
  'analytical',
]);

type SyncPayload = {
  type: 'complexity' | 'reasoning' | 'tone' | 'ping';
  value?: string;
  ts: number;
};

let sharedChannel: BroadcastChannel | null = null;

function getSyncChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!sharedChannel) {
    try {
      sharedChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return sharedChannel;
}

function broadcastSync(payload: SyncPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SYNC_TIMESTAMP_KEY, String(payload.ts));
  } catch {
    // Non-fatal
  }
  window.dispatchEvent(new CustomEvent<number>(OMNI_SYNC_EVENT, { detail: payload.ts }));
  const ch = getSyncChannel();
  if (ch) {
    try {
      ch.postMessage(payload);
    } catch {
      // Non-fatal
    }
  }
}

export function getLastSyncTimestamp(): number {
  if (typeof window === 'undefined') return Date.now();
  try {
    const raw = window.localStorage.getItem(SYNC_TIMESTAMP_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : Date.now();
  } catch {
    return Date.now();
  }
}

export function getStoredComplexityMode(): ComplexityMode {
  if (typeof window === 'undefined') return 'deep-matrix';
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    return val === 'standard' ? 'standard' : 'deep-matrix';
  } catch {
    return 'deep-matrix';
  }
}

export function getStoredReasoningDepth(): SyncedReasoningDepth {
  if (typeof window === 'undefined') return 'deep';
  try {
    const val = window.localStorage.getItem(REASONING_DEPTH_KEY);
    return val === 'fast' ? 'fast' : 'deep';
  } catch {
    return 'deep';
  }
}

export function getStoredToneMode(): EmpatheticToneMode {
  if (typeof window === 'undefined') return 'balanced';
  try {
    const val = window.localStorage.getItem(TONE_MODE_KEY) as EmpatheticToneMode | null;
    return val && VALID_TONE_MODES.has(val) ? val : 'balanced';
  } catch {
    return 'balanced';
  }
}

export function setSyncedReasoningDepth(depth: SyncedReasoningDepth, broadcast = true): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REASONING_DEPTH_KEY, depth);
  } catch {
    // Non-fatal
  }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.reasoningDepth = depth;
  }
  window.dispatchEvent(new CustomEvent<SyncedReasoningDepth>(REASONING_DEPTH_EVENT, { detail: depth }));
  if (broadcast) {
    broadcastSync({ type: 'reasoning', value: depth, ts: Date.now() });
  }
}

export function setSyncedToneMode(tone: EmpatheticToneMode, broadcast = true): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TONE_MODE_KEY, tone);
  } catch {
    // Non-fatal
  }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.toneMode = tone;
  }
  window.dispatchEvent(new CustomEvent<EmpatheticToneMode>(TONE_MODE_EVENT, { detail: tone }));
  if (broadcast) {
    broadcastSync({ type: 'tone', value: tone, ts: Date.now() });
  }
}

export function setComplexityMode(mode: ComplexityMode, broadcast = true): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Non-fatal
  }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.complexityMode = mode;
  }
  window.dispatchEvent(new CustomEvent<ComplexityMode>(COMPLEXITY_MODE_EVENT, { detail: mode }));
  if (mode === 'deep-matrix' && getStoredReasoningDepth() !== 'deep') {
    setSyncedReasoningDepth('deep', broadcast);
  }
  if (broadcast) {
    broadcastSync({ type: 'complexity', value: mode, ts: Date.now() });
  }
}

export function triggerOmniFullSync(): number {
  const ts = Date.now();
  const mode = getStoredComplexityMode();
  const depth = getStoredReasoningDepth();
  const tone = getStoredToneMode();
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
    window.localStorage.setItem(REASONING_DEPTH_KEY, depth);
    window.localStorage.setItem(TONE_MODE_KEY, tone);
  } catch {
    // Non-fatal
  }
  window.dispatchEvent(new CustomEvent<ComplexityMode>(COMPLEXITY_MODE_EVENT, { detail: mode }));
  window.dispatchEvent(new CustomEvent<SyncedReasoningDepth>(REASONING_DEPTH_EVENT, { detail: depth }));
  window.dispatchEvent(new CustomEvent<EmpatheticToneMode>(TONE_MODE_EVENT, { detail: tone }));
  broadcastSync({ type: 'ping', value: `${mode}:${depth}:${tone}`, ts });
  return ts;
}

export function useComplexityMode(): [ComplexityMode, (mode: ComplexityMode) => void] {
  const [mode, setModeState] = useState<ComplexityMode>(() => getStoredComplexityMode());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.complexityMode = mode;
    }
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<ComplexityMode>).detail;
      if (next === 'deep-matrix' || next === 'standard') {
        setModeState(next);
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next: ComplexityMode = e.newValue === 'standard' ? 'standard' : 'deep-matrix';
        setModeState(next);
        if (typeof document !== 'undefined') {
          document.documentElement.dataset.complexityMode = next;
        }
      }
    };
    const ch = getSyncChannel();
    const onMessage = (ev: MessageEvent<SyncPayload>) => {
      const data = ev.data;
      if (!data) return;
      if (data.type === 'complexity' && (data.value === 'deep-matrix' || data.value === 'standard')) {
        setModeState(data.value);
      } else if (data.type === 'ping') {
        setModeState(getStoredComplexityMode());
      }
    };
    window.addEventListener(COMPLEXITY_MODE_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    ch?.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener(COMPLEXITY_MODE_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
      ch?.removeEventListener('message', onMessage);
    };
  }, [mode]);

  const updateMode = useCallback((next: ComplexityMode) => {
    setComplexityMode(next);
  }, []);

  return [mode, updateMode];
}

export function useSyncedReasoningDepth(): [
  SyncedReasoningDepth,
  (depth: SyncedReasoningDepth) => void,
] {
  const [depth, setDepthState] = useState<SyncedReasoningDepth>(() => getStoredReasoningDepth());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.reasoningDepth = depth;
    }
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<SyncedReasoningDepth>).detail;
      if (next === 'deep' || next === 'fast') {
        setDepthState(next);
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === REASONING_DEPTH_KEY) {
        const next: SyncedReasoningDepth = e.newValue === 'fast' ? 'fast' : 'deep';
        setDepthState(next);
        if (typeof document !== 'undefined') {
          document.documentElement.dataset.reasoningDepth = next;
        }
      }
    };
    const ch = getSyncChannel();
    const onMessage = (ev: MessageEvent<SyncPayload>) => {
      const data = ev.data;
      if (!data) return;
      if (data.type === 'reasoning' && (data.value === 'deep' || data.value === 'fast')) {
        setDepthState(data.value);
      } else if (data.type === 'ping') {
        setDepthState(getStoredReasoningDepth());
      }
    };
    window.addEventListener(REASONING_DEPTH_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    ch?.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener(REASONING_DEPTH_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
      ch?.removeEventListener('message', onMessage);
    };
  }, [depth]);

  const updateDepth = useCallback((next: SyncedReasoningDepth) => {
    setSyncedReasoningDepth(next);
  }, []);

  return [depth, updateDepth];
}

export function useSyncedToneMode(): [
  EmpatheticToneMode,
  (tone: EmpatheticToneMode) => void,
] {
  const [tone, setToneState] = useState<EmpatheticToneMode>(() => getStoredToneMode());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.toneMode = tone;
    }
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<EmpatheticToneMode>).detail;
      if (VALID_TONE_MODES.has(next)) {
        setToneState(next);
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === TONE_MODE_KEY) {
        const raw = e.newValue as EmpatheticToneMode | null;
        const next: EmpatheticToneMode = raw && VALID_TONE_MODES.has(raw) ? raw : 'balanced';
        setToneState(next);
        if (typeof document !== 'undefined') {
          document.documentElement.dataset.toneMode = next;
        }
      }
    };
    const ch = getSyncChannel();
    const onMessage = (ev: MessageEvent<SyncPayload>) => {
      const data = ev.data;
      if (!data) return;
      if (data.type === 'tone' && data.value && VALID_TONE_MODES.has(data.value as EmpatheticToneMode)) {
        setToneState(data.value as EmpatheticToneMode);
      } else if (data.type === 'ping') {
        setToneState(getStoredToneMode());
      }
    };
    window.addEventListener(TONE_MODE_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    ch?.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener(TONE_MODE_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
      ch?.removeEventListener('message', onMessage);
    };
  }, [tone]);

  const updateTone = useCallback((next: EmpatheticToneMode) => {
    setSyncedToneMode(next);
  }, []);

  return [tone, updateTone];
}

export function useOmniSyncState(): {
  lastSyncedAt: number;
  syncCount: number;
  triggerSync: () => void;
} {
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(() => getLastSyncTimestamp());
  const [syncCount, setSyncCount] = useState<number>(1);

  useEffect(() => {
    const bump = (ts?: number) => {
      setLastSyncedAt(ts && ts > 0 ? ts : Date.now());
      setSyncCount((c) => c + 1);
    };
    const onSync = (e: Event) => {
      bump((e as CustomEvent<number>).detail);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === SYNC_TIMESTAMP_KEY || e.key === REASONING_DEPTH_KEY || e.key === STORAGE_KEY || e.key === TONE_MODE_KEY) {
        bump(e.key === SYNC_TIMESTAMP_KEY && e.newValue ? Number(e.newValue) : Date.now());
      }
    };
    const ch = getSyncChannel();
    const onMessage = (ev: MessageEvent<SyncPayload>) => {
      bump(ev.data?.ts);
    };
    window.addEventListener(OMNI_SYNC_EVENT, onSync);
    window.addEventListener('storage', onStorage);
    ch?.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener(OMNI_SYNC_EVENT, onSync);
      window.removeEventListener('storage', onStorage);
      ch?.removeEventListener('message', onMessage);
    };
  }, []);

  const triggerSync = useCallback(() => {
    const ts = triggerOmniFullSync();
    setLastSyncedAt(ts);
  }, []);

  return { lastSyncedAt, syncCount, triggerSync };
}

export interface RouteMatrixSpec {
  vectorId: string;
  codename: string;
  protocol: string;
  plane: string;
  subsystemCount: number;
  topology: string;
  cipherSuite: string;
  accessClass: string;
}

export const ROUTE_MATRIX_SPECS: Record<AppRoute, RouteMatrixSpec> = {
  overview: {
    vectorId: 'VX-00·ATR·NBO',
    codename: 'APEX-ATRIUM-ROOT',
    protocol: 'L7-TLS1.3/QUIC',
    plane: 'CONTROL·INGRESS',
    subsystemCount: 14,
    topology: 'MESH-RING-3D',
    cipherSuite: 'AEAD-CHACHA/GCM-256',
    accessClass: 'PUBLIC·HARDENED',
  },
  'market-mall': {
    vectorId: 'VX-01·COM·28F',
    codename: 'HYPER-COMMERCIAL-NEXUS',
    protocol: 'OMNI-SYNC/WS-TLS',
    plane: 'COMMERCE·MULTI-FX',
    subsystemCount: 26,
    topology: 'STAR-SHARDED-26',
    cipherSuite: 'HKDF-SHA256/GCM',
    accessClass: 'PUBLIC·VERIFIED',
  },
  'church-activities': {
    vectorId: 'VX-02·SAN·5K',
    codename: 'SANCTUARY-LITURGY-NODE',
    protocol: 'ENC-RELAY/SRT-5K',
    plane: 'COMMUNITY·PRAYER-VAULT',
    subsystemCount: 9,
    topology: 'HUB-ISOLATED',
    cipherSuite: 'AES-256-GCM/AAD',
    accessClass: 'PUBLIC·CONFIDENTIAL',
  },
  broadcast: {
    vectorId: 'VX-03·BRD·14C',
    codename: 'PHOTON-UPLINK-ARRAY',
    protocol: 'MUX-HLS/RTMP-S',
    plane: 'MEDIA·SYNDICATION',
    subsystemCount: 14,
    topology: 'FANOUT-DIRECTED',
    cipherSuite: 'TLS1.3/HMAC-SHA3',
    accessClass: 'OPERATOR·GATED',
  },
  'band-music': {
    vectorId: 'VX-04·ACU·DSP',
    codename: 'HARMONIC-SYNTH-CORE',
    protocol: 'PCM-24B/WEB-AUDIO',
    plane: 'ACOUSTIC·STEM-ENGINE',
    subsystemCount: 12,
    topology: 'DUAL-DECK-BUS',
    cipherSuite: 'SHA256-MASTER-SEAL',
    accessClass: 'STUDIO·PROTECTED',
  },
  'research-hub': {
    vectorId: 'VX-05·RSH·GEO',
    codename: 'ORBITAL-CORPUS-SYNTH',
    protocol: 'RAG-GROUND/HTTPS',
    plane: 'INTELLIGENCE·INDEX',
    subsystemCount: 18,
    topology: 'PIPELINE-DAG-5',
    cipherSuite: 'CITATION-VERIFIED',
    accessClass: 'GROUNDED·INDEXED',
  },
  'partner-directory': {
    vectorId: 'VX-06·CON·OPT',
    codename: 'CONSENSUS-MATCH-LATTICE',
    protocol: 'MUTUAL-ACK/ZERO-LEAK',
    plane: 'GRAPH·OPT-IN',
    subsystemCount: 7,
    topology: 'BIPARTITE-GATED',
    cipherSuite: 'SCRYPT-KEY/MUTUAL',
    accessClass: 'CONSENT·LOCKED',
  },
  solutions: {
    vectorId: 'VX-07·SOL·ERP',
    codename: 'AUTONOMIC-SOLUTIONS-GRID',
    protocol: 'RPC-DETERMINISTIC',
    plane: 'ENTERPRISE·ARCH',
    subsystemCount: 11,
    topology: 'MODULAR-TIER-6',
    cipherSuite: 'ISO27001-ALIGNED',
    accessClass: 'ENTERPRISE·SPEC',
  },
  'omni-core': {
    vectorId: 'VX-08·AI·CORE',
    codename: 'SOVEREIGN-REASONING-ENGINE',
    protocol: 'SSE-STREAM/INT-V2',
    plane: 'DECISION·SIM·CREATIVE',
    subsystemCount: 22,
    topology: 'HYPERGRAPH-8A',
    cipherSuite: 'AEGIS-ROTATING-K5',
    accessClass: 'CORE·MULTIMODAL',
  },
  industries: {
    vectorId: 'VX-09·IND·MED',
    codename: 'CLINICAL-SECTOR-MATRIX',
    protocol: 'TRIAGE-QUEUE/CSV',
    plane: 'VERTICALS·1M+',
    subsystemCount: 32,
    topology: 'SHARD-CATALOG-1M',
    cipherSuite: 'DPA-2019/GDPR',
    accessClass: 'SECTOR·INDEXED',
  },
  lab: {
    vectorId: 'VX-10·LAB·QTM',
    codename: 'METROLOGY-QUANTUM-BAY',
    protocol: 'TELEMETRY-EXP',
    plane: 'R&D·HARDWARE',
    subsystemCount: 10,
    topology: 'SANDBOX-RING',
    cipherSuite: 'SHA3-256-DIGEST',
    accessClass: 'LAB·RESTRICTED',
  },
  activity: {
    vectorId: 'VX-99·OWN·ENCL',
    codename: 'AEGIS-SOVEREIGN-VAULT',
    protocol: 'WEBAUTHN-FIDO2/TOTP',
    plane: 'OWNER·PRIVATE-ENCLAVE',
    subsystemCount: 24,
    topology: 'AIRGAP-ENCLAVE',
    cipherSuite: 'HKDF5-AES256-MERKLE',
    accessClass: 'SOLE-OWNER·LOCKED',
  },
  demo: {
    vectorId: 'VX-11·DEP·HUB',
    codename: 'PROVISIONING-PORTAL',
    protocol: 'CHECKOUT-TLS/PWA',
    plane: 'ONBOARDING·TENANT',
    subsystemCount: 8,
    topology: 'GATEWAY-EDGE',
    cipherSuite: 'SIGNED-MANIFEST',
    accessClass: 'PUBLIC·PROVISION',
  },
};

export function deterministicHexDigest(seed: string, length = 12): string {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const full = `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`.toUpperCase();
  return full.slice(0, length);
}
