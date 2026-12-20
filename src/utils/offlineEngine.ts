import { getOperatorHeaders } from './operatorHeaders';

const DB_NAME = 'smartforx-offline-vault';
const DB_VERSION = 1;
const SNAPSHOT_STORE = 'snapshots';
const OUTBOX_STORE = 'outbox';
const LS_FALLBACK_PREFIX = 'sfx_offline_snap_';
const LS_OUTBOX_KEY = 'sfx_offline_outbox_v1';

export interface OfflineOutboxItem {
  id: string;
  url: string;
  method: 'POST' | 'PATCH';
  body: unknown;
  label: string;
  createdAt: string;
}

interface SnapshotRecord<T> {
  key: string;
  data: T;
  savedAt: string;
}

interface L1MemoryEntry<T> {
  data: T;
  savedAt: string;
  cachedAtMs: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
let listenersAttached = false;
let flushingInFlight = false;

const IDB_TIMEOUT_MS = 350;
const L1_FRESH_TTL_MS = 12_000;
const L1_STALE_WINDOW_MS = 300_000;
const l1MemoryCache = new Map<string, L1MemoryEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

export function invalidateOfflineCache(keyPrefix?: string): void {
  if (!keyPrefix) {
    l1MemoryCache.clear();
    return;
  }
  for (const key of l1MemoryCache.keys()) {
    if (key.startsWith(keyPrefix)) {
      l1MemoryCache.delete(key);
    }
  }
}

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(db);
    };
    const timer = window.setTimeout(() => finish(null), IDB_TIMEOUT_MS);
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) {
          db.createObjectStore(SNAPSHOT_STORE, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
          db.createObjectStore(OUTBOX_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => finish(req.result);
      req.onerror = () => finish(null);
      req.onblocked = () => finish(null);
    } catch {
      finish(null);
    }
  });
  return dbPromise;
}

function notifyQueueUpdated(count: number, lastSyncedCount = 0): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('smartforx:offline-queue-updated', {
      detail: { count, lastSyncedCount },
    }),
  );
}

export async function saveOfflineSnapshot<T>(key: string, data: T): Promise<void> {
  const record: SnapshotRecord<T> = {
    key,
    data,
    savedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(`${LS_FALLBACK_PREFIX}${key}`, JSON.stringify(record));
  } catch {
    // Ignore quota limits
  }

  const db = await openOfflineDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, IDB_TIMEOUT_MS);
    try {
      const tx = db.transaction(SNAPSHOT_STORE, 'readwrite');
      tx.objectStore(SNAPSHOT_STORE).put(record);
      tx.oncomplete = done;
      tx.onerror = done;
      tx.onabort = done;
    } catch {
      done();
    }
  });
}

