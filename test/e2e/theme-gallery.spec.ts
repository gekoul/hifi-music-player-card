import { expect, test, type Page } from '@playwright/test';
import { load } from './helpers';

/**
 * The theme gallery (docs/plans/1.5.0-many-themes.md, step 4): "All themes…" in the theme menu opens a panel with a
 * search, style filters and a tile per theme; a tap uses the theme. Full screen on a phone.
 */
const gallery = (page: Page) => page.getByRole('dialog', { name: 'All themes' });
const tiles = (page: Page) => gallery(page).getByRole('option');
const shown = (page: Page) => page.evaluate(() => (window as any).el._theme as string);
const focused = (page: Page) => page.evaluate(() => (window as any).el.shadowRoot.activeElement?.getAttribute('aria-label') || (window as any).el.shadowRoot.activeElement?.className);
const BUILT_IN = ['Streamer', 'VU Console', 'Helm', 'Reel Deck', 'Winamp', 'Turntable', 'Cassette Deck', 'Aura'];

/** Opens the gallery the way a user does: the theme button, then All themes…. */
async function openGallery(page: Page) {
  await page.locator('.st').getByRole('button', { name: /^theme:/i }).click();
  await page.getByRole('menuitem', { name: /all themes/i }).click();
  await expect(gallery(page)).toBeVisible();
}

test('All themes… opens the gallery: every theme, the current one selected, the search focused', async ({ page }) => {
  const errors = await load(page, { themes: ['streamer'], remember_theme: false });
  await openGallery(page);
  await expect(tiles(page)).toHaveCount(8);
  expect(await tiles(page).evaluateAll((xs) => xs.map((x) => x.getAttribute('aria-label')))).toEqual(BUILT_IN);
  await expect(gallery(page).getByRole('option', { name: 'Streamer' })).toHaveAttribute('aria-selected', 'true');
  await expect(gallery(page).getByRole('searchbox')).toBeFocused();
  await expect(gallery(page).getByRole('menuitem')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('search and style filters narrow the tiles, together', async ({ page }) => {
  await load(page, { themes: ['streamer'], remember_theme: false });
  await openGallery(page);
  await gallery(page).getByRole('searchbox').fill('deck');
  expect(await tiles(page).evaluateAll((xs) => xs.map((x) => x.getAttribute('aria-label')))).toEqual(['Reel Deck', 'Cassette Deck']);
  await expect(gallery(page).getByRole('status')).toHaveText('2 found');
  // a style name finds its themes too
  await gallery(page).getByRole('searchbox').fill('colourful');
  expect(await tiles(page).evaluateAll((xs) => xs.map((x) => x.getAttribute('aria-label')))).toEqual(['Helm', 'Aura']);
  await gallery(page).getByRole('searchbox').fill('');
  await gallery(page).getByRole('button', { name: 'Minimal' }).click();
  await expect(gallery(page).getByRole('button', { name: 'Minimal' })).toHaveAttribute('aria-pressed', 'true');
  expect(await tiles(page).evaluateAll((xs) => xs.map((x) => x.getAttribute('aria-label')))).toEqual(['Streamer']);
  await gallery(page).getByRole('searchbox').fill('deck');
  await expect(tiles(page)).toHaveCount(0);
  await expect(gallery(page).getByRole('status')).toHaveText('No theme matches');
  await gallery(page).getByRole('button', { name: 'All', exact: true }).click();
  await expect(tiles(page)).toHaveCount(2);
});

test('keyboard: arrows move between tiles, Enter uses the theme, Escape closes and gives the focus back', async ({ page }) => {
  await load(page, { themes: ['streamer'], remember_theme: false });
  await openGallery(page);
  await page.keyboard.press('Escape');
  await expect(gallery(page)).toHaveCount(0);
  await expect.poll(() => focused(page)).toMatch(/^Theme: Streamer/);
  await openGallery(page);
  await gallery(page).getByRole('option', { name: 'Streamer' }).focus();
  await page.keyboard.press('ArrowRight');
  expect(await focused(page)).toBe('VU Console');
  await page.keyboard.press('End');
  expect(await focused(page)).toBe('Aura');
  await page.keyboard.press('Home');
  expect(await focused(page)).toBe('Streamer');
  // down moves by a row of the grid
  const cols = await tiles(page).evaluateAll((xs) => xs.filter((x) => (x as HTMLElement).offsetTop === (xs[0] as HTMLElement).offsetTop).length);
  await page.keyboard.press('ArrowDown');
  expect(await focused(page)).toBe(BUILT_IN[cols]);
  await page.keyboard.press('Enter');
  await expect.poll(() => shown(page)).toBe(['streamer', 'console', 'helm', 'reel', 'winamp', 'vinyl', 'cassette', 'aura'][cols]);
  await expect(gallery(page)).toHaveCount(0);
});

test('a click outside the panel closes it without changing the theme', async ({ page }) => {
  await load(page, { themes: ['streamer'], remember_theme: false });
  await openGallery(page);
  await page.mouse.click(5, 5);
  await expect(gallery(page)).toHaveCount(0);
  expect(await shown(page)).toBe('streamer');
});

test('light mode: a light panel', async ({ page }) => {
  await load(page, { mode: 'light', themes: ['streamer'], remember_theme: false });
  await openGallery(page);
  const bg = await page.evaluate(() => getComputedStyle((window as any).el.shadowRoot.querySelector('.gal-in')).backgroundColor);
  expect(bg).toBe('rgb(255, 255, 255)');
});

test('phone: the gallery fills the screen, two tiles to a row', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await load(page, { themes: ['streamer'], remember_theme: false }, 375);
  // the phone row opens the player (on its Library tab when there is a library); the Player tab has the theme menu
  await page.locator('.mn-open').click();
  const tab = page.getByRole('tab', { name: /player/i });
  if (await tab.count()) await tab.click();
  await page.locator('.dlg-in .tbtn').click();
  await page.getByRole('menuitem', { name: /all themes/i }).click();
  await expect(gallery(page)).toBeVisible();
  const box = await page.locator('.gal-in').boundingBox();
  expect(box && Math.round(box.width)).toBe(375);
  expect(box && Math.round(box.height)).toBe(760);
  const tops = await tiles(page).evaluateAll((xs) => xs.slice(0, 3).map((x) => (x as HTMLElement).offsetTop));
  expect(tops[0]).toBe(tops[1]);
  expect(tops[2]).toBeGreaterThan(tops[0]);
  await page.getByRole('option', { name: 'Aura' }).click();
  await expect.poll(() => shown(page)).toBe('aura');
});

test('theme_gallery: false: no gallery', async ({ page }) => {
  await load(page, { themes: ['streamer', 'helm'], theme_gallery: false, remember_theme: false });
  await page.locator('.st').getByRole('button', { name: /^theme:/i }).click();
  await expect(page.getByRole('menuitem', { name: /all themes/i })).toHaveCount(0);
  await page.evaluate(() => { (window as any).el._gal = true; });
  await expect(gallery(page)).toHaveCount(0);
});
