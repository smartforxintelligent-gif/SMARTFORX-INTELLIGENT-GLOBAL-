/**
 * SMARTFORX INTELLIGENT — React-Safe Full-Website DOM Translation Engine
 *
 * Translates visible text nodes and interactive attributes (placeholder, title,
 * aria-label) in place across all pages, tabs, modals, and live panels without
 * wrapping elements in extra DOM spans (keeping React fiber reconciliation 100% safe).
 */

import { getOperatorHeaders } from './operatorHeaders';

const LEGACY_CACHE_PREFIX = 'smartforx_dom_i18n_v1_';
const CACHE_PREFIX = 'smartforx_dom_i18n_v2_';
const RTL_LANG_CODES = new Set(['ar', 'fa', 'he', 'ps', 'sd', 'ur', 'yi', 'ku']);

const originalTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Map<string, string>>();
const perLangCache = new Map<string, Map<string, string>>();

export interface DomTranslationStatus {
  state: 'idle' | 'translating' | 'done' | 'partial';
  langCode: string;
  langName: string;
  pendingCount: number;
  translatedCount: number;
  failedCount: number;
}

const statusListeners = new Set<(status: DomTranslationStatus) => void>();
let currentStatus: DomTranslationStatus = {
  state: 'idle',
  langCode: 'en',
  langName: 'English',
  pendingCount: 0,
  translatedCount: 0,
  failedCount: 0,
};

function emitStatus(next: Partial<DomTranslationStatus>) {
  currentStatus = { ...currentStatus, ...next };
  for (const fn of statusListeners) {
    fn(currentStatus);
  }
}

export function getDomTranslationStatus(): DomTranslationStatus {
  return currentStatus;
}

export function subscribeDomTranslationStatus(fn: (status: DomTranslationStatus) => void): () => void {
  statusListeners.add(fn);
  fn(currentStatus);
  return () => {
    statusListeners.delete(fn);
  };
}

let activeLangCode = 'en';
let activeLangName = 'English';
let activeRunGeneration = 0;
let activeObserver: MutationObserver | null = null;
let pendingTimer: number | null = null;
let translatingInFlight = false;
let rerunAfterFlight = false;
let legacyPurged = false;

function purgeLegacyPoisonedCacheOnce() {
  if (legacyPurged || typeof window === 'undefined') return;
  legacyPurged = true;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(LEGACY_CACHE_PREFIX)) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Non-fatal
  }
}

