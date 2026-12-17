import { expect, test, type Page } from '@playwright/test';
import { calls, clearCalls, load } from './helpers';

const ID = 'media_player.wiim_pro_6a20';
const MIN = 60_000;
/** the wall view's text, or null when it isn't showing */
const wall = (page: Page) => page.evaluate(() => (window as any).el.shadowRoot.querySelector('.wall')?.innerText.replace(/\s+/g, ' ').trim() ?? null);
const touch = (page: Page) => page.evaluate(() => document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
const setState = (page: Page, state: string) => page.evaluate(([id, s]) => {
  const w = window as any, st = w.hass.states[id];
  w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...st, state: s } } }; w.el.hass = w.hass;
}, [ID, state]);
const start = async (page: Page, cfg: Record<string, unknown> = { wall_mode: 2 }) => {
  await page.clock.install();
  await load(page, cfg);
};

test('after wall_mode minutes without a touch, while playing, the wall view covers the screen', async ({ page }) => {
  await start(page);
  await page.clock.runFor(MIN + 50_000);
  expect(await wall(page)).toBeNull();
  await page.clock.runFor(15_000);
  const txt = await wall(page);
  expect(txt).toContain('Brothers in Arms');
  expect(txt).toContain('WiiM Attic');
  expect(txt).toMatch(/\b\d\d:\d\d\b/);
  const box = await page.evaluate(() => { const r = (window as any).el.shadowRoot.querySelector('.wall').getBoundingClientRect(); return [r.width, r.height, innerWidth, innerHeight]; });
  expect([box[0], box[1]]).toEqual([box[2], box[3]]);
});

test('without wall_mode it never shows', async ({ page }) => {
  await start(page, {});
  await page.clock.runFor(10 * MIN);
  expect(await wall(page)).toBeNull();
});

test('a touch anywhere on the page starts the wait again', async ({ page }) => {
  await start(page);
  await page.clock.runFor(90_000);
  await touch(page);
  await page.clock.runFor(35_000);
  expect(await wall(page)).toBeNull();
  // due 2 minutes after the touch; the card looks every 15 s
  await page.clock.runFor(MIN + 50_000);
  expect(await wall(page)).not.toBeNull();
});

test('a paused player never brings it', async ({ page }) => {
  await start(page);
  await setState(page, 'paused');
  await page.clock.runFor(10 * MIN);
  expect(await wall(page)).toBeNull();
});

test('a tap outside the keys closes it; it comes back after another wait', async ({ page }) => {
  await start(page);
  await page.clock.runFor(2 * MIN + 15_000);
  await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.wall').click());
  expect(await wall(page)).toBeNull();
  await page.clock.runFor(MIN);
  expect(await wall(page)).toBeNull();
  await page.clock.runFor(MIN + 15_000);
  expect(await wall(page)).not.toBeNull();
});

test('its keys act on the player and the view stays', async ({ page }) => {
  await start(page);
  await page.clock.runFor(2 * MIN + 15_000);
  await clearCalls(page);
  const labels = await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.wall .wk')].map((b: any) => b.getAttribute('aria-label')));
  expect(labels).toEqual(['Volume down', 'Prev', 'Pause', 'Next', 'Volume up']);
  await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.wall .wk[aria-label="Next"]').click());
  expect(await calls(page)).toContainEqual(['media_player', 'media_next_track', { entity_id: ID }]);
  expect(await wall(page)).not.toBeNull();
});

test('pausing keeps it; the player stopping closes it', async ({ page }) => {
  await start(page);
  await page.clock.runFor(2 * MIN + 15_000);
  await setState(page, 'paused');
  await page.clock.runFor(15_000);
  expect(await wall(page)).not.toBeNull();
  await setState(page, 'idle');
  await page.clock.runFor(15_000);
  expect(await wall(page)).toBeNull();
});

test('a buffering gap between tracks keeps it', async ({ page }) => {
  await start(page);
  await page.clock.runFor(2 * MIN + 15_000);
  await setState(page, 'buffering');
  expect(await wall(page)).not.toBeNull();
  await page.clock.runFor(15_000);
  expect(await wall(page)).not.toBeNull();
});

test('two cards with wall_mode: one tap gives the whole dashboard back', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const w = window as any, e = document.createElement('hifi-music-player-card') as any;
    e.setConfig({ type: 'custom:hifi-music-player-card', outputs: 'auto', browser_player: true, key: 'second', wall_mode: 2 });
    e.hass = w.hass; document.getElementById('w')!.appendChild(e); w.el2 = e;
  });
  await page.clock.runFor(2 * MIN + 15_000);
  const open = () => page.evaluate(() => [(window as any).el, (window as any).el2].map((c: any) => !!c.shadowRoot.querySelector('.wall')));
  expect(await open()).toEqual([true, true]);
  await page.mouse.click(30, 300);
  expect(await open()).toEqual([false, false]);
});

test('a card background with a backdrop filter (glass themes) still lets it cover the whole screen', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const s = document.createElement('style'); s.textContent = 'ha-card{backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}';
    (window as any).el.shadowRoot.appendChild(s);
  });
  await page.clock.runFor(2 * MIN + 15_000);
  const box = await page.evaluate(() => { const r = (window as any).el.shadowRoot.querySelector('.wall').getBoundingClientRect(); return [r.left, r.top, r.width, r.height, innerWidth, innerHeight]; });
  expect(box.slice(0, 4)).toEqual([0, 0, box[4], box[5]]);
});

test('Escape closes it', async ({ page }) => {
  await start(page);
  await page.clock.runFor(2 * MIN + 15_000);
  await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.wall').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true })));
  expect(await wall(page)).toBeNull();
});
