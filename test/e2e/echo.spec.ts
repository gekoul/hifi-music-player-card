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
  expect(c.find((x: any[]) => x[0] === 'media_player' && x[1] === 'play_media')?.[2]).toEqual({ entity_id: 'media_player.echo_pop', media_content_id: 'play Rock FM 96.9 Athens Greece', media_content_type: 'custom' });
  // the notice with the link to the skill guide, and the tag on the output
  await expect.poll(() => lib<string>(page, `(L) => L.querySelector('.echo')?.textContent || ''`)).toContain('radio stations, or a mix');
  expect(await lib<string>(page, `(L) => L.querySelector('.echo a').href`)).toContain('music-assistant.io/player-support/alexa');
  await expect.poll(() => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].map((b: any) => b.textContent).join('|'))).toContain('Echo Pop · ALEXA');
  // next time: straight to Alexa, no failed Music Assistant attempt first
  await page.evaluate(() => { (window as any).calls.length = 0; });
  await playFirst(page);
  await expect.poll(async () => (await calls(page)).filter((x: any[]) => x[1] === 'play_media').map((x: any[]) => x[0])).toEqual(['media_player']);
  // Don't show again
  await lib(page, `(L) => L.querySelector('.echo button').click()`);
  await expect.poll(() => lib<boolean>(page, `(L) => !!L.querySelector('.echo')`)).toBe(false);
});

test('an album the skill was needed for is not turned into a mix unasked: the card says what the Echo can play', async ({ page }) => {
  await load(page, {}, 1200, '&echo=1');
  await pickEcho(page);
  await openLibrary(page);
  await openSection(page, 'Albums', 'Love over Gold');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('only radio stations, or a mix');
  expect((await calls(page)).some((x: any[]) => x[0] === 'media_player' && x[1] === 'play_media')).toBe(false);
  // from now on the row offers the mix
  await expect.poll(() => lib<string>(page, `(L) => L.querySelector('.r[data-c="1"] .rp').getAttribute('aria-label')`)).toBe('Mix like this: Love over Gold');
});

test('with no music service the Echo plays radio only', async ({ page }) => {
  await load(page, { alexa_music: 'none' }, 1200, '&echo=1');
  await pickEcho(page);
  await openLibrary(page);
  await openSection(page, 'Albums', 'Love over Gold');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('can only play radio stations');
  await expect.poll(() => lib<number>(page, `(L) => L.querySelectorAll('.r[data-c="1"] .rp').length`)).toBe(0);
  await expect.poll(() => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].map((b: any) => b.textContent).join('|'))).toContain('Echo Pop · RADIO');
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

// ── an Echo of Home Assistant's Alexa Devices integration, Music Assistant's player offline ──
const DOT = 'media_player.echo_dot';
const pickDot = (page: any) => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('Echo Dot')).click());
/** Alexa reports what the Echo does. */
const alexa = (page: any, state: string, title?: string, artist?: string, more: Record<string, unknown> = {}) => page.evaluate(([id, state, title, artist, more]: any) => {
  const w = window as any, st = w.hass.states[id];
  w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...st, state, last_updated: new Date().toISOString(), attributes: { ...st.attributes, media_title: title, media_artist: artist, ...more } } } }; w.el.hass = w.hass;
}, [DOT, state, title, artist, more]);
const played = async (page: any) => (await calls(page)).filter((x: any[]) => x[1] === 'play_media');
async function dot(page: any, section: string, row: string, cfg: Record<string, unknown> = {}) {
  await load(page, cfg, 1200, '&alexa=1');
  await pickDot(page);
  await openLibrary(page);
  await openSection(page, section, row);
}

test('Alexa Devices: a station is asked for by name, city and country', async ({ page }) => {
  await dot(page, 'Radio stations', 'Rock FM');
  await playFirst(page);
  await expect.poll(async () => (await played(page)).map((x: any[]) => [x[0], x[2]])).toEqual([['media_player', { entity_id: DOT, media_content_id: 'Rock FM 96.9 Athens Greece', media_content_type: 'TUNEIN' }]]);
  await expect.poll(() => toast(page)).toContain('Sent to Echo Dot');
  await alexa(page, 'paused');
  await alexa(page, 'playing', 'Rock FM');
  await expect.poll(() => toast(page)).toContain('Playing on Echo Dot: Rock FM');
});

test('Alexa Devices: a station no list knows is asked for by its name alone', async ({ page }) => {
  await dot(page, 'Radio stations', 'Rock FM');
  await page.evaluate(() => { (window as any).noRadioBrowser = true; });
  await playFirst(page);
  await expect.poll(async () => (await played(page))[0]?.[2].media_content_id).toBe('Rock FM 96.9');
});

