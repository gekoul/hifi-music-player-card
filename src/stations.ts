/**
 * Favourite stations, kept with the Home Assistant user (the frontend's per-user data), like History: the same list on
 * every device and card of that user. Music Assistant's own station favourites join the list without being added;
 * removing one in the card hides it here (Home Assistant can't remove a Music Assistant favourite).
 * When Home Assistant can't be reached the list is kept in this browser and written there once it can, if newer.
 */

import { rankStations, type HaRadio } from './radio';

export const STATIONS_KEY = 'hifi_music_player_stations';
const LOCAL_KEY = 'hifi_mpc_stations';

export interface SEntry<T = unknown> { k: string; it: T; logo?: string }
/** `t`: last change, ms since 1970; `hidden`: Music Assistant favourites removed in the card */
export interface SData<T = unknown> { v: 1; t: number; items: SEntry<T>[]; hidden: string[] }

interface StationLike { src?: string; id?: string; entity?: string; ctype?: string; mclass?: string; nav?: boolean }

const empty = <T>(): SData<T> => ({ v: 1, t: 0, items: [], hidden: [] });

/** A stored value, if it looks like a station list; anything else reads as empty. */
function valid<T>(d: unknown): SData<T> {
  const o = d as SData<T> | null;
  if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.items)) return empty<T>();
  return {
    v: 1, t: typeof o.t === 'number' ? o.t : 0,
    items: o.items.filter((e) => e && typeof e.k === 'string').map((e) => ({ k: e.k, it: e.it, ...(typeof e.logo === 'string' ? { logo: e.logo } : {}) })),
    hidden: Array.isArray(o.hidden) ? o.hidden.filter((k) => typeof k === 'string') : [],
  };
}

/** A station's identity: a speaker's preset belongs to that speaker. */
export const stationKey = (x: StationLike) => (x.src === 'pb' ? `pb|${x.entity}|${x.id}` : `${x.src}|${x.id}`);

/** A station row: Music Assistant radio, a Radio Browser station, or a speaker's channel or preset (`inPresets`). */
export function isStation(x: StationLike, inPresets = false): boolean {
  if (x.nav) return false;
  if (x.src === 'ma') return x.ctype === 'radio';
  if (x.src === 'ms') return /^media-source:\/\/radio_browser\//.test(x.id || '');
  if (x.src === 'pb') return inPresets || /^(channel|radio|station)$/i.test(x.mclass || '') || /radio|station/i.test(x.ctype || '');
  return false;
}

/** The card's own stations in the order added, then Music Assistant's that aren't hidden or already there. */
export function listed<T>(d: SData<T> | null, ma: SEntry<T>[]): SEntry<T>[] {
  const v = valid<T>(d), own = new Set(v.items.map((e) => e.k));
  return [...v.items, ...ma.filter((e) => !own.has(e.k) && !v.hidden.includes(e.k))];
}

export function isOn<T>(d: SData<T> | null, ma: SEntry<T>[], k: string): boolean {
  return listed(d, ma).some((e) => e.k === k);
}

/** Adds a station that isn't listed (at the end), removes one that is (a Music Assistant one is hidden). */
export function toggle<T>(d: SData<T> | null, ma: SEntry<T>[], k: string, it: T, now: number): SData<T> {
  const v = valid<T>(d);
  if (isOn(v, ma, k)) return { v: 1, t: now, items: v.items.filter((e) => e.k !== k), hidden: [...v.hidden.filter((x) => x !== k), k] };
  return { v: 1, t: now, items: [...v.items.filter((e) => e.k !== k), { k, it }], hidden: v.hidden.filter((x) => x !== k) };
}

/** The station listed (`on`) or not, whatever it was: a heart that showed ♡ adds, one that showed ♥ removes. */
export function setOn<T>(d: SData<T> | null, ma: SEntry<T>[], k: string, it: T, on: boolean, now: number): SData<T> {
  return isOn(d, ma, k) === on ? valid<T>(d) : toggle(d, ma, k, it, now);
}

/** Keeps a logo found for one of the card's own stations. */
export function withLogo<T>(d: SData<T> | null, k: string, logo: string, now: number): SData<T> {
  const v = valid<T>(d);
  if (!v.items.some((e) => e.k === k)) return v;
  return { ...v, t: now, items: v.items.map((e) => (e.k === k ? { ...e, logo } : e)) };
}

