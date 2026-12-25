import { expect, test, type Page } from '@playwright/test';
import { clickRow, lib, load, openLibrary } from './helpers';

const KEY = 'hifi_music_player_mixtapes';
const tapes = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem('__user_data') || '{}')[k] ?? null, KEY);
const root = (page: Page) => lib<string>(page, `(L) => L.querySelector('.col').innerText`);
const last = (page: Page) => lib<string>(page, `(L) => [...L.querySelectorAll('.col')].pop().innerText`);
const lastRows = (page: Page) => lib<string[]>(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r, .msg')].map((r) => r.innerText.replace(/\\s+/g, ' ').trim())`);
const ref = (n: number, t: string, dur?: number, img?: string) => ({ k: `ms|ms/ds/${n}`, src: 'ms', id: `ms/ds/${n}`, t, ...(dur ? { dur } : {}), ...(img ? { img } : {}) });
const A = ref(1, '01 Money for Nothing.mp3', 60, 'https://img.example/a.png'), B = ref(2, '02 Walk of Life.mp3', 120), C = ref(3, '03 So Far Away.mp3', 180);
/** a user who already has mixtapes in Home Assistant */
async function seed(page: Page, list: unknown[]) {
  await page.addInitScript(([k, v]) => { if (!localStorage.getItem('__user_data')) localStorage.setItem('__user_data', JSON.stringify({ [k as string]: v })); }, [KEY, { v: 1, t: 1, tapes: list }] as const);
}
const tape = (id: string, name: string, items: unknown[]) => ({ id, name, made: 1, items });
/** clicks a button by its text (or aria-label) in the last column, or in the column `col` */
const press = (page: Page, text: string | RegExp, col?: number) => lib(page, `(L) => { const c = ${col === undefined ? `[...L.querySelectorAll('.col')].pop()` : `L.querySelectorAll('.col')[${col}]`}; const re = ${text instanceof RegExp ? text.toString() : `new RegExp(${JSON.stringify(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))}, 'i')`}; const b = [...c.querySelectorAll('button')].find((x) => re.test(x.textContent) || re.test(x.getAttribute('aria-label') || '')); if (!b) return 'none'; b.click(); return 'ok'; }`);
/** types a name into the name field and presses Enter */
const typeName = async (page: Page, name: string) => {
  await page.waitForFunction(() => !!(window as any).el.shadowRoot.querySelector('hifi-library').shadowRoot.querySelector('.nm input'));
  await lib(page, `(L) => { const i = L.querySelector('.nm input'); i.value = ${JSON.stringify(name)}; i.dispatchEvent(new Event('input')); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true })); }`);
};
const rowKey = (page: Page, col: number, text: string, label: string) => lib(page, `(L) => { const r = [...L.querySelectorAll('.r[data-c="${col}"]')].find((x) => x.textContent.includes(${JSON.stringify(text)})); const b = r && [...r.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || '').startsWith(${JSON.stringify(label)})); if (!b) return 'none'; b.click(); return 'ok'; }`);
const toast = (page: Page) => lib<string>(page, `(L) => L.querySelector('.toast')?.textContent || ''`);

test('My mixtapes is in Sources from the start and says how to make one', async ({ page }) => {
  await load(page);
  await openLibrary(page);
  expect(await root(page)).toContain('My mixtapes');
  await clickRow(page, 0, 'My mixtapes');
  expect(await last(page)).toContain('No mixtapes yet');
});

test("Save as mixtape makes one of This browser's queue, in order", async ({ page }) => {
  await load(page);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('browser')).click());
  await page.evaluate(() => (window as any).__hifiWebPlayer.load([['1', 'Money'], ['3', 'Far'], ['2', 'Walk']].map(([n, t]) => ({ url: `/media/${n}.wav`, title: t, ref: { src: 'ms', id: `ms/ds/${n}` } }))));
  await openLibrary(page);
  await clickRow(page, 0, 'Up next');
  expect(await press(page, 'Save as mixtape')).toBe('ok');
  await typeName(page, '  Sunday   morning ');
  await expect.poll(async () => (await tapes(page))?.tapes?.map((x: any) => [x.name, x.items.map((i: any) => i.k)])).toEqual([['Sunday morning', ['ms|ms/ds/1', 'ms|ms/ds/3', 'ms|ms/ds/2']]]);
});

test('Save as mixtape is not offered for a speaker\'s queue', async ({ page }) => {
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Up next');
  expect(await press(page, 'Save as mixtape')).toBe('none');
});

