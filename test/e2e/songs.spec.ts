import { expect, test, type Page } from '@playwright/test';
import { calls, clickRow, lib, load, openLibrary } from './helpers';

const KEY = 'hifi_music_player_songs', MA = 'media_player.wiim_pro_6a20';
const kept = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem('__user_data') || '{}')[k]?.items?.map((x: any) => [x.t, x.s, x.st]) ?? null, KEY);
const station = (page: Page, title: string, artist = 'Hall and Oates') => page.evaluate(([id, t, s]) => {
  const w = window as any, o = w.hass.states[id];
  w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...o, attributes: { ...o.attributes, media_title: t, media_artist: s, media_album_name: 'Zeppelin', media_duration: undefined, media_content_id: 'library://radio/3' } } } };
  w.el.hass = w.hass;
}, [MA, title, artist] as const);
const keep = (page: Page) => page.locator('.st').getByRole('button', { name: 'Keep this song' });
const root = (page: Page) => lib<string>(page, `(L) => L.querySelector('.col').innerText`);
const lastRows = (page: Page) => lib<string[]>(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r, .msg')].map((r) => r.innerText.replace(/\\s+/g, ' ').trim())`);

test('Keep song: the song goes to Heard on the radio, kept for the user; the next song can be kept too', async ({ page }) => {
  const errors = await load(page);
  await openLibrary(page);
  expect(await root(page)).not.toContain('Heard on the radio');
  await station(page, 'Man Eater');
  await keep(page).click();
  await expect.poll(() => kept(page)).toEqual([['Man Eater', 'Hall and Oates', 'Zeppelin']]);
  await station(page, 'Kashmir', 'Led Zeppelin');
  await expect(keep(page)).toHaveAttribute('aria-pressed', 'false');
  await keep(page).click();
  await expect.poll(async () => (await kept(page))?.map((x: any) => x[0])).toEqual(['Kashmir', 'Man Eater']);
  await expect.poll(() => root(page)).toContain('Heard on the radio');
  await clickRow(page, 0, 'Heard on the radio');
  const r = await lastRows(page);
  expect(r[0]).toContain('Kashmir Led Zeppelin · Zeppelin');
  expect(r[1]).toContain('Man Eater Hall and Oates · Zeppelin');
  // the player's key and the list agree when a song is taken off
  await lib(page, `(L) => L.querySelector('.r[data-c="1"] [aria-label="Remove Kashmir"]').click()`);
  await expect.poll(async () => (await kept(page))?.map((x: any) => x[0])).toEqual(['Man Eater']);
  await expect(keep(page)).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test('the list is there again after a reload', async ({ page }) => {
  await load(page);
  await station(page, 'Man Eater');
  await keep(page).click();
  await expect.poll(() => kept(page)).not.toBeNull();
  await load(page);
  await openLibrary(page);
  await expect.poll(() => root(page)).toContain('Heard on the radio');
  await station(page, 'Man Eater');
  await expect(keep(page)).toHaveAttribute('aria-pressed', 'true');
});

test('Find looks the song up and lists tracks only; the list stays open beside it', async ({ page }) => {
  await load(page);
  await page.evaluate(() => { (window as any).jhNone = true; (window as any).maSearch = { artists: [{ name: 'Hall & Oates', media_type: 'artist', uri: 'library://artist/9' }], tracks: [{ name: 'Maneater', media_type: 'track', uri: 'library://track/9', artists: [{ name: 'Hall & Oates' }], duration: 271 }], radio: [{ name: 'Man FM', media_type: 'radio', uri: 'library://radio/9' }] }; });
  await station(page, 'Man Eater (Remastered)');
  await keep(page).click();
  await openLibrary(page);
  await expect.poll(() => root(page)).toContain('Heard on the radio');
  await clickRow(page, 0, 'Heard on the radio');
  await lib(page, `(L) => L.querySelector('.r[data-c="1"] [aria-label="Find Man Eater (Remastered)"]').click()`);
  await expect.poll(() => lastRows(page)).toEqual([expect.stringContaining('Maneater')]);
  expect(await lib<number>(page, `(L) => L.querySelectorAll('.col').length`)).toBe(3);
  const asked = await page.evaluate(() => (window as any).calls.filter((c: any[]) => c[0] === 'ws' && c[2]?.service === 'search' && c[2]?.domain === 'music_assistant').map((c: any[]) => c[2].service_data.name));
  expect(asked).toEqual(['Hall and Oates - Man Eater']);
  // the match plays like any track
  await clickRow2(page);
  await expect.poll(async () => JSON.stringify(await calls(page))).toContain('library://track/9');
});
const clickRow2 = (page: Page) => lib(page, `(L) => L.querySelector('.r[data-c="2"]').click()`);

test('a song kept while a found one is open: the highlight stays on its song', async ({ page }) => {
  await load(page);
  await station(page, 'Man Eater');
  await keep(page).click();
  await openLibrary(page);
  await expect.poll(() => root(page)).toContain('Heard on the radio');
  await clickRow(page, 0, 'Heard on the radio');
  await clickRow(page, 1, 'Man Eater');
  const on = () => lib<string>(page, `(L) => [...L.querySelectorAll('.r[data-c="1"].sel')].map((r) => r.innerText).join()`);
  await expect.poll(on).toContain('Man Eater');
  await station(page, 'Kashmir', 'Led Zeppelin');
  await keep(page).click();
  await expect.poll(async () => (await kept(page))?.length).toBe(2);
  await expect.poll(on).toContain('Man Eater');
});

test('Find with no match says so', async ({ page }) => {
  await load(page);
  await page.evaluate(() => { (window as any).jhNone = true; (window as any).maSearch = {}; });
  await station(page, 'Zzyzx Nothing');
  await keep(page).click();
  await openLibrary(page);
  await expect.poll(() => root(page)).toContain('Heard on the radio');
  await clickRow(page, 0, 'Heard on the radio');
  await clickRow(page, 1, 'Zzyzx Nothing');
  await expect.poll(() => lastRows(page)).toEqual(['Not found in your library or in Music Assistant.']);
});

test('a station that sends no song has no Keep key', async ({ page }) => {
  await load(page);
  await station(page, 'Zeppelin', 'Zeppelin');
  await page.waitForTimeout(300);
  await expect(keep(page)).toHaveCount(0);
});

for (const [w, theme] of [[700, 'streamer'], [700, 'cassette']] as const) {
  test(`Keep song on a tablet: ${theme}`, async ({ page }) => {
    await load(page, { theme }, w);
    await station(page, 'Man Eater');
    await page.locator('ha-card').getByRole('button', { name: 'Keep this song' }).click();
    await expect.poll(() => kept(page)).toEqual([['Man Eater', 'Hall and Oates', 'Zeppelin']]);
  });
}
