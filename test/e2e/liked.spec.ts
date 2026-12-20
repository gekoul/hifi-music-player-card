import { expect, test, type Page } from '@playwright/test';
import { calls, clickRow, lib, load, openLibrary } from './helpers';

const KEY = 'hifi_music_player_liked';
const liked = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem('__user_data') || '{}')[k] ?? null, KEY);
const root = (page: Page) => lib<string>(page, `(L) => L.querySelector('.col').innerText`);
const rows = (page: Page) => lib<string[]>(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r, .msg')].map((r) => r.innerText.replace(/\\s+/g, ' ').trim())`);
/** the Liked heart of a row in column `col` ('none' when the row has none) */
const like = (page: Page, col: number, text: string, js = 'b.click()') => lib(page, `(L) => { const r = [...L.querySelectorAll('.r[data-c="${col}"]')].find((x) => x.textContent.includes(${JSON.stringify(text)})); const b = r && r.querySelector('.lk'); return b ? (${js}) : 'none'; }`);
const pressed = (page: Page, col: number, text: string) => like(page, col, text, `b.getAttribute('aria-pressed')`);
async function toDireStraits(page: Page) {
  await openLibrary(page);
  await clickRow(page, 0, 'Multimedia');
  await clickRow(page, 1, 'Dire Straits');
}
const toBrowser = (page: Page) => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('browser')).click());
const favKey = (page: Page, js: string) => page.evaluate(`(() => { const R = el.shadowRoot; const b = R.querySelector('.fav') || [...R.querySelectorAll('button')].find((x) => /favourite/i.test(x.getAttribute('aria-label') || '')); return (${js}); })()`);
/** the speaker reports the track the card sent */
const speakerPlays = (page: Page, title: string, id: string) => page.evaluate(([t, i]) => {
  const w = window as any, eid = 'media_player.wiim_pro_6a20', st = w.hass.states[eid];
  w.hass = { ...w.hass, states: { ...w.hass.states, [eid]: { ...st, state: 'playing', last_updated: new Date().toISOString(), attributes: { ...st.attributes, media_title: t, media_artist: 'Dire Straits', media_album_name: 'Brothers in Arms', media_content_id: i, media_duration: 300, media_position: 5, media_position_updated_at: new Date().toISOString() } } } };
  w.el.hass = w.hass;
}, [title, id]);

test('♡ on a track row: Liked lists it, kept for the user; ♥ takes it off', async ({ page }) => {
  await load(page);
  await toDireStraits(page);
  expect(await root(page)).not.toContain('Liked');
  expect(await pressed(page, 2, 'Money for Nothing')).toBe('false');
  await like(page, 2, 'Money for Nothing');
  await expect.poll(async () => (await liked(page))?.items?.map((x: any) => [x.k, x.t])).toEqual([['ms|ms/ds/1', '01 Money for Nothing.mp3']]);
  expect(await pressed(page, 2, 'Money for Nothing')).toBe('true');
  await like(page, 2, 'Walk of Life');
  await expect.poll(async () => (await liked(page))?.items?.map((x: any) => x.t)).toEqual(['02 Walk of Life.mp3', '01 Money for Nothing.mp3']);
  await expect.poll(() => root(page)).toContain('Liked');
  await clickRow(page, 0, 'Liked');
  expect((await rows(page)).map((r) => r.replace(/[♡♥].*$/, '').trim())).toEqual([expect.stringContaining('Walk of Life'), expect.stringContaining('Money for Nothing')]);
  await like(page, 1, 'Walk of Life');
  await expect.poll(async () => (await liked(page))?.items?.map((x: any) => x.t)).toEqual(['01 Money for Nothing.mp3']);
});

test('no ♡ for Liked on folders, stations or History', async ({ page }) => {
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Multimedia');
  expect(await like(page, 1, 'Dire Straits')).toBe('none');
  await clickRow(page, 0, 'Radio · Radio Browser');
  await clickRow(page, 1, 'Greece');
  expect(await like(page, 2, 'Rock FM')).toBe('none');
  await lib(page, `(L) => [...L.querySelectorAll('.r[data-c="2"]')].find((r) => r.textContent.includes('Rock FM')).click()`);
  await expect.poll(() => root(page)).toContain('History');
  await clickRow(page, 0, 'History');
  expect(await lib(page, `(L) => [...L.querySelectorAll('.col')].pop().querySelectorAll('.lk').length`)).toBe(0);
});

