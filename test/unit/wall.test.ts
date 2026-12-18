import { describe, expect, it } from 'vitest';

import { burnShift, wallDue, wallKeep } from '../../src/wall';

const T0 = 1_800_000_000_000, MIN = 60_000;

describe('wall view', () => {
  it('is off without wall_mode or with 0', () => {
    expect(wallDue(T0, T0 + 60 * MIN, undefined, 'playing')).toBe(false);
    expect(wallDue(T0, T0 + 60 * MIN, 0, 'playing')).toBe(false);
  });
  it('comes only while playing', () => {
    expect(wallDue(T0, T0 + 10 * MIN, 2, 'paused')).toBe(false);
    expect(wallDue(T0, T0 + 10 * MIN, 2, 'idle')).toBe(false);
    expect(wallDue(T0, T0 + 10 * MIN, 2, 'unavailable')).toBe(false);
  });
  it('comes after the minutes without a touch, not before', () => {
    expect(wallDue(T0, T0 + 2 * MIN - 1, 2, 'playing')).toBe(false);
    expect(wallDue(T0, T0 + 2 * MIN, 2, 'playing')).toBe(true);
    expect(wallDue(T0, T0 + 30_000, 0.5, 'playing')).toBe(true);
  });
  it('stays while playing or paused', () => {
    expect(wallKeep('playing')).toBe(true);
    expect(wallKeep('paused')).toBe(true);
    expect(wallKeep('idle')).toBe(false);
    expect(wallKeep('unavailable')).toBe(false);
  });
  it('stays through a buffering gap between tracks', () => {
    expect(wallKeep('buffering')).toBe(true);
    expect(wallKeep('off')).toBe(false);
  });
  it('shifts a few pixels once a minute against screen burn-in', () => {
    const m = Math.floor(T0 / MIN) * MIN;
    expect(burnShift(m + 1_000)).toEqual(burnShift(m + 59_000));
    const seen = new Set<string>();
    for (let i = 0; i < 16; i++) {
      const [x, y] = burnShift(m + i * MIN);
      expect(Math.abs(x)).toBeLessThanOrEqual(6);
      expect(Math.abs(y)).toBeLessThanOrEqual(6);
      seen.add(`${x},${y}`);
    }
    expect(seen.size).toBeGreaterThan(4);
    expect(burnShift(m)).not.toEqual(burnShift(m + MIN));
  });
});