test('the add key on a track row: into a mixtape, or a new one', async ({ page }) => {
  await seed(page, [tape('s1', 'Sunday', [A])]);
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Multimedia');
  await clickRow(page, 1, 'Dire Straits');
  expect(await rowKey(page, 2, 'Walk of Life', 'Add to mixtape')).toBe('ok');
  await expect.poll(() => lib<string[]>(page, `(L) => [...L.querySelectorAll('.mn button:not(.mx)')].map((b) => b.textContent.trim())`)).toEqual(['Sunday', 'New mixtape…']);
  await lib(page, `(L) => [...L.querySelectorAll('.mn button:not(.mx)')][0].click()`);
  await expect.poll(async () => (await tapes(page))?.tapes?.[0]?.items?.map((i: any) => i.k)).toEqual(['ms|ms/ds/1', 'ms|ms/ds/2']);
  await expect.poll(() => toast(page)).toContain('Added to Sunday');
  // a new one, with an empty name: the date and time
  await rowKey(page, 2, 'So Far Away', 'Add to mixtape');
  await lib(page, `(L) => [...L.querySelectorAll('.mn button:not(.mx)')].pop().click()`);
  await typeName(page, '   ');
  await expect.poll(async () => (await tapes(page))?.tapes?.length).toBe(2);
  const t = await tapes(page);
  expect(t.tapes[0].name).toMatch(/\d/);
  expect(t.tapes[0].items.map((i: any) => i.k)).toEqual(['ms|ms/ds/3']);
});

test('inside a mixtape: move, remove, rename and delete; the list row shows tracks, time and artwork', async ({ page }) => {
  await seed(page, [tape('s1', 'Evening', [A, B, C])]);
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'My mixtapes');
  const row = await lastRows(page);
  expect(row[0]).toMatch(/Evening.*3 tracks · 6:00/);
  expect(await lib(page, `(L) => [...L.querySelectorAll('.col')].pop().querySelector('.r img')?.getAttribute('src')`)).toBe('https://img.example/a.png');
  await clickRow(page, 1, 'Evening');
  await rowKey(page, 2, 'So Far Away', 'Move up');
  await expect.poll(async () => (await tapes(page))?.tapes?.[0]?.items?.map((i: any) => i.k)).toEqual(['ms|ms/ds/1', 'ms|ms/ds/3', 'ms|ms/ds/2']);
  await rowKey(page, 2, 'Money for Nothing', 'Remove');
  await expect.poll(async () => (await tapes(page))?.tapes?.[0]?.items?.map((i: any) => i.k)).toEqual(['ms|ms/ds/3', 'ms|ms/ds/2']);
  expect(await press(page, 'Rename')).toBe('ok');
  await typeName(page, 'x'.repeat(80));
  await expect.poll(async () => (await tapes(page))?.tapes?.[0]?.name).toBe('x'.repeat(60));
  expect(await press(page, /^delete/i)).toBe('ok');
  expect((await tapes(page))?.tapes?.length).toBe(1);
  expect(await press(page, /tap again/i)).toBe('ok');
  await expect.poll(async () => (await tapes(page))?.tapes).toEqual([]);
  await expect.poll(() => last(page)).toContain('No mixtapes yet');
});

test('past the limits nothing is added and the card says why', async ({ page }) => {
  await seed(page, Array.from({ length: 50 }, (_, i) => tape('t' + i, 'Tape ' + i, [])));
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Multimedia');
  await clickRow(page, 1, 'Dire Straits');
  await rowKey(page, 2, 'Walk of Life', 'Add to mixtape');
  await lib(page, `(L) => [...L.querySelectorAll('.mn button:not(.mx)')].pop().click()`);
  await typeName(page, 'One more');
  await expect.poll(() => toast(page)).toContain('Mixtapes are full');
  expect((await tapes(page))?.tapes?.length).toBe(50);
});

// ── playing a list ──
const J = { k: 'jh|t1', src: 'jh', id: 't1', t: 'So Far Away', albumId: 'a3' };
const M = { k: 'ma|library://track/9', src: 'ma', id: 'library://track/9', t: 'Romeo and Juliet', ctype: 'track' };
const output = (page: Page, name: string) => page.evaluate((n) => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes(n)).click(), name);
const sent = (page: Page) => page.evaluate(() => (window as any).calls.filter((c: any[]) => c[0] !== 'ws' && ['play_media', 'play_music'].includes(c[1]))
  .map((c: any[]) => [`${c[0]}.${c[1]}`, c[2].media_id || c[2].media_content_id || c[2].item_id, c[2].enqueue ?? null]));
