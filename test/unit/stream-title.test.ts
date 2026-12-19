import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SONG_EVERY, bindStreamTitle, cleanSong, fromStatus, parseIcy, readSong } from '../../src/stream-title';

const enc = (s: string) => new TextEncoder().encode(s);
/** A metadata block as a station sends it: the text, padded with zeros to a multiple of 16. */
const block = (bytes: Uint8Array) => { const n = Math.ceil(bytes.length / 16); const b = new Uint8Array(n * 16); b.set(bytes); return { n, b }; };
/** A stream: `mi` bytes of audio, the length byte, the block, then more audio; cut into pieces of `cut` bytes. */
const icyStream = (mi: number, meta: Uint8Array, cut = 7) => {
  const { n, b } = block(meta);
  const all = new Uint8Array(mi + 1 + b.length + 500);
  all.fill(0x55, 0, mi); all[mi] = n; all.set(b, mi + 1);
  let i = 0, cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    pull(c) { if (i >= all.length) { c.close(); return; } c.enqueue(all.slice(i, i + cut)); i += cut; },
    cancel() { cancelled = true; },
  });
  return { body, done: () => cancelled };
};
type Answer = Response | Error | 'hang';
/** A fetch that answers each address from a table, and records what was asked. */
const fakeFetch = (table: Record<string, Answer>) => {
  const asked: { url: string; init?: RequestInit }[] = [];
  const f = ((url: string, init?: RequestInit) => {
    asked.push({ url, init });
    const a = table[url];
    if (a === 'hang') return new Promise((_, rej) => init?.signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))));
    if (!a) return Promise.reject(new TypeError('Failed to fetch'));
    return a instanceof Error ? Promise.reject(a) : Promise.resolve(a);
  }) as unknown as typeof fetch;
  return { f, asked };
};
const URL1 = 'https://radio.example:8000/live.mp3';
const STATUS1 = 'https://radio.example:8000/status-json.xsl';

describe('parseIcy: the song in a metadata block', () => {
  it('reads StreamTitle', () => expect(parseIcy(block(enc("StreamTitle='Phil Collins - Sussudio';StreamUrl='';")).b)).toBe('Phil Collins - Sussudio'));
  it("keeps an apostrophe inside the title", () => expect(parseIcy(block(enc("StreamTitle='Guns N' Roses - Patience';StreamUrl='http://x/';")).b)).toBe("Guns N' Roses - Patience"));
  it('reads Greek sent as UTF-8', () => expect(parseIcy(block(enc("StreamTitle='Χατζιδάκις - Το χαμόγελο';")).b)).toBe('Χατζιδάκις - Το χαμόγελο'));
  it('reads a title sent as Windows-1252 (not UTF-8)', () => {
    const raw = new Uint8Array([...enc("StreamTitle='Caf"), 0xe9, ...enc(" del Mar - Energy 52';")]);
    expect(parseIcy(block(raw).b)).toBe('Café del Mar - Energy 52');
  });
  it('gives nothing for an empty block or one without a title', () => {
    expect(parseIcy(new Uint8Array(0))).toBe('');
    expect(parseIcy(block(enc("StreamUrl='http://x/';")).b)).toBe('');
  });
});

describe('cleanSong: only what is worth showing', () => {
  it('trims and collapses spaces', () => expect(cleanSong('  Talking Heads   -  Psycho Killer ')).toBe('Talking Heads - Psycho Killer'));
  it("hides the station's own name", () => expect(cleanSong('RADIO EPIRUS', 'Radio Epirus')).toBe(''));
  it('hides empty text and a lone dash', () => { for (const s of ['', ' - ', '-', '  ', undefined, null, ' – ']) expect(cleanSong(s)).toBe(''); });
  it('keeps a slogan: it is what the station sends', () => expect(cleanSong('All about Dance before 2000!', 'Dance Wave Retro!')).toBe('All about Dance before 2000!'));
});

