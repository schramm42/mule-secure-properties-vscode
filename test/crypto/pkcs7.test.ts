import { describe, it, expect } from 'vitest';
import { pkcs7Pad, pkcs7Unpad } from '../../src/crypto/pkcs7';

describe('pkcs7', () => {
  it('pads to the next block multiple', () => {
    const out = pkcs7Pad(Buffer.from('AAAA'), 8); // 4 bytes -> +4 padding
    expect(out).toEqual(Buffer.from([0x41,0x41,0x41,0x41,4,4,4,4]));
  });
  it('adds a full block when already aligned', () => {
    const out = pkcs7Pad(Buffer.from('AAAAAAAA'), 8); // 8 -> +8
    expect(out.length).toBe(16);
    expect(out[15]).toBe(8);
  });
  it('round-trips', () => {
    const data = Buffer.from('Hello, MuleSoft!');
    expect(pkcs7Unpad(pkcs7Pad(data, 8), 8)).toEqual(data);
  });
  it('rejects invalid padding', () => {
    expect(() => pkcs7Unpad(Buffer.from([1,2,3,9]), 8)).toThrow();
  });
});
