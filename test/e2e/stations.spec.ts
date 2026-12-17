import { expect, test, type Page } from '@playwright/test';
import { calls, clickRow, lib, load, openLibrary } from './helpers';

const KEY = 'hifi_music_player_stations';
const userStations = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem('__user_data') || '{}')[k] ?? null, KEY);
const root = (page: Page) => lib<string>(page, `(L) => L.querySelector('.col').innerText`);
const rows = (page: Page) => lib<string[]>(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r, .msg')].map((r) => r.innerText.replace(/\\s+/g, ' ').trim())`);
/** the heart of a row in column `col` */
const heart = (page: Page, col: number, text: string, js = 'b.click()') => lib(page, `(L) => { const r = [...L.querySelectorAll('.r[data-c="${col}"]')].find((x) => x.textContent.includes(${JSON.stringify(text)})); const b = r && r.querySelector('.fv'); return b ? (${js}) : 'no heart'; }`);
const reopen = async (page: Page) => {
  await page.reload();
  await page.waitForFunction(() => (window as any).el?.shadowRoot?.querySelector('hifi-library')?.shadowRoot?.querySelector('.r[data-c="0"]'));
};
/** a user who already has stations in Home Assistant */
async function seed(page: Page, items: unknown[], hidden: string[] = []) {
  await page.addInitScript(([k, v]) => { if (!localStorage.getItem('__user_data')) localStorage.setItem('__user_data', JSON.stringify({ [k as string]: v })); }, [KEY, { v: 1, t: 1, items, hidden }] as const);
}
/** logo addresses answer with a picture */
const logoAnswers = (page: Page) => page.route('https://img.example/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>' }));
const rock = { k: 'ms|media-source://radio_browser/rb-rock', it: { src: 'ms', id: 'media-source://radio_browser/rb-rock', t: 'Rock FM 96.9', ctype: 'audio/mpeg', mclass: 'music', play: true, img: 'https://img.example/rockfm969logo.png' } };

test('heart a Radio Browser station: Stations lists it, kept for the user', async ({ page }) => {
  await load(page);
  await openLibrary(page);
  expect(await root(page)).not.toContain('Stations');
  await clickRow(page, 0, 'Radio · Radio Browser');
  await clickRow(page, 1, 'Greece');
  expect(await heart(page, 2, 'Rock FM', `b.getAttribute('aria-pressed')`)).toBe('false');
  expect(await heart(page, 2, 'Classic Rock', `b.getAttribute('aria-pressed')`)).toBe('false');
  await heart(page, 2, 'Rock FM');
  await expect.poll(async () => (await userStations(page))?.items?.map((e: any) => e.k)).toEqual(['ms|media-source://radio_browser/rb-rock']);
  expect(await heart(page, 2, 'Rock FM', `b.getAttribute('aria-pressed')`)).toBe('true');
  await expect.poll(() => root(page)).toContain('Stations');
  await reopen(page);
  expect(await root(page)).toContain('Stations');
  await clickRow(page, 0, 'Stations');
  const r = await rows(page);
  expect(r).toHaveLength(1);
  expect(r[0]).toMatch(/Rock FM 96\.9.*Radio · Radio Browser/);
});

test('heart again removes it; an emptied list says how to add one', async ({ page }) => {
  await seed(page, [rock]);
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Stations');
  await heart(page, 1, 'Rock FM');
  await expect.poll(async () => (await userStations(page))?.items).toEqual([]);
  await expect.poll(() => rows(page)).toEqual([expect.stringContaining('♡')]);
  await reopen(page);
  expect(await root(page)).not.toContain('Stations');
});

test("Music Assistant's station favourites are listed; removing one hides it in the card only", async ({ page }) => {
  await page.addInitScript(() => { (window as any).maFavRadio = true; });
  await load(page);
  await openLibrary(page);
  await expect.poll(() => root(page)).toContain('Stations');
  await clickRow(page, 0, 'Stations');
  expect((await rows(page))[0]).toMatch(/Rock FM 96\.9.*Music Assistant/);
  await heart(page, 1, 'Rock FM');
  await expect.poll(async () => (await userStations(page))?.hidden).toEqual(['ma|library://radio/7']);
  expect((await calls(page)).filter((c: any[]) => c[0] === 'music_assistant')).toEqual([]);
  await reopen(page);
  expect(await root(page)).not.toContain('Stations');
});

test('tapping a listed station plays it on the selected speaker', async ({ page }) => {
  await seed(page, [rock]);
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Stations');
  await lib(page, `(L) => [...L.querySelectorAll('.r[data-c="1"]')][0].click()`);
  await expect.poll(async () => (await calls(page)).find((c: any[]) => c[1] === 'play_media')?.[2])
    .toMatchObject({ entity_id: 'media_player.wiim_pro_6a20', media_content_id: 'media-source://radio_browser/rb-rock' });
});

