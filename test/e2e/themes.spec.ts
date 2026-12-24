import { expect, test } from '@playwright/test';
import { calls, clearCalls, load } from './helpers';

const sr = (page: any, fn: string) => page.evaluate(`(() => { const R = el.shadowRoot; return (${fn})(R); })()`);

test('theme menu lists all themes with swatches and switches theme', async ({ page }) => {
  const errors = await load(page, { remember_theme: false });
  await sr(page, `(R) => R.querySelector('.tbtn').click()`);
  const items = await sr(page, `(R) => [...R.querySelectorAll('.tlist [role=menuitemradio]')].map((b) => b.textContent.trim())`);
  expect(items).toEqual(['Streamer', 'VU Console', 'Helm', 'Reel Deck', 'Winamp', 'Turntable', 'Cassette Deck', 'Aura']);
  const swatchSizes = await sr(page, `(R) => [...R.querySelectorAll('.tlist [role=menuitemradio]')].map((b) => b.querySelectorAll('.sw3 i').length)`);
  expect(swatchSizes).toEqual(items.map(() => 3));
  await sr(page, `(R) => [...R.querySelectorAll('.tlist button')].find((b) => b.textContent.includes('Helm')).click()`);
  await expect.poll(() => sr(page, `(R) => !!R.querySelector('.st.helm .hm-tt')`)).toBe(true);
  expect(await sr(page, `(R) => R.querySelector('.tlist')`)).toBe(null);
  expect(errors).toEqual([]);
});

test('themes option limits the menu; Escape closes it', async ({ page }) => {
  await load(page, { themes: ['streamer', 'helm'], remember_theme: false });
  await sr(page, `(R) => R.querySelector('.tbtn').click()`);
  const items = page.getByRole('menuitemradio');
  await expect(items).toHaveText(['Streamer', 'Helm']);
  await sr(page, `(R) => R.querySelector('.tlist button').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }))`);
  await expect.poll(() => sr(page, `(R) => R.querySelector('.tlist')`)).toBe(null);
});

test('the old spelling aurora shows Aura, in theme and in themes', async ({ page }) => {
  const errors = await load(page, { theme: 'aurora', themes: ['streamer', 'aurora'], remember_theme: false });
  await expect.poll(() => sr(page, `(R) => !!R.querySelector('.st.aura')`)).toBe(true);
  await sr(page, `(R) => R.querySelector('.tbtn').click()`);
  await expect(page.getByRole('menuitemradio')).toHaveText(['Streamer', 'Aura']);
  expect(errors).toEqual([]);
});

test('Helm: transport, volume segments and library key work', async ({ page }) => {
  const errors = await load(page, { theme: 'helm', remember_theme: false });
  await expect(page.locator('hifi-music-player-card')).toContainText('BROTHERS IN ARMS');
  await clearCalls(page);
  await sr(page, `(R) => [...R.querySelectorAll('.hm-key')].find((b) => b.textContent.includes('NEXT')).click()`);
  // a real mouse click on the 12th of 24 segments (pointer events, not element.click())
  await page.locator('[data-vseg="11"]').click();
  await expect.poll(() => calls(page)).toEqual([
    ['media_player', 'media_next_track', { entity_id: 'media_player.wiim_pro_6a20' }],
    ['media_player', 'volume_set', { entity_id: 'media_player.wiim_pro_6a20', volume_level: 0.5 }],
  ]);
  await sr(page, `(R) => R.querySelector('.hm-lib').click()`);
  await expect.poll(() => sr(page, `(R) => !!R.querySelector('hifi-library').shadowRoot.querySelector('.mill')`)).toBe(true);
  expect(errors).toEqual([]);
});

for (const [w, sel] of [[720, '.cp.helm'], [400, '.mn.helm']] as const) {
  test(`Helm at ${w}px uses its own compact style`, async ({ page }) => {
    await load(page, { theme: 'helm', remember_theme: false }, w);
    await expect.poll(() => sr(page, `(R) => !!R.querySelector('${sel}')`)).toBe(true);
  });
}

test('Helm: dragging along the volume bar follows the pointer', async ({ page }) => {
  await load(page, { theme: 'helm', remember_theme: false });
  await clearCalls(page);
  const bar = await page.locator('.hm-vseg').boundingBox();
  await page.mouse.move(bar!.x + 5, bar!.y + bar!.height / 2);
  await page.mouse.down();
  await page.mouse.move(bar!.x + bar!.width * 0.74, bar!.y + bar!.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => calls(page)).toEqual([['media_player', 'volume_set', { entity_id: 'media_player.wiim_pro_6a20', volume_level: 0.75 }]]);
});

