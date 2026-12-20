import type { AppRoute, WorkspaceTab } from '../types';
import { speakRobotViaUnifiedEngine, unlockBrowserAudioGesture } from './biometricAndVoice';
import { getOperatorHeaders } from './operatorHeaders';

const VISITOR_ID_STORAGE_KEY = 'sfx_live_visitor_sid';

let inMemoryVisitorId: string | null = null;

export function getVisitorSessionId(): string {
  if (inMemoryVisitorId) return inMemoryVisitorId;
  if (typeof window !== 'undefined') {
    try {
      const existing = window.sessionStorage.getItem(VISITOR_ID_STORAGE_KEY);
      if (existing && /^vis-[a-zA-Z0-9-]{6,40}$/.test(existing)) {
        inMemoryVisitorId = existing;
        return existing;
      }
      const generated =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `vis-${crypto.randomUUID().slice(0, 12)}`
          : `vis-${Math.random().toString(36).slice(2, 14)}`;
      window.sessionStorage.setItem(VISITOR_ID_STORAGE_KEY, generated);
      inMemoryVisitorId = generated;
      return generated;
    } catch {
      // Fallback if sessionStorage is restricted
    }
  }
  inMemoryVisitorId = `vis-${Math.random().toString(36).slice(2, 14)}`;
  return inMemoryVisitorId;
}

const ROUTE_LABELS: Record<AppRoute, string> = {
  overview: 'Executive Overview',
  'market-mall': 'Market Hub Mall (26 Wings)',
  'church-activities': 'Church Activities & Sanctuary',
  broadcast: 'Broadcast Media 5K Studio',
  'band-music': 'Band Music & Soundstage',
  'research-hub': 'Global Research Hub',
  'partner-directory': 'Opt-In Partner & Connection Directory',
  solutions: 'Solutions Architecture',
  'omni-core': 'OMNI CORE Command Workspace',
  industries: 'Industries & Smart Hospital',
  lab: 'Intelligence Lab & Pitch Deck',
  activity: 'Private Owner Live Activity',
  demo: 'Strategic Demo & Store Hub',
};

export function describePageAccess(route: AppRoute, workspaceTab?: WorkspaceTab): string {
  const base = ROUTE_LABELS[route] || route;
  if (route === 'omni-core' && workspaceTab) {
    return `Accessed ${base} (${workspaceTab})`;
  }
  return `Accessed ${base}`;
}

export async function reportUserPresence(params: {
  route: AppRoute;
  workspaceTab?: WorkspaceTab;
  actionSummary?: string;
  actionDetail?: string;
  eventType?: 'navigate' | 'module' | 'mall' | 'hospital' | 'church' | 'broadcast' | 'band' | 'research' | 'feedback';
  boardToken?: string | null;
}): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (params.boardToken) {
      headers.Authorization = `Bearer ${params.boardToken}`;
    }
    await fetch('/api/activity/track-presence', {
      method: 'POST',
      headers: getOperatorHeaders(headers),
      body: JSON.stringify({
        visitorSessionId: getVisitorSessionId(),
        route: params.route,
        workspaceTab: params.workspaceTab,
        actionSummary: params.actionSummary,
        actionDetail: params.actionDetail,
        eventType: params.eventType,
      }),
    });
  } catch {
    // Telemetry must never block or freeze UI interactions
  }
}

export async function sendDirectOwnerFeedback(params: {
  message: string;
  category?: string;
  rating?: number;
  route: AppRoute;
  name?: string;
  email?: string;
}): Promise<{ ok: boolean; message: string; feedbackRef?: string }> {
  const res = await fetch('/api/activity/feedback', {
    method: 'POST',
    headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      visitorSessionId: getVisitorSessionId(),
      message: params.message,
      category: params.category || 'General Platform Feedback',
      rating: params.rating,
      route: params.route,
      name: params.name,
      email: params.email,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    message?: string;
    feedbackRef?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Could not deliver feedback to Private Owner Live Activity.');
  }
  return {
    ok: true,
    message: data.message || 'Feedback sent live to Private Owner Live Activity.',
    feedbackRef: data.feedbackRef,
  };
}

export const USER_BLOCKED_EVENT = 'smartforx:user-blocked';

export function emitUserBlocked(reason: string, blockedAt?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ reason: string; blockedAt?: string }>(USER_BLOCKED_EVENT, {
      detail: {
        reason: reason || 'Access blocked by Security Shield.',
        blockedAt: blockedAt || new Date().toISOString(),
      },
    }),
  );
}

export type SilentMonitorEventKind =
  | 'checkin'
  | 'heartbeat'
  | 'visibility_hidden'
  | 'visibility_visible'
  | 'route_shift'
  | 'checkout'
  | 'anomaly';

