import { test, expect, type Page } from '@playwright/test';
import { load } from './helpers';

const sh = <T>(page: Page, fn: string) => page.evaluate(`(() => { const R = el.shadowRoot; return (${fn})(R); })()`) as Promise<T>;

/** The WiiM reports a live radio stream: no duration, the station in media_artist, the song in media_title. */
async function speakerRadio(page: Page, extra: Record<string, unknown> = {}) {
  await page.evaluate((x) => {
    const w = window as any, id = 'media_player.wiim_pro_6a20', old = w.hass.states[id];
    const states = { ...w.hass.states, [id]: { ...old, attributes: { ...old.attributes, media_title: 'Kashmir', media_artist: 'Zeppelin Radio', media_album_name: undefined, media_duration: undefined, media_position: 0, media_content_id: 'library://radio/3', ...x } } };
    w.hass = { ...w.hass, states }; w.el.hass = w.hass;
  }, extra);
}
/** "This browser" plays a stream from another server: it plays, but gives no levels; 14 s are buffered. */
async function browserRadio(page: Page, stall = false) {
  await page.evaluate((st) => {
    const wp = (window as any).__hifiWebPlayer;
    const t = { id: 'library://radio/3', url: 'https://stream.example/zep.mp3', title: 'Zeppelin Radio', artist: 'Live radio', live: true, cross: true };
    wp.cur = () => t;
    wp.levels = () => null;
    wp.buffer = () => ({ ahead: st ? 0.1 : 14, stall: st });
    wp.state = () => ({ state: 'playing', attributes: { media_title: t.title, media_artist: t.artist, media_content_id: t.id, media_duration: 0, media_position: 3, media_position_updated_at: new Date().toISOString(), volume_level: 0.4, hifi_format: (t as any).fmt } });
    wp.emit();
  }, stall);
  await page.evaluate(() => [...(window as any).el.shadowRoot.querySelectorAll('.ob,.hm-out,.cl')].find((b: any) => /browser/i.test(b.textContent)).click());
}

test('radio on a speaker: the Console meters become SIGNAL and KBPS, the display reads like a radio', async ({ page }) => {
  const errors = await load(page, { theme: 'console', radio_presets: ['ERT Kosmos', { name: 'Zeppelin Radio' }, 'Jazz FM'] });
  await speakerRadio(page);
  await expect.poll(() => sh<string>(page, `(R) => R.querySelector('.vu svg').textContent`)).toContain('SIGNAL');
  await expect.poll(() => sh<string>(page, `(R) => R.querySelector('.st').innerText`)).toMatch(/ON AIR \d+:\d\d/);
  const t = await sh<string>(page, `(R) => R.querySelector('.st').innerText`);
  expect(t).toContain('KASHMIR');
  expect(t).toContain('PS ZEPPELIN RADIO · P2');
  expect(t).toContain('RDS');
  expect(t).toMatch(/ON AIR \d+:\d\d/);
  expect(await sh<string>(page, `(R) => R.querySelectorAll('.vu svg')[0].textContent`)).toContain('LINK');
  expect(await sh<string>(page, `(R) => R.querySelectorAll('.vu svg')[1].textContent`)).toContain('KBPS');
  expect(errors).toEqual([]);
});

test('radio on a Music Assistant speaker: the bitrate that Music Assistant knows', async ({ page }) => {
  await load(page, { theme: 'streamer' });
  await page.evaluate(() => { (window as any).maItem = { name: 'Zeppelin Radio', media_item: { uri: 'library://radio/3' }, stream_details: { content_type: 'mp3', sample_rate: 44100, bit_depth: 16, bit_rate: 256, item_id: 'https://stream.example/zep' } }; });
  await speakerRadio(page);
  await expect.poll(() => sh<string>(page, `(R) => R.querySelector('[data-k="rcap"]')?.textContent || ''`), { timeout: 6000 }).toContain('256 kbps');
  expect(await sh<string>(page, `(R) => R.querySelector('.st').innerText`)).toContain('MP3');
});

test('radio on a Music Assistant speaker: Helm shows the bitrate in its side block', async ({ page }) => {
  await load(page, { theme: 'helm' });
  await page.evaluate(() => { (window as any).maItem = { name: 'Zeppelin Radio', media_item: { uri: 'library://radio/3' }, stream_details: { content_type: 'mp3', sample_rate: 44100, bit_depth: 16, bit_rate: 256 } }; });
  await speakerRadio(page);
  await expect.poll(() => sh<string>(page, `(R) => R.querySelector('ha-card').innerText`), { timeout: 6000 }).toMatch(/KBPS\s+256/);
});

test('radio mode off: a speaker keeps the normal meters', async ({ page }) => {
  await load(page, { theme: 'console', radio_mode: 'off' });
  await speakerRadio(page);
  await page.waitForTimeout(400);
  expect(await sh<string>(page, `(R) => R.querySelector('.vu svg').textContent`)).toContain('VU');
});

test('a track with a duration never turns radio mode on', async ({ page }) => {
  await load(page, { theme: 'streamer' });
  await page.waitForTimeout(400);
  expect(await sh<string>(page, `(R) => R.querySelector('.st').innerText`)).not.toContain('KB');
});

test('radio in this browser without levels: Streamer shows buffer and bitrate from Radio Browser', async ({ page }) => {
  await page.route('https://*.api.radio-browser.info/**', (r) => r.fulfill({ json: [{ stationuuid: 'u', name: 'Zeppelin Radio', url_resolved: 'https://stream.example/zep.mp3', codec: 'MP3', bitrate: 128 }] }));
  const errors = await load(page, { theme: 'streamer' });
  await browserRadio(page);
  // two seconds of silence before radio mode
  await expect.poll(() => sh<string>(page, `(R) => R.querySelector('[data-k="rcap"]')?.textContent || ''`), { timeout: 6000 }).toContain('14.0 s');
  await expect.poll(() => sh<string>(page, `(R) => R.querySelector('[data-k="rcap"]').textContent`), { timeout: 6000 }).toContain('128 kbps');
  const t = await sh<string>(page, `(R) => R.querySelector('.st').innerText`);
  expect(t).toContain('KB');
  expect(t).toContain('BF');
  expect(t).toMatch(/ON AIR \d+:\d\d/);
  expect(t).toContain('RADIO');
  expect(errors).toEqual([]);
});

test('a stall shows on the Helm display; Helm side blocks show the stream bitrate', async ({ page }) => {
  await page.route('https://*.api.radio-browser.info/**', (r) => r.fulfill({ json: [{ stationuuid: 'u', name: 'Zeppelin Radio', codec: 'AAC', bitrate: 96 }] }));
  await load(page, { theme: 'helm' });
  await browserRadio(page, true);
  await expect.poll(() => sh<string>(page, `(R) => R.querySelector('.st').innerText`), { timeout: 6000 }).toContain('ON AIR');
  await expect.poll(() => sh<string>(page, `(R) => [...R.querySelectorAll('.hm-blk')].map((b) => b.innerText).join('|')`), { timeout: 6000 }).toContain('96');
});
