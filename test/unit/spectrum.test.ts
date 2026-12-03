import { describe, expect, it } from 'vitest';
import { ledColumns, ledGrid, litDots, mirrorPoints, specStyle } from '../../src/spectrum';

describe('spectrum styles', () => {
  it('reads the option, bars for anything unknown', () => {
    expect(specStyle('led')).toBe('led');
    expect(specStyle('mirror')).toBe('mirror');
    expect(specStyle('bars')).toBe('bars');
    expect(specStyle(undefined)).toBe('bars');
    expect(specStyle('dots')).toBe('bars');
  });
  it('LED grid: about one row every 7 units, 6 to 10 rows, dots smaller than their pitch', () => {
    expect(ledGrid(56).rows).toBe(8);
    expect(ledGrid(200).rows).toBe(10);
    expect(ledGrid(20).rows).toBe(6);
    const g = ledGrid(70);
    expect(g.pitch * g.rows).toBeCloseTo(70);
    expect(g.dot).toBeLessThan(g.pitch);
  });
  it('lights no dot at silence, at least one when there is sound, all at full level', () => {
    expect(litDots(0, 10)).toBe(0);
    expect(litDots(0.02, 10)).toBe(1);
    expect(litDots(0.5, 10)).toBe(5);
    expect(litDots(1.4, 10)).toBe(10);
  });
  it('LED columns show the loudest band they cover and never outnumber the bands', () => {
    const spec = Array.from({ length: 180 }, (_, i) => (i === 7 ? 0.9 : 0.1));
    const cols = ledColumns(spec, 1200, 80);
    expect(cols.length).toBeLessThan(180);
    expect(cols.length).toBeGreaterThanOrEqual(8);
    expect(Math.max(...cols)).toBe(0.9);
    expect(ledColumns([0.2, 0.4], 1200, 80)).toEqual([0.2, 0.4]);
  });
  it('mirror points sit at band centres and reach 85 % of half the height', () => {
    const p = mirrorPoints([0, 1, 0.5, 2], 400, 100);
    expect(p.map(([x]) => x)).toEqual([50, 150, 250, 350]);
    expect(p[0][1]).toBe(0);
    expect(p[1][1]).toBeCloseTo(42.5);
    expect(p[3][1]).toBeCloseTo(42.5);
  });
});