test('Alexa Devices: another station than the one asked for is named', async ({ page }) => {
  await dot(page, 'Radio stations', 'Rock FM');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('Sent to Echo Dot');
  await alexa(page, 'playing', 'Z-ROCK 96.9 FM');
  await expect.poll(() => toast(page)).toBe('You asked for Rock FM 96.9. Alexa is playing Z-ROCK 96.9 FM instead.');
});

test('Alexa Devices: the station is named, not the song it plays', async ({ page }) => {
  await dot(page, 'Radio stations', 'Rock FM');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('Sent to Echo Dot');
  await alexa(page, 'playing', 'What Makes You Beautiful - One Direction', 'Today FM');
  await expect.poll(() => toast(page)).toBe('You asked for Rock FM 96.9. Alexa is playing Today FM instead.');
});

test('Alexa Devices: only something new counts as an answer', async ({ page }) => {
  await page.clock.install();
  await dot(page, 'Radio stations', 'Rock FM');
  await alexa(page, 'playing', 'Another One Bites The Dust', 'Queen');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('Sent to Echo Dot');
  // the volume changes, then the old song goes on for a moment after a pause
  await alexa(page, 'playing', 'Another One Bites The Dust', 'Queen', { volume_level: 0.3 });
  await alexa(page, 'paused', 'Another One Bites The Dust', 'Queen');
  await alexa(page, 'playing', 'Another One Bites The Dust', 'Queen');
  await page.clock.runFor(2500);
  expect(await toast(page)).not.toMatch(/Playing on|instead/);
  await page.clock.runFor(20000);
  await expect.poll(() => page.evaluate(() => (window as any).el.shadowRoot.textContent)).toContain("didn't start Rock FM 96.9. Alexa may not have this station: try another speaker.");
});

test('Alexa Devices: other changes on the Echo do not hold the answer back', async ({ page }) => {
  await dot(page, 'Radio stations', 'Rock FM');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('Sent to Echo Dot');
  for (let i = 0; i < 10; i++) { await alexa(page, 'playing', 'Rock FM', undefined, { volume_level: i / 10 }); await page.waitForTimeout(250); }
  expect(await toast(page)).toContain('Playing on Echo Dot');
});

test('Alexa Devices: a station that already plays is not reported as failed', async ({ page }) => {
  await page.clock.install();
  await dot(page, 'Radio stations', 'Rock FM');
  await alexa(page, 'playing', 'Rock FM');
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain('Sent to Echo Dot');
  await page.clock.runFor(21000);
  expect(await toast(page)).toContain('Playing on Echo Dot');
});

test('Alexa Devices: an album becomes a mix like it, and the card names what plays', async ({ page }) => {
  await dot(page, 'Albums', 'Love over Gold');
  const row = await lib<string[]>(page, `(L) => [...L.querySelectorAll('.r[data-c="1"] .acts button')].map((b) => b.getAttribute('aria-label'))`);
  expect(row).toEqual(['Mix like this: Love over Gold']);   // no Play next, no Add to queue
  await playFirst(page);
  await expect.poll(async () => (await played(page)).map((x: any[]) => x[2])).toEqual([{ entity_id: DOT, media_content_id: 'Love over Gold by Dire Straits', media_content_type: 'SPOTIFY' }]);
  await alexa(page, 'playing', 'Another One Bites The Dust', 'Queen');
  await expect.poll(() => toast(page)).toBe('Echo Dot is playing a mix: Another One Bites The Dust, Queen');
});

test('Alexa Devices: another music service, and one Alexa does not have', async ({ page }) => {
  await dot(page, 'Albums', 'Love over Gold', { alexa_music: 'DEEZER' });
  await playFirst(page);
  await expect.poll(async () => (await played(page))[0]?.[2].media_content_type).toBe('DEEZER');
  await page.evaluate(() => { (window as any).alexaNoService = 'DEEZER'; });
  await playFirst(page);
  await expect.poll(() => toast(page)).toContain("Alexa can't use DEEZER");
});

test('Alexa Devices: a folder is not sent, and the card says why', async ({ page }) => {
  await dot(page, 'Albums', 'Love over Gold');
  await lib(page, `(L) => { const it = { src: 'ms', id: 'ms/ds', t: 'Dire Straits', nav: true, play: true }; L.host._play(it, undefined, { title: 'x', items: [], playAll: it }, 'inorder'); }`);
  await expect.poll(() => toast(page)).toContain('only radio stations, or a mix');
  expect(await played(page)).toEqual([]);
});

test('Alexa Devices: with the fallback off the Echo is not offered', async ({ page }) => {
  await load(page, { alexa_fallback: false }, 1200, '&alexa=1');
  expect(await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].map((b: any) => b.textContent).join('|'))).not.toContain('Echo Dot');
});