/** "BBC Radio 3" → "BR", "Melodia 99.2" → "M": for the tile of a station without a logo. */
export function initials(name: string): string {
  return String(name || '').trim().split(/\s+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((w) => [...w][0]).join('').toLocaleUpperCase();
}

/**
 * The best match for a station in Home Assistant's Radio Browser lists of the countries (the first three): its id and
 * logo. For a station that can't play on the chosen speaker as it is, and for a station without a logo.
 */
export async function findStation(name: string, img: string | undefined, ha: HaRadio | undefined, countries: string[]): Promise<{ id: string; logo?: string } | null> {
  if (!ha) return null;
  for (const cc of [...new Set(countries)].slice(0, 3)) {
    const list = await ha.country(cc).catch(() => []);
    const best = rankStations(list.map((x) => ({ stationuuid: x.media_content_id, name: x.title, favicon: x.thumbnail || undefined, lastcheckok: 1 })), name, img)[0];
    if (best) return { id: best.stationuuid, ...(best.favicon ? { logo: best.favicon } : {}) };
  }
  return null;
}

type Ws = (m: Record<string, unknown>) => Promise<any>;
interface Ls { get(k: string): string | null; set(k: string, v: string): void; del(k: string): void }

/** The user's stations in Home Assistant, with this browser's copy for when it can't be reached. */
export class StationStore<T> {
  /** the last list read or written */
  data: SData<T> = empty<T>();
  /** the list was read from Home Assistant (or from this browser's copy of it) on this page */
  private loaded = false;
  constructor(private ws: Ws, private ls: Ls) {}
  /** calls of every store on the page (every card) run one after another, so none writes over another's change */
  private static q: Promise<unknown> = Promise.resolve();
  private run<R>(f: () => Promise<R>): Promise<R> { const p = StationStore.q.then(f, f); StationStore.q = p.catch(() => undefined); return p; }

  private local(): SData<T> | null { try { const v = this.ls.get(LOCAL_KEY); return v ? valid<T>(JSON.parse(v)) : null; } catch { return null; } }
  private async read(): Promise<SData<T>> { return valid<T>((await this.ws({ type: 'frontend/get_user_data', key: STATIONS_KEY }))?.value); }
  private async write(d: SData<T>) { await this.ws({ type: 'frontend/set_user_data', key: STATIONS_KEY, value: d }); }

  /** Reads the user's list; this browser's copy goes to Home Assistant when it is newer, and is then deleted. */
  load(): Promise<SData<T>> { return this.run(() => this._load()); }
  private async _load(): Promise<SData<T>> {
    const loc = this.local();
    let u: SData<T>;
    try { u = await this.read(); } catch { if (loc) this.loaded = true; return (this.data = loc ?? this.data); }
    if (loc) {
      try { if (loc.t > u.t) { await this.write(loc); u = loc; } this.ls.del(LOCAL_KEY); } catch { /* stays in this browser */ }
    }
    this.loaded = true;
    return (this.data = u);
  }

  /** One change: read fresh, change, write back (in this browser when Home Assistant can't be reached). */
  private async change(f: (d: SData<T>) => SData<T>): Promise<SData<T>> {
    const loc = this.local();
    let d: SData<T>;
    try {
      const u = await this.read();
      d = f(loc && loc.t > u.t ? loc : u);
      await this.write(d);
      if (loc) this.ls.del(LOCAL_KEY);
      this.loaded = true;
    } catch (e) {
      // never read: a change now would be kept as the whole list and later replace the real one
      if (!this.loaded && !loc) throw e;
      d = f(loc && loc.t > this.data.t ? loc : this.data);
      try { this.ls.set(LOCAL_KEY, JSON.stringify(d)); } catch { /* full or blocked */ }
    }
    return (this.data = d);
  }

  /** Adds or removes a station; `ma`: Music Assistant's station favourites. */
  toggle(k: string, it: T, ma: SEntry<T>[]): Promise<SData<T>> { return this.run(() => this.change((d) => toggle(d, ma, k, it, Date.now()))); }
  /** Lists a station (`on`) or not: what the user saw is what happens, even when another card changed it since. */
  set(k: string, it: T, ma: SEntry<T>[], on: boolean): Promise<SData<T>> { return this.run(() => this.change((d) => setOn(d, ma, k, it, on, Date.now()))); }
  /** Keeps a logo found for a station. */
  logo(k: string, url: string): Promise<SData<T>> { return this.run(() => this.change((d) => withLogo(d, k, url, Date.now()))); }
}
