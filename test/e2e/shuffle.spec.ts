import { expect, test, type Page } from '@playwright/test';
import { calls, clearCalls, load } from './helpers';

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
