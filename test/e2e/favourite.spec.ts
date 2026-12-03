import { expect, test } from '@playwright/test';
import { calls, load } from './helpers';

for (const theme of ['streamer', 'console', 'helm', 'reel']) {
  test(`favourite the playing track: ${theme}`, async ({ page }) => {
    await load(page, { theme, remember_theme: false });
    const fav = (js: string) => page.evaluate(`(() => { const R = el.shadowRoot; const b = R.querySelector('.fav') || [...R.querySelectorAll('button')].find((x) => /favourite/i.test(x.getAttribute('aria-label') || '')); return (${js}); })()`);
    expect(await fav('!!b')).toBe(true);
    await fav('b.click()');
    await expect.poll(async () => (await calls(page)).find((c: any[]) => c[0] === 'button')).toEqual(['button', 'press', { entity_id: 'button.wiim_attic_favorite_current_song' }]);
    await expect.poll(() => fav(`(R.querySelector('.fav') || [...R.querySelectorAll('button')].find((x) => /favourite/i.test(x.getAttribute('aria-label') || ''))).textContent`)).toContain('♥');
  });
}

test('no favourite button for This browser or players without one', async ({ page }) => {
  await load(page);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('browser')).click());
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => !!(window as any).el.shadowRoot.querySelector('.fav'))).toBe(false);
});
