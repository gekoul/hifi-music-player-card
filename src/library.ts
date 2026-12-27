import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import type { Caps } from './features';
import type { Localize } from './localize';
import { HistoryStore, ago, view } from './history';
import type { HomeAssistant, LibraryConfig, Output } from './types';
import { LS, fixText, fmt } from './ui';
import { WebPlayer, shuffled, type Track } from './web-player';
import type { Phase } from './connect';
import { SKILL_HELP, cleanTitle, directVia, dismissNotice, echoTwin, isEcho, knownRadioOnly, markRadioOnly, mixPhrase, noService, noticeDismissed, radioOnly, refused, sameStation, stationPhrase } from './alexa';
import { forgetStation, normStation, radioCandidates, radioStreams, type HaRadio } from './radio';
import { formatBadges, fromJellyHA, fromPath, type AudioFormat } from './quality';
import { THEMES } from './themes/registry';
import { adoptCss, codeOf } from './themes/loader';
import { needsFresh } from './signed';
import { mergeRows, refreshMinutes, serviceName, serviceOf, sourceOf } from './sources';
import { StationStore, findStation, initials, isOn, isStation, listed, stationKey, type SEntry } from './stations';
import {
  LIKED_KEY, PAPERS, TAPES_KEY, UserList, addToTape, canPlay, deleteTape, isLiked, moveInTape, newTape, normTitle, removeFromTape, renameTape, runChanged, runOf, sameTrack, setPaper, setRun,
  sideB, tapeName, tapeTag, validLiked, validTapes, withLiked, type Liked, type Now, type Paper, type Tape, type Tapes, type TrackRef,
} from './mixtapes';
import { SONGS_KEY, isKept, songQuery, validSongs, withSong, type Song, type Songs } from './songs';

/** When this page last reconnected to Home Assistant (0 = not since it loaded): a restart invalidates signed addresses. */
let JH_SINCE = 0;
const watchedConns = new WeakSet<object>();

// ── data model ──
interface Item {
  kind?: 'head' | 'msg';
  t: string;
  s?: string;
  /** a note shown after the subtitle (History: plays and when), not part of the item */
  note?: string;
  ic?: string;
  img?: string;
  dur?: number;
  nav?: boolean;      // opens a column
  play?: boolean;     // can be played
  src?: 'ms' | 'ma' | 'pb' | 'sec' | 'jh' | 'rec' | 'st' | 'queue' | 'wq' | 'mq' | 'lk' | 'tp' | 'sg' | 'sq';
  /** place in this browser's queue (Up next) */
  qi?: number;
  id?: string;        // media_content_id / MA uri / section key
  ctype?: string;     // media_content_type / MA media type
  mclass?: string;
  entity?: string;    // entity used to browse (pb)
  jk?: 'tree' | 'dir' | 'album' | 'playlists' | 'playlist' | 'track';  // JellyHA item kind
  jdir?: JhNode;
  url?: string;       // JellyHA signed stream URL
  at?: number;        // when `url` was fetched (ms)
  albumId?: string;   // JellyHA album of a track: fresh addresses are fetched per album
  album?: string;
  fmt?: AudioFormat;
  /** a search result: the service it comes from (sources.ts) */
  sv?: string;
  /** a row of Sources that Home Assistant decides: the part of `_collect` it comes from */
  from?: string;
  /** the selected speaker's own content (On this player: presets, favourites): plays on that speaker only */
  dev?: boolean;
}
interface JhNode { name: string; rel: string; dirs: JhNode[]; map: Map<string, JhNode>; albumId?: string }
/** An item as kept in the browser's storage (the path to the last folder, recently played) */
type Saved = Pick<Item, 'src' | 'id' | 't' | 's' | 'ctype' | 'entity' | 'jk' | 'img' | 'nav' | 'play' | 'ic' | 'mclass' | 'dev'> & { rel?: string };
const RECENT_MAX = 12;
/** An entry's identity in Recently played and History. */
const recentKey = (x: Saved) => `${x.src}|${x.jk || ''}|${x.id ?? x.rel ?? x.t}`;
interface Col {
  title: string;
  items: Item[];
  sel?: number;
  loading?: boolean;
  err?: string;
  parent?: Item;
  wide?: boolean;
  playAll?: Item;
  paged?: { media_type: string; offset: number; size: number; more?: boolean };
  /** items that stand alone (Recently played): playing one does not queue its neighbours */
  solo?: boolean;
  /** Up next of a Music Assistant player: offer "Clear the queue" */
  clear?: string;
  /** History: which view the column shows */
  hist?: 'recent' | 'week' | 'month';
  /** the Stations column */
  st?: boolean;
  /** the Liked column */
  lk?: boolean;
  /** the Heard on the radio column */
  sg?: boolean;
  /** the My mixtapes column */
  tapes?: boolean;
  /** a mixtape's column: its id */
  tape?: string;
  /** search results: only those of this service are shown */
  flt?: string;
}
interface BrowseNode {
  title: string;
  media_class: string;
  media_content_id: string;
  media_content_type: string;
  can_play: boolean;
  can_expand: boolean;
  children_media_class?: string | null;
  thumbnail?: string | null;
  children?: BrowseNode[];
}

const NOT_MUSIC_CLASS = new Set(['video', 'movie', 'tv_show', 'season', 'episode', 'image', 'game', 'app']);
const NOT_MUSIC_SOURCE = /^media-source:\/\/(tts|camera|image_upload|frigate|xbox|google_photos|nest|ring|reolink|synology_dsm|immich|motioneye|unifiprotect|ai_task|image|dahua|hikvision|blink|eufy|onvif|llmvision)(\/|$)/;
const NOT_MUSIC_TYPE = new Set(['movie', 'movies', 'tvshow', 'tv_show', 'tvshows', 'episode', 'season', 'video', 'videos']);
const JH_CACHE = 'hifi_jh_folders_v1';
const PLATFORM_NAME: Record<string, string> = {
  plex: 'Plex', sonos: 'Sonos', kodi: 'Kodi', squeezebox: 'Squeezebox', emby: 'Emby', spotify: 'Spotify', roon: 'Roon', heos: 'HEOS', bluesound: 'Bluesound',
  volumio: 'Volumio', jellyfin: 'Jellyfin', mpd: 'MPD', forked_daapd: 'OwnTone', yamaha_musiccast: 'MusicCast', denonavr: 'Denon AVR', openhome: 'OpenHome',
  linkplay: 'LinkPlay', bang_olufsen: 'Bang & Olufsen', russound_rio: 'Russound', arcam_fmj: 'Arcam', snapcast: 'Snapcast', frontier_silicon: 'Frontier Silicon',
};
/** Integrations whose players browse one shared library (the same from any of its players). */
const SERVER_LIBS = new Set(['plex', 'emby', 'jellyfin', 'kodi', 'squeezebox', 'spotify', 'roon', 'forked_daapd', 'mpd', 'volumio', 'sonos', 'heos', 'bluesound',
  'openhome', 'subsonic', 'navidrome', 'plexamp', 'tidal', 'deezer', 'youtube_music', 'qobuz', 'apple_music']);
const PLATFORM_ICON: Record<string, string> = { plex: 'mdi:plex', spotify: 'mdi:spotify', kodi: 'mdi:kodi', sonos: 'mdi:speaker-multiple', emby: 'mdi:emby' };
const SOURCE_KEYS: Record<string, RegExp> = {
  folders: /^media-source:\/\/media_source(\/|$)/,
  jellyfin: /^media-source:\/\/(jellyfin|jellyha)(\/|$)/,
  dlna: /^media-source:\/\/dlna_dms(\/|$)/,
  radio: /^media-source:\/\/radio_browser(\/|$)/,
  plex: /^media-source:\/\/plex(\/|$)/,
};
const CLASS_ICON: Record<string, string> = {
  directory: 'mdi:folder', album: 'mdi:album', artist: 'mdi:account-music', playlist: 'mdi:playlist-music', music: 'mdi:music-note',
  track: 'mdi:music-note', podcast: 'mdi:podcast', genre: 'mdi:tag-music', channel: 'mdi:radio', radio: 'mdi:radio', composer: 'mdi:account-music',
};
const CACHE = 'hifi_lib_cache_v1';
const MEM: Map<string, { t: number; n: any }> = (window as any).__hifiLibCache || ((window as any).__hifiLibCache = new Map());
/**
 * Where each card's media browser was (its columns), for this page session. Home Assistant rebuilds cards when you
 * come back to a dashboard view: the new card carries on where the old one was instead of starting over.
 */
/** Stations whose logo was looked up, and Radio Browser's country lists: once per page, for every card. */
const LOGO_TRIED: Set<string> = (window as any).__hifiLogoTried || ((window as any).__hifiLogoTried = new Set());
const RB_COUNTRIES: Map<string, Promise<any[]>> = (window as any).__hifiRbCountries || ((window as any).__hifiRbCountries = new Map());
const NAV: Map<string, Col[]> = (window as any).__hifiLibNav || ((window as any).__hifiLibNav = new Map());
/** A song as written on a cover: a file's name without its ending and track number. */
const coverTitle = (s: string) => s.replace(/^(?:\d{1,3}[\s.\-_)]+)?(.+)\.(mp3|flac|m4a|aac|ogg|opus|wav|wma|alac|aiff?)$/i, '$1');
/** Sources are asked for again when the library is opened or shown after this long (ms). */
const STALE = 5 * 60e3;
/** An answer, or an error when it takes too long. */
const inTime = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
const START_NAMES = /^(multimedia|music|μουσική|musik|musique|música)$/i;

export class HifiLibrary extends LitElement {
  static override properties = {
    hass: { attribute: false }, cfg: { attribute: false }, output: { attribute: false }, caps: { attribute: false },
    t: { attribute: false }, theme: {}, outName: {}, storeKey: {}, now: { attribute: false }, quality: { type: Boolean }, alexa: { type: Boolean }, alexaMusic: {}, forceOpen: { type: Boolean }, light: { type: Boolean }, _echoNote: { state: true },
    _open: { state: true }, _cols: { state: true }, _fold: { state: true }, _toast: { state: true }, _narrow: { state: true }, _naming: { state: true }, _menu: { state: true },
  };
  hass?: HomeAssistant;
  cfg!: LibraryConfig;
  output?: Output;
  caps?: Caps;
  t!: Localize;
  theme = 'streamer';
  outName = '';
  /** Echo without Music Assistant's Alexa skill: stations and mixes through Alexa */
  alexa = true;
  /** the music service of a mix, as Alexa names it; none: no mixes */
  alexaMusic = 'SPOTIFY';
  /** always open, without the open/close bar button (phone view) */
  forceOpen = false;
  /** light colours */
  light = false;
  private _echoNote = 0;
  storeKey = 'hifi_lib';
  /** listening history, kept with the Home Assistant user (this browser when it can't be reached) */
  private _hist = new HistoryStore<Saved>((m) => this.hass!.callWS(m), { get: (k) => LS.get(k), set: (k, v) => LS.set(k, v), del: (k) => { try { localStorage.removeItem(k); } catch { /* blocked */ } } });
  /** the user's favourite stations, and Music Assistant's station favourites that join them */
  private _st = new StationStore<Saved>((m) => this.hass!.callWS(m), { get: (k) => LS.get(k), set: (k, v) => LS.set(k, v), del: (k) => { try { localStorage.removeItem(k); } catch { /* blocked */ } } });
  private _maFav: SEntry<Saved>[] = [];
  private _stP?: Promise<void>;
  /** the user's liked tracks */
  private _lk = new UserList<Liked>(LIKED_KEY, 'hifi_mpc_liked', validLiked, (m) => this.hass!.callWS(m), { get: (k) => LS.get(k), set: (k, v) => LS.set(k, v), del: (k) => { try { localStorage.removeItem(k); } catch { /* blocked */ } } });
  private _lkP?: Promise<void>;
  /** the songs the user kept from the radio */
  private _sg = new UserList<Songs>(SONGS_KEY, 'hifi_mpc_songs', validSongs, (m) => this.hass!.callWS(m), { get: (k) => LS.get(k), set: (k, v) => LS.set(k, v), del: (k) => { try { localStorage.removeItem(k); } catch { /* blocked */ } } });
  private _sgP?: Promise<void>;
  /** the user's mixtapes */
  private _tp = new UserList<Tapes>(TAPES_KEY, 'hifi_mpc_mixtapes', validTapes, (m) => this.hass!.callWS(m), { get: (k) => LS.get(k), set: (k, v) => LS.set(k, v), del: (k) => { try { localStorage.removeItem(k); } catch { /* blocked */ } } });
  private _tpP?: Promise<void>;
  /** the name field in a column's head: a new mixtape (of `refs`) or renaming mixtape `id` */
  private _naming?: { ci: number; kind: 'new' | 'rename'; id?: string; refs?: TrackRef[]; v?: string };
  /** the add-to-mixtape list, open over column `ci` for track `r` */
  private _menu?: { ci: number; r: TrackRef; title: string };
  /** Delete mixtape asks once more until this time */
  private _tDel = { id: '', until: 0 };
  private _tDelT?: number;
  private _hView: 'recent' | 'week' | 'month' = 'recent';
  /** Clear history asks once more until this time */
  private _hClear = 0;
  private _hClearT?: number;
  /** Show codec / HI-RES tags on track rows. */
  quality = true;
  /** What the selected output is playing: highlighted in the list and followed when the track changes. */
  now?: Now;

