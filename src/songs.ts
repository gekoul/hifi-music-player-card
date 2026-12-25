import { cleanSong } from './stream-title';

/**
 * "Heard on the radio": songs the user kept while a station played them, with the Home Assistant user, like Liked.
 * A song here is only the text the station sent: it has no address, so it is looked up (Find) before it can play.
 */

export const SONGS_KEY = 'hifi_music_player_songs';
export const SONGS_MAX = 500;

/** `k`: the same song from any station; `t` title (or the whole text a stream sent), `s` artist, `st` station, `at` when (ms). */
export interface Song { k: string; t: string; s?: string; st?: string; at: number }
export interface Songs { v: 1; t: number; items: Song[] }

const norm = (x: unknown) => String(x ?? '').replace(/\s+/g, ' ').trim();
const same = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

/**
 * The song a live station is sending; null when only the station is known. A speaker reports it as the title, with the
 * station in its channel, album or artist; This browser reads it from the stream (`hifi_song`). `stations`: known names.
 */
export function radioSong(a: Record<string, any>, browser: boolean, stations: string[] = []): Omit<Song, 'at'> | null {
  let t: string, st: string, s = '';
  if (browser) { st = norm(a.media_title); t = cleanSong(a.hifi_song, st); }
  else if (/:(\/\/)?(track|podcast|podcast_episode|episode|audiobook)[/:]/.test(String(a.media_content_id ?? ''))) return null;   // no length reported (yet), but not a station
  else {
    t = cleanSong(a.media_title); s = norm(a.media_artist);
    st = norm(a.media_channel) || norm(a.media_album_name) || s;
    if (!st || same(s, st) || same(s, t)) s = '';
  }
  if (!t || !st || same(t, st) || stations.some((x) => same(t, norm(x)))) return null;
  return { k: `${s}|${t}`.toLocaleLowerCase(), t, s: s || undefined, st };
}

export function validSongs(d: unknown): Songs {
  const o = d as Songs | null;
  if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.items)) return { v: 1, t: 0, items: [] };
  return { v: 1, t: typeof o.t === 'number' ? o.t : 0, items: o.items.filter((x) => x && typeof x.k === 'string' && typeof x.t === 'string') };
}

export const isKept = (d: Songs, k: string) => d.items.some((x) => x.k === k);

/** On: at the front, once (over the limit the oldest drops). Off: removed. */
export function withSong(d: Songs, s: Song, on: boolean, now: number): { d: Songs; dropped: boolean } {
  const rest = d.items.filter((x) => x.k !== s.k), items = on ? [s, ...rest] : rest;
  return { d: { v: 1, t: now, items: items.slice(0, SONGS_MAX) }, dropped: items.length > SONGS_MAX };
}

/** What Find looks for: `full` for Music Assistant, `title` for sources that search titles. Additions in brackets are left out. */
export function songQuery(x: { t: string; s?: string }): { full: string; title: string } {
  const t = norm(x.t).replace(/(\s*[([][^)\]]*[)\]])+$/, '') || norm(x.t);
  if (x.s) return { full: `${x.s} - ${t}`, title: t };
  const i = t.indexOf(' - ');
  return { full: t, title: i > 0 ? t.slice(i + 3).trim() || t : t };
}
