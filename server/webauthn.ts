import crypto from 'node:crypto';

export function toBase64Url(buf: Buffer | Uint8Array): string {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function fromBase64Url(str: string): Buffer {
  const clean = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4));
  return Buffer.from(clean + pad, 'base64');
}

export interface StoredWebAuthnCredential {
  id: string;
  label: string;
  publicKeyPem: string;
  alg: number;
  counter: number;
  createdAt: string;
  lastUsedAt?: string;
  useCount?: number;
  lastDeviceLabel?: string;
  rpId?: string;
}

type CborValue =
  | number
  | boolean
  | null
  | string
  | Buffer
  | CborValue[]
  | Map<number | string, CborValue>;

function decodeCborItem(buf: Buffer, offset: number): { value: CborValue; nextOffset: number } {
  if (offset >= buf.length) {
    throw new Error('Unexpected end of CBOR payload.');
  }
  const initial = buf[offset++];
  const major = initial >> 5;
  const additional = initial & 0x1f;

  const readUint = (ai: number): number => {
    if (ai < 24) return ai;
    if (ai === 24) {
      if (offset + 1 > buf.length) throw new Error('CBOR uint8 out of bounds.');
      return buf[offset++];
    }
    if (ai === 25) {
      if (offset + 2 > buf.length) throw new Error('CBOR uint16 out of bounds.');
      const v = buf.readUInt16BE(offset);
      offset += 2;
      return v;
    }
    if (ai === 26) {
      if (offset + 4 > buf.length) throw new Error('CBOR uint32 out of bounds.');
      const v = buf.readUInt32BE(offset);
      offset += 4;
      return v;
    }
    throw new Error('Unsupported CBOR integer width.');
  };

  if (major === 0) {
    return { value: readUint(additional), nextOffset: offset };
  }
  if (major === 1) {
    return { value: -1 - readUint(additional), nextOffset: offset };
  }
  if (major === 2) {
    const len = readUint(additional);
    if (offset + len > buf.length) throw new Error('CBOR byte string out of bounds.');
    const slice = buf.subarray(offset, offset + len);
    return { value: slice, nextOffset: offset + len };
  }
  if (major === 3) {
    const len = readUint(additional);
    if (offset + len > buf.length) throw new Error('CBOR text string out of bounds.');
    const text = buf.subarray(offset, offset + len).toString('utf8');
    return { value: text, nextOffset: offset + len };
  }
  if (major === 4) {
    const len = readUint(additional);
    const arr: CborValue[] = [];
    let cur = offset;
    for (let i = 0; i < len; i += 1) {
      const item = decodeCborItem(buf, cur);
      arr.push(item.value);
      cur = item.nextOffset;
    }
    return { value: arr, nextOffset: cur };
  }
  if (major === 5) {
    const len = readUint(additional);
    const map = new Map<number | string, CborValue>();
    let cur = offset;
    for (let i = 0; i < len; i += 1) {
      const k = decodeCborItem(buf, cur);
      const v = decodeCborItem(buf, k.nextOffset);
      cur = v.nextOffset;
      if (typeof k.value === 'number' || typeof k.value === 'string') {
        map.set(k.value, v.value);
      }
    }
    return { value: map, nextOffset: cur };
  }
  if (major === 7) {
    if (additional === 20) return { value: false, nextOffset: offset };
    if (additional === 21) return { value: true, nextOffset: offset };
    if (additional === 22 || additional === 23) return { value: null, nextOffset: offset };
    return { value: null, nextOffset: offset };
  }

  throw new Error(`Unsupported CBOR major type ${major}.`);
}

function encodeDerLength(len: number): Buffer {
  if (len < 128) return Buffer.from([len]);
  if (len < 256) return Buffer.from([0x81, len]);
  return Buffer.from([0x82, (len >> 8) & 0xff, len & 0xff]);
}

function encodeDerSequence(items: Buffer[]): Buffer {
  const body = Buffer.concat(items);
  return Buffer.concat([Buffer.from([0x30]), encodeDerLength(body.length), body]);
}

