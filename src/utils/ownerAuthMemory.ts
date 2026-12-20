import { useEffect, useState } from 'react';
import { getOperatorHeaders, setInMemoryBoardAuthToken } from './operatorHeaders';

let inMemoryBoardToken: string | null = null;
let inMemoryFpPermissionToken: string | null = null;
let inMemoryFpPermissionExpiresAt: number | null = null;
const authListeners = new Set<(authenticated: boolean) => void>();

export function setInMemoryBoardToken(token: string | null): void {
  inMemoryBoardToken = token && token.trim() ? token.trim() : null;
  setInMemoryBoardAuthToken(inMemoryBoardToken);
  if (!inMemoryBoardToken) {
    inMemoryFpPermissionToken = null;
    inMemoryFpPermissionExpiresAt = null;
  }
  const active = Boolean(inMemoryBoardToken);
  authListeners.forEach((listener) => {
    try {
      listener(active);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function setInMemoryFpPermission(token: string | null, expiresAt?: number | null): void {
  inMemoryFpPermissionToken = token && token.trim() ? token.trim() : null;
  inMemoryFpPermissionExpiresAt = inMemoryFpPermissionToken
    ? typeof expiresAt === 'number'
      ? expiresAt
      : Date.now() + 15 * 60 * 1000
    : null;
}

export function getInMemoryFpPermission(): { token: string | null; expiresAt: number | null } {
  if (
    inMemoryFpPermissionToken &&
    inMemoryFpPermissionExpiresAt &&
    inMemoryFpPermissionExpiresAt <= Date.now()
  ) {
    inMemoryFpPermissionToken = null;
    inMemoryFpPermissionExpiresAt = null;
  }
  return {
    token: inMemoryFpPermissionToken,
    expiresAt: inMemoryFpPermissionExpiresAt,
  };
}

export function getInMemoryBoardToken(): string | null {
  return inMemoryBoardToken;
}

export function isOwnerTokenActive(): boolean {
  return Boolean(inMemoryBoardToken);
}

export function useOwnerAuthStatus(): boolean {
  const [authenticated, setAuthenticated] = useState<boolean>(() => Boolean(inMemoryBoardToken));

  useEffect(() => {
    setAuthenticated(Boolean(inMemoryBoardToken));
    const listener = (active: boolean) => setAuthenticated(active);
    authListeners.add(listener);
    return () => {
      authListeners.delete(listener);
    };
  }, []);

  return authenticated;
}

export function emitPrivateLockNotice(actionLabel: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('smartforx:private-lock-notice', {
      detail: {
        message: `Private Owner Only — "${actionLabel}" is locked inside Private Owner Live Activity. Sign in as Owner to unlock downloads and copies.`,
      },
    }),
  );
}

export function inferCurrentSourceRoute(): string {
  if (typeof window === 'undefined') return 'activity';
  const hash = window.location.hash.replace('#', '').trim();
  if (!hash) return 'overview';
  if (hash.startsWith('market/')) return 'market-mall';
  if (hash.startsWith('omni-core/')) return 'omni-core';
  return hash.slice(0, 50);
}

export async function archivePrivateVaultArtifact(params: {
  kind: 'download' | 'copy' | 'link';
  title: string;
  format: string;
  content: string;
  sourceRoute?: string;
  filename?: string;
  mimeType?: string;
  sizeBytes?: number;
  redactedSecret?: boolean;
}): Promise<void> {
  const token = inMemoryBoardToken;
  if (!token) return;
  try {
    await fetch('/api/owner/vault-artifacts', {
      method: 'POST',
      headers: getOperatorHeaders({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      }),
      body: JSON.stringify({
        kind: params.kind,
        title: params.title,
        format: params.format,
        sourceRoute: params.sourceRoute || inferCurrentSourceRoute(),
        filename: params.filename,
        mimeType: params.mimeType,
        sizeBytes: params.sizeBytes,
        redactedSecret: Boolean(params.redactedSecret),
        content: params.redactedSecret ? '' : params.content.slice(0, 320_000),
      }),
    });
  } catch {
    // Non-fatal while offline
  }
}
