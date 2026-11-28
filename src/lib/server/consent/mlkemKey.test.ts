import { describe, it, expect } from 'vitest';
import { acceptMlkemSpki, mlkemFor } from './mlkemKey';
import { b64urlEncode } from '$lib/crypto/b64';

const HEADER = '308204b2300b0609608648016503040402038204a100';
function spki(len = 1206, header = HEADER): string {
  const b = new Uint8Array(len);
  for (let i = 0; i < header.length / 2; i++) b[i] = parseInt(header.slice(i * 2, i * 2 + 2), 16);
  for (let i = header.length / 2; i < len; i++) b[i] = i & 0xff;
  return b64urlEncode(b);
}

describe('acceptMlkemSpki', () => {
  it('accepts an ML-KEM-768 SPKI', () => {
    const k = spki();
    expect(acceptMlkemSpki(k)).toBe(k);
  });
  it('rejects the wrong length, header, type or alphabet', () => {
    expect(acceptMlkemSpki(spki(1205))).toBeUndefined();
    expect(acceptMlkemSpki(spki(1206, HEADER.replace(/02038204/, '01038204')))).toBeUndefined(); // ML-KEM-512 OID
    expect(acceptMlkemSpki(undefined)).toBeUndefined();
    expect(acceptMlkemSpki(42)).toBeUndefined();
    expect(acceptMlkemSpki('AAAA')).toBeUndefined();
    expect(acceptMlkemSpki(spki() + '+')).toBeUndefined();
  });
});

describe('mlkemFor', () => {
  const prior = { kemPubSpkiB64: 'E1', mlkemPubSpkiB64: 'M1' };
  it('a new key wins', () => expect(mlkemFor('M2', 'E1', prior)).toBe('M2'));
  it('keeps the prior key while the ECDH key is unchanged', () => {
    expect(mlkemFor(undefined, 'E1', prior)).toBe('M1');
    expect(mlkemFor(undefined, undefined, prior)).toBe('M1');
  });
  it('drops the prior key when the ECDH key changed', () => {
    expect(mlkemFor(undefined, 'E2', prior)).toBeUndefined();
  });
  it('nothing before, nothing now', () => expect(mlkemFor(undefined, 'E1', undefined)).toBeUndefined());
});
