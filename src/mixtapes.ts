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
export interface Tape { id: string; name: string; made: number; items: TrackRef[] }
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
    .map((x) => ({ id: x.id, name: String(x.name ?? ''), made: typeof x.made === 'number' ? x.made : 0, items: refs(x.items) }));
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