function encodeDerInteger(raw: Buffer): Buffer {
  let clean = raw;
  while (clean.length > 1 && clean[0] === 0 && (clean[1] & 0x80) === 0) {
    clean = clean.subarray(1);
  }
  const prefixed = (clean[0] & 0x80) !== 0 ? Buffer.concat([Buffer.from([0x00]), clean]) : clean;
  return Buffer.concat([Buffer.from([0x02]), encodeDerLength(prefixed.length), prefixed]);
}

function normalizeFixedCoord(raw: Buffer, byteLength: number): Buffer {
  let clean = raw;
  while (clean.length > byteLength && clean[0] === 0) {
    clean = clean.subarray(1);
  }
  if (clean.length > byteLength) {
    throw new Error('Invalid EC coordinate byte length.');
  }
  return clean.length === byteLength
    ? clean
    : Buffer.concat([Buffer.alloc(byteLength - clean.length), clean]);
}

function derBufferToPem(spkiDer: Buffer): string {
  const b64 = spkiDer.toString('base64');
  const lines = b64.match(/.{1,64}/g) ?? [b64];
  return `-----BEGIN PUBLIC KEY-----\n${lines.join('\n')}\n-----END PUBLIC KEY-----`;
}

function coseKeyToPem(coseMap: Map<number | string, CborValue>): { publicKeyPem: string; alg: number } {
  const kty = coseMap.get(1);
  const alg = coseMap.get(3);

  // OKP Ed25519 (EdDSA, alg: -8)
  if (kty === 1) {
    const crv = coseMap.get(-1);
    const x = coseMap.get(-2);
    if (crv !== 6 || !Buffer.isBuffer(x) || x.length !== 32) {
      throw new Error('Only Ed25519 OKP keys are supported for EdDSA biometric passkeys.');
    }
    const ed25519Prefix = Buffer.from('302a300506032b6570032100', 'hex');
    const publicKeyPem = derBufferToPem(Buffer.concat([ed25519Prefix, x]));
    crypto.createPublicKey(publicKeyPem);
    return { publicKeyPem, alg: typeof alg === 'number' ? alg : -8 };
  }

  // EC2 P-256 (crv: 1, alg: -7), P-384 (crv: 2, alg: -35), P-521 (crv: 3, alg: -36)
  if (kty === 2) {
    const crv = coseMap.get(-1);
    const xRaw = coseMap.get(-2);
    const yRaw = coseMap.get(-3);
    if (!Buffer.isBuffer(xRaw) || !Buffer.isBuffer(yRaw)) {
      throw new Error('Invalid EC2 biometric public key coordinates.');
    }

    if (crv === 1) {
      const x = normalizeFixedCoord(xRaw, 32);
      const y = normalizeFixedCoord(yRaw, 32);
      const spkiPrefix = Buffer.from(
        '3059301306072a8648ce3d020106082a8648ce3d030107034200',
        'hex',
      );
      const uncompressedPoint = Buffer.concat([Buffer.from([0x04]), x, y]);
      const publicKeyPem = derBufferToPem(Buffer.concat([spkiPrefix, uncompressedPoint]));
      crypto.createPublicKey(publicKeyPem);
      return { publicKeyPem, alg: typeof alg === 'number' ? alg : -7 };
    }

    if (crv === 2) {
      const x = normalizeFixedCoord(xRaw, 48);
      const y = normalizeFixedCoord(yRaw, 48);
      const spkiPrefix = Buffer.from(
        '3076301006072a8648ce3d020106052b81040022036200',
        'hex',
      );
      const uncompressedPoint = Buffer.concat([Buffer.from([0x04]), x, y]);
      const publicKeyPem = derBufferToPem(Buffer.concat([spkiPrefix, uncompressedPoint]));
      crypto.createPublicKey(publicKeyPem);
      return { publicKeyPem, alg: typeof alg === 'number' ? alg : -35 };
    }

    if (crv === 3) {
      const x = normalizeFixedCoord(xRaw, 66);
      const y = normalizeFixedCoord(yRaw, 66);
      const spkiPrefix = Buffer.from(
        '30819b301006072a8648ce3d020106052b8104002303818600',
        'hex',
      );
      const uncompressedPoint = Buffer.concat([Buffer.from([0x04]), x, y]);
      const publicKeyPem = derBufferToPem(Buffer.concat([spkiPrefix, uncompressedPoint]));
      crypto.createPublicKey(publicKeyPem);
      return { publicKeyPem, alg: typeof alg === 'number' ? alg : -36 };
    }

    throw new Error('Unsupported EC2 curve for biometric key.');
  }

  // RSA (RS256 alg: -257, PS256 alg: -37)
  if (kty === 3) {
    const n = coseMap.get(-1);
    const e = coseMap.get(-2);
    if (!Buffer.isBuffer(n) || !Buffer.isBuffer(e)) {
      throw new Error('Invalid RSA COSE biometric key parameters.');
    }
    const rsaPubKeyDer = encodeDerSequence([encodeDerInteger(n), encodeDerInteger(e)]);
    const bitString = Buffer.concat([
      Buffer.from([0x03]),
      encodeDerLength(rsaPubKeyDer.length + 1),
      Buffer.from([0x00]),
      rsaPubKeyDer,
    ]);
    const algId = Buffer.from('300d06092a864886f70d0101010500', 'hex');
    const spkiDer = encodeDerSequence([algId, bitString]);
    const publicKeyPem = derBufferToPem(spkiDer);
    crypto.createPublicKey(publicKeyPem);
    return { publicKeyPem, alg: typeof alg === 'number' ? alg : -257 };
  }

  throw new Error('Unsupported biometric public key algorithm.');
}

