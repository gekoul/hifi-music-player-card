import { expect, test, type Page } from '@playwright/test';
import { load } from './helpers';

// no Node types in this project, hence getBuiltinModule
const SCALE: { id: string; tags: string[]; author?: string }[] = JSON.parse((globalThis as any).process.getBuiltinModule('fs').readFileSync('test/fixtures/scale-themes.json', 'utf8'));

/**
 * Many themes (docs/plans/1.5.0-many-themes.md, "Checks at scale"): the card built with 200 made-up catalogue entries
 * next to the 8 built-in ones (test/build-scale/, ?build=scale). The menu stays short, and the gallery, its search and
 * filters, its keys and the editor's picker stay right and quick. The made-up themes have no theme file: none is used.
 */
const ALL = 8 + SCALE.length;
const scale = (page: Page, cfg: Record<string, unknown> = {}) => load(page, { remember_theme: false, ...cfg }, 1200, '&build=scale');
const gallery = (page: Page) => page.getByRole('dialog', { name: 'All themes' });
const tiles = (page: Page) => gallery(page).getByRole('option');
/** what a step took, in the test report: the bounds below only catch a slowdown that people would feel */
const took = (what: string, ms: number) => test.info().annotations.push({ type: 'timing', description: `${what}: ${ms} ms` });

async function openGallery(page: Page) {
  await page.locator('.st').getByRole('button', { name: /^theme:/i }).click();
  const t0 = Date.now();
  await page.getByRole('menuitem', { name: /all themes/i }).click();
  await expect(tiles(page)).toHaveCount(ALL);
  return Date.now() - t0;
}

test('the theme menu stays short: the built-in themes, then All themes… with the count', async ({ page }) => {
  const errors = await scale(page);
  await page.locator('.st').getByRole('button', { name: /^theme:/i }).click();
  await expect(page.locator('.st').getByRole('menuitemradio')).toHaveCount(8);
  await expect(page.getByRole('menuitem', { name: `All themes (${ALL})` })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the gallery opens with every theme, quickly; search and style filters narrow it', async ({ page }) => {
  const errors = await scale(page);
  const open = await openGallery(page);
  took('gallery open', open);
  expect(open).toBeLessThan(3000);
  // every tile keeps its height, the first and the last (not laid out yet: content-visibility), and the grid scrolls;
  // rows of a fixed-height grid used to shrink to almost nothing once the tiles no longer fitted
  const h = await tiles(page).evaluateAll((xs) => [xs[0], xs[xs.length - 1]].map((x) => Math.round(x.getBoundingClientRect().height)));
  expect(Math.min(...h)).toBeGreaterThan(90);
  expect(await gallery(page).getByRole('listbox').evaluate((g) => g.scrollHeight > g.clientHeight + 1000)).toBe(true);

  const t0 = Date.now();
  await gallery(page).getByRole('searchbox').fill('scale19');
  await expect(gallery(page).getByRole('status')).toHaveText('10 found');
  took('search', Date.now() - t0);
  expect(Date.now() - t0).toBeLessThan(1500);
  await gallery(page).getByRole('searchbox').fill('scale tester');
  await expect(gallery(page).getByRole('status')).toHaveText(`${SCALE.filter((x) => x.author).length} found`);

  await gallery(page).getByRole('searchbox').fill('');
  await gallery(page).getByRole('button', { name: 'Minimal' }).click();
  // Streamer, and the made-up themes tagged minimal
  await expect(tiles(page)).toHaveCount(1 + SCALE.filter((x) => x.tags.includes('minimal')).length);
  expect(errors).toEqual([]);
});

test('keyboard reaches the last of 208 tiles and back', async ({ page }) => {
  await scale(page);
  await openGallery(page);
  await gallery(page).getByRole('option', { name: 'Streamer' }).focus();
  await page.keyboard.press('End');
  await expect(gallery(page).getByRole('option', { name: SCALE[SCALE.length - 1].id })).toBeFocused();
  await expect(gallery(page).getByRole('option', { name: SCALE[SCALE.length - 1].id })).toBeInViewport();
  await page.keyboard.press('Home');
  await expect(gallery(page).getByRole('option', { name: 'Streamer' })).toBeFocused();
});

test('the editor lists every theme, pins one far down the list, and filters', async ({ page }) => {
  await scale(page);
  await page.evaluate(() => {
    const w = window as any;
    const ed = document.createElement('hifi-music-player-card-editor') as any;
    ed.setConfig({ type: 'custom:hifi-music-player-card' }); ed.hass = w.hass; w.ed = ed; w.edCfg = null;
    ed.addEventListener('config-changed', (e: any) => { w.edCfg = e.detail.config; });
    document.body.appendChild(ed);
    ed._setAll(true); ed._tab = 'look';
  });
  const ed = page.locator('hifi-music-player-card-editor');
  await expect(ed.locator('.et')).toHaveCount(ALL);
  await ed.getByRole('button', { name: 'Pin scale150', exact: true }).click();
  expect(await page.evaluate(() => (window as any).edCfg.themes)).toEqual(['scale150']);
  await ed.getByRole('searchbox').fill('scale15');
  await expect(ed.locator('.et')).toHaveCount(10);
});
