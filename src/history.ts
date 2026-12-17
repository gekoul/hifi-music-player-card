/**
 * Listening history, kept with the Home Assistant user (the frontend's per-user data), so every device and every card
 * of that user shows the same one. When Home Assistant can't be reached it is kept in this browser and joins the
 * user's history the next time it can be written. Times are seconds since 1970.
 */

export const HISTORY_KEY = 'hifi_music_player_history';
export const HISTORY_DAYS = 35;
export const HISTORY_MAX = 200;
const LOCAL_KEY = 'hifi_mpc_history';
const DAY = 86400;

export interface HEntry<T = unknown> { k: string; it: T; plays: number[]; last?: number }
export interface HData<T = unknown> { v: 1; items: HEntry<T>[] }

const empty = <T>(): HData<T> => ({ v: 1, items: [] });

/** A stored value, if it looks like a history; anything else reads as empty. */
function valid<T>(h: unknown): HData<T> {
  const o = h as HData<T> | null;
  if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.items)) return empty<T>();
  const items = o.items.filter((e) => e && typeof e.k === 'string').map((e) => ({
    k: e.k, it: e.it, plays: Array.isArray(e.plays) ? e.plays.filter((p) => typeof p === 'number') : [],
    ...(typeof e.last === 'number' ? { last: e.last } : {}),
  }));
  return { v: 1, items };
}

/** Dated entries newest first, then undated ones in their order. */
function ordered<T>(items: HEntry<T>[]): HEntry<T>[] {
  const dated = items.filter((e) => e.last !== undefined).sort((a, b) => b.last! - a.last!);
  return [...dated, ...items.filter((e) => e.last === undefined)];
}

/** Drops plays past the 35 days and keeps the 200 most recently played entries (undated ones go first). */
function trim<T>(items: HEntry<T>[], now: number): HEntry<T>[] {
  const from = now - HISTORY_DAYS * DAY;
  const kept = items.map((e) => ({ ...e, plays: e.plays.filter((p) => p >= from) }));
  const all = ordered(kept);
  if (all.length <= HISTORY_MAX) return all;
  const dated = all.filter((e) => e.last !== undefined);
  return dated.length >= HISTORY_MAX ? dated.slice(0, HISTORY_MAX) : [...dated, ...all.filter((e) => e.last === undefined).slice(0, HISTORY_MAX - dated.length)];
}

/** One more play of `k` at `now`; its saved item is replaced (title, artwork may have changed). */
export function record<T>(h: HData<T> | null, k: string, it: T, now: number): HData<T> {
  const items = valid<T>(h).items;
  const old = items.find((e) => e.k === k);
  const e: HEntry<T> = { k, it, plays: [now, ...(old?.plays || [])].sort((a, b) => b - a), last: now };
  return { v: 1, items: trim([e, ...items.filter((x) => x.k !== k)], now) };
}

/** Recent: every entry, last played first, with all its plays kept. Week / month: plays in the last 7 / 30 days, most first. */
export function view<T>(h: HData<T> | null, kind: 'recent' | 'week' | 'month', now: number): { e: HEntry<T>; n: number }[] {
  const items = ordered(valid<T>(h).items);
  if (kind === 'recent') return items.map((e) => ({ e, n: e.plays.length }));
  const from = now - (kind === 'week' ? 7 : 30) * DAY;
  return items.map((e) => ({ e, n: e.plays.filter((p) => p >= from).length })).filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n || (b.e.last ?? 0) - (a.e.last ?? 0));
}

/** Both histories together: each play once, the newer saved item, the later last play. */
export function merge<T>(a: HData<T> | null, b: HData<T> | null): HData<T> {
  const by = new Map<string, HEntry<T>>();
  for (const e of [...valid<T>(a).items, ...valid<T>(b).items]) {
    const o = by.get(e.k);
    if (!o) { by.set(e.k, { ...e, plays: [...e.plays] }); continue; }
    const newer = (e.last ?? -1) >= (o.last ?? -1) ? e : o;
    const last = Math.max(o.last ?? -Infinity, e.last ?? -Infinity);
    by.set(e.k, { k: e.k, it: newer.it, plays: [...new Set([...o.plays, ...e.plays])].sort((x, y) => y - x), ...(Number.isFinite(last) ? { last } : {}) });
  }
  return { v: 1, items: ordered([...by.values()]) };
}

