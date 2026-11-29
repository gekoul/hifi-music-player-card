import { describe, expect, it } from 'vitest';
import { bufferState, kbpsFrac, linkState, presetIndex, radioOn, streamText } from '../../src/radio-mode';

describe('radio mode', () => {
  it('turns on for speakers at once, in the browser only after 2 s without levels', () => {
    const b = { enabled: true, live: true, browser: false, levels: false, quietSince: 0, now: 5000, wasOn: false };
    expect(radioOn(b)).toBe(true);
    expect(radioOn({ ...b, browser: true, quietSince: 4000 })).toBe(false);
    expect(radioOn({ ...b, browser: true, quietSince: 3000 })).toBe(true);
    expect(radioOn({ ...b, browser: true, levels: true, wasOn: true })).toBe(false);
    expect(radioOn({ ...b, live: false })).toBe(false);
    expect(radioOn({ ...b, enabled: false })).toBe(false);
  });
  it('places a bitrate on the KBPS scale', () => {
    expect(kbpsFrac(undefined)).toBe(0);
    expect(kbpsFrac(32)).toBe(0);
    expect(kbpsFrac(128)).toBeCloseTo(0.5);
    expect(kbpsFrac(320)).toBe(1);
    expect(kbpsFrac(999)).toBe(1);
  });
  it('reads buffer and link state', () => {
    expect(bufferState(10, false, 20).f).toBe(0.5);
    expect(bufferState(10, true, 20).f).toBeLessThan(0.1);
    expect(bufferState(null, false).kind).toBe('link');
    expect(linkState('playing').f).toBeGreaterThan(0.5);
    expect(linkState('buffering').stall).toBe(true);
  });
  it('finds the station among the presets by name or match text', () => {
    const p = [{ name: 'ERT Kosmos' }, { name: 'Zeppelin Radio', match: 'zep.mp3' }];
    expect(presetIndex(p, 'Kashmir', 'Zeppelin Radio')).toBe(1);
    expect(presetIndex(p, 'https://x/zep.mp3')).toBe(1);
    expect(presetIndex(p, 'Jazz FM')).toBe(-1);
  });
  it('writes only what is known about a stream', () => {
    expect(streamText({ codec: 'MP3', kbps: 128, rate: 44100 })).toBe('128K · MP3 · 44.1 KHZ');
    expect(streamText({ codec: 'AAC' })).toBe('AAC');
    expect(streamText(undefined)).toBe('');
  });
});
