import { describe, it, expect } from 'vitest';
import { classify, secsSince, FAIL_KEY } from '../../src/connect';
import en from '../../src/translations/en.json';

describe('connection failures', () => {
  it('says why a stream failed', () => {
    expect(classify({ code: 4, url: 'http://s.example/live', pageHttps: true, hlsOk: false })).toBe('insecure');
    expect(classify({ code: 4, url: 'https://s.example/live.m3u8', pageHttps: true, hlsOk: false })).toBe('format');
    expect(classify({ code: 3, url: 'https://s.example/live', pageHttps: true, hlsOk: true })).toBe('format');
    expect(classify({ code: 2, url: 'https://s.example/live', pageHttps: true, hlsOk: true })).toBe('offline');
    expect(classify({ code: 4, url: 'http://s.example/live', pageHttps: false, hlsOk: true })).toBe('offline');
    expect(classify({ url: 'https://s.example/live', pageHttps: true, hlsOk: true })).toBe('unknown');
  });
  it('has a message for every failure', () => {
    for (const k of Object.values(FAIL_KEY)) expect((en as Record<string, string>)[k], k).toBeTruthy();
  });
  it('counts whole seconds', () => { expect(secsSince(1000, 5999)).toBe(4); expect(secsSince(5000, 1000)).toBe(0); });
});