  private _isNow(it: Item) {
    const n = this.now;
    return !!n && !it.kind && !it.nav && !!it.play && sameTrack(n, it);
  }
  private _nowKey = '';
  /** When the playing track changes, select it in the right-most column and scroll it into view. */
  private _followNow(force = false) {
    const n = this.now, key = n ? `${n.id || ''}|${n.title || ''}|${n.artist || ''}` : '';
    if (key === this._nowKey && !force) return;
    if (!key) { this._nowKey = ''; return; }
    if (!this._open) return;
    const ci = this._cols.length - 1, col = this._cols[ci];
    // the folders are still loading: check again when they are there
    if (!col || col.loading) return;
    this._nowKey = key;
    const ri = col.items.findIndex((x) => this._isNow(x));
    if (ri < 0) return;
    if (col.sel !== ri) { col.sel = ri; this._cols = [...this._cols]; }
    void this.updateComplete.then(() => this.renderRoot.querySelector(`.r[data-c="${ci}"][data-r="${ri}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }
  protected override updated(ch: PropertyValues) {
    // a theme loaded from its own file brings its library CSS with it
    if (ch.has('theme')) { const d = codeOf(this.theme); if (d?.libStyles && !THEMES.includes(d)) adoptCss(this.renderRoot, [d.libStyles.styleSheet], true); }
    if (ch.has('_cols') && this._inited) { NAV.set(this.storeKey, this._cols); if (this._pathReady) this._savePath(); }
    // follow when the track changes, and once the columns have loaded (after opening, or coming back to the page)
    if (ch.has('now') || ch.has('_cols') || ch.has('_open')) this._followNow();
    if (ch.has('now') || ch.has('output')) this._refreshQueue();
    if (ch.has('now') || ch.has('output') || (ch.has('hass') && this._pending)) this._confirm();
  }

  private _open = false;
  private _cols: Col[] = [];
  private _toast: { text: string; ok: boolean } | null = null;
  private _narrow = false;
  private _inited = false;
  private _maEntry?: string | null;
  private _maBrowse?: string;
  private _tt = 0;
  private _ro?: ResizeObserver;

  // ── lifecycle ──
  override connectedCallback() {
    super.connectedCallback();
    this._ro = new ResizeObserver(() => { this._narrow = this.clientWidth < 640; });
    this._ro.observe(this);
    window.addEventListener('hifi-stations-sync', this._onStSync);
    window.addEventListener('hifi-liked-sync', this._onLkSync);
    window.addEventListener('hifi-tapes-sync', this._onTpSync);
    window.addEventListener('hifi-songs-sync', this._onSgSync);
    document.addEventListener('visibilitychange', this._onSeen);
    this._onSeen();
  }
  override disconnectedCallback() {
    super.disconnectedCallback(); this._ro?.disconnect();
    window.removeEventListener('hifi-stations-sync', this._onStSync); window.removeEventListener('hifi-liked-sync', this._onLkSync); window.removeEventListener('hifi-tapes-sync', this._onTpSync);
    window.removeEventListener('hifi-songs-sync', this._onSgSync);
    document.removeEventListener('visibilitychange', this._onSeen);
    clearTimeout(this._tick);
  }
  /** A fresh address for a saved browser-player track whose address was refused (folder or Jellyfin item). */
  async lookUp(ref: NonNullable<Track['ref']>): Promise<string | undefined> {
    if (!this.hass) return undefined;
    if (ref.src === 'ms') { const r = await this._ws<{ url: string }>({ type: 'media_source/resolve_media', media_content_id: ref.id }).catch(() => null); return r?.url ? this._url(r.url) : undefined; }
    return this._jhRefresh({ id: ref.id, albumId: ref.albumId } as Item);
  }
  private _cfgSig = '';
  protected override willUpdate(ch: PropertyValues) {
    if (ch.has('hass')) {
      // a reconnect (Home Assistant restarted, or the network dropped): addresses signed before it may be refused
      const conn = (this.hass as any)?.connection;
      if (conn?.addEventListener && !watchedConns.has(conn)) { watchedConns.add(conn); conn.addEventListener('ready', () => { JH_SINCE = Date.now(); }); }
    }
    if (ch.has('cfg')) {
      const sig = JSON.stringify(this.cfg);
      if (this._inited && this._cfgSig && sig !== this._cfgSig) { this._inited = false; this._cols = []; this._jhRoot = undefined; NAV.delete(this.storeKey); }
      this._cfgSig = sig;
    }
    if (ch.has('cfg') && !this._inited && !this._openSet) {
      this._openSet = true;
      this._fold = new Set(this._load<string[]>(':fold', []));
      const saved = LS.get(this.storeKey + ':open');
      this._open = saved ? saved === '1' : this.cfg.open === 'expanded';
    }
    if (this.forceOpen) this._open = true;
    if (this.hass && !this._inited && this._open) this._init();
    if (ch.has('output') && this._inited && this._cols.length) void this._here();
    // the user's stations are read once at the start, also while the drawer is closed: the player uses them
    if (this.hass && !this._stP) this._stP = this._stLoad().then(() => this._stChanged());
    // Liked too: the player's ♡ shows it
    if (this.hass && !this._lkP) this._lkP = this._lk.load().then(() => this._lkChanged(), () => undefined);
    // and the songs kept from the radio: the player's Keep key shows it
    if (this.hass && !this._sgP) this._sgP = this._sg.load().then(() => this._sgChanged(), () => undefined);
  }
  private _openSet = false;
  /** Opens or closes the drawer (also used by the Helm theme's LIBRARY key). */
  toggle() { this._toggle(); }
  private _toggle() {
    this._open = !this._open;
    LS.set(this.storeKey + ':open', this._open ? '1' : '0');
    if (this._open && !this._inited) this._init(); else void this._check();
  }

  // ── helpers ──
  private async _ws<T = any>(msg: Record<string, any>): Promise<T> { return this.hass!.callWS<T>(msg); }
  private async _svc(domain: string, service: string, data: Record<string, any>, target?: Record<string, any>) {
    const msg: Record<string, any> = { type: 'call_service', domain, service, service_data: data, return_response: true };
    if (target) msg.target = target;
    return (await this._ws<any>(msg))?.response;
  }
  /** Folder listings: kept in memory, and in localStorage up to ~1 MB (it is shared with Home Assistant's own data). */
  private _cacheRead(id: string): { t: number; n: BrowseNode } | null {
    const ttl = (this.cfg.cache_hours ?? 12) * 3600e3;
    let e = MEM.get(id);
    if (!e) {
      try { e = JSON.parse(localStorage.getItem(CACHE) || '{}')[id]; if (e) MEM.set(id, e); } catch { e = undefined; }
    }
    return e && Date.now() - e.t < ttl ? e : null;
  }
  private _cachePut(id: string, n: BrowseNode) {
    const slim: BrowseNode = { ...n, children: (n.children || []).slice(0, 2000).map((x) => ({ title: x.title, media_class: x.media_class, media_content_id: x.media_content_id, media_content_type: x.media_content_type, can_play: x.can_play, can_expand: x.can_expand, children_media_class: x.children_media_class, thumbnail: x.thumbnail })) };
    const e = { t: Date.now(), n: slim };
    MEM.set(id, e);
    clearTimeout(this._saveT);
    this._saveT = window.setTimeout(() => {
      try {
        const all = [...MEM.entries()].sort((a, b) => b[1].t - a[1].t);
        const out: Record<string, unknown> = {};
        let size = 2;
        for (const [k, v] of all) { const len = JSON.stringify(v).length + k.length + 4; if (size + len > 1_000_000) break; out[k] = v; size += len; }
        localStorage.setItem(CACHE, JSON.stringify(out));
      } catch { /* storage full or blocked */ }
    }, 1500);
  }
  private _saveT = 0;
  private async _browseMS(id: string, fresh = false): Promise<BrowseNode> {
    if (!fresh) { const c = this._cacheRead(id); if (c) return c.n; }
    const n = await this._ws<BrowseNode>({ type: 'media_source/browse_media', media_content_id: id });
    this._cachePut(id, n);
    return n;
  }
  private async _browseEntity(entity: string, id?: string, type?: string): Promise<BrowseNode> {
    const msg: Record<string, any> = { type: 'media_player/browse_media', entity_id: entity };
    if (id) { msg.media_content_id = id; msg.media_content_type = type || 'music'; }
    return this._ws<BrowseNode>(msg);
  }
  private _audioOnly(n: BrowseNode) {
    if (this.cfg.audio_only === false) return true;
    if (NOT_MUSIC_CLASS.has(n.media_class)) return false;
    if (n.children_media_class && NOT_MUSIC_CLASS.has(n.children_media_class)) return false;
    if (/^(video|image)\//.test(n.media_content_type || '')) return false;
    if (NOT_MUSIC_TYPE.has(String(n.media_content_type || '').toLowerCase())) return false;
    if (/\/livetv(\/|$)/.test(n.media_content_id)) return false;
    return true;
  }
  private _msItem(n: BrowseNode, src: 'ms' | 'pb' = 'ms', entity?: string): Item {
    const t = fixText(n.title) || '(untitled)';
    const m = /^(.*?) - (.*)$/.exec(t);
    const split = (n.media_class === 'track' || n.media_class === 'music') && m && src === 'pb';
    return {
      src, entity, t: split ? m![2] : t, s: split ? m![1] : undefined, ic: CLASS_ICON[n.media_class] || (n.can_expand ? 'mdi:folder' : 'mdi:music-note'),
      img: n.thumbnail ? this._url(n.thumbnail) : undefined, nav: n.can_expand, play: n.can_play || n.can_expand,
      id: n.media_content_id, ctype: n.media_content_type, mclass: n.media_class,
      fmt: n.can_expand ? undefined : fromPath(n.title) || fromPath(n.media_content_id),
    };
  }
  private _url(u: string) { return u.startsWith('/') && this.hass?.hassUrl ? this.hass.hassUrl(u) : u; }
  private _want(key: string) { const s = this.cfg.sources; return !s || s === 'auto' || s.includes(key); }

  /**
   * Finds integrations whose media players expose their own music library through browse_media.
   * One entity per integration is probed; an integration is kept when its root lists something
   * other than apps, TV inputs or Home Assistant's own media sources (which are listed already).
   */
  private async _playerLibraries(msDomains: Set<string>, jh: boolean, old: Item[]): Promise<Item[]> {
    const SKIP = new Set(['music_assistant', 'browser_mod', 'group', 'universal', 'media_extractor']);
    if (jh) SKIP.add('jellyha');
    const byPlatform = new Map<string, string[]>();
    for (const e of Object.values(this.hass!.entities || {})) {
      if (!e.entity_id.startsWith('media_player.') || !e.platform || SKIP.has(e.platform) || msDomains.has(e.platform)) continue;
      const st = this.hass!.states[e.entity_id];
      if (!st || !((Number(st.attributes.supported_features) || 0) & 131072)) continue;   // BROWSE_MEDIA
      if (!this._want(e.platform)) continue;
      const l = byPlatform.get(e.platform) || []; l.push(e.entity_id); byPlatform.set(e.platform, l);
    }
    // a library shared by every player of the integration; device content (presets, queue) is shown under "On this player" instead
    for (const [p, l] of [...byPlatform]) if (!SERVER_LIBS.has(p) && l.length > 1) byPlatform.delete(p);
    const NOT_LIB = new Set(['app', 'channel', 'url', 'game', 'video', 'movie', 'tv_show', 'image']);
    const probe = async (platform: string, ents: string[]): Promise<Item | null> => {
      const from = `p:${platform}`;
      const order = [...ents].sort((a, b) => Number(this.hass!.states[a]?.state === 'unavailable') - Number(this.hass!.states[b]?.state === 'unavailable'));
      for (const ent of order.slice(0, 2)) {
        try {
          const n = await inTime(this._browseEntity(ent), 5000);
          const kids = (n.children || []).filter((c) => !c.media_content_id.startsWith('media-source://') && !NOT_LIB.has(c.media_class) && this._audioOnly(c));
          if (!kids.length) return null;
          return { from, src: 'pb', entity: ent, t: PLATFORM_NAME[platform] || platform.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toLocaleUpperCase('el')), ic: PLATFORM_ICON[platform] || 'mdi:library-shelves', nav: true };
        } catch { /* try the next entity */ }
      }
      return old.find((x) => x.from === from) || null;   // no answer: as it was
    };
    const found = await Promise.all([...byPlatform.entries()].map(([p, e]) => probe(p, e)));
    return found.filter((x): x is Item => !!x).sort((a, b) => a.t.localeCompare(b.t));
  }

  // ── JellyHA (custom Jellyfin integration): folder tree from album paths, signed streams ──
  private _hasJH() { return !!(this.hass as any)?.services?.jellyha?.search; }
  private _jh(d: Record<string, any>) { return this._svc('jellyha', 'search', d); }
  private _jhTrack(x: any): Item {
    return {
      src: 'jh', jk: 'track', id: x.id, t: fixText(x.name).trim() || fixText(String(x.path || '').split('/').pop()), s: fixText(x.artist_name),
      ic: 'mdi:music-note', img: x.image_url ? this._url(x.image_url) : undefined, dur: x.duration_seconds, play: true, url: x.stream_url ? this._url(x.stream_url) : undefined,
      at: Date.now(), albumId: x.album_id || undefined,
      album: fixText(x.album), fmt: fromJellyHA(x) || fromPath(x.path),
    };
  }
  /** Fresh tracks of a JellyHA album: one call per album and minute, however many tracks ask (and none from before a reconnect). */
  private _jhFreshAlbums = new Map<string, { at: number; p: Promise<Map<string, Item>> }>();
  private _jhAlbum(albumId: string): Promise<Map<string, Item>> {
    const e = this._jhFreshAlbums.get(albumId);
    if (e && Date.now() - e.at < 60_000 && e.at >= JH_SINCE) return e.p;
    const p = this._jhTracks(albumId).then((l) => new Map(l.map((x) => [x.id!, x] as [string, Item])));
    p.catch(() => this._jhFreshAlbums.delete(albumId));
    this._jhFreshAlbums.set(albumId, { at: Date.now(), p });
    return p;
  }
  /**
   * Before playing in this browser: swap addresses that are about to run out, or were signed before Home Assistant
   * reconnected, for fresh ones. Nothing is fetched while they are good; otherwise one call per album.
   */
  private async _jhFreshen(list: Item[]) {
    const stale = list.filter((x) => x.src === 'jh' && x.albumId && needsFresh(x.url, x.at, JH_SINCE));
    const albums = [...new Set(stale.map((x) => x.albumId!))];
    const maps = await Promise.all(albums.map((id) => this._jhAlbum(id).catch(() => new Map<string, Item>())));
    const fresh = new Map<string, Item>();
    maps.forEach((m) => m.forEach((v, k) => fresh.set(k, v)));
    for (const x of stale) { const f = fresh.get(x.id!); if (f?.url) { x.url = f.url; x.at = f.at; } }
  }
  /** For the browser player, after a track's address was refused: a fresh address (undefined when there is none). */
  private async _jhRefresh(x: Item): Promise<string | undefined> {
    if (!x.albumId) return undefined;
    const f = (await this._jhAlbum(x.albumId)).get(x.id!);
    if (f?.url) { x.url = f.url; x.at = f.at; }
    return f?.url;
  }
  private async _jhTracks(parentId: string): Promise<Item[]> {
    let off = 0, all: any[] = [];
    for (let i = 0; i < 40; i++) {
      const r = await this._jh({ parent_id: parentId, media_type: 'Audio', limit: 50, offset: off, sort_by: 'SortName', sort_order: 'Ascending' });
      const got = r?.items || []; all = all.concat(got); off += got.length;
      if (got.length < 50) break;
    }
    all.sort((a, b) => ((a.disc_number || 0) - (b.disc_number || 0)) || ((a.track_number || 0) - (b.track_number || 0)) || String(a.path).localeCompare(String(b.path)));
    return all.map((x) => this._jhTrack(x));
  }
  private _jhDir(n: JhNode): Item {
    return { src: 'jh', jk: 'dir', jdir: n, t: n.name, s: n.dirs.length ? `${n.dirs.length} ${this.t('folders').toLowerCase()}` : undefined,
      ic: n.dirs.length ? 'mdi:folder' : 'mdi:folder-music', nav: true, play: !!n.albumId, mclass: 'directory', id: n.albumId };
  }
  private _jhRoot?: JhNode;

  /** The selected output's own content (presets, favourites, queue, its server library), when it has any. */
  private _hereFor?: string;
  private async _here() {
    const o = this.output;
    if (!this._cols.length || !o || this._hereFor === o.id) return;
    this._hereFor = o.id;
    let root = this._cols[0];
    const drop = () => { root.items = root.items.filter((x) => !(x as any).here); };
    if (o.browser || o.ma || !o.entity) { drop(); this._cols = [...this._cols]; return; }
    const st = this.hass!.states[o.entity];
    if (!st || !((Number(st.attributes.supported_features) || 0) & 131072)) { drop(); this._cols = [...this._cols]; return; }
    let ok = false;
    try {
      const n = await this._browseEntity(o.entity);
      ok = (n.children || []).some((c) => !c.media_content_id.startsWith('media-source://') && !['app', 'game', 'url'].includes(c.media_class) && this._audioOnly(c));
    } catch { ok = false; }
    if (this._hereFor !== o.id || !this._cols.length) return;
    root = this._cols[0];   // it may be another one by now
    const before = root.items.length, selItem = root.sel !== undefined ? root.items[root.sel] : undefined;
    const wasHere = !!(selItem as any)?.here;
    drop();
    if (ok) {
      const item = { src: 'pb' as const, entity: o.entity, t: this.outName, ic: 'mdi:speaker', nav: true, here: true };
      root.items.unshift({ kind: 'head', t: this.t('on_this_player'), here: true } as Item, item as Item);
    }
    void before;
    if (wasHere) { root.sel = undefined; this._cols = [root]; }       // the open column belonged to the previous output
    else { root.sel = selItem ? root.items.indexOf(selItem) : undefined; this._cols = [...this._cols]; }
  }
  /** the Jellyfin folder tree being read: callers at the same time share it */
  private _jhP?: Promise<JhNode>;
  private _jhTree(progress: (n: number) => void): Promise<JhNode> {
    if (this._jhRoot) return Promise.resolve(this._jhRoot);
    return (this._jhP ??= this._jhRead(progress).finally(() => { this._jhP = undefined; }));
  }
  private async _jhRead(progress: (n: number) => void): Promise<JhNode> {
    let list: [string, string][] | null = null;
    try { const c = JSON.parse(localStorage.getItem(JH_CACHE) || 'null'); if (c && Date.now() - c.t < (this.cfg.cache_hours ?? 12) * 3600e3) list = c.a; } catch { /* no cache */ }
    if (!list) {
      list = [];
      for (let off = 0, i = 0; i < 400; i++) {
        const r = await this._jh({ media_type: 'MusicAlbum', limit: 50, offset: off, sort_by: 'SortName', sort_order: 'Ascending' });
        const got = r?.items || [];
        got.forEach((x: any) => { const p = x.path || x.filepath; if (p) list!.push([x.id, p]); });
        off += got.length; progress(list.length);
        if (got.length < 50) break;
      }
      // large libraries stay in memory only: localStorage is shared with Home Assistant's own data
      try { const js = JSON.stringify({ t: Date.now(), a: list }); if (js.length < 1_500_000) localStorage.setItem(JH_CACHE, js); else localStorage.removeItem(JH_CACHE); } catch { /* storage full or blocked */ }
    }
    // drop the common prefix (e.g. /mnt/media/music)
    const parts = list.map(([, p]) => p.split('/').filter(Boolean));
    let common = parts.length ? parts[0].slice(0, -1) : [];
    parts.forEach((p) => { let i = 0; while (i < common.length && i < p.length - 1 && common[i] === p[i]) i++; common = common.slice(0, i); });
    const root: JhNode = { name: '/', rel: '', dirs: [], map: new Map() };
    list.forEach(([id, p]) => {
      let n = root;
      const seg = p.split('/').filter(Boolean).slice(common.length);
      seg.forEach((sg, i) => {
        let c = n.map.get(sg);
        if (!c) { c = { name: fixText(sg), rel: (n.rel ? n.rel + ' / ' : '') + fixText(sg), dirs: [], map: new Map() }; n.map.set(sg, c); n.dirs.push(c); }
        n = c;
        if (i === seg.length - 1) n.albumId = id;
      });
    });
    const sortRec = (n: JhNode) => { n.dirs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })); n.dirs.forEach(sortRec); };
    sortRec(root);
    return (this._jhRoot = root);
  }

  /** Music Assistant's config entry; `fresh`: asked again, and the known one stays when there is no answer. */
  private async _maEntryId(fresh = false): Promise<string | null> {
    if (this._maEntry !== undefined && !fresh) return this._maEntry;
    const was = this._maEntry ?? null;
    const ents = Object.values(this.hass!.entities || {}).filter((e) => e.platform === 'music_assistant' && e.entity_id.startsWith('media_player.'));
    this._maBrowse = ents[0]?.entity_id;
    if (!ents.length) return (this._maEntry = null);
    try {
      const r = await this._ws<any[]>({ type: 'config_entries/get', domain: 'music_assistant' });
      this._maEntry = r?.find((e) => e.state === 'loaded')?.entry_id || r?.[0]?.entry_id || null;
    } catch {
      try { const r = await this._ws<any>({ type: 'config/entity_registry/get', entity_id: ents[0].entity_id }); this._maEntry = r?.config_entry_id || was; } catch { this._maEntry = was; }
    }
    return this._maEntry ?? null;
  }

  // ── remembered place, recently played, folded groups ──
  /** Groups of the Sources column the user folded away (by heading). */
  private _fold: Set<string> = new Set();
  private _toggleFold(h: string) {
    const f = new Set(this._fold); if (f.has(h)) f.delete(h); else f.add(h);
    this._fold = f; LS.set(this.storeKey + ':fold', JSON.stringify([...f]));
  }
  private _ser(it?: Item): Saved | null {
    if (!it || it.kind || (it as any).here || it.src === 'rec' || it.src === 'wq' || it.src === 'mq') return null;
    if (it.src === 'jh') {
      if (it.jk === 'dir') {
        const n = it.jdir!;
        // an album folder is kept as the album itself (no folder tree needed to open it again)
        return n.albumId && !n.dirs.length ? { src: 'jh', jk: 'album', id: n.albumId, t: it.t, img: it.img, ic: 'mdi:album', nav: true, play: true }
          : { src: 'jh', jk: 'dir', rel: n.rel, t: it.t, ic: it.ic, nav: true, play: !!n.albumId };
      }
      if (it.jk === 'track') return null;   // stream addresses are signed and expire
      return { src: 'jh', jk: it.jk, id: it.id, t: it.t, img: it.img, ic: it.ic, nav: it.nav, play: it.play };
    }
    const o: Saved = { src: it.src, id: it.id, t: it.t, s: it.s, ctype: it.ctype, entity: it.entity, img: it.img, ic: it.ic, nav: it.nav, play: it.play, mclass: it.mclass, dev: it.dev };
    Object.keys(o).forEach((k) => (o as any)[k] === undefined && delete (o as any)[k]);
    return o;
  }
  private async _revive(v: Saved): Promise<Item | null> {
    if (v.src === 'jh' && v.jk === 'dir') {
      const root = await this._jhTree(() => {}).catch(() => null);
      let n: JhNode | undefined = root || undefined;
      for (const seg of (v.rel || '').split(' / ')) { n = n?.dirs.find((d) => d.name === seg); if (!n) return null; }
      return n ? this._jhDir(n) : null;
    }
    return { ...v } as Item;
  }
  private _same(a: Item, b: Item) {
    if (a.src !== b.src || a.kind || b.kind) return false;
    if (a.src === 'jh' && a.jk === 'dir' && b.jk === 'dir') return a.jdir?.rel === b.jdir?.rel;
    return (a.id ?? a.t) === (b.id ?? b.t) && a.jk === b.jk;
  }
  private _load<T>(k: string, d: T): T { try { const v = LS.get(this.storeKey + k); return v ? JSON.parse(v) : d; } catch { return d; } }
  /** The folders open in the columns, kept so the browser opens there next time (also after a reload). */
  private _savePath() {
    const path: Saved[] = [];
    for (const c of this._cols.slice(1)) { const v = c.loading || c.err ? null : this._ser(c.parent); if (!v) break; path.push(v); }
    LS.set(this.storeKey + ':path', JSON.stringify(path));
  }
  private async _openPath(path: Saved[], gen: number) {
    let opened = 0;
    for (const v of path) {
      const it = await this._revive(v);
      if (!it || gen !== this._initGen || this._acted) break;
      const ci = this._cols.length - 1, col = this._cols[ci];
      const k = col.items.findIndex((x) => this._same(x, it));
      if (k >= 0) col.sel = k;
      await this._push(ci, k >= 0 ? col.items[k] : it);
      const nc = this._cols[this._cols.length - 1];
      if (nc.err) { this._cols = this._cols.slice(0, -1); break; }
      opened++;
    }
    return opened > 0;
  }
  /**
   * Up next. This browser: the whole queue, with play, move up / down and remove. A Music Assistant player:
   * what plays now and next, and how many tracks are queued (Home Assistant gives no more than that), with
   * "Clear the queue" when the player supports it.
   */
  private async _fillQueue(nc: Col) {
    const o = this.output, t = this.t;
    nc.wide = true; nc.clear = undefined;
    if (o?.browser) {
      const q = WebPlayer.queue, i0 = Math.max(0, WebPlayer.idx);
      nc.items = q.slice(i0).map((tr, k) => ({ src: 'wq' as const, qi: i0 + k, t: tr.title || tr.url.split('/').pop() || '—', s: k === 0 ? t('now_playing') : tr.artist, img: tr.art, ic: k === 0 ? 'mdi:play' : 'mdi:music-note', play: true }));
      if (!nc.items.length) nc.items = [{ kind: 'msg', t: t('queue_empty') }];
      return;
    }
    if (!o?.entity || !o.ma) { nc.items = [{ kind: 'msg', t: t('queue_ma_only') }]; return; }
    const r = await this._svc('music_assistant', 'get_queue', {}, { entity_id: o.entity }).catch(() => null);
    const q = r?.[o.entity] || {};
    const row = (x: any, s: string): Item => ({ src: 'mq', t: fixText(x?.name || x?.media_item?.name) || '—', s, img: x?.image || x?.media_item?.image || undefined, ic: 'mdi:music-note', play: false });
    nc.items = [q.current_item && row(q.current_item, t('now_playing')), q.next_item && row(q.next_item, t('up_next'))].filter(Boolean) as Item[];
    const n = Number(q.items) || 0;
    if (n > nc.items.length) nc.items.push({ kind: 'msg', t: t('queue_more', { n: n - nc.items.length }) });
    if (!nc.items.length) nc.items = [{ kind: 'msg', t: t('queue_empty') }];
    else if (((this.hass?.states[o.entity]?.attributes?.supported_features || 0) & 8192)) nc.clear = o.entity;
  }
  /** Refill an open Up next column (after a change, or when the track changes). */
  private _refreshQueue() {
    const ci = this._cols.findIndex((c) => c.parent?.src === 'queue');
    if (ci < 0) return;
    const c = this._cols[ci];
    void this._fillQueue(c).then(() => { this._cols = [...this._cols]; });
  }
  private _qAct(e: Event, f: () => void) { e.stopPropagation(); f(); this._refreshQueue(); }
  /** Recently played: albums, folders, playlists and stations (a track counts as its album or folder). */
  private _remember(it: Item, col?: Col) {
    const track = !it.nav && it.ctype !== 'radio' && !/radio_browser/.test(it.id || '');
    const p = col?.parent;
    const target = track && p && p.nav && p.play ? p : it;
    const v = this._ser(target);
    if (!v) return;
    const list = [v, ...this._load<Saved[]>(':recent', []).filter((x) => recentKey(x) !== recentKey(v))].slice(0, RECENT_MAX);
    LS.set(this.storeKey + ':recent', JSON.stringify(list));
    void this._hist.add(recentKey(v), v).then(() => this._histChanged());
  }
  // ── favourite stations ──
  private _stRow(): Item { return { src: 'st', t: this.t('stations'), ic: 'mdi:radio-tower', nav: true }; }
  private _stList() { return listed(this._st.data, this._maFav); }
  /** The user's stations, and Music Assistant's station favourites (when there is Music Assistant). */
  private async _stLoad() {
    await this._st.load().catch(() => null);
    if (!this._want('music_assistant') || !(await this._maEntryId().catch(() => null))) return;
    const r = await this._lib({ media_type: 'radio', favorite: true, limit: 100, order_by: 'name' }).catch(() => null);
    this._maFav = (r?.items || []).map((x: any) => this._maItem(x)).map((it: Item) => ({ k: stationKey(it), it: this._ser(it)! })).filter((e: SEntry<Saved>) => e.it);
  }
  /** Where a listed station comes from: Music Assistant, Radio Browser, or a speaker's presets. */
  private _stSrc(it: Saved) {
    if (it.src === 'ma') return this.t('ma_library');
    if (it.src === 'ms') return this.t('radio_rb');
    if (it.src === 'pb') return `${this.t('on_this_player')} · ${this.hass?.states[it.entity || '']?.attributes.friendly_name || it.entity}`;
    return undefined;
  }
  private _stFill(c: Col) {
    const l = this._stList();
    c.items = l.length ? l.map((e) => ({ ...(e.it as Item), s: this._stSrc(e.it), img: e.it.img || e.logo })) : [{ kind: 'msg', t: this.t('stations_empty') }];
    void this._stLogos();
  }
  /** Logos for the user's stations that have no picture: looked up one at a time (once each), and kept with the station. */
  private _logoRun = false;
  private async _stLogos() {
    if (this._logoRun) return;
    this._logoRun = true;
    try {
      for (;;) {
        const e = this._st.data.items.find((x) => !x.logo && !(x.it as Saved)?.img && !LOGO_TRIED.has(x.k));
        if (!e) break;
        LOGO_TRIED.add(e.k);
        const f = await findStation(e.it.t, undefined, this._haRadio(), this._countries()).catch(() => null);
        if (f?.logo) { await this._st.logo(e.k, f.logo).catch(() => null); this._stChanged(); }
      }
    } finally { this._logoRun = false; }
  }
  /** A station row: in Stations, or a station of any source (a speaker's presets count as stations). */
  private _isSt(it: Item, c: Col) { return !it.kind && (!!c.st || isStation(it, /preset|radio|station/i.test(c.parent?.t || ''))); }
  private _heart(it: Item) {
    const on = isOn(this._st.data, this._maFav, stationKey(it)), t = this.t;
    return html`<button type="button" class="fv" aria-pressed=${on ? 'true' : 'false'} title=${t('favourite')} aria-label="${t('favourite')} ${it.t}"
      @click=${(e: Event) => { e.stopPropagation(); void this._stSet(it, !on); }}>${on ? '♥' : '♡'}</button>`;
  }
  private async _stSet(it: Item, on: boolean) {
    const v = this._ser(it);
    if (v) await this.setStation(stationKey(it), v, on);
  }
  /** Adds a station to the user's stations (`on`) or removes it (the player's ♡ key too); other cards on the page follow. */
  async setStation(k: string, it: Saved, on: boolean) {
    const ok = await this._st.set(k, it, this._maFav, on).then(() => true, () => false);
    if (!ok) this._say(this.t('not_saved'), false);
    this._stChanged();
    window.dispatchEvent(new CustomEvent('hifi-stations-sync', { detail: this }));
  }
  /** Another card changed the user's stations: read them again. */
  private _onStSync = (e: Event) => { if ((e as CustomEvent).detail !== this) void this._st.load().catch(() => null).then(() => this._stChanged()); };
  /**
   * The station playing, when the card knows it: the one last played from here, or one of the user's stations,
   * whose name is in what the speaker reports (`texts`: title, artist, channel, …).
   */
  stationNow(texts: unknown[]): { k: string; it: Saved; on: boolean } | null {
    const hay = texts.filter(Boolean).map((x) => normStation(String(x))).filter(Boolean);
    const hit = (name: string) => { const n = normStation(name); return !!n && hay.some((h) => h.includes(n)); };
    const l = this._last;
    if (l && this._isSt(l.it, l.col || ({} as Col)) && hit(l.it.t)) {
      const v = this._ser(l.it), k = stationKey(l.it);
      if (v) return { k, it: v, on: isOn(this._st.data, this._maFav, k) };
    }
    const e = this._stList().find((x) => hit(x.it.t));
    return e ? { k: e.k, it: e.it, on: true } : null;
  }
  /** Tells the card the user's stations (names and logos). */
  private _stTell() {
    const list = this._stList().map((e) => ({ t: e.it.t, logo: e.logo || e.it.img }));
    this.dispatchEvent(new CustomEvent('hifi-stations', { detail: { list }, bubbles: true, composed: true }));
  }
  /** The list changed: the Stations row appears in Sources (or goes, unless its column is open), an open Stations column follows. */
  private _stChanged() {
    this._stTell();
    const c0 = this._cols[0];
    if (!c0) return;
    const has = this._stList().length > 0, at = c0.items.findIndex((x) => x.src === 'st');
    let items = c0.items, sel = c0.sel;
    if (has && at < 0) {
      const after = Math.max(c0.items.findIndex((x) => x.src === 'rec'), c0.items.findIndex((x) => x.src === 'queue')) + 1;
      items = [...items]; items.splice(after, 0, this._stRow());
      if (sel !== undefined && sel >= after) sel++;
    } else if (!has && at >= 0 && !this._cols.some((c) => c.st)) {
      items = items.filter((x) => x.src !== 'st');
      if (sel !== undefined && sel > at) sel--;
    }
    const sc = this._cols.find((c) => c.st);
    if (sc) this._stFill(sc);
    this._cols = [{ ...c0, items, sel }, ...this._cols.slice(1)];
  }
  private _histRow(): Item { return { src: 'rec', t: this.t('history'), ic: 'mdi:history', nav: true }; }
  /** A play was added: the History row appears in Sources, and an open History column shows it. */
  private _histChanged() {
    const c0 = this._cols[0];
    if (c0 && this._hist.data.items.length && !c0.items.some((x) => x.src === 'rec')) {
      const items = [...c0.items], at = items.findIndex((x) => x.src === 'queue') + 1;
      items.splice(at, 0, this._histRow());
      this._cols = [{ ...c0, items, sel: c0.sel !== undefined && c0.sel >= at ? c0.sel + 1 : c0.sel }, ...this._cols.slice(1)];
    }
    const hc = this._cols.find((c) => c.hist);
    if (hc) void this._histFill(hc).then(() => { this._cols = [...this._cols]; });
  }
  /** The History column's rows for its view: Recent, This week or This month. */
  private async _histFill(c: Col) {
    const kind = c.hist || 'recent', now = Math.floor(Date.now() / 1000), lang = this.t('lang_code');
    const rows = await Promise.all(view(this._hist.data, kind, now).map(async ({ e, n }) => {
      const it = await this._revive(e.it).catch(() => null);
      if (!it) return null;
      const dated = e.last !== undefined;
      const plays = dated && n ? (n === 1 ? this.t('plays_one') : this.t('plays_many', { n })) : '';
      return { ...it, note: [plays, dated ? ago(e.last!, now, lang) : ''].filter(Boolean).join(' · ') || undefined };
    }));
    const items = rows.filter(Boolean) as Item[];
    c.items = items.length ? items : [{ kind: 'msg', t: this.t('history_empty') }];
  }
  private _histView(c: Col, k: 'recent' | 'week' | 'month') {
    this._hView = k; c.hist = k; c.sel = undefined;
    this._cols = this._cols.slice(0, this._cols.indexOf(c) + 1);
    void this._histFill(c).then(() => { this._cols = [...this._cols]; });
  }
  /** First tap: ask once more (4 s). Second tap: the user's history is emptied and the History row goes. */
  private _histClear() {
    clearTimeout(this._hClearT);
    if (Date.now() >= this._hClear) { this._hClear = Date.now() + 4000; this._hClearT = window.setTimeout(() => this.requestUpdate(), 4050); this.requestUpdate(); return; }
    this._hClear = 0;
    void this._hist.clear().then(() => { const c0 = this._cols[0]; this._cols = [{ ...c0, items: c0.items.filter((x) => x.src !== 'rec'), sel: undefined }]; });
  }

  // ── liked tracks ──
  /**
   * A track row as kept in a list (Liked, a mixtape): a playable track of a folder, Music Assistant, Jellyfin or a
   * speaker's library, or a track in this browser's queue; null for folders, albums, stations and anything else.
   * Artwork is kept as the row has it, as History does.
   */
  private _ref(it: Item): TrackRef | null {
    if (!it || it.kind || it.nav || !it.play) return null;
    if (it.src === 'wq') {
      const tr = WebPlayer.queue[it.qi!], r = tr?.ref;
      if (!r || tr.live) return null;
      return { k: `${r.src}|${r.id}`, src: r.src, id: r.id, t: tr.title || it.t, s: tr.artist, album: tr.album, img: tr.art, dur: tr.dur, albumId: r.albumId };
    }
    if ((it.src !== 'ms' && it.src !== 'ma' && it.src !== 'jh' && it.src !== 'pb') || !it.id || it.ctype === 'radio' || isStation(it)) return null;
    if (it.src === 'jh' && it.jk !== 'track') return null;
    return { k: stationKey(it), src: it.src, id: it.id, t: it.t, s: it.s, album: it.album, img: it.img, dur: it.dur, ctype: it.ctype,
      entity: it.src === 'pb' ? it.entity : undefined, albumId: it.src === 'jh' ? it.albumId : undefined };
  }
  /** A kept track as a row again. */
  private _refItem(r: TrackRef): Item {
    return { src: r.src, id: r.id, t: r.t, s: r.s, album: r.album, img: r.img, dur: r.dur, ctype: r.ctype, entity: r.entity, play: true, ic: 'mdi:music-note', mclass: 'music',
      ...(r.src === 'jh' ? { jk: 'track' as const, albumId: r.albumId } : {}) };
  }
  private _lkRow(): Item { return { src: 'lk', t: this.t('liked'), ic: 'mdi:heart', nav: true }; }
  private _likeBtn(it: Item, r: TrackRef) {
    const on = isLiked(this._lk.data, r.k), t = this.t;
    return html`<button type="button" class="fv lk" aria-pressed=${on ? 'true' : 'false'} title=${t('like')} aria-label="${t('like')} ${it.t}"
      @click=${(e: Event) => { e.stopPropagation(); void this.setLiked(r, !on); }}>${on ? '♥' : '♡'}</button>`;
  }
  /** Adds a track to the user's Liked (`on`) or takes it off (the player's ♡ key too); other cards on the page follow. */
  async setLiked(r: TrackRef, on: boolean) {
    let dropped = false;
    const ok = await this._lk.change((d) => { const x = withLiked(d, r, on, Date.now()); dropped = x.dropped; return x.d; }).then(() => true, () => false);
    if (!ok) { this._say(this.t('not_saved'), false); return; }
    const w = window as any;
    if (dropped && !w.__hifiLikedFull) { w.__hifiLikedFull = true; this._say(this.t('liked_full'), true); }
    this._lkChanged();
    window.dispatchEvent(new CustomEvent('hifi-liked-sync', { detail: this }));
  }
  /** Another card changed the user's Liked: read it again. */
  private _onLkSync = (e: Event) => { if ((e as CustomEvent).detail !== this) void this._lk.load().catch(() => null).then(() => this._lkChanged()); };
  private _lkFill(c: Col) {
    const l = this._lk.data.items;
    c.items = l.length ? l.map((r) => this._refItem(r)) : [{ kind: 'msg', t: this.t('liked_empty') }];
    c.playAll = l.length ? c.parent : undefined;
  }
  /** Liked changed: its row appears in Sources after Stations (or goes, unless its column is open); an open Liked column follows. */
  private _lkChanged() {
    this._listChanged(this._lkRow(), this._lk.data.items.length > 0, ['queue', 'rec', 'st'], this._cols.find((c) => c.lk), (c) => this._lkFill(c));
  }
  /** A list of the user's changed: its row in Sources comes after the rows `after`, or goes (unless `open`, its column, is there). */
  private _listChanged(row: Item, has: boolean, after: Item['src'][], open: Col | undefined, fill: (c: Col) => void) {
    const c0 = this._cols[0];
    if (c0) {
      const at = c0.items.findIndex((x) => x.src === row.src);
      let items = c0.items, sel = c0.sel;
      if (has && at < 0) {
        const to = Math.max(...after.map((s) => c0.items.findIndex((x) => x.src === s))) + 1;
        items = [...items]; items.splice(to, 0, row);
        if (sel !== undefined && sel >= to) sel++;
      } else if (!has && at >= 0 && !open) {
        items = items.filter((x) => x.src !== row.src);
        if (sel !== undefined && sel > at) sel--;
      }
      if (open) fill(open);
      this._cols = [{ ...c0, items, sel }, ...this._cols.slice(1)];
    }
    this.dispatchEvent(new CustomEvent('hifi-refresh', { bubbles: true, composed: true }));
  }

  // ── heard on the radio ──
  private _sgRow(): Item { return { src: 'sg', t: this.t('heard'), ic: 'mdi:radio-tower', nav: true }; }
  songKept(k: string) { return isKept(this._sg.data, k); }
  /** Keeps the song a station is playing, or takes it off (the player's Keep key, ✕ in the list); other cards on the page follow. */
  async setSong(x: Omit<Song, 'at'>, on: boolean) {
    let dropped = false;
    const ok = await this._sg.change((d) => { const n = withSong(d, { ...x, at: Date.now() }, on, Date.now()); dropped = n.dropped; return n.d; }).then(() => true, () => false);
    if (!ok) { this._say(this.t('not_saved'), false); return; }
    if (on) this._say(this.t(dropped ? 'heard_full' : 'added_to', { name: this.t('heard') }), true);
    this._sgChanged();
    window.dispatchEvent(new CustomEvent('hifi-songs-sync', { detail: this }));
  }
  private _onSgSync = (e: Event) => { if ((e as CustomEvent).detail !== this) void this._sg.load().catch(() => null).then(() => this._sgChanged()); };
  private _sgChanged() { this._listChanged(this._sgRow(), this._sg.data.items.length > 0, ['queue', 'rec', 'st', 'lk'], this._cols.find((c) => c.sg), (c) => this._sgFill(c)); }
  private _sgFill(c: Col) {
    const open = c.sel === undefined ? undefined : c.items[c.sel]?.id;
    const l = this._sg.data.items, now = Date.now(), lang = this.t('lang_code');
    const when = (at: number) => ago(at / 1000, now / 1000, lang) + (now - at < 1728e5 ? ` ${new Date(at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}` : '');
    c.items = l.length ? l.map((x) => ({ src: 'sq' as const, id: x.k, t: x.t, s: [x.s, x.st].filter(Boolean).join(' · ') || undefined, note: x.at ? when(x.at) : undefined, ic: 'mdi:music-note', nav: true }))
      : [{ kind: 'msg', t: this.t('heard_empty') }];
    const at = open === undefined ? -1 : c.items.findIndex((x) => x.id === open);
    c.sel = at < 0 ? undefined : at;
  }
  /** Find: the tracks that match a kept song; the user picks. */
  private async _findSong(nc: Col, it: Item) {
    const x = this._sg.data.items.find((y) => y.k === it.id) || { t: it.t };
    nc.wide = true; nc.solo = true;
    await this._searchInto(nc, songQuery(x), true);
    if (!nc.items.length) nc.items = [{ kind: 'msg', t: this.t('song_not_found') }];
  }
  /**
   * The track playing, when the card knows it: on This browser the queue's track; on a speaker a track of the list it
   * was last played from, or of Liked, that the speaker reports.
   */
  trackNow(): { k: string; it: TrackRef; on: boolean } | null {
    const o = this.output;
    if (!o) return null;
    let r: TrackRef | null = null;
    if (o.browser) {
      const i = WebPlayer.idx;
      if (i >= 0) r = this._ref({ src: 'wq', qi: i, t: '', play: true });
    } else {
      const l = this._last, cands = [...(l?.col?.items || []), ...(l ? [l.it] : []), ...this._lk.data.items.map((x) => this._refItem(x))];
      const hit = cands.find((x) => this._isNow(x) && this._ref(x));
      r = hit ? this._ref(hit) : null;
    }
    return r ? { k: r.k, it: r, on: isLiked(this._lk.data, r.k) } : null;
  }

  // ── mixtapes ──
  private _tpRow(): Item { return { src: 'tp', t: this.t('my_mixtapes'), ic: 'mdi:cassette', nav: true }; }
  /** A mixtape as a row of My mixtapes: name, tracks and time, the first track's artwork. */
  private _tapeItem(x: Tape): Item {
    const secs = x.items.reduce((n, r) => n + (r.dur || 0), 0);
    return { src: 'tp', id: x.id, t: x.name, s: [this.t('tracks_n', { n: x.items.length }), secs ? fmt(secs) : ''].filter(Boolean).join(' · '),
      img: x.items.find((r) => r.img)?.img, ic: 'mdi:cassette', nav: true, play: x.items.length > 0 };
  }
  private _tapeOf(id?: string) { return this._tp.data.tapes.find((x) => x.id === id); }
  private _tpFill(c: Col) {
    if (c.tapes) {
      const l = this._tp.data.tapes;
      c.items = l.length ? l.map((x) => this._tapeItem(x)) : [{ kind: 'msg', t: this.t('mixtapes_empty') }];
      return;
    }
    const x = this._tapeOf(c.tape);
    if (!x) return;
    c.title = x.name;
    c.items = x.items.length ? x.items.map((r) => this._refItem(r)) : [{ kind: 'msg', t: this.t('nothing_here') }];
    c.playAll = x.items.length ? { ...this._tapeItem(x) } : undefined;
  }
  /** The mixtapes changed: open mixtape columns follow; a deleted mixtape's column closes. */
  private _tpChanged() {
    const gone = this._cols.findIndex((c) => c.tape && !this._tapeOf(c.tape));
    const cols = gone > 0 ? this._cols.slice(0, gone) : this._cols;
    cols.forEach((c) => { if (c.tapes || c.tape) this._tpFill(c); });
    this._cols = [...cols];
    // the deck shows the playing mixtape: its name and paper follow
    for (const x of this._tp.data.tapes) {
      runChanged(x.id, x);
      for (const q of WebPlayer.queue) if (q.tape?.id === x.id) q.tape = { ...q.tape, name: x.name, paper: x.paper };
    }
    this.dispatchEvent(new CustomEvent('hifi-refresh'));
  }
  private _onTpSync = (e: Event) => { if ((e as CustomEvent).detail !== this) void this._tp.load().catch(() => null).then(() => this._tpChanged()); };
  /** One change to the mixtapes; other cards on the page follow. */
  private async _tpDo(f: (d: Tapes) => Tapes): Promise<boolean> {
    const ok = await this._tp.change(f).then(() => true, () => false);
    if (!ok) { this._say(this.t('not_saved'), false); return false; }
    this._tpChanged();
    window.dispatchEvent(new CustomEvent('hifi-tapes-sync', { detail: this }));
    return true;
  }
  /** Opens the name field in column `ci`, and puts the cursor in it. */
  private _askName(n: NonNullable<HifiLibrary['_naming']>) {
    this._menu = undefined;
    this._naming = n;
    void this.updateComplete.then(() => (this.renderRoot.querySelector('.nm input') as HTMLInputElement | null)?.focus());
  }
  /** The name field was answered (null: cancelled). */
  private async _nameDone(v: string | null) {
    const n = this._naming;
    this._naming = undefined;
    if (!n || v === null) return;
    const name = tapeName(v, Date.now(), this.t('lang_code'));
    if (n.kind === 'rename') { await this._tpDo((d) => renameTape(d, n.id!, name, Date.now())); return; }
    let id: string | null = null;
    await this._tp.load().catch(() => null);
    if (!(await this._tpDo((d) => { const r = newTape(d, name, n.refs || [], Date.now()); id = r.id; return r.d; }))) return;
    this._say(id ? this.t('added_to', { name }) : this.t('mixtapes_full'), !!id);
  }
  private async _openMenu(ci: number, r: TrackRef, title: string) {
    await this._tp.load().catch(() => null);
    this._naming = undefined;
    this._menu = { ci, r, title };
  }
  private async _addTo(id: string, r: TrackRef) {
    this._menu = undefined;
    let ok = false;
    if (!(await this._tpDo((d) => { const x = addToTape(d, id, [r], Date.now()); ok = x.ok; return x.d; }))) return;
    this._say(ok ? this.t('added_to', { name: this._tapeOf(id)?.name || '' }) : this.t('mixtapes_full'), ok);
  }
  /** First tap: ask once more (4 s). Second tap: the mixtape is deleted. */
  private _tapeDelete(id: string) {
    clearTimeout(this._tDelT);
    if (this._tDel.id !== id || Date.now() >= this._tDel.until) {
      this._tDel = { id, until: Date.now() + 4000 };
      this._tDelT = window.setTimeout(() => this.requestUpdate(), 4050);
      this.requestUpdate();
      return;
    }
    this._tDel = { id: '', until: 0 };
    runChanged(id, null);
    void this._tpDo((d) => deleteTape(d, id, Date.now()));
  }
  /** Plays the other side of a mixtape from its first song (the deck's Flip key). */
  async flipTape(id: string, side: 'A' | 'B') {
    if (!this._tapeOf(id)) await this._tp.load().catch(() => null);
    const x = this._tapeOf(id);
    if (x) await this._playList(x.items, undefined, side === 'B' ? sideB(x.items) : 0, x.name, x);
  }
  /** The cover of an open mixtape (Cassette Deck): the name, the songs of each side, and the paper to choose. */
  private _cover(c: Col) {
    const x = this.theme === 'cassette' ? this._tapeOf(c.tape) : undefined, t = this.t;
    if (!x?.items.length) return nothing;
    const b = sideB(x.items), at = x.paper || 'cream', show = 6;
    const side = (s: 'A' | 'B', l: TrackRef[], from: number) => {
      const secs = l.every((r) => r.dur) ? l.reduce((n, r) => n + r.dur!, 0) : 0;
      return html`<div><b>${s}</b> ${secs ? fmt(secs) : nothing}${l.slice(0, show).map((r, i) => html`<span>${from + i + 1} ${coverTitle(r.t)}</span>`)}${l.length > show ? html`<span>+${l.length - show}</span>` : nothing}</div>`;
    };
    return html`<div class="jc" style="background:${PAPERS[at][0]};border-color:${PAPERS[at][1]}"><div class="jn">${x.name}</div>
      <div class="js">${side('A', x.items.slice(0, b), 0)}${b < x.items.length ? side('B', x.items.slice(b), b) : nothing}</div>
      <div class="jp" role="radiogroup" aria-label=${t('paper')} @keydown=${(e: Event) => e.stopPropagation()}>${(Object.keys(PAPERS) as Paper[]).map((p) => html`<input type="radio" name="jp" aria-label=${t(`paper_${p}`)} title=${t(`paper_${p}`)}
        style="background:${PAPERS[p][0]};border-color:${PAPERS[p][1]}" .checked=${p === at} @change=${() => { void this._tpDo((d) => setPaper(d, x.id, p, Date.now())); }}>`)}</div></div>`;
  }
  /** This browser's queue as tracks for a mixtape. */
  private _queueRefs(): TrackRef[] {
    return WebPlayer.queue.map((_, i) => this._ref({ src: 'wq', qi: i, t: '', play: true })).filter((r): r is TrackRef => !!r);
  }
  /** The name field, the add-to-mixtape list, and the keys in a column's head. */
  private _nameField(ci: number) {
    const n = this._naming, t = this.t;
    if (!n || n.ci !== ci) return nothing;
    const done = (e: Event) => { void this._nameDone(((e.target as HTMLElement).closest('.nm')!.querySelector('input') as HTMLInputElement).value); };
    return html`<span class="nm"><input type="text" maxlength="60" .value=${n.v || ''} aria-label=${t('mixtape_name')} placeholder=${t('mixtape_name')}
      @keydown=${(e: KeyboardEvent) => { e.stopPropagation(); if (e.key === 'Enter') done(e); else if (e.key === 'Escape') void this._nameDone(null); }}>
      <button type="button" class="pa" @click=${done}>${t('save').toLocaleUpperCase('el')}</button>
      <button type="button" class="pa" @click=${() => { void this._nameDone(null); }}>${t('cancel').toLocaleUpperCase('el')}</button></span>`;
  }
  private _menuList(ci: number) {
    const m = this._menu, t = this.t;
    if (!m || m.ci !== ci) return nothing;
    return html`<div class="mn" role="menu" aria-label="${t('add_mixtape')} ${m.title}">
      <div class="mt">${t('add_mixtape')} · ${m.title}</div>
      ${this._tp.data.tapes.map((x) => html`<button type="button" role="menuitem" @click=${() => { void this._addTo(x.id, m.r); }}>${x.name}</button>`)}
      <button type="button" role="menuitem" @click=${() => this._askName({ ci, kind: 'new', refs: [m.r] })}>${t('new_mixtape')}</button>
      <button type="button" class="mx" aria-label=${t('close')} @click=${() => { this._menu = undefined; }}>✕</button>
    </div>`;
  }
  private _tapeKeys(c: Col, ci: number) {
    const t = this.t;
    if (c.tape) {
      const x = this._tapeOf(c.tape), asking = this._tDel.id === c.tape && Date.now() < this._tDel.until;
      return html`<button type="button" class="pa" @click=${() => this._askName({ ci, kind: 'rename', id: c.tape, v: x?.name })}>${t('rename').toLocaleUpperCase('el')}</button>
        <button type="button" class="pa" @click=${() => this._tapeDelete(c.tape!)}>${(asking ? t('delete_mixtape_confirm') : t('delete_mixtape')).toLocaleUpperCase('el')}</button>`;
    }
    if (c.parent?.src === 'queue' && this.output?.browser && this._queueRefs().length) {
      return html`<button type="button" class="pa" @click=${() => this._askName({ ci, kind: 'new', refs: this._queueRefs() })}>${t('save_mixtape').toLocaleUpperCase('el')}</button>`;
    }
    return nothing;
  }

  // ── root column ──
  private _acted = false;
  private _pathReady = false;
  private _hasRB = false;
  private _initGen = 0;
  private async _init() {
    this._inited = true; this._ready = false;
    const gen = ++this._initGen, up = this._haUp();
    try { await this._build(gen); } finally {
      if (gen === this._initGen) { this._ready = true; this._checked = up ? MEM.get('media-source://')?.t ?? Date.now() : 0; void this._check(); }
    }
  }
  private async _build(gen: number) {
    this._acted = false;
    // coming back to the page: show the columns the browser had, while the sources are found again
    const back = (NAV.get(this.storeKey) || []).filter((c) => !c.loading);
    if (back.length > 1) { this._cols = back; this._acted = true; }
    const items: Item[] = [];
    items.push({ src: 'queue', t: this.t('up_next'), ic: 'mdi:playlist-play', nav: true });
    // History: the user's (the old Recently played list of this browser moves into it once)
    const hist = await this._hist.seedFrom(this._load<Saved[]>(':recent', []).map((v) => ({ k: recentKey(v), it: v }))).catch(() => this._hist.data);
    if (gen !== this._initGen) return;
    if (hist.items.length) items.push(this._histRow());
    this._stP ??= this._stLoad().then(() => this._stChanged());
    if (this._stList().length) items.push(this._stRow());
    this._lkP ??= this._lk.load().then(() => this._lkChanged(), () => undefined);
    if (this._lk.data.items.length) items.push(this._lkRow());
    if (this._sg.data.items.length) items.push(this._sgRow());
    this._tpP ??= this._tp.load().then(() => this._tpChanged(), () => undefined);
    items.push(this._tpRow());
    const pins = (this.cfg.folders || []).filter((f) => f?.path);
    if (pins.length) {
      items.push({ kind: 'head', t: this.t('pinned') });
      pins.forEach((p) => items.push({ src: 'ms', id: p.path, t: p.name || p.path.split('/').pop() || p.path, ic: 'mdi:folder-star', nav: true, play: true, mclass: 'directory' }));
    }
    if (!this._acted) this._cols = [{ title: this.t('sources'), items: [...items, { kind: 'msg', t: this.t('loading') }] }];
    const got = await this._collect();
    items.push(...got.items);
    let startItem = got.startItem;
    const jhTree = got.jhTree;
    // only open a start folder that has something in it; otherwise Jellyfin folders
    if (startItem) { try { const n = await this._browseMS(startItem.id!); if (!(n.children || []).some((x) => this._audioOnly(x))) startItem = undefined; } catch { startItem = undefined; } }
    if (!startItem && jhTree) startItem = jhTree;
    if (!items.length) items.push({ kind: 'msg', t: this.t('nothing_here') });
    if (gen !== this._initGen) return;
    // the user may already have opened a pinned folder or searched while sources were being found: keep that
    if (this._acted && this._cols.length > 1) { this._pathReady = true; const sel = this._cols[0].sel, same = sel !== undefined && this._cols[0].items[sel]?.t === items[sel]?.t; this._cols = [{ ...this._cols[0], items, sel: same ? sel : undefined }, ...this._cols.slice(1)]; this._hereFor = undefined; void this._here(); this._stChanged(); this._lkChanged(); this._sgChanged(); return; }
    this._cols = [{ title: this.t('sources'), items }];
    this._hereFor = undefined; void this._here();
    this._stChanged();   // the stations may have been read meanwhile
    this._lkChanged();
    this._sgChanged();
    if (this._acted) { this._pathReady = true; return; }
    // where the browser was last time (also after a reload), otherwise the start folder
    const path = this._load<Saved[]>(':path', []);
    if (path.length && await this._openPath(path, gen)) { this._pathReady = true; return; }
    this._pathReady = true;
    const start = this.cfg.start;
    if (start) { const it: Item = { src: 'ms', id: start, t: start.split('/').pop() || start, nav: true, play: true, mclass: 'directory' }; await this._push(0, it); }
    else if (startItem) { this._cols[0].sel = items.indexOf(startItem); await this._push(0, startItem); }
  }

  /**
   * The rows of Sources that Home Assistant decides, from Folders down. `fresh`: everything is asked again, not taken
   * from the cache; a part that doesn't answer keeps its rows of `old`.
   */
  private async _collect(fresh = false, old: Item[] = []) {
    const items: Item[] = [], kept = (from: string) => old.filter((x) => x.from === from);
    const put = (from: string, ...l: Item[]) => { l.forEach((x) => { x.from = from; }); items.push(...l); };
    const ask = (id: string) => (fresh ? inTime(this._browseMS(id, true), 10e3) : this._browseMS(id));
    let root: BrowseNode | null = null;
    try { root = await ask('media-source://'); } catch { root = null; }
    // every top-level source has media_class "app": filter by source id only
    const kids = (root?.children || []).filter((n) => !NOT_MUSIC_SOURCE.test(n.media_content_id));
    // Local media: list its folders directly
    const local = kids.find((n) => SOURCE_KEYS.folders.test(n.media_content_id));
    let startItem: Item | undefined;
    if (!root) items.push(...kept('folders'));
    else if (local && this._want('folders')) {
      try {
        const ln = await ask(local.media_content_id);
        let dirs = (ln.children || []).filter((n) => this._audioOnly(n));
        // a single media dir: show what is inside it
        if (dirs.length === 1 && dirs[0].can_expand) { const inner = await ask(dirs[0].media_content_id); dirs = (inner.children || []).filter((n) => this._audioOnly(n)); }
        if (dirs.length) {
          put('folders', { kind: 'head', t: this.t('folders') });
          dirs.forEach((n) => { const it = this._msItem(n); put('folders', it); if (!startItem && START_NAMES.test(it.t)) startItem = it; });
        }
      } catch { items.push(...kept('folders')); /* no local media */ }
    }
    // Music Assistant library
    if (this._want('music_assistant') && await this._maEntryId(fresh)) {
      put('ma', { kind: 'head', t: this.t('ma_library') });
      ([['fav', 'mdi:heart', 'favourites'], ['recent', 'mdi:new-box', 'recent'], ['artist', 'mdi:account-music', 'artists'], ['album', 'mdi:album', 'albums'],
        ['playlist', 'mdi:playlist-music', 'playlists'], ['radio', 'mdi:radio', 'radio_ma']] as const)
        .forEach(([k, ic, l]) => put('ma', { src: 'sec', id: k, t: this.t(l), ic, nav: true }));
    }
    // Other libraries (Jellyfin, DLNA servers, Radio Browser, Plex, …)
    const others = kids.filter((n) => !SOURCE_KEYS.folders.test(n.media_content_id)).filter((n) => {
      const k = Object.entries(SOURCE_KEYS).find(([, re]) => re.test(n.media_content_id))?.[0];
      const dom = n.media_content_id.replace('media-source://', '').split('/')[0];
      return (k && this._want(k)) || this._want(dom) || (this.cfg.sources !== 'auto' && !!this.cfg.sources?.includes(n.media_content_id));
    });
    const jhOn = this._want('jellyfin') && this._hasJH();
    const msDomains = new Set([...others.map((n) => n.media_content_id), ...(root ? [] : kept('ms').map((x) => x.id!))].map((id) => id.replace('media-source://', '').split('/')[0]));
    if (root || !fresh) this._hasRB = kids.some((n) => SOURCE_KEYS.radio.test(n.media_content_id));
    const jh = jhOn;
    // JellyHA's own media source duplicates "Jellyfin · Folders": leave it out when the folders are there
    if (jh) others.splice(0, others.length, ...others.filter((n) => !/^media-source:\/\/jellyha(\/|$)/.test(n.media_content_id)));
    // libraries reached through an integration's players (Plex, Sonos, Kodi, Squeezebox, Emby, Spotify, Roon, …)
    const players = await this._playerLibraries(msDomains, jh, old);
    const ms = root ? others.map((n): Item => { const rb = n.media_content_id.includes('radio_browser'); return { ...this._msItem(n), ...(rb ? { t: this.t('radio_rb') } : {}), ic: rb ? 'mdi:radio' : 'mdi:bookshelf', play: false }; }) : kept('ms');
    let jhTree: Item | undefined;
    if (ms.length || players.length || jh) {
      put('lib', { kind: 'head', t: this.t('library') });
      if (jh) {
        jhTree = { src: 'jh', jk: 'tree', t: 'Jellyfin · ' + this.t('folders'), ic: 'mdi:folder-music', nav: true };
        put('jh', jhTree, { src: 'jh', jk: 'playlists', t: 'Jellyfin · ' + this.t('playlists'), ic: 'mdi:playlist-music', nav: true });
      }
      put('ms', ...ms);
      items.push(...players);
    }
    return { items, startItem, jhTree };
  }

  // ── keeping Sources up to date ──
  /** the first list is there; when Home Assistant was last asked for it; a check is running */
  private _ready = false;
  private _checked = 0;
  private _checking = false;
  private _tick?: number;
  private _onSeen = () => { void this._check(); };
  /** Home Assistant is connected and has finished starting. */
  private _haUp() { const h = this.hass as any; return h.connected !== false && (!h.config?.state || h.config.state === 'RUNNING'); }
  /**
   * Asks Home Assistant for the sources again, while the library can be seen: when the last time is more than 5 minutes
   * ago, or when the timer says so (`due`). Sets the timer for the next time (`library.refresh_minutes`).
   */
  private async _check(due = false) {
    clearTimeout(this._tick);
    if (!this._ready || this._checking || !this._open || !this.isConnected || document.visibilityState === 'hidden') return;
    if (!due && Date.now() - this._checked <= STALE) {
      const m = refreshMinutes(this.cfg.refresh_minutes);
      if (m) this._tick = window.setTimeout(() => void this._check(true), Math.max(1000, this._checked + m * 60e3 - Date.now()));
      return;
    }
    // Home Assistant is starting or can't be reached: its sources would seem to be gone. Later
    if (!this._haUp()) { this._tick = window.setTimeout(() => void this._check(), 60e3); return; }
    const gen = this._initGen;
    this._checking = true;
    try {
      const got = await this._collect(true, (this._cols[0]?.items || []).filter((x) => x.from));
      if (gen === this._initGen) this._update(got.items);
    } catch { /* as it was */ } finally {
      this._checking = false;
      if (gen === this._initGen) this._checked = Date.now();
      void this._check();
    }
  }
  /** Puts the sources found into the first column. What the user has open, selected or in view stays where it is. */
  private _update(next: Item[]) {
    const c0 = this._cols[0];
    if (!c0) return;
    const { rows, changed } = mergeRows(c0.items.filter((x) => x.from), next);
    if (!changed) return;
    const was = c0.items, sel = c0.sel === undefined ? undefined : was[c0.sel];
    const row = (x?: Item) => (x ? this.renderRoot.querySelector<HTMLElement>(`[data-c="0"][data-r="${this._cols[0].items.indexOf(x)}"]`) : null);
    const active = (this.renderRoot as ShadowRoot).activeElement?.closest<HTMLElement>('[data-c="0"][data-r]');
    const focus = active ? was[+active.dataset.r!] : undefined;
    c0.items = [...was.filter((x) => !x.from), ...rows];
    // the row that must not move: the focused, the selected, else the first one in view
    const box = this.renderRoot.querySelector('[data-c="0"]')?.closest<HTMLElement>('.rows');
    const top = (e: HTMLElement) => e.getBoundingClientRect().top - box!.getBoundingClientRect().top;
    const seen = box ? [...box.querySelectorAll<HTMLElement>('[data-r]')].filter((e) => top(e) + e.offsetHeight > 0 && top(e) < box.clientHeight).map((e) => ({ x: was[+e.dataset.r!], y: top(e) })).filter(({ x }) => c0.items.includes(x)) : [];
    const hold = seen.find(({ x }) => x === focus) || seen.find(({ x }) => x === sel) || seen[0];
    const at = sel ? c0.items.indexOf(sel) : -1;
    c0.sel = at < 0 ? undefined : at;
    this._cols = [...this._cols];
    void this.updateComplete.then(() => {
      const h = row(hold?.x);
      if (h && box) box.scrollTop += top(h) - hold!.y;
      if (focus) row(focus)?.focus({ preventScroll: true });
    });
  }

  // ── columns ──
  private async _openRow(ci: number, ri: number) {
    const col = this._cols[ci], it = col.items[ri];
    if (!it || it.kind) return;
    this._acted = true;
    col.sel = ri;
    if (!it.nav) { this._cols = this._cols.slice(0, ci + 1); if (it.play) void this._play(it, undefined, col); return; }
    await this._push(ci, it);
  }
  private async _push(ci: number, it: Item) {
    const nc: Col = { title: it.t, items: [], loading: true, parent: it };
    this._cols = [...this._cols.slice(0, ci + 1), nc];
    this._scrollEnd();
    try { await this._fill(nc, it); } catch (e: any) { nc.err = String(e?.message || e); }
    nc.loading = false;
    this._cols = [...this._cols];
    this._scrollEnd();
  }
  private async _fill(nc: Col, it: Item) {
    if (it.src === 'ms') {
      const cached = this._cacheRead(it.id!);
      const apply = (n: BrowseNode) => {
        const kids = (n.children || []).filter((x) => this._audioOnly(x));
        nc.items = kids.map((x) => this._msItem(x));
        const files = kids.some((x) => x.can_play && !x.can_expand);
        nc.wide = files; nc.playAll = files ? it : undefined;
      };
      apply(cached ? cached.n : await this._browseMS(it.id!));
      // refresh in the background when the cached copy is older than half its life
      if (cached && Date.now() - cached.t > (this.cfg.cache_hours ?? 12) * 1800e3) {
        void this._browseMS(it.id!, true).then((f) => {
          if (!this._cols.includes(nc)) return;
          const before = JSON.stringify(nc.items.map((x) => x.id));
          apply(f);
          if (JSON.stringify(nc.items.map((x) => x.id)) !== before) { nc.sel = undefined; this._cols = this._cols.slice(0, this._cols.indexOf(nc) + 1); }
        }).catch(() => {});
      }
    } else if (it.src === 'pb') {
      const n = await this._browseEntity(it.entity!, it.id, it.ctype);
      // the media sources a player lists at its root are already in the drawer
      const kids = (n.children || []).filter((x) => this._audioOnly(x) && !(it.id === undefined && x.media_content_id.startsWith('media-source://')) && !['app', 'game'].includes(x.media_class));
      const dev = !!((it as any).here || it.dev);
      nc.items = kids.map((x) => ({ ...this._msItem(x, 'pb', it.entity), ...(dev ? { dev: true } : {}) }));
      if (kids.some((x) => x.can_play && !x.can_expand)) { nc.wide = true; nc.playAll = it.id ? it : undefined; }
    } else if (it.src === 'queue') {
      await this._fillQueue(nc);
    } else if (it.src === 'st') {
      nc.st = true; nc.solo = true; nc.wide = true;
      this._stFill(nc);
    } else if (it.src === 'lk') {
      nc.lk = true; nc.wide = true;
      await this._lk.load().catch(() => null);
      this._lkFill(nc);
    } else if (it.src === 'sg') {
      nc.sg = true; nc.wide = true;
      await this._sg.load().catch(() => null);
      this._sgFill(nc);
    } else if (it.src === 'sq') {
      await this._findSong(nc, it);
    } else if (it.src === 'tp') {
      nc.wide = true;
      if (it.id) nc.tape = it.id; else nc.tapes = true;
      await this._tp.load().catch(() => null);
      this._tpFill(nc);
    } else if (it.src === 'rec') {
      nc.hist = this._hView; nc.solo = true; nc.wide = true;
      await this._hist.load().catch(() => null);
      await this._histFill(nc);
    } else if (it.src === 'sec') {
      const k = it.id!;
      if (k === 'fav') {
        const kinds = ['playlist', 'album', 'artist', 'radio', 'track'];
        const rs = await Promise.all(kinds.map((m) => this._lib({ media_type: m, favorite: true, limit: 50, order_by: 'name' }).catch(() => null)));
        nc.items = rs.flatMap((r) => (r?.items || []).map((x: any) => this._maItem(x)));
      } else if (k === 'recent') {
        const r = await this._lib({ media_type: 'album', limit: 100, order_by: 'timestamp_added_desc' }).catch(() => this._lib({ media_type: 'album', limit: 100 }));
        nc.items = (r?.items || []).map((x: any) => this._maItem(x));
      } else {
        nc.paged = { media_type: k, offset: 0, size: 200 };
        await this._page(nc);
      }
    } else if (it.src === 'jh') {
      if (it.jk === 'tree') {
        const root = await this._jhTree((n) => { nc.items = [{ kind: 'msg', t: `${this.t('loading')} ${n}` }]; this._cols = [...this._cols]; });
        nc.items = root.dirs.map((d) => this._jhDir(d));
      } else if (it.jk === 'dir') {
        const n = it.jdir!;
        nc.items = n.dirs.map((d) => this._jhDir(d));
        if (n.albumId) { nc.wide = true; nc.playAll = { ...it, jk: 'album' }; nc.items = nc.items.concat(await this._jhTracks(n.albumId)); }
      } else if (it.jk === 'playlists') {
        const r = await this._svc('jellyha', 'get_playlists', { limit: 500 });
        nc.items = (r?.playlists || []).map((x: any) => ({ src: 'jh' as const, jk: 'playlist' as const, id: x.id, t: fixText(x.name), ic: 'mdi:playlist-music',
          img: x.image_url ? this._url(x.image_url) : undefined, nav: true, play: true }));
      } else if (it.jk === 'playlist' || it.jk === 'album') {
        nc.items = await this._jhTracks(it.id!); nc.wide = true; nc.playAll = it;
      }
    } else if (it.src === 'ma') {
      const ent = this._maBrowse || (this.output?.ma ? this.output.entity : undefined);
      if (!ent) throw new Error('No Music Assistant player');
      const n = await this._browseEntity(ent, it.id, it.ctype);
      nc.items = (n.children || []).map((x) => ({ ...this._msItem(x, 'pb', ent), src: 'ma' as const, id: x.media_content_id, ctype: x.media_class === 'music' ? 'track' : x.media_class }));
      if (['album', 'playlist', 'artist'].includes(it.ctype || '')) { nc.wide = it.ctype !== 'artist'; nc.playAll = it; }
    }
  }
  private _lib(d: Record<string, any>) { return this._svc('music_assistant', 'get_library', { config_entry_id: this._maEntry, ...d }); }
  private async _page(nc: Col) {
    const p = nc.paged!;
    const r = await this._lib({ media_type: p.media_type, limit: p.size, offset: p.offset, order_by: 'name' });
    const got = (r?.items || []).map((x: any) => this._maItem(x));
    nc.items = nc.items.concat(got); p.offset += got.length; p.more = got.length === p.size;
  }
  private _maItem(x: any): Item {
    const t = x.media_type || 'track';
    const artists = (x.artists || []).map((a: any) => fixText(a.name)).filter(Boolean).slice(0, 2).join(', ');
    return {
      src: 'ma', t: fixText(x.name) || '(untitled)', s: t === 'track' ? [artists, fixText(x.album?.name)].filter(Boolean).join(' · ') : artists || undefined,
      ic: CLASS_ICON[t] || 'mdi:music', img: typeof x.image === 'string' ? x.image : undefined, id: x.uri, ctype: t,
      nav: ['artist', 'album', 'playlist'].includes(t), play: true, dur: x.duration,
    };
  }

  private async _search(term: string) {
    if (!term) return;
    this._acted = true;
    const nc: Col = { title: this.t('search_results', { term }), items: [], loading: true, wide: true };
    this._cols = [{ ...this._cols[0], sel: undefined }, nc];
    try { await this._searchInto(nc, { full: term, title: term }); } catch (e: any) { nc.err = String(e?.message || e); }
    nc.loading = false;
    this._cols = [...this._cols];
  }
  /** Fills a column with what matches: `full` in Music Assistant, `title` elsewhere. `tracks`: only tracks (no albums, stations, folders). */
  private async _searchInto(nc: Col, q: { full: string; title: string }, tracks = false) {
    const term = q.title, lt = term.toLowerCase();
    if (await this._maEntryId()) {
      const r = await this._svc('music_assistant', 'search', { config_entry_id: this._maEntry, name: q.full, limit: 12 });
      (tracks ? [['tracks', r?.tracks] as const] : [['artists', r?.artists], ['albums', r?.albums], ['tracks', r?.tracks], ['playlists', r?.playlists], ['radio', r?.radio]] as const)
        .forEach(([h, list]) => { if (list?.length) { nc.items.push({ kind: 'head', t: this.t(h) }); list.forEach((x: any) => nc.items.push(this._maItem(x))); } });
    }
    if (this._want('jellyfin') && this._hasJH()) {
      const [al, tr] = await Promise.all([
        tracks ? null : this._jh({ query: term, media_type: 'MusicAlbum', limit: 20, sort_by: 'SortName', sort_order: 'Ascending' }).catch(() => null),
        this._jh({ query: term, media_type: 'Audio', limit: 30, sort_by: 'SortName', sort_order: 'Ascending' }).catch(() => null),
      ]);
      if (al?.items?.length) { nc.items.push({ kind: 'head', t: 'Jellyfin · ' + this.t('albums') }); al.items.forEach((x: any) => nc.items.push({ src: 'jh', jk: 'album', id: x.id, t: fixText(x.name).trim() || fixText(String(x.path || '').split('/').pop()), s: fixText(x.album_artist || x.artist_name), ic: 'mdi:album', img: x.image_url ? this._url(x.image_url) : undefined, nav: true, play: true })); }
      if (tr?.items?.length) { nc.items.push({ kind: 'head', t: 'Jellyfin · ' + this.t('tracks') }); tr.items.forEach((x: any) => nc.items.push(this._jhTrack(x))); }
      if (this._jhRoot && !tracks) {
        const hits: JhNode[] = [];
        const walk = (n: JhNode) => n.dirs.forEach((d) => { if (hits.length < 20 && d.name.toLowerCase().includes(lt)) hits.push(d); walk(d); });
        walk(this._jhRoot);
        if (hits.length) { nc.items.push({ kind: 'head', t: 'Jellyfin · ' + this.t('folders') }); hits.forEach((d) => nc.items.push({ ...this._jhDir(d), s: d.rel })); }
      }
    }
    // Radio Browser stations (through Home Assistant's integration), by name
    if (!tracks && this._want('radio') && this._hasRB) {
      const ha = this._haRadio()!, want = normStation(term);
      const lists = await Promise.all([...new Set(this._countries())].map((cc) => ha.country(cc)));
      const seen = new Set<string>(), st: Item[] = [];
      for (const n of lists.flat() as BrowseNode[]) {
        if (st.length >= 20) break;
        if (seen.has(n.media_content_id) || !normStation(n.title).includes(want)) continue;
        seen.add(n.media_content_id); st.push({ ...this._msItem(n), ic: 'mdi:radio' });
      }
      if (st.length) { nc.items.push({ kind: 'head', t: this.t('radio_rb') }); nc.items.push(...st); }
    }
    // folders and files already seen (cache)
    const hits: Item[] = [];
    try {
      const c = { ...JSON.parse(localStorage.getItem(CACHE) || '{}'), ...Object.fromEntries(MEM) };
      for (const e of Object.values<any>(c)) for (const n of (e.n?.children || []) as BrowseNode[]) {
        if (hits.length >= 40) break;
        if (fixText(n.title).toLowerCase().includes(lt) && this._audioOnly(n) && (!tracks || (n.can_play && !n.can_expand)) && !hits.some((h) => h.id === n.media_content_id)) hits.push(this._msItem(n));
      }
    } catch { /* no cache */ }
    if (hits.length) { nc.items.push({ kind: 'head', t: this.t('folders') }); nc.items.push(...hits); }
    for (const x of nc.items) if (!x.kind) x.sv = x.src === 'ma' ? serviceOf(x.id) : x.src === 'jh' ? 'jellyfin' : sourceOf(x.id);
  }
  /** A service as the card shows it. */
  private _svName(sv: string) { return sv === 'library' ? this.t('my_library') : sv === 'folders' ? this.t('folders') : serviceName(sv); }
  /** The buttons above search results from more than one service: All, and one for each service. */
  private _filters(c: Col) {
    const all = [...new Set(c.items.map((x) => x.sv).filter(Boolean))] as string[];
    if (all.length < 2) return nothing;
    return [undefined, ...all].map((sv) => html`<button type="button" class="pa fl" aria-pressed=${c.flt === sv ? 'true' : 'false'}
      @click=${() => { c.flt = sv; this._cols = [...this._cols]; }}>${(sv ? this._svName(sv) : this.t('gallery_any')).toLocaleUpperCase('el')}</button>`);
  }

  // ── playback ──
  private async _files(it: Item): Promise<Item[]> {
    if (it.src === 'ms') {
      const n = await this._browseMS(it.id!);
      return (n.children || []).filter((x) => x.can_play && !x.can_expand && this._audioOnly(x)).map((x) => this._msItem(x)).slice(0, 300);
    }
    if (it.src === 'pb') {
      const n = await this._browseEntity(it.entity!, it.id, it.ctype);
      return (n.children || []).filter((x) => x.can_play && !x.can_expand && this._audioOnly(x)).map((x) => this._msItem(x, 'pb', it.entity)).slice(0, 300);
    }
    return [];
  }
  private async _resolve(it: Item): Promise<Track | null> {
    if (it.src !== 'ms') return null;
    const r = await this._ws<{ url: string; mime_type?: string }>({ type: 'media_source/resolve_media', media_content_id: it.id }).catch(() => null);
    if (!r?.url) return null;
    return { id: it.id, url: this._url(r.url), title: it.t, artist: it.s, art: it.img, fmt: it.fmt || fromPath(r.mime_type?.replace('audio/', '.')), ref: { src: 'ms', id: it.id! } };
  }
  /**
   * Plays an item. `order` is set by the column buttons: 'shuffle' plays the whole list in random order,
   * 'inorder' (Play all) plays it in order; a single row leaves the player's shuffle setting alone.
   */
  private _playGen = 0;
  private async _play(it: Item, enqueue?: 'next' | 'add', col?: Col, order?: 'shuffle' | 'inorder') {
    const out = this.output, t = this.t;
    if (!out || !this.hass) return;
    if (it.src === 'wq') { WebPlayer.jump(it.qi!); this._refreshQueue(); return; }
    // filtered search results: only the rows shown follow
    if (col?.flt) { const f = col.flt; col = { ...col, items: col.items.filter((x) => x.sv === f) }; }
    if (!enqueue && out.entity) setRun(out.entity, null);   // a mixtape sets it again (_playList)
    // an Echo that plays by request: Alexa gets a name instead of the music
    if (this._byName()) {
      this._last = { it, col, order };
      try { if (await this._echoPlay(it, col, !!enqueue || !!order)) this._remember(it, col); } catch (e: any) { this._echoFail(it, e); }
      return;
    }
    // Liked: the whole list (Play all, Shuffle), or from the row tapped
    if (!enqueue && (it.src === 'lk' || (col?.lk && !it.nav))) {
      this._last = { it, col, order };
      const i = it.src === 'lk' ? 0 : Math.max(0, col!.items.indexOf(it));
      await this._playList(this._lk.data.items, order, i, it.src === 'lk' ? it.t : col!.title);
      return;
    }
    // a mixtape: the whole of it, or from the row tapped
    if (!enqueue && ((it.src === 'tp' && it.id) || (col?.tape && !it.nav))) {
      const x = this._tapeOf(it.src === 'tp' ? it.id : col!.tape);
      this._last = { it, col, order };
      if (x) await this._playList(x.items, order, it.src === 'tp' ? 0 : Math.max(0, col!.items.indexOf(it)), x.name, x);
      return;
    }
    // another speaker's preset, or a Music Assistant station on a speaker outside Music Assistant: the same station from Radio Browser
    if ((it.src === 'pb' && it.dev && it.entity !== out.entity) || (it.src === 'ma' && it.ctype === 'radio' && !out.ma && !out.browser)) {
      const f = await findStation(it.t, it.img, this._haRadio(), this._countries()).catch(() => null);
      if (!f) { this._say(t('cant_play', { output: this.outName, title: it.t, error: t('station_not_found') }), false); return; }
      it = { src: 'ms', id: f.id, t: it.t, img: it.img || f.logo, ctype: 'music', mclass: 'music', play: true };
    }
    if (!enqueue) this._last = { it, col, order };
    if (!enqueue) this._remember(order && col?.playAll ? col.playAll : it, col);
    if (col?.solo) col = undefined;
    if (!enqueue) this._playGen++;   // stops a folder that is still being queued
    const name = this.outName, mix = order === 'shuffle';
    const echo = !out.browser && isEcho(this.hass, out.entity);
    const was = this._was();   // before the request: a quick speaker plays before Home Assistant answers it
    // speakers that shuffle by themselves: set it before playing a whole list
    const setShuffle = async (on: boolean) => {
      if (order && !out.browser && this.caps?.shuffle) await this.hass!.callService('media_player', 'shuffle_set', { entity_id: out.entity, shuffle: on }).catch(() => {});
    };
    try {
      if (it.src === 'jh') { await this._playJH(it, enqueue, col, order, was); return; }
      if (out.browser && it.src === 'ma' && it.ctype === 'radio') { await this._playRadio(it); return; }
      if (out.browser) {
        const sv = it.src === 'ma' ? serviceOf(it.id) : 'library';
        // (Jellyfin does play here, through JellyHA: no word against it)
        if (!['library', 'folders', 'jellyfin'].includes(sv)) { this._say(t('service_cant_browser', { service: serviceName(sv) }), false); return; }
        if (it.src !== 'ms') throw new Error(t('browser_cant'));
        // Shuffle play turns shuffle on, Play all turns it off; a single row leaves it as it is
        if (order && !enqueue) WebPlayer.setShuffle(mix);
        let list: Item[];
        let start = 0;
        if (it.nav) list = await this._files(it);
        else { const sib = (col?.items || []).filter((x) => x.src === 'ms' && x.play && !x.nav); start = Math.max(0, sib.indexOf(it)); list = sib.length ? sib : [it]; }
        if (enqueue) { list = [it]; start = 0; }
        // the list keeps its own order (for Shuffle off); in shuffle mode the player picks the order, from a random first track
        if (mix) start = Math.floor(Math.random() * list.length);
        if (!list.length) throw new Error(t('nothing_here'));
        const first = await this._resolve(list[start]);
        if (first) first.ord = start;
        if (!first) throw new Error(t('browser_cant'));
        if (enqueue) { WebPlayer.append(WebPlayer.gen, first, false, enqueue === 'next'); this._say(t('queued_on', { output: name, title: it.t }), true); return; }
        if (/^media-source:\/\/radio_browser\//.test(list[start].id || '')) first.live = true;
        const gen = WebPlayer.load([first]);
        this._watch(gen, it.t);
        // the rest of the list (all of it in shuffle mode, else what follows the first track), each to its place
        const rest = list.map((x, i) => ({ x, i })).filter(({ i }) => i !== start && (WebPlayer.shuffle || i > start));
        void (async () => { for (const { x, i } of rest) { if (gen !== WebPlayer.gen) return; const tr = await this._resolve(x); if (tr) WebPlayer.append(gen, { ...tr, ord: i }, true); } })();
        this._say(t(mix ? 'shuffling_on' : 'playing_on', { output: name, title: it.t }), true);
        return;
      }
      if (it.src === 'ma') {
        if (!out.ma) throw new Error('needs a Music Assistant player');
        await setShuffle(mix);
        try {
          await this.hass.callService('music_assistant', 'play_media', { media_id: it.id, media_type: it.ctype, enqueue: enqueue || 'replace' }, { entity_id: out.entity });
        } catch (e) {
          // a station Music Assistant can't open any more: play the station's own stream on the same player instead
          if (it.ctype !== 'radio' || echo) throw e;
          const urls = await radioCandidates({ uri: it.id, name: it.t, img: it.img }, this._haRadio(), this._countries());
          if (!urls.length) throw e;
          await this.hass.callService('music_assistant', 'play_media', { media_id: urls[0], media_type: 'radio', enqueue: 'replace' }, { entity_id: out.entity });
        }
      } else if (it.nav) {
        // play a folder: first file now, the rest queued when the player supports a queue
        let files = await this._files(it);
        if (!files.length) throw new Error(t('nothing_here'));
        if (mix) files = shuffled(files);
        await setShuffle(false);    // the order is already ours
        const pm = (f: Item, e?: string) => this.hass!.callService('media_player', 'play_media', {
          entity_id: out.entity, media_content_id: f.id, media_content_type: f.ctype || 'music', ...(e && this.caps?.enqueue ? { enqueue: e } : {}),
        });
        await pm(files[0], enqueue || 'replace');
        const pg = ++this._playGen;
        if (this.caps?.enqueue && !enqueue) for (const f of files.slice(1)) { if (pg !== this._playGen) break; await pm(f, 'add'); }
      } else {
        await setShuffle(mix);
        await this.hass.callService('media_player', 'play_media', {
          entity_id: out.entity, media_content_id: it.id, media_content_type: it.ctype || 'music',
          ...(this.caps?.enqueue ? { enqueue: enqueue || 'play' } : {}),
        });
      }
      if (enqueue) this._say(t('queued_on', { output: name, title: it.t }), true);
      else this._sent(it.t, mix, was);
    } catch (e: any) {
      // an Echo that refuses Music Assistant: no Alexa skill. Remember it and ask Alexa for a station
      if (echo && !e?.echo && refused(e)) {
        markRadioOnly(out.entity!); this._echoNote++; this.dispatchEvent(new CustomEvent('hifi-refresh', { bubbles: true, composed: true }));
        // (music is not turned into a mix unasked: the card says what this Echo can play, and the rows offer the mix from now on)
        try { await this._echoPlay(it, col, !!enqueue || !!order || !this._isSt(it, col || ({} as Col))); } catch (e2: any) { this._echoFail(it, e2); }
        return;
      }
      this._say(t('cant_play', { output: name, title: it.t, error: String(e?.message || e) }), false);
    }
  }
  /** The chosen output is an Echo that plays what Alexa is asked for by name: its own player, or one whose Alexa skill is missing. */
  private _byName(): boolean {
    const o = this.output;
    return this.alexa && !!o?.entity && !o.browser && (!!directVia(this.hass, o.entity) || (isEcho(this.hass, o.entity) && radioOnly(o.entity)));
  }
  private get _mixes() { return this.alexaMusic.toLowerCase() !== 'none'; }
  /** What Alexa can be asked for by a row's name: the station itself, a mix like it, or nothing (folders, playlists, lists). */
  private _askFor(it: Item, col?: Col): 'station' | 'mix' | undefined {
    if (this._isSt(it, col || ({} as Col))) return 'station';
    const album = it.ctype === 'album' || it.ctype === 'artist' || it.mclass === 'album' || it.mclass === 'artist' || it.jk === 'album';
    return this._mixes && (this._ref(it) || (album && it.id)) ? 'mix' : undefined;
  }
  /** The country a station is listed in: the list it was picked from, else the first country with a station of that name (4 s at most). */
  private async _stLand(it: Item, col?: Col): Promise<string | undefined> {
    const from = /radio_browser\/country\/(\w\w)$/.exec(col?.parent?.id || '');
    if (from) return from[1];
    const ccs = [...new Set(this._countries())], ha = this._haRadio();
    if (!ha) return undefined;
    const look = Promise.all(ccs.map((cc) => ha.country(cc).catch(() => []))).then((ls) => ccs[ls.findIndex((l) => l.some((x) => sameStation(it.t, x.title)))]);
    return Promise.race([look, new Promise<undefined>((ok) => setTimeout(() => ok(undefined), 4000))]);
  }
  /** Asks Alexa for a station, or a mix like a track, album or artist. False when another play took over meanwhile. `list`: more than one thing was asked for. */
  private async _echoPlay(it: Item, col?: Col, list = false): Promise<boolean> {
    const fail = (k: string) => Object.assign(new Error(this.t(k as any)), { echo: true });
    if (!this.alexa) throw fail('echo_needs_skill');
    const twin = echoTwin(this.hass, this.output!.entity), what = list ? undefined : this._askFor(it, col);
    if (!twin) throw fail('echo_no_amp');
    if (!what) throw fail(this._mixes ? 'echo_no_list' : 'echo_radio_only');
    const g = ++this._playGen, name = twin.entity === this.output!.entity ? this.outName : `${this.outName} (Alexa)`;
    const out = this.output!.id;
    let id: string, type: string, phrase = it.t;
    if (what === 'station') {
      const c = (this.hass as any).config;
      this._phaseOut({ kind: 'connecting', t0: Date.now(), title: it.t });   // the country may take a moment
      id = phrase = stationPhrase(it.t, { country: await this._stLand(it, col), home: c?.country, zone: c?.time_zone });
      if (g !== this._playGen) return false;
      if (this.output?.id !== out) { this._phaseOut(null); return false; }
      type = 'TUNEIN';
      if (twin.via === 'alexa_media') { id = `play ${id}`; type = 'custom'; }
    } else {
      // a track's second line is "artist · album"; an artist's own name is enough
      id = mixPhrase(it.t, it.ctype === 'artist' || it.mclass === 'artist' ? undefined : it.s?.split(' · ')[0]);
      type = this.alexaMusic;
    }
    // what plays now is read before the request, so the answer can't be missed
    this._sent(it.t, false, { key: this._heard(twin.entity) }, name, twin.entity, what);
    const p = this._pending!;
    p.phrase = phrase;
    try {
      await this.hass!.callService('media_player', 'play_media', { entity_id: twin.entity, media_content_id: id, media_content_type: type });
    } catch (e) {
      if (p === this._pending) this._drop();
      throw noService(e) ? Object.assign(new Error(this.t('echo_service', { service: type })), { echo: true, whole: true }) : e;
    }
    return true;
  }
  private _echoFail(it: Item, e: any) {
    const error = String(e?.message || e);
    this._say(e?.whole ? error : this.t('cant_play', { output: this.outName, title: it.t, error }), false);
  }
  /** A JellyHA track for this browser's queue (its address is fetched again when it runs out). */
  private _jhQ(x: Item): Track {
    return { id: x.id, fmt: x.fmt, url: x.url!, title: x.t, artist: x.s, album: x.album, art: x.img, dur: x.dur,
      refresh: x.albumId ? () => this._jhRefresh(x) : undefined, ref: x.albumId ? { src: 'jh', id: x.id!, albumId: x.albumId } : undefined };
  }
  /** A track of a list, ready for this browser's queue (null when it can't play here). */
  private async _listTrack(x: Item): Promise<Track | null> {
    if (x.src === 'ms') return this._resolve(x);
    if (x.src !== 'jh') return null;
    // a kept track has no address (it would have run out): it is fetched now
    if (!x.url) await this._jhRefresh(x).catch(() => undefined); else await this._jhFreshen([x]);
    return x.url ? this._jhQ(x) : null;
  }
  /**
   * Plays one of the user's lists (Liked, a mixtape) from track `start`, in order or shuffled, on the chosen output.
   * `title`: the list's name, for the messages; `tape`: the mixtape it is, for the Cassette Deck.
   */
  private async _playList(refs: TrackRef[], order: 'shuffle' | 'inorder' | undefined, start: number, title: string, tape?: Tape) {
    const out = this.output, t = this.t;
    if (!out || !this.hass) return;
    const items = refs.map((r) => this._refItem(r)), mix = order === 'shuffle';
    const ok = items.map((x, i) => ({ x, i })).filter(({ i }) => canPlay(refs[i], out));
    // nothing here can play: say so, and leave what is playing alone
    if (!ok.length) { this._say(t('none_playable', { output: this.outName }), false); return; }
    const skipped = items.length - ok.length;
    const g = ++this._playGen, stale = () => g !== this._playGen;
    if (out.browser) {
      if (order) WebPlayer.setShuffle(mix);
      let s = Math.max(0, ok.findIndex(({ i }) => i >= start));
      if (mix) s = Math.floor(Math.random() * ok.length);
      let first: Track | null = null;
      while (!first && s < ok.length) { first = await this._listTrack(ok[s].x); if (stale()) return; if (!first) s++; }
      if (!first) { this._say(t('cant_play', { output: this.outName, title, error: t('browser_cant') }), false); return; }
      const tag = (i: number) => (tape ? { ord: i, tape: tapeTag(tape, i) } : { ord: i });
      Object.assign(first, tag(ok[s].i));
      const gen = WebPlayer.load([first]);
      this._watch(gen, title);
      const rest = ok.filter((_, j) => j !== s && (WebPlayer.shuffle || j > s));
      void (async () => { for (const { x, i } of rest) { if (gen !== WebPlayer.gen) return; const tr = await this._listTrack(x); if (tr) WebPlayer.append(gen, { ...tr, ...tag(i) }, true); } })();
      this._say(skipped ? t('skipped_n', { n: skipped, output: this.outName }) : t(mix ? 'shuffling_on' : 'playing_on', { output: this.outName, title }), !skipped);
      return;
    }
    // speakers: our order (shuffled here, or from the row tapped); the first replaces what plays, the rest are added
    // when the speaker has a queue, each by its own route
    let list = ok.map(({ x }) => x);
    if (mix) list = shuffled(list);
    else list = list.slice(Math.max(0, ok.findIndex(({ i }) => i >= start)));
    const queue = !!this.caps?.enqueue || !!out.ma;
    const send = async (x: Item, e: 'replace' | 'add') => {
      if (x.src === 'ma') return this.hass!.callService('music_assistant', 'play_media', { media_id: x.id, media_type: x.ctype || 'track', enqueue: e }, { entity_id: out.entity });
      if (x.src === 'jh' && e === 'replace') return this.hass!.callService('jellyha', 'play_music', { entity_id: out.entity, item_id: x.id });
      if (e === 'add' && !this.caps?.enqueue) return;   // would replace what plays
      let id = x.id;
      if (x.src === 'jh') { const tr = await this._listTrack(x); if (!tr || stale()) return; id = tr.url; }
      return this.hass!.callService('media_player', 'play_media', {
        entity_id: out.entity, media_content_id: id, media_content_type: x.ctype || 'music', ...(this.caps?.enqueue ? { enqueue: e } : {}),
      });
    };
    try {
      if (this.caps?.shuffle && order) await this.hass.callService('media_player', 'shuffle_set', { entity_id: out.entity, shuffle: false }).catch(() => {});
      await send(list[0], 'replace');
      if (stale()) return;
      if (tape) setRun(out.entity!, runOf(tape, mix));
      this.dispatchEvent(new CustomEvent('hifi-refresh'));
      this._say(skipped ? t('skipped_n', { n: skipped, output: this.outName }) : t(mix ? 'shuffling_on' : 'playing_on', { output: this.outName, title }), !skipped);
      if (queue) for (const x of list.slice(1)) { if (stale()) break; await send(x, 'add').catch(() => undefined); }
    } catch (e: any) {
      this._say(t('cant_play', { output: this.outName, title, error: String(e?.message || e) }), false);
    }
  }
  private async _playJH(it: Item, enqueue: 'next' | 'add' | undefined, col?: Col, order?: 'shuffle' | 'inorder', was = this._was()) {
    const out = this.output!, t = this.t, name = this.outName, mix = order === 'shuffle';
    let tracks: Item[] = [], start = 0;
    if (it.jk === 'track') {
      const sib = (col?.items || []).filter((x) => x.jk === 'track');
      tracks = sib.length ? sib : [it]; start = Math.max(0, sib.indexOf(it));
    } else if (it.jk === 'dir' || it.jk === 'album' || it.jk === 'playlist') {
      const id = it.jk === 'dir' ? it.jdir?.albumId : it.id;
      if (!id) throw new Error(t('nothing_here'));
      if (out.browser || it.jk === 'playlist') tracks = await this._jhTracks(id);
    }
    if (out.browser) {
      await this._jhFreshen(enqueue && it.jk === 'track' ? [it] : tracks);
      const q = (x: Item) => this._jhQ(x);
      let list = tracks.filter((x) => x.url);
      if (!list.length) throw new Error(t('browser_cant'));
      if (enqueue) { WebPlayer.append(WebPlayer.gen, q(it.jk === 'track' ? it : list[0]), false, enqueue === 'next'); this._say(t('queued_on', { output: name, title: it.t }), true); return; }
      if (order) WebPlayer.setShuffle(mix);
      if (mix) start = Math.floor(Math.random() * list.length);
      WebPlayer.load(list.map(q), Math.min(start, list.length - 1));
    } else {
      if (order && this.caps?.shuffle) await this.hass!.callService('media_player', 'shuffle_set', { entity_id: out.entity, shuffle: mix }).catch(() => {});
      if (it.jk === 'playlist') await this.hass!.callService('jellyha', 'play_playlist', { entity_id: out.entity, playlist: it.id, shuffle: mix });
      else {
        const id = it.jk === 'dir' ? it.jdir?.albumId : it.id;
        await this.hass!.callService('jellyha', 'play_music', { entity_id: out.entity, item_id: id, ...(it.jk === 'track' ? {} : { search_type: 'album' }) });
      }
      if (mix && it.jk !== 'playlist' && !this.caps?.shuffle) { this._say(t('no_shuffle', { output: name }), false); return; }
    }
    if (out.browser) this._say(t(mix ? 'shuffling_on' : 'playing_on', { output: name, title: it.t }), true);
    else this._sent(it.t, mix, was);
  }
  /**
   * Music Assistant radio on "This browser": Music Assistant only streams to its own players,
   * so the station's own stream is found through Radio Browser and played here.
   */
  private async _playRadio(it: Item) {
    const t = this.t;
    // the player shows "Connecting" from now on, also while the station is looked up
    WebPlayer.preparing(it.t);
    const asked = WebPlayer.gen;
    const urls = await radioStreams({ uri: it.id, name: it.t, img: it.img }, this._haRadio(), this._countries());
    // something else was started while the station was looked up
    if (asked !== WebPlayer.gen) return;
    if (!urls.length) { WebPlayer.failLookup(it.t); return; }
    const gen = WebPlayer.load([{ id: it.id, url: urls[0], alt: urls.slice(1), title: it.t, artist: t('live_radio'), art: it.img, cross: true, live: true }]);
    // every address failed: look the station up again next time instead of using the kept addresses
    void WebPlayer.started(gen, (WebPlayer.timeoutS * (urls.length + 1) + 5) * 1000).then((ok) => { if (ok === false) forgetStation(it.id, it.t); });
  }
  /** Home Assistant's Radio Browser integration, when it is set up. */
  private _haRadio(): HaRadio | undefined {
    if (!this.hass) return undefined;
    return {
      resolve: async (uuid) => (await this._ws<{ url: string }>({ type: 'media_source/resolve_media', media_content_id: `media-source://radio_browser/${uuid}` }).catch(() => null))?.url || null,
      country: (cc) => {
        if (!RB_COUNTRIES.has(cc)) RB_COUNTRIES.set(cc, this._ws<BrowseNode>({ type: 'media_source/browse_media', media_content_id: `media-source://radio_browser/country/${cc}` }).then((n) => n?.children || []).catch(() => []));
        return RB_COUNTRIES.get(cc)!;
      },
    };
  }
  /** Countries to look stations up in: Home Assistant's own country first. */
  private _countries() { const c = (this.hass as any)?.config?.country; return [...(c ? [String(c).toUpperCase()] : []), 'GR', 'GB', 'US', 'DE', 'FR', 'IT']; }
  /** The last item played, for Try again and Play on … after a failure. */
  private _last?: { it: Item; col?: Col; order?: 'shuffle' | 'inorder' };
  /** Plays the last item again, on the output selected now. */
  replay() { if (this._last) void this._play(this._last.it, undefined, this._last.col, this._last.order); }
  /** A speaker's connection state, for the card to show on the player. */
  private _phaseOut(phase: Phase | null) {
    this.dispatchEvent(new CustomEvent('hifi-phase', { detail: { out: this.output?.id, phase }, bubbles: true, composed: true }));
  }
  /** Tells the user when a stream doesn't start in this browser (blocked, offline, unsupported format). */
  private _watch(_gen: number, _title: string) {
    // the player shows connecting / buffering / why it failed (WebPlayer.phase)
  }

  /**
   * A speaker was asked to play: say "Sent to …" now, and "Playing on …" once the speaker reports it plays.
   * If nothing changes on the speaker for a while, say so (the command was accepted but nothing started).
   */
  private _pending?: { title: string; before: string; since?: string; late?: boolean; out: string; name: string; mix: boolean; tm: number; watch?: string; ask?: 'station' | 'mix'; again?: boolean; settle?: number; heard?: string; phrase?: string };
  /** What an Echo plays, as Alexa reports it ('' when it doesn't play). */
  private _heard(id: string) {
    const st = this.hass?.states[id], a = st?.attributes;
    return st?.state === 'playing' ? `${a?.media_title || ''}|${a?.media_artist || ''}` : '';
  }
  private _drop() {
    const p = this._pending;
    if (p) { clearTimeout(p.tm); clearTimeout(p.settle); }
    this._pending = undefined; this._phaseOut(null);
  }
  /** What the speaker plays, and since when it is in its state: read before a request, to tell its answer from what was on already. */
  private _was() {
    const n = this.now, e = this.output?.entity;
    return { key: n ? `${n.id || ''}|${n.title || ''}` : '', since: e ? this.hass?.states[e]?.last_changed : undefined };
  }
  /** `was`: _was() from before the request. `watch`: an Echo's own player, asked for `ask` by name: what it reports then is checked against `title`. */
  private _sent(title: string, mix: boolean, was: { key: string; since?: string }, name = this.outName, watch?: string, ask?: 'station' | 'mix') {
    if (this._pending) { clearTimeout(this._pending.tm); clearTimeout(this._pending.settle); }
    const tm = window.setTimeout(() => {
      const p = this._pending;
      if (p?.tm !== tm) return;
      // the station that was asked for was already playing
      if (p.watch && this._isAsked(p.watch, title)) { this._drop(); this._say(this.t('playing_on', { output: name, title }), true); return; }
      clearTimeout(p.settle);
      // a speaker can still start after this: the message goes away then
      if (p.watch) this._pending = undefined; else p.late = true;
      this._phaseOut({ kind: 'failed', t0: Date.now(), title, cause: 'speaker', detail: ask === 'station' ? this.t('echo_maybe') : undefined });
    }, 20000);
    this._pending = { title, before: was.key, since: was.since, out: this.output?.id || '', name, mix, tm, watch, ask };
    this._phaseOut({ kind: 'connecting', t0: Date.now(), title });
    this._say(this.t('sent_to', { output: name, title }), true);
    if (!watch) this._confirm();   // it may play already
  }
  /** Does the Echo play the station that was asked for? (its name can be in either line) */
  private _isAsked(id: string, title: string) { return this._heard(id).split('|').some((x) => !!x && sameStation(title, x, this._pending?.phrase)); }
  /** An Echo plays something new: once it has settled, say what it is. */
  private _confirmEcho(p: NonNullable<HifiLibrary['_pending']>) {
    const now = this._heard(p.watch!);
    if (!now) p.again = true;   // it stopped for the new request
    const news = now && now !== '|' && (now !== p.before || (p.again && p.ask === 'station' && this._isAsked(p.watch!, p.title)));
    if (news && now === p.heard) return;   // already waiting; something else changed
    clearTimeout(p.settle);
    p.heard = news ? now : undefined;
    if (!news) return;
    // Alexa reports a change in steps: wait for the last one
    p.settle = window.setTimeout(() => {
      if (this._pending !== p) return;
      const [title, artist] = now.split('|'), what = [title, artist].filter(Boolean).join(', '), asked = this._isAsked(p.watch!, p.title);
      this._drop();
      // on air, Alexa gives the song as the title and the station as the artist
      const name = (p.ask === 'station' && artist) || title || artist;
      if (p.ask === 'station' && !asked) this._say(this.t('other_station', { title: p.title, playing: name }), false);
      else if (p.ask === 'mix' && normTitle(title) !== normTitle(cleanTitle(p.title))) this._say(this.t('mix_on', { output: p.name, title: what }), true);
      else this._say(this.t('playing_on', { output: p.name, title: name }), true);
    }, 1200);
  }
  private _confirm() {
    const p = this._pending, n = this.now;
    if (!p) return;
    if (this.output?.id !== p.out) { this._drop(); return; }
    if (p.watch) { this._confirmEcho(p); return; }
    if (!n) return;
    // the same music as before the request counts when it was asked for by that title, or when the speaker started it again
    // (a station asked for while it is on: its title is the song on air)
    const { key, since } = this._was(), again = !!since && since !== p.since && this.hass?.states[this.output!.entity!]?.state === 'playing';
    if (key === p.before && !again && normTitle(n.title) !== normTitle(p.title)) return;
    this._drop();
    if (!p.late) this._say(this.t(p.mix ? 'shuffling_on' : 'playing_on', { output: p.name, title: n.title || p.title }), true);
  }
  private _say(text: string, ok: boolean) {
    this._toast = { text, ok };
    clearTimeout(this._tt);
    this._tt = window.setTimeout(() => { this._toast = null; }, ok ? 3000 : 7000);
  }

  // ── keyboard ──
  private _onKey(e: KeyboardEvent) {
    const row = (e.target as HTMLElement).closest<HTMLElement>('.r');
    if (!row || e.target !== row) return;   // keys on the row's own buttons do what the button does
    const ci = +row.dataset.c!, ri = +row.dataset.r!;
    const rows = [...this.renderRoot.querySelectorAll<HTMLElement>(`.r[data-c="${ci}"]`)];
    const i = rows.indexOf(row);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') {
      e.preventDefault();
      const it = this._cols[ci].items[ri];
      if (e.key === 'Enter' && !it.nav && it.play) { void this._play(it, undefined, this._cols[ci]); return; }
      void this._openRow(ci, ri).then(() => this.updateComplete).then(() => this.renderRoot.querySelector<HTMLElement>(`.r[data-c="${ci + 1}"]`)?.focus());
    } else if (e.key === 'ArrowLeft' && ci > 0 && (this.cfg.view === 'list' || this._narrow)) {
      e.preventDefault();
      this._cols = this._cols.slice(0, ci);
      void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>(`.r[data-c="${ci - 1}"][data-r="${this._cols[ci - 1]?.sel ?? 0}"]`)?.focus());
    } else if (e.key === 'ArrowLeft' && ci > 0) {
      e.preventDefault();
      const p = this._cols[ci - 1];
      this.renderRoot.querySelector<HTMLElement>(`.r[data-c="${ci - 1}"][data-r="${p.sel ?? 0}"]`)?.focus();
    }
  }
  private _scrollEnd() {
    void this.updateComplete.then(() => { const m = this.renderRoot.querySelector('.mill'); if (m) m.scrollLeft = m.scrollWidth; });
  }

