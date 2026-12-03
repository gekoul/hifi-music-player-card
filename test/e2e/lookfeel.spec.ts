import { expect, test, type Page } from '@playwright/test';
import { load } from './helpers';

const sr = <T = any>(page: Page, fn: string) => page.evaluate(`(${fn})(window.el.shadowRoot)`) as Promise<T>;
const ID = 'media_player.wiim_pro_6a20';
/** Changes attributes (and optionally the state) of the harness's playing player. */
const setPlayer = (page: Page, attrs: Record<string, unknown>, state?: string) => page.evaluate(([id, at, stt]) => {
  const w = window as any, old = w.hass.states[id];
  w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...old, state: stt || old.state, attributes: { ...old.attributes, ...at } } } };
  w.el.hass = w.hass;
}, [ID, attrs, state] as const);

// ── 10 · spectrum styles ──
for (const style of ['led', 'mirror', 'bars'] as const) {
  test(`spectrum style ${style} draws the spectrum`, async ({ page }) => {
    const errors = await load(page, { theme: 'streamer', remember_theme: false, visualizer: 'animated', spectrum_style: style });
    await expect.poll(() => sr(page, `(R) => R.querySelector('[data-cv="spc"]').dataset.sty`)).toBe(style);
    // something is lit: non-transparent pixels in the canvas
    await expect.poll(() => sr<number>(page, `(R) => { const c = R.querySelector('[data-cv="spc"]'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n; }`)).toBeGreaterThan(200);
    expect(errors).toEqual([]);
  });
}

// ── 1 · mechanical keys ──
for (const theme of ['console', 'reel'] as const) {
  test(`${theme}: PLAY stays down while paused, PAUSE latches, STOP springs back, keys vibrate`, async ({ page }) => {
    await page.addInitScript(() => { (window as any).buzzes = 0; Object.defineProperty(navigator, 'vibrate', { value: () => { (window as any).buzzes++; return true; }, configurable: true }); });
    const errors = await load(page, { theme, remember_theme: false });
    const pressed = () => sr<Record<string, string | null>>(page, `(R) => Object.fromEntries([...R.querySelectorAll('.st .ck.mech')].map((b) => [b.textContent.replace(/[^A-Z]/g, ''), b.getAttribute('aria-pressed')]))`);
    let p = await pressed();
    expect(p.PLAY).toBe('true'); expect(p.PAUSE).toBe('false'); expect(p.STOP).toBe(null);
    await setPlayer(page, {}, 'paused');
    await expect.poll(async () => { p = await pressed(); return [p.PLAY, p.PAUSE]; }).toEqual(['true', 'true']);
    await setPlayer(page, {}, 'idle');
    await expect.poll(async () => { p = await pressed(); return [p.PLAY, p.PAUSE, p.STOP]; }).toEqual(['false', 'false', null]);
    await sr(page, `(R) => [...R.querySelectorAll('.st .ck.mech')].find((b) => b.textContent.includes('NEXT')).click()`);
    expect(await page.evaluate(() => (window as any).buzzes)).toBe(1);
    expect(errors).toEqual([]);
  });
}

test('haptics: false: no vibration', async ({ page }) => {
  await page.addInitScript(() => { (window as any).buzzes = 0; Object.defineProperty(navigator, 'vibrate', { value: () => { (window as any).buzzes++; return true; }, configurable: true }); });
  await load(page, { theme: 'reel', remember_theme: false, haptics: false });
  await sr(page, `(R) => [...R.querySelectorAll('.st .ck.mech')].find((b) => b.textContent.includes('NEXT')).click()`);
  expect(await page.evaluate(() => (window as any).buzzes)).toBe(0);
});

// ── 4 · track change ──
const GHOST: Record<string, string> = { streamer: '.tx-gone', console: '.tx-wo', helm: '.tx-hold', reel: '.tx-peel' };
for (const [theme, sel] of Object.entries(GHOST)) {
  test(`${theme}: a new track animates in and the old one out, then the old one is gone`, async ({ page }) => {
    const errors = await load(page, { theme, remember_theme: false });
    expect(await sr(page, `(R) => !!R.querySelector('${sel}')`)).toBe(false);
    await setPlayer(page, { media_title: 'Money for Nothing' });
    await expect.poll(() => sr(page, `(R) => R.querySelector('${sel}')?.textContent || ''`)).toMatch(/brothers in arms/i);
    await expect.poll(() => sr(page, `(R) => !!R.querySelector('${sel}')`), { timeout: 3000 }).toBe(false);
    expect(await sr<string>(page, `(R) => R.querySelector('.st').textContent`)).toMatch(/money for nothing/i);
    expect(errors).toEqual([]);
  });
}

test('track change: compact layout slides the new title in', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false }, 720);
  await setPlayer(page, { media_title: 'Money for Nothing' });
  await expect.poll(() => sr(page, `(R) => R.querySelector('.cp-title')?.classList.contains('tx-up')`)).toBe(true);
});

for (const cfg of [{ reduced_motion: true }, { transitions: false }]) {
  test(`track change: no animation with ${JSON.stringify(cfg)}`, async ({ page }) => {
    await load(page, { theme: 'reel', remember_theme: false, ...cfg });
    await setPlayer(page, { media_title: 'Money for Nothing' });
    await expect.poll(() => sr<string>(page, `(R) => R.querySelector('.r-title').textContent`)).toBe('Money for Nothing');
    expect(await sr(page, `(R) => !!R.querySelector('.tx-peel, .tx-stick')`)).toBe(false);
  });
}
