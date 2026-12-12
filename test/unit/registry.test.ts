import { describe, expect, it } from 'vitest';
import { THEMES, themeOf } from '../../src/themes/registry';
import { CATALOGUE, metaOf, themeIdOf } from '../../src/themes/catalogue';
import { THEME_TAGS } from '../../src/themes/types';
import { LANGS } from '../../src/localize';

const BUILT_IN = ['streamer', 'console', 'helm', 'reel', 'winamp', 'vinyl', 'cassette', 'aura'];

describe('theme catalogue', () => {
  it('lists each theme once, the eight built-in ones first, in menu order', () => {
    const ids = CATALOGUE.map((x) => x.id);
    expect(ids.slice(0, 8)).toEqual(BUILT_IN);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('gives every theme what the menu and the gallery need: three swatch colours, an accent, tags from the fixed list', () => {
    for (const m of CATALOGUE) {
      expect(m.swatch, m.id).toHaveLength(3);
      expect(m.accent, m.id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(m.tags.length, `tags of ${m.id}`).toBeGreaterThan(0);
      expect(m.tags.filter((t) => !(THEME_TAGS as readonly string[]).includes(t)), `tags of ${m.id}`).toEqual([]);
    }
  });
  // the menu shows t(id) and the editor shows the English entry: a theme without a name in any language fails here
  for (const [lang, table] of Object.entries(LANGS)) {
    it(`${lang}: every theme has a name`, () => {
      expect(CATALOGUE.map((d) => d.id).filter((id) => !table[id]?.trim())).toEqual([]);
    });
  }
  it('resolves old spellings: aurora is Aura; ids and unknown names pass through', () => {
    expect(themeIdOf('aurora')).toBe('aura');
    expect(themeIdOf('aura')).toBe('aura');
    expect(themeIdOf('nope')).toBe('nope');
    expect(themeIdOf(undefined)).toBe('');
    const aliases = CATALOGUE.flatMap((d) => d.aliases || []), ids: string[] = CATALOGUE.map((d) => d.id);
    expect(aliases.filter((a) => ids.includes(a)), 'an alias must not be another theme\'s id').toEqual([]);
    expect(new Set(aliases).size).toBe(aliases.length);
  });
  it('falls back to the first theme for an unknown id', () => {
    expect(metaOf('nope').id).toBe('streamer');
    expect(metaOf(undefined).id).toBe('streamer');
  });
});

describe('theme code (registry)', () => {
  it('has the code of the eight built-in themes, in the catalogue\'s order; every other theme is a file of its own (loader.ts)', () => {
    expect(THEMES.map((d) => d.id)).toEqual(BUILT_IN);
    expect(CATALOGUE.slice(0, THEMES.length).map((m) => m.id)).toEqual(BUILT_IN);
  });
  it('gives every theme what the card needs: a template, its CSS, meter bands', () => {
    for (const d of THEMES) {
      expect(typeof d.wide, d.id).toBe('function');
      expect(d.styles?.cssText?.length, `styles of ${d.id}`).toBeGreaterThan(0);
      expect(d.meterBars, d.id).toBeGreaterThan(0);
    }
  });
  it('falls back to the first theme for an unknown id', () => {
    expect(themeOf('nope').id).toBe('streamer');
    expect(themeOf(undefined).id).toBe('streamer');
    expect(themeOf('winamp').stageH).toBe(600);
  });
});
