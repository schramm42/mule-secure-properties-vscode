// src/crypto/algorithms.ts
export type Mode = 'CBC' | 'CFB' | 'ECB' | 'OFB';
export type Algorithm = 'AES' | 'Blowfish' | 'DES' | 'DESede' | 'RC2';

export interface AlgorithmSpec {
  blockSize: number;          // bytes
  validKeyLengths: number[];  // exact byte lengths we support/validate
  legacy: boolean;            // requires OpenSSL legacy provider
}

export const ALGORITHMS: Record<Algorithm, AlgorithmSpec> = {
  AES:      { blockSize: 16, validKeyLengths: [16, 24, 32], legacy: false },
  Blowfish: { blockSize: 8,  validKeyLengths: [16],          legacy: true  },
  DES:      { blockSize: 8,  validKeyLengths: [8],           legacy: true  },
  DESede:   { blockSize: 8,  validKeyLengths: [24],          legacy: true  },
  RC2:      { blockSize: 8,  validKeyLengths: [16],          legacy: true  },
};

export const MODES: Mode[] = ['CBC', 'CFB', 'ECB', 'OFB'];

export function usesIV(mode: Mode): boolean {
  return mode !== 'ECB';
}

export function isStreamMode(mode: Mode): boolean {
  return mode === 'CFB' || mode === 'OFB';
}

export function opensslName(algo: Algorithm, mode: Mode, keyBytes: number): string {
  const m = mode.toLowerCase();
  switch (algo) {
    case 'AES': {
      if (![16, 24, 32].includes(keyBytes)) {
        throw new Error(`AES key must be 16, 24, or 32 bytes (got ${keyBytes})`);
      }
      return `aes-${keyBytes * 8}-${m}`;
    }
    case 'Blowfish': return `bf-${m}`;
    case 'DES':      return `des-${m}`;
    case 'DESede':   return `des-ede3-${m}`;
    case 'RC2':      return `rc2-${m}`;
  }
}