/** Entries from before the history existed (Recently played), without dates: only into an empty history. */
export function seed<T>(h: HData<T> | null, list: { k: string; it: T }[]): HData<T> {
  const cur = valid<T>(h);
  if (cur.items.length) return cur;
  const seen = new Set<string>();
  return { v: 1, items: list.filter((x) => !seen.has(x.k) && seen.add(x.k)).slice(0, HISTORY_MAX).map((x) => ({ k: x.k, it: x.it, plays: [] })) };
}

/** "today", "yesterday", "5 days ago", "3 months ago", in the card's language (by calendar day, in local time). */
export function ago(t: number, now: number, lang: string): string {
  const day = (s: number) => { const d = new Date(s * 1000); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const days = Math.max(0, Math.round((day(now) - day(t)) / 864e5));
  let f: Intl.RelativeTimeFormat;
  try { f = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }); } catch { f = new Intl.RelativeTimeFormat('en', { numeric: 'auto' }); }
  return days < 60 ? f.format(-days, 'day') : f.format(-Math.round(days / 30), 'month');
}

type Ws = (m: Record<string, unknown>) => Promise<any>;
interface Ls { get(k: string): string | null; set(k: string, v: string): void; del(k: string): void }

/** The user's history in Home Assistant, with this browser's copy for when it can't be reached. */
export class HistoryStore<T> {
  /** the last history read or written */
  data: HData<T> = empty<T>();
  constructor(private ws: Ws, private ls: Ls) {}
  /** load, add, seedFrom and clear run one after another, so none of them writes over another's change */
  private q: Promise<unknown> = Promise.resolve();
  private run<R>(f: () => Promise<R>): Promise<R> { const p = this.q.then(f, f); this.q = p.catch(() => undefined); return p; }

  private local(): HData<T> | null { try { const v = this.ls.get(LOCAL_KEY); return v ? valid<T>(JSON.parse(v)) : null; } catch { return null; } }
  private async read(): Promise<HData<T>> { return valid<T>((await this.ws({ type: 'frontend/get_user_data', key: HISTORY_KEY }))?.value); }
  private async write(h: HData<T>) { await this.ws({ type: 'frontend/set_user_data', key: HISTORY_KEY, value: h }); }

  /** Reads the user's history; this browser's copy, if any, joins it and is deleted once written. */
  load(): Promise<HData<T>> { return this.run(() => this._load()); }
  private async _load(): Promise<HData<T>> {
    const loc = this.local();
    let u: HData<T>;
    try { u = await this.read(); } catch { return (this.data = merge(this.data, loc)); }
    if (loc) {
      u = merge(u, loc);
      try { await this.write(u); this.ls.del(LOCAL_KEY); } catch { /* stays in this browser */ }
    }
    return (this.data = u);
  }

  /** One play: read fresh, add it, write back (in this browser when Home Assistant can't be reached). */
  add(k: string, it: T, now = Math.floor(Date.now() / 1000)): Promise<HData<T>> { return this.run(() => this._add(k, it, now)); }
  private async _add(k: string, it: T, now: number): Promise<HData<T>> {
    const loc = this.local();
    let h: HData<T>;
    try {
      h = record(merge(await this.read(), loc), k, it, now);
      await this.write(h);
      if (loc) this.ls.del(LOCAL_KEY);
    } catch {
      h = record(merge(this.data, loc), k, it, now);
      try { this.ls.set(LOCAL_KEY, JSON.stringify(h)); } catch { /* full or blocked */ }
    }
    return (this.data = h);
  }

  /** Fills the history with entries from before it existed: only for a user who never had one (not after Clear). */
  seedFrom(list: { k: string; it: T }[]): Promise<HData<T>> { return this.run(() => this._seedFrom(list)); }
  private async _seedFrom(list: { k: string; it: T }[]): Promise<HData<T>> {
    let never = false;
    try { never = ((await this.ws({ type: 'frontend/get_user_data', key: HISTORY_KEY }))?.value ?? null) === null; } catch { /* not now */ }
    const h = await this._load();
    if (!never || h.items.length || !list.length) return h;
    const s = seed(h, list);
    try { await this.write(s); } catch { try { this.ls.set(LOCAL_KEY, JSON.stringify(s)); } catch { /* full or blocked */ } }
    return (this.data = s);
  }

  /** Empties the user's history and this browser's copy. */
  clear(): Promise<void> { return this.run(() => this._clear()); }
  private async _clear() {
    this.ls.del(LOCAL_KEY);
    this.data = empty<T>();
    try { await this.write(this.data); } catch { /* nothing more to clear here */ }
  }
}
