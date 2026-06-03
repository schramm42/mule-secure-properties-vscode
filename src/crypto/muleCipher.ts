// src/crypto/muleCipher.ts
import * as crypto from 'node:crypto';
import { Algorithm, Mode, ALGORITHMS, opensslName, usesIV, isStreamMode } from './algorithms';
import { pkcs7Pad, pkcs7Unpad } from './pkcs7';

export interface CipherOptions {
  algorithm: Algorithm;
  mode: Mode;
  key: string;
  useRandomIV: boolean;
}

function keyBytes(opts: CipherOptions): Buffer {
  const buf = Buffer.from(opts.key, 'utf8');
  const spec = ALGORITHMS[opts.algorithm];
  if (!spec.validKeyLengths.includes(buf.length)) {
    throw new Error(
      `${opts.algorithm} key must be ${spec.validKeyLengths.join(' or ')} bytes ` +
      `(got ${buf.length}). Use a key of the exact byte length.`,
    );
  }
  return buf;
}

function createCipher(opts: CipherOptions, key: Buffer, iv: Buffer | null, decrypt: boolean) {
  const name = opensslName(opts.algorithm, opts.mode, key.length);
  try {
    return decrypt
      ? crypto.createDecipheriv(name as crypto.CipherCCMTypes, key, iv)
      : crypto.createCipheriv(name as crypto.CipherCCMTypes, key, iv);
  } catch (e) {
    if (ALGORITHMS[opts.algorithm].legacy) {
      throw new Error(
        `${opts.algorithm} requires the OpenSSL legacy provider, which is not available ` +
        `in this runtime. AES works without it.`,
      );
    }
    throw e;
  }
}

/** Encrypt plaintext, returning Base64 (no ![] wrapper). Mirrors JCEEncrypter.runCipher. */
export function encrypt(plaintext: string, opts: CipherOptions): string {
  const key = keyBytes(opts);
  const spec = ALGORITHMS[opts.algorithm];
  let data: Buffer = Buffer.from(plaintext, 'utf8');

  if (!usesIV(opts.mode)) { // ECB: no IV; useRandomIV is irrelevant
    const cipher = createCipher(opts, key, null, false);
    const out = Buffer.concat([cipher.update(data), cipher.final()]);
    return out.toString('base64');
  }

  const iv = opts.useRandomIV
    ? crypto.randomBytes(spec.blockSize)
    : key.subarray(0, spec.blockSize);

  if (isStreamMode(opts.mode)) {
    data = pkcs7Pad(data, spec.blockSize); // Java pads even in CFB/OFB; OpenSSL does not
  }
  const cipher = createCipher(opts, key, iv, false);
  if (isStreamMode(opts.mode)) { cipher.setAutoPadding(false); }
  const body = Buffer.concat([cipher.update(data), cipher.final()]);

  const out = opts.useRandomIV ? Buffer.concat([iv, body]) : body;
  return out.toString('base64');
}

/** Decrypt a Base64 value (![] wrapper tolerated). Mirrors JCEEncrypter.runCipher. */
export function decrypt(ciphertext: string, opts: CipherOptions): string {
  const key = keyBytes(opts);
  const spec = ALGORITHMS[opts.algorithm];

  let b64 = ciphertext.trim();
  if (b64.startsWith('![') && b64.endsWith(']')) { b64 = b64.slice(2, -1); }
  let data = Buffer.from(b64, 'base64');

  if (!usesIV(opts.mode)) { // ECB: no IV; useRandomIV is irrelevant
    const decipher = createCipher(opts, key, null, true);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  }

  let iv: Buffer;
  if (opts.useRandomIV) {
    iv = data.subarray(0, spec.blockSize);
    data = data.subarray(spec.blockSize);
  } else {
    iv = key.subarray(0, spec.blockSize);
  }

  const decipher = createCipher(opts, key, iv, true);
  if (isStreamMode(opts.mode)) { decipher.setAutoPadding(false); }
  let out: Buffer = Buffer.concat([decipher.update(data), decipher.final()]);
  if (isStreamMode(opts.mode)) { out = pkcs7Unpad(out, spec.blockSize); }
  return out.toString('utf8');
}