function getLangCache(langCode: string): Map<string, string> {
  purgeLegacyPoisonedCacheOnce();
  const code = langCode.toLowerCase();
  let map = perLangCache.get(code);
  if (map) return map;
  map = new Map<string, string>();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(`${CACHE_PREFIX}${code}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string' && v.trim()) {
            map.set(k, v);
          }
        }
      }
    } catch {
      // Ignore storage quota / parse failures
    }
  }
  perLangCache.set(code, map);
  return map;
}

function persistLangCache(langCode: string, map: Map<string, string>) {
  if (typeof window === 'undefined' || langCode === 'en') return;
  try {
    const entries = Array.from(map.entries()).slice(-1200);
    const obj: Record<string, string> = {};
    for (const [k, v] of entries) {
      obj[k] = v;
    }
    window.localStorage.setItem(`${CACHE_PREFIX}${langCode.toLowerCase()}`, JSON.stringify(obj));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

function shouldSkipTextString(trimmed: string): boolean {
  if (!trimmed || trimmed.length < 2 || trimmed.length > 420) return true;
  if (/^[\d\s.,:%$€£¥₹₦+\-*/=()[\]{}|·•#@!?&—–~]+$/.test(trimmed)) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^[A-Z0-9]{2,6}-[A-Z0-9-]{4,}$/i.test(trimmed)) return true;
  if (/^(USD|KES|EUR|GBP|AED|JPY|CNY|INR|ZAR|NGN)\b/i.test(trimmed) && trimmed.length <= 16) return true;
  if (/^\d{1,2}:\d{2}(:\d{2})?(\s?(AM|PM|EAT|UTC))?$/i.test(trimmed)) return true;
  return false;
}

function isSkippableElement(el: Element | null): boolean {
  if (!el) return true;
  const tag = el.tagName;
  if (
    tag === 'SCRIPT' ||
    tag === 'STYLE' ||
    tag === 'NOSCRIPT' ||
    tag === 'CODE' ||
    tag === 'PRE' ||
    tag === 'SVG' ||
    tag === 'PATH' ||
    tag === 'CANVAS' ||
    tag === 'VIDEO' ||
    tag === 'AUDIO' ||
    tag === 'TEXTAREA'
  ) {
    return true;
  }
  if (tag === 'OPTION') {
    const parentSelect = el.closest('select');
    if (parentSelect && parentSelect.options.length > 25) {
      return true;
    }
  }
  if (el.closest('[data-no-translate="true"], svg, code, pre, script, style, textarea')) {
    return true;
  }
  return false;
}

function applyWhitespaceWrapper(originalRaw: string, translatedCore: string): string {
  const lead = originalRaw.match(/^\s*/)?.[0] ?? '';
  const trail = originalRaw.match(/\s*$/)?.[0] ?? '';
  return `${lead}${translatedCore}${trail}`;
}

interface TextTarget {
  kind: 'text';
  node: Text;
  originalRaw: string;
  core: string;
}

interface AttrTarget {
  kind: 'attr';
  el: Element;
  attr: 'placeholder' | 'title' | 'aria-label';
  originalRaw: string;
  core: string;
}

type DomTarget = TextTarget | AttrTarget;

function restoreAllToEnglish(root: Element) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let cur = walker.nextNode();
  while (cur) {
    const t = cur as Text;
    const parent = t.parentElement;
    if (parent && parent.closest('[data-no-translate="true"]')) {
      cur = walker.nextNode();
      continue;
    }
    const orig = originalTextMap.get(t);
    if (orig !== undefined && t.nodeValue !== orig) {
      t.nodeValue = orig;
    }
    cur = walker.nextNode();
  }

  const allElements = root.querySelectorAll('[placeholder], [title], [aria-label]');
  allElements.forEach((el) => {
    if (el.closest('[data-no-translate="true"]')) return;
    const savedAttrs = originalAttrMap.get(el);
    if (!savedAttrs) return;
    for (const [attr, orig] of savedAttrs.entries()) {
      if (el.getAttribute(attr) !== orig) {
        el.setAttribute(attr, orig);
      }
    }
  });
}

function collectDomTargets(root: Element, langMap: Map<string, string>): {
  targets: DomTarget[];
  missingStrings: string[];
  appliedFromCacheCount: number;
} {
  const targets: DomTarget[] = [];
  const missingSet = new Set<string>();
  let appliedFromCacheCount = 0;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let cur = walker.nextNode();
  while (cur) {
    const t = cur as Text;
    const parent = t.parentElement;
    if (parent && !isSkippableElement(parent)) {
      const val = t.nodeValue ?? '';
      let originalRaw = originalTextMap.get(t);
      if (originalRaw === undefined) {
        originalRaw = val;
        originalTextMap.set(t, val);
      } else {
        // Check if React re-rendered a brand new English string into an existing Text node
        const cachedForOrig = langMap.get(originalRaw.trim());
        const expected = cachedForOrig ? applyWhitespaceWrapper(originalRaw, cachedForOrig) : originalRaw;
        if (val !== expected && val !== originalRaw) {
          originalRaw = val;
          originalTextMap.set(t, val);
        }
      }
      const core = originalRaw.trim();
      if (!shouldSkipTextString(core)) {
        const translated = langMap.get(core);
        if (translated) {
          const desired = applyWhitespaceWrapper(originalRaw, translated);
          if (t.nodeValue !== desired) {
            t.nodeValue = desired;
          }
          appliedFromCacheCount += 1;
        } else {
          targets.push({ kind: 'text', node: t, originalRaw, core });
          missingSet.add(core);
        }
      }
    }
    cur = walker.nextNode();
  }

  const attrList: ('placeholder' | 'title' | 'aria-label')[] = ['placeholder', 'title', 'aria-label'];
  const attrElements = root.querySelectorAll('[placeholder], [title], [aria-label]');
  attrElements.forEach((el) => {
    if (isSkippableElement(el)) return;
    let map = originalAttrMap.get(el);
    if (!map) {
      map = new Map<string, string>();
      originalAttrMap.set(el, map);
    }
    for (const attr of attrList) {
      const currentVal = el.getAttribute(attr);
      if (!currentVal) continue;
      let originalRaw = map.get(attr);
      if (originalRaw === undefined) {
        originalRaw = currentVal;
        map.set(attr, currentVal);
      } else {
        const cachedForOrig = langMap.get(originalRaw.trim());
        const expected = cachedForOrig ?? originalRaw;
        if (currentVal !== expected && currentVal !== originalRaw) {
          originalRaw = currentVal;
          map.set(attr, currentVal);
        }
      }
      const core = originalRaw.trim();
      if (!shouldSkipTextString(core)) {
        const translated = langMap.get(core);
        if (translated) {
          if (currentVal !== translated) {
            el.setAttribute(attr, translated);
          }
          appliedFromCacheCount += 1;
        } else {
          targets.push({ kind: 'attr', el, attr, originalRaw, core });
          missingSet.add(core);
        }
      }
    }
  });

  return { targets, missingStrings: Array.from(missingSet), appliedFromCacheCount };
}

function applyTranslationsToTargets(targets: DomTarget[], langMap: Map<string, string>) {
  for (const tgt of targets) {
    const tr = langMap.get(tgt.core);
    if (!tr) continue;
    if (tgt.kind === 'text') {
      const desired = applyWhitespaceWrapper(tgt.originalRaw, tr);
      if (tgt.node.isConnected && tgt.node.nodeValue !== desired) {
        tgt.node.nodeValue = desired;
      }
    } else if (tgt.el.isConnected) {
      if (tgt.el.getAttribute(tgt.attr) !== tr) {
        tgt.el.setAttribute(tgt.attr, tr);
      }
    }
  }
}

async function runTranslationPass(genId: number) {
  if (typeof document === 'undefined') return;
  if (translatingInFlight) {
    rerunAfterFlight = true;
    return;
  }
  const root = document.getElementById('root') || document.body;
  if (!root) return;

  const langCode = activeLangCode.toLowerCase();
  const langName = activeLangName;

  document.documentElement.lang = langCode;
  document.documentElement.dir = RTL_LANG_CODES.has(langCode) ? 'rtl' : 'ltr';

  if (langCode === 'en') {
    restoreAllToEnglish(root);
    emitStatus({
      state: 'idle',
      langCode: 'en',
      langName: 'English',
      pendingCount: 0,
      translatedCount: 0,
      failedCount: 0,
    });
    return;
  }

  translatingInFlight = true;
  let totalFailed = 0;
  let totalSucceeded = 0;
  let pendingTotal = 0;
  try {
    const langMap = getLangCache(langCode);
    const { targets, missingStrings, appliedFromCacheCount } = collectDomTargets(root, langMap);
    totalSucceeded = appliedFromCacheCount;
    pendingTotal = missingStrings.length;

    if (missingStrings.length === 0 || genId !== activeRunGeneration) {
      emitStatus({
        state: 'done',
        langCode,
        langName,
        pendingCount: 0,
        translatedCount: appliedFromCacheCount,
        failedCount: 0,
      });
      return;
    }

    emitStatus({
      state: 'translating',
      langCode,
      langName,
      pendingCount: missingStrings.length,
      translatedCount: appliedFromCacheCount,
      failedCount: 0,
    });

    const CHUNK_SIZE = 35;
    const chunks: string[][] = [];
    for (let i = 0; i < missingStrings.length; i += CHUNK_SIZE) {
      chunks.push(missingStrings.slice(i, i + CHUNK_SIZE));
    }

    const CONCURRENCY = 3;
    let cursor = 0;

    const worker = async () => {
      while (cursor < chunks.length) {
        if (genId !== activeRunGeneration) return;
        const myIdx = cursor;
        cursor += 1;
        const chunk = chunks[myIdx];
        try {
          const res = await fetch('/api/i18n/translate-batch', {
            method: 'POST',
            headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              texts: chunk,
              targetLanguageCode: langCode,
              targetLanguageName: langName,
            }),
          });
          if (!res.ok) {
            totalFailed += chunk.length;
            continue;
          }
          const data = (await res.json()) as {
            translations?: string[];
            failedIndices?: number[];
            fallback?: boolean;
          };
          if (genId !== activeRunGeneration) return;
          if (data.fallback) {
            totalFailed += chunk.length;
            continue;
          }
          const failedSet = new Set<number>(Array.isArray(data.failedIndices) ? data.failedIndices : []);
          if (Array.isArray(data.translations)) {
            let chunkSaved = 0;
            chunk.forEach((src, idx) => {
              if (failedSet.has(idx)) {
                totalFailed += 1;
                return;
              }
              const out = data.translations?.[idx];
              if (typeof out === 'string' && out.trim()) {
                langMap.set(src, out.trim());
                chunkSaved += 1;
                totalSucceeded += 1;
              } else {
                totalFailed += 1;
              }
            });
            if (chunkSaved > 0) {
              persistLangCache(langCode, langMap);
              applyTranslationsToTargets(targets, langMap);
            }
          }
          pendingTotal = Math.max(0, pendingTotal - chunk.length);
          emitStatus({
            state: 'translating',
            langCode,
            langName,
            pendingCount: pendingTotal,
            translatedCount: totalSucceeded,
            failedCount: totalFailed,
          });
        } catch {
          totalFailed += chunk.length;
        }
      }
    };

    const workerCount = Math.min(CONCURRENCY, chunks.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    if (genId === activeRunGeneration) {
      emitStatus({
        state: totalFailed > 0 ? 'partial' : 'done',
        langCode,
        langName,
        pendingCount: 0,
        translatedCount: totalSucceeded,
        failedCount: totalFailed,
      });
    }
  } finally {
    translatingInFlight = false;
    if (rerunAfterFlight && activeLangCode !== 'en') {
      rerunAfterFlight = false;
      const latestGen = activeRunGeneration;
      if (pendingTimer !== null) window.clearTimeout(pendingTimer);
      pendingTimer = window.setTimeout(() => {
        pendingTimer = null;
        void runTranslationPass(latestGen);
      }, 90);
    }
  }
}

export function clearCachedDomLanguage(langCode: string) {
  const code = (langCode || 'en').toLowerCase();
  perLangCache.delete(code);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(`${CACHE_PREFIX}${code}`);
    } catch {
      // Non-fatal
    }
  }
}

export function forceRetranslateDom(langCode: string, langName: string) {
  if (typeof window === 'undefined') return;
  const code = (langCode || 'en').toLowerCase();
  if (code !== 'en') {
    clearCachedDomLanguage(code);
  }
  activeRunGeneration += 1;
  const root = document.getElementById('root') || document.body;
  if (root) {
    restoreAllToEnglish(root);
  }
  scheduleDomTranslation(code, langName);
}

export function scheduleDomTranslation(langCode: string, langName: string) {
  if (typeof window === 'undefined') return;
  const normalized = (langCode || 'en').toLowerCase();
  const changedLang = normalized !== activeLangCode;
  activeLangCode = normalized;
  activeLangName = langName || 'English';

  if (changedLang) {
    activeRunGeneration += 1;
    // Restore original English text before translating to a new target language so translations never compound
    const root = document.getElementById('root') || document.body;
    if (root) {
      restoreAllToEnglish(root);
    }
  }

  if (translatingInFlight) {
    rerunAfterFlight = true;
  }

  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer);
  }
  const genId = activeRunGeneration;
  pendingTimer = window.setTimeout(() => {
    pendingTimer = null;
    void runTranslationPass(genId);
  }, changedLang ? 50 : 140);

  if (!activeObserver && normalized !== 'en') {
    const root = document.getElementById('root') || document.body;
    if (root && typeof MutationObserver !== 'undefined') {
      activeObserver = new MutationObserver(() => {
        if (activeLangCode === 'en') return;
        if (translatingInFlight) {
          rerunAfterFlight = true;
          return;
        }
        if (pendingTimer !== null) window.clearTimeout(pendingTimer);
        const currentGen = activeRunGeneration;
        pendingTimer = window.setTimeout(() => {
          pendingTimer = null;
          void runTranslationPass(currentGen);
        }, 200);
      });
      activeObserver.observe(root, {
        childList: true,
        subtree: true,
      });
    }
  } else if (activeObserver && normalized === 'en') {
    activeObserver.disconnect();
    activeObserver = null;
  }
}
