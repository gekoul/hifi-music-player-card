/**
 * Liked tracks and mixtapes, kept with the Home Assistant user (the frontend's per-user data), like History and
 * Stations: the same lists on every device and card of that user; another user has their own. Neither Music Assistant
 * nor Jellyfin lets Home Assistant write a playlist, so the card keeps these itself.
 * When Home Assistant can't be reached a change is kept in this browser and written there once it can, if newer.
 */

export const LIKED_KEY = 'hifi_music_player_liked';
export const TAPES_KEY = 'hifi_music_player_mixtapes';
export const LIKED_MAX = 1000;
export const TAPES_MAX = 50;
export const TAPE_TRACKS_MAX = 3000;
export const NAME_MAX = 60;

/** The papers of a mixtape's cover: the paper, and the band printed on it. */
export const PAPERS = {
  cream: ['#efe5cd', '#c4532f'], blue: ['#d3e1ef', '#2f62a3'], pink: ['#f3d6da', '#b03a5b'],
  green: ['#d8e7cf', '#3c7a45'], yellow: ['#f7e9ae', '#b07a10'], grey: ['#dfdeda', '#55585e'],
} as const;
export type Paper = keyof typeof PAPERS;
const isPaper = (x: unknown): x is Paper => typeof x === 'string' && Object.keys(PAPERS).includes(x);

/** A track as kept in a list: enough to show and play it without asking the source again. */
export interface TrackRef {
  /** identity: `ma|<uri>`, `ms|<id>`, `jh|<id>`, `pb|<entity>|<id>` */
  k: string;
  src: 'ms' | 'ma' | 'jh' | 'pb';
  id: string;
  t: string;
  s?: string;
  album?: string;
  img?: string;
  dur?: number;
  ctype?: string;
  entity?: string;
  albumId?: string;
}
export interface Liked { v: 1; t: number; items: TrackRef[] }
export interface Tape { id: string; name: string; made: number; items: TrackRef[]; paper?: Paper }
export interface Tapes { v: 1; t: number; tapes: Tape[] }

const refs = (l: unknown): TrackRef[] => (Array.isArray(l) ? l.filter((x) => x && typeof x === 'object' && typeof x.k === 'string') : []);

export function validLiked(d: unknown): Liked {
  const o = d as Liked | null;
  if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.items)) return { v: 1, t: 0, items: [] };
  return { v: 1, t: typeof o.t === 'number' ? o.t : 0, items: refs(o.items) };
}

export function validTapes(d: unknown): Tapes {
  const o = d as Tapes | null;
  if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.tapes)) return { v: 1, t: 0, tapes: [] };
  const tapes = o.tapes.filter((x) => x && typeof x === 'object' && typeof x.id === 'string')
    .map((x) => ({ id: x.id, name: String(x.name ?? ''), made: typeof x.made === 'number' ? x.made : 0, items: refs(x.items), ...(isPaper(x.paper) ? { paper: x.paper } : {}) }));
  return { v: 1, t: typeof o.t === 'number' ? o.t : 0, tapes };
}

export const isLiked = (d: Liked, k: string) => d.items.some((x) => x.k === k);

/** Liked on: at the front, once (over the limit the oldest drops). Off: removed. */
export function withLiked(d: Liked, r: TrackRef, on: boolean, now: number): { d: Liked; dropped: boolean } {
  const rest = d.items.filter((x) => x.k !== r.k);
  if (!on) return { d: { v: 1, t: now, items: rest }, dropped: false };
  const items = [r, ...rest];
  return { d: { v: 1, t: now, items: items.slice(0, LIKED_MAX) }, dropped: items.length > LIKED_MAX };
}