export async function sendSilentSecurityTelemetry(params: {
  route: AppRoute;
  workspaceTab?: WorkspaceTab;
  eventKind: SilentMonitorEventKind;
  idleSeconds?: number;
  actionsDelta?: number;
  anomalyDetail?: string;
  tamperDetected?: boolean;
  unauthorizedProbe?: boolean;
  boardToken?: string | null;
  keepalive?: boolean;
}): Promise<{ authorized: boolean; blocked: boolean; blockedReason?: string }> {
  if (typeof window === 'undefined') {
    return { authorized: true, blocked: false };
  }
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (params.boardToken) {
      headers.Authorization = `Bearer ${params.boardToken}`;
    }
    const res = await fetch('/api/security/silent-telemetry', {
      method: 'POST',
      keepalive: Boolean(params.keepalive),
      headers: getOperatorHeaders(headers),
      body: JSON.stringify({
        visitorSessionId: getVisitorSessionId(),
        route: params.route,
        workspaceTab: params.workspaceTab,
        eventKind: params.eventKind,
        idleSeconds: params.idleSeconds ?? 0,
        actionsDelta: params.actionsDelta ?? 0,
        anomalyDetail: params.anomalyDetail,
        tamperDetected: Boolean(params.tamperDetected),
        unauthorizedProbe: Boolean(params.unauthorizedProbe),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      authorized?: boolean;
      blocked?: boolean;
      blockedReason?: string;
      error?: string;
    };
    if (res.status === 403 && data.blocked && !params.boardToken) {
      const reason = data.blockedReason || data.error || 'Access blocked by Security Shield.';
      emitUserBlocked(reason);
      return { authorized: false, blocked: true, blockedReason: reason };
    }
    return {
      authorized: data.authorized !== false,
      blocked: Boolean(data.blocked),
      blockedReason: data.blockedReason,
    };
  } catch {
    return { authorized: true, blocked: false };
  }
}

export type CctvCaptureActionType =
  | 'navigation'
  | 'click'
  | 'search'
  | 'form_submit'
  | 'scroll'
  | 'media_stream'
  | 'security_probe'
  | 'security_sweep';

export const CCTV_LOCAL_TICK_EVENT = 'smartforx:cctv-local-tick';
export const SECURITY_WARNING_EVENT = 'smartforx:security-warning';
export const ROBOT_SPEAK_EVENT = 'smartforx:robot-speak';

export interface LocalCctvTickDetail {
  route: AppRoute;
  actionType: CctvCaptureActionType;
  summary: string;
  detail: string;
  timestamp: string;
}

export interface SystemSecurityWarningDetail {
  id: string;
  title: string;
  message: string;
  severity: 'warning' | 'critical';
  route: string;
  issuedBy: string;
  issuedAt: string;
  expiresAt: string;
}

export function emitSecurityWarning(warning: SystemSecurityWarningDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<SystemSecurityWarningDetail>(SECURITY_WARNING_EVENT, { detail: warning }));
}

export function requestRobotSpeak(
  text: string,
  isWarning = false,
  raiseAlarm = false,
  voiceName = 'Charon',
): void {
  if (typeof window === 'undefined' || !text.trim()) return;
  const clean = text.trim();
  unlockBrowserAudioGesture();
  void speakRobotViaUnifiedEngine(clean, {
    voiceName,
    raiseAlarmWhileSpeaking: raiseAlarm,
  });
  window.dispatchEvent(
    new CustomEvent<{ text: string; isWarning: boolean; raiseAlarm: boolean; handledDirectly: boolean }>(
      ROBOT_SPEAK_EVENT,
      {
        detail: { text: clean, isWarning, raiseAlarm, handledDirectly: true },
      },
    ),
  );
}

function scrubClientSensitiveText(raw: string): string {
  return raw
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, '[REDACTED]')
    .replace(/(?:password|passcode|pin|otp|cvv|secret|bearer|token)\s*[:=]\s*\S+/gi, '[REDACTED]')
    .trim();
}

export async function captureUserCctvActivity(params: {
  route: AppRoute;
  workspaceTab?: WorkspaceTab;
  actionType: CctvCaptureActionType;
  summary: string;
  detail?: string;
  boardToken?: string | null;
  keepalive?: boolean;
}): Promise<void> {
  if (typeof window === 'undefined') return;
  const safeSummary = scrubClientSensitiveText(params.summary).slice(0, 140);
  if (!safeSummary) return;
  const safeDetail = scrubClientSensitiveText(params.detail || '').slice(0, 280);
  const viewportLabel = `${window.innerWidth}x${window.innerHeight}`;
  const timestamp = new Date().toISOString();

  window.dispatchEvent(
    new CustomEvent<LocalCctvTickDetail>(CCTV_LOCAL_TICK_EVENT, {
      detail: {
        route: params.route,
        actionType: params.actionType,
        summary: safeSummary,
        detail: safeDetail || `Viewport ${viewportLabel} · #${params.route}`,
        timestamp,
      },
    }),
  );

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (params.boardToken) {
      headers.Authorization = `Bearer ${params.boardToken}`;
    }
    await fetch('/api/activity/cctv-capture', {
      method: 'POST',
      keepalive: Boolean(params.keepalive),
      headers: getOperatorHeaders(headers),
      body: JSON.stringify({
        visitorSessionId: getVisitorSessionId(),
        route: params.route,
        workspaceTab: params.workspaceTab,
        actionType: params.actionType,
        summary: safeSummary,
        detail: safeDetail,
        viewportLabel,
      }),
    });
  } catch {
    // Telemetry must never interrupt user actions
  }
}

export function dispatchInAppMediaActivity(params: {
  route: AppRoute;
  summary: string;
  detail?: string;
}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('smartforx:media-activity', {
      detail: params,
    }),
  );
}

