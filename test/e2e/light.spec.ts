import { expect, test } from '@playwright/test';
import { lib, load, openLibrary } from './helpers';

for (const theme of ['streamer', 'console', 'helm', 'reel']) {
  test(`light colours: ${theme}`, async ({ page }) => {
    await load(page, { theme, remember_theme: false, mode: 'light' });
    await openLibrary(page);
    expect(await page.evaluate(() => (window as any).el.shadowRoot.querySelector('ha-card').classList.contains('light'))).toBe(true);
    expect(await lib<boolean>(page, `(L) => L.querySelector('.lib').classList.contains('lt')`)).toBe(true);
    // the face of the player is light: its average colour is bright
    const bright = await page.evaluate((th) => {
      const R = (window as any).el.shadowRoot, el = th === 'helm' ? R.querySelector('.hm-bg') : th === 'console' ? R.querySelector('.console .panel') : th === 'reel' ? R.querySelector('.reel .panel') : R.querySelector('.streamer .panel');
      const bg = getComputedStyle(el).backgroundImage + ' ' + getComputedStyle(el).backgroundColor;
      const nums = [...bg.matchAll(/rgba?\((\d+), (\d+), (\d+)/g)].map((m) => (+m[1] + +m[2] + +m[3]) / 3);
      return Math.max(...nums);
    }, theme);
    expect(bright).toBeGreaterThan(200);
  });
}

test('mode auto follows Home Assistant', async ({ page }) => {
  await load(page, { theme: 'helm', remember_theme: false, mode: 'auto' });
  expect(await page.evaluate(() => (window as any).el.shadowRoot.querySelector('ha-card').classList.contains('light'))).toBe(false);
  await page.evaluate(() => { const w = window as any; w.hass = { ...w.hass, themes: { darkMode: false } }; w.el.hass = w.hass; });
  await expect.poll(() => page.evaluate(() => (window as any).el.shadowRoot.querySelector('ha-card').classList.contains('light'))).toBe(true);
});
