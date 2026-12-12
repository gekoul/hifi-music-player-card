import { expect, test, type Page } from '@playwright/test';
import { load } from './helpers';

/**
 * The theme menu (docs/plans/1.5.0-many-themes.md, step 3): the pinned themes (the card's `themes`), up to three
 * picked lately on this browser, and "All themes…". With no `themes` and nothing picked it is the plain list of the
 * eight built-in themes it always was.
 */
const card = (page: Page) => page.locator('.st');
const open = (page: Page) => card(page).getByRole('button', { name: /^theme:/i }).click();
const menu = (page: Page) => card(page).getByRole('menu');
const radios = (page: Page) => menu(page).getByRole('menuitemradio');
const all = (page: Page) => menu(page).getByRole('menuitem', { name: /all themes/i });
const shown = (page: Page) => page.evaluate(() => (window as any).el._theme as string);
const BUILT_IN = ['Streamer', 'VU Console', 'Helm', 'Reel Deck', 'Winamp', 'Turntable', 'Cassette Deck', 'Aura'];

test('with no pinned themes the menu is the plain list of the eight built-in themes', async ({ page }) => {
  await load(page, { remember_theme: false });
  await open(page);
  await expect(radios(page)).toHaveText(BUILT_IN);
  await expect(menu(page).getByRole('group')).toHaveCount(0);
  await expect(all(page)).toHaveCount(0);
});

test('pinned themes in the configured order, then "All themes…", which lists every theme', async ({ page }) => {
  const errors = await load(page, { themes: ['helm', 'streamer'], theme: 'helm', remember_theme: false });
  await open(page);
  await expect(menu(page).getByRole('group', { name: 'Pinned' }).getByRole('menuitemradio')).toHaveText(['Helm', 'Streamer']);
  await expect(all(page)).toHaveAccessibleName('All themes (8)');
  await all(page).click();
  await expect(menu(page).getByRole('group', { name: 'All themes' }).getByRole('menuitemradio')).toHaveText(BUILT_IN);
  // the focus goes to the first item ("Back"), and Back returns to the short menu
  await expect(menu(page).getByRole('menuitem', { name: /back/i })).toBeFocused();
  await menu(page).getByRole('menuitem', { name: /back/i }).click();
  await expect(all(page)).toBeVisible();
  // a theme that isn't pinned can be picked from there
  await all(page).click();
  await menu(page).getByRole('menuitemradio', { name: 'Aura' }).click();
  await expect.poll(() => shown(page)).toBe('aura');
  await expect(menu(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('"Recent" lists up to three themes picked on this browser that aren\'t pinned, the latest first', async ({ page }) => {
  await load(page, { themes: ['helm', 'streamer'], remember_theme: false });
  for (const t of ['aura', 'reel', 'helm', 'vinyl', 'winamp']) await page.evaluate((x) => (window as any).el._setTheme(x), t);
  await open(page);
  await expect(menu(page).getByRole('group', { name: 'Recent' }).getByRole('menuitemradio')).toHaveText(['Winamp', 'Turntable', 'Reel Deck']);
  // the current theme is ticked wherever it appears
  await expect(menu(page).getByRole('menuitemradio', { name: 'Winamp' })).toHaveAttribute('aria-checked', 'true');
  // kept per browser: a new card with the same players sees the same list
  await page.reload();
  await page.waitForFunction(() => (window as any).el?.shadowRoot?.querySelector('ha-card'));
  await page.evaluate(() => (window as any).el.setConfig({ type: 'custom:hifi-music-player-card', outputs: 'auto', browser_player: true, themes: ['helm', 'streamer'], remember_theme: false }));
  await open(page);
  await expect(menu(page).getByRole('group', { name: 'Recent' }).getByRole('menuitemradio')).toHaveText(['Winamp', 'Turntable', 'Reel Deck']);
});

test('theme_gallery: false keeps the card to its pinned themes', async ({ page }) => {
  await load(page, { themes: ['helm', 'streamer'], theme: 'aura', theme_gallery: false, remember_theme: false });
  // a configured theme that isn't pinned falls back to the first pinned one
  expect(await shown(page)).toBe('helm');
  await open(page);
  await expect(radios(page)).toHaveText(['Helm', 'Streamer']);
  await expect(all(page)).toHaveCount(0);
  await expect(menu(page).getByRole('group')).toHaveCount(0);
});

test('one pinned theme: the menu is there only to reach the others', async ({ page }) => {
  await load(page, { themes: ['streamer'], remember_theme: false });
  await open(page);
  await expect(radios(page)).toHaveText(['Streamer']);
  await expect(all(page)).toBeVisible();
  await page.evaluate(() => (window as any).el.setConfig({ type: 'custom:hifi-music-player-card', outputs: 'auto', themes: ['streamer'], theme_gallery: false }));
  await expect(card(page).getByRole('button', { name: /^theme:/i })).toHaveCount(0);
});

test('the arrow keys move through every part of the menu', async ({ page }) => {
  await load(page, { themes: ['helm', 'streamer'], remember_theme: false });
  await page.evaluate(() => (window as any).el._setTheme('aura'));
  await open(page);
  await radios(page).first().focus();
  const names: string[] = [];
  for (let i = 0; i < 4; i++) {
    names.push(await page.evaluate(() => (window as any).el.shadowRoot.activeElement?.textContent.replace(/\s+/g, ' ').trim()));
    await page.keyboard.press('ArrowDown');
  }
  expect(names).toEqual(['Helm', 'Streamer', 'Aura', 'All themes…8 ›']);
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
});

test('in light mode the menu is light; themes with a menu of their own keep it', async ({ page }) => {
  const bg = () => page.evaluate(() => getComputedStyle((window as any).el.shadowRoot.querySelector('.tlist')).backgroundColor);
  await load(page, { mode: 'light', theme: 'streamer', themes: ['streamer', 'helm'], remember_theme: false });
  await open(page);
  expect(await bg()).toBe('rgb(255, 255, 255)');
  const ink = await page.evaluate(() => getComputedStyle((window as any).el.shadowRoot.querySelector('.tlist [role=menuitemradio]:not(.on)')).color);
  expect(ink).toBe('rgb(21, 23, 26)');
  await open(page); // closes it
  await expect(menu(page)).toHaveCount(0);
  await page.evaluate(() => (window as any).el._setTheme('helm'));
  await open(page);
  expect(await bg()).toBe('rgb(243, 238, 230)');
  // Aura's menu stays dark, with its light text
  await open(page);
  await page.evaluate(() => (window as any).el._setTheme('aura'));
  await open(page);
  expect(await bg()).toBe('rgba(10, 15, 25, 0.95)');
  expect(await page.evaluate(() => getComputedStyle((window as any).el.shadowRoot.querySelector('.tlist [role=menuitemradio]:not(.on)')).color)).toBe('rgb(228, 230, 232)');
});
