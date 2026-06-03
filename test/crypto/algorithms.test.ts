import { describe, it, expect } from 'vitest';
import { ALGORITHMS, opensslName, usesIV } from '../../src/crypto/algorithms';

describe('algorithms', () => {
  it('maps AES key length to the right variant', () => {
    expect(opensslName('AES', 'CBC', 16)).toBe('aes-128-cbc');
    expect(opensslName('AES', 'CBC', 24)).toBe('aes-192-cbc');
    expect(opensslName('AES', 'OFB', 32)).toBe('aes-256-ofb');
  });
  it('maps block-cipher bases', () => {
    expect(opensslName('Blowfish', 'CBC', 16)).toBe('bf-cbc');
    expect(opensslName('DES', 'ECB', 8)).toBe('des-ecb');
    expect(opensslName('DESede', 'CBC', 24)).toBe('des-ede3-cbc');
    expect(opensslName('RC2', 'CFB', 16)).toBe('rc2-cfb');
  });
  it('reports IV usage by mode', () => {
    expect(usesIV('CBC')).toBe(true);
    expect(usesIV('ECB')).toBe(false);
  });
  it('exposes block sizes', () => {
    expect(ALGORITHMS.AES.blockSize).toBe(16);
    expect(ALGORITHMS.Blowfish.blockSize).toBe(8);
  });
  it('rejects invalid AES key length', () => {
    expect(() => opensslName('AES', 'CBC', 20)).toThrow();
  });
});
