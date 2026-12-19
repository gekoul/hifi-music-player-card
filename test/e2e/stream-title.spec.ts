import { test, expect, type Page } from '@playwright/test';
import { load } from './helpers';

const STREAM = 'https://stream.example/imagine.mp3';
/** the card's visible text, spaces collapsed */
const text = (page: Page, which = 'el') => page.evaluate((w) => (window as any)[w].shadowRoot.querySelector('ha-card').innerText.replace(/\s+/g, ' '), which);
/** "This browser" plays a station (a stream from another server); `song` is what the station sends, if anything. */
async function browserStation(page: Page, song?: string) {
  await page.evaluate(([url, s]) => {
    const wp = (window as any).__hifiWebPlayer;
    const t: any = { id: 'library://radio/7', url, title: 'Imagine 897', artist: 'Live radio', live: true, cross: true };
    if (s !== null) t.song = s;
    wp.cur = () => t;
    wp.levels = () => null;
    wp.buffer = () => ({ ahead: 14, stall: false });
    wp.state = () => ({ state: 'playing', attributes: { media_title: t.title, media_artist: t.artist, media_content_id: t.id, media_duration: 0, media_position: 3, media_position_updated_at: new Date().toISOString(), volume_level: 0.4, hifi_song: t.song } });
    wp.emit();
  }, [STREAM, song ?? null] as const);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob,.hm-out,.cl')].find((b: any) => /browser/i.test(b.textContent)).click());
}
/** A station's server that sends the song inside the stream, to any page. */
const icyServer = (page: Page, title: string, asked: string[] = []) => page.route(STREAM, (r) => {
  asked.push(r.request().method());
  // ASCII only, as a string: a byte-array body here never finishes for fetch() in the harness
  const meta = `StreamTitle='${title}';`, n = Math.ceil(meta.length / 16);
  const body = 'U'.repeat(16) + String.fromCharCode(n) + meta + '\0'.repeat(n * 16 - meta.length) + 'U'.repeat(64);
  return r.fulfill({ status: 200, body, headers: { 'content-type': 'audio/mpeg', 'icy-metaint': '16', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Icy-MetaData', 'access-control-expose-headers': 'icy-metaint' } });
});

test('a station on This browser: the song it sends is the title, the station the line under it', async ({ page }) => {
  await load(page, { radio_mode: 'off' });
  await browserStation(page, 'Talking Heads - Psycho Killer');
  const t = await text(page);
  expect(t).toContain('Talking Heads - Psycho Killer');
  expect(t).toContain('Imagine 897');
});

test('radio mode shows the song on its song line', async ({ page }) => {
  await load(page, { theme: 'console' });
  await browserStation(page, 'Talking Heads - Psycho Killer');
  // the Console writes in capitals
  await expect.poll(async () => (await text(page)).toLowerCase()).toContain('talking heads - psycho killer');
  expect((await text(page)).toLowerCase()).toContain('imagine 897');
});

test("a song that is only the station's name is not shown twice", async ({ page }) => {
  await load(page, { radio_mode: 'off' });
  await browserStation(page);
  const count = async () => ((await text(page)).match(/imagine 897/gi) || []).length;
  const before = await count();
  await browserStation(page, 'IMAGINE 897');
  expect(await count()).toBe(before);
});

test('the wall view shows the song', async ({ page }) => {
  await page.clock.install();
  await load(page, { wall_mode: 1 });
  await browserStation(page, 'Talking Heads - Psycho Killer');
  await page.clock.runFor(80_000);
  const wall = await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.wall')?.innerText.replace(/\s+/g, ' ') ?? '');
  expect(wall).toContain('Talking Heads - Psycho Killer');
  expect(wall).toContain('Imagine 897');
});

test('read for real: a station that sends its song in the stream gets it shown', async ({ page }) => {
  await icyServer(page, "Guns N' Roses - Patience");
  await load(page, { radio_mode: 'off' });
  await browserStation(page);
  await expect.poll(() => text(page), { timeout: 8000 }).toContain("Guns N' Roses - Patience");
});

test('two cards on the page: one reader, one request to the station', async ({ page }) => {
  const asked: string[] = [];
  await icyServer(page, 'Sia - Chandelier', asked);
  await load(page, { radio_mode: 'off' });
  await page.evaluate(() => {
    const w = window as any, e = document.createElement('hifi-music-player-card') as any;
    e.setConfig({ type: 'custom:hifi-music-player-card', outputs: 'auto', browser_player: true, key: 'second', radio_mode: 'off' });
    e.hass = w.hass; document.getElementById('w')!.appendChild(e); w.el2 = e;
  });
  await browserStation(page);
  await expect.poll(() => text(page), { timeout: 8000 }).toContain('Sia - Chandelier');
  await page.waitForTimeout(500);
  expect(asked.filter((m) => m === 'GET').length).toBe(1);
});
