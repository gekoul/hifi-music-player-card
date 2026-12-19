import type { Track } from './web-player';

// The song a station is sending, for a station playing on This browser: read from the stream's own metadata (ICY),
// else from the server's Icecast status page. Only what the station sends; many stations don't let a web page ask.

/** Decodes text sent as UTF-8, else as Windows-1252 (older servers send Latin-1 bytes). */
const decode = (b: Uint8Array): string => {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
};

/** The `StreamTitle` in one ICY metadata block ('' when there is none). A title may itself hold an apostrophe. */
export function parseIcy(meta: Uint8Array): string {
  let end = meta.length;
  while (end && meta[end - 1] === 0) end--;
  const m = /StreamTitle='([\s\S]*?)';(?=\s*$|\s*Stream\w*=)/.exec(decode(meta.subarray(0, end)));
  return m ? m[1] : '';
}

/** What is worth showing: '' for nothing, a lone dash, or the station's own name. */
export function cleanSong(raw: unknown, station?: string): string {
  const s = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!s || !/[\p{L}\p{N}]/u.test(s)) return '';
  if (station && s.toLocaleLowerCase() === String(station).replace(/\s+/g, ' ').trim().toLocaleLowerCase()) return '';
  return s;
}

const pathOf = (u: unknown): string | null => { try { return new URL(String(u)).pathname; } catch { return null; } };

/** The song on an Icecast status page for this stream: its mount (or the only one), null when the page has none. */
export function fromStatus(json: any, url: string): string | null {
  const src = json?.icestats?.source;
  if (!src) return null;
  const list: any[] = Array.isArray(src) ? src : [src];
  const path = pathOf(url);
  const m = list.length === 1 ? list[0] : list.find((x) => x && pathOf(x.listenurl) === path);
  if (!m || typeof m !== 'object') return null;
  const t = m.title ? (m.artist ? `${m.artist} - ${m.title}` : m.title) : m.yp_currently_playing;
  return t ? String(t) : '';
}

/** Reads the stream up to its first metadata block, then closes it. null when the stream has none for this page. */
async function readIcy(url: string, f: typeof fetch, signal: AbortSignal): Promise<string | null> {
  const r = await f(url, { headers: { 'Icy-MetaData': '1' }, signal, cache: 'no-store' });
  const mi = Number(r.headers.get('icy-metaint'));
  if (!r.ok || !r.body || !(mi > 0) || mi > 1 << 20) { r.body?.cancel().catch(() => {}); return null; }
  const rd = r.body.getReader();
  const parts: Uint8Array[] = [];
  let have = 0;
  const upTo = async (n: number) => {
    while (have < n) { const { value, done } = await rd.read(); if (done) return false; parts.push(value); have += value.length; }
    return true;
  };
  const bytes = () => { const all = new Uint8Array(have); let i = 0; for (const p of parts) { all.set(p, i); i += p.length; } return all; };
  try {
    if (!(await upTo(mi + 1))) return null;
    const need = mi + 1 + bytes()[mi] * 16;
    if (!(await upTo(need))) return null;
    return parseIcy(bytes().subarray(mi + 1, need));
  } finally {
    rd.cancel().catch(() => {});
  }
}

async function readStatus(url: string, f: typeof fetch, signal: AbortSignal): Promise<string | null> {
  const r = await f(`${new URL(url).origin}/status-json.xsl`, { signal, cache: 'no-store' });
  return r.ok ? fromStatus(await r.json(), url) : null;
}

/** Runs one request with a time limit; anything that goes wrong counts as "nothing". */
async function timed(ms: number, run: (s: AbortSignal) => Promise<string | null>): Promise<string | null> {
  const c = new AbortController();
  const tm = setTimeout(() => c.abort(), ms);
  try {
    return await Promise.race([run(c.signal), new Promise<null>((ok) => c.signal.addEventListener('abort', () => ok(null)))]);
  } catch { return null; } finally { clearTimeout(tm); c.abort(); }
}

/**
 * The song the station sends now: from the stream, else the status page. '' when the station sends titles but has
 * none now; null when it gives this page nothing (blocked, no metadata, no status page, no answer).
 */
export async function readSong(url: string, f: typeof fetch = (u, i) => fetch(u, i), ms = 10000): Promise<string | null> {
  const icy = await timed(ms, (s) => readIcy(url, f, s));
  return icy !== null ? icy : timed(ms, (s) => readStatus(url, f, s));
}

/** How often a playing station is asked for its song. */
export const SONG_EVERY = 30000;

interface Watched { cur(): (Track & { song?: string }) | undefined; state(): { state: string }; subs: Set<() => void>; emit(): void }

/**
 * Keeps `song` on the page player's live track while it plays: read as it starts and every `every` ms, one read at a
 * time. A station that gives nothing on the first try isn't asked again while it plays. Pause keeps the song; a new
 * track or stop drops it, and an answer that comes back for a track no longer playing is dropped.
 */
export function bindStreamTitle(wp: Watched, read: (url: string) => Promise<string | null> = (u) => readSong(u), every = SONG_EVERY): void {
  let track: (Track & { song?: string }) | undefined, busy = false, none = false, tm: ReturnType<typeof setTimeout> | 0 = 0;
  const stop = () => { if (tm) clearTimeout(tm); tm = 0; };
  const playing = () => !!track && wp.cur() === track && wp.state().state === 'playing';
  const ask = async () => {
    tm = 0;
    const t = track;
    if (!t || busy) return;
    busy = true;
    const got = await read(t.url).catch(() => null);
    busy = false;
    // the station changed meanwhile: this answer is for the old one; ask the one playing now
    if (t !== track) { if (playing() && !tm && !none) void ask(); return; }
    if (wp.state().state === 'idle') return;
    if (got === null && t.song === undefined && !t.songSeen) { none = true; return; }
    t.songSeen = true;
    const s = got === null ? t.song || '' : cleanSong(got, t.title);
    const changed = s !== (t.song || '');
    t.song = s || undefined;
    if (playing()) tm = setTimeout(ask, every);
    if (changed) wp.emit();
  };
  wp.subs.add(() => {
    const t = wp.cur();
    const live = t?.live ? t : undefined;
    if (live !== track) {
      stop();
      if (track) { track.song = undefined; track.songSeen = false; }
      track = live; none = false;
    }
    if (!track) return;
    const st = wp.state().state;
    // stopped: the song goes at once, also from the lock screen (it may have read the state before this)
    if (st === 'idle') { stop(); none = false; if (track.song !== undefined || track.songSeen) { const had = track.song !== undefined; track.song = undefined; track.songSeen = false; if (had) wp.emit(); } return; }
    if (st !== 'playing') { stop(); return; }
    if (!tm && !busy && !none) void ask();
  });
}
