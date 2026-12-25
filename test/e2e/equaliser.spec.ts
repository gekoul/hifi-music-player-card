import { expect, test, type Page } from '@playwright/test';
import { load } from './helpers';

// The equaliser of This browser: the EQ key and its panel.
const THEMES = ['streamer', 'console', 'helm', 'reel', 'winamp', 'vinyl', 'cassette', 'aura'];
const sr = <R = any>(page: Page, fn: string) => page.evaluate(`(${fn})(window.el.shadowRoot)`) as Promise<R>;
const pick = (page: Page, browser: boolean) => page.evaluate((b) => { const el = (window as any).el; el._pick(el._outputs.findIndex((o: any) => !!o.browser === b)); }, browser);
const eq = (page: Page) => page.evaluate(() => (window as any).__hifiWebPlayer.eq);
const open = async (page: Page, theme = 'streamer', width = 1200) => {
  const errors = await load(page, { theme, remember_theme: false }, width);
  await pick(page, true);
  await page.locator('.eqb').first().click();
  await expect(page.locator('.eqp')).toBeVisible();
  return errors;
};

for (const theme of THEMES) for (const w of [1200, 720]) {
  test(`${theme} ${w}px: the EQ key is there for This browser only, and opens the panel`, async ({ page }) => {
    const errors = await load(page, { theme, remember_theme: false }, w);
    await expect(page.locator('.eqb')).toHaveCount(0);
    await pick(page, true);
    await expect(page.locator('.eqb')).toHaveCount(1);
    const b = (await page.locator('.eqb').boundingBox())!;
    expect(b.width).toBeGreaterThan(20);
    // the letters fit in the key
    expect(await page.locator('.eqb').evaluate((x) => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect().width - x.getBoundingClientRect().width; })).toBeLessThan(0);
    await page.locator('.eqb').click();
    await expect(page.getByRole('dialog', { name: 'Equaliser' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.eqp')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('presets, a band, Loudness and Reset; kept over a reload', async ({ page }) => {
  await open(page);
  const on = () => sr(page, `(R) => [...R.querySelectorAll('.eqp [aria-pressed=true]')].map((b) => b.textContent.trim())`);
  expect(await on()).toEqual(['Flat']);
  await page.getByRole('button', { name: 'Bass', exact: true }).click();
  expect((await eq(page)).g).toEqual([6, 3, 0, 0, 1]);
  await expect.poll(on).toEqual(['Bass']);
  const band = page.getByRole('slider', { name: '1 kHz' });
  await band.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  expect((await eq(page)).g).toEqual([6, 3, 2, 0, 1]);
  await expect.poll(on).toEqual([]);
  await page.getByRole('button', { name: 'Loudness' }).click();
  await expect.poll(on).toEqual(['Loudness']);
  await load(page, { theme: 'streamer', remember_theme: false });
  expect(await eq(page)).toEqual({ g: [6, 3, 2, 0, 1], loud: true });
  await pick(page, true);
  expect(await page.locator('.eqb').getAttribute('class')).toContain('on');
  await page.locator('.eqb').click();
  await page.getByRole('button', { name: 'Reset' }).click();
  expect(await eq(page)).toEqual({ g: [0, 0, 0, 0, 0], loud: false });
});

test('dragging a band up raises it', async ({ page }) => {
  await open(page);
  const b = (await page.getByRole('slider', { name: '60 Hz' }).boundingBox())!;
  expect(b.height).toBeGreaterThan(b.width);
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, b.y + 12, { steps: 5 }); await page.mouse.up();
  expect((await eq(page)).g[0]).toBeGreaterThan(8);
});

test('the meters show the adjusted sound', async ({ page }) => {
  await open(page);
  await page.evaluate(() => (window as any).__hifiWebPlayer.load([{ url: '/stream/tone.wav', title: 'Tone' }]));
  const level = () => page.evaluate(() => (window as any).__hifiWebPlayer.levels(8)?.l ?? 0);
  await expect.poll(level).toBeGreaterThan(0.1);
  await page.waitForTimeout(300);
  const flat = await level();
  // the test tone is 159 Hz: turn the low bands down
  await page.evaluate(() => (window as any).__hifiWebPlayer.setEq({ g: [-12, -12, 0, 0, 0], loud: false }));
  await expect.poll(level).toBeLessThan(flat - 0.08);
});

test('a station the browser must play directly: the panel says it cannot be adjusted', async ({ page }) => {
  await open(page);
  await expect(page.locator('.eqp [role=status]')).toHaveCount(0);
  await page.evaluate(() => (window as any).__hifiWebPlayer.load([{ url: '/stream/tone.wav', title: 'Radio', cross: true, live: true }]));
  await expect(page.locator('.eqp [role=status]')).toContainText('does not allow');
});

test('phone: the panel fits', async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 760 });
  await load(page, { theme: 'streamer', remember_theme: false }, 360);
  await pick(page, true);
  await sr(page, `(R) => R.querySelector('.mn-open').click()`);
  await page.getByRole('tab', { name: /player/i }).click();
  await page.locator('.eqb').click();
  expect(await sr(page, `(R) => { const p = R.querySelector('.eqp .spk-in'); return p.scrollWidth - p.clientWidth; }`)).toBeLessThanOrEqual(0);
});
