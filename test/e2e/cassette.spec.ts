import { expect, test, type Page } from '@playwright/test';
import { calls, clearCalls, load } from './helpers';

const ID = 'media_player.wiim_pro_6a20';
const sr = <T = any>(page: Page, fn: string) => page.evaluate(`(${fn})(window.el.shadowRoot)`) as Promise<T>;
const cfg = { theme: 'cassette', remember_theme: false };
/** Changes the playing player, as Home Assistant would. */
const report = (page: Page, attrs: Record<string, unknown>, state?: string) => page.evaluate(([id, at, stt]) => {
  const w = window as any, old = w.hass.states[id as string];
  w.hass = { ...w.hass, states: { ...w.hass.states, [id as string]: { ...old, state: stt || old.state, attributes: { ...old.attributes, ...(at as object) } } } };
  w.el.hass = w.hass;
}, [ID, attrs, state] as const);
const key = (page: Page, name: string, root = '.st') => page.locator(root).getByRole('button', { name, exact: true });
/** The colour of a key's lamp (top) and bar (bottom). */
const lamps = (page: Page, name: string) => key(page, name).evaluate((b) => [getComputedStyle(b, '::before').backgroundColor, getComputedStyle(b, '::after').backgroundColor]);
const GREEN = 'rgb(95, 224, 138)', AMBER = 'rgb(242, 163, 58)';
const service = async (page: Page) => (await calls(page)).filter((c: any[]) => c[0] === 'media_player').map((c: any[]) => c[1]);

test('the tape winds from the left hub to the right one, and the hubs turn anticlockwise', async ({ page }) => {
  const errors = await load(page, cfg);
  const packs = () => sr<number[]>(page, `(R) => [...R.querySelectorAll('.st [data-tpk]')].map((c) => +c.getAttribute('r'))`);
  await report(page, { media_position: 10, media_position_updated_at: new Date().toISOString() });
  await expect.poll(async () => { const [l, r] = await packs(); return l > r; }).toBe(true);
  await report(page, { media_position: 400, media_position_updated_at: new Date().toISOString() });
  await expect.poll(async () => { const [l, r] = await packs(); return l < r; }).toBe(true);
  const turned = await sr<number[]>(page, `(R) => new Promise((done) => {
    const at = () => [...R.querySelectorAll('.st [data-hub]')].map((g) => parseFloat((g.getAttribute('transform') || 'rotate(0').split('(')[1]));
    let last = at(), n = 0; const sum = [0, 0];
    const iv = setInterval(() => {
      const now = at();
      now.forEach((v, i) => { sum[i] += ((v - last[i] + 540) % 360 + 360) % 360 - 180; });
      last = now;
      if (++n === 20) { clearInterval(iv); done(sum); }
    }, 30);
  })`);
  expect(turned[0]).toBeLessThan(0);
  expect(turned[1]).toBeLessThan(0);
  // most of the tape is on the right by now: the left hub turns faster
  expect(turned[0]).toBeLessThan(turned[1]);
  expect(errors).toEqual([]);
});

test('the hubs stand still with reduced motion', async ({ page }) => {
  await load(page, { ...cfg, reduced_motion: true });
  await page.waitForTimeout(400);
  expect(await sr(page, `(R) => [...R.querySelectorAll('[data-hub]')].map((g) => g.getAttribute('transform'))`)).toEqual([null, null]);
});

test('lamps: Play is green while playing, Pause lights when paused, the others stay dark', async ({ page }) => {
  await load(page, cfg);
  await expect.poll(() => lamps(page, 'Play')).toEqual([GREEN, GREEN]);
  for (const k of ['Pause', 'Stop', 'Prev', 'Next', 'Mute']) { const l = await lamps(page, k); expect(l).not.toContain(AMBER); expect(l).not.toContain(GREEN); }
  await report(page, {}, 'paused');
  await expect.poll(() => lamps(page, 'Pause')).toEqual([AMBER, AMBER]);
  expect(await lamps(page, 'Play')).toEqual([GREEN, GREEN]);
  // Pause again carries on
  await clearCalls(page);
  await key(page, 'Pause').click();
  await expect.poll(() => service(page)).toEqual(['media_play']);
  await report(page, { is_volume_muted: true }, 'idle');
  await expect.poll(() => lamps(page, 'Mute')).toEqual([AMBER, AMBER]);
  await expect.poll(() => lamps(page, 'Play')).not.toContain(GREEN);
});

