let inMemoryOperatorToken: string | null = null;
let inMemoryAccountToken: string | null = null;
let inMemoryBoardAuthToken: string | null = null;

export function setInMemoryOperatorToken(token: string | null): void {
  inMemoryOperatorToken = token && token.trim() ? token.trim() : null;
}

export function getInMemoryOperatorToken(): string | null {
  return inMemoryOperatorToken;
}

export function setInMemoryAccountToken(token: string | null): void {
  inMemoryAccountToken = token && token.trim() ? token.trim() : null;
}

export function getInMemoryAccountToken(): string | null {
  return inMemoryAccountToken;
}

export function setInMemoryBoardAuthToken(token: string | null): void {
  inMemoryBoardAuthToken = token && token.trim() ? token.trim() : null;
}

export function getInMemoryBoardAuthToken(): string | null {
  return inMemoryBoardAuthToken;
}

let inMemoryWalletClientRef: string | null = null;

function resolveClientRefHeader(): string | null {
  if (typeof window === 'undefined') return null;
  const key = 'smartforx_wallet_client_ref_v1';
  let existing: string | null = inMemoryWalletClientRef;
  try {
    const stored = window.localStorage.getItem(key);
    if (stored) existing = stored;
  } catch {
    // Restricted storage environment — use in-memory fallback
  }
  if (!existing || !/^[A-Za-z0-9_-]{8,48}$/.test(existing)) {
    const rand =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 18)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    existing = `WLT_${rand}`.toUpperCase();
    try {
      window.localStorage.setItem(key, existing);
    } catch {
      // Ignore quota/security errors in restricted environments
    }
  }
  inMemoryWalletClientRef = existing;
  return existing;
}

export function getOperatorHeaders(base: Record<string, string> = {}): Record<string, string> {
  const next: Record<string, string> = { ...base };
  if (inMemoryOperatorToken && !next['X-Operator-Token'] && !next['x-operator-token']) {
    next['X-Operator-Token'] = inMemoryOperatorToken;
  }
  if (inMemoryAccountToken && !next['X-Account-Token'] && !next['x-account-token']) {
    next['X-Account-Token'] = inMemoryAccountToken;
  }
  if (inMemoryBoardAuthToken && !next.Authorization && !next.authorization) {
    next.Authorization = `Bearer ${inMemoryBoardAuthToken}`;
  }
  if (!next['X-Wallet-Client-Id'] && !next['x-wallet-client-id']) {
    const clientRef = resolveClientRefHeader();
    if (clientRef) next['X-Wallet-Client-Id'] = clientRef;
  }
  return next;
}
