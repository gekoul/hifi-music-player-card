import { test, expect } from '@playwright/test';
import { calls, load, lib, openLibrary } from './helpers';

const toast = (page: any) => lib<string>(page, `(L) => L.querySelector('.toast')?.textContent || ''`);
const pickEcho = (page: any) => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('Echo Pop')).click());
async function openSection(page: any, name: string, row: string) {
  await lib(page, `(L) => [...L.querySelectorAll('.r[data-c="0"]')].find((r) => r.innerText.split('\\n').map((x) => x.trim()).includes(${JSON.stringify(name)})).click()`);
  await page.waitForFunction((t: string) => (window as any).el.shadowRoot.querySelector('hifi-library').shadowRoot.querySelector('.r[data-c="1"]')?.textContent.includes(t), row);
}
const playFirst = (page: any) => lib(page, `(L) => L.querySelector('.r[data-c="1"] .rp').click()`);

test.beforeEach(async ({ page }) => { await page.addInitScript(() => { try { localStorage.clear(); } catch { /* */ } }); });

test('an Echo without the Alexa skill plays radio through Alexa Media Player and says why', async ({ page }) => {
  await load(page, {}, 1200, '&echo=1');
  await pickEcho(page);
  await openLibrary(page);
  await openSection(page, 'Radio stations', 'Rock FM');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('(Alexa)');
  const c = await calls(page);
  expect(c.filter((x: any[]) => x[0] === 'music_assistant' && x[1] === 'play_media')).toHaveLength(1);
  expect(c.find((x: any[]) => x[0] === 'media_player' && x[1] === 'play_media')?.[2]).toEqual({ entity_id: 'media_player.echo_pop', media_content_id: 'play Rock FM 96.9', media_content_type: 'custom' });
  // the notice with the link to the skill guide, and the tag on the output
  await expect.poll(() => lib<string>(page, `(L) => L.querySelector('.echo')?.textContent || ''`)).toContain('can only play radio');
  expect(await lib<string>(page, `(L) => L.querySelector('.echo a').href`)).toContain('music-assistant.io/player-support/alexa');
  await expect.poll(() => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].map((b: any) => b.textContent).join('|'))).toContain('Echo Pop · RADIO');
  // next time: straight to Alexa, no failed Music Assistant attempt first
  await page.evaluate(() => { (window as any).calls.length = 0; });
  await playFirst(page);
  await expect.poll(async () => (await calls(page)).filter((x: any[]) => x[1] === 'play_media').map((x: any[]) => x[0])).toEqual(['media_player']);
  // Don't show again
  await lib(page, `(L) => L.querySelector('.echo button').click()`);
  await expect.poll(() => lib<boolean>(page, `(L) => !!L.querySelector('.echo')`)).toBe(false);
});

test('music on an Echo without the skill explains that only radio works', async ({ page }) => {
  await load(page, {}, 1200, '&echo=1');
  await pickEcho(page);
  await openLibrary(page);
  await openSection(page, 'Albums', 'Love over Gold');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('can only play radio stations');
});

test('with the fallback turned off the card points to the Alexa skill', async ({ page }) => {
  await load(page, { alexa_fallback: false }, 1200, '&echo=1');
  await pickEcho(page);
  await openLibrary(page);
  await openSection(page, 'Radio stations', 'Rock FM');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain("needs Music Assistant's Alexa skill");
  expect((await calls(page)).some((x: any[]) => x[0] === 'media_player' && x[1] === 'play_media')).toBe(false);
  await expect.poll(() => lib<string>(page, `(L) => L.querySelector('.echo')?.textContent || ''`)).toContain("can't play from Home Assistant");
});

test('other players are not affected', async ({ page }) => {
  await load(page, {}, 1200, '&echo=1');
  await openLibrary(page);
  await openSection(page, 'Radio stations', 'Rock FM');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('Sent to WiiM Attic');
  expect(await lib<boolean>(page, `(L) => !!L.querySelector('.echo')`)).toBe(false);
});

test('an Echo playing through Alexa is confirmed by the Alexa Media Player entity, without a false warning', async ({ page }) => {
  await page.clock.install();
  await load(page, {}, 1200, '&echo=1');
  await pickEcho(page);
  await openLibrary(page);
  await openSection(page, 'Radio stations', 'Rock FM');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('Sent to Echo Pop (Alexa)');
  // Alexa starts the station: only the Alexa Media Player entity changes
  await page.evaluate(() => {
    const w = window as any, id = 'media_player.echo_pop', st = w.hass.states[id];
    w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...st, state: 'playing', last_updated: new Date().toISOString(), attributes: { ...st.attributes, media_title: 'Rock FM 96.9' } } } }; w.el.hass = w.hass;
  });
  await expect.poll(() => toast(page)).toContain('Playing on Echo Pop (Alexa)');
  await page.clock.runFor(25000);
  expect(await toast(page)).not.toContain("hasn't started");
});