test('a key with no on state lights while it is pressed', async ({ page }) => {
  await load(page, cfg);
  const b = (await key(page, 'Next').boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  expect(await lamps(page, 'Next')).toEqual([AMBER, AMBER]);
  await page.mouse.up();
  await expect.poll(() => lamps(page, 'Next')).not.toContain(AMBER);
});

for (const w of [1200, 960, 720]) {
  test(`volume at ${w}px: a vertical slider that moves as far as the pointer, and a tap does not jump`, async ({ page }) => {
    await load(page, cfg, w);
    await report(page, { volume_level: 0.4 });
    const s = page.getByRole('slider', { name: 'Volume' });
    await expect(s).toHaveAttribute('aria-orientation', 'vertical');
    await expect(s).toHaveAttribute('aria-valuenow', '40');
    const b = (await s.boundingBox())!, x = b.x + b.width / 2;
    expect(b.height).toBeGreaterThan(b.width);
    // a tap near the top changes nothing
    await page.mouse.click(x, b.y + 4);
    await expect(s).toHaveAttribute('aria-valuenow', '40');
    const cap = () => sr<number>(page, `(R) => { const r = R.querySelector('.ca-cap').getBoundingClientRect(); return r.top + r.height / 2; }`);
    const c0 = await cap();
    await clearCalls(page);
    await page.mouse.move(x, c0); await page.mouse.down(); await page.mouse.move(x, c0 - b.height * 0.25, { steps: 4 });
    expect(Math.abs(c0 - (await cap()) - b.height * 0.25)).toBeLessThan(2);
    await page.mouse.up();
    await expect(s).toHaveAttribute('aria-valuenow', '65');
    await expect.poll(async () => (await calls(page)).find((c: any[]) => c[1] === 'volume_set')?.[2].volume_level).toBeCloseTo(0.65, 1);
  });
}

test('the level bars follow the music and rest when it stops', async ({ page }) => {
  await load(page, { ...cfg, visualizer: 'animated' });
  const clips = () => sr<number[]>(page, `(R) => [...R.querySelectorAll('.st [data-lvl]')].map((e) => 100 - parseFloat(getComputedStyle(e).clipPath.slice(6)))`);
  await expect.poll(async () => (await clips()).filter((v) => v > 20).length).toBe(2);
  await report(page, {}, 'idle');
  await expect.poll(clips).toEqual([0, 0]);
});

test('live radio: the bars show signal and bit rate, the tape sits half way', async ({ page }) => {
  const errors = await load(page, cfg);
  await report(page, { media_title: 'Kashmir', media_artist: 'Zeppelin Radio', media_album_name: undefined, media_duration: undefined, media_position: 0, media_content_id: 'library://radio/3' });
  const cap = () => page.locator('.st .ca-lev').innerText();
  await expect.poll(cap).toMatch(/signal/i);
  expect(await cap()).toMatch(/kbps/i);
  expect(await cap()).not.toContain('-10');
  await expect.poll(() => sr(page, `(R) => { const [a, b] = [...R.querySelectorAll('.st [data-tpk]')].map((c) => c.getAttribute('r')); return a === b; }`)).toBe(true);
  expect(errors).toEqual([]);
});

test('eject opens the media browser; without one there is no eject key', async ({ page }) => {
  await load(page, cfg);
  await key(page, 'Library').click();
  await expect.poll(() => sr(page, `(R) => R.querySelector('hifi-library').shadowRoot.querySelectorAll('.col').length > 0`)).toBe(true);
  await load(page, { ...cfg, library: false });
  await expect(key(page, 'Library')).toHaveCount(0);
});

test('tablet: the window, the bars and every key the player has', async ({ page }) => {
  const errors = await load(page, cfg, 720);
  expect(await sr(page, `(R) => [R.querySelectorAll('.cp.ca [data-hub]').length, R.querySelectorAll('.cp.ca [data-lvl]').length]`)).toEqual([2, 2]);
  for (const k of ['Prev', 'Play', 'Pause', 'Stop', 'Next', 'Mute', 'Shuffle', 'Repeat']) await expect(key(page, k, '.cp')).toHaveCount(1);
  await expect(page.locator('.cp').getByRole('button', { name: /favourite/i })).toHaveCount(1);
  await clearCalls(page);
  await key(page, 'Pause', '.cp').click();
  await key(page, 'Shuffle', '.cp').click();
  await expect.poll(() => service(page)).toEqual(['media_pause', 'shuffle_set']);
  // nothing sticks out of the card, and every key is big enough to tap
  expect(await sr(page, `(R) => { const c = R.querySelector('.cp'); return c.scrollWidth - c.clientWidth; }`)).toBeLessThanOrEqual(0);
  expect(await sr(page, `(R) => Math.min(...[...R.querySelectorAll('.cp button')].map((b) => b.getBoundingClientRect().height))`)).toBeGreaterThanOrEqual(44);
  expect(errors).toEqual([]);
});

test('phone: a small window with turning hubs, Play lit while playing; the full player opens and fits', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  const errors = await load(page, cfg, 380);
  expect(await sr(page, `(R) => R.querySelectorAll('.mn.ca [data-hub]').length`)).toBe(2);
  const lamp = () => key(page, 'Pause', '.mn').evaluate((b) => getComputedStyle(b, '::before').backgroundColor);
  await expect.poll(lamp).toBe(GREEN);
  await sr(page, `(R) => R.querySelector('.mn-open').click()`);
  await page.getByRole('tab', { name: /player/i }).click();
  await expect(page.locator('.dlg .cp.ca')).toBeVisible();
  expect(await sr(page, `(R) => { const c = R.querySelector('.dlg .cp'); return c.scrollWidth - c.clientWidth; }`)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('light: text takes Home Assistant\'s colours when its theme is light, and stays readable when it is dark', async ({ page }) => {
  await load(page, { ...cfg, mode: 'light' });
  const title = () => sr(page, `(R) => getComputedStyle(R.querySelector('.ca-title')).color`);
  const ha = (dark: boolean, text: string) => page.evaluate(([dark, text]) => {
    const w = window as any; w.el.style.setProperty('--primary-text-color', text);
    w.hass = { ...w.hass, themes: { ...w.hass.themes, darkMode: dark } }; w.el.hass = w.hass;
  }, [dark, text] as const);
  await ha(false, 'rgb(10, 20, 60)');
  await expect.poll(title).toBe('rgb(10, 20, 60)');
  await ha(true, 'rgb(240, 240, 240)');
  await expect.poll(title).toBe('rgb(23, 25, 28)');
});
