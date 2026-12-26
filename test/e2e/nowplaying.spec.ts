import { expect, test } from '@playwright/test';
import { clickRow, lib, load, openLibrary } from './helpers';

async function openAlbum(page: any) {
  await openLibrary(page);
  await clickRow(page, 0, 'Jellyfin · Folders');
  await clickRow(page, 1, 'Rock'); await clickRow(page, 2, 'Dire Straits'); await clickRow(page, 3, 'Brothers');
}
const setPlaying = (page: any, title: string) => page.evaluate((t: string) => {
  const w = window as any, id = 'media_player.wiim_pro_6a20', st = w.hass.states[id];
  w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...st, attributes: { ...st.attributes, media_title: t, media_artist: 'Dire Straits' } } } };
  w.el.hass = w.hass;
}, title);
const nowRow = (page: any) => lib<string>(page, `(L) => L.querySelector('.r.now .rn')?.textContent || ''`);

test('the playing track is highlighted and followed when the player moves on', async ({ page }) => {
  await load(page);
  await setPlaying(page, 'So Far Away');
  await openAlbum(page);
  await expect.poll(() => nowRow(page)).toBe('So Far Away');
  await setPlaying(page, 'Money for Nothing');
  await expect.poll(() => nowRow(page)).toBe('Money for Nothing');
  expect(await lib<string>(page, `(L) => [...L.querySelectorAll('.col')].pop().querySelector('.r.sel .rn')?.textContent`)).toBe('Money for Nothing');
});

test('titles in the right-most column are never cut', async ({ page }) => {
  await load(page);
  await openAlbum(page);
  const cut = await lib<number>(page, `(L) => [...[...L.querySelectorAll('.col')].pop().querySelectorAll('.rn')].filter((e) => e.scrollWidth > e.clientWidth + 1).length`);
  expect(cut).toBe(0);
  const text = await lib<string>(page, `(L) => [...L.querySelectorAll('.col')].pop().innerText`);
  expect(text).toContain('(extended live version)');
});

test('row buttons do not take room from folder names', async ({ page }) => {
  await load(page);
  await openAlbum(page);
  // a folder column in the middle: its names fit (the column sizes to them)
  const cut = await lib<number>(page, `(L) => [...[...L.querySelectorAll('.col')][2].querySelectorAll('.rn')].filter((e) => e.scrollWidth > e.clientWidth + 1).length`);
  expect(cut).toBe(0);
});

test('coming back to the page shows the same folder with the playing track', async ({ page }) => {
  await load(page);
  await setPlaying(page, 'Money for Nothing');
  await openAlbum(page);
  await expect.poll(() => nowRow(page)).toBe('Money for Nothing');
  // Home Assistant rebuilds the card when you return to a dashboard view
  await page.evaluate(() => {
    const w = window as any, old = w.el, box = old.parentNode;
    old.remove();
    const el = document.createElement('hifi-music-player-card') as any;
    el.setConfig(old._config); el.hass = w.hass; box.appendChild(el); w.el = el;
  });
  await page.waitForFunction(() => (window as any).el.shadowRoot?.querySelector('hifi-library')?.shadowRoot?.querySelector('.col'));
  await expect.poll(() => lib<string>(page, `(L) => [...L.querySelectorAll('.ct')].map((x) => x.textContent).join(' > ')`)).toContain('Brothers in Arms');
  await expect.poll(() => nowRow(page)).toBe('Money for Nothing');
  expect(await lib<string>(page, `(L) => [...L.querySelectorAll('.col')].pop().querySelector('.r.sel .rn')?.textContent`)).toBe('Money for Nothing');
});

test('a cover that fails to load does not hide the covers of the tracks after it', async ({ page }) => {
  await load(page, { transitions: false }, 700);
  const set = (pic: string, title: string) => page.evaluate(([p, t]) => { const w = window as any, id = 'media_player.wiim_pro_6a20', s = w.hass.states[id];
    w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...s, attributes: { ...s.attributes, entity_picture: p, media_title: t } } } }; w.el.hass = w.hass; }, [pic, title]);
  const shown = () => page.evaluate(() => { const i = (window as any).el.shadowRoot.querySelectorAll('.cp-art img'), x = i[i.length - 1] as HTMLImageElement; return !!x && x.offsetWidth > 0; });
  await set('http://localhost:8790/stream/404', 'Broken cover');
  await expect.poll(shown).toBe(false);
  await set('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'Good cover');
  await expect.poll(shown).toBe(true);
});