describe('fromStatus: the Icecast status page', () => {
  const two = { icestats: { source: [
    { listenurl: 'http://radio.example:8000/other.mp3', title: 'Not this one' },
    { listenurl: 'http://radio.example:8000/live.mp3', artist: 'ALA.NI', title: 'Blue Mountain' },
  ] } };
  it('takes the mount with the same path, with its artist', () => expect(fromStatus(two, URL1)).toBe('ALA.NI - Blue Mountain'));
  it('takes the only mount there is', () => expect(fromStatus({ icestats: { source: { listenurl: 'http://h/x', title: 'Psychonaut - White Magic' } } }, URL1)).toBe('Psychonaut - White Magic'));
  it('gives null when several mounts and none matches', () => expect(fromStatus(two, 'https://radio.example:8000/third')).toBeNull());
  it('uses yp_currently_playing when there is no title', () => expect(fromStatus({ icestats: { source: { yp_currently_playing: 'X - Y' } } }, URL1)).toBe('X - Y'));
  it('gives null for something else', () => { expect(fromStatus({}, URL1)).toBeNull(); expect(fromStatus(null, URL1)).toBeNull(); });
});

describe('readSong: asking the station', () => {
  it('reads the first metadata block from the stream, then closes it', async () => {
    const s = icyStream(32, enc("StreamTitle='Sia - Chandelier';"), 5);
    const { f, asked } = fakeFetch({ [URL1]: new Response(s.body, { headers: { 'icy-metaint': '32' } }) });
    expect(await readSong(URL1, f)).toBe('Sia - Chandelier');
    expect((asked[0].init?.headers as any)['Icy-MetaData']).toBe('1');
    expect(s.done()).toBe(true);
    expect(asked.length).toBe(1);
  });
  it("gives '' when the station sends titles but has none now", async () => {
    const s = icyStream(16, new Uint8Array(0));
    const { f } = fakeFetch({ [URL1]: new Response(s.body, { headers: { 'icy-metaint': '16' } }) });
    expect(await readSong(URL1, f)).toBe('');
  });
  it('asks the status page when the stream has no metadata, and closes the stream', async () => {
    const s = icyStream(16, new Uint8Array(0));
    const { f, asked } = fakeFetch({ [URL1]: new Response(s.body), [STATUS1]: Response.json({ icestats: { source: { listenurl: 'http://radio.example:8000/live.mp3', title: 'Control Freaks - Subspace' } } }) });
    expect(await readSong(URL1, f)).toBe('Control Freaks - Subspace');
    expect(asked.map((a) => a.url)).toEqual([URL1, STATUS1]);
    expect(s.done()).toBe(true);
  });
  it('asks the status page when the browser blocks the stream request', async () => {
    const { f } = fakeFetch({ [URL1]: new TypeError('Failed to fetch'), [STATUS1]: Response.json({ icestats: { source: { title: 'Anon - Song' } } }) });
    expect(await readSong(URL1, f)).toBe('Anon - Song');
  });
  it('gives null when the station gives nothing', async () => {
    const { f } = fakeFetch({ [URL1]: new TypeError('Failed to fetch'), [STATUS1]: new Response('not found', { status: 404 }) });
    expect(await readSong(URL1, f)).toBeNull();
  });
  it('gives up on a station that never answers', async () => {
    const { f } = fakeFetch({ [URL1]: 'hang', [STATUS1]: 'hang' });
    const t0 = Date.now();
    expect(await readSong(URL1, f, 60)).toBeNull();
    expect(Date.now() - t0).toBeLessThan(1000);
  });
});