test("another speaker's preset plays on the selected speaker, found through Radio Browser", async ({ page }) => {
  await seed(page, [{ k: 'pb|media_player.wiim_kitchen|wiim_preset/1', it: { src: 'pb', entity: 'media_player.wiim_kitchen', id: 'wiim_preset/1', t: 'Rock FM 96.9', ctype: 'audio/mpeg', mclass: 'music', play: true, dev: true } }]);
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Stations');
  expect((await rows(page))[0]).toMatch(/Rock FM 96\.9.*On this player · WiiM Kitchen/);
  await lib(page, `(L) => [...L.querySelectorAll('.r[data-c="1"]')][0].click()`);
  await expect.poll(async () => (await calls(page)).filter((c: any[]) => c[1] === 'play_media').map((c: any[]) => [c[2].entity_id, c[2].media_content_id]))
    .toEqual([['media_player.wiim_pro_6a20', 'media-source://radio_browser/rb-rock']]);
});

test('a station without a picture shows its initials; its logo is looked up through Home Assistant and kept', async ({ page }) => {
  const pre = (n: number, t: string) => ({ k: `pb|media_player.wiim_kitchen|wiim_preset/${n}`, it: { src: 'pb', entity: 'media_player.wiim_kitchen', id: `wiim_preset/${n}`, t, ctype: 'audio/mpeg', mclass: 'music', play: true } });
  await seed(page, [pre(1, 'Rock FM 96.9'), pre(2, 'Lampsi 92.3')]);
  await logoAnswers(page);
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Stations');
  const tile = (name: string) => lib(page, `(L) => { const r = [...L.querySelectorAll('.r[data-c="1"]')].find((x) => x.textContent.includes(${JSON.stringify(name)})); return [r.querySelector('.ini')?.textContent || '', r.querySelector('img')?.getAttribute('src') || '']; }`);
  await expect.poll(async () => (await userStations(page))?.items?.map((e: any) => e.logo ?? null)).toEqual(['https://img.example/rockfm969logo.png', null]);
  await expect.poll(() => tile('Rock FM')).toEqual(['RF', 'https://img.example/rockfm969logo.png']);
  expect(await tile('Lampsi')).toEqual(['L', '']);
});

/** the speaker now reports a live station: no length, no picture */
const onAir = (page: Page, title: string) => page.evaluate((t) => {
  const w = window as any, id = 'media_player.wiim_pro_6a20', st = w.hass.states[id];
  const { media_duration, media_position, entity_picture, ...rest } = st.attributes;
  void media_duration; void media_position; void entity_picture;
  w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...st, state: 'playing', last_updated: new Date().toISOString(), attributes: { ...rest, media_title: t, media_artist: '', media_album_name: '' } } } }; w.el.hass = w.hass;
}, title);
const favKey = (page: Page, js: string) => page.evaluate(`(() => { const R = el.shadowRoot; const b = R.querySelector('.fav') || [...R.querySelectorAll('button')].find((x) => /favourite/i.test(x.getAttribute('aria-label') || '')); return (${js}); })()`);

test('the ♡ key adds the station that is playing; its logo becomes the artwork', async ({ page }) => {
  await logoAnswers(page);
  await load(page, { theme: 'streamer', remember_theme: false });
  await openLibrary(page);
  await clickRow(page, 0, 'Radio · Radio Browser');
  await clickRow(page, 1, 'Greece');
  await lib(page, `(L) => [...L.querySelectorAll('.r[data-c="2"]')].find((r) => r.textContent.includes('Rock FM')).click()`);
  await onAir(page, 'Rock FM 96.9');
  await expect.poll(() => favKey(page, `b && b.getAttribute('aria-label')`)).toBe('Add to favourites');
  await favKey(page, 'b.click()');
  await expect.poll(async () => (await userStations(page))?.items?.map((e: any) => e.k)).toEqual(['ms|media-source://radio_browser/rb-rock']);
  await expect.poll(() => favKey(page, 'b.textContent')).toContain('♥');
  expect((await calls(page)).filter((c: any[]) => c[0] === 'button')).toEqual([]);
  await expect.poll(() => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('img')].map((i: any) => i.getAttribute('src')))).toContain('https://img.example/rockfm969logo.png');
  // and again: removed
  await favKey(page, 'b.click()');
  await expect.poll(async () => (await userStations(page))?.items).toEqual([]);
});

test('a song keeps the speaker\'s own favourite key', async ({ page }) => {
  await seed(page, [rock]);
  await load(page, { theme: 'streamer', remember_theme: false });
  await favKey(page, 'b.click()');
  await expect.poll(async () => (await calls(page)).find((c: any[]) => c[0] === 'button')).toEqual(['button', 'press', { entity_id: 'button.wiim_attic_favorite_current_song' }]);
});

