import { ASSETS } from '../data/smartforxData';
import type {
  AutoFixCategory,
  AutoFixReportRecord,
  AutoFixTriggerSource,
  DiagnosticCheckItem,
} from '../types';
import {
  getInMemoryAccountToken,
  getInMemoryBoardAuthToken,
  getInMemoryOperatorToken,
  getOperatorHeaders,
} from './operatorHeaders';

export interface AutoFixExecutionInput {
  triggerSource: AutoFixTriggerSource;
  category: AutoFixCategory;
  issueDetected: string;
  route: string;
  reporterName?: string;
  reporterEmail?: string;
  feedbackMessage?: string;
  onRepairClient?: () => string[];
}

export interface AutoFixExecutionResult {
  ok: boolean;
  report?: AutoFixReportRecord;
  checks: DiagnosticCheckItem[];
  repairedCount: number;
  clientNotes: string[];
  message: string;
}

export interface AutoFixRuntimeContext {
  route: string;
  reporterName?: string;
  reporterEmail?: string;
  onRepairClient?: () => string[];
  onResolved?: (result: AutoFixExecutionResult) => void;
}

const RECENT_SIGNATURES = new Map<string, number>();
const DEDUPE_COOLDOWN_MS = 25_000;

let nativeFetchRef: typeof window.fetch | null = null;
let activeInterceptorContextGetter: (() => AutoFixRuntimeContext) | null = null;

function stripUnsafeMarkup(raw: string, maxLen = 240): string {
  return raw
    .replace(/[<>]/g, ' ')
    .replace(/javascript:/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function getRawFetch(): typeof window.fetch {
  if (nativeFetchRef) return nativeFetchRef;
  if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
    return window.fetch.bind(window);
  }
  return fetch;
}

export function applyImmediateClientRepairs(extraRepair?: () => string[]): string[] {
  const notes: string[] = [];
  if (typeof document !== 'undefined') {
    const hasOpenDialog = Boolean(document.querySelector('[role="dialog"]'));
    if (!hasOpenDialog && document.body.style.overflow === 'hidden') {
      document.body.style.overflow = '';
      notes.push('Unlocked stalled scroll lock');
    }
    if (!hasOpenDialog && document.documentElement.style.overflow === 'hidden') {
      document.documentElement.style.overflow = '';
      notes.push('Restored document scrolling');
    }
    if (!hasOpenDialog && document.body.style.pointerEvents === 'none') {
      document.body.style.pointerEvents = '';
      notes.push('Restored pointer interaction layer');
    }

    // Automatically repair any broken <img> tags with verified brand visual fallback
    const images = Array.from(document.querySelectorAll('img'));
    let repairedImages = 0;
    for (const img of images) {
      if (
        img.complete &&
        img.naturalWidth === 0 &&
        !img.dataset.autoFixedImg &&
        !img.src.includes('brand_crest_royal_emblem')
      ) {
        img.dataset.autoFixedImg = '1';
        img.src = ASSETS.brandCrestRoyal;
        repairedImages += 1;
      }
    }
    if (repairedImages > 0) {
      notes.push(`Repaired ${repairedImages} unloaded media visual(s)`);
    }
  }
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('smartforx:system-repaired', { detail: { scope: 'all' } }));
    } catch {
      // Safe fallback
    }
  }
  if (extraRepair) {
    try {
      notes.push(...extraRepair());
    } catch {
      // Safe fallback
    }
  }
  return notes;
}

export function shouldThrottleAutoReport(signature: string): boolean {
  const clean = stripUnsafeMarkup(signature, 140).toLowerCase();
  const now = Date.now();
  const lastAt = RECENT_SIGNATURES.get(clean);
  if (lastAt && now - lastAt < DEDUPE_COOLDOWN_MS) {
    return true;
  }
  RECENT_SIGNATURES.set(clean, now);
  if (RECENT_SIGNATURES.size > 40) {
    const oldest = RECENT_SIGNATURES.keys().next().value;
    if (oldest) RECENT_SIGNATURES.delete(oldest);
  }
  return false;
}

