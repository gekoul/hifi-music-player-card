import { expect, test, type Page } from '@playwright/test';
import { load } from './helpers';

/**
 * Themes outside the card file (src/themes/loader.ts). These run on the browser tests' build (test/build/, made by
 * test/build-test.ts), which adds a test-only theme, "lazytest" (test/fixtures/themes/), built into its own file the
 * way a shipped theme would be. The card is loaded as Home Assistant loads it: with a ?v=… query.
 */
const BUILD = '&build=test';
const FILE = /\/test\/build\/hifi-theme-lazytest\.[\w-]+\.js$/;
const card = (page: Page) => page.locator('.st');
const shown = (page: Page) => page.evaluate(() => (window as any).el._theme as string);

/** every request for a theme file or the card file */
function requests(page: Page) {
  const seen: string[] = [];
  page.on('request', (r) => { if (/hifi-(theme-|music-player-card)/.test(r.url())) seen.push(new URL(r.url()).pathname + new URL(r.url()).search); });
  return seen;
}

test('a configured theme outside the card file loads, with its CSS, and the card runs once', async ({ page }) => {
  const seen = requests(page);
  const errors = await load(page, { theme: 'lazytest' }, 1200, BUILD);
  await expect.poll(() => shown(page)).toBe('lazytest');
  await expect(page.locator('.st.lazytest')).toBeVisible();
  // its file was loaded from next to the card, once; the card file only once, with Home Assistant's ?v=
  expect(seen.filter((u) => FILE.test(u))).toHaveLength(1);
  expect(seen.filter((u) => u.includes('hifi-music-player-card.js'))).toEqual(['/test/build/hifi-music-player-card.js?v=1.0-test']);
  // its CSS is in the card, before the card's late rules (the last sheet)
  const css = await page.evaluate(() => {
    const sheets = [...(window as any).el.shadowRoot.adoptedStyleSheets] as CSSStyleSheet[];
    const i = sheets.findIndex((s) => [...s.cssRules].some((r) => r.cssText.includes('.lazytest')));
    return { i, n: sheets.length };
  });
  expect(css.i).toBeGreaterThan(-1);
  expect(css.i).toBeLessThan(css.n - 1);
  // it draws with the card's own parts: named controls, as the theme contract wants
  await expect(card(page).getByRole('button', { name: /^(play|pause)$/i })).toBeVisible();
  await expect(card(page).getByRole('button', { name: /^stop$/i })).toBeVisible();
  await expect(card(page).getByRole('slider', { name: /volume/i })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a theme outside the card file loads only when it is picked', async ({ page }) => {
  const seen = requests(page);
  const errors = await load(page, {}, 1200, BUILD);
  expect(await shown(page)).toBe('streamer');
  expect(seen.filter((u) => FILE.test(u))).toHaveLength(0);
  await card(page).getByRole('button', { name: /^theme:/i }).click();
  // not pinned (the default pins are the eight built-in themes): it is under All themes…
  await card(page).getByRole('menuitem', { name: /all themes/i }).click();
  await card(page).getByRole('menuitemradio', { name: /lazytest/i }).click();
  await expect.poll(() => shown(page)).toBe('lazytest');
  expect(seen.filter((u) => FILE.test(u))).toHaveLength(1);
  // back to a built-in theme and again: no second download
  await page.evaluate(() => (window as any).el._setTheme('helm'));
  await expect.poll(() => shown(page)).toBe('helm');
  await page.evaluate(() => (window as any).el._setTheme('lazytest'));
  await expect.poll(() => shown(page)).toBe('lazytest');
  expect(seen.filter((u) => FILE.test(u))).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('if the theme file cannot be loaded, the card keeps its theme and says which file is missing', async ({ page }) => {
  await page.route(FILE, (r) => r.fulfill({ status: 404, body: 'not found' }));
  const errors = await load(page, { theme: 'lazytest' }, 1200, BUILD);
  const note = page.locator('.tnote');
  await expect(note).toBeVisible();
  await expect(note).toHaveAttribute('role', 'status');
  await expect(note).toContainText(/hifi-theme-lazytest\.[\w-]+\.js/);
  expect(await shown(page)).toBe('streamer');
  await expect(card(page).getByRole('button', { name: /^(play|pause)$/i })).toBeVisible();
  // picking another theme clears the message
  await page.evaluate(() => (window as any).el._setTheme('helm'));
  await expect(note).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('two cards on one page load the theme file once', async ({ page }) => {
  const seen = requests(page);
  await load(page, { theme: 'lazytest' }, 1200, BUILD);
  await page.evaluate(() => {
    const w = window as any, b = document.createElement('hifi-music-player-card') as any;
    b.setConfig({ type: 'custom:hifi-music-player-card', outputs: 'auto', theme: 'lazytest', remember_theme: false });
    b.hass = w.hass; document.getElementById('w')!.appendChild(b); w.el2 = b;
  });
  await expect.poll(() => page.evaluate(() => (window as any).el2._theme)).toBe('lazytest');
  expect(seen.filter((u) => FILE.test(u))).toHaveLength(1);
  // each card has the theme's CSS in its own shadow root
  expect(await page.evaluate(() => [...(window as any).el2.shadowRoot.adoptedStyleSheets].some((s: CSSStyleSheet) => [...s.cssRules].some((r) => r.cssText.includes('.lazytest'))))).toBe(true);
});
