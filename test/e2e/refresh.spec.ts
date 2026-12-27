import { expect, test, type Page } from '@playwright/test';
import { clickRow, lib, load, openLibrary } from './helpers';

const MIN = 60_000;
const root = (page: Page) => lib<string[]>(page, `(L) => [...L.querySelectorAll('.r[data-c="0"] .rn')].map((r) => r.textContent)`);
const titles = (page: Page) => lib<string[]>(page, `(L) => [...L.querySelectorAll('.ct')].map((r) => r.textContent)`);
/** How many times Home Assistant was asked for its media sources. */
const asked = (page: Page) => page.evaluate(() => (window as any).calls.filter((c: any[]) => c[1] === 'media_source/browse_media' && c[2]?.media_content_id === 'media-source://').length);
const start = async (page: Page, library: Record<string, unknown> = {}) => {
  await page.clock.install({ time: new Date('2026-12-27T10:00:00') });
  await load(page, { library });
  await openLibrary(page);
  await expect.poll(() => titles(page)).toEqual(['Sources', 'Multimedia']);
};
/** A DLNA server appears first among the libraries, a new folder first among the folders. */
const add = (page: Page) => page.evaluate(() => {
  const { tree, treeNode: n } = window as any;
  tree['media-source://'].children.unshift(n('New server', 'media-source://dlna_dms', 'app', true, false));
  tree['media-source://media_source'].children.unshift(n('A new folder', 'media-source://media_source/local/New', 'directory', true, false));
});
const remove = (page: Page, id: string) => page.evaluate((x) => { for (const v of Object.values<any>((window as any).tree)) v.children = v.children.filter((c: any) => c.media_content_id !== x); }, id);
const hide = (page: Page, on: boolean) => page.evaluate((h) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, on);

test('the timer finds new sources; the open folder, the selection, the focus and the scrolling stay', async ({ page }) => {
  await start(page);
  await clickRow(page, 1, 'Dire Straits');
  await lib(page, `(L) => { L.querySelector('.r[data-c="0"].sel').focus(); L.querySelector('.col .rows').scrollTop = 60; }`);
  const at = () => lib<number>(page, `(L) => Math.round(L.querySelector('.r[data-c="0"].sel').getBoundingClientRect().top)`);
  const before = await at();
  await add(page);
  await page.clock.fastForward(59 * MIN);
  expect(await root(page)).not.toContain('New server');
  await page.clock.fastForward(2 * MIN);
  await expect.poll(() => root(page)).toContain('New server');
  expect(await root(page)).toContain('A new folder');
  expect(await titles(page)).toEqual(['Sources', 'Multimedia', 'Dire Straits']);
  expect(await lib(page, `(L) => L.querySelector('.r[data-c="0"].sel .rn').textContent`)).toBe('Multimedia');
  await expect.poll(() => lib(page, `(L) => L.activeElement?.querySelector('.rn')?.textContent`)).toBe('Multimedia');
  await expect.poll(at).toBe(before);
  // and again after the next hour
  const n = await asked(page);
  await page.clock.fastForward(61 * MIN);
  await expect.poll(() => asked(page)).toBe(n + 1);
});

test('a source that is gone leaves the list; its open column stays', async ({ page }) => {
  await start(page, { refresh_minutes: 10 });
  await remove(page, 'media-source://media_source/local/Multimedia');
  await remove(page, 'media-source://radio_browser');
  // one folder left: the list shows what is in it
  await page.evaluate(() => { const w = window as any; w.tree['media-source://media_source/local/nas_music'] = { title: 'nas_music', children: [w.treeNode('Jazz', 'ms/jazz', 'directory', true, false)] }; });
  await page.clock.fastForward(11 * MIN);
  await expect.poll(() => root(page)).not.toContain('Multimedia');
  expect(await root(page)).not.toContain('Radio · Radio Browser');
  expect(await root(page)).toContain('Jazz');
  expect(await root(page)).toContain('Plex');
  expect(await titles(page)).toEqual(['Sources', 'Multimedia']);
  expect(await lib(page, `(L) => L.querySelectorAll('.r[data-c="0"].sel').length`)).toBe(0);
});

for (const [what, type] of [['media sources', 'media_source/browse_media'], ['players', 'media_player/browse_media'], ['Music Assistant', 'config_entries/get']] as const) {
  test(`no answer from ${what}: nothing is removed`, async ({ page }) => {
    await start(page, { refresh_minutes: 10 });
    const was = await root(page);
    await page.evaluate((t) => { const w = window as any; w.failed = 0; w.wsHook = async (m: any) => { if (m.type === t || (t === 'config_entries/get' && m.type === 'config/entity_registry/get')) { w.failed++; throw new Error('no answer'); } }; }, type);
    await page.clock.fastForward(11 * MIN);
    await expect.poll(() => page.evaluate(() => (window as any).failed)).toBeGreaterThan(0);
    await page.clock.runFor(1000);
    expect(await root(page)).toEqual(was);
    // Music Assistant can still be searched
    if (type === 'config_entries/get') {
      await page.evaluate(() => { const w = window as any; w.wsHook = undefined; w.maSearch = { tracks: [{ name: 'Found', media_type: 'track', uri: 'tidal://track/1' }] }; });
      await lib(page, `(L) => { const i = L.querySelector('.q input'); i.value = 'found'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }`);
      await expect.poll(() => lib<string>(page, `(L) => L.querySelector('.r .sv')?.textContent || ''`)).toBe('Tidal');
    }
  });
}