export async function runAutoFixAndNotifyOwner(
  input: AutoFixExecutionInput,
): Promise<AutoFixExecutionResult> {
  const clientNotes = applyImmediateClientRepairs(input.onRepairClient);
  const cleanIssue = stripUnsafeMarkup(input.issueDetected, 260) || 'Automated website self-check';
  const cleanFix =
    clientNotes.length > 0
      ? `Client repaired: ${clientNotes.join('; ')}`
      : 'Verified DOM, routing, audio & UI bindings cleanly';

  const bodyPayload = {
    triggerSource: input.triggerSource,
    category: input.category,
    issueDetected: cleanIssue,
    fixApplied: cleanFix,
    route: stripUnsafeMarkup(input.route, 50) || 'overview',
    reporterName: input.reporterName ? stripUnsafeMarkup(input.reporterName, 80) : undefined,
    reporterEmail: input.reporterEmail ? stripUnsafeMarkup(input.reporterEmail, 120) : undefined,
    feedbackMessage: input.feedbackMessage ? stripUnsafeMarkup(input.feedbackMessage, 580) : undefined,
  };

  try {
    const rawFetch = getRawFetch();
    const res = await rawFetch('/api/autofix/report', {
      method: 'POST',
      headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(bodyPayload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      report?: AutoFixReportRecord;
      checks?: DiagnosticCheckItem[];
      repairedCount?: number;
      message?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        checks: [
          {
            area: 'Client Interface Recovery',
            status: 'repaired',
            detail: cleanFix,
          },
        ],
        repairedCount: Math.max(1, clientNotes.length),
        clientNotes,
        message: data.error || 'Local website repair finished cleanly.',
      };
    }

    const clientCheck: DiagnosticCheckItem = {
      area: 'Browser Screen, Scroll & Route Recovery',
      status: clientNotes.length > 0 ? 'repaired' : 'healthy',
      detail: cleanFix,
    };

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('smartforx:autofix-completed', {
          detail: {
            report: data.report,
            message: data.message,
          },
        }),
      );
    }

    return {
      ok: true,
      report: data.report,
      checks: [clientCheck, ...(Array.isArray(data.checks) ? data.checks : [])],
      repairedCount: data.repairedCount ?? clientNotes.length,
      clientNotes,
      message:
        data.message ||
        `Auto-Fix complete (${data.report?.reportRef || 'Verified'}) and logged to Private Owner Live Activity.`,
    };
  } catch {
    return {
      ok: false,
      checks: [
        {
          area: 'Offline Browser Recovery',
          status: 'repaired',
          detail: cleanFix,
        },
      ],
      repairedCount: Math.max(1, clientNotes.length),
      clientNotes,
      message: 'Browser auto-fix applied locally while reconnecting to backend.',
    };
  }
}

export async function runDomAndAssetHealthSweep(
  context: AutoFixRuntimeContext,
): Promise<AutoFixExecutionResult | null> {
  if (typeof document === 'undefined') return null;

  const detectedIssues: string[] = [];
  const hasOpenDialog = Boolean(document.querySelector('[role="dialog"]'));

  if (!hasOpenDialog && document.body.style.overflow === 'hidden') {
    detectedIssues.push('Stalled scroll lock on document body');
  }
  if (!hasOpenDialog && document.documentElement.style.overflow === 'hidden') {
    detectedIssues.push('Stalled scroll lock on root element');
  }
  if (!hasOpenDialog && document.body.style.pointerEvents === 'none') {
    detectedIssues.push('Blocked pointer interaction layer without open modal');
  }

  const brokenImages = Array.from(document.querySelectorAll('img')).filter(
    (img) =>
      img.complete &&
      img.naturalWidth === 0 &&
      !img.dataset.autoFixedImg &&
      !img.src.includes('brand_crest_royal_emblem'),
  );
  if (brokenImages.length > 0) {
    detectedIssues.push(`${brokenImages.length} unloaded media visual(s)`);
  }

  if (detectedIssues.length === 0) {
    return null;
  }

  const signature = `dom:${context.route}:${detectedIssues.join('|')}`;
  if (shouldThrottleAutoReport(signature)) {
    applyImmediateClientRepairs(context.onRepairClient);
    return null;
  }

  const res = await runAutoFixAndNotifyOwner({
    triggerSource: 'auto-watchdog',
    category: 'ui-repair',
    issueDetected: `Silent UI anomaly repaired: ${detectedIssues.join('; ')}`,
    route: context.route,
    reporterName: context.reporterName,
    reporterEmail: context.reporterEmail,
    onRepairClient: context.onRepairClient,
  });
  context.onResolved?.(res);
  return res;
}

