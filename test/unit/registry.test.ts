import { describe, expect, it } from 'vitest';
import { THEMES, themeOf } from '../../src/themes/registry';
import en from '../../src/translations/en.json';

describe('theme registry', () => {
  it('lists each theme once, in menu order', () => {
    const ids = THEMES.map((x) => x.id);
    expect(ids).toEqual(['streamer', 'console', 'helm', 'reel', 'winamp', 'vinyl', 'cassette', 'aura']);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('gives every theme what the card needs: a template, three swatch colours, an accent, a name', () => {
    for (const d of THEMES) {
      expect(typeof d.wide, d.id).toBe('function');
      expect(d.swatch, d.id).toHaveLength(3);
      expect(d.accent, d.id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(d.meterBars, d.id).toBeGreaterThan(0);
      expect((en as Record<string, string>)[d.id], `name of ${d.id}`).toBeTruthy();
    }
  });
  it('falls back to the first theme for an unknown id', () => {
    expect(themeOf('nope').id).toBe('streamer');
    expect(themeOf(undefined).id).toBe('streamer');
    expect(themeOf('winamp').stageH).toBe(600);
  });
});
