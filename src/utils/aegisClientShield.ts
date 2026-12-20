export interface AegisChallengeEnvelope {
  challengeId: string;
  difficultyBits: number;
  seedHex: string;
  expiresAt: number;
  keySlotId: string;
  contextHash: string;
  algorithm: 'SHA-256';
}

export interface AegisSolveResult {
  challengeId: string;
  powNonce: string;
  attempts: number;
  elapsedMs: number;
  digestHex: string;
  difficultyBits: number;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function countLeadingZeroBits(bytes: Uint8Array): number {
  let zeros = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    const byte = bytes[i];
    if (byte === 0) {
      zeros += 8;
      continue;
    }
    for (let bit = 7; bit >= 0; bit -= 1) {
      if ((byte & (1 << bit)) === 0) {
        zeros += 1;
      } else {
        return zeros;
      }
    }
  }
  return zeros;
}

export async function computeBodySha256Hex(body: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return '';
  const encoded = new TextEncoder().encode(body);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}

export async function solveAegisChallenge(
  challenge: AegisChallengeEnvelope,
  binding?: { method?: string; path?: string; bodyHash?: string },
): Promise<AegisSolveResult> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Browser Web Crypto API is required for cryptographic challenge verification.');
  }
  const encoder = new TextEncoder();
  const method = (binding?.method || 'POST').toUpperCase().slice(0, 10);
  const path = (binding?.path || '/api/security/aegis/verify-proof').slice(0, 120);
  const bodyHash = (binding?.bodyHash || '').slice(0, 64);

  const startedAt = performance.now();
  let counter = 0;
  const maxAttempts = Math.min(2_000_000, Math.pow(2, challenge.difficultyBits + 6));
  const saltPrefix = Math.floor(Math.random() * 1_000_000).toString(36);

  while (counter < maxAttempts) {
    const powNonce = `${saltPrefix}_${counter.toString(36)}`;
    const preimage = `${challenge.seedHex}:${challenge.challengeId}:${powNonce}:${method}:${path}:${bodyHash}`;
    const digestBuf = await crypto.subtle.digest('SHA-256', encoder.encode(preimage));
    const digestBytes = new Uint8Array(digestBuf);
    if (countLeadingZeroBits(digestBytes) >= challenge.difficultyBits) {
      return {
        challengeId: challenge.challengeId,
        powNonce,
        attempts: counter + 1,
        elapsedMs: Math.max(1, Math.round(performance.now() - startedAt)),
        digestHex: bytesToHex(digestBytes),
        difficultyBits: challenge.difficultyBits,
      };
    }
    counter += 1;
    // Yield cooperatively every 128 iterations so UI animations remain silky smooth
    if (counter % 128 === 0) {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
    }
  }

  throw new Error('Challenge exceeded safe local computation budget.');
}

/**
 * Passive runtime integrity monitor:
 * Detects prototype pollution or monkey-patching of critical security APIs
 * (fetch, crypto.subtle.digest, Object.defineProperty) without breaking preview iframes.
 */
export function startRuntimeIntegrityMonitor(
  onViolation: (vector: string, detail: string) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};

  const baselineFetch = window.fetch;
  const baselineDefineProp = Object.defineProperty;
  const baselineDigest =
    typeof crypto !== 'undefined' && crypto.subtle ? crypto.subtle.digest : null;
  const baselineObjProtoKeys = new Set(Object.getOwnPropertyNames(Object.prototype));
  const baselineArrProtoKeys = new Set(Object.getOwnPropertyNames(Array.prototype));
  let reported = new Set<string>();

  const emitOnce = (code: string, vector: string, detail: string) => {
    if (reported.has(code)) return;
    reported.add(code);
    onViolation(vector, detail);
  };

  const inspect = () => {
    try {
      if (window.fetch !== baselineFetch) {
        emitOnce('fetch-hook', 'Runtime API Hook Detected', 'window.fetch reference was altered after page bootstrap.');
      }
      if (Object.defineProperty !== baselineDefineProp) {
        emitOnce(
          'defprop-hook',
          'Runtime Property Hook Detected',
          'Object.defineProperty reference was replaced unexpectedly.',
        );
      }
      if (baselineDigest && crypto?.subtle && crypto.subtle.digest !== baselineDigest) {
        emitOnce(
          'crypto-hook',
          'Web Crypto Hook Detected',
          'crypto.subtle.digest was intercepted or replaced at runtime.',
        );
      }

      const currentObjKeys = Object.getOwnPropertyNames(Object.prototype);
      for (const k of currentObjKeys) {
        if (!baselineObjProtoKeys.has(k) && (k === 'polluted' || k === 'isAdmin' || k === '__isOwner' || k === 'toJSON')) {
          emitOnce(
            `obj-proto-${k}`,
            'Client Prototype Pollution Attempt',
            `Unexpected property "${k}" injected onto Object.prototype.`,
          );
        }
      }

      const currentArrKeys = Object.getOwnPropertyNames(Array.prototype);
      for (const k of currentArrKeys) {
        if (!baselineArrProtoKeys.has(k) && (k === 'isAdmin' || k === '__isOwner')) {
          emitOnce(
            `arr-proto-${k}`,
            'Client Array Prototype Tampering',
            `Unexpected property "${k}" injected onto Array.prototype.`,
          );
        }
      }
    } catch {
      // Never disrupt normal browsing
    }
  };

  const intervalId = window.setInterval(inspect, 8000);
  // Reset de-dupe table periodically so persistent tampering re-alerts
  const resetId = window.setInterval(() => {
    reported = new Set<string>();
  }, 60_000);

  return () => {
    window.clearInterval(intervalId);
    window.clearInterval(resetId);
  };
}
