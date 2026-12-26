import { expect, test } from '@playwright/test';
import { calls, clickRow, lib, load, openLibrary } from './helpers';

const col = (page: any) => lib<string>(page, `(L) => [...L.querySelectorAll('.col')].pop().innerText`);
const wp = (page: any) => page.evaluate(() => { const w = (window as any).__hifiWebPlayer; return { idx: w.idx, titles: w.queue.map((x: any) => x.title) }; });

function wav(sec = 30) {
  const rate = 8000, n = rate * sec, buf = new Uint8Array(44 + n * 2), v = new DataView(buf.buffer);
  const str = (o: number, x: string) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  return buf;
}

test('Up next on This browser: play, move and remove tracks', async ({ page }) => {
  const body = wav();
  await page.route('**/media/*.wav', (r) => r.fulfill({ status: 200, contentType: 'audio/wav', body: body as any }));
  await load(page);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('browser')).click());
  await page.evaluate(() => (window as any).__hifiWebPlayer.load(['A', 'B', 'C', 'D'].map((t) => ({ url: `/media/${t}.wav`, title: `Track ${t}` }))));
  await openLibrary(page);
  await clickRow(page, 0, 'Up next');
  await expect.poll(() => col(page)).toContain('Track D');
  expect(await col(page)).toContain('Now playing');
  // move C up, remove D, jump to B
  const row = (name: string, btn: string) => lib(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r')].find((r) => r.textContent.includes(${JSON.stringify(name)})).querySelector('[title="${btn}"]').click()`);
  await row('Track C', 'Move up');
  await expect.poll(() => wp(page)).toEqual({ idx: 0, titles: ['Track A', 'Track C', 'Track B', 'Track D'] });
  await row('Track D', 'Remove');
  await expect.poll(() => wp(page)).toEqual({ idx: 0, titles: ['Track A', 'Track C', 'Track B'] });
  await row('Track B', 'Play');
  await expect.poll(() => wp(page)).toEqual({ idx: 2, titles: ['Track A', 'Track C', 'Track B'] });
  await expect.poll(() => col(page)).not.toContain('Track C');
});

test('Up next on a Music Assistant player: now, next, how many more, and Clear the queue', async ({ page }) => {
  await load(page);
  await openLibrary(page);
  await clickRow(page, 0, 'Up next');
  await expect.poll(() => col(page)).toContain('Money for Nothing');
  expect(await col(page)).toContain('and 10 more in the queue');
  await lib(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.pa')].find((b) => b.textContent.includes('CLEAR')).click()`);
  await expect.poll(async () => (await calls(page)).map((c: any[]) => c[1])).toContain('clear_playlist');
  await expect.poll(() => col(page)).toContain('Nothing queued');
});

test('Add to queue and Play next on This browser work from any row of a folder', async ({ page }) => {
  const body = wav();
  await page.route('**/media/**', (r) => r.fulfill({ status: 200, contentType: 'audio/wav', body: body as any }));
  await load(page);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('browser')).click());
  await page.evaluate(() => (window as any).__hifiWebPlayer.load(['A', 'B'].map((t) => ({ url: `/media/${t}.wav`, title: `Track ${t}` }))));
  await openLibrary(page);
  await clickRow(page, 1, 'Dire Straits');
  await lib(page, `(L) => L.querySelector('.r[data-c="2"][data-r="2"] [title="Add to queue"]').click()`);
  await expect.poll(() => wp(page)).toEqual({ idx: 0, titles: ['Track A', 'Track B', '03 So Far Away.mp3'] });
  await lib(page, `(L) => L.querySelector('.r[data-c="2"][data-r="1"] [title="Play next"]').click()`);
  await expect.poll(() => wp(page)).toEqual({ idx: 0, titles: ['Track A', '02 Walk of Life.mp3', 'Track B', '03 So Far Away.mp3'] });
});