test('Helm: long titles wrap onto two lines and side blocks hide unknown values', async ({ page }) => {
  await load(page, { theme: 'helm', remember_theme: false });
  await page.evaluate(() => { const w = window as any, id = 'media_player.wiim_pro_6a20', st = w.hass.states[id];
    w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...st, attributes: { ...st.attributes, media_title: 'Dostlar bizim halaya - come to dance with the whole village tonight' } } } }; w.el.hass = w.hass; });
  await expect.poll(() => sr(page, `(R) => { const t = R.querySelector('.hm-tt'); return t.classList.contains('two') && t.getBoundingClientRect().height > 50; }`)).toBe(true);
  const blocks = await sr(page, `(R) => [...R.querySelectorAll('.hm-blk')].map((b) => b.textContent.trim())`);
  expect(blocks[0]).toMatch(/01/);
  expect(blocks.slice(2)).toEqual(['', '', '']);
});

test('Reel: lever keys, tape counter, packs follow the position and the reels turn while playing', async ({ page }) => {
  const errors = await load(page, { theme: 'reel', remember_theme: false });
  await expect.poll(() => sr(page, `(R) => R.querySelector('.r-title')?.textContent`)).toBe('Brothers in Arms');
  // the counter shows the seconds played, the time the position
  await expect.poll(() => sr(page, `(R) => R.querySelector('[data-k="ctr"]').textContent`)).toMatch(/^[0-9]{4}$/);
  const secs = +(await sr(page, `(R) => R.querySelector('[data-k="ctr"]').textContent`));
  const [m, s] = (await sr(page, `(R) => R.querySelector('[data-k="cel"]').textContent`)).split(':').map(Number);
  expect(Math.abs(m * 60 + s - secs)).toBeLessThanOrEqual(1);
  // part way through: more tape on the left reel than on the right
  const packs = await sr(page, `(R) => [...R.querySelectorAll('.st [data-pack]')].map((c) => +c.getAttribute('r'))`);
  expect(packs[0]).toBeGreaterThan(packs[1]);
  // the reels turn anticlockwise while playing, so the tape winds onto the right one; that one (less tape) turns faster
  const turned = await sr(page, `(R) => new Promise((done) => {
    const at = () => [...R.querySelectorAll('.st [data-reel]')].map((g) => parseFloat((g.getAttribute('transform') || 'rotate(0').split('(')[1]));
    let last = at(), n = 0; const sum = [0, 0];
    const iv = setInterval(() => {
      const now = at();
      now.forEach((v, i) => { sum[i] += ((v - last[i] + 540) % 360 + 360) % 360 - 180; });
      last = now;
      if (++n === 20) { clearInterval(iv); done(sum); }
    }, 30);
  })`);
  expect(turned[0]).toBeLessThan(0);
  expect(turned[1]).toBeLessThan(turned[0]);
  await clearCalls(page);
  await sr(page, `(R) => [...R.querySelectorAll('.ck.rk')].find((b) => b.textContent.includes('NEXT')).click()`);
  await expect.poll(() => calls(page)).toEqual([['media_player', 'media_next_track', { entity_id: 'media_player.wiim_pro_6a20' }]]);
  expect(errors).toEqual([]);
});

for (const [theme, sel, same, full, empty] of [['reel', '[data-reel]', 120, 104, 34], ['cassette', '[data-hub]', 60, 96, 36]] as const) {
  // the reels look the same every `same` degrees: a step of more than half of that is seen as a turn the other way
  test(`${theme}: on a slow device the reels still seem to turn the right way`, async ({ page }) => {
    await load(page, { theme, remember_theme: false });
    const steps = await page.evaluate(async ([sel, full, empty]) => {
      const el = (window as any).el, ang = () => [...el.shadowRoot.querySelectorAll(sel)].map((g: any) => parseFloat((g.getAttribute('transform') || 'rotate(0').split('(')[1]));
      el._raf = 0;   // stop the card's own frames: only the slow ones below draw
      el._ts.packs = [full, empty];   // the start of a track: the right reel turns fastest
      el._themeTick();
      const out: number[] = [];
      for (let i = 0; i < 6; i++) {
        const a = ang(); await new Promise((r) => setTimeout(r, 250)); el._themeTick();
        ang().forEach((b, j) => out.push(((b - a[j] + 540) % 360) - 180));
      }
      return out;
    }, [sel, full, empty] as const);
    expect(steps.length).toBeGreaterThan(6);
    expect(Math.max(...steps)).toBeLessThan(0);
    expect(Math.min(...steps)).toBeGreaterThan(-same * 0.4);
  });
}

test('Reel: the reels stand still with reduced motion', async ({ page }) => {
  await load(page, { theme: 'reel', remember_theme: false, reduced_motion: true });
  await page.waitForTimeout(400);
  expect(await sr(page, `(R) => [...R.querySelectorAll('[data-reel]')].every((g) => !g.getAttribute('transform'))`)).toBe(true);
});

for (const [w, sel] of [[720, '.cp.reel .cp-reels [data-reel]'], [400, '.mn.reel .mn-reels [data-reel]']] as const) {
  test(`Reel at ${w}px uses its own compact style with small reels`, async ({ page }) => {
    const errors = await load(page, { theme: 'reel', remember_theme: false }, w);
    await expect.poll(() => sr(page, `(R) => !!R.querySelector('${sel}')`)).toBe(true);
    expect(errors).toEqual([]);
  });
}
