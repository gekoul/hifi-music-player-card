/** Where music comes from: the service of a search result, and keeping the Sources list up to date. No DOM here. */

const NAMES = new Map(Object.entries({
  tidal: 'Tidal', spotify: 'Spotify', spotify_connect: 'Spotify Connect', ytmusic: 'YouTube Music', youtube_music: 'YouTube Music', apple_music: 'Apple Music', qobuz: 'Qobuz',
  deezer: 'Deezer', soundcloud: 'SoundCloud', plex: 'Plex', jellyfin: 'Jellyfin', emby: 'Emby', opensubsonic: 'OpenSubsonic', audible: 'Audible', audiobookshelf: 'Audiobookshelf',
  tunein: 'TuneIn', radiobrowser: 'Radio Browser', siriusxm: 'SiriusXM', bbc_sounds: 'BBC Sounds', nugs: 'nugs.net', dlna_dms: 'DLNA',
}));

/** The service of a Music Assistant address: `tidal--abc://album/1` is `tidal`. `library`: saved in Music Assistant (it doesn't say from where). */
export function serviceOf(uri?: string): string {
  const p = /^([^:/]+):\/\//.exec(uri || '')?.[1].split('--')[0];
  if (!p || p === 'library' || p === 'builtin') return 'library';
  return p.startsWith('filesystem') ? 'folders' : p;
}
/** The service of a Home Assistant media source, named as Music Assistant names it where both have it. */
export function sourceOf(id?: string): string {
  const p = /^media-source:\/\/([^/]+)/.exec(id || '')?.[1];
  if (!p || p === 'media_source') return 'folders';
  return p === 'radio_browser' ? 'radiobrowser' : p === 'jellyha' ? 'jellyfin' : p;
}
/** A service's name; one the card doesn't know shows its own, made readable. */
export function serviceName(id: string): string {
  const s = id.replace(/_/g, ' ').trim();
  return NAMES.get(id) || s.charAt(0).toUpperCase() + s.slice(1);
}

/** `library.refresh_minutes`: 60 unless set, 0 = no timer, else from 1 minute to a day. */
export function refreshMinutes(v: unknown): number {
  const n = v === null || v === '' ? NaN : Number(v);
  return Number.isFinite(n) ? (n > 0 ? Math.min(1440, Math.max(1, n)) : 0) : 60;
}

interface Row { kind?: string; src?: string; id?: string; jk?: string; entity?: string; t: string }
const rowKey = (x: Row) => (x.kind ? `${x.kind}|${x.t}` : `${x.src}|${x.jk || ''}|${x.entity || ''}|${x.id ?? ''}`);
/** `next`, with `old`'s own object for every row that is still there (the selection goes by object), and whether anything changed. */
export function mergeRows<T extends Row>(old: T[], next: T[]): { rows: T[]; changed: boolean } {
  const left = [...old];
  let changed = old.length !== next.length;
  const rows = next.map((n, i) => {
    const at = left.findIndex((o) => rowKey(o) === rowKey(n));
    if (at < 0) { changed = true; return n; }
    const [o] = left.splice(at, 1);
    if (o !== old[i] || JSON.stringify(o) !== JSON.stringify({ ...o, ...n })) changed = true;
    return Object.assign(o, n);
  });
  return { rows, changed };
}
