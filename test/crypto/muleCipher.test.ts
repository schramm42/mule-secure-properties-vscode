import { describe, it, expect } from 'vitest';
import * as crypto from 'node:crypto';
import { encrypt, decrypt } from '../../src/crypto/muleCipher';
import { MODES } from '../../src/crypto/algorithms';
import vectors from '../vectors/vectors.json';
import type { Algorithm, Mode } from '../../src/crypto/algorithms';

const KEY = '0123456789abcdef'; // 16 bytes -> AES-128
const PLAINTEXT = 'Hello, MuleSoft! 12345';

describe('muleCipher round-trip (AES)', () => {
  for (const mode of MODES) {
    for (const useRandomIV of [false, true]) {
      // ECB ignores IV; skip the redundant random-IV ECB case
      if (mode === 'ECB' && useRandomIV) continue;
      it(`AES/${mode} randomIV=${useRandomIV}`, () => {
        const ct = encrypt(PLAINTEXT, { algorithm: 'AES', mode, key: KEY, useRandomIV });
        const pt = decrypt(ct, { algorithm: 'AES', mode, key: KEY, useRandomIV });
        expect(pt).toBe(PLAINTEXT);
      });
    }
  }

  it('fixed-IV CBC is deterministic', () => {
    const opts = { algorithm: 'AES' as const, mode: 'CBC' as const, key: KEY, useRandomIV: false };
    expect(encrypt(PLAINTEXT, opts)).toBe(encrypt(PLAINTEXT, opts));
  });

  it('random-IV CBC is non-deterministic but decryptable', () => {
    const opts = { algorithm: 'AES' as const, mode: 'CBC' as const, key: KEY, useRandomIV: true };
    const a = encrypt(PLAINTEXT, opts);
    const b = encrypt(PLAINTEXT, opts);
    expect(a).not.toBe(b);
    expect(decrypt(a, opts)).toBe(PLAINTEXT);
  });

  it('tolerates ![] wrapper on decrypt', () => {
    const opts = { algorithm: 'AES' as const, mode: 'CBC' as const, key: KEY, useRandomIV: false };
    const b64 = encrypt(PLAINTEXT, opts);
    expect(decrypt(`![${b64}]`, opts)).toBe(PLAINTEXT);
  });

  it('rejects wrong key length', () => {
    expect(() => encrypt('x', { algorithm: 'AES', mode: 'CBC', key: 'short', useRandomIV: false }))
      .toThrow(/key/i);
  });
});

interface Vector {
  algorithm: Algorithm; mode: Mode; key: string;
  useRandomIV: boolean; plaintext: string; ciphertextBase64: string;
}

/**
 * Legacy ciphers (Blowfish/DES/DESede/RC2) require the OpenSSL legacy provider.
 * It is loaded only when Node was started with --openssl-legacy-provider.
 * If it is NOT loaded in this runtime, we skip those vector cases (AES is always
 * verified). This is a runtime-capability skip, NOT an "unsupported algorithm".
 */
function legacyAvailable(): boolean {
  try { crypto.createCipheriv('bf-cbc', Buffer.alloc(16), Buffer.alloc(8)); return true; }
  catch { return false; }
}

const LEGACY_OK = legacyAvailable();
const skippedLegacy = new Set<string>();

describe('muleCipher matches MuleSoft vectors', () => {
  for (const v of vectors as Vector[]) {
    const opts = { algorithm: v.algorithm, mode: v.mode, key: v.key, useRandomIV: v.useRandomIV };
    const label = `${v.algorithm}/${v.mode} randomIV=${v.useRandomIV} (${v.key.length}b key)`;
    const isLegacy = v.algorithm !== 'AES';
    const gate = (isLegacy && !LEGACY_OK);

    if (gate) { skippedLegacy.add(v.algorithm); }

    if (!v.useRandomIV) {
      it.skipIf(gate)(`encrypt exact: ${label}`, () => {
        expect(encrypt(v.plaintext, opts)).toBe(v.ciphertextBase64);
      });
    }
    it.skipIf(gate)(`decrypt recovers: ${label}`, () => {
      expect(decrypt(v.ciphertextBase64, opts)).toBe(v.plaintext);
    });
  }

  it('reports any legacy algorithms skipped due to missing OpenSSL legacy provider', () => {
    if (!LEGACY_OK && skippedLegacy.size > 0) {
      console.warn(
        `[vectors] OpenSSL legacy provider not loaded in this runtime; skipped ` +
        `legacy-algorithm vectors for: ${[...skippedLegacy].sort().join(', ')}. ` +
        `These are runtime-capability skips, not unsupported algorithms. ` +
        `Run with --openssl-legacy-provider to verify them.`,
      );
    }
    expect(LEGACY_OK || skippedLegacy.size > 0).toBe(true);
  });
});
