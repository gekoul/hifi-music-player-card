import { describe, expect, it } from 'vitest';
import { FRESH_MARGIN, needsFresh, sigExp } from '../../src/signed';

const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const signed = (exp: number) => `/api/jellyha/stream/E/T?media_type=Audio&authSig=${b64({ alg: 'HS256' })}.${b64({ iss: 'x', exp })}.sig`;
const NOW = 1_800_000_000_000;

describe('sigExp', () => {
  it('reads the expiry of a signed address', () => {
    expect(sigExp(signed(1_800_086_400))).toBe(1_800_086_400_000);
  });
  it('is undefined for plain or broken addresses', () => {
    expect(sigExp('/api/jellyha/stream/E/T')).toBeUndefined();
    expect(sigExp('/x?authSig=nonsense')).toBeUndefined();
    expect(sigExp(undefined)).toBeUndefined();
  });
});

describe('needsFresh', () => {
  const good = signed(NOW / 1000 + 86_400);
  it('keeps a good address: nothing is fetched', () => {
    expect(needsFresh(good, NOW - 1000, 0, NOW)).toBe(false);
  });
  it('asks again shortly before the address runs out', () => {
    expect(needsFresh(signed((NOW + FRESH_MARGIN - 1000) / 1000), NOW, 0, NOW)).toBe(true);
  });
  it('asks again for addresses fetched before the last reconnect (a restart), not for later ones', () => {
    expect(needsFresh(good, NOW - 60_000, NOW - 30_000, NOW)).toBe(true);
    expect(needsFresh(good, NOW - 10_000, NOW - 30_000, NOW)).toBe(false);
  });
  it('never for a missing address', () => {
    expect(needsFresh(undefined, 0, NOW, NOW)).toBe(false);
  });
});
