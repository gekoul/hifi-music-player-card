import { describe, expect, it } from 'vitest';
import { THEMES, themeIdOf, themeOf } from '../../src/themes/registry';
import { LANGS } from '../../src/localize';

describe('theme registry', () => {
  it('lists each theme once, the built-in ones first, in menu order', () => {
    const ids = THEMES.map((x) => x.id);
    expect(ids.slice(0, 8)).toEqual(['streamer', 'console', 'helm', 'reel', 'winamp', 'vinyl', 'cassette', 'aura']);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('gives every theme what the card needs: a template, its CSS, three swatch colours, an accent', () => {
    for (const d of THEMES) {
      expect(typeof d.wide, d.id).toBe('function');
      expect(d.styles?.cssText?.length, `styles of ${d.id}`).toBeGreaterThan(0);
      expect(d.swatch, d.id).toHaveLength(3);
      expect(d.accent, d.id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(d.meterBars, d.id).toBeGreaterThan(0);
    }
  });
  // the menu shows t(id) and the editor shows the English entry: a theme without a name in any language fails here
  for (const [lang, table] of Object.entries(LANGS)) {
    it(`${lang}: every theme has a name`, () => {
      expect(THEMES.map((d) => d.id).filter((id) => !table[id]?.trim())).toEqual([]);
    });
  }
  it('falls back to the first theme for an unknown id', () => {
    expect(themeOf('nope').id).toBe('streamer');
    expect(themeOf(undefined).id).toBe('streamer');
    expect(themeOf('winamp').stageH).toBe(600);
  });
  it('resolves old spellings: aurora is Aura; ids and unknown names pass through', () => {
    expect(themeIdOf('aurora')).toBe('aura');
    expect(themeIdOf('aura')).toBe('aura');
    expect(themeIdOf('nope')).toBe('nope');
    expect(themeIdOf(undefined)).toBe('');
    const aliases = THEMES.flatMap((d) => d.aliases || []), ids: string[] = THEMES.map((d) => d.id);
    expect(aliases.filter((a) => ids.includes(a)), 'an alias must not be another theme\'s id').toEqual([]);
    expect(new Set(aliases).size).toBe(aliases.length);
  });
});
