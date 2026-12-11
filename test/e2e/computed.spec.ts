import { expect, test, type Page } from '@playwright/test';
import { load } from './helpers';
import { CATALOGUE as DEFS } from '../../src/themes/catalogue';

/**
 * Style check for refactors that move CSS: the computed style of every element in the card (and the library drawer),
 * in every theme, dark and light, at the wide, compact and phone widths, with the theme menu, the Speakers panel and
 * the library open. Compared with a record taken before the refactor, so a moved rule that wins or loses where it did
 * not before shows up even where the screenshots do not look.
 * Local only, like pixels.spec.ts: `PIXELS=1 UPDATE=1 npx playwright test computed` on main records the baseline in
 * test/e2e/computed.spec.ts-snapshots/ (git-ignored); `PIXELS=1 npx playwright test computed` compares.
 */
const env = (globalThis as any).process?.env || {};
test.skip(!env.PIXELS, 'style check runs only with PIXELS=1');
// node's fs without @types/node (not a dependency of this project)
const fs = (globalThis as any).process?.getBuiltinModule?.('fs');

const DIR = 'test/e2e/computed.spec.ts-snapshots';
const THEMES = DEFS.map((d) => d.id);
const STATES = ['base', 'menu', 'speakers', 'library'] as const;

/** FNV-1a over the style text with lengths rounded to 0.1 px (sub-pixel text widths vary between runs); the same function runs in the page and here. */
const HASH = `(s) => { s = s.replace(/-?[0-9]+[.][0-9]+px/g, (n) => (Math.round(parseFloat(n) * 10) / 10) + 'px'); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }`;
const hash: (s: string) => string = (0, eval)(HASH);

/** Every element of the card's shadow root (and nested shadow roots) with its full computed style, keyed by a path.
 * Kept in the page as window.__cs; returns the hashes. */
const dump = (page: Page) => page.evaluate((H) => {
  const h = (0, eval)(H) as (s: string) => string;
  const out: Record<string, string> = {};
  const walk = (root: ParentNode, prefix: string) => {
    let i = 0;
    for (const e of root.querySelectorAll('*')) {
      const key = `${prefix}${i++}:${e.tagName.toLowerCase()}.${String(e.getAttribute('class') || '').trim().replace(/\s+/g, '.')}`;
      const cs = getComputedStyle(e);
      const v: string[] = [];
      for (let k = 0; k < cs.length; k++) { const p = cs[k]; v.push(`${p}:${cs.getPropertyValue(p)}`); }
      for (const pe of ['::before', '::after']) {
        const ps = getComputedStyle(e, pe);
        if (ps.content && ps.content !== 'none' && ps.content !== 'normal') for (let k = 0; k < ps.length; k++) { const p = ps[k]; v.push(`${pe}${p}:${ps.getPropertyValue(p)}`); }
      }
      out[key] = v.join(';');
      if (e.shadowRoot) walk(e.shadowRoot, key + '>');
    }
  };
  walk((window as any).el.shadowRoot, '');
  (window as any).__cs = out;
  return Object.fromEntries(Object.entries(out).map(([k, s]) => [k, h(s)]));
}, HASH);

for (const theme of THEMES) for (const mode of ['dark', 'light'] as const) for (const w of [1200, 720, 400]) for (const state of STATES) {
  test(`${theme} ${mode} ${w} ${state}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-09T12:00:00Z'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await load(page, { theme, mode, remember_theme: false, visualizer: 'off', transitions: false, reduced_motion: true }, w, state === 'speakers' ? '&group=1' : '');
    await page.waitForTimeout(250);
    const click = (sel: string) => page.evaluate((s) => { const b = (window as any).el.shadowRoot.querySelector(s); if (b) b.click(); return !!b; }, sel);
    if (state === 'menu' && !(await click('.tbtn'))) test.skip(true, 'no theme menu in this layout');
    if (state === 'speakers' && !(await click('.spkb'))) test.skip(true, 'no Speakers key in this layout');
    if (state === 'library') {
      const ok = await page.evaluate(() => { const t = (window as any).el.shadowRoot.querySelector('hifi-library')?.shadowRoot?.querySelector('.tog'); if (t) t.click(); return !!t; });
      if (!ok) test.skip(true, 'no library key in this layout');
      await page.waitForFunction(() => (window as any).el.shadowRoot.querySelector('hifi-library').shadowRoot.querySelectorAll('.col .r').length > 3);
    }
    await page.waitForTimeout(250);
    // web fonts change text boxes: wait until every font in use has loaded
    await page.waitForFunction(() => document.fonts.status === 'loaded');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(100);
    const now = await dump(page);
    const file = `${DIR}/${theme}-${mode}-${w}-${state}.json`;
    if (env.UPDATE) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(file, JSON.stringify(await page.evaluate(() => (window as any).__cs))); return; }
    const was: Record<string, string> = JSON.parse(fs.readFileSync(file, 'utf8'));
    const keys = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((k) => !(k in was) || !(k in now) || hash(was[k]) !== now[k]);
    const full: Record<string, string> = keys.length ? await page.evaluate((ks) => Object.fromEntries(ks.map((k) => [k, (window as any).__cs[k]])), keys.slice(0, 20)) : {};
    const diffs = keys.slice(0, 20).map((k) => {
      if (!(k in was) || !(k in now)) return `${k}: ${k in was ? 'gone' : 'new'}`;
      const split = (s: string) => new Map(s.split(';').map((x) => [x.slice(0, x.indexOf(':')), x]));
      const a = split(was[k]), b = split(full[k]);
      const props = [...new Set([...a.keys(), ...b.keys()])].filter((p) => a.get(p) !== b.get(p));
      return `${k}: ${props.slice(0, 6).map((p) => `${a.get(p) ?? p + ':∅'} → ${b.get(p) ?? '∅'}`).join(' | ')}`;
    });
    expect(diffs).toEqual([]);
  });
}
