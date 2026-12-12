import { expect, test, type Page } from '@playwright/test';
import { load } from './helpers';

/**
 * The editor's theme picker (docs/plans/1.5.0-many-themes.md, step 5), on the Look tab: a strip of the pinned themes
 * (`themes`, in menu order) and a gallery of every theme: a tap makes a theme the default (`theme`), the pin key pins it.
 */
async function look(page: Page, cfg: Record<string, unknown> = {}) {
  await load(page, {}, 1200);
  await page.evaluate((c) => {
    const w = window as any;
    const ed = document.createElement('hifi-music-player-card-editor') as any;
    ed.setConfig(c); ed.hass = w.hass; w.ed = ed; w.edCfg = null;
    ed.addEventListener('config-changed', (e: any) => { w.edCfg = e.detail.config; });
    document.body.appendChild(ed);
    ed._setAll(true); ed._tab = 'look';
  }, { type: 'custom:hifi-music-player-card', ...cfg });
  await page.waitForFunction(() => (window as any).ed.shadowRoot?.querySelector('.eg'));
}
const ed = (page: Page) => page.locator('hifi-music-player-card-editor');
const cfg = (page: Page) => page.evaluate(() => (window as any).edCfg);
const names = (page: Page) => ed(page).locator('.et .em').evaluateAll((xs) => xs.map((x) => x.getAttribute('aria-label')!.replace(': make it the default', '')));
const BUILT_IN = ['Streamer', 'VU Console', 'Helm', 'Reel Deck', 'Winamp', 'Turntable', 'Cassette Deck', 'Aura'];

test('nothing pinned: the built-in themes are used, Streamer is the default, the form has no theme fields', async ({ page }) => {
  await look(page);
  await expect(ed(page).locator('.pins')).toContainText('None pinned');
  expect(await names(page)).toEqual(BUILT_IN);
  await expect(ed(page).getByRole('button', { name: 'Streamer: make it the default' })).toHaveAttribute('aria-pressed', 'true');
  await expect(ed(page).locator('.pk.on')).toHaveCount(0);
  // the old dropdown and checkbox list are gone from the form
  expect(await page.evaluate(() => [...(window as any).ed.shadowRoot.querySelectorAll('ha-form')].some((f: any) => f.schema?.some((s: any) => s.name === 'theme' || s.name === 'themes')))).toBe(false);
});

test('pin keys pin in order; the strip reorders and unpins', async ({ page }) => {
  await look(page);
  await ed(page).getByRole('button', { name: 'Pin Helm', exact: true }).click();
  await ed(page).getByRole('button', { name: 'Pin Aura', exact: true }).click();
  expect((await cfg(page)).themes).toEqual(['helm', 'aura']);
  await expect(ed(page).getByRole('button', { name: 'Pin Helm', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await ed(page).getByRole('button', { name: 'Move Aura earlier' }).click();
  expect((await cfg(page)).themes).toEqual(['aura', 'helm']);
  await expect(ed(page).getByRole('button', { name: 'Move Aura earlier' })).toBeDisabled();
  await ed(page).getByRole('button', { name: 'Unpin Helm' }).click();
  expect((await cfg(page)).themes).toEqual(['aura']);
  // the pin key unpins too; with none left the option is removed, so the card uses its default
  await ed(page).getByRole('button', { name: 'Pin Aura', exact: true }).click();
  expect('themes' in (await cfg(page))).toBe(false);
});

test('a tap on a tile makes it the default theme', async ({ page }) => {
  await look(page, { themes: ['helm', 'streamer'] });
  // with no theme set, the default is the first pinned one
  await expect(ed(page).locator('.et.d .nm2')).toContainText('Helm');
  await ed(page).getByRole('button', { name: 'VU Console: make it the default' }).click();
  expect((await cfg(page)).theme).toBe('console');
  await expect(ed(page).locator('.et.d .nm2')).toContainText('VU Console');
  await expect(ed(page).locator('.dflt')).toHaveCount(1);
});

test('search and style filters, as on the card', async ({ page }) => {
  await look(page);
  await ed(page).getByRole('searchbox').fill('deck');
  expect(await names(page)).toEqual(['Reel Deck', 'Cassette Deck']);
  await expect(ed(page).getByRole('status')).toHaveText('2 found');
  await ed(page).getByRole('searchbox').fill('');
  await ed(page).getByRole('button', { name: 'Minimal' }).click();
  expect(await names(page)).toEqual(['Streamer']);
});

test('with theme_gallery off, a default that is not pinned is flagged', async ({ page }) => {
  await look(page, { themes: ['helm', 'streamer'], theme: 'aura', theme_gallery: false });
  await expect(ed(page).locator('.warn')).toContainText('uses Helm (the first pinned theme) instead of Aura');
  await expect(ed(page).locator('.et.d .nm2')).toContainText('Helm');
});

test('arrow keys move between tiles', async ({ page }) => {
  await look(page);
  await ed(page).getByRole('button', { name: 'Streamer: make it the default' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(ed(page).getByRole('button', { name: 'VU Console: make it the default' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(ed(page).getByRole('button', { name: 'Streamer: make it the default' })).toBeFocused();
});