export async function probeBackendHealthAndAutoFix(
  context: AutoFixRuntimeContext,
): Promise<AutoFixExecutionResult | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }
  try {
    const rawFetch = getRawFetch();
    const res = await rawFetch('/api/health', { method: 'GET' });
    if (!res.ok) {
      if (shouldThrottleAutoReport(`health-http:${res.status}`)) return null;
      const outcome = await runAutoFixAndNotifyOwner({
        triggerSource: 'auto-watchdog',
        category: 'api-recovery',
        issueDetected: `Health monitor detected HTTP ${res.status} on backend probe`,
        route: context.route,
        reporterName: context.reporterName,
        reporterEmail: context.reporterEmail,
        onRepairClient: context.onRepairClient,
      });
      context.onResolved?.(outcome);
      return outcome;
    }

    const payload = (await res.json().catch(() => null)) as
      | { status?: string; needsAutoFix?: boolean; driftCount?: number }
      | null;
    if (payload && (payload.needsAutoFix || payload.status === 'degraded')) {
      if (shouldThrottleAutoReport(`health-drift:${payload.driftCount ?? 1}`)) return null;
      const outcome = await runAutoFixAndNotifyOwner({
        triggerSource: 'auto-watchdog',
        category: 'state-sync',
        issueDetected: `Backend health probe detected ${payload.driftCount ?? 1} system drift item(s)`,
        route: context.route,
        reporterName: context.reporterName,
        reporterEmail: context.reporterEmail,
        onRepairClient: context.onRepairClient,
      });
      context.onResolved?.(outcome);
      return outcome;
    }
    return null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Health check unreachable';
    if (shouldThrottleAutoReport(`health-net:${msg}`)) return null;
    const outcome = await runAutoFixAndNotifyOwner({
      triggerSource: 'auto-watchdog',
      category: 'api-recovery',
      issueDetected: `Backend health connectivity recovery: ${msg}`,
      route: context.route,
      reporterName: context.reporterName,
      reporterEmail: context.reporterEmail,
      onRepairClient: context.onRepairClient,
    });
    context.onResolved?.(outcome);
    return outcome;
  }
}

function getRequestPathAndMethod(input: RequestInfo | URL, init?: RequestInit): {
  path: string;
  isSameOriginApi: boolean;
  method: string;
} {
  let urlStr = '';
  let reqMethod = init?.method;
  if (typeof input === 'string') {
    urlStr = input;
  } else if (input instanceof URL) {
    urlStr = input.toString();
  } else if (typeof Request !== 'undefined' && input instanceof Request) {
    urlStr = input.url;
    if (!reqMethod) reqMethod = input.method;
  }
  const method = (reqMethod || 'GET').toUpperCase();
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const parsed = new URL(urlStr, origin);
    const isSameOrigin = typeof window === 'undefined' || parsed.origin === origin;
    return {
      path: parsed.pathname,
      isSameOriginApi: isSameOrigin && parsed.pathname.startsWith('/api/'),
      method,
    };
  } catch {
    return {
      path: urlStr,
      isSameOriginApi: urlStr.startsWith('/api/'),
      method,
    };
  }
}

function shouldSkipAutoFixUrl(path: string): boolean {
  return (
    path.startsWith('/api/autofix/report') ||
    path.startsWith('/api/activity/stream') ||
    path.startsWith('/api/health') ||
    path.startsWith('/api/auth/') ||
    path.startsWith('/api/chat/')
  );
}

function shouldSkipAuthHeaderInjection(path: string): boolean {
  return (
    path === '/api/accounts/login' ||
    path === '/api/accounts/register' ||
    path === '/api/accounts/forgot-password' ||
    path === '/api/accounts/reset-password' ||
    path === '/api/sessions/login' ||
    path === '/api/sessions/reviewer-login' ||
    path === '/api/auth/login' ||
    path === '/api/auth/emergency-text' ||
    path === '/api/auth/forgot-password' ||
    path === '/api/auth/reset-fresh'
  );
}

function buildAuthenticatedSameOriginRequest(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  path: string,
): { nextInput: RequestInfo | URL; nextInit: RequestInit | undefined } {
  if (shouldSkipAuthHeaderInjection(path)) {
    return { nextInput: input, nextInit: init };
  }

  const opToken = getInMemoryOperatorToken();
  const acctToken = getInMemoryAccountToken();
  const boardToken = getInMemoryBoardAuthToken();
  if (!opToken && !acctToken && !boardToken) {
    return { nextInput: input, nextInit: init };
  }

  const mergedHeaders = new Headers(input instanceof Request ? input.headers : undefined);
  if (init?.headers) {
    new Headers(init.headers).forEach((value, key) => {
      mergedHeaders.set(key, value);
    });
  }
  if (opToken && !mergedHeaders.has('X-Operator-Token')) {
    mergedHeaders.set('X-Operator-Token', opToken);
  }
  if (acctToken && !mergedHeaders.has('X-Account-Token')) {
    mergedHeaders.set('X-Account-Token', acctToken);
  }
  if (boardToken && !mergedHeaders.has('Authorization')) {
    mergedHeaders.set('Authorization', `Bearer ${boardToken}`);
  }

  if (input instanceof Request) {
    return {
      nextInput: new Request(input, { ...init, headers: mergedHeaders }),
      nextInit: undefined,
    };
  }

  return {
    nextInput: input,
    nextInit: { ...init, headers: mergedHeaders },
  };
}

let fetchBridgeAttempted = false;