  /** Once per browser: an Echo that needs the Alexa skill to play everything. */
  private _echoBanner() {
    const o = this.output;
    void this._echoNote;
    if (!o?.entity || o.browser || !(knownRadioOnly(o.entity) || o.alt) || noticeDismissed() || !isEcho(this.hass, o.entity)) return nothing;
    const t = this.t, own = this.alexa && !!echoTwin(this.hass, o.entity);
    return html`<div class="echo" role="note">
      <span>${t(!own ? 'echo_note_none' : this._mixes ? 'echo_note_mix' : 'echo_note_radio', { output: this.outName })}</span>
      <a href=${SKILL_HELP} target="_blank" rel="noopener noreferrer">${t('how_to')}</a>
      <button type="button" @click=${() => { dismissNotice(); this._echoNote++; }}>${t('dont_show')}</button>
    </div>`;
  }

  // ── render ──
  protected override render() {
    if (!this.cfg) return nothing;
    const t = this.t, list = this.cfg.view === 'list' || this._narrow;
    const cols = list ? this._cols.slice(-1) : this._cols;
    const base = list ? this._cols.length - 1 : 0;
    return html`<div class="lib ${this.theme} ${this.light ? 'lt' : ''}">
      <div class="bar">
        ${this.forceOpen ? nothing : html`<button type="button" class="tog" aria-expanded=${this._open} @click=${this._toggle}>
          <span class="chev ${this._open ? 'up' : ''}">▾</span>${(this._open ? t('close_library') : t('library')).toLocaleUpperCase('el')}</button>`}
        ${this._open ? html`<label class="q"><span aria-hidden="true">⌕</span><input type="search" placeholder=${t('search')} aria-label=${t('search')}
          @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter') void this._search((e.target as HTMLInputElement).value.trim()); }}></label>` : nothing}
        ${this.forceOpen ? nothing : html`<span class="on">${t('play_on').toLocaleUpperCase('el')} · <b>${this.outName}</b></span>`}
      </div>
      ${this._open ? this._echoBanner() : nothing}
      ${this._open ? html`<div class="mill" style="--lh:${this.cfg.height ?? 420}px" @keydown=${this._onKey}>
        ${this._toast ? html`<div class="toast ${this._toast.ok ? 'ok' : ''}" role="status">${this._toast.text}</div>` : nothing}
        ${cols.map((c, k) => this._col(c, base + k, list, k === cols.length - 1))}
      </div>` : nothing}
    </div>`;
  }
  /** A row's play key. On an Echo that plays by name: Play on a station, Mix like this on music, none on the rest. */
  private _playKey(it: Item, c: Col, byName: boolean) {
    const t = this.t, ask = byName ? this._askFor(it, c) : 'station';
    if (!ask) return nothing;
    const go = (e: Event) => { e.stopPropagation(); void this._play(it, undefined, c); };
    return ask === 'mix' ? html`<button type="button" class="rp mx" title=${t('mix_like')} aria-label="${t('mix_like')}: ${it.t}" @click=${go}><ha-icon icon="mdi:shuffle-variant"></ha-icon><span>${t('mix_like')}</span></button>`
      : html`<button type="button" class="rp" title=${t('play')} aria-label="${t('play')} ${it.t}" @click=${go}>▶</button>`;
  }
  private _col(c: Col, ci: number, list: boolean, last: boolean) {
    const t = this.t, byName = this._byName();
    const count = c.items.filter((x) => !x.kind && (!c.flt || x.sv === c.flt)).length;
    // rows under a folded heading of the Sources column are not drawn
    let shut = false;
    const hidden = c.items.map((x) => { if (x.kind === 'head') { shut = ci === 0 && this._fold.has(x.t); return false; } return shut; });
    // a filter hides the other services' rows, and the headings left without rows (row numbers stay the same)
    if (c.flt) for (let i = c.items.length - 1, any = false; i >= 0; i--) {
      if (c.items[i].kind) { hidden[i] = !any; any = false; } else if (c.items[i].sv === c.flt) any = true; else hidden[i] = true;
    }
    const filters = this._filters(c);
    return html`<div class="col ${c.wide || list ? 'wide' : ''} ${last ? 'last' : ''}" role="list" aria-label=${c.title}>
      <div class="ch ${c.hist || filters !== nothing ? 'hh' : ''}">
        ${list && ci > 0 ? html`<button type="button" class="back" aria-label=${t('back')} @click=${() => { this._cols = this._cols.slice(0, ci); }}>‹</button>` : nothing}
        <span class="ct">${c.title}</span>${ci && count ? html`<span class="cn">${count}${c.paged?.more ? '+' : ''}</span>` : nothing}
        ${c.clear ? html`<button type="button" class="pa" @click=${() => { void this.hass!.callService('media_player', 'clear_playlist', { entity_id: c.clear }).then(() => this._refreshQueue()); }}>${t('clear_queue').toLocaleUpperCase('el')}</button>` : nothing}
        ${c.hist ? html`${([['recent', t('history_recent')], ['week', t('history_week')], ['month', t('history_month')]] as const).map(([k, l]) => html`<button type="button" class="pa" aria-pressed=${c.hist === k ? 'true' : 'false'} @click=${() => this._histView(c, k)}>${l.toLocaleUpperCase('el')}</button>`)}
          <button type="button" class="pa" @click=${() => this._histClear()}>${(Date.now() < this._hClear ? t('clear_history_confirm') : t('clear_history')).toLocaleUpperCase('el')}</button>` : nothing}
        ${c.playAll ? html`<button type="button" class="pa" title=${t('play_all')} @click=${() => this._play(c.playAll!, undefined, c, 'inorder')}>▶ ${t('play_all').toLocaleUpperCase('el')}</button>
          <button type="button" class="pa" title=${t('shuffle_play')} aria-label="${t('shuffle_play')} ${c.title}" @click=${() => this._play(c.playAll!, undefined, c, 'shuffle')}>⇄ ${t('shuffle').toLocaleUpperCase('el')}</button>` : nothing}
        ${filters}
        ${ci ? this._tapeKeys(c, ci) : nothing}
        ${this._nameField(ci)}
      </div>
      ${this._menuList(ci)}
      <div class="rows" @scroll=${(e: Event) => { const r = e.target as HTMLElement; if (c.paged?.more && r.scrollTop + r.clientHeight > r.scrollHeight - 80) void this._more(c); }}>
        ${c.tape ? this._cover(c) : nothing}
        ${c.loading ? html`<div class="msg">${t('loading')}</div>` : c.err ? html`<div class="msg">${t('could_not_load', { error: c.err })}</div>`
          : !c.items.length ? html`<div class="msg">${t('nothing_here')}</div>`
            : c.items.map((it, ri) => hidden[ri] ? nothing : it.kind === 'head' ? (ci === 0
              ? html`<button type="button" class="hd hb" data-c=${ci} data-r=${ri} aria-expanded=${!this._fold.has(it.t)} @click=${() => this._toggleFold(it.t)}><span class="hc ${this._fold.has(it.t) ? 'shut' : ''}">▾</span>${it.t.toLocaleUpperCase('el')}</button>`
              : html`<div class="hd">${it.t.toLocaleUpperCase('el')}</div>`) : it.kind === 'msg' ? html`<div class="msg">${it.t}</div>`
              : html`<div class="r ${it.mclass === 'directory' ? 'dir' : ''} ${c.sel === ri ? 'sel' : ''} ${this._isNow(it) ? 'now' : ''}" role="listitem" tabindex="0" aria-current=${this._isNow(it) ? 'true' : c.sel === ri ? 'step' : 'false'}
                  title=${[it.t, it.s].filter(Boolean).join(' — ')} data-c=${ci} data-r=${ri} @click=${() => this._openRow(ci, ri)}>
                <span class="ri">${c.st ? html`<span class="ini">${initials(it.t)}</span>` : html`<ha-icon icon=${it.ic || 'mdi:music'}></ha-icon>`}${it.img ? html`<img src=${it.img} loading="lazy" alt="" @error=${(e: Event) => { (e.target as HTMLElement).style.visibility = 'hidden'; }} @load=${(e: Event) => { (e.target as HTMLElement).style.visibility = ''; }}>` : nothing}</span>
                <span class="rt"><span class="rn">${it.t}</span>${it.s || it.note || (list && it.sv) ? html`<span class="rs">${[list && it.sv && this._svName(it.sv), it.s, it.note].filter(Boolean).join(' · ')}</span>` : nothing}</span>
                ${this._isNow(it) ? html`<span class="eq" aria-label=${t('playing')}><i></i><i></i><i></i></span>` : nothing}
                ${it.src === 'wq' ? html`<span class="acts qa">${it.qi === WebPlayer.idx ? nothing : html`<button type="button" class="rp" title=${t('play')} aria-label="${t('play')} ${it.t}" @click=${(e: Event) => this._qAct(e, () => WebPlayer.jump(it.qi!))}>▶</button>
                  <button type="button" class="rq" title=${t('move_up')} aria-label="${t('move_up')} ${it.t}" ?disabled=${it.qi! <= WebPlayer.idx + 1} @click=${(e: Event) => this._qAct(e, () => WebPlayer.move(it.qi!, -1))}>↑</button>
                  <button type="button" class="rq" title=${t('move_down')} aria-label="${t('move_down')} ${it.t}" ?disabled=${it.qi! >= WebPlayer.queue.length - 1} @click=${(e: Event) => this._qAct(e, () => WebPlayer.move(it.qi!, 1))}>↓</button>`}
                  <button type="button" class="rq" title=${t('remove')} aria-label="${t('remove')} ${it.t}" @click=${(e: Event) => this._qAct(e, () => WebPlayer.remove(it.qi!))}>✕</button></span>`
                : c.sg ? html`<span class="acts qa"><button type="button" class="pa" aria-label="${t('find')} ${it.t}" @click=${(e: Event) => { e.stopPropagation(); void this._openRow(ci, ri); }}>⌕ ${t('find').toLocaleUpperCase('el')}</button>
                  <button type="button" class="rq" title=${t('remove')} aria-label="${t('remove')} ${it.t}" @click=${(e: Event) => { e.stopPropagation(); void this.setSong({ k: it.id!, t: it.t }, false); }}>✕</button></span>`
                : c.tape ? ((id: string, n: number, k: string) => html`<span class="acts qa">${this._playKey(it, c, byName)}
                  <button type="button" class="rq" title=${t('move_up')} aria-label="${t('move_up')} ${it.t}" ?disabled=${ri === 0} @click=${(e: Event) => { e.stopPropagation(); void this._tpDo((d) => moveInTape(d, id, ri, k, -1, Date.now())); }}>↑</button>
                  <button type="button" class="rq" title=${t('move_down')} aria-label="${t('move_down')} ${it.t}" ?disabled=${ri >= n - 1} @click=${(e: Event) => { e.stopPropagation(); void this._tpDo((d) => moveInTape(d, id, ri, k, 1, Date.now())); }}>↓</button>
                  <button type="button" class="rq" title=${t('remove')} aria-label="${t('remove')} ${it.t}" @click=${(e: Event) => { e.stopPropagation(); void this._tpDo((d) => removeFromTape(d, id, ri, k, Date.now())); }}>✕</button></span>`)(c.tape, c.items.length, this._ref(it)?.k || '')
                : ci && it.play ? html`<span class="acts">${this._playKey(it, c, byName)}
                  ${((r) => (r ? html`<button type="button" class="rq" title=${t('add_mixtape')} aria-label="${t('add_mixtape')} ${it.t}" @click=${(e: Event) => { e.stopPropagation(); void this._openMenu(ci, r, it.t); }}><ha-icon icon="mdi:playlist-plus"></ha-icon></button>` : nothing))(this._isSt(it, c) ? null : this._ref(it))}
                  ${byName ? nothing : (it.src !== 'jh' && this.caps?.enqueue) || (it.src === 'ma' && this.output?.ma) || (it.src === 'jh' && this.output?.browser) ? html`<button type="button" class="rq" title=${t('play_next')} aria-label="${t('play_next')} ${it.t}" @click=${(e: Event) => { e.stopPropagation(); void this._play(it, 'next', c); }}>⤵</button>
                  <button type="button" class="rq" title=${t('add_queue')} aria-label="${t('add_queue')} ${it.t}" @click=${(e: Event) => { e.stopPropagation(); void this._play(it, 'add', c); }}>+</button>` : nothing}</span>` : nothing}
                ${ci && this._isSt(it, c) ? this._heart(it) : nothing}
                ${((r) => (r ? this._likeBtn(it, r) : nothing))(ci && !c.hist && !this._isSt(it, c) ? this._ref(it) : null)}
                ${it.sv && !list ? html`<span class="qt sv ${it.sv === 'library' || it.sv === 'folders' ? '' : 'svc'}">${this._svName(it.sv)}</span>` : nothing}
                ${this.quality && it.fmt?.codec && !it.nav ? html`<span class="qt" title=${[it.fmt.codec, ...formatBadges(it.fmt)].join(' · ')}>${it.fmt.codec}${it.fmt.hires ? html`<b>HR</b>` : nothing}</span>` : nothing}
                ${it.dur ? html`<span class="rd">${fmt(it.dur)}</span>` : it.nav ? html`<span class="rc">›</span>` : nothing}
              </div>`)}
        ${c.paged?.more ? html`<button type="button" class="more" @click=${() => this._more(c)}>${t('load_more')}</button>` : nothing}
      </div>
    </div>`;
  }
  private _busy = false;
  private async _more(c: Col) {
    if (this._busy || !c.paged?.more) return;
    this._busy = true;
    try { await this._page(c); } finally { this._busy = false; }
    this._cols = [...this._cols];
  }

  /** each theme's library CSS first, then the shared CSS: the shared light-mode and selection rules win over a theme's
   * rules of the same specificity, as they did when they all lived here. */
  static override styles = [...THEMES.flatMap((x) => (x.libStyles ? [x.libStyles] : [])), css`
:host{display:block;font-family:var(--hf,Inter,Roboto,system-ui,sans-serif)}
.lib{margin-top:8px;border-radius:16px;overflow:hidden;color:#d6d6d6}
.bar{display:flex;align-items:center;gap:12px;padding:8px 14px;flex-wrap:wrap}
button{font-family:inherit;border:none;background:none;color:inherit;cursor:pointer;padding:0}
button:focus-visible,.r:focus-visible,input:focus-visible{outline:2px solid #7dd3fc;outline-offset:-2px}
.tog{display:flex;align-items:center;gap:8px;font:700 10px inherit;font-weight:700;font-size:10px;letter-spacing:.18em;color:#c9ccd1;padding:6px 10px;border-radius:8px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.reel .tog,.console .tog{background:linear-gradient(180deg,#f6f7f8,#c6cad0 50%,#a3a8af);color:#2b2e33;box-shadow:inset 0 1px 0 #fff,0 2px 0 #4a4e55}
.chev{display:inline-block;transition:transform .2s;color:var(--acc)}.chev.up{transform:rotate(180deg)}
.reel .chev,.console .chev{color:#5b3608}
.on{margin-left:auto;font-size:10px;letter-spacing:.12em;color:#8b949e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.on b{color:var(--acc);font-weight:600}
.q{display:flex;align-items:center;gap:6px;background:#0b0c0d;border:1px solid #333;border-radius:8px;padding:0 8px;min-width:180px;flex:0 1 320px;color:#6f6f6f}
.q input{flex:1;min-width:0;background:none;border:none;outline:none;color:#eee;font-size:12px;padding:7px 0;font-family:inherit}
.mill{display:flex;height:var(--lh,420px);overflow-x:auto;overflow-y:hidden;position:relative;border-top:1px solid rgba(255,255,255,.06)}
.col{flex:0 0 auto;width:max-content;min-width:190px;max-width:340px;display:flex;flex-direction:column;border-right:1px solid rgba(255,255,255,.05);background:rgba(0,0,0,.18)}
.col:first-child{background:rgba(0,0,0,.28)}
/* the right-most column takes the remaining width and never cuts a title: long ones wrap */
.col.last{flex:1 0 auto;width:auto;min-width:300px;max-width:none}
.col.last .rn,.col.last .rs{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere}
.col.wide:not(.last){max-width:420px}
.ch{display:flex;align-items:center;gap:6px;padding:8px 10px 6px;border-bottom:1px solid rgba(255,255,255,.05);min-height:30px}
.back{font-size:20px;line-height:1;color:var(--acc);padding:0 6px}
.ct{flex:1;min-width:0;font-size:10px;letter-spacing:.12em;color:#8f8f8f;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cn{font-size:9px;color:#5f5f5f}
.fv{font-size:15px;line-height:1;color:var(--acc);padding:2px 6px;flex:none}
.rq ha-icon{--mdc-icon-size:14px;display:flex}
.nm{display:flex;align-items:center;gap:6px;flex:1 1 180px;min-width:0}
.nm input{flex:1;min-width:0;font:inherit;font-size:13px;color:inherit;background:transparent;border:1px solid color-mix(in srgb,currentColor 40%,transparent);border-radius:6px;padding:4px 8px}
.mn{display:flex;flex-direction:column;gap:2px;margin:0 8px 6px;padding:6px;border-radius:10px;position:relative;box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 18%,transparent);background:color-mix(in srgb,currentColor 5%,transparent)}
.mn .mt{font-size:11px;opacity:.7;padding:2px 26px 4px 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mn button{text-align:left;padding:7px 8px;border-radius:6px;font-size:13px}
.mn button:hover,.mn button:focus-visible{background:color-mix(in srgb,currentColor 12%,transparent)}
.mn .mx{position:absolute;top:4px;right:4px;padding:4px 7px;font-size:11px}
.fv[aria-pressed="false"]{color:#8b949e}
.lt .fv[aria-pressed="false"]{color:var(--secondary-text-color,#6b7280)}
.pa{border:1px solid var(--acc);color:var(--acc);border-radius:12px;font-size:9px;letter-spacing:.1em;padding:3px 8px;white-space:nowrap}
.pa:hover{background:var(--acc);color:var(--acc-ink,#000)}
.pa[aria-pressed="true"]{background:var(--acc);color:var(--acc-ink,#000)}
.ch.hh{flex-wrap:wrap}
.rows{flex:1;overflow-y:auto;padding:2px 0 8px}
.rows::-webkit-scrollbar,.mill::-webkit-scrollbar{width:6px;height:6px}.rows::-webkit-scrollbar-thumb,.mill::-webkit-scrollbar-thumb{background:#2c2d30;border-radius:3px}
.hd{font-size:9px;letter-spacing:.18em;color:#6b737d;padding:12px 12px 4px}
.hb{display:flex;align-items:center;gap:6px;width:100%;text-align:left;background:none;border:none;cursor:pointer;font-family:inherit;min-height:32px}
.hc{display:inline-block;transition:transform .15s}.hc.shut{transform:rotate(-90deg)}
.r{position:relative;display:flex;align-items:center;gap:8px;padding:5px 10px 5px 10px;cursor:pointer;border-left:2px solid transparent;user-select:none;min-height:32px}
.r.now .rn{color:var(--acc);font-weight:600}.r.now{background:color-mix(in srgb,var(--acc) 10%,transparent)}
.eq{flex:none;display:flex;align-items:flex-end;gap:2px;height:12px}
.eq i{width:3px;background:var(--acc);animation:eq 1s ease-in-out infinite}.eq i:nth-child(2){animation-delay:-.4s}.eq i:nth-child(3){animation-delay:-.7s}
@keyframes eq{0%,100%{height:3px}50%{height:12px}}
@media (prefers-reduced-motion: reduce){.eq i{animation:none;height:8px}}
/* a mixtape's cover (Cassette Deck): handwriting on coloured paper, in every mode */
.jc{margin:8px;padding:12px 14px;border-left:12px solid;border-radius:4px;color:#23356e;font:400 13px/1.55 'Segoe Print','Bradley Hand','Comic Sans MS','Permanent Marker',cursive}
.jn{font-size:20px;line-height:1.3;overflow-wrap:anywhere}
.js{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:4px 14px;margin:6px 0 10px}
.js>div{min-width:0}.js b{color:#96350f;font-size:16px}.js span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jp{display:flex;flex-wrap:wrap;gap:8px}
.jp input{appearance:none;-webkit-appearance:none;box-sizing:border-box;margin:0;width:28px;height:28px;border:3px solid;border-radius:50%;cursor:pointer;position:relative}
.jp input::after{content:'';position:absolute;inset:-8px -5px}
.jp input:checked{box-shadow:0 0 0 2px #23356e}.jp input:focus-visible{outline:2px solid #23356e;outline-offset:3px}
/* play / queue buttons float over the end of the row instead of taking room from the title */
.acts{position:absolute;right:6px;top:50%;transform:translateY(-50%);display:flex;gap:4px;padding:2px 2px 2px 18px;opacity:0;pointer-events:none;
  background:linear-gradient(90deg,transparent,#15171a 16px)}
.r:hover .acts,.r:focus-within .acts,.col.last .r.sel .acts{opacity:1;pointer-events:auto}
.col.last .acts{position:static;transform:none;background:none;padding:0}
.r:hover{background:rgba(255,255,255,.04)}
.r.sel{background:linear-gradient(90deg,color-mix(in srgb,var(--acc) 18%,transparent),transparent);border-left-color:var(--acc)}
.r.sel .rn{color:#fff}
.ri{flex:none;width:28px;height:28px;border-radius:4px;background:#1c1d20;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative}
.ri ha-icon{--mdc-icon-size:16px;color:color-mix(in srgb,var(--acc) 70%,#888)}
.ri img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
/* a station's initials, in the theme's accent: under its logo, and in its place when there is none or it doesn't load */
.ri .ini{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;letter-spacing:.02em;color:var(--acc);background:color-mix(in srgb,var(--acc) 22%,transparent)}
.r.dir .ri{background:none}.r.dir .ri ha-icon{color:#c9a54a}
.rt{flex:1;min-width:0;display:flex;flex-direction:column}
.rn{font-size:12px;color:#e4e4e4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rs{font-size:10px;color:#808080;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qt{flex:none;font:700 8px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;color:#8b949e;border:1px solid #3a3d42;border-radius:3px;padding:1px 4px;display:flex;gap:3px}
.qt b{color:var(--acc);font-weight:700}
.qt.sv{font:600 10px var(--hf,Inter,Roboto,system-ui,sans-serif);letter-spacing:0;padding:2px 6px;white-space:nowrap}.qt.svc{color:var(--acc);border-color:var(--acc)}
.rd{font-size:10px;color:#6f6f6f;font-family:ui-monospace,Menlo,Consolas,monospace}
.rc{color:#555;font-size:14px;width:10px;text-align:center}
.rq:disabled{opacity:.3;cursor:default}
.qa{opacity:1!important;pointer-events:auto!important;position:static!important;transform:none!important;background:none!important;padding:0!important}
.rp,.rq{flex:none;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;background:#15171a}
.rp.mx{--mdc-icon-size:14px}.rp.mx span{display:none}.col.last .rp.mx{width:auto;border-radius:12px;padding:0 9px 0 6px;gap:4px;font-size:11px;white-space:nowrap}.col.last .rp.mx span{display:inline}
.rp{border:1px solid var(--acc);color:var(--acc)}.rq{border:1px solid #444;color:#aaa}
.rp:hover{background:var(--acc);color:var(--acc-ink,#000)}.rq:hover{color:#fff;border-color:#888}

@media (hover:none){.col.last .acts,.r .acts{opacity:1;pointer-events:auto;position:static;transform:none;background:none;padding:0}.col:not(.last) .acts .rq{display:none}}
/* touch screens: tap areas of 44 px */
@media (pointer:coarse){.tog{min-height:44px}.r{min-height:48px}.rp,.rq{width:40px;height:40px;font-size:13px}.pa{min-height:36px;padding:6px 12px}.q input{padding:12px 0}.back{min-width:44px;min-height:44px}.hb{min-height:44px}.echo button{min-height:40px}}
.msg{padding:14px 12px;font-size:11px;color:#7a7a7a}
.more{padding:8px 12px;font-size:10px;color:var(--acc)}
.echo{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:8px 14px;font-size:12px;line-height:1.4;background:rgba(255,176,46,.1);border-bottom:1px solid rgba(255,176,46,.35);color:inherit}
.echo span{flex:1 1 260px}
.echo a{color:#ffb02e;font-weight:600}
.echo button{border:1px solid rgba(255,176,46,.5);background:none;color:inherit;border-radius:6px;padding:3px 8px;font:inherit;cursor:pointer}
.toast{position:sticky;left:12px;top:10px;z-index:3;align-self:flex-start;margin:10px 0 0 12px;max-width:min(560px,calc(100% - 24px));flex:none;position:absolute;padding:8px 12px;border-radius:8px;background:rgba(40,12,10,.96);border:1px solid rgba(255,90,78,.5);color:#ffb3ac;font-size:12px}
.toast.ok{background:rgba(8,32,28,.96);border-color:var(--acc);color:#dffdf6}
/* light colours */
.lib.lt{color:#22262b}
.lib.lt .col{background:rgba(255,255,255,.55);border-right-color:rgba(0,0,0,.06)}.lib.lt .col:first-child{background:rgba(0,0,0,.03)}
/* Helm, light: stays here (not in themes/helm/styles.ts) because it must come after the shared light rule above */
.lib.lt.helm .col{background:#f3eee6}.lib.lt.helm .col:first-child{background:#ece4f5}
.lib.lt .ch{border-bottom-color:rgba(0,0,0,.07)}.lib.lt .mill{border-top-color:rgba(0,0,0,.07)}
.lib.lt .ct,.lib.lt .hd{color:#5b636c}
.lib.lt .rn{color:#1d2125}.lib.lt .rs{color:#5f6770}
.lib.lt .r:hover{background:rgba(0,0,0,.04)}.lib.lt .r.sel .rn{color:#000}
.lib.lt .q{background:#fff;border-color:#c9ced4;color:#7a838c}.lib.lt .q input{color:#14171a}
.lib.lt .on{color:#5b646d}
.lib.lt .rp.mx span{color:#24292e}
.lib.lt .acts{background:linear-gradient(90deg,transparent,#f1f3f5 16px)}
.lib.lt .rp,.lib.lt .rq,.lib.lt.helm .rp,.lib.lt.helm .rq{background:#fff}.lib.lt .rq{border-color:#b8bec5;color:#4a5158}
.lib.lt .msg{color:#6b737d}.lib.lt .cn{color:#8a929a}.lib.lt .qt{color:#4a5158;border-color:#c3c8ce}
/* the accent is too pale for small text on a light background: darker, unless it is the background */
.lib.lt .pa:not(:hover,[aria-pressed="true"]),.lib.lt .qt.svc{color:color-mix(in srgb,var(--acc) 42%,#000);border-color:color-mix(in srgb,var(--acc) 70%,#000)}
.lib.lt .rows::-webkit-scrollbar-thumb,.lib.lt .mill::-webkit-scrollbar-thumb{background:#c9ced4}
.lib.lt .echo{background:rgba(255,176,46,.15)}
.lib.lt .ri{background:#e3e6ea}.lib.lt .r.dir .ri{background:none}.lib.lt .ri ha-icon{color:#5b636c}
`];
}

if (!customElements.get('hifi-library')) customElements.define('hifi-library', HifiLibrary);

let detached: HifiLibrary | undefined;
/**
 * Looks a saved browser-player track up again. Works whether or not a media browser is on screen (phone layout,
 * `library: false`): it uses a media browser that is never shown.
 */
export function lookUpTrack(hass: HomeAssistant | undefined, ref: NonNullable<Track['ref']>): Promise<string | undefined> {
  if (!hass) return Promise.resolve(undefined);
  const L = (detached ||= document.createElement('hifi-library') as HifiLibrary);
  L.hass = hass;
  return L.lookUp(ref);
}
