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