export async function loadOfflineSnapshot<T>(key: string): Promise<{ data: T; savedAt: string } | null> {
  const db = await openOfflineDb();
  if (db) {
    const idbHit = await new Promise<SnapshotRecord<T> | null>((resolve) => {
      let settled = false;
      const done = (val: SnapshotRecord<T> | null) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(val);
      };
      const timer = window.setTimeout(() => done(null), IDB_TIMEOUT_MS);
      try {
        const tx = db.transaction(SNAPSHOT_STORE, 'readonly');
        const req = tx.objectStore(SNAPSHOT_STORE).get(key);
        req.onsuccess = () => done((req.result as SnapshotRecord<T> | undefined) ?? null);
        req.onerror = () => done(null);
      } catch {
        done(null);
      }
    });
    if (idbHit) return { data: idbHit.data, savedAt: idbHit.savedAt };
  }

  try {
    const raw = localStorage.getItem(`${LS_FALLBACK_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SnapshotRecord<T>;
    if (parsed && parsed.data !== undefined) {
      return { data: parsed.data, savedAt: parsed.savedAt };
    }
  } catch {
    // Ignore malformed fallback
  }
  return null;
}

async function readOutboxItems(): Promise<OfflineOutboxItem[]> {
  const db = await openOfflineDb();
  if (db) {
    const items = await new Promise<OfflineOutboxItem[] | null>((resolve) => {
      let settled = false;
      const done = (val: OfflineOutboxItem[] | null) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(val);
      };
      const timer = window.setTimeout(() => done(null), IDB_TIMEOUT_MS);
      try {
        const tx = db.transaction(OUTBOX_STORE, 'readonly');
        const req = tx.objectStore(OUTBOX_STORE).getAll();
        req.onsuccess = () => done(Array.isArray(req.result) ? (req.result as OfflineOutboxItem[]) : []);
        req.onerror = () => done(null);
      } catch {
        done(null);
      }
    });
    if (items) return items;
  }

  try {
    const raw = localStorage.getItem(LS_OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineOutboxItem[]) : [];
  } catch {
    return [];
  }
}

async function writeOutboxItems(items: OfflineOutboxItem[]): Promise<void> {
  try {
    localStorage.setItem(LS_OUTBOX_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota issues
  }

  const db = await openOfflineDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, IDB_TIMEOUT_MS);
    try {
      const tx = db.transaction(OUTBOX_STORE, 'readwrite');
      const store = tx.objectStore(OUTBOX_STORE);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = done;
      tx.onerror = done;
      tx.onabort = done;
    } catch {
      done();
    }
  });
}

export async function getOfflineQueueCount(): Promise<number> {
  const items = await readOutboxItems();
  return items.length;
}

export async function queueOfflineMutation(params: {
  url: string;
  method?: 'POST' | 'PATCH';
  body: unknown;
  label: string;
}): Promise<number> {
  const items = await readOutboxItems();
  const next: OfflineOutboxItem = {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    url: params.url,
    method: params.method || 'POST',
    body: params.body,
    label: params.label,
    createdAt: new Date().toISOString(),
  };
  const updated = [...items, next].slice(-40);
  await writeOutboxItems(updated);
  notifyQueueUpdated(updated.length, 0);
  return updated.length;
}

async function fetchAndCacheNetwork<T>(
  url: string,
  cacheKey: string,
  init?: RequestInit,
): Promise<{ data: T; fromOfflineCache: boolean; savedAt?: string }> {
  const existing = inFlightRequests.get(cacheKey);
  if (existing && (!init?.method || init.method === 'GET')) {
    return existing as Promise<{ data: T; fromOfflineCache: boolean; savedAt?: string }>;
  }

  const run = (async () => {
    let authRejected = false;
    try {
      const mergedHeaders = new Headers(init?.headers);
      const authHeaders = getOperatorHeaders();
      for (const [k, v] of Object.entries(authHeaders)) {
        if (!mergedHeaders.has(k)) {
          mergedHeaders.set(k, v);
        }
      }
      const res = await fetch(url, { ...init, headers: mergedHeaders });
      if (res.status === 401 || res.status === 403) {
        authRejected = true;
        throw new Error(`Access denied (${res.status})`);
      }
      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`);
      }
      const json = (await res.json()) as T;
      const savedAt = new Date().toISOString();
      l1MemoryCache.set(cacheKey, {
        data: json,
        savedAt,
        cachedAtMs: Date.now(),
      });
      if (l1MemoryCache.size > 120) {
        const oldestKey = l1MemoryCache.keys().next().value;
        if (oldestKey) l1MemoryCache.delete(oldestKey);
      }
      void saveOfflineSnapshot(cacheKey, json);
      return { data: json, fromOfflineCache: false, savedAt };
    } catch (err) {
      if (!authRejected) {
        const cached = await loadOfflineSnapshot<T>(cacheKey);
        if (cached) {
          l1MemoryCache.set(cacheKey, {
            data: cached.data,
            savedAt: cached.savedAt,
            cachedAtMs: Date.now() - L1_FRESH_TTL_MS - 1,
          });
          return { data: cached.data, fromOfflineCache: true, savedAt: cached.savedAt };
        }
      }
      throw err;
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  if (!init?.method || init.method === 'GET') {
    inFlightRequests.set(cacheKey, run);
  }
  return run;
}