const queue = (page: Page) => page.evaluate(() => (window as any).__hifiWebPlayer.queue.map((x: any) => x.url));
async function playTape(page: Page, items: unknown[], speaker: string, key: RegExp = /play all/i, cfg: Record<string, unknown> = {}) {
  await seed(page, [tape('m1', 'Mixed', items)]);
  await load(page, cfg);
  await output(page, speaker);
  await openLibrary(page);
  await clickRow(page, 0, 'My mixtapes');
  await clickRow(page, 1, 'Mixed');
  await page.evaluate(() => { (window as any).calls.length = 0; });
  expect(await press(page, key)).toBe('ok');
}

test('on This browser a list plays what it can and says how many it skipped', async ({ page }) => {
  await playTape(page, [A, B, J, M], 'browser');
  await expect.poll(() => queue(page)).toEqual([expect.stringMatching(/\/media\/local\/x\.mp3$/), expect.stringMatching(/\/media\/local\/x\.mp3$/), expect.stringMatching(/\/api\/jellyha\/stream\/x\/t1$/)]);
  await expect.poll(() => toast(page)).toContain("1 tracks can't play on This browser");
});

test('a Jellyfin track kept without a working address gets a fresh one before it plays', async ({ page }) => {
  await playTape(page, [{ ...J, img: undefined }], 'browser');
  await expect.poll(() => queue(page)).toEqual([expect.stringMatching(/\/api\/jellyha\/stream\/x\/t1$/)]);
  expect(await page.evaluate(() => (window as any).calls.some((c: any[]) => c[0] === 'ws' && c[2]?.domain === 'jellyha' && c[2]?.service_data?.parent_id === 'a3'))).toBe(true);
});

test('on a Music Assistant speaker: the first replaces, the rest are added, each by its own route', async ({ page }) => {
  await playTape(page, [A, B, J, M], 'WiiM Attic');
  await expect.poll(() => sent(page)).toEqual([
    ['media_player.play_media', 'ms/ds/1', 'replace'],
    ['media_player.play_media', 'ms/ds/2', 'add'],
    ['media_player.play_media', expect.stringMatching(/\/api\/jellyha\/stream\/x\/t1$/), 'add'],
    ['music_assistant.play_media', 'library://track/9', 'add'],
  ]);
});

test('a Jellyfin track first on a speaker plays through JellyHA', async ({ page }) => {
  await playTape(page, [J, A], 'WiiM Attic');
  await expect.poll(() => sent(page)).toEqual([['jellyha.play_music', 't1', null], ['media_player.play_media', 'ms/ds/1', 'add']]);
});

test('a speaker without a queue gets only the first track it can play', async ({ page }) => {
  await playTape(page, [M, A, B], 'Plex', /play all/i, { discovery: { also: ['media_player.plex_office'] } });
  await expect.poll(() => sent(page)).toEqual([['media_player.play_media', 'ms/ds/1', null]]);
  await expect.poll(() => toast(page)).toContain("1 tracks can't play on Plex");
});

test('Shuffle on a speaker sends every track, in a shuffled order', async ({ page }) => {
  await page.addInitScript(() => { let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; });
  const many = Array.from({ length: 8 }, (_, i) => ref(i + 1, `Track ${i + 1}`));
  await playTape(page, many, 'WiiM Attic', /^⇄/);
  await expect.poll(async () => (await sent(page)).length).toBe(8);
  const ids = (await sent(page)).map((c: any[]) => c[1]);
  expect([...ids].sort()).toEqual(many.map((x) => x.id).sort());
  expect(ids).not.toEqual(many.map((x) => x.id));
  expect((await sent(page)).map((c: any[]) => c[2])).toEqual(['replace', ...Array(7).fill('add')]);
});

test('a list where nothing can play says so, and the music playing goes on', async ({ page }) => {
  await page.goto('/test/harness.html');
  await playTape(page, [M], 'browser');
  await expect.poll(() => toast(page)).toContain("None of these tracks can play on This browser");
  expect(await sent(page)).toEqual([]);
  expect(await page.evaluate(() => (window as any).calls.filter((c: any[]) => /stop|clear/.test(c[1])).length)).toBe(0);
});

test("a row's play key starts the list from that row", async ({ page }) => {
  await seed(page, [tape('m1', 'Mixed', [A, B, C])]);
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'My mixtapes');
  await clickRow(page, 1, 'Mixed');
  await page.evaluate(() => { (window as any).calls.length = 0; });
  expect(await rowKey(page, 2, 'Walk of Life', 'Play')).toBe('ok');
  await expect.poll(() => sent(page)).toEqual([['media_player.play_media', 'ms/ds/2', 'replace'], ['media_player.play_media', 'ms/ds/3', 'add']]);
});