/** A mixtape's name: spaces tidied, at most 60 characters; empty → the date and time in the user's language. */
export function tapeName(raw: string, now: number, lang: string): string {
  const n = [...String(raw || '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
  if (n) return n;
  try { return new Intl.DateTimeFormat(lang || undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(now); } catch { return new Date(now).toLocaleString(); }
}

const total = (d: Tapes) => d.tapes.reduce((n, x) => n + x.items.length, 0);
let seq = 0;
const newId = (now: number) => `${now.toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const edit = (d: Tapes, id: string, now: number, f: (x: Tape) => Tape): Tapes =>
  (d.tapes.some((x) => x.id === id) ? { v: 1, t: now, tapes: d.tapes.map((x) => (x.id === id ? f(x) : x)) } : d);

/** A new mixtape, first in the list; refused (id null) at 50 mixtapes or past 3,000 tracks in all. */
export function newTape(d: Tapes, name: string, items: TrackRef[], now: number): { d: Tapes; id: string | null } {
  if (d.tapes.length >= TAPES_MAX || total(d) + items.length > TAPE_TRACKS_MAX) return { d, id: null };
  const id = newId(now);
  return { d: { v: 1, t: now, tapes: [{ id, name, made: now, items: [...items] }, ...d.tapes] }, id };
}

/** Tracks added at the end (a track may be there already); refused past 3,000 tracks in all. */
export function addToTape(d: Tapes, id: string, add: TrackRef[], now: number): { d: Tapes; ok: boolean } {
  if (!d.tapes.some((x) => x.id === id) || total(d) + add.length > TAPE_TRACKS_MAX) return { d, ok: false };
  return { d: edit(d, id, now, (x) => ({ ...x, items: [...x.items, ...add] })), ok: true };
}

export const renameTape = (d: Tapes, id: string, name: string, now: number): Tapes => edit(d, id, now, (x) => ({ ...x, name }));

export const setPaper = (d: Tapes, id: string, paper: Paper, now: number): Tapes => edit(d, id, now, (x) => ({ ...x, paper }));

// ── the two sides (Cassette Deck) ──
type Timed = { dur?: number };
/** Lengths with an average one (of the known ones) for each unknown. */
const lengths = (l: Timed[]): number[] => {
  const known = l.map((x) => x.dur || 0).filter((x) => x > 0);
  const avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1;
  return l.map((x) => x.dur || avg);
};
/** Index of the first track of side B: the cut that makes the sides closest in length (no side B for one track). */
export function sideB(l: Timed[]): number {
  if (l.length < 2) return l.length;
  const d = lengths(l), all = d.reduce((a, b) => a + b, 0);
  let best = 1, off = Infinity, a = 0;
  for (let i = 1; i < l.length; i++) { a += d[i - 1]; const o = Math.abs(all - 2 * a); if (o <= off + 1e-6) { best = i; off = o; } }
  return best;
}
/** What the deck shows of the mixtape a track is on; `at` of `len` seconds: where the track starts on its side (all lengths known). */
export interface TapeTag { id: string; name: string; paper?: Paper; side: 'A' | 'B'; both: boolean; at?: number; len?: number }
export function tapeTag(x: { id: string; name: string; paper?: Paper; items: Timed[] }, i: number): TapeTag {
  const b = sideB(x.items), onB = i >= b, side = onB ? x.items.slice(b) : x.items.slice(0, b), n = onB ? i - b : i;
  const sum = (l: Timed[]) => l.reduce((s, y) => s + (y.dur || 0), 0);
  return { id: x.id, name: x.name, ...(x.paper ? { paper: x.paper } : {}), side: onB ? 'B' : 'A', both: b < x.items.length,
    ...(side.every((y) => y.dur) ? { at: sum(side.slice(0, n)), len: sum(side) } : {}) };
}

/** A title without file ending, track number and capitals, to compare what a player reports with a list. */
export const normTitle = (s?: string) => String(s || '').toLowerCase().replace(/\.(mp3|flac|m4a|aac|ogg|opus|wav|wma|alac|aiff?)$/, '').replace(/^\s*(\d{1,3}[\s.\-_)]+)+/, '').replace(/\s+/g, ' ').trim();
export interface Now { id?: string; title?: string; artist?: string }
/** Whether a player reporting `n` is playing track `x`. */
export function sameTrack(n: Now, x: { id?: string; url?: string; t: string; s?: string }): boolean {
  if (n.id && x.id && (n.id === x.id || n.id.endsWith('/' + x.id) || (x.url && n.id === x.url))) return true;
  if (!n.title) return false;
  const a = normTitle(x.t), b = normTitle(n.title);
  if (!a || a !== b) return false;
  return !n.artist || !x.s || normTitle(x.s).includes(normTitle(n.artist).split(',')[0]) || normTitle(n.artist).includes(normTitle(x.s));
}

/** The mixtape this browser started on a speaker: a speaker doesn't tell, so the playing track is looked up in it. */
export interface TapeRun { id: string; name: string; paper?: Paper; mix: boolean; items: { id: string; t: string; s?: string; dur?: number }[] }
export const runOf = (x: Tape, mix: boolean): TapeRun =>
  ({ id: x.id, name: x.name, ...(x.paper ? { paper: x.paper } : {}), mix, items: x.items.map(({ id, t, s, dur }) => ({ id, t, s, dur })) });
/** The playing track's place on the mixtape, at or after `from` if it can be; -1 when it isn't on it. */
export function tapeAt(r: TapeRun, n: Now, from = 0): number {
  const at = r.items.findIndex((x, i) => i >= from && sameTrack(n, x));
  return at >= 0 || !from ? at : r.items.findIndex((x) => sameTrack(n, x));
}
const RUN_KEY = 'hifi_mpc_tape_on';
let RUNS: Record<string, TapeRun> | undefined;
const runs = () => { if (!RUNS) { try { RUNS = JSON.parse(localStorage.getItem(RUN_KEY) || '{}') || {}; } catch { RUNS = {}; } } return RUNS!; };
/** The mixtape started on speaker `entity`, kept in this browser over a reload; `setRun` with null: something else was. */
export const runOn = (entity: string): TapeRun | undefined => runs()[entity];
export function setRun(entity: string, r: TapeRun | null) {
  const m = runs();
  if (!r && !m[entity]) return;
  if (r) m[entity] = r; else delete m[entity];
  try { localStorage.setItem(RUN_KEY, JSON.stringify(m)); } catch { /* full or blocked */ }
}
/** A mixtape was renamed, got another paper (or was deleted: null): what the speakers' decks show follows. */
export function runChanged(id: string, x: Tape | null) {
  for (const [e, r] of Object.entries(runs())) if (r.id === id && (!x || r.name !== x.name || r.paper !== x.paper)) setRun(e, x ? { ...r, name: x.name, paper: x.paper } : null);
}

/**
 * Where track `k`, shown as row `i`, is now: `i` when it is still there, else the nearest row holding it (another
 * device may have changed the mixtape since the row was drawn); -1 when it is gone.
 */
function at(items: TrackRef[], i: number, k: string): number {
  if (items[i]?.k === k) return i;
  let best = -1;
  items.forEach((x, j) => { if (x.k === k && (best < 0 || Math.abs(j - i) < Math.abs(best - i))) best = j; });
  return best;
}

export function moveInTape(d: Tapes, id: string, row: number, k: string, by: -1 | 1, now: number): Tapes {
  const x = d.tapes.find((y) => y.id === id);
  const i = x ? at(x.items, row, k) : -1, j = i + by;
  if (!x || i < 0 || j < 0 || j >= x.items.length) return d;
  return edit(d, id, now, (y) => { const items = [...y.items]; [items[i], items[j]] = [items[j], items[i]]; return { ...y, items }; });
}

export function removeFromTape(d: Tapes, id: string, row: number, k: string, now: number): Tapes {
  const x = d.tapes.find((y) => y.id === id), i = x ? at(x.items, row, k) : -1;
  if (i < 0) return d;
  return edit(d, id, now, (y) => ({ ...y, items: y.items.filter((_, n) => n !== i) }));
}

export const deleteTape = (d: Tapes, id: string, now: number): Tapes => ({ v: 1, t: now, tapes: d.tapes.filter((x) => x.id !== id) });

/**
 * Whether a kept track can play on an output: This browser plays folder and Jellyfin tracks; Music Assistant tracks
 * need a Music Assistant player; a speaker's own library plays only on that speaker.
 */
export function canPlay(r: TrackRef, out: { browser?: boolean; ma?: boolean; entity?: string }): boolean {
  if (out.browser) return r.src === 'ms' || r.src === 'jh';
  if (r.src === 'ma') return !!out.ma;
  if (r.src === 'pb') return !!r.entity && r.entity === out.entity;
  return true;
}

type Ws = (m: Record<string, unknown>) => Promise<any>;
interface Ls { get(k: string): string | null; set(k: string, v: string): void; del(k: string): void }

/** One of the user's lists in Home Assistant, with this browser's copy for when it can't be reached. */
export class UserList<D extends { t: number }> {
  /** the last value read or written */
  data: D;
  /** the list was read from Home Assistant (or from this browser's copy of it) on this page */
  private loaded = false;
  constructor(private key: string, private localKey: string, private valid: (x: unknown) => D, private ws: Ws, private ls: Ls) { this.data = valid(null); }
  /** calls of every list on the page (every card) run one after another, so none writes over another's change */
  private static q: Promise<unknown> = Promise.resolve();
  private run<R>(f: () => Promise<R>): Promise<R> { const p = UserList.q.then(f, f); UserList.q = p.catch(() => undefined); return p; }

  private local(): D | null { try { const v = this.ls.get(this.localKey); return v ? this.valid(JSON.parse(v)) : null; } catch { return null; } }
  private async read(): Promise<D> { return this.valid((await this.ws({ type: 'frontend/get_user_data', key: this.key }))?.value); }
  private async write(d: D) { await this.ws({ type: 'frontend/set_user_data', key: this.key, value: d }); }

  /** Reads the user's list; this browser's copy goes to Home Assistant when it is newer, and is then deleted. */
  load(): Promise<D> {
    return this.run(async () => {
      const loc = this.local();
      let u: D;
      try { u = await this.read(); } catch { if (loc) this.loaded = true; return (this.data = loc ?? this.data); }
      if (loc) {
        try { if (loc.t > u.t) { await this.write(loc); u = loc; } this.ls.del(this.localKey); } catch { /* stays in this browser */ }
      }
      this.loaded = true;
      return (this.data = u);
    });
  }

  /** One change: read fresh, change, write back (in this browser when Home Assistant can't be reached). */
  change(f: (d: D) => D): Promise<D> {
    return this.run(async () => {
      const loc = this.local();
      let d: D;
      try {
        const u = await this.read();
        d = f(loc && loc.t > u.t ? loc : u);
        await this.write(d);
        if (loc) this.ls.del(this.localKey);
        this.loaded = true;
      } catch (e) {
        // never read: a change now would be kept as the whole list and later replace the real one
        if (!this.loaded && !loc) throw e;
        d = f(loc && loc.t > this.data.t ? loc : this.data);
        try { this.ls.set(this.localKey, JSON.stringify(d)); } catch { /* full or blocked */ }
      }
      return (this.data = d);
    });
  }
}