describe('bindStreamTitle: watching the page player', () => {
  /** A player with one track at a time, as the page player reports it. */
  const player = () => {
    const p: any = { t: undefined as any, st: 'playing', subs: new Set<() => void>(), emits: 0 };
    p.cur = () => p.t;
    p.state = () => ({ state: p.t ? p.st : 'idle', attributes: {} });
    p.emit = () => { p.emits++; p.subs.forEach((f: () => void) => f()); };
    p.play = (t: any) => { p.t = t; p.st = 'playing'; p.emit(); };
    return p;
  };
  /** A reader whose answers the test gives one by one. */
  const reader = () => {
    const calls: { url: string; answer: (s: string | null) => void }[] = [];
    const read = (url: string) => new Promise<string | null>((ok) => calls.push({ url, answer: ok }));
    return { read, calls };
  };
  const station = (n = 1) => ({ url: `https://s${n}.example/live`, title: `Station ${n}`, artist: 'Live radio', live: true });
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); });
  afterEach(() => { vi.useRealTimers(); });
  const settle = async () => { await vi.advanceTimersByTimeAsync(0); };

  it('reads the song of a live station as it starts, sets it and tells the cards', async () => {
    const p = player(), r = reader(); bindStreamTitle(p, r.read);
    p.play(station());
    expect(r.calls.map((c) => c.url)).toEqual(['https://s1.example/live']);
    const before = p.emits;
    r.calls[0].answer('Sia - Chandelier'); await settle();
    expect(p.t.song).toBe('Sia - Chandelier');
    expect(p.emits).toBeGreaterThan(before);
  });
  it('reads again every 30 seconds, one read at a time', async () => {
    const p = player(), r = reader(); bindStreamTitle(p, r.read);
    p.play(station());
    p.emit(); p.emit();
    expect(r.calls.length).toBe(1);
    r.calls[0].answer('A - 1'); await settle();
    p.emit();
    expect(r.calls.length).toBe(1);
    await vi.advanceTimersByTimeAsync(SONG_EVERY - 10);
    expect(r.calls.length).toBe(1);
    await vi.advanceTimersByTimeAsync(20);
    expect(r.calls.length).toBe(2);
    r.calls[1].answer('B - 2'); await settle();
    expect(p.t.song).toBe('B - 2');
  });
  it("does not read a track that isn't live, nor a paused station", async () => {
    const p = player(), r = reader(); bindStreamTitle(p, r.read);
    p.play({ url: 'http://ha.local/t.flac', title: 'T' });
    p.t = station(); p.st = 'paused'; p.emit();
    expect(r.calls.length).toBe(0);
  });
  it('a station that gives nothing on the first try is not asked again while it plays', async () => {
    const p = player(), r = reader(); bindStreamTitle(p, r.read);
    p.play(station());
    r.calls[0].answer(null); await settle();
    await vi.advanceTimersByTimeAsync(SONG_EVERY * 4); p.emit();
    expect(r.calls.length).toBe(1);
    expect(p.t.song).toBeUndefined();
  });
  it("hides the station's own name and an empty title", async () => {
    const p = player(), r = reader(); bindStreamTitle(p, r.read);
    p.play(station());
    r.calls[0].answer('STATION 1'); await settle();
    expect(p.t.song).toBeUndefined();
  });
  it("switching station drops the old song, and a late answer for the old one is not shown on the new one", async () => {
    const p = player(), r = reader(); bindStreamTitle(p, r.read);
    const a: any = station(1), b: any = station(2);
    p.play(a);
    r.calls[0].answer('Old - Song'); await settle();
    await vi.advanceTimersByTimeAsync(SONG_EVERY);
    expect(r.calls.length).toBe(2);
    p.play(b);
    expect(a.song).toBeUndefined();
    r.calls[1].answer('Late - Answer'); await settle();
    expect(b.song).toBeUndefined();
    expect(r.calls[2].url).toBe('https://s2.example/live');
    r.calls[2].answer('New - Song'); await settle();
    expect(b.song).toBe('New - Song');
  });
  it('pause keeps the song and stops reading; play reads again', async () => {
    const p = player(), r = reader(); bindStreamTitle(p, r.read);
    p.play(station());
    r.calls[0].answer('A - 1'); await settle();
    p.st = 'paused'; p.emit();
    await vi.advanceTimersByTimeAsync(SONG_EVERY * 2);
    expect(r.calls.length).toBe(1);
    expect(p.t.song).toBe('A - 1');
    p.st = 'playing'; p.emit();
    expect(r.calls.length).toBe(2);
  });
  it('stop drops the song', async () => {
    const p = player(), r = reader(); bindStreamTitle(p, r.read);
    p.play(station());
    r.calls[0].answer('A - 1'); await settle();
    p.st = 'idle'; p.emit();
    expect(p.t.song).toBeUndefined();
  });
});