// ── review fixes ──
const L = `window.el.shadowRoot.querySelector('hifi-library')`;
test('the player ♡ shows ♥ for a liked track while the library is closed', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('__user_data', JSON.stringify({ hifi_music_player_liked: { v: 1, t: 1, items: [{ k: 'ms|ms/ds/1', src: 'ms', id: 'ms/ds/1', t: '01 Money for Nothing.mp3' }] } })));
  await load(page);
  await output(page, 'browser');
  await page.evaluate(() => (window as any).__hifiWebPlayer.load([{ url: '/media/1.wav', title: 'Money', ref: { src: 'ms', id: 'ms/ds/1' } }]));
  await expect.poll(() => page.evaluate(() => (window as any).el.shadowRoot.querySelector('.fav')?.getAttribute('aria-pressed'))).toBe('true');
});

test('on a speaker, a newer play stops the list being added', async ({ page }) => {
  await seed(page, [tape('m1', 'Mixed', [A, B, C])]);
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'My mixtapes');
  await clickRow(page, 1, 'Mixed');
  await page.evaluate(() => { const w = window as any, cs = w.hass.callService; w.calls.length = 0;
    w.hass.callService = (d: string, s: string, data: any, t: any) => (data?.enqueue === 'replace' && !w.held ? (w.held = true, new Promise((r) => { w.release = () => r(cs(d, s, data, t)); })) : cs(d, s, data, t)); });
  await press(page, /play all/i);
  await page.waitForFunction(() => !!(window as any).release);
  await page.evaluate(`${L}._play({ src: 'ms', id: 'ms/other', t: 'Other', play: true, ctype: 'music' })`);
  await page.evaluate(() => (window as any).release());
  await page.waitForTimeout(500);
  expect((await sent(page)).filter((c: any[]) => c[2] === 'add')).toEqual([]);
});

test('on This browser, a newer play is not replaced by a list still looking up its first track', async ({ page }) => {
  await seed(page, [tape('m1', 'Mixed', [J, A])]);
  await load(page);
  await output(page, 'browser');
  await openLibrary(page);
  await clickRow(page, 0, 'My mixtapes');
  await clickRow(page, 1, 'Mixed');
  await page.evaluate(() => { const w = window as any, ws = w.hass.callWS;
    w.hass.callWS = (m: any) => (m.domain === 'jellyha' && !w.held ? (w.held = true, new Promise((r) => { w.release = () => r(ws(m)); })) : ws(m)); });
  await press(page, /play all/i);
  await page.waitForFunction(() => !!(window as any).release);
  await page.evaluate(`${L}._play({ src: 'ms', id: 'ms/ds/3', t: 'Other', play: true, ctype: 'music' })`);
  await expect.poll(() => page.evaluate(() => (window as any).__hifiWebPlayer.queue.map((x: any) => x.title))).toEqual(['Other']);
  await page.evaluate(() => (window as any).release());
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as any).__hifiWebPlayer.queue.map((x: any) => x.title))).toEqual(['Other']);
});

test('Retry after a list play plays that list again', async ({ page }) => {
  await seed(page, [tape('m1', 'Mixed', [A, B])]);
  await load(page);
  await output(page, 'browser');
  await openLibrary(page);
  await page.evaluate(`${L}._play({ src: 'ms', id: 'ms/ds/3', t: 'Other', play: true, ctype: 'music' })`);
  await clickRow(page, 0, 'My mixtapes');
  await clickRow(page, 1, 'Mixed');
  await press(page, /play all/i);
  await expect.poll(() => page.evaluate(() => (window as any).__hifiWebPlayer.queue.length)).toBe(2);
  await page.evaluate(() => (window as any).__hifiWebPlayer.load([]));
  await page.evaluate(`${L}.replay()`);
  await expect.poll(() => page.evaluate(() => (window as any).__hifiWebPlayer.queue.map((x: any) => x.title))).toEqual([A.t, B.t]);
});

test('a mixtape that could not be saved says so, not that the mixtapes are full', async ({ page }) => {
  await page.addInitScript(() => { (window as any).userDataFails = true; });
  await load(page);
  await openLibrary(page);
  const said = await lib<string>(page, `async (L) => { const h = L.host; h._naming = { ci: 0, kind: 'new', refs: [] }; await h._nameDone('Road trip'); return h._toast.text; }`);
  expect(said).toBe('Not saved: no connection yet. Try again in a moment.');
});