export async function fetchWithOfflineCache<T>(
  url: string,
  cacheKey: string,
  init?: RequestInit,
): Promise<{ data: T; fromOfflineCache: boolean; savedAt?: string }> {
  const isGet = !init?.method || init.method === 'GET';
  if (isGet) {
    const l1 = l1MemoryCache.get(cacheKey) as L1MemoryEntry<T> | undefined;
    if (l1) {
      const age = Date.now() - l1.cachedAtMs;
      if (age <= L1_FRESH_TTL_MS) {
        return { data: l1.data, fromOfflineCache: false, savedAt: l1.savedAt };
      }
      if (age <= L1_STALE_WINDOW_MS) {
        if (typeof navigator === 'undefined' || navigator.onLine) {
          void fetchAndCacheNetwork<T>(url, cacheKey, init).catch(() => {});
        }
        return { data: l1.data, fromOfflineCache: false, savedAt: l1.savedAt };
      }
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const cached = await loadOfflineSnapshot<T>(cacheKey);
    if (cached) {
      return { data: cached.data, fromOfflineCache: true, savedAt: cached.savedAt };
    }
  }

  return fetchAndCacheNetwork<T>(url, cacheKey, init);
}

export async function flushOfflineOutbox(): Promise<{ synced: number; remaining: number }> {
  if (flushingInFlight) {
    return { synced: 0, remaining: await getOfflineQueueCount() };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: 0, remaining: await getOfflineQueueCount() };
  }

  flushingInFlight = true;
  let synced = 0;
  try {
    const items = await readOutboxItems();
    if (items.length === 0) return { synced: 0, remaining: 0 };

    const remaining: OfflineOutboxItem[] = [];
    for (const item of items) {
      try {
        const res = await fetch(item.url, {
          method: item.method,
          headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(item.body),
        });
        if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
          synced += 1;
        } else {
          remaining.push(item);
        }
      } catch {
        remaining.push(item);
      }
    }

    await writeOutboxItems(remaining);
    notifyQueueUpdated(remaining.length, synced);
    return { synced, remaining: remaining.length };
  } finally {
    flushingInFlight = false;
  }
}

export async function postWithOfflineQueue<T = Record<string, unknown>>(params: {
  url: string;
  body: unknown;
  headers?: Record<string, string>;
  label: string;
}): Promise<{ ok: true; queuedOffline: boolean; data: T }> {
  const isNetworkFailure = (err: unknown): boolean => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
    return err instanceof TypeError;
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await queueOfflineMutation({
      url: params.url,
      method: 'POST',
      body: params.body,
      label: params.label,
    });
    return { ok: true, queuedOffline: true, data: {} as T };
  }

  try {
    const res = await fetch(params.url, {
      method: 'POST',
      headers: getOperatorHeaders(params.headers ?? { 'Content-Type': 'application/json' }),
      body: JSON.stringify(params.body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((json as { error?: string })?.error || `Request failed (${res.status})`);
    }
    invalidateOfflineCache();
    return { ok: true, queuedOffline: false, data: json as T };
  } catch (err) {
    if (isNetworkFailure(err)) {
      await queueOfflineMutation({
        url: params.url,
        method: 'POST',
        body: params.body,
        label: params.label,
      });
      return { ok: true, queuedOffline: true, data: {} as T };
    }
    throw err;
  }
}

export function initOfflineSyncListener(): void {
  if (typeof window === 'undefined' || listenersAttached) return;
  listenersAttached = true;

  window.addEventListener('online', () => {
    void flushOfflineOutbox();
  });

  if (navigator.onLine) {
    void flushOfflineOutbox();
  }
}

let criticalWarmTriggered = false;

export function warmCriticalApis(): void {
  if (typeof window === 'undefined' || criticalWarmTriggered) return;
  criticalWarmTriggered = true;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const publicTargets: { url: string; key: string }[] = [
    { url: '/api/health', key: 'health-probe' },
    { url: '/api/brand/logo', key: 'brand-logo-config' },
    { url: '/api/site/content', key: 'site-content-config' },
  ];

  void Promise.allSettled(
    publicTargets.map((target) => fetchWithOfflineCache(target.url, target.key)),
  );

  // Only warm members-gated endpoints when authenticated or when the public gate is open
  // so anonymous visitors never trigger HTTP 403 console errors or false threat alerts.
  const authHeaders = getOperatorHeaders();
  const hasSessionHeader = Boolean(
    authHeaders.Authorization ||
      authHeaders['X-Account-Token'] ||
      authHeaders['X-Operator-Token'],
  );

  if (hasSessionHeader) {
    void fetchWithOfflineCache('/api/mall/overview', 'mall-overview').catch(() => {});
    return;
  }

  void fetch('/api/security/access-status', { method: 'GET' })
    .then((res) => (res.ok ? res.json() : null))
    .then((status: { membersOnlyGate?: boolean; authenticatedAsUser?: boolean; isOwner?: boolean } | null) => {
      if (status && (status.membersOnlyGate === false || status.authenticatedAsUser || status.isOwner)) {
        return fetchWithOfflineCache('/api/mall/overview', 'mall-overview');
      }
      return undefined;
    })
    .catch(() => {});
}
