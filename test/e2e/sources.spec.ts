import { expect, test, type Page } from '@playwright/test';
import { calls, clearCalls, clickRow, lib, load, openLibrary } from './helpers';

const FOUND = {
  albums: [
    { name: 'Brothers In Arms', media_type: 'album', uri: 'tidal--abc123://album/1', artists: [{ name: 'Dire Straits' }] },
    { name: 'The Best Of 1980-1990', media_type: 'album', uri: 'library://album/3', artists: [{ name: 'Various Artists' }] }],
  tracks: [
    { name: 'Les boys', media_type: 'track', uri: 'library://track/4', artists: [{ name: 'Dire Straits' }], duration: 250 },
    { name: 'Sultans Of Swing', media_type: 'track', uri: 'tidal--abc123://track/5', artists: [{ name: 'Dire Straits' }], duration: 350 }],
  radio: [{ name: 'Only Dire Straits', media_type: 'radio', uri: 'radiobrowser://radio/6' }],
};
const search = async (page: Page, q = 'dire', found: unknown = FOUND) => {
  await page.evaluate((f) => { (window as any).jhNone = true; (window as any).maSearch = f; }, found);
  await lib(page, `(L) => { const i = L.querySelector('.q input'); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }`);
  await expect.poll(() => lib<string>(page, `(L) => [...L.querySelectorAll('.ct')].map((x) => x.textContent).join()`)).toContain(q);
  await expect.poll(() => lib<number>(page, `(L) => [...L.querySelectorAll('.msg')].filter((x) => x.textContent.startsWith('Loading')).length`)).toBe(0);
};
/** The last column's rows as "title [tag]". */
const rows = (page: Page) => lib<string[]>(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r')].map((r) => r.querySelector('.rn').textContent + ' [' + (r.querySelector('.sv')?.textContent || '') + ']')`);
const heads = (page: Page) => lib<string[]>(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.hd')].map((r) => r.textContent.trim())`);
const buttons = (page: Page) => lib<string[]>(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.fl')].map((b) => b.textContent.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : ''))`);
const filter = (page: Page, name: string) => lib(page, `(L) => [...L.querySelectorAll('.fl')].find((b) => b.textContent.trim() === ${JSON.stringify(name)}).click()`);

test('search says which service each result is from, and one tap shows one service', async ({ page }) => {
  await load(page);
  await openLibrary(page);
  await search(page);
  expect(await rows(page)).toEqual(['Brothers In Arms [Tidal]', 'The Best Of 1980-1990 [My library]', 'Les boys [My library]', 'Sultans Of Swing [Tidal]', 'Only Dire Straits [Radio Browser]', 'Dire Straits [Folders]']);
  expect(await buttons(page)).toEqual(['ALL*', 'TIDAL', 'MY LIBRARY', 'RADIO BROWSER', 'FOLDERS']);
  await filter(page, 'TIDAL');
  expect(await rows(page)).toEqual(['Brothers In Arms [Tidal]', 'Sultans Of Swing [Tidal]']);
  expect(await heads(page)).toEqual(['ALBUMS', 'TRACKS']);
  expect(await lib(page, `(L) => [...L.querySelectorAll('.cn')].pop().textContent`)).toBe('2');
  // a shown row plays its own item, not the one at its place in the unfiltered list
  await clearCalls(page);
  await lib(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r')][1].click()`);
  await expect.poll(async () => JSON.stringify(await calls(page))).toContain('tidal--abc123://track/5');
  // opening an album leaves the filter as it was
  await lib(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r')][0].click()`);
  await expect.poll(() => lib<number>(page, `(L) => L.querySelectorAll('.col').length`)).toBe(3);
  expect(await lib(page, `(L) => L.querySelector('.fl[aria-pressed=true]').textContent.trim()`)).toBe('TIDAL');
  // a new search starts at All
  await search(page, 'straits');
  expect((await buttons(page))[0]).toBe('ALL*');
});

test('results from one place have a tag and no buttons', async ({ page }) => {
  await load(page);
  await openLibrary(page);
  await search(page, 'sultans', { tracks: [FOUND.tracks[1]] });
  expect(await rows(page)).toEqual(['Sultans Of Swing [Tidal]']);
  expect(await buttons(page)).toEqual([]);
});

test('the filter is kept when the card is made again', async ({ page }) => {
  await load(page);
  await openLibrary(page);
  await search(page);
  await filter(page, 'TIDAL');
  await page.evaluate(() => { const w = window as any, n = document.createElement('hifi-music-player-card') as any; n.setConfig(w.el._config); n.hass = w.hass; w.el.replaceWith(n); w.el = n; });
  await expect.poll(() => page.evaluate(() => [...((window as any).el.shadowRoot?.querySelector('hifi-library')?.shadowRoot?.querySelectorAll('.fl[aria-pressed=true]') || [])].map((x: any) => x.textContent.trim()).join())).toBe('TIDAL');
  expect(await rows(page)).toHaveLength(2);
});

test('playing a row of a filtered list leaves the hidden rows out of the queue', async ({ page }) => {
  await load(page);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('browser')).click());
  await openLibrary(page);
  await clickRow(page, 1, 'Dire Straits');      // its files are known to the search now
  await page.evaluate(() => { const w = window as any; w.tree['media-source://media_source/local/Multimedia'].children.push(w.treeNode('A server', 'media-source://dlna_dms/srv', 'directory', true, false)); w.tree['media-source://dlna_dms/srv'] = { title: 'A server', children: [w.treeNode('Walk on', 'media-source://dlna_dms/srv/9', 'music', false, true), w.treeNode('Walk off', 'media-source://dlna_dms/srv/10', 'music', false, true)] }; });
  await lib(page, `(L) => { const l = L.host; return l._browseMS('media-source://dlna_dms/srv', true).then(() => 1); }`);
  await search(page, 'walk', {});
  expect((await rows(page)).sort()).toEqual(['02 Walk of Life.mp3 [Folders]', 'Walk off [DLNA]', 'Walk on [DLNA]']);
  await filter(page, 'DLNA');
  await page.evaluate(() => { (window as any).calls.length = 0; });
  await lib(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r')][0].click()`);
  const asked = () => page.evaluate(() => (window as any).calls.filter((c: any[]) => c[1] === 'media_source/resolve_media').map((c: any[]) => c[2].media_content_id).sort());
  await expect.poll(asked).toEqual(['media-source://dlna_dms/srv/10', 'media-source://dlna_dms/srv/9']);
});

test('on a narrow card the service is on the second line', async ({ page }) => {
  await load(page, { layout: 'full' }, 420);
  await lib(page, `(L) => L.querySelector('.tog').click()`);
  await expect.poll(() => lib<number>(page, `(L) => L.querySelectorAll('.r').length`)).toBeGreaterThan(0);
  await search(page);
  expect(await lib(page, `(L) => L.querySelectorAll('.r .sv').length`)).toBe(0);
  expect(await lib<string>(page, `(L) => L.querySelector('.r .rs').textContent`)).toBe('Tidal · Dire Straits');
  expect(await buttons(page)).toContain('TIDAL');
});

test('This browser says which service it can not play', async ({ page }) => {
  await load(page);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('browser')).click());
  await openLibrary(page);
  await search(page);
  const toast = () => lib<string>(page, `(L) => L.querySelector('.toast')?.textContent || ''`);
  const row = (n: number) => lib(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.r')][${n}].click()`);
  await row(3);
  await expect.poll(toast).toBe("Tidal can't play in this browser. Choose a speaker.");
  await row(2);
  await expect.poll(toast).toContain("This item can't play in the browser");
});

for (const mode of ['dark', 'light']) for (const theme of ['streamer', 'console', 'helm', 'reel', 'vinyl', 'cassette', 'aura']) {
  test(`${theme}, ${mode}: tags and buttons can be read`, async ({ page }) => {
    await load(page, { theme, mode, themes: [theme] });
    // a library without its own background shows the dashboard's
    if (mode === 'light') await page.evaluate(() => { document.body.style.background = '#f4f5f7'; });
    await openLibrary(page);
    await search(page);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/${theme}-${mode}.png`, fullPage: true });
    const low = await lib<string[]>(page, `(L) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
      const rgb = (c, over) => { g.clearRect(0, 0, 1, 1); if (over) { g.fillStyle = over; g.fillRect(0, 0, 1, 1); } g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data]; };
      const str = (c) => 'rgb(' + c.slice(0, 3).join() + ')';
      const lum = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const bg = (e) => { const s = []; for (let x = e; x; x = x.parentElement || x.getRootNode().host) { const st = getComputedStyle(x), im = st.backgroundImage.match(/(rgba?|color)\\([^)]*\\)/); s.unshift(im ? im[0] : st.backgroundColor); } let c = ${mode === 'dark' ? "'rgb(0,0,0)'" : "'rgb(255,255,255)'"}; for (const b of s) c = str(rgb(b, c)); return c; };
      return [...L.querySelectorAll('.r .sv, .fl')].map((e) => { const b = bg(e), a = lum(rgb(getComputedStyle(e).color, b)), z = lum(rgb(b)); return [e.textContent.trim(), (Math.max(a, z) + .05) / (Math.min(a, z) + .05)]; })
        .filter(([, r]) => r < 4.5).map(([t, r]) => t + ' ' + r.toFixed(2));
    }`);
    expect(low, `${theme} ${mode}`).toEqual([]);
  });
}
