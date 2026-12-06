import { expect, test, type Page } from '@playwright/test';
import { clickRow, lib, load, openLibrary } from './helpers';

function wav(sec = 30) {
  const rate = 8000, n = rate * sec, buf = new Uint8Array(44 + n * 2), v = new DataView(buf.buffer);
  const str = (o: number, x: string) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  return buf;
}
const wp = (page: Page) => page.evaluate(() => { const w = (window as any).__hifiWebPlayer; return { idx: w.idx, phase: w.phase?.kind ?? null, url: w.cur()?.url }; });
const browser = (page: Page) => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('browser')).click());
const six = ['A', 'B', 'C', 'D', 'E', 'F'];

test('a list where every track fails stops after 3, says why, and does not run on', async ({ page }) => {
  await page.route('**/media/*.wav', (r) => r.fulfill({ status: 404 }));
  await load(page);
  await browser(page);
  await page.evaluate((l) => (window as any).__hifiWebPlayer.load(l.map((t) => ({ url: `/media/${t}.wav`, title: `Track ${t}` }))), six);
  await expect.poll(() => wp(page)).toMatchObject({ idx: 2, phase: 'failed' });
  await page.waitForTimeout(1500);
  expect(await wp(page)).toMatchObject({ idx: 2, phase: 'failed' });
});

test('Stop while tracks are failing: nothing starts again', async ({ page }) => {
  // each address is refused half a second after it is asked for, as a slow server would
  await page.route('**/media/*.wav', (r) => setTimeout(() => r.fulfill({ status: 401 }).catch(() => {}), 500));
  await load(page);
  await browser(page);
  await page.evaluate((l) => (window as any).__hifiWebPlayer.load(l.map((t) => ({ url: `/media/${t}.wav`, title: `Track ${t}` }))), six);
  await page.evaluate(() => (window as any).__hifiWebPlayer.cmd('stop'));
  await page.waitForTimeout(2000);
  expect(await wp(page)).toMatchObject({ idx: 0, phase: null });
});

test('a refused address is fetched again once, then the track plays', async ({ page }) => {
  await page.route('**/media/old*.wav', (r) => r.fulfill({ status: 401 }));
  await load(page);
  await browser(page);
  // the fresh address is the test server's real tone stream
  await page.evaluate(() => {
    const w = window as any; w.refreshes = 0;
    w.__hifiWebPlayer.load([
      { url: '/media/old1.wav', title: 'Signed before the restart', refresh: async () => { w.refreshes++; return 'http://localhost:8790/stream/tone.wav'; } },
      { url: '/media/old2.wav', title: 'Next' },
    ]);
  });
  await expect.poll(() => wp(page), { timeout: 10000 }).toMatchObject({ idx: 0, phase: 'playing', url: 'http://localhost:8790/stream/tone.wav' });
  expect(await page.evaluate(() => (window as any).refreshes)).toBe(1);
});

test('a refresh that brings nothing new does not loop: the player moves on', async ({ page }) => {
  await page.route('**/media/*.wav', (r) => r.fulfill({ status: 401 }));
  await load(page);
  await browser(page);
  await page.evaluate(() => {
    const w = window as any; w.refreshes = 0;
    const same = async () => { w.refreshes++; return '/media/A.wav'; };
    w.__hifiWebPlayer.load(['A', 'B', 'C', 'D'].map((t) => ({ url: `/media/${t}.wav`, title: t, refresh: same })));
  });
  await expect.poll(() => wp(page)).toMatchObject({ idx: 2, phase: 'failed' });
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => (window as any).refreshes)).toBe(3);
});

/** JellyHA searches for one album's tracks, as sent over the websocket. */
const albumCalls = (page: Page) => page.evaluate(() => (window as any).calls.filter((c: any[]) => c[0] === 'ws' && c[2]?.domain === 'jellyha' && c[2]?.service_data?.parent_id === 'a3').length);

test('JellyHA in this browser: no fetch while addresses are good; one per album after Home Assistant reconnects', async ({ page }) => {
  await page.route('http://ha.local/**', (r) => r.fulfill({ status: 200, contentType: 'audio/wav', body: wav() as any }));
  await load(page);
  await browser(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Jellyfin · Folders');
  await clickRow(page, 1, 'Rock'); await clickRow(page, 2, 'Dire Straits'); await clickRow(page, 3, 'Brothers');
  const playRow = (n: number) => lib(page, `(L) => [...L.querySelectorAll('.col')].pop().querySelectorAll('.r .rp')[${n}].click()`);
  const before = await albumCalls(page);
  await playRow(0);
  await expect.poll(() => page.evaluate(() => (window as any).__hifiWebPlayer.queue.length)).toBe(3);
  expect(await albumCalls(page)).toBe(before);
  // Home Assistant restarts: the page reconnects; the next play fetches the album once, for all its tracks
  await page.evaluate(() => (window as any).connEvents.ready());
  await playRow(1);
  await expect.poll(() => albumCalls(page)).toBe(before + 1);
  await playRow(2);
  await page.waitForTimeout(500);
  expect(await albumCalls(page)).toBe(before + 1);
});
