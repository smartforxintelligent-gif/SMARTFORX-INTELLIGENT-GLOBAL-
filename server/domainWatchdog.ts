import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import path from 'node:path';

export type LookalikeCategory = 'tld-swap' | 'typo' | 'homoglyph' | 'brand-spoof';

export interface DomainProtectionChecklist {
  domainLockConfirmed: boolean;
  autoRenewConfirmed: boolean;
  twoFactorConfirmed: boolean;
  dnssecConfirmed: boolean;
  billingBackupConfirmed: boolean;
}

export interface RdapInspectionResult {
  checked: boolean;
  found: boolean;
  registrarName: string | null;
  expirationDate: string | null;
  statuses: string[];
  transferLockDetected: boolean;
  deleteLockDetected: boolean;
  updateLockDetected: boolean;
  note: string;
}

export interface PrimaryDnsHealth {
  resolvesA: boolean;
  aRecords: string[];
  nsRecords: string[];
  mxRecords: string[];
  hasSpf: boolean;
  hasDmarc: boolean;
}

export interface LookalikeScanEntry {
  domain: string;
  category: LookalikeCategory;
  reason: string;
  status: 'active-dns' | 'no-dns-record' | 'timeout';
  aRecords: string[];
  mxPresent: boolean;
  nsPresent: boolean;
}

export interface DomainScanSummary {
  scannedAt: string;
  primaryDomain: string;
  rdap: RdapInspectionResult;
  primaryDns: PrimaryDnsHealth;
  totalChecked: number;
  activeLookalikes: number;
  noDnsCount: number;
  timeoutCount: number;
  entries: LookalikeScanEntry[];
}

export interface DomainProtectionState {
  primaryDomain: string;
  registrarName: string;
  renewalReminderDate: string;
  lookalikeWatchEnabled: boolean;
  customWatchDomains: string[];
  checklist: DomainProtectionChecklist;
  lastScan: DomainScanSummary | null;
  updatedAt: string;
}

const DOMAIN_REGEX =
  /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

const WATCHDOG_FILE = process.env.SMARTFORX_DOMAIN_WATCHDOG_FILE
  ? path.resolve(process.env.SMARTFORX_DOMAIN_WATCHDOG_FILE)
  : path.resolve(process.cwd(), '.smartforx-domain-watchdog.json');

const COMMON_TLDS = ['net', 'org', 'co', 'io', 'ai', 'info', 'xyz', 'app', 'ke', 'online'];

export function sanitizeDomainName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .replace(/^www\./, '')
    .replace(/\.$/, '');
  if (!DOMAIN_REGEX.test(cleaned)) return null;
  return cleaned;
}

function createDefaultState(fallbackDomain = 'smartforxintelligent.com'): DomainProtectionState {
  return {
    primaryDomain: sanitizeDomainName(fallbackDomain) || 'smartforxintelligent.com',
    registrarName: '',
    renewalReminderDate: '',
    lookalikeWatchEnabled: true,
    customWatchDomains: [],
    checklist: {
      domainLockConfirmed: false,
      autoRenewConfirmed: false,
      twoFactorConfirmed: false,
      dnssecConfirmed: false,
      billingBackupConfirmed: false,
    },
    lastScan: null,
    updatedAt: new Date().toISOString(),
  };
}

let cachedState: DomainProtectionState | null = null;
let watchInterval: ReturnType<typeof setInterval> | null = null;
let scanInFlight = false;

export function getDomainProtectionState(fallbackDomain = 'smartforxintelligent.com'): DomainProtectionState {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(WATCHDOG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(WATCHDOG_FILE, 'utf8')) as Partial<DomainProtectionState>;
      const base = createDefaultState(parsed.primaryDomain || fallbackDomain);
      cachedState = {
        ...base,
        ...parsed,
        primaryDomain: sanitizeDomainName(parsed.primaryDomain) || base.primaryDomain,
        customWatchDomains: Array.isArray(parsed.customWatchDomains)
          ? parsed.customWatchDomains
              .map((d) => sanitizeDomainName(d))
              .filter((d): d is string => Boolean(d))
              .slice(0, 15)
          : [],
        checklist: {
          ...base.checklist,
          ...(parsed.checklist || {}),
        },
        lastScan: parsed.lastScan || null,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : base.updatedAt,
      };
      return cachedState;
    }
  } catch {
    // Fall back to fresh default state
  }
  cachedState = createDefaultState(fallbackDomain);
  return cachedState;
}