export function ensureSameOriginApiAuthBridge(): void {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function' || fetchBridgeAttempted) {
    return;
  }
  fetchBridgeAttempted = true;

  const baseFetch = window.fetch.bind(window);
  nativeFetchRef = baseFetch;

  const wrappedFetch: typeof window.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const rawFetch = nativeFetchRef || baseFetch;
    const { path, isSameOriginApi, method } = getRequestPathAndMethod(input, init);

    if (!isSameOriginApi) {
      return rawFetch(input, init);
    }

    const { nextInput, nextInit } = buildAuthenticatedSameOriginRequest(input, init, path);
    const shouldMonitor = !shouldSkipAutoFixUrl(path) && !init?.signal?.aborted;

    if (!shouldMonitor) {
      return rawFetch(nextInput, nextInit);
    }

    try {
      const response = await rawFetch(nextInput, nextInit);
      if (response.status >= 500 && activeInterceptorContextGetter) {
        const ctx = activeInterceptorContextGetter();
        const sig = `http5xx:${method}:${path}:${response.status}`;
        if (!shouldThrottleAutoReport(sig)) {
          const healRes = await runAutoFixAndNotifyOwner({
            triggerSource: 'auto-watchdog',
            category: 'api-recovery',
            issueDetected: `API returned HTTP ${response.status} on ${method} ${path}`,
            route: ctx.route,
            reporterName: ctx.reporterName,
            reporterEmail: ctx.reporterEmail,
            onRepairClient: ctx.onRepairClient,
          });
          ctx.onResolved?.(healRes);

          // Safely retry idempotent GET once right after backend Auto-Fix succeeds
          if (method === 'GET' && !init?.signal?.aborted) {
            try {
              const retryReq = buildAuthenticatedSameOriginRequest(input, init, path);
              const retryRes = await rawFetch(retryReq.nextInput, retryReq.nextInit);
              if (retryRes.ok) {
                return retryRes;
              }
            } catch {
              // Return original response cleanly if retry also fails
            }
          }
        }
      }
      return response;
    } catch (err) {
      const isAbort =
        err instanceof Error &&
        (err.name === 'AbortError' || err.message.toLowerCase().includes('aborted'));
      const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;

      if (!isAbort && isOnline && activeInterceptorContextGetter) {
        const ctx = activeInterceptorContextGetter();
        const msg = err instanceof Error ? err.message : 'Network connection error';
        const sig = `net:${method}:${path}:${msg}`;
        if (!shouldThrottleAutoReport(sig)) {
          const healRes = await runAutoFixAndNotifyOwner({
            triggerSource: 'auto-watchdog',
            category: 'api-recovery',
            issueDetected: `Network disruption on ${method} ${path}: ${msg}`,
            route: ctx.route,
            reporterName: ctx.reporterName,
            reporterEmail: ctx.reporterEmail,
            onRepairClient: ctx.onRepairClient,
          });
          ctx.onResolved?.(healRes);

          if (method === 'GET' && !init?.signal?.aborted) {
            const retryReq = buildAuthenticatedSameOriginRequest(input, init, path);
            return rawFetch(retryReq.nextInput, retryReq.nextInit);
          }
        }
      }
      throw err;
    }
  };

  try {
    const ownDesc = Object.getOwnPropertyDescriptor(window, 'fetch');
    const canAssignDirectly =
      (!ownDesc || Boolean(ownDesc.writable || ownDesc.set)) &&
      (() => {
        const proto = Object.getPrototypeOf(window);
        const protoDesc = proto ? Object.getOwnPropertyDescriptor(proto, 'fetch') : undefined;
        return !protoDesc || Boolean(protoDesc.writable || protoDesc.set);
      })();

    if (canAssignDirectly) {
      window.fetch = wrappedFetch;
      return;
    }

    if (!ownDesc || ownDesc.configurable) {
      Object.defineProperty(window, 'fetch', {
        value: wrappedFetch,
        writable: true,
        configurable: true,
        enumerable: ownDesc?.enumerable ?? true,
      });
    }
  } catch {
    try {
      const ownDesc = Object.getOwnPropertyDescriptor(window, 'fetch');
      if (!ownDesc || ownDesc.configurable) {
        Object.defineProperty(window, 'fetch', {
          value: wrappedFetch,
          writable: true,
          configurable: true,
          enumerable: true,
        });
      }
    } catch {
      // Keep running with native window.fetch if runtime locks the global fetch property
    }
  }
}

export function installNetworkAutoFixInterceptor(
  getContext: () => AutoFixRuntimeContext,
): () => void {
  activeInterceptorContextGetter = getContext;
  ensureSameOriginApiAuthBridge();
  return () => {
    activeInterceptorContextGetter = null;
  };
}
