import { expect, test, type Page } from '@playwright/test';
import { calls, clearCalls, clickRow, lib, load, openLibrary } from './helpers';
import { BUILT_IN } from '../themes-under-test';

const MA = 'media_player.wiim_pro_6a20';
/** Sets attributes on a player in the mock and hands the new hass to the card, as HA does after a state change. */
const report = (page: Page, id: string, attrs: Record<string, unknown>) => page.evaluate(([id, attrs]) => {
  const w = window as any, s = w.hass.states[id];
  w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...s, attributes: { ...s.attributes, ...attrs } } } };
  w.el.hass = w.hass;
}, [id, attrs] as const);
const btn = (page: Page, label: string) => page.evaluate((l) => {
  const b = (window as any).el.shadowRoot.querySelector(`.tb[aria-label="${l}"]`) as HTMLElement | null;
  if (!b) return null;
  const cs = getComputedStyle(b);
  return { act: b.classList.contains('act'), pressed: b.getAttribute('aria-pressed'), bg: cs.backgroundColor, ring: cs.boxShadow };
}, label);

test('Shuffle on a player that reports it: sends shuffle_set, then lights up when the player says it is on', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false });
  expect(await btn(page, 'Shuffle')).toMatchObject({ act: false, pressed: 'false' });
  await clearCalls(page);
  await page.evaluate(() => ((window as any).el.shadowRoot.querySelector('.tb[aria-label="Shuffle"]') as HTMLElement).click());
  await expect.poll(() => calls(page)).toEqual([['media_player', 'shuffle_set', { entity_id: MA, shuffle: true }]]);
  // nothing changes on screen until the player reports it (honest state)
  expect(await btn(page, 'Shuffle')).toMatchObject({ act: false, pressed: 'false' });
  await report(page, MA, { shuffle: true });
  await expect.poll(() => btn(page, 'Shuffle')).toMatchObject({ act: true, pressed: 'true' });
  await expect(page.locator('hifi-music-player-card')).toContainText('SHUFFLE');
  // and the next press turns it off
  await clearCalls(page);
  await page.evaluate(() => ((window as any).el.shadowRoot.querySelector('.tb[aria-label="Shuffle"]') as HTMLElement).click());
  await expect.poll(() => calls(page)).toEqual([['media_player', 'shuffle_set', { entity_id: MA, shuffle: false }]]);
});

test('a player that claims shuffle and repeat but never reports them shows neither switch; the media browser keeps them', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false, discovery: { also: ['media_player.wiim_kitchen'] } });
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('Kitchen')).click());
  await expect.poll(() => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.tb')].map((b: any) => b.getAttribute('aria-label'))))
    .not.toContain('Shuffle');
  expect(await btn(page, 'Repeat')).toBeNull();
  // Shuffle play in the media browser still sets the speaker's shuffle before a list
  expect(await page.evaluate(() => (window as any).el.shadowRoot.querySelector('hifi-library').caps.shuffle)).toBe(true);
  // once the player starts reporting, the switches appear
  await report(page, 'media_player.wiim_kitchen', { shuffle: false, repeat: 'off' });
  await expect.poll(() => btn(page, 'Shuffle')).toMatchObject({ act: false, pressed: 'false' });
  expect(await btn(page, 'Repeat')).toMatchObject({ act: false, pressed: 'false' });
});

// "on" must look different from "off" in every layout and colour mode that draws round transport buttons
for (const [theme, w] of [['streamer', 1200], ['streamer', 720], ['console', 720]] as const) {
  for (const mode of ['dark', 'light'] as const) {
    test(`${theme} at ${w}px, ${mode}: Shuffle on looks different from Repeat off`, async ({ page }) => {
      await load(page, { theme, remember_theme: false, mode }, w);
      await report(page, MA, { shuffle: true, repeat: 'off' });
      await expect.poll(() => btn(page, 'Shuffle')).toMatchObject({ act: true, pressed: 'true' });
      const on = (await btn(page, 'Shuffle'))!, off = (await btn(page, 'Repeat'))!;
      expect(off.act).toBe(false);
      expect(on.bg).not.toBe(off.bg);
      expect(on.ring).not.toBe(off.ring);
    });
  }
}