function persistState(next: DomainProtectionState): void {
  cachedState = next;
  try {
    fs.writeFileSync(WATCHDOG_FILE, JSON.stringify(next, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch {
    // Non-fatal in read-only environments
  }
}

export function updateDomainProtectionState(
  input: Record<string, unknown>,
  fallbackDomain = 'smartforxintelligent.com',
): DomainProtectionState {
  const current = getDomainProtectionState(fallbackDomain);
  const next: DomainProtectionState = {
    ...current,
    checklist: { ...current.checklist },
    customWatchDomains: [...current.customWatchDomains],
  };

  if (typeof input.primaryDomain === 'string' && input.primaryDomain.trim()) {
    const valid = sanitizeDomainName(input.primaryDomain);
    if (!valid) {
      throw new Error('Please enter a valid domain name such as smartforxintelligent.com.');
    }
    next.primaryDomain = valid;
  }

  if (typeof input.registrarName === 'string') {
    next.registrarName = input.registrarName.replace(/[\r\n<>]/g, '').trim().slice(0, 80);
  }

  if (typeof input.renewalReminderDate === 'string') {
    const dateVal = input.renewalReminderDate.trim();
    if (!dateVal || /^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
      next.renewalReminderDate = dateVal;
    }
  }

  if (typeof input.lookalikeWatchEnabled === 'boolean') {
    next.lookalikeWatchEnabled = input.lookalikeWatchEnabled;
  }

  if (Array.isArray(input.customWatchDomains)) {
    const seen = new Set<string>();
    const cleanedList: string[] = [];
    for (const raw of input.customWatchDomains) {
      const valid = sanitizeDomainName(raw);
      if (valid && valid !== next.primaryDomain && !seen.has(valid)) {
        seen.add(valid);
        cleanedList.push(valid);
      }
      if (cleanedList.length >= 15) break;
    }
    next.customWatchDomains = cleanedList;
  }

  if (input.checklist && typeof input.checklist === 'object') {
    const cl = input.checklist as Record<string, unknown>;
    if (typeof cl.domainLockConfirmed === 'boolean') {
      next.checklist.domainLockConfirmed = cl.domainLockConfirmed;
    }
    if (typeof cl.autoRenewConfirmed === 'boolean') {
      next.checklist.autoRenewConfirmed = cl.autoRenewConfirmed;
    }
    if (typeof cl.twoFactorConfirmed === 'boolean') {
      next.checklist.twoFactorConfirmed = cl.twoFactorConfirmed;
    }
    if (typeof cl.dnssecConfirmed === 'boolean') {
      next.checklist.dnssecConfirmed = cl.dnssecConfirmed;
    }
    if (typeof cl.billingBackupConfirmed === 'boolean') {
      next.checklist.billingBackupConfirmed = cl.billingBackupConfirmed;
    }
  }

  next.updatedAt = new Date().toISOString();
  persistState(next);
  return next;
}

export function generateLookalikeCandidates(
  primaryDomain: string,
  customWatchDomains: string[] = [],
): { domain: string; category: LookalikeCategory; reason: string }[] {
  const parts = primaryDomain.split('.');
  const tld = parts.length > 1 ? parts[parts.length - 1] : 'com';
  const sld = parts.length > 1 ? parts.slice(0, -1).join('.') : primaryDomain;

  const seen = new Set<string>([primaryDomain]);
  const out: { domain: string; category: LookalikeCategory; reason: string }[] = [];

  const push = (domain: string, category: LookalikeCategory, reason: string) => {
    const valid = sanitizeDomainName(domain);
    if (!valid || seen.has(valid)) return;
    seen.add(valid);
    out.push({ domain: valid, category, reason });
  };

  // Custom domains explicitly watched by owner
  for (const custom of customWatchDomains) {
    push(custom, 'brand-spoof', 'Custom watched domain');
  }

  // Common TLD swaps
  for (const altTld of COMMON_TLDS) {
    if (altTld !== tld) {
      push(`${sld}.${altTld}`, 'tld-swap', `Alternate .${altTld} extension`);
    }
  }

  // Homoglyphs / visual confusables
  if (sld.includes('o')) push(`${sld.replace('o', '0')}.${tld}`, 'homoglyph', 'Letter "o" replaced with zero "0"');
  if (sld.includes('i')) push(`${sld.replace('i', 'l')}.${tld}`, 'homoglyph', 'Letter "i" swapped with "l"');
  if (sld.includes('l')) push(`${sld.replace('l', '1')}.${tld}`, 'homoglyph', 'Letter "l" replaced with "1"');
  if (sld.includes('m')) push(`${sld.replace('m', 'rn')}.${tld}`, 'homoglyph', 'Letter "m" mimicked with "rn"');

  // Double-letter omissions & single deletions
  const doubleMatch = sld.match(/([a-z])\1/);
  if (doubleMatch) {
    push(`${sld.replace(doubleMatch[0], doubleMatch[1])}.${tld}`, 'typo', `Missing doubled "${doubleMatch[1]}"`);
  }
  if (sld.length >= 6) {
    const mid = Math.floor(sld.length / 2);
    push(`${sld.slice(0, mid)}${sld.slice(mid + 1)}.${tld}`, 'typo', 'Missing middle character');
    push(`${sld.slice(0, mid - 1)}${sld[mid]}${sld[mid - 1]}${sld.slice(mid + 1)}.${tld}`, 'typo', 'Swapped adjacent letters');
    push(`${sld.slice(0, sld.length - 1)}.${tld}`, 'typo', 'Missing trailing letter');
  }

  // Brand spoof prefix / suffix variations
  const spoofPrefixes = ['my-', 'get-'];
  const spoofSuffixes = ['-secure', '-login', '-official', '-app', '-pay', '-portal', 'hq'];
  for (const p of spoofPrefixes) {
    push(`${p}${sld}.${tld}`, 'brand-spoof', `Spoof prefix "${p}"`);
  }
  for (const s of spoofSuffixes) {
    push(`${sld}${s}.${tld}`, 'brand-spoof', `Spoof suffix "${s}"`);
  }

  return out.slice(0, 28);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function resolveSafe<T>(fn: () => Promise<T>, ms = 2200): Promise<{ ok: true; value: T } | { ok: false; timeout: boolean }> {
  try {
    const value = await withTimeout(fn(), ms);
    return { ok: true, value };
  } catch (err) {
    const isTimeout = err instanceof Error && err.message === 'timeout';
    return { ok: false, timeout: isTimeout };
  }
}

async function inspectPrimaryRdap(domain: string): Promise<RdapInspectionResult> {
  const valid = sanitizeDomainName(domain);
  if (!valid) {
    return {
      checked: false,
      found: false,
      registrarName: null,
      expirationDate: null,
      statuses: [],
      transferLockDetected: false,
      deleteLockDetected: false,
      updateLockDetected: false,
      note: 'Invalid domain format; RDAP check skipped.',
    };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(valid)}`, {
      method: 'GET',
      headers: { Accept: 'application/rdap+json, application/json' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.status === 404) {
      return {
        checked: true,
        found: false,
        registrarName: null,
        expirationDate: null,
        statuses: [],
        transferLockDetected: false,
        deleteLockDetected: false,
        updateLockDetected: false,
        note: 'No active ICANN RDAP registration found for this domain yet. Register it with an accredited registrar and enable Domain Lock + Auto-Renew there.',
      };
    }
    if (!res.ok) {
      return {
        checked: true,
        found: false,
        registrarName: null,
        expirationDate: null,
        statuses: [],
        transferLockDetected: false,
        deleteLockDetected: false,
        updateLockDetected: false,
        note: `Public RDAP registry responded with status ${res.status}. Verify lock and renewal settings directly in your registrar dashboard.`,
      };
    }

    const data = (await res.json()) as {
      status?: string[];
      events?: { eventAction?: string; eventDate?: string }[];
      entities?: { roles?: string[]; vcardArray?: [string, unknown[]][] }[];
    };

    const statuses = Array.isArray(data.status)
      ? data.status.filter((s): s is string => typeof s === 'string')
      : [];
    const lowerStatuses = statuses.map((s) => s.toLowerCase());
    const transferLockDetected = lowerStatuses.some((s) => s.includes('transferprohibited'));
    const deleteLockDetected = lowerStatuses.some((s) => s.includes('deleteprohibited'));
    const updateLockDetected = lowerStatuses.some((s) => s.includes('updateprohibited'));

    const expEvent = Array.isArray(data.events)
      ? data.events.find((e) => e.eventAction?.toLowerCase() === 'expiration')
      : undefined;
    const expirationDate = typeof expEvent?.eventDate === 'string' ? expEvent.eventDate.slice(0, 10) : null;

    let registrarName: string | null = null;
    if (Array.isArray(data.entities)) {
      const regEntity = data.entities.find((en) =>
        Array.isArray(en.roles) && en.roles.some((r) => r.toLowerCase() === 'registrar'),
      );
      if (regEntity?.vcardArray && Array.isArray(regEntity.vcardArray[1])) {
        const fnField = regEntity.vcardArray[1].find(
          (item): item is [string, unknown, string, string] =>
            Array.isArray(item) && item[0] === 'fn' && typeof item[3] === 'string',
        );
        if (fnField) registrarName = fnField[3].trim().slice(0, 80);
      }
    }

    return {
      checked: true,
      found: true,
      registrarName,
      expirationDate,
      statuses,
      transferLockDetected,
      deleteLockDetected,
      updateLockDetected,
      note: transferLockDetected
        ? 'Public RDAP confirms transfer lock (clientTransferProhibited / serverTransferProhibited) is active. Confirm Auto-Renew inside your registrar billing panel (auto-renew is never exposed in public RDAP).'
        : 'Domain is registered, but transfer lock was NOT detected in public RDAP. Sign in to your registrar immediately and enable Domain Lock + Auto-Renew.',
    };
  } catch {
    return {
      checked: true,
      found: false,
      registrarName: null,
      expirationDate: null,
      statuses: [],
      transferLockDetected: false,
      deleteLockDetected: false,
      updateLockDetected: false,
      note: 'Public RDAP lookup could not reach registry servers right now. Verify Domain Lock & Auto-Renew directly in your registrar account.',
    };
  }
}

async function inspectPrimaryDns(domain: string): Promise<PrimaryDnsHealth> {
  const [aRes, nsRes, mxRes, txtRes, dmarcRes] = await Promise.all([
    resolveSafe(() => dns.resolve4(domain)),
    resolveSafe(() => dns.resolveNs(domain)),
    resolveSafe(() => dns.resolveMx(domain)),
    resolveSafe(() => dns.resolveTxt(domain)),
    resolveSafe(() => dns.resolveTxt(`_dmarc.${domain}`)),
  ]);

  const aRecords = aRes.ok ? aRes.value.slice(0, 6) : [];
  const nsRecords = nsRes.ok ? nsRes.value.slice(0, 6) : [];
  const mxRecords = mxRes.ok ? mxRes.value.map((m) => m.exchange).slice(0, 6) : [];
  const hasSpf =
    txtRes.ok && txtRes.value.some((chunks) => chunks.join('').toLowerCase().includes('v=spf1'));
  const hasDmarc =
    dmarcRes.ok && dmarcRes.value.some((chunks) => chunks.join('').toLowerCase().includes('v=dmarc1'));

  return {
    resolvesA: aRecords.length > 0,
    aRecords,
    nsRecords,
    mxRecords,
    hasSpf,
    hasDmarc,
  };
}

async function checkLookalikeCandidate(candidate: {
  domain: string;
  category: LookalikeCategory;
  reason: string;
}): Promise<LookalikeScanEntry> {
  const [aRes, mxRes, nsRes] = await Promise.all([
    resolveSafe(() => dns.resolve4(candidate.domain), 1800),
    resolveSafe(() => dns.resolveMx(candidate.domain), 1800),
    resolveSafe(() => dns.resolveNs(candidate.domain), 1800),
  ]);

  const aRecords = aRes.ok ? aRes.value.slice(0, 3) : [];
  const mxPresent = mxRes.ok && mxRes.value.length > 0;
  const nsPresent = nsRes.ok && nsRes.value.length > 0;
  const anyActive = aRecords.length > 0 || mxPresent || nsPresent;
  const allTimedOut =
    !anyActive &&
    !aRes.ok &&
    aRes.timeout &&
    !mxRes.ok &&
    mxRes.timeout &&
    !nsRes.ok &&
    nsRes.timeout;

  return {
    domain: candidate.domain,
    category: candidate.category,
    reason: candidate.reason,
    status: anyActive ? 'active-dns' : allTimedOut ? 'timeout' : 'no-dns-record',
    aRecords,
    mxPresent,
    nsPresent,
  };
}

export async function runDomainProtectionScan(
  overrideDomain?: unknown,
  fallbackDomain = 'smartforxintelligent.com',
): Promise<DomainScanSummary> {
  if (scanInFlight) {
    const existing = getDomainProtectionState(fallbackDomain);
    if (existing.lastScan) return existing.lastScan;
  }

  scanInFlight = true;
  try {
    const state = getDomainProtectionState(fallbackDomain);
    const targetDomain =
      (overrideDomain ? sanitizeDomainName(overrideDomain) : null) || state.primaryDomain;
    const candidates = generateLookalikeCandidates(targetDomain, state.customWatchDomains);

    const [rdap, primaryDns] = await Promise.all([
      inspectPrimaryRdap(targetDomain),
      inspectPrimaryDns(targetDomain),
    ]);

    // Check lookalikes in polite batches of 7
    const entries: LookalikeScanEntry[] = [];
    for (let i = 0; i < candidates.length; i += 7) {
      const batch = candidates.slice(i, i + 7);
      const batchResults = await Promise.all(batch.map((c) => checkLookalikeCandidate(c)));
      entries.push(...batchResults);
    }

    // Sort active DNS hits to the top
    entries.sort((a, b) => {
      const rank = (s: LookalikeScanEntry['status']) =>
        s === 'active-dns' ? 0 : s === 'timeout' ? 1 : 2;
      return rank(a.status) - rank(b.status) || a.domain.localeCompare(b.domain);
    });

    const summary: DomainScanSummary = {
      scannedAt: new Date().toISOString(),
      primaryDomain: targetDomain,
      rdap,
      primaryDns,
      totalChecked: entries.length,
      activeLookalikes: entries.filter((e) => e.status === 'active-dns').length,
      noDnsCount: entries.filter((e) => e.status === 'no-dns-record').length,
      timeoutCount: entries.filter((e) => e.status === 'timeout').length,
      entries,
    };

    const updated: DomainProtectionState = {
      ...state,
      primaryDomain: targetDomain,
      registrarName: state.registrarName || rdap.registrarName || '',
      lastScan: summary,
      updatedAt: summary.scannedAt,
    };
    persistState(updated);

    return summary;
  } finally {
    scanInFlight = false;
  }
}

export function ensureDomainWatchdogScheduler(fallbackDomain = 'smartforxintelligent.com'): void {
  if (watchInterval) return;
  const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
  // Deterministic non-secret jitter so concurrent restarts don't burst DNS together
  const initialHash = crypto.createHash('sha256').update(fallbackDomain).digest()[0] ?? 15;
  const jitterMs = (initialHash % 20) * 1000;
  watchInterval = setInterval(() => {
    const state = getDomainProtectionState(fallbackDomain);
    if (state.lookalikeWatchEnabled) {
      void runDomainProtectionScan(state.primaryDomain, fallbackDomain).catch(() => {
        // Non-fatal background check
      });
    }
  }, TWELVE_HOURS_MS + jitterMs);
  if (typeof watchInterval.unref === 'function') {
    watchInterval.unref();
  }
}
