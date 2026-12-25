// Takes the README's pictures (images/) of the built card: node scripts/pictures.mjs [--out images] [--only streamer,radio-helm]
// The music is made here and really plays in the card's "This browser" player, so bars and meters show its real levels.
// Titles, covers and the format line are invented. The radio pictures run two minutes of the card's clock, to fill the 2-minute strip.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { chromium } from '@playwright/test';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 1 ? process.argv[i + 1] : d; };
const out = arg('--out', 'images'), only = arg('--only', '').split(',').filter(Boolean);
mkdirSync(out, { recursive: true });

/** Four chords with bass, drums and a melody, in a loop; 16-bit stereo. */
function song(sec = 214, sr = 44100) {
  const loop = 8 * sr, L = new Float32Array(loop), R = new Float32Array(loop), beat = sr / 2;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const chords = [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 64, 71], [55, 59, 62, 69]], tune = [76, 79, 83, 81, 79, 76, 74, 71];
  const add = (from, len, f) => { for (let i = 0; i < len; i++) { const [l, r] = f(i / sr), k = (from + i) % loop; L[k] += l; R[k] += r; } };
  const saw = (f, t, top) => { let s = 0; for (let h = 1; h * f < top; h++) s += Math.sin(2 * Math.PI * f * h * t) / h; return s; };
  chords.forEach((c, b) => {
    c.forEach((m, v) => add(b * 4 * beat, 4 * beat, (t) => { const s = saw(hz(m), t, 5000) * 0.045 * Math.min(1, t * 8) * Math.min(1, (2 - t) * 8); return v % 2 ? [s, s * 0.5] : [s * 0.5, s]; }));
    for (let e = 0; e < 8; e++) add((b * 4 + e / 2) * beat, beat / 2, (t) => { const s = saw(hz(c[0] - 24 + (e % 4 === 3 ? 12 : 0)), t, 700) * 0.17 * Math.exp(-t * 5); return [s, s]; });
  });
  for (let q = 0; q < 16; q++) {
    add(q * beat, beat / 2, (t) => { const s = Math.sin(2 * Math.PI * (48 * t + 9 * (1 - Math.exp(-t * 30)))) * 0.4 * Math.exp(-t * 11); return [s, s]; });
    if (q % 2) add(q * beat, beat / 2, (t) => { const s = (Math.random() * 2 - 1) * 0.16 * Math.exp(-t * 17); return [s, s * 0.8]; });
    for (const h of [0, 0.5]) add((q + h) * beat, beat / 4, (t) => { const s = (Math.random() * 2 - 1) * 0.09 * Math.exp(-t * 32); return [s * 0.6, s]; });
    add(q * beat, beat, (t) => { const s = saw(hz(tune[(q * 3) % 8]), t, 12000) * 0.07 * Math.exp(-t * 4); return [s, s * 0.7]; });
  }
  const n = sec * sr, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  const one = Buffer.alloc(loop * 4), q = (x) => Math.round(Math.tanh(x * 0.85) * 32000);
  for (let i = 0; i < loop; i++) { one.writeInt16LE(q(L[i]), i * 4); one.writeInt16LE(q(R[i]), i * 4 + 2); }
  for (let p = 44; p < b.length; p += one.length) one.copy(b, p, 0, Math.min(one.length, b.length - p));
  return b;
}
const cover = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1446"/><stop offset=".55" stop-color="#b5386f"/><stop offset="1" stop-color="#ffb257"/></linearGradient></defs>
<rect width="600" height="600" fill="url(#s)"/><circle cx="300" cy="330" r="120" fill="#ffe3a8"/><g fill="#0e1430"><path d="M0 420 120 330 210 400 330 300 450 410 520 360 600 420V600H0Z"/></g><path d="M300 600 285 440h30l70 160Z" fill="#ffb257" opacity=".75"/></svg>`;

const wav = song(), mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p === '/demo/cover.svg') return void r.writeHead(200, { 'content-type': 'image/svg+xml' }).end(cover);
  if (p === '/demo/song.wav') {
    const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, z = m?.[2] ? +m[2] : wav.length - 1;
    return void r.writeHead(m ? 206 : 200, { 'content-type': 'audio/wav', 'accept-ranges': 'bytes', 'content-length': z - a + 1, ...(m ? { 'content-range': `bytes ${a}-${z}/${wav.length}` } : {}) }).end(wav.subarray(a, z + 1));
  }
  try { const f = join(process.cwd(), normalize(p)), b = readFileSync(f); r.writeHead(200, { 'content-type': mime[extname(f)] || 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); }
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });

const ID = 'media_player.wiim_pro_6a20';
const SPK = { entity: ID, name: 'Living room' }, WEB = { browser: true, name: 'This browser' };
async function open(cfg, w = 1200, clock = false, init) {
  const p = await browser.newPage({ viewport: { width: w + 40, height: 1100 }, deviceScaleFactor: 1.5 });
  if (clock) await p.clock.install({ time: new Date('2026-12-25T21:14:00') });
  if (init) await p.addInitScript(init);
  await p.goto(`${base}/test/harness.html?w=${w}&cfg=${encodeURIComponent(JSON.stringify({ outputs: [WEB, SPK], remember_theme: false, ...cfg }))}`);
  await p.waitForFunction(() => window.el?.shadowRoot?.querySelector('ha-card'));
  await p.evaluate((id) => {
    const w = window, o = w.hass.states[id], areas = { ...w.hass.areas, attic: { area_id: 'attic', name: 'Ground floor' } };
    w.hass = { ...w.hass, hassUrl: (x) => x, areas, states: { ...w.hass.states, [id]: { ...o, attributes: { ...o.attributes, friendly_name: 'Living room' } } } };
    w.el.hass = w.hass;
  }, ID);
  return p;
}
const shot = async (p, name) => { await p.mouse.move(2, 2); await p.locator('ha-card').first().screenshot({ path: `${out}/${name}.png` }); console.log(name); await p.close(); };

async function music(theme, name, cfg = {}, w = 1200) {
  const p = await open({ theme, default_output: 'This browser', ...cfg }, w);
  await p.evaluate(() => window.__hifiWebPlayer.load([{ url: '/demo/song.wav', id: 'demo1', title: 'Night Drive', artist: 'The Paper Moons', album: 'City Lights', art: '/demo/cover.svg', dur: 214, fmt: { codec: 'FLAC', bits: 24, rate: 96000, kbps: 2890 } }]));
  await p.waitForFunction(() => (window.__hifiWebPlayer.state()?.attributes.media_position ?? 0) >= 0 && window.__hifiWebPlayer.state()?.state === 'playing');
  await p.evaluate(() => { window.__hifiWebPlayer.setVol(0.45); window.__hifiWebPlayer.cmd('seek', 86); });
  await p.waitForTimeout(3300);
  if (!await p.evaluate(() => window.__hifiWebPlayer.levels(32)?.l > 0)) throw new Error('no levels: the music is not playing');
  await shot(p, name);
}
async function radio(theme, name, after) {
  const p = await open({ theme, default_output: 'Living room', radio_presets: ['Harbour FM', 'Radio Aurora', 'Jazz Corner', 'Blue Note Radio'] }, 1200, true);
  await p.evaluate((id) => {
    const w = window, o = w.hass.states[id];
    w.maItem = { name: 'Radio Aurora', media_item: { uri: 'library://radio/3' }, stream_details: { content_type: 'aac', sample_rate: 48000, bit_depth: 16, bit_rate: 256, item_id: 'https://stream.example/aurora' } };
    w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...o, attributes: { ...o.attributes, entity_picture: '/demo/cover.svg', media_title: 'Night Drive', media_artist: 'The Paper Moons', media_album_name: 'Radio Aurora', media_channel: 'Radio Aurora', media_duration: undefined, media_position: 0, media_content_id: 'library://radio/3' } } } };
    w.el.hass = w.hass;
  }, ID);
  await p.clock.runFor(126000);
  await after?.(p);
  await shot(p, name);
}
/** The library open on Heard on the radio, with Find beside it. */
async function heard() {
  const p = await open({ theme: 'streamer', default_output: 'Living room' }, 1200, false, () => {
    const h = 36e5, now = Date.now(), items = [['Night Drive', 'The Paper Moons', 'Radio Aurora', 0.2], ['Slow Tide', 'Mira Vale', 'Harbour FM', 3], ['Blue Lantern', 'The Quiet Hours', 'Jazz Corner', 26], ['Copper Sky', 'North & Hollow', 'Radio Aurora', 74]]
      .map(([t, s, st, ago]) => ({ k: `${s}|${t}`.toLowerCase(), t, s, st, at: now - ago * h }));
    localStorage.setItem('__user_data', JSON.stringify({ hifi_music_player_songs: { v: 1, t: now, items } }));
    window.jhNone = true;
    window.maSearch = { tracks: [['Night Drive', 214], ['Night Drive (Live)', 251], ['Night Drive (Acoustic)', 198]].map(([name, duration], i) => ({ name, media_type: 'track', uri: `library://track/${90 + i}`, artists: [{ name: 'The Paper Moons' }], duration, image: '/demo/cover.svg' })) };
  });
  const lib = (f) => p.evaluate(`((L) => ${f})(window.el.shadowRoot.querySelector('hifi-library').shadowRoot)`);
  await lib(`L.querySelector('.tog').click()`); await p.waitForTimeout(1200);
  await lib(`[...L.querySelectorAll('.r')].find((r) => r.textContent.includes('Heard on the radio')).click()`); await p.waitForTimeout(600);
  await lib(`L.querySelector('.r[data-c="1"]').click()`); await p.waitForTimeout(1500);
  await p.mouse.move(2, 2);
  await p.locator('hifi-library').first().screenshot({ path: `${out}/heard.png` }); console.log('heard'); await p.close();
}
/** A mixtape playing on the Cassette Deck, side B, with its cover open in the library. */
async function tape() {
  const p = await open({ theme: 'cassette', default_output: 'This browser' }, 1200, false, () => {
    const items = [['Night Drive', 214], ['Slow Tide', 187], ['Blue Lantern', 251], ['Copper Sky', 198], ['Harbour Lights', 232], ['Second Summer', 205], ['The Long Way Home', 264], ['Early Train', 221]]
      .map(([t, dur], n) => ({ k: `ms|ms/d/${n}`, src: 'ms', id: `ms/d/${n}`, t, dur, s: 'The Paper Moons' }));
    localStorage.setItem('__user_data', JSON.stringify({ hifi_music_player_mixtapes: { v: 1, t: 1, tapes: [{ id: 'm1', name: 'Summer drive', made: 1, items }] } }));
  });
  await p.route('**/media/local/**', (r) => r.continue({ url: `${base}/demo/song.wav` }));
  const lib = (f) => p.evaluate(`((L) => ${f})(window.el.shadowRoot.querySelector('hifi-library').shadowRoot)`);
  await lib(`L.querySelector('.tog').click()`); await p.waitForTimeout(1000);
  for (const [c, t] of [[0, 'My mixtapes'], [1, 'Summer drive']]) { await lib(`[...L.querySelectorAll('.r[data-c="${c}"]')].find((r) => r.textContent.includes('${t}')).click()`); await p.waitForTimeout(500); }
  await lib(`[...L.querySelectorAll('button')].find((b) => b.textContent.startsWith('▶ ')).click()`); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__hifiWebPlayer.setVol(0.45); window.__hifiWebPlayer.jump(5); }); await p.waitForTimeout(1500);
  await p.evaluate(() => window.__hifiWebPlayer.cmd('seek', 86)); await p.waitForTimeout(3300);
  if (!await p.evaluate(() => window.__hifiWebPlayer.levels(32)?.l > 0)) throw new Error('no levels: the music is not playing');
  await lib(`L.querySelector('.jc').parentElement.scrollTop = 0`); await p.waitForTimeout(300);
  await shot(p, 'tape');
}
/** The equaliser's panel. */
async function eq() {
  const p = await open({ theme: 'streamer', default_output: 'This browser' });
  await p.evaluate(() => { window.__hifiWebPlayer.setEq({ g: [6, 3, 0, 0, 1], loud: true }); window.el.shadowRoot.querySelector('.eqb').click(); });
  await p.waitForTimeout(800); await p.evaluate(() => window.el.shadowRoot.activeElement?.blur());
  await p.locator('.eqp .spk-in').first().screenshot({ path: `${out}/eq.png` }); console.log('eq'); await p.close();
}
const jobs = {
  heard, tape, eq,
  ...Object.fromEntries(['streamer', 'console', 'helm', 'reel', 'winamp', 'vinyl', 'cassette', 'aura'].map((t) => [t, () => music(t, t)])),
  light: () => music('streamer', 'light', { mode: 'light' }),
  led: () => music('streamer', 'led', { spectrum_style: 'led' }),
  tablet: () => music('streamer', 'tablet', {}, 700),
  ...Object.fromEntries(['streamer', 'console', 'helm', 'reel', 'cassette'].map((t) => [`radio-${t}`, () => radio(t, `radio-${t}`)])),
};
const todo = Object.entries(jobs).filter(([k]) => !only.length || only.includes(k));
while (todo.length) await Promise.all(todo.splice(0, 3).map(([k, f]) => f().catch((e) => { console.error(k, e.message); process.exitCode = 1; })));
await browser.close(); srv.close();
