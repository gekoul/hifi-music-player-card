import { describe, expect, it } from 'vitest';
import { THEMES } from '../../src/themes/registry';
import { KIT, adoptCss, codeOf, fileOf, loadTheme } from '../../src/themes/loader';

// The loading itself runs in a browser: test/e2e/lazy-themes.spec.ts. These check the rules around it.
describe('theme loader', () => {
  it('has the code of the built-in themes without loading anything', async () => {
    for (const d of THEMES) {
      expect(codeOf(d.id)).toBe(d);
      expect(fileOf(d.id)).toBeUndefined();
      await expect(loadTheme(d.id)).resolves.toBe(d);
    }
  });
  it('refuses a theme it has no file for', async () => {
    expect(codeOf('nope')).toBeUndefined();
    await expect(loadTheme('nope')).rejects.toThrow(/no file/);
  });
  it('hands a theme file Lit, ui.ts and the parts', () => {
    expect(typeof KIT.lit.html).toBe('function');
    expect(typeof KIT.ui.pos).toBe('function');
    expect(typeof KIT.parts.transport).toBe('function');
  });
  it('adds a theme\'s CSS once: before the card\'s late rules, or first in the media browser', () => {
    const s = (n: string) => ({ n }) as unknown as CSSStyleSheet;
    const [base, late, theme, lib] = [s('base'), s('late'), s('theme'), s('lib')];
    const root = { adoptedStyleSheets: [base, late] } as unknown as ShadowRoot;
    adoptCss(root, [theme]);
    adoptCss(root, [theme, undefined]);
    expect(root.adoptedStyleSheets).toEqual([base, theme, late]);
    adoptCss(root, [lib], true);
    expect(root.adoptedStyleSheets).toEqual([lib, base, theme, late]);
  });
});
