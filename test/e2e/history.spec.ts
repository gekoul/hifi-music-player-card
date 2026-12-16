import { expect, test, type Page } from '@playwright/test';
import { clickRow, lastCol, lib, load, openLibrary } from './helpers';

const KEY = 'hifi_music_player_history';
const userHistory = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem('__user_data') || '{}')[k] ?? null, KEY);
const root = (page: Page) => lib<string>(page, `(L) => L.querySelector('.col').innerText`);
const rows = (page: Page) => lib<string[]>(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r')].map((r) => r.innerText.replace(/\\s+/g, ' ').trim())`);
const headBtn = (page: Page, text: string) => lib(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.ch button')].find((b) => b.textContent.trim().toUpperCase().startsWith(${JSON.stringify(text.toUpperCase())})).click()`);

async function playAlbum(page: Page) {
  await openLibrary(page);
  await clickRow(page, 0, 'Jellyfin · Folders');
  await clickRow(page, 1, 'Rock'); await clickRow(page, 2, 'Dire Straits'); await clickRow(page, 3, 'Brothers');
  await lib(page, `(L) => [...L.querySelectorAll('.col')].pop().querySelector('.pa').click()`);   // Play all
}
/** a user whose history is already in Home Assistant */
async function seedUser(page: Page) {
  await page.addInitScript((k) => {
    const now = Math.floor(Date.now() / 1000), D = 86400;
    const it = (t: string) => ({ src: 'ms', id: `media-source://media_source/local/${t}`, t, nav: true, play: true, ic: 'mdi:album', mclass: 'album' });
    const h = { v: 1, items: [
      { k: 'A', it: it('Album A'), plays: [now - 60, now - 2 * D, now - 3 * D], last: now - 60 },
      { k: 'B', it: it('Album B'), plays: [now - 20 * D, now - 20 * D - 1, now - 21 * D, now - 22 * D, now - 23 * D], last: now - 20 * D },
      { k: 'C', it: it('Album C'), plays: [] },
    ] };
    if (!localStorage.getItem('__user_data')) localStorage.setItem('__user_data', JSON.stringify({ [k]: h }));
  }, KEY);
}

test('playing an album puts it in History, with one play today', async ({ page }) => {
  await load(page);
  await playAlbum(page);
  await expect.poll(async () => (await userHistory(page))?.items?.map((e: any) => [e.it.t, e.plays.length])).toEqual([['Brothers in Arms', 1]]);
  await page.reload();
  await page.waitForFunction(() => (window as any).el?.shadowRoot?.querySelector('hifi-library')?.shadowRoot?.querySelector('.r[data-c="0"]'));
  expect(await root(page)).toContain('History');
  expect(await root(page)).not.toContain('Recently played');
  await clickRow(page, 0, 'History');
  expect((await rows(page))[0]).toMatch(/Brothers in Arms.*1 play · today/);
});

test('Recent, This week and This month', async ({ page }) => {
  await seedUser(page);
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'History');
  const recent = await rows(page);
  expect(recent.map((r) => r.match(/Album [ABC]/)?.[0])).toEqual(['Album A', 'Album B', 'Album C']);
  expect(recent[0]).toContain('3 plays · today');
  expect(recent[1]).toContain('5 plays');
  expect(recent[2]).not.toMatch(/play|ago|today/);
  await headBtn(page, 'This week');
  await expect.poll(async () => (await rows(page)).map((r) => r.match(/Album [ABC]/)?.[0])).toEqual(['Album A']);
  expect((await rows(page))[0]).toContain('3 plays');
  await headBtn(page, 'This month');
  await expect.poll(async () => (await rows(page)).map((r) => r.match(/Album [ABC]/)?.[0])).toEqual(['Album B', 'Album A']);
});

test('the old Recently played list of this browser moves into History, without dates', async ({ page }) => {
  await load(page);
  const sk = await page.evaluate(() => (window as any).el.shadowRoot.querySelector('hifi-library').storeKey);
  await page.evaluate((k) => localStorage.setItem(k + ':recent', JSON.stringify([{ src: 'ms', id: 'media-source://media_source/local/Old', t: 'Old Album', nav: true, play: true, ic: 'mdi:album' }])), sk);
  await page.reload();
  await page.waitForFunction(() => (window as any).el?.shadowRoot?.querySelector('ha-card'));
  await openLibrary(page);
  await clickRow(page, 0, 'History');
  expect(await lastCol(page)).toContain('Old Album');
  expect((await rows(page))[0]).not.toMatch(/play|today/);
  expect((await userHistory(page))?.items?.map((e: any) => e.it.t)).toEqual(['Old Album']);
});

test('Clear history asks once more, then empties it', async ({ page }) => {
  await seedUser(page);
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'History');
  await headBtn(page, 'Clear history');
  expect(await lastCol(page)).toMatch(/tap again to clear/i);
  expect((await userHistory(page)).items).toHaveLength(3);
  await headBtn(page, 'Tap again');
  await expect.poll(async () => (await userHistory(page)).items).toEqual([]);
  await expect.poll(() => root(page)).not.toContain('History');
});

test('without Home Assistant\'s user data the play is kept in this browser', async ({ page }) => {
  await page.addInitScript(() => { (window as any).userDataFails = true; });
  const errors = await load(page);
  await playAlbum(page);
  await expect.poll(() => root(page)).toContain('History');
  await clickRow(page, 0, 'History');
  expect((await rows(page))[0]).toMatch(/Brothers in Arms.*1 play · today/);
  expect(errors).toEqual([]);
});

test("opening History with several Jellyfin folders reads the Jellyfin album list once", async ({ page }) => {
  await page.addInitScript((k) => {
    const now = Math.floor(Date.now() / 1000);
    const dir = (t: string) => ({ src: "jh", jk: "dir", rel: "Rock", t, nav: true, ic: "mdi:folder" });
    localStorage.setItem("__user_data", JSON.stringify({ [k]: { v: 1, items: [1, 2, 3].map((i) => ({ k: "R" + i, it: dir("Rock " + i), plays: [now - i], last: now - i })) } }));
  }, KEY);
  await load(page);
  await page.evaluate(() => { localStorage.removeItem("hifi_jh_folders_v1"); (window as any).calls.length = 0; });
  await openLibrary(page);
  await clickRow(page, 0, "History");
  const crawls = await page.evaluate(() => (window as any).calls.filter((c: any) => c[1] === "call_service" && c[2]?.service_data?.media_type === "MusicAlbum" && !c[2]?.service_data?.offset).length);
  expect(crawls).toBe(1);
});
