import crypto from 'node:crypto';

export type AegisSubkeyDomain =
  | 'receiptSigning'
  | 'challengeVault'
  | 'phantomCanary'
  | 'merkleAnchor'
  | 'replayFilter';

export interface AegisKeySlot {
  slotId: string;
  epoch: number;
  createdAt: number;
  expiresAt: number;
  subkeys: Record<AegisSubkeyDomain, Buffer>;
}

export interface AegisChallengeEnvelope {
  challengeId: string;
  difficultyBits: number;
  seedHex: string;
  expiresAt: number;
  keySlotId: string;
  contextHash: string;
  algorithm: 'SHA-256';
}

export interface AegisProofSubmission {
  challengeId: string;
  powNonce: string;
  method?: string;
  path?: string;
  bodyHash?: string;
}

export interface AegisMerkleEvent {
  seq: number;
  id: string;
  type:
    | 'key_rotation'
    | 'challenge_issued'
    | 'proof_verified'
    | 'proof_rejected'
    | 'canary_decoy_hit'
    | 'canary_token_reuse'
    | 'tarpit_engaged'
    | 'risk_quarantine'
    | 'self_test';
  severity: 'info' | 'medium' | 'high' | 'critical';
  maskedSource: string;
  summary: string;
  timestamp: string;
  sha256Leaf: string;
  sha3Leaf: string;
  prevRoot: string;
  entryRoot: string;
  hmacSeal: string;
  keySlotId: string;
}

export interface AegisRiskRecord {
  score: number;
  lastUpdated: number;
  strikes: number;
  tarpitsTriggered: number;
  canaryHits: number;
  lastReason: string;
  lastSeenPath: string;
  quarantinedUntil: number;
}

export interface AegisDecoyHitResult {
  decoyRoute: string;
  canaryToken: string;
  tarpitDelayMs: number;
  poisonedBody: Record<string, unknown>;
  riskScore: number;
  quarantinedNow: boolean;
}

const KEY_ROTATION_INTERVAL_MS = 15 * 60 * 1000; // 15 min moving-target rotation
const CHALLENGE_TTL_MS = 2 * 60 * 1000; // 2 min short-lived PoW challenges
const MAX_ACTIVE_CHALLENGES = 1000;
const MAX_USED_NONCES = 4000;
const MAX_RISK_RECORDS = 2000;
const MAX_MERKLE_EVENTS = 250;
const MAX_CANARY_TOKENS = 600;
const RISK_DECAY_PER_MINUTE = 2.5;

const DECOY_ROUTE_SET = new Set<string>([
  '/.env',
  '/.env.local',
  '/.env.production',
  '/.git/config',
  '/.git/head',
  '/wp-login.php',
  '/wp-admin',
  '/wp-admin/admin-ajax.php',
  '/phpmyadmin',
  '/pma',
  '/api/internal/v2/vault-keys',
  '/api/debug/heap-snapshot',
  '/api/admin/master-dump',
  '/api/graphql/internal',
  '/api/v1/secrets/export',
]);

function deriveSubkeys(masterKey: Buffer, slotId: string): Record<AegisSubkeyDomain, Buffer> {
  const salt = Buffer.from(`smartforx-aegis-v2:${slotId}`, 'utf8');
  const derive = (domain: AegisSubkeyDomain): Buffer =>
    Buffer.from(
      crypto.hkdfSync(
        'sha256',
        masterKey,
        salt,
        Buffer.from(`aegis-domain:${domain}`, 'utf8'),
        32,
      ),
    );
  return {
    receiptSigning: derive('receiptSigning'),
    challengeVault: derive('challengeVault'),
    phantomCanary: derive('phantomCanary'),
    merkleAnchor: derive('merkleAnchor'),
    replayFilter: derive('replayFilter'),
  };
}

function sha256Hex(input: string | Buffer): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function sha3Hex(input: string | Buffer): string {
  return crypto.createHash('sha3-256').update(input).digest('hex');
}

