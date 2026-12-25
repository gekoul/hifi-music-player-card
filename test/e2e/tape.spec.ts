import { expect, test, type Page } from '@playwright/test';
import { calls, clickRow, lib, load, openLibrary } from './helpers';

// Mixtapes as a cassette (Cassette Deck): the cover, the two sides, Flip, and the cassette turning over.
const KEY = 'hifi_music_player_mixtapes', WIIM = 'media_player.wiim_pro_6a20';
const cfg = { theme: 'cassette', remember_theme: false };
const T = (n: number, t: string) => ({ k: `ms|ms/ds/${n}`, src: 'ms', id: `ms/ds/${n}`, t, dur: 60, s: 'The Testers' });
const FOUR = [T(1, '01 First.mp3'), T(2, '02 Second.mp3'), T(3, '03 Third.mp3'), T(4, '04 Fourth.mp3')];
const sr = <R = any>(page: Page, fn: string) => page.evaluate(`(${fn})(window.el.shadowRoot)`) as Promise<R>;
const idx = (page: Page) => page.evaluate(() => (window as any).__hifiWebPlayer.idx);
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem('__user_data')!)[k].tapes[0], KEY);
const playable = (page: Page) => page.route('**/media/local/**', async (r) => {
  try { await r.fulfill({ response: await r.fetch({ url: 'http://localhost:8790/stream/tone.wav' }) }); } catch { /* the test ended while it loaded */ }
});
async function open(page: Page, o: { out?: string; width?: number; cfg?: object; paper?: string; items?: unknown[] } = {}) {
  await playable(page);
  const tape = { id: 'm1', name: 'Summer drive', made: 1, items: o.items || FOUR, ...(o.paper ? { paper: o.paper } : {}) };
  await page.addInitScript(([k, v]) => { if (!localStorage.getItem('__user_data')) localStorage.setItem('__user_data', JSON.stringify({ [k as string]: v })); }, [KEY, { v: 1, t: 1, tapes: [tape] }] as const);
  const errors = await load(page, { ...cfg, ...(o.cfg || {}) }, o.width);
  await page.evaluate((n) => { const el = (window as any).el; el._pick(el._outputs.findIndex((x: any) => (n === 'browser' ? x.browser : x.name.includes(n)))); }, o.out || 'browser');
  await openLibrary(page);
  await clickRow(page, 0, 'My mixtapes');
  await clickRow(page, 1, 'Summer drive');
  return errors;
}
const press = (page: Page, re: string) => lib(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('button')].find((b) => /${re}/i.test(b.textContent)).click()`);
const deck = (page: Page, root = '.st') => sr<{ label: string; on: string[]; turn: boolean; flip: boolean }>(page, `(R) => { const s = R.querySelector('${root}'); return {
  label: [...s.querySelectorAll('.ca-lbl .is, .ca-lbl .nm')].map((x) => x.textContent.trim()).join(' '),
  on: [...s.querySelectorAll('.ca-side-l.on')].map((x) => x.textContent.trim()), turn: !!s.querySelector('.ca-cass.turn'), flip: !!s.querySelector('.ca-flip') }; }`);
/** The speaker reports a track, as Home Assistant would. */
const report = (page: Page, attrs: Record<string, unknown>) => page.evaluate(([id, at]) => {
  const w = window as any, old = w.hass.states[id as string];
  w.hass = { ...w.hass, states: { ...w.hass.states, [id as string]: { ...old, state: 'playing', attributes: { ...old.attributes, media_content_id: 'x', media_duration: 60, media_position: 1, media_position_updated_at: new Date().toISOString(), ...(at as object) } } } };
  w.el.hass = w.hass;
}, [WIIM, attrs] as const);

test('an open mixtape has a cover: its name, two sides with their time and songs, and six papers', async ({ page }) => {
  const errors = await open(page);
  const c = await lib<{ name: string; sides: string[]; papers: number; on: string }>(page, `(L) => { const j = L.querySelector('.jc'); return { name: j.querySelector('.jn').textContent.trim(),
    sides: [...j.querySelectorAll('.js>div')].map((x) => x.innerText.replace(/\\s+/g, ' ').trim()), papers: j.querySelectorAll('input[type=radio]').length, on: j.querySelector('input:checked').getAttribute('aria-label') }; }`);
  expect(c).toEqual({ name: 'Summer drive', sides: ['A 2:00 1 First 2 Second', 'B 2:00 3 Third 4 Fourth'], papers: 6, on: 'Cream' });
  // the rows below still work as before
  expect(await lib(page, `(L) => [...L.querySelectorAll('.col')].pop().querySelectorAll('.r').length`)).toBe(4);
  expect(errors).toEqual([]);
});

test('a paper is picked with a tap or an arrow key, and kept with the mixtape', async ({ page }) => {
  await open(page);
  const bg = () => lib<string>(page, `(L) => getComputedStyle(L.querySelector('.jc')).backgroundColor`);
  const cream = await bg();
  await lib(page, `(L) => L.querySelector('.jc [aria-label=Blue]').click()`);
  await expect.poll(async () => (await stored(page)).paper).toBe('blue');
  await expect.poll(bg).not.toBe(cream);
  await page.getByRole('radio', { name: 'Blue' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await stored(page)).paper).toBe('pink');
  expect((await stored(page)).items).toHaveLength(4);
});

test('other themes show the mixtape without a cover', async ({ page }) => {
  await open(page, { cfg: { theme: 'streamer' } });
  expect(await lib(page, `(L) => L.querySelectorAll('.jc').length`)).toBe(0);
});

test('This browser: label and side on the deck, the cassette turns over half way, Flip goes to the other side', async ({ page }) => {
  const errors = await open(page, { paper: 'pink' });
  await press(page, 'play all');
  await expect.poll(() => page.evaluate(() => (window as any).__hifiWebPlayer.queue.length)).toBe(4);
  await expect.poll(() => deck(page)).toEqual({ label: 'A Summer drive', on: ['Side A'], turn: false, flip: true });
  await page.evaluate(() => (window as any).__hifiWebPlayer.cmd('next'));
  expect((await deck(page)).turn).toBe(false);
  // the music goes on to side B by itself
  await page.evaluate(() => (window as any).__hifiWebPlayer.next(true));
  await expect.poll(() => deck(page)).toEqual({ label: 'B Summer drive', on: ['Side B'], turn: true, flip: true });
  const flip = page.getByRole('button', { name: 'Flip the cassette' });
  await flip.click();
  await expect.poll(() => idx(page)).toBe(0);
  await flip.click();
  await expect.poll(() => idx(page)).toBe(2);
  expect(errors).toEqual([]);
});

test('the tape winds over the whole side, not one track', async ({ page }) => {
  await open(page);
  await press(page, 'play all');
  await expect.poll(() => page.evaluate(() => (window as any).__hifiWebPlayer.queue.length)).toBe(4);
  const left = () => sr<number>(page, `(R) => +R.querySelector('.st [data-tpk="0"]').getAttribute('r')`);
  await page.evaluate(() => (window as any).__hifiWebPlayer.jump(1));
  // the second of two songs: half of the tape is over
  await expect.poll(async () => Math.round(await left())).toBeLessThan(76);
  expect(await left()).toBeGreaterThan(65);
});

test('with Shuffle on the name stays, the sides and Flip go', async ({ page }) => {
  await open(page);
  await press(page, 'play all');
  await expect.poll(async () => (await deck(page)).flip).toBe(true);
  await page.evaluate(() => (window as any).__hifiWebPlayer.setShuffle(true));
  await expect.poll(() => deck(page)).toEqual({ label: 'Summer drive', on: [], turn: false, flip: false });
});

test('after a reload the deck still shows the mixtape', async ({ page }) => {
  await open(page);
  await press(page, 'play all');
  await expect.poll(() => page.evaluate(() => (window as any).__hifiWebPlayer.queue.length)).toBe(4);
  await page.waitForTimeout(1500);   // the player saves within a second of a change
  await load(page, cfg);
  await page.evaluate(() => { const el = (window as any).el; el._pick(el._outputs.findIndex((x: any) => x.browser)); });
  await expect.poll(async () => (await deck(page)).label).toBe('A Summer drive');
});

test('a rename and another paper show on the deck at once', async ({ page }) => {
  await open(page);
  await press(page, 'play all');
  await expect.poll(async () => (await deck(page)).label).toBe('A Summer drive');
  const strip = () => sr<string>(page, `(R) => R.querySelector('.st .ca-lbl rect').getAttribute('fill')`);
  const was = await strip();
  await lib(page, `(L) => L.querySelector('.jc [aria-label=Green]').click()`);
  await expect.poll(strip).not.toBe(was);
});

test('a speaker: the side follows the track it reports, and Flip starts the other side there', async ({ page }) => {
  await open(page, { out: 'WiiM Attic' });
  await press(page, 'play all');
  await report(page, { media_title: 'First', media_artist: 'The Testers' });
  await expect.poll(() => deck(page)).toMatchObject({ label: 'A Summer drive', on: ['Side A'], flip: true });
  await report(page, { media_title: 'Third', media_artist: 'The Testers' });
  await expect.poll(() => deck(page)).toMatchObject({ label: 'B Summer drive', on: ['Side B'], turn: true });
  await report(page, { media_title: 'Second', media_artist: 'The Testers' });
  await page.evaluate(() => { (window as any).calls.length = 0; });
  await page.getByRole('button', { name: 'Flip the cassette' }).click();
  await expect.poll(async () => (await calls(page)).filter((c: any[]) => c[1] === 'play_media').map((c: any[]) => [c[2].media_content_id, c[2].enqueue])).toEqual([['ms/ds/3', 'replace'], ['ms/ds/4', 'add']]);
  // something else on the speaker: the plain deck
  await report(page, { media_title: 'Another song', media_artist: 'Someone' });
  await expect.poll(async () => (await deck(page)).label).toBe('');
});

test('playing something else from the library ends the mixtape, also when the same song comes', async ({ page }) => {
  await open(page, { out: 'WiiM Attic' });
  await press(page, 'play all');
  await report(page, { media_title: 'First', media_artist: 'The Testers' });
  await expect.poll(async () => (await deck(page)).label).toBe('A Summer drive');
  await page.evaluate(`window.el.shadowRoot.querySelector('hifi-library')._play({ src: 'ms', id: 'ms/other', t: 'Other', play: true, ctype: 'music' })`);
  await report(page, { media_title: 'First', media_artist: 'The Testers', media_position: 2 });
  await expect.poll(async () => (await deck(page)).label).toBe('');
});

test('reduced motion: the cassette does not turn on screen', async ({ page }) => {
  await open(page, { cfg: { reduced_motion: true } });
  await press(page, 'play all');
  await expect.poll(() => page.evaluate(() => (window as any).__hifiWebPlayer.queue.length)).toBe(4);
  await page.evaluate(() => (window as any).__hifiWebPlayer.jump(2));
  await expect.poll(() => deck(page)).toMatchObject({ label: 'B Summer drive', turn: false });
});

test('one song: side A only, no Flip', async ({ page }) => {
  await open(page, { items: [FOUR[0]] });
  expect(await lib(page, `(L) => L.querySelectorAll('.js>div').length`)).toBe(1);
  await press(page, 'play all');
  await expect.poll(() => deck(page)).toEqual({ label: 'A Summer drive', on: ['Side A'], turn: false, flip: false });
});

for (const w of [860, 640]) {
  test(`tablet ${w}px: label, sides and Flip fit`, async ({ page }) => {
    await open(page, { width: w });
    await press(page, 'play all');
    await expect.poll(() => deck(page, '.cp')).toMatchObject({ label: 'A Summer drive', on: ['Side A'], flip: true });
    expect(await sr(page, `(R) => { const c = R.querySelector('.cp'); return c.scrollWidth - c.clientWidth; }`)).toBeLessThanOrEqual(0);
    expect(await sr(page, `(R) => R.querySelector('.ca-flip').getBoundingClientRect().height`)).toBeGreaterThanOrEqual(44);
  });
}