test('a library that answers too late stays', async ({ page }) => {
  await start(page, { refresh_minutes: 10 });
  await page.evaluate(() => { const w = window as any; w.wsHook = (m: any) => (m.type === 'media_player/browse_media' ? new Promise(() => { w.waiting = true; }) : undefined); });
  await page.clock.fastForward(11 * MIN);
  await expect.poll(() => page.evaluate(() => (window as any).waiting)).toBe(true);
  await page.clock.runFor(11_000);
  expect(await root(page)).toContain('Plex');
});

test('0: no timer; opening the library still checks, when the last check is more than 5 minutes old', async ({ page }) => {
  await start(page, { refresh_minutes: 0 });
  const n = await asked(page);
  await page.clock.fastForward(180 * MIN);
  expect(await asked(page)).toBe(n);
  const toggle = () => lib(page, `(L) => L.querySelector('.tog').click()`);
  await add(page);
  await toggle(); await toggle();
  await expect.poll(() => root(page)).toContain('New server');
  expect(await asked(page)).toBe(n + 1);
  await page.clock.fastForward(4 * MIN);
  await toggle(); await toggle();
  await page.clock.runFor(1000);
  expect(await asked(page)).toBe(n + 1);
});

test('nothing is asked while the page is hidden or the library closed; coming back checks', async ({ page }) => {
  await start(page, { refresh_minutes: 10 });
  const n = await asked(page);
  await hide(page, true);
  await page.clock.fastForward(60 * MIN);
  expect(await asked(page)).toBe(n);
  await hide(page, false);
  await expect.poll(() => asked(page)).toBe(n + 1);
  await lib(page, `(L) => L.querySelector('.tog').click()`);
  await page.clock.fastForward(60 * MIN);
  expect(await asked(page)).toBe(n + 1);
});

test('no check while Home Assistant starts', async ({ page }) => {
  await start(page, { refresh_minutes: 10 });
  const n = await asked(page);
  const state = (s: string) => page.evaluate((x) => { const w = window as any; w.hass = { ...w.hass, config: { state: x } }; w.el.hass = w.hass; }, s).then(() => page.clock.runFor(200));
  await state('STARTING');
  await page.clock.fastForward(30 * MIN);
  expect(await asked(page)).toBe(n);
  await state('RUNNING');
  await page.clock.fastForward(2 * MIN);
  await expect.poll(() => asked(page)).toBe(n + 1);
});

test('a card put back on the page checks when the list is old', async ({ page }) => {
  await start(page, { refresh_minutes: 0 });
  await add(page);
  await page.evaluate(() => { const w = window as any; w.home = w.el.parentNode; w.el.remove(); });
  await page.clock.fastForward(20 * MIN);
  await page.evaluate(() => { const w = window as any; w.home.appendChild(w.el); });
  await expect.poll(() => root(page)).toContain('New server');
  expect(await titles(page)).toEqual(['Sources', 'Multimedia']);
});

test('a page loaded with an old list in the browser brings it up to date', async ({ page }) => {
  await start(page, { refresh_minutes: 0 });
  await page.clock.runFor(3000);   // the cache is written
  await page.clock.fastForward(30 * MIN);
  await page.addInitScript(() => { const w = window as any; Object.defineProperty(w, 'tree', { configurable: true, set(v) { Object.defineProperty(w, 'tree', { value: v, writable: true }); setTimeout(() => {}, 0); v['media-source://'].children.unshift({ title: 'New server', media_content_id: 'media-source://dlna_dms', media_class: 'app', media_content_type: '', can_expand: true, can_play: false }); } }); });
  await page.reload();
  await expect.poll(() => root(page)).toContain('New server');
});

test('the output changing during a check keeps On this player', async ({ page }) => {
  await page.clock.install();
  await load(page, { discovery: { also: ['media_player.wiim_kitchen'] }, library: { refresh_minutes: 10 } });
  await openLibrary(page);
  await add(page);
  await page.evaluate(() => { const w = window as any; w.go = []; w.wsHook = async (m: any) => { if (m.type === 'media_source/browse_media' && m.media_content_id === 'media-source://') await new Promise((ok) => w.go.push(ok)); return undefined; }; });
  await page.clock.fastForward(11 * MIN);
  await expect.poll(() => page.evaluate(() => (window as any).go.length)).toBe(1);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('WiiM Kitchen')).click());
  await expect.poll(() => root(page)).toContain('WiiM Kitchen');
  await page.evaluate(() => (window as any).go[0]());
  await expect.poll(() => root(page)).toContain('New server');
  expect((await root(page))[0]).toBe('WiiM Kitchen');
});

test('a page first loaded while Home Assistant starts checks again once it runs', async ({ page }) => {
  await page.clock.install();
  await load(page, { library: { refresh_minutes: 0 } });
  const state = (s: string) => page.evaluate((x) => { const w = window as any; w.hass = { ...w.hass, config: { state: x } }; w.el.hass = w.hass; }, s).then(() => page.clock.runFor(200));
  await state('STARTING');
  await openLibrary(page);
  await expect.poll(() => titles(page)).toEqual(['Sources', 'Multimedia']);
  await add(page);
  await state('RUNNING');
  await page.clock.fastForward(2 * MIN);
  await expect.poll(() => root(page)).toContain('New server');
});
