import { expect, test } from '@playwright/test';
import { calls, clickRow, lib, load, openLibrary } from './helpers';

const titles = (page: any) => lib<string>(page, `(L) => [...L.querySelectorAll('.ct')].map((x) => x.textContent).join(' > ')`);
async function openAlbum(page: any) {
  await openLibrary(page);
  await clickRow(page, 0, 'Jellyfin · Folders');
  await clickRow(page, 1, 'Rock'); await clickRow(page, 2, 'Dire Straits'); await clickRow(page, 3, 'Brothers');
}

test('the browser opens where it was, also after a reload', async ({ page }) => {
  await load(page);
  await openAlbum(page);
  await page.reload();
  await page.waitForFunction(() => (window as any).el?.shadowRoot?.querySelector('hifi-library')?.shadowRoot);
  await expect.poll(() => titles(page), { timeout: 10000 }).toBe('Sources > Jellyfin · Folders > Rock > Dire Straits > Brothers in Arms');
});

test('recently played albums and stations come back at the top of Sources', async ({ page }) => {
  await load(page);
  await openAlbum(page);
  await lib(page, `(L) => [...L.querySelectorAll('.col')].pop().querySelector('.pa').click()`);   // Play all
  await page.reload();
  await page.waitForFunction(() => (window as any).el?.shadowRoot?.querySelector('hifi-library')?.shadowRoot?.querySelector('.r[data-c="0"]'));
  expect(await lib<string>(page, `(L) => L.querySelector('.r[data-c="0"]').innerText`)).toContain('Recently played');
  await clickRow(page, 0, 'Recently played');
  expect(await lib<string>(page, `(L) => [...L.querySelectorAll('.col')][1].innerText`)).toContain('Brothers in Arms');
  await page.evaluate(() => { (window as any).calls.length = 0; });
  await lib(page, `(L) => [...L.querySelectorAll('.col')][1].querySelector('.r .rp').click()`);
  await expect.poll(async () => (await calls(page)).map((c: any[]) => `${c[0]}.${c[1]}`)).toContain('jellyha.play_music');
});

test('groups of Sources fold away and stay folded', async ({ page }) => {
  await load(page);
  await openLibrary(page);
  await lib(page, `(L) => [...L.querySelectorAll('.hb')].find((b) => b.textContent.includes('MUSIC ASSISTANT')).click()`);
  await expect.poll(() => lib<string>(page, `(L) => L.querySelector('.col').innerText`)).not.toContain('Favourites');
  expect(await lib<string>(page, `(L) => [...L.querySelectorAll('.hb')].find((b) => b.textContent.includes('MUSIC ASSISTANT')).getAttribute('aria-expanded')`)).toBe('false');
  await page.reload();
  await page.waitForFunction(() => (window as any).el?.shadowRoot?.querySelector('hifi-library')?.shadowRoot?.querySelector('.hb'));
  expect(await lib<string>(page, `(L) => L.querySelector('.col').innerText`)).not.toContain('Favourites');
});

test('phone: the mini player opens on the media browser, with the output and the player one tap away', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await load(page, {}, 380);
  await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.mn-open').click());
  const D = (js: string) => page.evaluate(`(() => { const D = el.shadowRoot.querySelector('.dlg'); return (${js}); })()`);
  await page.waitForFunction(() => (window as any).el.shadowRoot.querySelector('.dlg hifi-library')?.shadowRoot?.querySelectorAll('.r').length > 0);
  expect(await D(`!!D.querySelector('.ph-bar select')`)).toBe(true);
  expect(await D(`!!D.querySelector('hifi-library').shadowRoot.querySelector('.tog')`)).toBe(false);
  expect(await D(`D.querySelector('[role=tab][aria-selected=true]').textContent.trim()`)).toBe('LIBRARY');
  await D(`[...D.querySelectorAll('[role=tab]')].find((b) => b.textContent.includes('PLAYER')).click()`);
  await page.waitForTimeout(100);
  expect(await D(`!!D.querySelector('.cp')`)).toBe(true);
  // the dialog fills the screen
  const box = await D(`(() => { const r = D.querySelector('.dlg-in').getBoundingClientRect(); return [r.width, r.height]; })()`);
  expect(box).toEqual([390, 844]);
  await page.screenshot({ path: 'test/out/phone-player.png' });
});

test('tap areas: 44 px on tablets and phones, larger invisible areas on small wide-layout controls', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1100 });
  await load(page, {}, 720);
  const small = await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.cp button, .cp select, .cp [role=slider]')]
    .map((e: any) => { const r = e.getBoundingClientRect(); return { n: e.getAttribute('aria-label') || e.textContent.trim(), h: Math.round(r.height), w: Math.round(r.width) }; })
    .filter((x: any) => Math.min(x.w, x.h) < 44));
  expect(small).toEqual([]);
  // VU Console, wide: a tap 10 px below the 14 px Shuffle switch still reaches it
  await page.setViewportSize({ width: 1280, height: 1100 });
  await load(page, { theme: 'console', remember_theme: false });
  const hit = await page.evaluate(() => {
    const R = (window as any).el.shadowRoot, b = R.querySelector('.tg'), r = b.getBoundingClientRect();
    const e = R.elementFromPoint(r.left + r.width / 2, r.bottom + 6);
    return e === b || b.contains(e);
  });
  expect(hit).toBe(true);
});
