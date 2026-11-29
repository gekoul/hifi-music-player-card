import { describe, it, expect } from 'vitest';
import { LANGS, localizer } from '../../src/localize';

const en = LANGS.en;
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

describe('translations', () => {
  for (const [lang, table] of Object.entries(LANGS)) {
    it(`${lang}: every key is there, with the same {placeholders}`, () => {
      expect(Object.keys(en).filter((k) => !(k in table))).toEqual([]);
      expect(Object.keys(table).filter((k) => !(k in en))).toEqual([]);
      for (const k of Object.keys(en)) expect(vars(table[k]), `${lang}.${k}`).toBe(vars(en[k]));
      for (const k of Object.keys(en)) expect(table[k].trim(), `${lang}.${k}`).not.toBe('');
    });
  }
  it('picks the language from Home Assistant, and falls back to English', () => {
    expect(localizer({ locale: { language: 'de-AT' } } as any)('library')).toBe('Mediathek');
    expect(localizer({ locale: { language: 'fr' } } as any)('playing_on', { output: 'Salon', title: 'X' })).toBe('Lecture sur Salon : X');
    expect(localizer({ locale: { language: 'xx' } } as any)('library')).toBe('Library');
  });
});