function countLeadingZeroBits(buf: Buffer): number {
  let zeros = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const byte = buf[i];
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

function maskIpKey(ip: string): string {
  if (!ip) return 'unknown';
  if (ip.includes(':')) {
    const parts = ip.split(':').filter(Boolean);
    return `${parts.slice(0, 3).join(':')}:*`;
  }
  const parts = ip.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.${parts[2]}.*`;
  }
  return ip.slice(0, 10) + '*';
}

class AegisDefenseCore {
  private readonly masterSeed: Buffer;
  private activeSlot: AegisKeySlot;
  private previousSlot: AegisKeySlot | null = null;
  private rotationEpoch = 1;
  private rotationTimer: NodeJS.Timeout;

  private readonly challengeVault = new Map<
    string,
    { encryptedPayload: string; expiresAt: number; keySlotId: string }
  >();
  private readonly usedNonceHashes = new Map<string, number>();
  private readonly riskTable = new Map<string, AegisRiskRecord>();
  private readonly issuedCanaries = new Map<
    string,
    { route: string; issuedAt: number; maskedSource: string; hits: number }
  >();
  private readonly merkleEvents: AegisMerkleEvent[] = [];
  private merkleSeq = 0;
  private currentMerkleRoot = sha3Hex('SMARTFORX-AEGIS-GENESIS-ANCHOR-V2');

  private totalChallengesIssued = 0;
  private totalProofsVerified = 0;
  private totalProofsRejected = 0;
  private totalDecoyHits = 0;
  private totalCanaryReuses = 0;
  private totalTarpitsEngaged = 0;
  private totalSelfTestsPassed = 0;

  constructor(envSeed?: string) {
    // Combine env secret (when configured) with CSPRNG entropy so keys remain server-only & unpredictable
    const baseMaterial = envSeed && envSeed.trim().length >= 16
      ? crypto.createHash('sha512').update(envSeed.trim()).digest()
      : crypto.randomBytes(64);
    this.masterSeed = Buffer.concat([baseMaterial, crypto.randomBytes(32)]);
    this.activeSlot = this.createNextKeySlot();
    this.appendMerkleEvent({
      type: 'key_rotation',
      severity: 'info',
      maskedSource: 'aegis-boot',
      summary: `Aegis Lattice Core initialized · Moving-target slot ${this.activeSlot.slotId} (Epoch #${this.rotationEpoch})`,
    });

    this.rotationTimer = setInterval(() => {
      this.rotateKeyRing('Scheduled 15m moving-target key rotation');
    }, KEY_ROTATION_INTERVAL_MS);
    this.rotationTimer.unref?.();
  }

  private createNextKeySlot(): AegisKeySlot {
    const now = Date.now();
    const slotId = `slot-${this.rotationEpoch.toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
    const slotEntropy = crypto
      .createHmac('sha512', this.masterSeed)
      .update(`${slotId}:${now}:${crypto.randomBytes(16).toString('hex')}`)
      .digest()
      .subarray(0, 32);
    return {
      slotId,
      epoch: this.rotationEpoch,
      createdAt: now,
      expiresAt: now + KEY_ROTATION_INTERVAL_MS,
      subkeys: deriveSubkeys(slotEntropy, slotId),
    };
  }

  private findSlot(slotId: string): AegisKeySlot | null {
    if (this.activeSlot.slotId === slotId) return this.activeSlot;
    if (this.previousSlot && this.previousSlot.slotId === slotId) return this.previousSlot;
    return null;
  }

  private sweepExpiredState(): void {
    const now = Date.now();
    for (const [id, rec] of this.challengeVault) {
      if (rec.expiresAt <= now) this.challengeVault.delete(id);
    }
    for (const [hash, exp] of this.usedNonceHashes) {
      if (exp <= now) this.usedNonceHashes.delete(hash);
    }
    if (this.riskTable.size > MAX_RISK_RECORDS) {
      const entries = Array.from(this.riskTable.entries()).sort((a, b) => a[1].lastUpdated - b[1].lastUpdated);
      const trim = entries.length - MAX_RISK_RECORDS;
      for (let i = 0; i < trim; i += 1) {
        this.riskTable.delete(entries[i][0]);
      }
    }
  }

  public rotateKeyRing(reason: string): {
    slotId: string;
    epoch: number;
    expiresAt: number;
    merkleRoot: string;
  } {
    this.previousSlot = this.activeSlot;
    this.rotationEpoch += 1;
    this.activeSlot = this.createNextKeySlot();
    this.sweepExpiredState();
    const evt = this.appendMerkleEvent({
      type: 'key_rotation',
      severity: 'info',
      maskedSource: 'aegis-core',
      summary: `${reason} · Active slot ${this.activeSlot.slotId} (Epoch #${this.rotationEpoch})`,
    });
    return {
      slotId: this.activeSlot.slotId,
      epoch: this.rotationEpoch,
      expiresAt: this.activeSlot.expiresAt,
      merkleRoot: evt.entryRoot,
    };
  }

  public sealSensitiveEnvelope(
    plaintext: string,
    aadContext: string,
    domain: AegisSubkeyDomain = 'challengeVault',
  ): { keySlotId: string; ivHex: string; tagHex: string; ciphertextHex: string } {
    const slot = this.activeSlot;
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', slot.subkeys[domain], iv);
    cipher.setAAD(Buffer.from(`${slot.slotId}:${aadContext}`, 'utf8'));
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return {
      keySlotId: slot.slotId,
      ivHex: iv.toString('hex'),
      tagHex: tag.toString('hex'),
      ciphertextHex: encrypted.toString('hex'),
    };
  }

  public openSensitiveEnvelope(
    envelope: { keySlotId: string; ivHex: string; tagHex: string; ciphertextHex: string },
    aadContext: string,
    domain: AegisSubkeyDomain = 'challengeVault',
  ): string | null {
    const slot = this.findSlot(envelope.keySlotId);
    if (!slot) return null;
    try {
      const iv = Buffer.from(envelope.ivHex, 'hex');
      const tag = Buffer.from(envelope.tagHex, 'hex');
      const ciphertext = Buffer.from(envelope.ciphertextHex, 'hex');
      if (iv.length !== 12 || tag.length !== 16) return null;
      const decipher = crypto.createDecipheriv('aes-256-gcm', slot.subkeys[domain], iv);
      decipher.setAAD(Buffer.from(`${slot.slotId}:${aadContext}`, 'utf8'));
      decipher.setAuthTag(tag);
      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      return decrypted.toString('utf8');
    } catch {
      return null;
    }
  }

  public dualSignPayload(data: string): {
    keySlotId: string;
    hmacSha256: string;
    sha3Digest: string;
  } {
    const slot = this.activeSlot;
    const hmacSha256 = crypto
      .createHmac('sha256', slot.subkeys.receiptSigning)
      .update(`${slot.slotId}:${data}`)
      .digest('hex');
    const sha3Digest = sha3Hex(`${slot.slotId}:${hmacSha256}:${data}`);
    return {
      keySlotId: slot.slotId,
      hmacSha256,
      sha3Digest,
    };
  }

  public computeClientContextHash(ip: string, userAgent: string): string {
    const masked = maskIpKey(ip);
    const uaDigest = sha256Hex((userAgent || 'none').slice(0, 180)).slice(0, 24);
    return crypto
      .createHmac('sha256', this.activeSlot.subkeys.replayFilter)
      .update(`${masked}|${uaDigest}`)
      .digest('hex')
      .slice(0, 32);
  }

  private computeRiskKey(ip: string): string {
    return crypto
      .createHmac('sha256', this.masterSeed.subarray(0, 32))
      .update(`risk:${ip || 'unknown'}`)
      .digest('hex')
      .slice(0, 24);
  }

  public getRiskScore(ip: string): number {
    const key = this.computeRiskKey(ip);
    const rec = this.riskTable.get(key);
    if (!rec) return 0;
    const now = Date.now();
    const minutesElapsed = Math.max(0, (now - rec.lastUpdated) / 60_000);
    const decayed = Math.max(0, rec.score - minutesElapsed * RISK_DECAY_PER_MINUTE);
    rec.score = decayed;
    rec.lastUpdated = now;
    if (decayed <= 0 && rec.quarantinedUntil <= now) {
      this.riskTable.delete(key);
      return 0;
    }
    return Math.round(decayed * 10) / 10;
  }

  public recordRiskSignal(
    ip: string,
    delta: number,
    reason: string,
    reqPath: string,
    opts?: { isCanary?: boolean },
  ): { score: number; tarpitDelayMs: number; quarantinedNow: boolean } {
    const key = this.computeRiskKey(ip);
    const now = Date.now();
    const current = this.getRiskScore(ip);
    const nextScore = Math.min(100, Math.round((current + delta) * 10) / 10);
    const existing = this.riskTable.get(key);
    const alreadyQuarantined = Boolean(existing && existing.quarantinedUntil > now);
    const quarantinedNow = !alreadyQuarantined && nextScore >= 85;
    const quarantinedUntil =
      quarantinedNow
        ? now + 30 * 60 * 1000
        : existing && existing.quarantinedUntil > now
          ? existing.quarantinedUntil
          : 0;

    let tarpitDelayMs = 0;
    if (nextScore >= 55 && nextScore < 85) {
      tarpitDelayMs = Math.min(1400, 320 + Math.round((nextScore - 55) * 32));
      this.totalTarpitsEngaged += 1;
    } else if (nextScore >= 85) {
      tarpitDelayMs = 950;
    }

    this.riskTable.set(key, {
      score: nextScore,
      lastUpdated: now,
      strikes: (existing?.strikes || 0) + 1,
      tarpitsTriggered: (existing?.tarpitsTriggered || 0) + (tarpitDelayMs > 0 ? 1 : 0),
      canaryHits: (existing?.canaryHits || 0) + (opts?.isCanary ? 1 : 0),
      lastReason: reason.slice(0, 140),
      lastSeenPath: reqPath.slice(0, 120),
      quarantinedUntil,
    });

    if (quarantinedNow) {
      this.appendMerkleEvent({
        type: 'risk_quarantine',
        severity: 'critical',
        maskedSource: maskIpKey(ip),
        summary: `Risk score hit ${nextScore}/100 (${reason}) on ${reqPath} — 30m sinkhole engaged`,
      });
    } else if (tarpitDelayMs > 0 && (existing?.strikes || 0) % 2 === 0) {
      this.appendMerkleEvent({
        type: 'tarpit_engaged',
        severity: 'high',
        maskedSource: maskIpKey(ip),
        summary: `Adaptive tarpit (${tarpitDelayMs}ms) engaged at risk ${nextScore}/100 on ${reqPath}`,
      });
    }

    return { score: nextScore, tarpitDelayMs, quarantinedNow };
  }

  public getAdaptiveDifficulty(ip: string): number {
    const score = this.getRiskScore(ip);
    if (score >= 70) return 16;
    if (score >= 45) return 14;
    if (score >= 20) return 12;
    return 10; // ~1ms for clean browsers, still blocks dumb HTTP loops at scale
  }

  public issueChallenge(ip: string, userAgent: string): AegisChallengeEnvelope {
    this.sweepExpiredState();
    if (this.challengeVault.size >= MAX_ACTIVE_CHALLENGES) {
      const oldestKey = this.challengeVault.keys().next().value;
      if (oldestKey) this.challengeVault.delete(oldestKey);
    }

    const challengeId = `agx-${crypto.randomBytes(12).toString('hex')}`;
    const difficultyBits = this.getAdaptiveDifficulty(ip);
    const seedHex = crypto.randomBytes(24).toString('hex');
    const contextHash = this.computeClientContextHash(ip, userAgent);
    const expiresAt = Date.now() + CHALLENGE_TTL_MS;

    const secretState = JSON.stringify({
      challengeId,
      difficultyBits,
      seedHex,
      contextHash,
      expiresAt,
      maskedSource: maskIpKey(ip),
    });

    const sealed = this.sealSensitiveEnvelope(secretState, `pow:${challengeId}`, 'challengeVault');
    this.challengeVault.set(challengeId, {
      encryptedPayload: JSON.stringify(sealed),
      expiresAt,
      keySlotId: sealed.keySlotId,
    });
    this.totalChallengesIssued += 1;

    return {
      challengeId,
      difficultyBits,
      seedHex,
      expiresAt,
      keySlotId: sealed.keySlotId,
      contextHash,
      algorithm: 'SHA-256',
    };
  }

  public verifyProof(
    submission: AegisProofSubmission,
    ip: string,
    userAgent: string,
  ): {
    valid: boolean;
    reason?: string;
    difficultyBits?: number;
    digestHex?: string;
    receipt?: { keySlotId: string; hmacSha256: string; sha3Digest: string };
    merkleRoot?: string;
  } {
    this.sweepExpiredState();
    const challengeId = typeof submission?.challengeId === 'string' ? submission.challengeId.trim() : '';
    const powNonce = typeof submission?.powNonce === 'string' ? submission.powNonce.trim() : '';
    if (!/^agx-[a-f0-9]{24}$/.test(challengeId) || !/^[A-Za-z0-9_-]{1,64}$/.test(powNonce)) {
      this.totalProofsRejected += 1;
      return { valid: false, reason: 'Malformed proof envelope.' };
    }

    const vaultEntry = this.challengeVault.get(challengeId);
    // Delete immediately (strict single-use semantics against replay)
    this.challengeVault.delete(challengeId);

    if (!vaultEntry || vaultEntry.expiresAt <= Date.now()) {
      this.totalProofsRejected += 1;
      this.recordRiskSignal(ip, 15, 'Expired or replayed cryptographic challenge', '/api/security/aegis/verify-proof');
      return { valid: false, reason: 'Challenge expired, unknown, or already consumed.' };
    }

    let decrypted: string | null = null;
    try {
      const sealed = JSON.parse(vaultEntry.encryptedPayload) as {
        keySlotId: string;
        ivHex: string;
        tagHex: string;
        ciphertextHex: string;
      };
      decrypted = this.openSensitiveEnvelope(sealed, `pow:${challengeId}`, 'challengeVault');
    } catch {
      decrypted = null;
    }

    if (!decrypted) {
      this.totalProofsRejected += 1;
      return { valid: false, reason: 'Challenge envelope authentication failed.' };
    }

    const state = JSON.parse(decrypted) as {
      challengeId: string;
      difficultyBits: number;
      seedHex: string;
      contextHash: string;
      expiresAt: number;
    };

    const replayKey = crypto
      .createHmac('sha256', this.activeSlot.subkeys.replayFilter)
      .update(`${challengeId}:${powNonce}`)
      .digest('hex');
    if (this.usedNonceHashes.has(replayKey)) {
      this.totalProofsRejected += 1;
      this.recordRiskSignal(ip, 45, 'Replay proof nonce detected', '/api/security/aegis/verify-proof');
      return { valid: false, reason: 'Proof nonce already used.' };
    }

    const expectedContext = this.computeClientContextHash(ip, userAgent);
    const slotMatch = this.findSlot(vaultEntry.keySlotId);
    // Verify context binding using active or previous slot hash to survive rotation boundaries
    let contextOk = false;
    if (expectedContext.length === state.contextHash.length) {
      contextOk = crypto.timingSafeEqual(
        Buffer.from(expectedContext, 'utf8'),
        Buffer.from(state.contextHash, 'utf8'),
      );
    }
    if (!contextOk && slotMatch) {
      const prevCtx = crypto
        .createHmac('sha256', slotMatch.subkeys.replayFilter)
        .update(`${maskIpKey(ip)}|${sha256Hex((userAgent || 'none').slice(0, 180)).slice(0, 24)}`)
        .digest('hex')
        .slice(0, 32);
      if (prevCtx.length === state.contextHash.length) {
        contextOk = crypto.timingSafeEqual(
          Buffer.from(prevCtx, 'utf8'),
          Buffer.from(state.contextHash, 'utf8'),
        );
      }
    }

    if (!contextOk) {
      this.totalProofsRejected += 1;
      this.recordRiskSignal(ip, 35, 'Client context mismatch on PoW proof', '/api/security/aegis/verify-proof');
      return { valid: false, reason: 'Challenge bound to a different client context.' };
    }

    const bindingMethod = typeof submission.method === 'string' ? submission.method.toUpperCase().slice(0, 10) : 'POST';
    const bindingPath = typeof submission.path === 'string' ? submission.path.slice(0, 120) : '/api/security/aegis/verify-proof';
    const bindingBody = typeof submission.bodyHash === 'string' ? submission.bodyHash.slice(0, 64) : '';

    const preimage = `${state.seedHex}:${state.challengeId}:${powNonce}:${bindingMethod}:${bindingPath}:${bindingBody}`;
    const digest = crypto.createHash('sha256').update(preimage).digest();
    const zeroBits = countLeadingZeroBits(digest);

    if (zeroBits < state.difficultyBits) {
      this.totalProofsRejected += 1;
      this.recordRiskSignal(ip, 20, `Insufficient PoW work (${zeroBits}/${state.difficultyBits} bits)`, bindingPath);
      return { valid: false, reason: `Proof did not satisfy ${state.difficultyBits}-bit target.` };
    }

    if (this.usedNonceHashes.size >= MAX_USED_NONCES) {
      const oldest = this.usedNonceHashes.keys().next().value;
      if (oldest) this.usedNonceHashes.delete(oldest);
    }
    this.usedNonceHashes.set(replayKey, Date.now() + CHALLENGE_TTL_MS * 2);
    this.totalProofsVerified += 1;

    const digestHex = digest.toString('hex');
    const receipt = this.dualSignPayload(`${challengeId}:${digestHex}:${state.difficultyBits}`);
    const evt = this.appendMerkleEvent({
      type: 'proof_verified',
      severity: 'info',
      maskedSource: maskIpKey(ip),
      summary: `PoW proof verified (${state.difficultyBits} bits, actual ${zeroBits} zero bits) · ${challengeId}`,
    });

    return {
      valid: true,
      difficultyBits: state.difficultyBits,
      digestHex,
      receipt,
      merkleRoot: evt.entryRoot,
    };
  }

  public isDecoyRoute(rawPath: string): boolean {
    const clean = (rawPath || '').split('?')[0].toLowerCase().replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/';
    return DECOY_ROUTE_SET.has(clean);
  }

  public triggerDecoyTrap(rawPath: string, ip: string): AegisDecoyHitResult {
    const cleanPath = (rawPath || '').split('?')[0].toLowerCase().replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/';
    const maskedSource = maskIpKey(ip);
    const tokenBody = crypto
      .createHmac('sha256', this.activeSlot.subkeys.phantomCanary)
      .update(`${cleanPath}:${maskedSource}:${Date.now()}:${crypto.randomBytes(6).toString('hex')}`)
      .digest('hex')
      .slice(0, 28);
    const canaryToken = `sfx_cnry_${tokenBody}`;

    if (this.issuedCanaries.size >= MAX_CANARY_TOKENS) {
      const oldest = this.issuedCanaries.keys().next().value;
      if (oldest) this.issuedCanaries.delete(oldest);
    }
    this.issuedCanaries.set(canaryToken, {
      route: cleanPath,
      issuedAt: Date.now(),
      maskedSource,
      hits: 1,
    });
    this.totalDecoyHits += 1;

    const risk = this.recordRiskSignal(ip, 90, `Deception labyrinth decoy triggered (${cleanPath})`, cleanPath, {
      isCanary: true,
    });

    this.appendMerkleEvent({
      type: 'canary_decoy_hit',
      severity: 'critical',
      maskedSource,
      summary: `Decoy trap ${cleanPath} tripped — poisoned canary ${canaryToken.slice(0, 18)}… issued (risk ${risk.score}/100)`,
    });

    // Realistic synthetic decoy payload (zero real credentials, clearly traceable canary)
    const poisonedBody: Record<string, unknown> = {
      status: 'sync_pending',
      cluster: 'edge-archive-ro-09',
      traceId: canaryToken,
      notice: 'Rotating archive snapshot requires hardware quorum attestation.',
      nextCheck: new Date(Date.now() + 86_400_000).toISOString(),
    };

    return {
      decoyRoute: cleanPath,
      canaryToken,
      tarpitDelayMs: risk.tarpitDelayMs || 900,
      poisonedBody,
      riskScore: risk.score,
      quarantinedNow: risk.quarantinedNow,
    };
  }

  public detectCanaryReuse(rawSerialized: string, ip: string, reqPath: string): string | null {
    if (!rawSerialized || !rawSerialized.includes('sfx_cnry_')) return null;
    const matches = rawSerialized.match(/sfx_cnry_[a-f0-9]{28}/g);
    if (!matches) return null;
    for (const token of matches) {
      const rec = this.issuedCanaries.get(token);
      if (rec) {
        rec.hits += 1;
        this.totalCanaryReuses += 1;
        this.recordRiskSignal(ip, 100, `Poisoned canary token replayed on ${reqPath}`, reqPath, {
          isCanary: true,
        });
        this.appendMerkleEvent({
          type: 'canary_token_reuse',
          severity: 'critical',
          maskedSource: maskIpKey(ip),
          summary: `Stolen decoy canary (${token.slice(0, 18)}…) replayed on ${reqPath} — originally dropped at ${rec.route}`,
        });
        return token;
      }
    }
    return null;
  }

  public appendMerkleEvent(params: {
    type: AegisMerkleEvent['type'];
    severity: AegisMerkleEvent['severity'];
    maskedSource: string;
    summary: string;
  }): AegisMerkleEvent {
    this.merkleSeq += 1;
    const timestamp = new Date().toISOString();
    const id = `agm-${this.merkleSeq.toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const canonical = JSON.stringify({
      seq: this.merkleSeq,
      id,
      type: params.type,
      severity: params.severity,
      maskedSource: params.maskedSource,
      summary: params.summary.slice(0, 220),
      timestamp,
    });
    const sha256Leaf = sha256Hex(canonical);
    const sha3Leaf = sha3Hex(canonical);
    const prevRoot = this.currentMerkleRoot;
    const entryRoot = sha3Hex(`${prevRoot}|${sha256Leaf}|${sha3Leaf}|${this.merkleSeq}`);
    const hmacSeal = crypto
      .createHmac('sha256', this.activeSlot.subkeys.merkleAnchor)
      .update(`${entryRoot}|${this.activeSlot.slotId}`)
      .digest('hex');

    const event: AegisMerkleEvent = {
      seq: this.merkleSeq,
      id,
      type: params.type,
      severity: params.severity,
      maskedSource: params.maskedSource,
      summary: params.summary.slice(0, 220),
      timestamp,
      sha256Leaf,
      sha3Leaf,
      prevRoot,
      entryRoot,
      hmacSeal,
      keySlotId: this.activeSlot.slotId,
    };

    this.currentMerkleRoot = entryRoot;
    this.merkleEvents.unshift(event);
    if (this.merkleEvents.length > MAX_MERKLE_EVENTS) {
      this.merkleEvents.length = MAX_MERKLE_EVENTS;
    }
    return event;
  }

  public verifyMerkleIntegrity(): {
    verified: boolean;
    checkedCount: number;
    latestRoot: string;
    brokenAtSeq: number | null;
    verifiedAt: string;
  } {
    const chronological = [...this.merkleEvents].reverse();
    let brokenAtSeq: number | null = null;
    for (let i = 0; i < chronological.length; i += 1) {
      const evt = chronological[i];
      const canonical = JSON.stringify({
        seq: evt.seq,
        id: evt.id,
        type: evt.type,
        severity: evt.severity,
        maskedSource: evt.maskedSource,
        summary: evt.summary,
        timestamp: evt.timestamp,
      });
      const expectedSha256 = sha256Hex(canonical);
      const expectedSha3 = sha3Hex(canonical);
      const expectedRoot = sha3Hex(`${evt.prevRoot}|${expectedSha256}|${expectedSha3}|${evt.seq}`);
      if (
        expectedSha256 !== evt.sha256Leaf ||
        expectedSha3 !== evt.sha3Leaf ||
        expectedRoot !== evt.entryRoot
      ) {
        brokenAtSeq = evt.seq;
        break;
      }
      if (i > 0 && evt.prevRoot !== chronological[i - 1].entryRoot) {
        brokenAtSeq = evt.seq;
        break;
      }
    }
    return {
      verified: brokenAtSeq === null,
      checkedCount: chronological.length,
      latestRoot: this.currentMerkleRoot,
      brokenAtSeq,
      verifiedAt: new Date().toISOString(),
    };
  }

  public runCryptoSelfTest(): {
    passed: boolean;
    checks: { name: string; passed: boolean; detail: string }[];
    executedAt: string;
  } {
    const checks: { name: string; passed: boolean; detail: string }[] = [];

    // 1. AES-256-GCM round-trip + tamper rejection
    const probe = `aegis-probe-${crypto.randomBytes(16).toString('hex')}`;
    const sealed = this.sealSensitiveEnvelope(probe, 'self-test-aad', 'challengeVault');
    const reopened = this.openSensitiveEnvelope(sealed, 'self-test-aad', 'challengeVault');
    const wrongAad = this.openSensitiveEnvelope(sealed, 'tampered-aad', 'challengeVault');
    const tamperedHex =
      sealed.ciphertextHex.slice(0, -2) + (sealed.ciphertextHex.endsWith('00') ? 'ff' : '00');
    const tamperedOpen = this.openSensitiveEnvelope(
      { ...sealed, ciphertextHex: tamperedHex },
      'self-test-aad',
      'challengeVault',
    );
    const gcmPassed = reopened === probe && wrongAad === null && tamperedOpen === null;
    checks.push({
      name: 'AES-256-GCM AAD & Tamper Rejection',
      passed: gcmPassed,
      detail: gcmPassed ? 'Valid seal decrypted; tampered AAD & ciphertext rejected.' : 'Mismatch detected.',
    });

    // 2. Dual-hash signing (HMAC-SHA256 + SHA3-256)
    const sig1 = this.dualSignPayload(probe);
    const sig2 = this.dualSignPayload(probe);
    const sigTampered = this.dualSignPayload(`${probe}!`);
    const sigPassed =
      sig1.hmacSha256 === sig2.hmacSha256 &&
      sig1.sha3Digest === sig2.sha3Digest &&
      sig1.hmacSha256 !== sigTampered.hmacSha256;
    checks.push({
      name: 'Dual-Algorithm Signature (HMAC-SHA256 + SHA3-256)',
      passed: sigPassed,
      detail: sigPassed ? 'Deterministic signatures matched and mutated input diverged.' : 'Signature failure.',
    });

    // 3. Domain-separated HKDF subkey independence
    const keys = Object.values(this.activeSlot.subkeys).map((k) => k.toString('hex'));
    const hkdfPassed = new Set(keys).size === keys.length;
    checks.push({
      name: 'HKDF-SHA256 Subkey Isolation',
      passed: hkdfPassed,
      detail: hkdfPassed ? `${keys.length} unique 256-bit domain subkeys verified.` : 'Subkey collision.',
    });

    // 4. Dual-hash Merkle ledger verification
    const merkleCheck = this.verifyMerkleIntegrity();
    checks.push({
      name: 'Dual-Hash Merkle Chain Integrity',
      passed: merkleCheck.verified,
      detail: merkleCheck.verified
        ? `${merkleCheck.checkedCount} chained records verified cleanly.`
        : `Integrity break at seq #${merkleCheck.brokenAtSeq}.`,
    });

    const passed = checks.every((c) => c.passed);
    if (passed) this.totalSelfTestsPassed += 1;

    this.appendMerkleEvent({
      type: 'self_test',
      severity: passed ? 'info' : 'critical',
      maskedSource: 'aegis-owner',
      summary: passed
        ? `Cryptographic self-test passed (${checks.length}/${checks.length} enclave checks verified)`
        : `Cryptographic self-test flagged an issue`,
    });

    return {
      passed,
      checks,
      executedAt: new Date().toISOString(),
    };
  }

  public getResponseHeaders(): Record<string, string> {
    return {
      'X-Aegis-Epoch': String(this.rotationEpoch),
      'X-Aegis-Key-Slot': this.activeSlot.slotId,
      'X-Aegis-Merkle-Head': this.currentMerkleRoot.slice(0, 16),
      'X-Aegis-Posture': 'Lattice-Verified',
    };
  }

  public getStatusSnapshot() {
    this.sweepExpiredState();
    const now = Date.now();
    const activeHighRiskCount = Array.from(this.riskTable.values()).filter((r) => r.score >= 30).length;
    const activeQuarantinedCount = Array.from(this.riskTable.values()).filter(
      (r) => r.quarantinedUntil > now,
    ).length;
    const integrity = this.verifyMerkleIntegrity();

    return {
      activeSlotId: this.activeSlot.slotId,
      previousSlotActive: Boolean(this.previousSlot),
      rotationEpoch: this.rotationEpoch,
      nextRotationAt: new Date(this.activeSlot.expiresAt).toISOString(),
      rotationIntervalMinutes: Math.round(KEY_ROTATION_INTERVAL_MS / 60_000),
      subkeyDomains: Object.keys(this.activeSlot.subkeys) as AegisSubkeyDomain[],
      algorithms: 'HKDF-SHA256 + AES-256-GCM (AAD) + HMAC-SHA256 + SHA3-256 Merkle + Adaptive PoW',
      merkleRoot: this.currentMerkleRoot,
      merkleVerified: integrity.verified,
      merkleCheckedCount: integrity.checkedCount,
      decoyRoutesCount: DECOY_ROUTE_SET.size,
      activeCanariesCount: this.issuedCanaries.size,
      activeChallengesCount: this.challengeVault.size,
      replayFilterCount: this.usedNonceHashes.size,
      activeHighRiskCount,
      activeQuarantinedCount,
      metrics: {
        totalChallengesIssued: this.totalChallengesIssued,
        totalProofsVerified: this.totalProofsVerified,
        totalProofsRejected: this.totalProofsRejected,
        totalDecoyHits: this.totalDecoyHits,
        totalCanaryReuses: this.totalCanaryReuses,
        totalTarpitsEngaged: this.totalTarpitsEngaged,
        totalSelfTestsPassed: this.totalSelfTestsPassed,
      },
      recentEvents: this.merkleEvents.slice(0, 18),
      capturedAt: new Date(now).toISOString(),
    };
  }
}

export const aegisCore = new AegisDefenseCore(
  process.env.AEGIS_MASTER_SEED || process.env.SESSION_SECRET,
);
