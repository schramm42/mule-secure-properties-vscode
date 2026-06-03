// src/crypto/pkcs7.ts
export function pkcs7Pad(data: Buffer, blockSize: number): Buffer {
  const padLen = blockSize - (data.length % blockSize);
  return Buffer.concat([data, Buffer.alloc(padLen, padLen)]);
}

export function pkcs7Unpad(data: Buffer, blockSize: number): Buffer {
  if (data.length === 0 || data.length % blockSize !== 0) {
    throw new Error('Invalid padded data length');
  }
  const padLen = data[data.length - 1];
  if (padLen < 1 || padLen > blockSize) {
    throw new Error('Invalid PKCS7 padding');
  }
  for (let i = data.length - padLen; i < data.length; i++) {
    if (data[i] !== padLen) { throw new Error('Invalid PKCS7 padding'); }
  }
  return data.subarray(0, data.length - padLen);
}