test('the tuner dial uses the favourite stations, in the order added', async ({ page }) => {
  await seed(page, [{ ...rock, it: { ...rock.it, t: 'Zeta' } }, { k: 'ma|library://radio/9', it: { src: 'ma', id: 'library://radio/9', t: 'Alpha', ctype: 'radio', play: true } }]);
  await load(page, { theme: 'console', remember_theme: false });
  await expect.poll(() => page.evaluate(() => (window as any).el._presets().map((p: any) => p.name))).toEqual(['Zeta', 'Alpha']);
});

test("an album from a speaker's shared library plays on the selected speaker as before, not through Radio Browser", async ({ page }) => {
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Plex');
  await clickRow(page, 1, 'Music');
  await lib(page, `(L) => [...L.querySelectorAll('.r[data-c="2"]')].find((r) => r.textContent.includes('Abbey Road')).querySelector('.rp').click()`);
  await expect.poll(async () => (await calls(page)).filter((c: any[]) => c[1] === 'play_media').map((c: any[]) => [c[2].entity_id, c[2].media_content_id]))
    .toEqual([['media_player.wiim_pro_6a20', 'plex://track/1']]);
});

/** a second card on the page, with its own library */
const secondCard = (page: Page) => page.evaluate(() => {
  const w = window as any, e = document.createElement('hifi-music-player-card') as any;
  e.setConfig({ type: 'custom:hifi-music-player-card', outputs: 'auto', browser_player: true, key: 'second' });
  e.hass = w.hass; document.getElementById('w')!.appendChild(e); w.el2 = e;
});
const lib2 = <T>(page: Page, fn: string) => page.evaluate(`(() => { const L = el2.shadowRoot.querySelector('hifi-library'); return (${fn})(L); })()`) as Promise<T>;

test('a station added in one card shows as added in the other cards on the page', async ({ page }) => {
  await load(page);
  await secondCard(page);
  await page.waitForFunction(() => (window as any).el2?.shadowRoot?.querySelector('hifi-library'));
  await openLibrary(page);
  await clickRow(page, 0, 'Radio · Radio Browser');
  await clickRow(page, 1, 'Greece');
  await heart(page, 2, 'Rock FM');
  await expect.poll(() => lib2<number>(page, '(L) => L._st.data.items.length')).toBe(1);
});

test('a missing logo is looked up once per page, not again by another card', async ({ page }) => {
  await seed(page, [{ k: 'pb|media_player.wiim_kitchen|wiim_preset/2', it: { src: 'pb', entity: 'media_player.wiim_kitchen', id: 'wiim_preset/2', t: 'Lampsi 92.3', ctype: 'audio/mpeg', mclass: 'music', play: true, dev: true } }]);
  await load(page);
  const reads = () => page.evaluate(() => (window as any).calls.filter((c: any[]) => c[1] === 'rb-country').length);
  await openLibrary(page);
  await clickRow(page, 0, 'Stations');
  await expect.poll(reads).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  const once = await reads();
  await secondCard(page);
  await page.waitForFunction(() => (window as any).el2?.shadowRoot?.querySelector('hifi-library')?.shadowRoot?.querySelector('.tog'));
  await lib2(page, `(L) => L.shadowRoot.querySelector('.tog').click()`);
  await page.waitForFunction(() => [...(window as any).el2.shadowRoot.querySelector('hifi-library').shadowRoot.querySelectorAll('.r[data-c="0"]')].some((r: any) => r.textContent.includes('Stations')));
  await lib2(page, `(L) => [...L.shadowRoot.querySelectorAll('.r[data-c="0"]')].find((r) => r.textContent.includes('Stations')).click()`);
  await page.waitForTimeout(800);
  expect(await reads()).toBe(once);
});

test("Sources doesn't wait for Music Assistant's station favourites; Stations comes when they arrive", async ({ page }) => {
  await page.addInitScript(() => { (window as any).maFavRadio = true; (window as any).maSlow = 6000; });
  await load(page);
  const t0 = Date.now();
  await openLibrary(page);
  expect(Date.now() - t0).toBeLessThan(4000);
  expect(await root(page)).not.toContain('Stations');
  await expect.poll(() => root(page), { timeout: 12000 }).toContain('Stations');
});

test("a speaker's presets get hearts and keep the speaker", async ({ page }) => {
  await load(page, { discovery: { also: ['media_player.wiim_kitchen'] } });
  await openLibrary(page);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('WiiM Kitchen')).click());
  await expect.poll(() => root(page)).toContain('ON THIS PLAYER');
  await clickRow(page, 0, 'WiiM Kitchen');
  await clickRow(page, 1, 'Presets');
  await heart(page, 2, 'Lampsi');
  await expect.poll(async () => (await userStations(page))?.items?.map((e: any) => e.k)).toEqual(['pb|media_player.wiim_kitchen|wiim_preset/2']);
  expect(await heart(page, 1, 'Queue')).toBe('no heart');
});