function verifyClientDataOriginAndChallenge(
  clientDataJsonBase64Url: string,
  expectedType: 'webauthn.create' | 'webauthn.get',
  expectedChallenge: string,
  expectedRpId: string,
): Buffer {
  const clientDataBytes = fromBase64Url(clientDataJsonBase64Url);
  let parsed: { type?: unknown; challenge?: unknown; origin?: unknown };
  try {
    parsed = JSON.parse(clientDataBytes.toString('utf8'));
  } catch {
    throw new Error('Malformed WebAuthn clientDataJSON.');
  }
  if (parsed.type !== expectedType) {
    throw new Error('Unexpected WebAuthn ceremony type.');
  }
  if (typeof parsed.challenge !== 'string' || parsed.challenge !== expectedChallenge) {
    throw new Error('WebAuthn challenge mismatch or expired. Please retry.');
  }
  if (typeof parsed.origin !== 'string') {
    throw new Error('Missing WebAuthn origin.');
  }
  let originUrl: URL;
  try {
    originUrl = new URL(parsed.origin);
  } catch {
    throw new Error('Invalid WebAuthn origin URL.');
  }
  const allowedLocalHttp =
    originUrl.protocol === 'http:' &&
    (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1' || originUrl.hostname === '[::1]');
  if (originUrl.protocol !== 'https:' && !allowedLocalHttp) {
    throw new Error('WebAuthn requires HTTPS or localhost origin.');
  }
  const host = originUrl.hostname.toLowerCase();
  const rp = expectedRpId.toLowerCase();
  if (host !== rp && !host.endsWith(`.${rp}`) && !rp.endsWith(`.${host}`)) {
    throw new Error('WebAuthn origin host mismatch.');
  }
  return clientDataBytes;
}

export function verifyRegistrationAttestation(params: {
  clientDataJSON: string;
  attestationObject: string;
  expectedChallenge: string;
  expectedRpId: string;
}): {
  credentialIdBase64Url: string;
  publicKeyPem: string;
  alg: number;
  counter: number;
} {
  verifyClientDataOriginAndChallenge(
    params.clientDataJSON,
    'webauthn.create',
    params.expectedChallenge,
    params.expectedRpId,
  );

  const attestationBytes = fromBase64Url(params.attestationObject);
  const decoded = decodeCborItem(attestationBytes, 0).value;
  if (!(decoded instanceof Map)) {
    throw new Error('Invalid WebAuthn attestationObject.');
  }
  const authData = decoded.get('authData');
  if (!Buffer.isBuffer(authData) || authData.length < 55) {
    throw new Error('Invalid WebAuthn authenticator data.');
  }

  const rpIdHash = authData.subarray(0, 32);
  const expectedRpHash = crypto.createHash('sha256').update(params.expectedRpId.toLowerCase(), 'utf8').digest();
  if (!crypto.timingSafeEqual(rpIdHash, expectedRpHash)) {
    throw new Error('Authenticator RP ID hash mismatch.');
  }

  const flags = authData[32];
  const userPresent = (flags & 0x01) !== 0;
  const userVerified = (flags & 0x04) !== 0;
  const hasAttestedCred = (flags & 0x40) !== 0;
  if ((!userPresent && !userVerified) || !hasAttestedCred) {
    throw new Error('Device did not confirm presence and attested biometric credential.');
  }

  const counter = authData.readUInt32BE(33);
  const credIdLen = authData.readUInt16BE(53);
  if (authData.length < 55 + credIdLen) {
    throw new Error('Truncated credential ID in authenticator data.');
  }
  const credentialId = authData.subarray(55, 55 + credIdLen);
  const coseKeyBytes = authData.subarray(55 + credIdLen);
  const coseDecoded = decodeCborItem(coseKeyBytes, 0).value;
  if (!(coseDecoded instanceof Map)) {
    throw new Error('Missing COSE public key in attestation.');
  }

  const { publicKeyPem, alg } = coseKeyToPem(coseDecoded);
  return {
    credentialIdBase64Url: toBase64Url(credentialId),
    publicKeyPem,
    alg,
    counter,
  };
}

export function verifyAuthenticationAssertion(params: {
  credential: StoredWebAuthnCredential;
  clientDataJSON: string;
  authenticatorData: string;
  signature: string;
  expectedChallenge: string;
  expectedRpId: string;
}): { newCounter: number } {
  const clientDataBytes = verifyClientDataOriginAndChallenge(
    params.clientDataJSON,
    'webauthn.get',
    params.expectedChallenge,
    params.expectedRpId,
  );

  const authData = fromBase64Url(params.authenticatorData);
  if (authData.length < 37) {
    throw new Error('Invalid WebAuthn authenticatorData.');
  }

  const rpIdHash = authData.subarray(0, 32);
  const expectedRpHash = crypto.createHash('sha256').update(params.expectedRpId.toLowerCase(), 'utf8').digest();
  if (!crypto.timingSafeEqual(rpIdHash, expectedRpHash)) {
    throw new Error('Fingerprint assertion RP ID mismatch.');
  }

  const flags = authData[32];
  const userPresent = (flags & 0x01) !== 0;
  const userVerified = (flags & 0x04) !== 0;
  if (!userPresent && !userVerified) {
    throw new Error('Device fingerprint presence was not confirmed.');
  }

  const newCounter = authData.readUInt32BE(33);
  if (params.credential.counter > 0 && newCounter > 0 && newCounter < params.credential.counter) {
    throw new Error('Biometric authenticator counter anomaly detected.');
  }

  const clientDataHash = crypto.createHash('sha256').update(clientDataBytes).digest();
  const signedPayload = Buffer.concat([authData, clientDataHash]);
  const signatureBytes = fromBase64Url(params.signature);

  const alg = params.credential.alg;
  let ok = false;
  if (alg === -8) {
    ok = crypto.verify(null, signedPayload, params.credential.publicKeyPem, signatureBytes);
  } else if (alg === -35) {
    ok = crypto.verify('sha384', signedPayload, params.credential.publicKeyPem, signatureBytes);
  } else if (alg === -36) {
    ok = crypto.verify('sha512', signedPayload, params.credential.publicKeyPem, signatureBytes);
  } else if (alg === -37) {
    ok = crypto.verify(
      'sha256',
      signedPayload,
      { key: params.credential.publicKeyPem, padding: crypto.constants.RSA_PKCS1_PSS_PADDING },
      signatureBytes,
    );
  } else {
    ok = crypto.verify('sha256', signedPayload, params.credential.publicKeyPem, signatureBytes);
  }

  if (!ok) {
    throw new Error('Fingerprint cryptographic signature verification failed.');
  }

  return { newCounter };
}
