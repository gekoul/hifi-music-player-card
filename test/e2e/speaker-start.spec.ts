import { expect, test } from '@playwright/test';
import { lib, load, openLibrary } from './helpers';

// A speaker that plays must not be reported as one that didn't start, however its reports arrive.

const ID = 'media_player.wiim_pro_6a20';
const failed = (page: any) => page.evaluate(() => (window as any).el.shadowRoot.querySelector('.phb')?.textContent || '');
const toast = (page: any) => lib<string>(page, `(L) => L.querySelector('.toast')?.textContent || ''`);
/** The station playing, with the song on air as the title (what Music Assistant reports). */
const ON_AIR = { media_content_id: 'library://radio/1', media_title: 'BREAK MY STRIDE', media_artist: 'MATTHEW WILDER', media_album_name: 'Rock FM 96.9' };
/** The speaker reports: its state, what it plays, and when the state last changed. */
const report = (page: any, state: string, attributes: Record<string, unknown> = {}, last_changed?: string) => page.evaluate(([id, state, attributes, last_changed]: any) => {
  const w = window as any, st = w.hass.states[id];
  w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...st, state, ...(last_changed ? { last_changed } : {}), attributes: { ...st.attributes, ...attributes } } } }; w.el.hass = w.hass;
}, [ID, state, attributes, last_changed]);
/** What the speaker reports before Home Assistant answers the play request. */
const beforeAnswer = (page: any, states: { state: string; attributes?: Record<string, unknown>; last_changed?: string }[]) => page.evaluate(([id, states]: any) => {
  const w = window as any, call = w.hass.callService;
  const wrapped = async (...a: any[]) => {
    const r = await call(...a);
    if (a[1] === 'play_media') for (const s of states) {
      const st = w.hass.states[id];
      w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...st, ...s, attributes: { ...st.attributes, ...s.attributes } } } }; w.el.hass = w.hass;
      await w.el.updateComplete;
      await w.el.shadowRoot.querySelector('hifi-library').updateComplete;
    }
    return r;
  };
  // (with a changed state: the card skips an update that changes nothing it shows)
  w.hass = { ...w.hass, callService: wrapped, states: { ...w.hass.states, [id]: { ...w.hass.states[id] } } }; w.el.hass = w.hass;
}, [ID, states]);
async function stations(page: any) {
  await page.clock.install();
  await load(page);
  await openLibrary(page);
  await lib(page, `(L) => [...L.querySelectorAll('.r[data-c="0"]')].find((r) => r.innerText.split('\\n').map((x) => x.trim()).includes('Radio stations')).click()`);
  await page.waitForFunction(() => (window as any).el.shadowRoot.querySelector('hifi-library').shadowRoot.querySelector('.r[data-c="1"]')?.textContent.includes('Rock FM'));
}
const play = (page: any) => lib(page, `(L) => L.querySelector('.r[data-c="1"] .rp').click()`);

test('a station that starts before Home Assistant answers is confirmed', async ({ page }) => {
  await stations(page);
  await beforeAnswer(page, [{ state: 'idle' }, { state: 'playing', attributes: ON_AIR }]);
  await play(page);
  await expect.poll(() => toast(page)).toContain('Playing on WiiM Attic');
  await page.clock.runFor(21000);
  expect(await failed(page)).toBe('');
});

test('the station that is already on, asked for again: its restart counts, though the song is the same', async ({ page }) => {
  await stations(page);
  await report(page, 'playing', ON_AIR, '2026-12-27T09:00:00Z');
  await play(page);
  await expect.poll(() => toast(page)).toContain('Sent to WiiM Attic');
  await report(page, 'playing', ON_AIR, '2026-12-27T09:52:35Z');
  await expect.poll(() => toast(page)).toContain('Playing on WiiM Attic');
  await page.clock.runFor(21000);
  expect(await failed(page)).toBe('');
});

test('a station that starts late takes the message away', async ({ page }) => {
  await stations(page);
  await play(page);
  await page.clock.runFor(21000);
  await expect.poll(() => failed(page)).toContain("WiiM Attic didn't start Rock FM 96.9");
  await report(page, 'playing', ON_AIR);
  await expect.poll(() => failed(page)).toBe('');
});

test('a speaker that goes on with the old music still gets the message', async ({ page }) => {
  await stations(page);
  await report(page, 'playing', { media_content_id: 'x/old', media_title: 'Old song' }, '2026-12-27T09:00:00Z');
  await play(page);
  await report(page, 'playing', { volume_level: 0.4 });
  await page.clock.runFor(21000);
  await expect.poll(() => failed(page)).toContain("WiiM Attic didn't start Rock FM 96.9");
});
