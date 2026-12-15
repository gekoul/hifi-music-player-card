import { expect, test, type Page } from '@playwright/test';
import { clickRow, lib, load, openLibrary } from './helpers';

// The card's own player ("This browser"): lock screen, Repeat, the queue kept over a reload, gapless, crossfade.
export const toBrowser = (page: Page) => page.evaluate(() => { const el = (window as any).el; el._pick(el._outputs.findIndex((o: any) => o.browser)); });
const wp = <T>(page: Page, fn: string) => page.evaluate(`(() => { const W = window.__hifiWebPlayer; return (${fn})(W); })()`) as Promise<T>;
/** The harness's folder files (ha.local) can't load: serve a 60 s tone for them, so they play on every machine. */
const playable = (page: Page) => page.route('http://ha.local/**', async (r) => {
  try { await r.fulfill({ response: await r.fetch({ url: 'http://localhost:8790/stream/tone.wav' }) }); } catch { /* the test ended while it loaded */ }
});
/** Plays the first file of the Dire Straits folder on This browser (three files). */
const playFolder = async (page: Page) => {
  await playable(page);
  await toBrowser(page);
  await openLibrary(page);
  await clickRow(page, 1, 'Dire Straits');
  await lib(page, `(L) => L.querySelector('.r[data-c="2"][data-r="0"] .rp').click()`);
  await expect.poll(() => wp<number>(page, '(W) => W.queue.length')).toBe(3);
};

test('lock screen shows the playing track', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false });
  await playFolder(page);
  const title = await wp<string>(page, '(W) => W.cur().title');
  expect(title).toBeTruthy();
  await expect.poll(() => page.evaluate(() => navigator.mediaSession.metadata?.title)).toBe(title);
});

test('the queue is still there after a reload', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false });
  await playFolder(page);
  await wp(page, '(W) => W.cmd("next")');
  await expect.poll(() => wp<number>(page, '(W) => W.idx')).toBe(1);
  const titles = await wp<string[]>(page, '(W) => W.queue.map((t) => t.title)');
  await page.waitForTimeout(1500);   // the player saves within a second of a change
  await load(page, { theme: 'streamer', remember_theme: false });
  await toBrowser(page);
  expect(await wp<string[]>(page, '(W) => W.queue.map((t) => t.title)')).toEqual(titles);
  expect(await wp<{ state: string; title: string }>(page, '(W) => ({ state: W.state().state, title: W.state().attributes.media_title })'))
    .toEqual({ state: 'paused', title: titles[1] });
  await expect(page.locator('hifi-music-player-card')).toContainText(titles[1]);
  await page.evaluate(() => ((window as any).el.shadowRoot.querySelector('[aria-label="Play"]') as HTMLElement).click());
  await expect.poll(() => wp<string>(page, '(W) => W.state().state')).toBe('playing');
  expect(await wp<string>(page, '(W) => W.cur().title')).toBe(titles[1]);
});

test('tracks follow on without a reload of the next one', async ({ page }) => {
  // every audio element the player makes reports when it starts loading, plays and ends
  await page.addInitScript(() => {
    const log: Array<[string, string, number]> = ((window as any).__log = []);
    const A = window.Audio;
    (window as any).Audio = class extends A {
      constructor() {
        super();
        for (const ev of ['loadstart', 'playing', 'ended']) this.addEventListener(ev, () => log.push([ev, new URL(this.src || 'x:', location.href).searchParams.get('n') || '', performance.now()]));
      }
    };
  });
  await load(page, { theme: 'streamer', remember_theme: false });
  await toBrowser(page);
  await wp(page, `(W) => W.load([1, 2, 3].map((n) => ({ url: 'http://localhost:8790/stream/tone.wav?secs=3&n=' + n, title: 'Tone ' + n })))`);
  await expect.poll(() => wp<string>(page, '(W) => W.cur().title'), { timeout: 12000 }).toBe('Tone 3');
  const log = await page.evaluate(() => (window as any).__log as Array<[string, string, number]>);
  const at = (ev: string, n: string) => log.find(([e, x]) => e === ev && x === n)?.[2];
  for (const [prev, n] of [['1', '2'], ['2', '3']]) {
    const ended = at('ended', prev)!, load = at('loadstart', n)!, playing = at('playing', n)!;
    expect(ended, `track ${prev} ended`).toBeTruthy();
    expect(load, `track ${n} started loading before track ${prev} ended`).toBeLessThan(ended);
    expect(playing - ended, `gap before track ${n} (ms)`).toBeLessThan(300);
  }
});

test('crossfade: the next track overlaps the end of the last', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false, crossfade: 2 });
  await toBrowser(page);
  expect(await wp<number>(page, '(W) => W.crossfadeS')).toBe(2);
  // every 100 ms: how many of the player's elements are playing
  await wp(page, `(W) => { window.__n = []; setInterval(() => window.__n.push(W.pool.filter((p) => !p.el.paused).length), 100); }`);
  await wp(page, `(W) => W.load([1, 2].map((n) => ({ url: 'http://localhost:8790/stream/tone.wav?secs=5&n=' + n, title: 'Tone ' + n })))`);
  await expect.poll(() => wp<string>(page, '(W) => W.cur().title'), { timeout: 10000 }).toBe('Tone 2');
  await page.waitForTimeout(2500);
  const n = await page.evaluate(() => (window as any).__n as number[]);
  expect(n.filter((x) => x === 2).length, 'samples with both tracks playing').toBeGreaterThanOrEqual(10);
  expect(n.slice(-5)).toEqual([1, 1, 1, 1, 1]);
});

test('two cards: crossfade is the last card\'s value', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false, crossfade: 2 });
  await page.evaluate(() => {
    const el2 = document.createElement('hifi-music-player-card') as any;
    el2.setConfig({ type: 'custom:hifi-music-player-card', outputs: 'auto', browser_player: true, crossfade: 6 });
    el2.hass = (window as any).hass;
    document.body.appendChild(el2);
  });
  expect(await wp<number>(page, '(W) => W.crossfadeS')).toBe(6);
});

test('a card without the media browser: an expired saved address is looked up again on Play', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false });
  await playFolder(page);
  await page.waitForTimeout(1500);
  await load(page, { theme: 'streamer', remember_theme: false, library: false }, 400);
  await toBrowser(page);
  expect(await wp<boolean>(page, '(W) => W.restored')).toBe(true);
  // hours later: every saved address has expired
  await wp(page, '(W) => W.queue.forEach((t) => { t.url = "http://localhost:8790/stream/404"; t.urls = [t.url]; delete t.alt; })');
  await wp(page, '(W) => W.cmd("play")');
  // the first track is looked up again (a fresh address), not skipped
  await expect.poll(() => wp<string>(page, '(W) => W.cur().url'), { timeout: 10000 }).not.toContain('/stream/404');
  expect(await wp<number>(page, '(W) => W.idx')).toBe(0);
});

test('a card without crossfade leaves the page\'s crossfade as it is', async ({ page }) => {
  await load(page, { theme: 'streamer', remember_theme: false, crossfade: 2 });
  await page.evaluate(() => {
    const el2 = document.createElement('hifi-music-player-card') as any;
    el2.setConfig({ type: 'custom:hifi-music-player-card', outputs: 'auto', browser_player: true });
    el2.hass = (window as any).hass;
    document.body.appendChild(el2);
  });
  expect(await wp<number>(page, '(W) => W.crossfadeS')).toBe(2);
});