test("Liked's Play all plays its tracks on This browser", async ({ page }) => {
  await load(page);
  await toBrowser(page);
  await toDireStraits(page);
  await like(page, 2, 'So Far Away');
  await like(page, 2, 'Money for Nothing');
  await expect.poll(async () => (await liked(page))?.items?.length).toBe(2);
  await clickRow(page, 0, 'Liked');
  await lib(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.pa')].find((b) => /play all/i.test(b.textContent)).click()`);
  await expect.poll(() => page.evaluate(() => (window as any).__hifiWebPlayer.queue.map((x: any) => x.title))).toEqual(['01 Money for Nothing.mp3', '03 So Far Away.mp3']);
});

test('the player ♡ on a Music Assistant speaker: Liked and Music Assistant; ♥ takes it off Liked only', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false });
  await toDireStraits(page);
  await lib(page, `(L) => [...L.querySelectorAll('.r[data-c="2"]')].find((r) => r.textContent.includes('Money for Nothing')).click()`);
  await speakerPlays(page, 'Money for Nothing', 'ms/ds/1');
  await expect.poll(() => favKey(page, `b && b.getAttribute('aria-pressed')`)).toBe('false');
  await favKey(page, 'b.click()');
  await expect.poll(async () => (await liked(page))?.items?.map((x: any) => x.k)).toEqual(['ms|ms/ds/1']);
  await expect.poll(async () => (await calls(page)).filter((c: any[]) => c[0] === 'button')).toEqual([['button', 'press', { entity_id: 'button.wiim_attic_favorite_current_song' }]]);
  await expect.poll(() => favKey(page, 'b.textContent')).toContain('♥');
  expect(await pressed(page, 2, 'Money for Nothing')).toBe('true');
  await favKey(page, 'b.click()');
  await expect.poll(async () => (await liked(page))?.items).toEqual([]);
  expect((await calls(page)).filter((c: any[]) => c[0] === 'button')).toHaveLength(1);
});

test('the player ♡ for a track the card never saw: only the speaker\'s favourite key, as before', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false });
  await favKey(page, 'b.click()');
  await expect.poll(async () => (await calls(page)).find((c: any[]) => c[0] === 'button')).toEqual(['button', 'press', { entity_id: 'button.wiim_attic_favorite_current_song' }]);
  expect(await liked(page)).toBeNull();
});

test('a second card on the page shows ♥ after the first liked the track', async ({ page }) => {
  await load(page);
  await toDireStraits(page);
  await page.evaluate(() => {
    const el2 = document.createElement('hifi-music-player-card') as any;
    el2.setConfig({ type: 'custom:hifi-music-player-card', outputs: 'auto', browser_player: true });
    el2.hass = (window as any).hass;
    document.body.appendChild(el2);
    (window as any).el2 = el2;
  });
  const L2 = `el2.shadowRoot.querySelector('hifi-library').shadowRoot`;
  await page.waitForFunction(() => (window as any).el2?.shadowRoot?.querySelector('hifi-library')?.shadowRoot?.querySelector('.tog'));
  await page.evaluate(`${L2}.querySelector('.col') || ${L2}.querySelector('.tog').click()`);
  const click2 = async (c: number, t: string) => {
    await page.waitForFunction(`[...${L2}.querySelectorAll('.r[data-c="${c}"]')].some((r) => r.textContent.includes(${JSON.stringify(t)}))`);
    await page.evaluate(`[...${L2}.querySelectorAll('.r[data-c="${c}"]')].find((r) => r.textContent.includes(${JSON.stringify(t)})).click()`);
  };
  await click2(0, 'Multimedia');
  await click2(1, 'Dire Straits');
  await page.waitForFunction(`[...${L2}.querySelectorAll('.r[data-c="2"]')].some((r) => r.textContent.includes('Money for Nothing'))`);
  await like(page, 2, 'Money for Nothing');
  await expect.poll(() => page.evaluate(`[...${L2}.querySelectorAll('.r[data-c="2"]')].find((r) => r.textContent.includes('Money for Nothing')).querySelector('.lk').getAttribute('aria-pressed')`)).toBe('true');
});
