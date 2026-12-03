import { expect, test } from '@playwright/test';
import { lib, load, openLibrary } from './helpers';

const phase = (page: any) => page.evaluate(() => (window as any).el.shadowRoot.querySelector('.phb')?.textContent?.replace(/\s+/g, ' ').trim() || '');
async function playStation(page: any, cfg: Record<string, unknown> = {}, url = '', lookupMs = 0) {
  await load(page, cfg);
  if (url) await page.evaluate((u: string) => { (window as any).rbUrl = u; }, url);
  if (lookupMs) await page.evaluate((d: number) => { (window as any).rbDelay = d; }, lookupMs);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob')].find((b: any) => b.textContent.includes('browser')).click());
  await openLibrary(page);
  await lib(page, `(L) => [...L.querySelectorAll('.r[data-c="0"]')].find((r) => r.innerText.split('\\n').map((x) => x.trim()).includes('Radio stations')).click()`);
  await page.waitForFunction(() => (window as any).el.shadowRoot.querySelector('hifi-library').shadowRoot.querySelector('.r[data-c="1"]')?.textContent.includes('Rock FM'));
  await lib(page, `(L) => L.querySelector('.r[data-c="1"] .rp').click()`);
}

test('a slow station: Connecting with a seconds counter, then it plays and the message goes away', async ({ page }) => {
  await playStation(page, {}, 'http://localhost:8790/stream/tone.wav?delay=2500');
  await expect.poll(() => phase(page)).toMatch(/Connecting to Rock FM 96\.9|Buffering Rock FM 96\.9/);
  expect(await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.phs')?.textContent)).toMatch(/CONNECTING|BUFFERING/);
  // while it connects the radio-mode health bars are not red (red means a stall after it played)
  expect(await page.evaluate(() => ((window as any).el._bh || []).some((x: any) => x.stall))).toBe(false);
  await expect.poll(() => phase(page), { timeout: 10000 }).toBe('');
  expect(await page.evaluate(() => (window as any).__hifiWebPlayer.state().state)).toBe('playing');
});

test('a station that fails: why, with Try again and Play on a speaker', async ({ page }) => {
  let asked = 0;
  page.on('request', (q: any) => { if (q.url().includes('http://localhost:8790/stream/404')) asked++; });
  await playStation(page, {}, 'http://localhost:8790/stream/404');
  await expect.poll(() => phase(page)).toContain("Rock FM 96.9 didn't answer");
  expect(await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.phb').getAttribute('role'))).toBe('alert');
  const btns = await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.phb button')].map((b: any) => b.getAttribute('aria-label') || b.textContent.trim()));
  expect(btns).toEqual(['Try again', 'Play on WiiM Attic', 'Close']);
  const before = asked;
  await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.phb button').click());
  await expect.poll(() => asked).toBeGreaterThan(before);
  await expect.poll(() => phase(page)).toContain("didn't answer");
  // play it on the speaker instead
  await page.evaluate(() => { (window as any).calls.length = 0; [...(window as any).el.shadowRoot.querySelectorAll('.phb button')].find((b: any) => b.textContent.includes('Play on')).click(); });
  await expect.poll(() => page.evaluate(() => (window as any).calls.find((c: any[]) => c[1] === 'play_media')?.[3]?.entity_id)).toBe('media_player.wiim_pro_6a20');
  await expect.poll(() => page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob.on')].map((b: any) => b.textContent.trim()).join())).toContain('WiiM Attic');
});

test('a station that never answers: a timeout message after connect_timeout seconds', async ({ page }) => {
  await playStation(page, { connect_timeout: 3 }, 'http://localhost:8790/stream/hang');
  await expect.poll(() => phase(page)).toContain('Connecting to Rock FM 96.9');
  await expect.poll(() => phase(page), { timeout: 12000 }).toContain("Rock FM 96.9 didn't start within 3 seconds");
  await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.phb .phx').click());
  await expect.poll(() => phase(page)).toBe('');
});

test('a speaker: Connecting on the player until it reports the new track', async ({ page }) => {
  await load(page);
  await openLibrary(page);
  await lib(page, `(L) => [...L.querySelectorAll('.r[data-c="1"]')].find((r) => r.textContent.includes('Dire Straits')).click()`);
  await page.waitForFunction(() => (window as any).el.shadowRoot.querySelector('hifi-library').shadowRoot.querySelectorAll('.col').length > 2);
  await lib(page, `(L) => L.querySelector('.r[data-c="2"][data-r="1"] .rp').click()`);
  await expect.poll(() => phase(page)).toContain('Connecting to');
  await page.evaluate(() => {
    const w = window as any, id = 'media_player.wiim_pro_6a20', st = w.hass.states[id];
    w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...st, attributes: { ...st.attributes, media_title: 'Money for Nothing', media_content_id: 'ms/ds/2' } } } }; w.el.hass = w.hass;
  });
  await expect.poll(() => phase(page)).toBe('');
});

test('a station that takes a moment to look up shows Connecting, never a timeout, then plays', async ({ page }) => {
  const seen: string[] = [];
  // the station lookup (Home Assistant's Radio Browser) takes 2.5 s
  await playStation(page, {}, 'http://localhost:8790/stream/tone.wav', 2500);
  for (let i = 0; i < 12; i++) { seen.push(await phase(page)); await page.waitForTimeout(400); }
  expect(seen.filter((x) => /didn't start|didn't answer|Not playing/i.test(x))).toEqual([]);
  expect(seen.some((x) => x.includes('Connecting to Rock FM 96.9'))).toBe(true);
  await expect.poll(() => page.evaluate(() => (window as any).__hifiWebPlayer.phase?.kind), { timeout: 10000 }).toBe('playing');
});