// ── This browser: the card's own player has a shuffle mode ──
const toBrowser = (page: Page) => page.evaluate(() => { const el = (window as any).el; el._pick(el._outputs.findIndex((o: any) => o.browser)); });
const key = (page: Page) => page.evaluate(() => {
  const b = (window as any).el.shadowRoot.querySelector('[aria-label="Shuffle"]') as HTMLElement | null;
  return b && { pressed: b.getAttribute('aria-pressed') };
});
const wpShuffle = (page: Page) => page.evaluate(() => (window as any).__hifiWebPlayer.shuffle as boolean);

/** Every Shuffle and Repeat switch the player draws, whatever its shape (round key, pill, labelled switch). */
const switches = (page: Page) => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('button')]
  .filter((b: any) => /shuffle|repeat/i.test(`${b.getAttribute('aria-label') || ''} ${b.textContent}`)).map((b: any) => `${b.className.split(' ')[0]}:${b.getAttribute('aria-pressed')}`));
// themes that draw a Shuffle switch at this width (Vinyl, Cassette, Aura and the phone layouts have none, for any output)
const HAS = ['streamer', 'console', 'helm', 'reel', 'winamp'];

for (const theme of BUILT_IN) {
  for (const w of [1200, 400]) {
    test(`${theme} at ${w}px: This browser shows the same Shuffle and Repeat switches as a speaker`, async ({ page }) => {
      await load(page, { theme, remember_theme: false }, w);
      const speaker = await switches(page);
      await toBrowser(page);
      await expect.poll(() => switches(page)).toEqual(speaker);
      if (w === 1200 && HAS.includes(theme)) expect(speaker.length).toBeGreaterThan(0);
    });
  }
}

test('This browser: Shuffle turns the browser player\'s shuffle on and off, with no call to Home Assistant', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false });
  await toBrowser(page);
  await clearCalls(page);
  await page.evaluate(() => ((window as any).el.shadowRoot.querySelector('[aria-label="Shuffle"]') as HTMLElement).click());
  await expect.poll(() => key(page)).toEqual({ pressed: 'true' });
  expect(await wpShuffle(page)).toBe(true);
  await expect(page.locator('hifi-music-player-card')).toContainText('SHUFFLE');
  await page.evaluate(() => ((window as any).el.shadowRoot.querySelector('[aria-label="Shuffle"]') as HTMLElement).click());
  await expect.poll(() => key(page)).toEqual({ pressed: 'false' });
  expect(await wpShuffle(page)).toBe(false);
  expect((await calls(page)).filter((c: unknown[]) => c[1] === 'shuffle_set')).toEqual([]);
});

test('This browser: Shuffle play in the media browser turns shuffle on and the key stays lit; Play all turns it off', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false });
  await toBrowser(page);
  await openLibrary(page);
  await clickRow(page, 1, 'Dire Straits');
  await lib(page, `(L) => [...L.querySelectorAll('.col')][2].querySelectorAll('.pa')[1].click()`);
  await expect.poll(() => key(page)).toEqual({ pressed: 'true' });
  expect(await wpShuffle(page)).toBe(true);
  await expect.poll(() => lib<string>(page, `(L) => L.querySelector('.toast')?.textContent || ''`)).toContain('This browser');
  await lib(page, `(L) => [...L.querySelectorAll('.col')][2].querySelectorAll('.pa')[0].click()`);
  await expect.poll(() => key(page)).toEqual({ pressed: 'false' });
  expect(await wpShuffle(page)).toBe(false);
});

test('This browser: Repeat cycles off, all, one, with no call to Home Assistant', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false });
  await toBrowser(page);
  await clearCalls(page);
  const rep = () => page.evaluate(() => { const b = (window as any).el.shadowRoot.querySelector('[aria-label="Repeat"]') as HTMLElement | null; return b && { pressed: b.getAttribute('aria-pressed'), mode: (window as any).__hifiWebPlayer.repeat }; });
  const press = () => page.evaluate(() => ((window as any).el.shadowRoot.querySelector('[aria-label="Repeat"]') as HTMLElement).click());
  await expect.poll(rep).toEqual({ pressed: 'false', mode: 'off' });
  await press();
  await expect.poll(rep).toEqual({ pressed: 'true', mode: 'all' });
  await expect(page.locator('hifi-music-player-card')).toContainText('REPEAT ALL');
  await press();
  await expect.poll(rep).toEqual({ pressed: 'true', mode: 'one' });
  await expect(page.locator('hifi-music-player-card')).toContainText('REPEAT ONE');
  await press();
  await expect.poll(rep).toEqual({ pressed: 'false', mode: 'off' });
  expect((await calls(page)).filter((c: unknown[]) => c[1] === 'repeat_set')).toEqual([]);
});
