import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import { buildOutputs } from './discovery';
import { F } from './features';
import { BROWSER_CAPS, caps, controlCaps, type Caps } from './features';
import { localizer, type Localize } from './localize';
import { cardLate, cardStyles } from './styles';
import { drawSpectrum, specPaint, specStyle } from './spectrum';
import { compact, outputSelect, mini, type Status, type ThemeId, type VM } from './themes';
import { THEMES } from './themes/registry';
import { adoptCss, codeOf, fileOf, loadTheme } from './themes/loader';
import { CATALOGUE, metaOf, themeIdOf } from './themes/catalogue';
import type { CardConfig, HomeAssistant, LibraryConfig, Output, PlayerView } from './types';
import { LS, SH, SW, clamp, fmt } from './ui';
import { WebPlayer, clampCrossfade } from './web-player';
import { BANDS, EQ_MAX, FLAT, PRESETS, isFlat, preset, type Preset as EqPreset } from './equaliser';
import { runOn, tapeAt, tapeTag, type TapeTag } from './mixtapes';
import { echoTwin, isEcho, knownRadioOnly } from './alexa';
import { formatBadges, formatLine, formatShort, playingFormat, type AudioFormat } from './quality';
import { bufferState, drawDial, drawHealth, hhmmss, kbpsFrac, linkState, presetIndex, radioOn, streamText, type BufSample, type BufState, type Preset } from './radio-mode';
import { streamFormat } from './radio';
import { cleanSong } from './stream-title';
import { radioSong, type Song } from './songs';
import { FAIL_KEY, secsSince, type Phase } from './connect';
import { lookUpTrack } from './library';
import { themeGallery } from './gallery';
import { burnShift, wallCss, wallDue, wallKeep, wallView } from './wall';
import './editor';

declare const __VERSION__: string;
export const VERSION = typeof __VERSION__ !== 'undefined' ? __VERSION__ : '1.0.0';

/** What counts as someone using the page, for wall-tablet mode. */
const TOUCH = ['pointerdown', 'keydown', 'wheel'] as const;
const FONT_LINK = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Share+Tech+Mono&family=DotGothic16&family=Antonio:wght@400;500;600;700&family=Archivo+Narrow:wght@500;600;700&family=Permanent+Marker&display=swap';

function ink(hex: unknown) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? '').trim());
  if (!m) return '#000';
  const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#0b0c0d' : '#ffffff';
}

function hash(s: string) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

export class HifiMusicPlayerCard extends LitElement {
  /** the shared CSS, each theme's own (src/themes/<id>/styles.ts), then the few shared rules that must win over them */
  static override styles = [cardStyles, ...THEMES.map((x) => x.styles), cardLate, wallCss];
  static override properties = {
    hass: { attribute: false },
    _config: { state: true },
    _theme: { state: true },
    _themeNote: { state: true },
    _layout: { state: true },
    _selId: { state: true },
    _dlg: { state: true }, _dlgTab: { state: true }, _spk: { state: true }, _eq: { state: true },
    _menu: { state: true },
    _gal: { state: true }, _galQ: { state: true }, _galTag: { state: true },
    _light: { state: true },
    _tick: { state: true },
    _wall: { state: true },
  };

  hass?: HomeAssistant;
  private _config!: CardConfig;
  private _theme: ThemeId = 'streamer';
  /** the theme asked for (configured, saved or picked); _theme is the one shown, which differs while its file loads */
  private _want: ThemeId = 'streamer';
  /** shown once when a theme's file could not be loaded */
  private _themeNote = '';
  private _layout: 'wide' | 'compact' | 'mini' = 'wide';
  private _selId?: string;
  private _dlg = false;
  /** the Speakers panel: play on several speakers, move the music to another one */
  private _spk = false;
  /** the equaliser of This browser */
  private _eq = false;
  /** phone view: the player or the media browser */
  private _dlgTab: 'player' | 'lib' = 'lib';
  private _menu = false;
  /** the theme gallery ("All themes…"): open, its search and its style filter */
  private _gal = false;
  private _galQ = '';
  private _galTag = '';
  private _closeMenu = (e: Event) => { if (this._menu && !e.composedPath().some((n) => (n as HTMLElement).classList?.contains('tmenu'))) this._menu = false; };
  private _light = true;
  private _tick = 0;
  /** wall-tablet mode: the view is showing; `_touch`: the last touch, key or wheel anywhere on the page */
  private _wall = false;
  private _touch = Date.now();
  private _wallT = 0;

  private _outputs: Output[] = [];
  private _t: Localize = localizer();
  private _scale = 1;
  private _width = 0;
  private _ro?: ResizeObserver;
  private _io?: IntersectionObserver;
  private _visible = true;
  private _raf = 0;
  private _ct = 0;
  private _mt = 0;
  private _m = { l: 0, r: 0, pl: 0, pr: 0, pt: 0, nl: 0, nr: 0, ph: 0, spec: [] as number[] };
  private _vol: number | null = null;
  private _pend: { v: number; t: number; ent: string } | null = null;
  private _drag = false;
  private _dur = 0;
  private _pos0 = 0;
  private _posT = 0;
  private _state: string = 'idle';
  private _helperSeen?: string;
  private _idle = false;
  private _wpSub = () => { if (this._out()?.browser) this._tick++; };
  private _rm = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  // radio mode
  private _radio = false;
  private _quiet = 0;
  private _air0 = 0;
  private _bh: BufSample[] = [];
  private _bt = 0;
  private _rt = 0;
  private _ptr: { x: number | null } = { x: null };
  private _fmtAsked = '';

  // ── Lovelace API ──
  static getConfigElement() { return document.createElement('hifi-music-player-card-editor'); }
  static getStubConfig(): Partial<CardConfig> { return { outputs: 'auto' }; }

  setConfig(c: CardConfig) {
    if (!c) throw new Error('Invalid configuration');
    if (c.outputs !== undefined && c.outputs !== 'auto' && !Array.isArray(c.outputs)) throw new Error('outputs must be "auto" or a list');
    // rows the editor is still filling in (no entity yet) are ignored rather than rejected
    this._config = { ...c, ...(Array.isArray(c.outputs) ? { outputs: c.outputs.filter((o) => o && (o.browser || o.entity)) } : {}) };
    WebPlayer.timeoutS = Number(c.connect_timeout) > 0 ? Number(c.connect_timeout) : 20;
    // a card without the option leaves the page's crossfade as it is (the last card that sets it wins)
    if (c.crossfade !== undefined) WebPlayer.crossfadeS = clampCrossfade(c.crossfade);
    // a theme picked on the card wins until the configured theme itself changes
    const cfgTheme = this._cfgTheme();
    const [savedFor, saved] = String((c.remember_theme !== false && LS.get(this._key('theme'))) || '').split('|');
    this._useTheme(saved && savedFor === cfgTheme && this._offered().includes(themeIdOf(saved) as ThemeId) ? themeIdOf(saved) as ThemeId : cfgTheme);
    this._light = LS.get(this._key('light'), '1') === '1';
    if (c.fonts !== 'system') this._loadFonts();
  }
  /** Pinned themes, at the top of the menu: `themes` from the config, in its order, else the eight built-in themes. */
  private _themes(): ThemeId[] {
    const all = CATALOGUE.map((x) => x.id) as string[];
    const want = [...new Set((this._config?.themes || []).map(themeIdOf))].filter((x) => all.includes(x)) as ThemeId[];
    return want.length ? want : THEMES.map((x) => x.id);
  }
  /** Every theme the card may show: all of them, or only the pinned ones with `theme_gallery: false` (a fixed set). */
  private _offered(): ThemeId[] {
    return this._config?.theme_gallery === false ? this._themes() : CATALOGUE.map((x) => x.id);
  }
  /** Up to three themes picked on this browser lately that aren't pinned, the latest first. */
  private _recent(): ThemeId[] {
    const pinned = this._themes(), offered = this._offered();
    return String(LS.get(this._key('recent')) || '').split(',').map(themeIdOf)
      .filter((x) => offered.includes(x as ThemeId) && !pinned.includes(x as ThemeId)).slice(0, 3) as ThemeId[];
  }
  /** The shown theme's code: built in (registry.ts) or loaded (loader.ts). */
  private get _def() { return codeOf(this._theme) || THEMES[0]; }
  /** Per-card scratch space for the theme's frame and tick hooks (the Reel keeps its reel angles here). */
  private _ts: Record<string, any> = {};
  private _cfgTheme(): ThemeId {
    const t = themeIdOf(this._config?.theme) as ThemeId;
    return this._offered().includes(t) ? t : this._themes()[0];
  }
  getCardSize() { return this._layout === 'mini' ? 1 : this._layout === 'compact' ? 6 : 9; }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 6 }; }

  /** Per-card storage key: the `key` option, or a hash of what identifies the card (its players). */
  private _key(k: string) {
    const c = this._config || ({} as CardConfig);
    const id = c.key || c.output_helper || c.entity || 'c' + hash(JSON.stringify([c.outputs, c.discovery?.source, c.discovery?.include, c.discovery?.also, c.discovery?.include_areas]));
    return `hifi_mpc_${k}:${id}`;
  }
  private _loadFonts() {
    if (document.getElementById('hifi-mpc-fonts')) return;
    const l = document.createElement('link'); l.id = 'hifi-mpc-fonts'; l.rel = 'stylesheet'; l.href = FONT_LINK;
    document.head.appendChild(l);
  }

  // ── lifecycle ──
  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener('click', this._closeMenu, true);
    for (const ev of TOUCH) document.addEventListener(ev, this._onTouch, { capture: true, passive: true });
    this._touch = Date.now();
    this._wallT = window.setInterval(this._wallCheck, 15_000);
    WebPlayer.subs.add(this._wpSub);
    // the browser player's saved queue: a refused address is looked up again (any card will do: they share `hass`)
    WebPlayer.resolver = (ref) => lookUpTrack(this.hass, ref);
    this._ro = new ResizeObserver(() => this._measure());
    this._ro.observe(this);
    if (this._config?.pause_offscreen !== false && 'IntersectionObserver' in window) {
      this._io = new IntersectionObserver((e) => { this._visible = e.some((x) => x.isIntersecting); });
      this._io.observe(this);
    }
    this._raf = requestAnimationFrame((t) => this._frame(t));
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('click', this._closeMenu, true);
    for (const ev of TOUCH) document.removeEventListener(ev, this._onTouch, { capture: true });
    clearInterval(this._wallT); this._wallT = 0;
    WebPlayer.subs.delete(this._wpSub);
    this._ro?.disconnect(); this._io?.disconnect();
    cancelAnimationFrame(this._raf); this._raf = 0;
  }
  private _measure() {
    const w = this.clientWidth || this.getBoundingClientRect().width;
    if (!w) return;
    this._width = w;
    const c = this._config;
    let l: 'wide' | 'compact' | 'mini';
    if (c.layout && c.layout !== 'auto') l = c.layout;
    else {
      // a little hysteresis so a scrollbar appearing does not flip the layout back and forth
      const cur = this._layout, wideAt = cur === 'wide' ? 880 : 900, compactAt = cur === 'mini' ? 490 : 480;
      l = w >= wideAt ? 'wide' : w >= compactAt ? 'compact' : 'mini';
    }
    const stageH = this._def.stageH ?? SH;
    if (l === 'wide' && c.max_height && (w / SW) * stageH > c.max_height) l = 'compact';
    this._layout = l;
    this._scale = w / SW;
    const st = this.renderRoot.querySelector<HTMLElement>('.st'), wrap = this.renderRoot.querySelector<HTMLElement>('.wrap');
    if (st && wrap) { st.style.transform = `scale(${this._scale})`; wrap.style.height = `${stageH * this._scale}px`; }
  }

  protected override willUpdate(ch: PropertyValues) {
    if (!this.hass || !this._config) return;
    if (ch.has('hass') || ch.has('_config')) {
      this._t = localizer(this.hass, this._config.language);
      let outs = buildOutputs(this.hass, this._config);
      outs.forEach((o) => { o.na = !o.browser && (!this.hass!.states[o.entity!] || this.hass!.states[o.entity!].state === 'unavailable'); });
      if (this._config.unavailable === 'hide') outs = outs.filter((o) => !o.na || o.id === this._selId);
      this._outputs = outs;
      this._resolveSel();
    }
  }
  private _resolveSel() {
    const c = this._config, outs = this._outputs;
    if (!outs.length) { this._selId = undefined; return; }
    if (c.output_helper) {
      // follow the helper only when its state actually changes (another card or an automation picked an output)
      const v = this.hass?.states[c.output_helper]?.state;
      if (v !== this._helperSeen) {
        this._helperSeen = v;
        const o = outs.find((x) => x.name === v || x.id === v);
        if (o) { this._selId = o.id; return; }
      }
    }
    if (this._selId && outs.some((o) => o.id === this._selId)) return;
    const saved = c.remember_output !== false ? LS.get(this._key('out')) : null;
    const d = outs.find((o) => o.id === saved)
      || outs.find((o) => o.id === c.default_output || o.name === c.default_output)
      || outs.find((o) => !o.browser && this.hass?.states[o.entity!]?.state === 'playing')
      || outs.find((o) => !o.na) || outs[0];
    this._selId = d.id;
  }
  private _out(): Output | undefined { return this._outputs.find((o) => o.id === this._selId); }
  private _view(o?: Output): PlayerView {
    if (!o) return { state: 'unavailable', attributes: {} };
    if (o.browser) return WebPlayer.state();
    return this.hass?.states[o.entity!] || { state: 'unavailable', attributes: {} };
  }
  private _caps(o?: Output): Caps { return o?.browser ? BROWSER_CAPS : caps(this._view(o).attributes.supported_features); }

  // ── actions ──
  private _pick(i: number) {
    const o = this._outputs[i]; if (!o) return;
    this._selId = o.id; this._pend = null;
    if (this._config.remember_output !== false) LS.set(this._key('out'), o.id);
    if (this._config.output_helper) {
      this._helperSeen = this.hass?.states[this._config.output_helper]?.state;
      const opts: string[] = this.hass?.states[this._config.output_helper]?.attributes.options || [];
      const opt = opts.find((x) => x === o.name) || opts.find((x) => x === o.id);
      if (opt) void this.hass!.callService('input_select', 'select_option', { entity_id: this._config.output_helper, option: opt });
    }
  }
  private _setTheme(t: ThemeId) {
    if (this._config.remember_theme !== false) LS.set(this._key('theme'), `${this._cfgTheme()}|${t}`);
    // the menu's "Recent": kept per browser (pinned themes belong to the card's configuration)
    const was = String(LS.get(this._key('recent')) || '').split(',').filter((x) => x && x !== t);
    LS.set(this._key('recent'), [t, ...was].slice(0, 8).join(','));
    this._useTheme(t);
  }
  /** Shows a theme: at once if the card has its code, else after its file has loaded (until then the current theme
   * stays; on a new card, Streamer). If the file can't be loaded, the card says so and keeps the current theme. */
  private _useTheme(t: ThemeId) {
    this._want = t;
    this._themeNote = '';
    if (codeOf(t)) { this._theme = t; return; }
    if (!codeOf(this._theme)) this._theme = THEMES[0].id;
    loadTheme(t).then(
      () => { if (this._want === t) this._theme = t; },
      (e) => {
        if (this._want !== t) return;
        console.warn(`hifi-music-player-card: theme "${t}"`, e);
        this._themeNote = this._t('theme_missing', { theme: this._t(t), file: fileOf(t) || t });
      });
  }
  private _pos() {
    let p = this._pos0 || 0;
    if (this._state === 'playing') p += (Date.now() - this._posT) / 1000;
    return this._dur ? Math.min(this._dur, p) : p;
  }
  private _seekTo(p: number) {
    const o = this._out(); if (!o) return;
    if (o.browser) { WebPlayer.cmd('seek', p); return; }
    void this.hass!.callService('media_player', 'media_seek', { entity_id: o.entity, seek_position: Math.max(0, p) });
  }
  private _onSeek = (e: MouseEvent) => {
    if (!this._dur || !this._caps(this._out()).seek) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this._seekTo(clamp((e.clientX - r.left) / r.width, 0, 1) * this._dur);
  };
  /** Seek bar from the keyboard: ← → by the skip steps, Home / End to the start / end. */
  private _onSeekKey = (e: KeyboardEvent) => {
    if (!this._caps(this._out()).seek) return;
    const sk = this._skip(), p = this._pos();
    const to = ({ ArrowLeft: p - sk.back, ArrowDown: p - sk.back, ArrowRight: p + sk.forward, ArrowUp: p + sk.forward, Home: 0, End: this._dur ? this._dur - 5 : undefined } as Record<string, number | undefined>)[e.key];
    if (to === undefined) return;
    e.preventDefault();
    this._seekTo(clamp(to, 0, this._dur || to));
  };
  private _keyAction = (k: string) => {
    const o = this._out(); if (!o) return;
    const a = this._view(o).attributes, sk = this._skip();
    if (k === 'light') { this._light = !this._light; LS.set(this._key('light'), this._light ? '1' : '0'); return; }
    if (k === 'fav') {
      // a station the card knows: added to or removed from the user's stations
      const stn = this._stationNow(o, a), lib = this._lib() as (HTMLElement & { setStation?(k: string, it: unknown, on: boolean): Promise<void> }) | null;
      if (stn && lib?.setStation) { void lib.setStation(stn.k, stn.it, !stn.on).then(() => { this._tick++; }); return; }
      // a track the card knows: the user's Liked, and on a Music Assistant player also its favourites (which can't be taken back)
      const trk = this._trackNow(o), ll = lib as (HTMLElement & { setLiked?(r: unknown, on: boolean): Promise<void> }) | null;
      if (trk && ll?.setLiked) {
        void ll.setLiked(trk.it, !trk.on).then(() => { this._tick++; });
        const fb = this._favBtn(o);
        if (!trk.on && fb) void this.hass!.callService('button', 'press', { entity_id: fb });
        return;
      }
      const b = this._favBtn(o); if (!b) return;
      void this.hass!.callService('button', 'press', { entity_id: b });
      this._favKey = `${o.entity}|${a.media_title}`; this._tick++;
      return;
    }
    if (k === 'keep') {
      const s = this._songNow(o, a);
      if (s) void this._songLib()?.setSong(s.song, !s.kept).then(() => { this._tick++; });
      return;
    }
    if (k === 'toggle') k = this._state === 'playing' ? (this._caps(o).pause ? 'pause' : 'stop') : 'play';
    if (o.browser) {
      if (k === 'rew') WebPlayer.cmd('seek', this._pos() - sk.back);
      else if (k === 'ff') WebPlayer.cmd('seek', this._pos() + sk.forward);
      else if (k === 'shuffle') WebPlayer.setShuffle(!WebPlayer.shuffle);
      else if (k === 'repeat') WebPlayer.setRepeat(({ off: 'all', all: 'one', one: 'off' } as const)[WebPlayer.repeat]);
      else if (k === 'volup' || k === 'voldown') this._sendVol(clamp((this._vol ?? 0) + (k === 'volup' ? 1 : -1) * this._step(), 0, 1));
      else WebPlayer.cmd(k);
      return;
    }
    const svc = (s: string, d: Record<string, any> = {}) => this.hass!.callService('media_player', s, { entity_id: o.entity, ...d });
    const map: Record<string, () => unknown> = {
      prev: () => svc('media_previous_track'), next: () => svc('media_next_track'),
      play: () => svc('media_play'), pause: () => svc('media_pause'), stop: () => svc('media_stop'),
      rew: () => svc('media_seek', { seek_position: Math.max(0, this._pos() - sk.back) }),
      ff: () => svc('media_seek', { seek_position: this._pos() + sk.forward }),
      shuffle: () => svc('shuffle_set', { shuffle: !a.shuffle }),
      repeat: () => svc('repeat_set', { repeat: ({ off: 'all', all: 'one', one: 'off' } as Record<string, string>)[a.repeat || 'off'] }),
      mute: () => svc('volume_mute', { is_volume_muted: !a.is_volume_muted }),
      volup: () => (this._caps(o).volSet && this._vol != null ? this._sendVol(clamp(this._vol + this._step(), 0, 1)) : svc('volume_up')),
      voldown: () => (this._caps(o).volSet && this._vol != null ? this._sendVol(clamp(this._vol - this._step(), 0, 1)) : svc('volume_down')),
    };
    map[k]?.();
  };
  // ── wall-tablet mode ──
  /** Someone used the page. A tap outside this card's own wall view closes it (with two cards, one tap gives the dashboard back). */
  private _onTouch = (e: Event) => {
    this._touch = Date.now();
    const own = this._wall && e.type === 'pointerdown' ? this.renderRoot.querySelector('.wall') : null;
    if (own && !e.composedPath().includes(own)) this._wall = false;
  };
  /** The selected player's raw state. */
  private _raw() { return this.hass && this._outputs.length ? this._view(this._out()).state : 'idle'; }
  /** The selected player's status, as the themes see it. */
  private _status(): Status {
    const s = this._raw();
    return s === 'playing' ? 'playing' : s === 'paused' ? 'paused' : s === 'unavailable' ? 'unavailable' : 'idle';
  }
  /** Every 15 s: open the wall view when it's due, close it when the player stopped, move the clock and the shift on. */
  private _wallCheck = () => {
    if (!this._config || !this.hass) return;
    const st = this._status();
    if (this._wall) { if (!wallKeep(this._raw())) this._wall = false; else this._tick++; }
    else if (wallDue(this._touch, Date.now(), this._config.wall_mode, st)) this._wall = true;
  };
  private _wallClose = () => { this._wall = false; this._touch = Date.now(); };
  // ── connecting / buffering / failed ──
  /** A speaker's connection state, reported by the media browser after it sent something to play. */
  private _sp?: { out: string; phase: Phase };
  private _onPhase = (e: Event) => {
    const d = (e as CustomEvent).detail as { out?: string; phase: Phase | null };
    this._sp = d.phase && d.out ? { out: d.out, phase: d.phase } : undefined;
    this._tick++;
  };
  private _phaseOf(o?: Output): Phase | undefined {
    if (!o) return undefined;
    if (o.browser) { const p = WebPlayer.phase; return p && p.kind !== 'playing' ? p : undefined; }
    return this._sp?.out === o.id ? this._sp.phase : undefined;
  }
  private _phaseText(p: Phase) {
    const t = this._t, title = p.title || '—', secs = t('secs', { s: secsSince(p.t0) });
    if (p.kind === 'connecting') return `${t('connecting', { title })} · ${secs}`;
    if (p.kind === 'buffering') return `${t('buffering', { title })} · ${p.ready ? t('ready', { s: p.ready.toFixed(1) }) : secs}`;
    if (p.kind === 'stalled') return `${t('reconnecting', { title })} · ${secs}`;
    const o = this._out();
    return t(FAIL_KEY[p.cause || 'unknown'] as any, { title, s: WebPlayer.timeoutS, output: o ? (o.browser ? t('this_browser') : o.name) : '—' }) + (p.detail ? ` ${p.detail}` : '');
  }
  private _lib() { return this.renderRoot.querySelector('hifi-library') as (HTMLElement & { replay(): void }) | null; }
  private _phaseVM(o?: Output) {
    const p = this._phaseOf(o), t = this._t;
    if (!p) return { phase: undefined, phaseText: '', phaseShort: '' };
    const short = t(p.kind === 'failed' ? 'st_failed' : p.kind === 'stalled' ? 'st_stalled' : p.kind === 'buffering' ? 'st_buffering' : 'st_connecting').toLocaleUpperCase('el') + (p.kind === 'failed' ? '' : '…');
    const base = { phase: p, phaseText: this._phaseText(p), phaseShort: short };
    if (p.kind !== 'failed') return base;
    if (o?.browser) {
      // a speaker to play on instead, when the browser itself is the problem
      const sp = this._outputs.find((x) => !x.browser && !x.na && x.ma) || this._outputs.find((x) => !x.browser && !x.na);
      const lib = this._lib();
      return {
        ...base, phaseRetry: p.cause === 'notfound' ? (lib ? () => this._lib()?.replay() : undefined) : () => WebPlayer.retry(), phaseOther: () => WebPlayer.otherStream(), phaseDismiss: () => WebPlayer.dismiss(),
        phasePlayOn: sp && lib ? { name: sp.name, go: async () => { WebPlayer.dismiss(); WebPlayer.cmd('stop'); this._pick(this._outputs.indexOf(sp)); await this.updateComplete; this._lib()?.replay(); } } : undefined,
      };
    }
    return { ...base, phaseRetry: this._lib() ? () => { this._sp = undefined; this._lib()?.replay(); } : undefined, phaseDismiss: () => { this._sp = undefined; this._tick++; } };
  }

  // ── speakers: groups and moving the music ──
  private _grouping(o?: Output) { return !!o?.entity && !o.browser && ((Number(this.hass?.states[o.entity]?.attributes?.supported_features) || 0) & F.GROUPING) === F.GROUPING; }
  /** Other speakers this one can play together with (same integration, grouping supported, online). */
  private _joinable(o?: Output) { return this._grouping(o) ? this._outputs.filter((x) => x.id !== o!.id && !x.na && this._grouping(x) && x.integration === o!.integration) : []; }
  /** Speakers the music can move to: Music Assistant moves a queue between its own players. */
  private _movable(o?: Output) { return o?.ma ? this._outputs.filter((x) => x.id !== o.id && !x.na && x.ma && x.entity) : []; }
  private _spkAvail(o?: Output) { return this._joinable(o).length > 0 || this._movable(o).length > 0; }
  private _members(o?: Output): string[] { const m = o?.entity ? this.hass?.states[o.entity]?.attributes?.group_members : undefined; return Array.isArray(m) ? m : []; }
  private async _join(o: Output, x: Output, on: boolean) {
    try {
      if (on) await this.hass!.callService('media_player', 'join', { entity_id: o.entity, group_members: [...new Set([...this._members(o).filter((e) => e !== o.entity), x.entity])] });
      else await this.hass!.callService('media_player', 'unjoin', { entity_id: x.entity });
    } catch (e: any) { this._spkMsg = String(e?.message || e); this._tick++; }
  }
  private async _move(o: Output, x: Output) {
    try {
      await this.hass!.callService('music_assistant', 'transfer_queue', { source_player: o.entity, auto_play: true }, { entity_id: x.entity });
      this._spk = false;
      this._pick(this._outputs.indexOf(x));
    } catch (e: any) { this._spkMsg = String(e?.message || e); this._tick++; }
  }
  private _spkMsg = '';
  /** Closes the gallery and gives the focus back to the theme button. */
  private _closeGallery() {
    this._gal = false;
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('.tbtn')?.focus());
  }
  private _speakers(vm: VM) {
    const o = vm.out, t = this._t;
    if (!o) return nothing;
    const join = this._joinable(o), move = this._movable(o), mem = this._members(o);
    const close = () => { this._spk = false; this._spkMsg = ''; };
    return html`<div class="dlg spk" role="dialog" aria-modal="true" aria-label=${t('speakers')} @click=${(e: Event) => { if (e.target === e.currentTarget) close(); }} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Escape') close(); }}>
      <div class="spk-in ${this._theme}">
        <div class="spk-h"><b>${t('speakers')}</b><button type="button" class="dlg-x" aria-label=${t('close')} @click=${close}>✕</button></div>
        ${join.length ? html`<div class="spk-s">${t('play_together', { output: vm.outName(o) })}</div>
          ${join.map((x) => { const on = mem.includes(x.entity!); return html`<label class="spk-r"><input type="checkbox" .checked=${live(on)} @change=${(e: Event) => this._join(o, x, (e.target as HTMLInputElement).checked)}><span>${vm.outName(x)}</span>${x.area ? html`<small>${x.area}</small>` : nothing}</label>`; })}` : nothing}
        ${move.length && vm.status !== 'idle' ? html`<div class="spk-s">${t('move_to')}</div>
          <div class="spk-m">${move.map((x) => html`<button type="button" class="spk-b" @click=${() => this._move(o, x)}>${vm.outName(x)}</button>`)}</div>` : nothing}
        ${this._spkMsg ? html`<div class="spk-err" role="alert">${this._spkMsg}</div>` : nothing}
      </div></div>`;
  }
  private _eqPanel() {
    const t = this._t, e = WebPlayer.eq, now = preset(e.g), close = () => { this._eq = false; };
    const set = (g: number[], loud = e.loud) => WebPlayer.setEq({ g, loud });
    const key = (label: string, on: boolean, go: () => void) => html`<button type="button" class="spk-b" aria-pressed=${on} @click=${go}>${label}</button>`;
    return html`<div class="dlg spk eqp" role="dialog" aria-modal="true" aria-label=${t('equaliser')} @click=${(x: Event) => { if (x.target === x.currentTarget) close(); }} @keydown=${(x: KeyboardEvent) => { if (x.key === 'Escape') close(); }}>
      <div class="spk-in ${this._theme}">
        <div class="spk-h"><b>${t('equaliser')} · ${t('this_browser')}</b><button type="button" class="dlg-x" aria-label=${t('close')} @click=${close}>✕</button></div>
        ${WebPlayer.eqBlocked() ? html`<div class="spk-err" role="status">${t('eq_blocked')}</div>` : nothing}
        <div class="spk-m">${(Object.keys(PRESETS) as EqPreset[]).map((k) => key(t(`eq_${k}`), now === k, () => set([...PRESETS[k]])))}</div>
        <div class="eq-b">${BANDS.map((hz, i) => { const name = hz < 1000 ? `${hz} Hz` : `${hz / 1000} kHz`, v = e.g[i], db = `${v > 0 ? '+' : ''}${v}`; return html`<label><b>${db}</b><span><input type="range" min=${-EQ_MAX} max=${EQ_MAX} step="1" .value=${String(v)}
          aria-label=${name} aria-valuetext="${db} dB" aria-orientation="vertical" @input=${(x: Event) => set(e.g.map((y, j) => (j === i ? +(x.target as HTMLInputElement).value : y)))}></span>${name}</label>`; })}</div>
        <div class="spk-m">${WebPlayer.hasVolume ? key(t('loudness'), e.loud, () => set(e.g, !e.loud)) : nothing}<button type="button" class="spk-b eq-r" @click=${() => WebPlayer.setEq(FLAT)}>${t('reset')}</button></div>
        ${WebPlayer.hasVolume ? html`<div class="eq-n">${t('loudness_note')}</div>` : nothing}
      </div></div>`;
  }
  /** Music Assistant's "Favorite current song" button of the player's device, if there is one. */
  private _favKey = '';
  /** The user's stations (names and logos), as the library last told: for the ♡ key, the artwork and the tuner dial. */
  private _stations: { t: string; logo?: string }[] = [];
  private _onStations = (e: Event) => { this._stations = (e as CustomEvent).detail?.list || []; this._tick++; };
  /** The live station playing on `o`, when the library knows it (played from the card, or one of the user's stations). */
  private _stationNow(o: Output | undefined, a: Record<string, any>): { k: string; it: unknown; on: boolean } | null {
    if (!o || this._dur || (this._state !== 'playing' && this._state !== 'paused')) return null;
    const lib = this._lib() as (HTMLElement & { stationNow?(texts: unknown[]): { k: string; it: unknown; on: boolean } | null }) | null;
    return lib?.stationNow?.([a.media_title, a.media_artist, a.media_album_name, a.media_channel, a.source]) ?? null;
  }
  /** The track playing on `o`, when the library knows it (played from the card, or in Liked). */
  private _trackNow(o: Output | undefined): { k: string; it: unknown; on: boolean } | null {
    if (!o || (this._state !== 'playing' && this._state !== 'paused')) return null;
    const lib = this._lib() as (HTMLElement & { trackNow?(): { k: string; it: unknown; on: boolean } | null }) | null;
    return lib?.trackNow?.() ?? null;
  }
  private _tapeSeen?: { id: string; side?: string; turn: boolean; i: number };
  private _tapeSpan?: { at: number; len: number };
  /** The user's mixtape the playing track is on (Cassette Deck): carried by This browser's queue, looked up for a speaker. */
  private _tapeNow(o: Output | undefined, a: Record<string, any>): VM['tape'] {
    this._tapeSpan = undefined;
    if (this._theme !== 'cassette' || !o || (this._state !== 'playing' && this._state !== 'paused')) return undefined;
    const seen = this._tapeSeen, lib = this._lib() as (HTMLElement & { flipTape?(id: string, side: 'A' | 'B'): Promise<void> }) | null;
    let x: TapeTag | undefined, mix: boolean, i = 0;
    if (o.browser) { x = WebPlayer.cur()?.tape; mix = WebPlayer.shuffle; } else {
      const r = runOn(o.entity!);
      i = r ? tapeAt(r, { id: a.media_content_id && String(a.media_content_id), title: a.media_title, artist: a.media_artist }, seen?.id === r.id ? seen.i : 0) : -1;
      if (i >= 0) x = tapeTag(r!, i);
      mix = !!r?.mix || !!a.shuffle;
    }
    if (!x) return undefined;
    const { id, name, paper, both } = x, side = mix ? undefined : x.side, other = x.side === 'A' ? 'B' : 'A', c = this._config;
    // the cassette turns over when the music goes on to the other side
    const same = seen?.id === id && !!seen.side && !!side;
    const turn = same && (seen!.side === side ? seen!.turn : c.transitions !== false && c.reduced_motion !== true);
    this._tapeSeen = { id, side, turn, i };
    if (side && x.len) this._tapeSpan = { at: x.at!, len: x.len };
    const q = o.browser ? WebPlayer.queue.findIndex((y) => y.tape?.id === id && y.tape.side === other) : -1;
    const flip = !side || !both ? undefined : q >= 0 ? () => WebPlayer.jump(q) : lib?.flipTape ? () => { void lib.flipTape!(id, other); } : undefined;
    return { name, paper, side, both, turn, flip };
  }
  private _songLib() { return this._lib() as (HTMLElement & { setSong(s: Omit<Song, 'at'>, on: boolean): Promise<void>; songKept(k: string): boolean }) | null; }
  /** The song the station playing on `o` is sending, and whether the user kept it. */
  private _songNow(o: Output | undefined, a: Record<string, any>): { song: Omit<Song, 'at'>; kept: boolean } | null {
    const lib = this._songLib();
    if (!o || !lib?.songKept || this._dur || (this._state !== 'playing' && this._state !== 'paused')) return null;
    const song = radioSong(a, !!o.browser, this._presets().map((p) => p.name));
    return song && { song, kept: lib.songKept(song.k) };
  }
  /** The logo of one of the user's stations, when it is the one playing. */
  private _stationLogo(a: Record<string, any>): string | undefined {
    const i = presetIndex(this._stations.map((s) => ({ name: s.t })), a.media_title, a.media_artist, a.media_album_name, a.media_channel, a.media_content_id, a.source);
    return i >= 0 ? this._stations[i].logo : undefined;
  }
  private _favCache = new Map<string, string | undefined>();
  private _favBtn(o?: Output): string | undefined {
    if (!o?.entity || o.browser || !o.ma || !this.hass) return undefined;
    if (!this._favCache.has(o.entity)) {
      const dev = this.hass.entities?.[o.entity]?.device_id;
      const b = dev ? Object.values(this.hass.entities || {}).find((e) => e.device_id === dev && e.platform === 'music_assistant' && e.entity_id.startsWith('button.') && /favou?rite/i.test(e.entity_id)) : undefined;
      this._favCache.set(o.entity, b?.entity_id);
    }
    return this._favCache.get(o.entity);
  }
  private _skip() { return { back: this._config.skip?.back ?? 10, forward: this._config.skip?.forward ?? 30 }; }
  private _step() { return this._config.volume?.step ?? 0.02; }
  private _maxVol() { return clamp(this._config.volume?.max ?? 1, 0.05, 1); }

  // ── volume knob ──
  private _sendVol(v: number) {
    const o = this._out(); if (!o) return;
    v = Math.round(clamp(v, 0, this._maxVol()) * 100) / 100;
    this._pend = { v, t: Date.now(), ent: o.id };
    this._vol = v; this._paintKnob();
    if (o.browser) { WebPlayer.setVol(v); return; }
    void this.hass!.callService('media_player', 'volume_set', { entity_id: o.entity, volume_level: v });
  }
  private _stepOnly() { const o = this._out(); const c = this._caps(o); return !c.volSet && c.volStep; }
  /** Level from a pointer x position on a horizontal segment bar, snapped to its segments. */
  private _barLevel(bar: HTMLElement, x: number) {
    const r = bar.getBoundingClientRect(), n = bar.querySelectorAll('[data-vseg]').length || 1;
    const f = clamp((x - r.left) / r.width, 0, 1);
    return clamp(Math.ceil(f * n) / n * this._maxVol(), 0, this._maxVol());
  }
  private _bindKnobs() {
    const root = this.renderRoot as ShadowRoot;
    let y0 = 0, v0 = 0, el: HTMLElement | null = null, acc = 0;
    root.addEventListener('pointerdown', (e: Event) => {
      const pe = e as PointerEvent, k = (pe.target as HTMLElement).closest<HTMLElement>('[data-vk]'); if (!k) return;
      pe.preventDefault(); el = k; k.setPointerCapture(pe.pointerId); y0 = pe.clientY; acc = 0;
      if (this._stepOnly()) return;
      // a horizontal segment bar (Helm): the pointer position sets the level, and dragging along it follows
      if (k.dataset.vk === 'h') { this._drag = true; this._vol = this._barLevel(k, pe.clientX); this._paintKnob(); return; }
      if (this._vol == null) { el = null; return; }
      this._drag = true; v0 = this._vol; this._paintKnob();
    });
    root.addEventListener('pointermove', (e: Event) => {
      const pe = e as PointerEvent; if (!el) return;
      const sc = this._layout === 'wide' ? this._scale : 1;
      if (this._stepOnly()) { acc += (y0 - pe.clientY); y0 = pe.clientY; while (Math.abs(acc) > 24) { this._keyAction(acc > 0 ? 'volup' : 'voldown'); acc -= Math.sign(acc) * 24; } return; }
      if (el.dataset.vk === 'h') { this._vol = this._barLevel(el, pe.clientX); this._paintKnob(); return; }
      // a vertical slider moves as far as the pointer; a knob turns fully over 180 px
      this._vol = clamp(v0 + (y0 - pe.clientY) / ((el.dataset.vk === 'v' ? el.clientHeight : 180) * sc) * this._maxVol(), 0, this._maxVol()); this._paintKnob();
    });
    const end = () => { if (!el) return; el = null; if (!this._drag) return; this._drag = false; this._sendVol(this._vol ?? 0); };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    let wt = 0;
    const nudge = (d: number) => {
      if (this._stepOnly() || this._vol == null) { this._keyAction(d > 0 ? 'volup' : 'voldown'); return; }
      this._vol = clamp(this._vol + d, 0, this._maxVol()); this._pend = { v: this._vol, t: Date.now(), ent: this._selId! }; this._paintKnob();
      clearTimeout(wt); wt = window.setTimeout(() => this._sendVol(this._vol ?? 0), 300);
    };
    root.addEventListener('wheel', (e: Event) => {
      const we = e as WheelEvent; if (!(we.target as HTMLElement).closest('[data-vk]')) return;
      we.preventDefault(); nudge(we.deltaY < 0 ? this._step() : -this._step());
    }, { passive: false });
    root.addEventListener('keydown', (e: Event) => {
      const ke = e as KeyboardEvent; if (!(ke.target as HTMLElement).closest('[data-vk]')) return;
      const s = this._step();
      const d = ({ ArrowUp: s, ArrowRight: s, ArrowDown: -s, ArrowLeft: -s, PageUp: s * 5, PageDown: -s * 5 } as Record<string, number>)[ke.key];
      if (d) { ke.preventDefault(); nudge(d); }
    });
  }
  private _syncVol() {
    if (this._drag) return;
    const o = this._out(); const a = this._view(o).attributes;
    const real = typeof a.volume_level === 'number' ? a.volume_level : null;
    const p = this._pend, to = (this._config.volume?.confirm_timeout ?? 20) * 1000;
    if (p && (p.ent !== o?.id || (real != null && Math.abs(real - p.v) < 0.02) || Date.now() - p.t > to)) this._pend = null;
    this._vol = this._pend ? this._pend.v : real;
  }
  private _paintKnob() {
    const v = this._vol, max = this._maxVol(), step = this._stepOnly();
    const pend = !!(this._drag || this._pend || v == null);
    const f = v == null ? 0 : clamp(v / max, 0, 1);
    const acc = this._accent();
    this.renderRoot.querySelectorAll<HTMLElement>('[data-vk]').forEach((k) => {
      const ki = k.querySelector<HTMLElement>('.ki'); if (ki) ki.style.transform = `rotate(${-135 + 270 * f}deg)`;
      if (k.dataset.vk === 'v') k.style.setProperty('--vf', f.toFixed(4));
      k.classList.toggle('kpend', pend && !step); k.classList.toggle('kstep', step);
      k.setAttribute('aria-valuenow', String(Math.round((v ?? 0) * 100)));
    });
    this.renderRoot.querySelectorAll('[data-ring]').forEach((r) => {
      r.querySelectorAll<SVGCircleElement>('[data-rl]').forEach((c) => {
        const on = v != null && +c.dataset.rl! / 26 <= f + 1e-6;
        c.setAttribute('fill', on ? (pend ? '#8b9096' : acc) : 'rgba(128,128,128,.18)');
        c.style.filter = on && !pend ? `drop-shadow(0 0 3px ${acc})` : '';
      });
    });
    this.renderRoot.querySelectorAll<HTMLElement>('[data-vseg]').forEach((e) => {
      const n = e.parentElement?.querySelectorAll('[data-vseg]').length || 1;
      e.style.opacity = v != null && +e.dataset.vseg! / n < f - 1e-6 ? (pend ? '.55' : '1') : '.16';
    });
    this.renderRoot.querySelectorAll('[data-k="vv"]').forEach((e) => { e.textContent = step ? this._t('step_only') : v == null ? '—' : String(Math.round(v * 100)); });
  }

  /** Accent colour as a concrete colour: CSS variables are resolved, anything unusable falls back to the theme colour. */
  private _accent() {
    const def = metaOf(this._theme).accent;
    let a = this._config.accent == null ? '' : String(this._config.accent).trim();
    const v = /^var\(\s*(--[\w-]+)/.exec(a);
    if (v) a = getComputedStyle(this).getPropertyValue(v[1]).trim();
    if (/^[0-9a-f]{6}$/i.test(a)) a = '#' + a;
    return a && CSS.supports('color', a) ? a : def;
  }
  private _mode(): 'dark' | 'light' {
    const m = this._config.mode || 'dark';
    if (m === 'auto') return this.hass?.themes?.darkMode === false ? 'light' : 'dark';
    return m === 'light' ? 'light' : 'dark';
  }
  private _show = (k: string) => {
    const s = this._config.show || {};
    if (k === 'theme_switch') return this._config.theme_switch !== false && s.theme_switch !== false;
    return (s as Record<string, boolean | undefined>)[k] !== false;
  };

  // ── frame loop: progress + meters ──
  private _frame(t: number) {
    if (!this._raf) return;
    this._raf = requestAnimationFrame((x) => this._frame(x));
    if (!this.hass || !this._visible || document.hidden) return;
    if (t - this._ct > 250) {
      this._ct = t;
      const pos = this._pos(), dur = this._dur, p = dur ? clamp(pos / dur, 0, 1) : 0;
      const live = !dur && this._state === 'playing';
      if (this._radio) { this._radioTimes(); } else {
      this.renderRoot.querySelectorAll<HTMLElement>('[data-k="el"]').forEach((e) => { e.textContent = fmt(pos); });
      this.renderRoot.querySelectorAll<HTMLElement>('[data-k="rm"]').forEach((e) => { e.textContent = dur ? '-' + fmt(dur - pos) : live ? this._t('live').toLocaleUpperCase('el') : ''; });
      this.renderRoot.querySelectorAll<HTMLElement>('[data-k="cel"]').forEach((e) => { e.textContent = fmt(pos); });
      this.renderRoot.querySelectorAll<HTMLElement>('[data-k="crm"]').forEach((e) => { e.textContent = dur ? '-' + fmt(dur - pos) : ''; });
      }
      this.renderRoot.querySelectorAll<HTMLElement>('[data-k="pfill"],[data-k="cfill"]').forEach((e) => { const w = e.dataset.w!; e.style.width = w === '%' ? `${p * 100}%` : `${p * +w}px`; });
      this._def.frame?.({ root: this.renderRoot, p: this._radio ? 0.5 : p, secs: this._radio ? (Date.now() - this._air0) / 1000 : pos, tape: this._tapeSpan, state: this._ts });
      this.renderRoot.querySelectorAll<HTMLElement>('[data-k="pdot"]').forEach((e) => { e.style.left = `${p * +e.dataset.w! - 6}px`; });
      // the seek bar as a slider for keyboards and screen readers
      const ph = this._phaseOf(this._out());
      if (ph) this.renderRoot.querySelectorAll<HTMLElement>('[data-k="ph"]').forEach((e) => { e.textContent = this._phaseText(ph); });
      this.renderRoot.querySelectorAll<HTMLElement>('[data-sk]').forEach((e) => {
        e.setAttribute('aria-valuemax', String(Math.round(dur))); e.setAttribute('aria-valuenow', String(Math.round(Math.min(pos, dur || pos))));
        e.setAttribute('aria-valuetext', dur ? `${fmt(pos)} / ${fmt(dur)}` : fmt(pos));
      });
      if (this._pend) { this._syncVol(); this._paintKnob(); }
    }
    if (t - this._mt > 45) { this._mt = t; this._meters(); }
  }
  /** The theme's tick hook (the Reel turns its reels): `moving` while playing, with no connecting/failed phase and motion allowed. */
  private _themeTick() {
    const tick = this._def.tick;
    if (!tick) return;
    const c = this._config, still = c.reduced_motion === true || (c.reduced_motion !== false && this._rm?.matches);
    tick({ root: this.renderRoot, moving: !still && this._state === 'playing' && !this._phaseOf(this._out()), state: this._ts });
  }
  /** Radio mode: listening time and the clock where the track times were. */
  private _radioTimes() {
    const [hh, mm, ss] = hhmmss(new Date()), air = fmt((Date.now() - this._air0) / 1000), oa = this._t('on_air').toLocaleUpperCase('el');
    const set = (k: string, v: string) => this.renderRoot.querySelectorAll<HTMLElement>(`[data-k="${k}"]`).forEach((e) => { if (e.textContent !== v) e.textContent = v; });
    if (this._def.radioClock && this._layout === 'wide') { set('el', `${hh}:${mm}`); set('rm', air); }
    else { set('el', `${oa} ${air}`); set('rm', `${hh}:${mm}:${ss}`); }
    set('cel', `${hh}:${mm}`); set('crm', `:${ss}  ${oa} ${air}`);
  }
  private _motion(): 'real' | 'animated' | 'off' {
    const c = this._config;
    const reduce = c.reduced_motion === true || (c.reduced_motion !== false && this._rm?.matches);
    if (c.visualizer === 'off' || reduce) return 'off';
    return c.visualizer === 'animated' ? 'animated' : 'real';
  }
  private _meters() {
    const m = this._m, playing = this._state === 'playing', mode = this._motion();
    const B = this._layout === 'wide' ? this._def.meterBars : 72;
    const lv = this._out()?.browser ? WebPlayer.levels(B) : null;
    this._themeTick();
    if (this._radioCheck(lv)) { this._radioMeters(); return; }
    const real = mode !== 'off' ? lv : null;
    const fake = mode === 'animated' && playing && !real;
    const tgt = () => (fake ? 0.55 + Math.random() * 0.4 : 0);
    m.l = real ? Math.max(real.l, m.l * 0.82) : fake ? m.l * 0.45 + tgt() * 0.55 : m.l * 0.7;
    m.r = real ? Math.max(real.r, m.r * 0.82) : fake ? m.r * 0.45 + tgt() * 0.55 : m.r * 0.7;
    const now = performance.now();
    if (m.l >= m.pl || m.r >= m.pr) m.pt = now;
    m.pl = Math.max(m.l, now - m.pt > 900 ? m.pl - 0.012 : m.pl); m.pr = Math.max(m.r, now - m.pt > 900 ? m.pr - 0.012 : m.pr);
    if (m.spec.length !== B) m.spec = new Array(B).fill(0);
    m.ph += 0.15;
    for (let b = 0; b < B; b++) {
      const f = b / B, base = 0.8 - 0.35 * f + 0.12 * Math.sin(f * 9 + m.ph);
      const tv = real ? real.spec[b] || 0 : fake ? clamp(base + (Math.random() - 0.4) * 0.55, 0, 1) : 0;
      m.spec[b] = tv > m.spec[b] ? m.spec[b] * 0.35 + tv * 0.65 : m.spec[b] * 0.8 + tv * 0.2;
    }
    // nothing moving: draw the resting state once, then stop redrawing until something plays
    const still = !real && !fake && m.l < 0.003 && m.r < 0.003 && m.pl < 0.003 && m.pr < 0.003 && Math.abs(m.nl) < 0.003 && Math.abs(m.nr) < 0.003 && m.spec.every((x) => x < 0.003);
    if (still && this._idle) return;
    this._idle = still;
    const root = this.renderRoot, acc = this._accent();
    const sty = specStyle(this._config.spectrum_style);
    root.querySelectorAll<HTMLCanvasElement>('[data-cv="spc"]').forEach((cv) => {
      const g = cv.getContext('2d'); if (!g) return;
      const W = cv.width, H = cv.height, pal = cv.dataset.pal;
      const sig = `${acc}|${(this._config.spectrum_colors || []).join(',')}|${H}`;
      if ((cv as any)._sig !== sig) {
        const cols = this._config.spectrum_colors?.length ? this._config.spectrum_colors.map(String) : pal === 's' ? [acc, acc, '#c8fff3', '#ffffff'] : pal === 'h' ? ['#99ccff', '#cc99ff', '#ffcc99', acc] : pal === 'w' ? ['#00e200', '#00e200', '#ffaa00', '#ff2200'] : [acc, '#ffc04d', '#fff0c8', '#ff3b30'];
        (cv as any)._paint = specPaint(g, H, cols, acc); (cv as any)._sig = sig;
      }
      cv.dataset.sty = sty;
      drawSpectrum(g, W, H, m.spec, sty, (cv as any)._paint);
    });
    root.querySelectorAll<HTMLCanvasElement>('[data-cv="mtr"]').forEach((mt) => {
      const g = mt.getContext('2d'); if (!g) return;
      const W = mt.width, N = 60, gap = 2, sw = (W - gap * (N - 1)) / N;
      g.clearRect(0, 0, W, mt.height);
      ([[m.l, m.pl, 0], [m.r, m.pr, 20]] as const).forEach(([lv, pk, y]) => {
        for (let i = 0; i < N; i++) { const f = i / N; g.globalAlpha = f < lv ? 1 : 0.1; g.fillStyle = f < 0.7 ? acc : f < 0.86 ? '#ffd166' : '#ff5a5a'; g.fillRect(i * (sw + gap), y, sw, 10); }
        g.globalAlpha = 1; if (pk > 0.02) { g.fillStyle = '#fff'; g.fillRect(Math.min(N - 1, Math.round(pk * N)) * (sw + gap), y, sw, 10); }
      });
    });
    this._bars(m.l, m.r);
    if (this._def.needles) {
      m.nl += (m.l - m.nl) * 0.18; m.nr += (m.r - m.nr) * 0.18;
      ([['L', m.nl], ['R', m.nr]] as const).forEach(([c, lv]) => root.querySelectorAll<SVGLineElement>(`[data-ndl="${c}"]`).forEach((n) => {
        n.setAttribute('transform', `rotate(${(-48 + lv * 90).toFixed(1)} ${n.getAttribute('x1')} ${n.getAttribute('y1')})`);
      }));
    }
  }

  /** Level bars of 26 segments (`data-lvl`): shows as many as the level, from the bottom. */
  private _bars(l: number, r: number) {
    this.renderRoot.querySelectorAll<HTMLElement>('[data-lvl]').forEach((e) => {
      const n = Math.round(clamp(e.dataset.lvl === 'L' ? l : r, 0, 1) * 26), clip = `inset(${(100 - n / 26 * 100).toFixed(2)}% 0 0 0)`;
      if (e.dataset.n !== String(n) || !e.style.clipPath) { e.dataset.n = String(n); e.style.clipPath = clip; }
    });
  }

  // ── track change animation ──
  private _txSeen?: { sel?: string; key: string; title: string; artist: string; album: string; art: string };
  private _tx?: VM['tx'];
  private _txN = 0;
  private _txTimer?: number;
  /**
   * The track shown until now, for about a second after the title or artist changes on the same output (not when
   * switching outputs, not on the first render, not with reduced motion or `transitions: false`).
   */
  private _trackChange(cur: { title: string; artist: string; album: string; art: string }): VM['tx'] {
    const key = `${cur.title}|${cur.artist}`, prev = this._txSeen, c = this._config;
    const reduce = c.reduced_motion === true || (c.reduced_motion !== false && this._rm?.matches);
    if (prev && prev.sel === this._selId && prev.key !== key && c.transitions !== false && !reduce) {
      this._tx = { id: ++this._txN, title: prev.title, artist: prev.artist, album: prev.album, art: prev.art };
      clearTimeout(this._txTimer);
      this._txTimer = window.setTimeout(() => { this._tx = undefined; this.requestUpdate(); }, 1100);
    } else if (prev && prev.sel !== this._selId) this._tx = undefined;
    this._txSeen = { sel: this._selId, key, ...cur };
    return this._tx;
  }
  private _buzz = () => { if (this._config.haptics !== false) try { navigator.vibrate?.(10); } catch { /* not supported */ } };

  // ── render ──
  private _vm(): VM {
    const t = this._t, o = this._out(), st = this._view(o), a = st.attributes;
    const state = st.state;
    this._state = state;
    this._dur = Number(a.media_duration) || 0;
    this._pos0 = Number(a.media_position) || 0;
    this._posT = a.media_position_updated_at ? Date.parse(a.media_position_updated_at) : Date.now();
    const status: Status = state === 'playing' ? 'playing' : state === 'paused' ? 'paused' : state === 'unavailable' ? 'unavailable' : 'idle';
    const live = !this._dur && (status === 'playing' || status === 'paused');
    const title = a.media_title || (status === 'unavailable' ? t('output_unavailable') : this._config.idle_text || t('nothing_playing'));
    const chips: [string, string][] = [];
    if (o?.browser) chips.push([t('this_browser').toLocaleUpperCase('el'), 't']); else if (a.app_name) chips.push([String(a.app_name).toLocaleUpperCase('el'), 't']);
    const q = this._show('quality') && (status === 'playing' || status === 'paused') ? this._fmt(a) : undefined;
    if (q?.codec) { chips.push([q.codec, '']); formatBadges(q).forEach((b) => chips.push([b, b === 'HI-RES' ? 't' : ''])); }
    else if (a.media_content_type) chips.push([String(a.media_content_type).toLocaleUpperCase('el'), '']);
    if (live) chips.push([t('live').toLocaleUpperCase('el'), 'a']);
    if (a.shuffle) chips.push([t('shuffle').toLocaleUpperCase('el'), '']);
    if (a.repeat && a.repeat !== 'off') chips.push([`${t('repeat').toLocaleUpperCase('el')} ${String(a.repeat).toLocaleUpperCase('el')}`, '']);
    if (a.is_volume_muted) chips.push([t('muted').toLocaleUpperCase('el'), 'a']);
    const an = String(a.app_name || '');
    const pic = a.entity_picture_local || a.entity_picture || '';
    const R = this._radio && live ? this._radioInfo(a, o, q ?? this._fmt(a)) : undefined;
    if (R) chips.splice(1, 0, [t('radio').toLocaleUpperCase('el'), '']);
    // a station on This browser: the song it sends, read from its stream
    const song = !R && o?.browser && live ? cleanSong(a.hifi_song, a.media_title) : '';
    const outs = this._outputs;
    const shown = {
      title: R ? R.song || R.station : song || String(title), artist: R ? (R.song ? R.station : '') : song ? String(a.media_title) : String(a.media_artist || ''),
      album: R ? (R.preset >= 0 ? t('preset_n', { n: String(R.preset + 1) }) : '') : String(a.media_album_name || ''),
      art: pic && this.hass?.hassUrl && pic.startsWith('/') ? this.hass.hassUrl(pic) : pic || (live && this._stationLogo(a)) || '',
    };
    return {
      t, outputs: outs, out: o, sel: Math.max(0, outs.findIndex((x) => x.id === this._selId)),
      status, ...shown, tx: this._trackChange(shown),
      radio: R, fmt: q,
      placeholder: this._config.placeholder_art,
      fmtLine: formatLine(q), fmtShort: formatShort(q), fmtBadges: formatBadges(q),
      themes: this._themes().map(metaOf), recent: this._recent().map(metaOf),
      allThemes: this._config.theme_gallery === false ? [] : CATALOGUE, openGallery: () => { this._menu = false; this._galQ = ''; this._galTag = ''; this._gal = true; },
      menuOpen: this._menu, toggleMenu: () => { this._menu = !this._menu; },
      toggleLibrary: () => { (this.renderRoot.querySelector('hifi-library') as any)?.toggle(); }, hasLibrary: !!this._libCfg(),
      setVol: (f) => this._sendVol(f * this._maxVol()),
      chips, short: live ? t('live').toLocaleUpperCase('el') : o?.browser ? 'BROWSER' : (an.length > 9 ? an.split(/\s+/).map((w) => w[0]).join('') : an).toLocaleUpperCase('el'),
      ...this._phaseVM(o),
      speakers: this._spkAvail(o), openSpeakers: () => { this._spk = true; },
      eq: o?.browser ? { on: !isFlat(WebPlayer.eq), open: () => { this._eq = true; } } : undefined,
      tape: this._tapeNow(o, a),
      ...((stn) => (stn ? { fav: true, faved: stn.on } : ((trk) => (trk ? { fav: true, faved: trk.on }
        : { fav: !!this._favBtn(o), faved: !!o && this._favKey === `${o.entity}|${a.media_title}` }))(this._trackNow(o))))(this._stationNow(o, a)),
      song: ((s) => (s ? { kept: s.kept } : undefined))(this._songNow(o, a)),
      caps: controlCaps(this._caps(o), a), shuffle: !!a.shuffle, repeat: String(a.repeat || 'off'), muted: !!a.is_volume_muted,
      light: this._light, brand: this._config.brand || '', model: this._config.model || '',
      show: this._show, themeSwitch: this._show('theme_switch'), theme: this._theme, skip: this._skip(),
      srcLine: o?.browser ? t('plays_in_tab') : [o?.area, this.hass?.states[o?.entity || '']?.attributes.friendly_name].filter(Boolean).join(' · '),
      key: this._keyAction, buzz: this._buzz, pick: (i) => this._pick(i), setTheme: (th) => this._setTheme(th), seek: this._onSeek, seekKey: this._onSeekKey,
      nextOutput: () => { const i = outs.findIndex((x) => x.id === this._selId); this._pick((i + 1) % outs.length); },
      outName: (x) => (x.browser ? (Array.isArray(this._config.outputs) ? x.name : t('this_browser')) : x.name + (x.entity && knownRadioOnly(x.entity) && isEcho(this.hass, x.entity) ? ` · ${this._config.alexa_fallback !== false && String(this._config.alexa_music).toLowerCase() !== 'none' ? 'ALEXA' : t('radio_tag')}` : '')),
    };
  }

  // ── radio mode ──
  /** Presets for the tuner dial: `radio_presets`, else the stations played recently in this browser (by name). */
  private _presets(): Preset[] {
    const c = this._config.radio_presets;
    if (Array.isArray(c) && c.length) return c.map((p) => (typeof p === 'string' ? { name: p } : p)).filter((p) => p && p.name);
    // the user's favourite stations, in the order added
    if (this._stations.length) return this._stations.slice(0, 12).map((s) => ({ name: s.t }));
    let rec: { t?: string; ctype?: string; id?: string }[] = [];
    try { rec = JSON.parse(LS.get(this._key('lib') + ':recent') || '[]'); } catch { /* none */ }
    const names = rec.filter((x) => x.t && (x.ctype === 'radio' || /radio/i.test(String(x.id || '')))).map((x) => String(x.t));
    return [...new Set(names)].slice(0, 8).sort((a, b) => a.localeCompare(b)).map((name) => ({ name }));
  }
  /** Station, song and stream details of a live stream. A song is shown only when the player reports one apart from the station. */
  private _fmt(a: Record<string, any>) { const o = this._out(); return playingFormat(this.hass!, a, () => this.requestUpdate(), o?.ma ? o.entity : undefined); }
  private _radioInfo(a: Record<string, any>, o: Output | undefined, f?: AudioFormat) {
    const presets = this._presets();
    const p = presetIndex(presets, a.media_title, a.media_artist, a.media_album_name, a.media_channel, a.media_content_id, a.source);
    const browser = !!o?.browser;
    const station = p >= 0 ? presets[p].name : String((browser ? a.media_title : a.media_channel || a.media_album_name || a.media_artist || a.media_title) || this._t('radio'));
    let song = browser ? cleanSong(a.hifi_song, station) : String(a.media_title || '');
    if (song && song.toLowerCase() === station.toLowerCase()) song = '';
    return { station, song, preset: p, stream: streamText(f), signal: browser ? this._t('buffer') : this._t('link') };
  }
  private _bufNow(): BufState {
    const o = this._out();
    if (o?.browser) { const b = WebPlayer.buffer(); return b ? bufferState(b.ahead, b.stall, this._config.radio_buffer || 20) : linkState('idle'); }
    return linkState(this._state);
  }
  /** Turns radio mode on or off; re-renders when it changes. */
  private _radioCheck(real: { l: number; r: number; spec: number[] } | null): boolean {
    const o = this._out(), browser = !!o?.browser, now = performance.now();
    const live = !this._dur && (this._state === 'playing' || this._state === 'paused' || this._state === 'buffering');
    const loud = !!real && (real.l > 0.003 || real.r > 0.003 || real.spec.some((v) => v > 0.003));
    if (!live || loud || this._state !== 'playing') this._quiet = loud || !live ? 0 : this._quiet;
    else if (!this._quiet) this._quiet = now;
    const on = radioOn({ enabled: this._config.radio_mode !== 'off', live, browser, levels: loud, quietSince: this._quiet, now, wasOn: this._radio });
    if (on !== this._radio) {
      this._radio = on;
      if (on) { this._air0 = Date.now(); this._bh = []; this._bt = 0; this._ptr = { x: null }; }
      this._idle = false;
      this.requestUpdate();
    }
    // codec and bitrate of a stream playing here, from the Radio Browser directory (once per stream)
    if (on && browser) {
      const c = WebPlayer.cur();
      if (c?.url && !c.fmt?.kbps && this._fmtAsked !== c.url) {
        this._fmtAsked = c.url; const id = c.id;
        void streamFormat(c.url).then((f) => { if (f) WebPlayer.setFormat(id, f); });
      }
    }
    return on;
  }
  private _radioMeters() {
    const now = Date.now(), bf = this._bufNow();
    if (now - this._bt >= 1000) { this._bt = now; this._bh.push({ f: bf.f, s: bf.s, stall: bf.stall }); if (this._bh.length > 120) this._bh.shift(); }
    const t = this._t, root = this.renderRoot, acc = this._accent();
    const a = this._view(this._out()).attributes;
    const f = this._fmt(a), kb = f?.kbps;
    const R = this._radioInfo(a, this._out(), f);
    const labels = { buffer: t('buffer').toLocaleUpperCase('el'), link: t('link').toLocaleUpperCase('el'), now: t('now').toLocaleUpperCase('el'), stall: t('stall').toLocaleUpperCase('el'), ago: '−2:00' };
    let moving = false;
    // the slow parts (one bar a second) are drawn four times a second; the dial pointer every frame while it moves
    const full = now - this._rt > 250; if (full) this._rt = now;
    root.querySelectorAll<HTMLCanvasElement>('[data-cv="spc"]').forEach((cv) => {
      const g = cv.getContext('2d'); if (!g) return;
      const W = cv.width, H = cv.height, pal = cv.dataset.pal;
      if (pal === 'c') {
        moving = drawDial(g, W, H, this._presets(), R.preset, this._ptr, { scale: 'rgba(255,180,80,.35)', mark: 'rgba(255,200,120,.8)', text: '#c79a5a', on: '#ffe2b0', glow: acc, pointer: '#ff5a3c', font: "'Share Tech Mono',monospace", notInPresets: t('not_in_presets').toLocaleUpperCase('el') }) || moving;
        return;
      }
      if (!full) return;
      let fill: string | CanvasGradient = acc;
      try { const gr = g.createLinearGradient(0, H, 0, 0); (pal === 'h' ? ['#cc99ff', '#ffcc99', '#ff9c3a'] : [acc, acc, '#c8fff3']).forEach((c2, i, l) => gr.addColorStop(i / (l.length - 1), c2)); fill = gr; } catch { /* plain */ }
      drawHealth(g, W, H, this._bh, bf, {
        fill, dim: pal === 'h' ? 'rgba(204,153,255,.10)' : 'rgba(128,128,128,.10)', stall: pal === 'h' ? '#ff5a4a' : 'rgba(255,90,90,.85)',
        text: pal === 'h' ? '#ffcc99' : 'rgba(200,255,243,.8)', back: 'rgba(0,0,0,.7)', font: pal === 'h' ? "Antonio,'Arial Narrow',sans-serif" : "'Share Tech Mono',monospace",
        full: this._config.radio_buffer || 20, bars: W >= 900 ? 120 : 60, labels: { ...labels, ago: W >= 900 ? '−2:00' : '−1:00' },
      });
    });
    const last = this._bh.slice(-60), low = last.length ? Math.min(...last.map((x) => x.f)) : null;
    if (full) root.querySelectorAll<HTMLCanvasElement>('[data-cv="mtr"]').forEach((mt) => {
      const g = mt.getContext('2d'); if (!g) return;
      const W = mt.width, N = 60, gap = 2, sw = (W - gap * (N - 1)) / N, rc = this._def.radioColours;
      g.clearRect(0, 0, W, mt.height);
      const rows: [number, number | null, (f: number) => string][] = [
        [kb ? Math.min(1, kb / 320) : 0, null, () => (rc ? rc.kbps : acc)],
        [bf.f, bf.kind === 'buf' ? low : null, (f) => (f < 0.15 ? '#ff5a5a' : f < 0.35 ? '#ffd166' : rc ? rc.buffer : acc)]];
      rows.forEach(([lv, pk, col], ri) => {
        const y = ri * 20;
        for (let i = 0; i < N; i++) { const f = i / N; g.globalAlpha = f < lv ? 1 : 0.1; g.fillStyle = col(f); g.fillRect(i * (sw + gap), y, sw, 10); }
        g.globalAlpha = 1; if (pk != null && pk > 0.02) { g.fillStyle = '#fff'; g.fillRect(Math.min(N - 1, Math.round(pk * N)) * (sw + gap), y, sw, 10); }
      });
    });
    if (full) root.querySelectorAll<HTMLElement>('[data-k="rcap"]').forEach((e) => {
      const b = bf.kind === 'buf' ? (bf.stall ? t('stalled') : t('ahead', { s: (bf.s || 0).toFixed(1) })) : bf.f > 0.5 ? t('link_ok') : t('link_weak');
      e.textContent = `KB ${kb ? `${Math.round(kb)} kbps` : t('kbps_unknown')}   ·   BF ${b}${low != null && bf.kind === 'buf' ? `   ·   ▮ ${t('lowest_60')}` : ''}`;
    });
    if (full) this._bars(bf.f, kb ? Math.min(1, kb / 320) : 0);
    const m = this._m;
    m.nl += (bf.f - m.nl) * 0.18; m.nr += (kbpsFrac(kb) - m.nr) * 0.18;
    ([['L', m.nl], ['R', m.nr]] as const).forEach(([c, lv]) => root.querySelectorAll<SVGLineElement>(`[data-ndl="${c}"]`).forEach((n) => {
      n.setAttribute('transform', `rotate(${(-48 + lv * 90).toFixed(1)} ${n.getAttribute('x1')} ${n.getAttribute('y1')})`);
    }));
    return moving;
  }

  private _libCfg(): LibraryConfig | null {
    const l = this._config.library;
    if (l === false) return null;
    return { sources: 'auto', open: 'collapsed', height: 420, view: 'columns', audio_only: true, cache_hours: 12, ...(typeof l === 'object' ? l : {}) };
  }

  protected override render(): TemplateResult | typeof nothing {
    if (!this._config || !this.hass) return nothing;
    const vm = this._vm();
    const acc = this._accent();
    const bg = this._config.background || 'theme';
    const walling = this._wall && wallKeep(this._raw());
    const cls = `${this._mode() === 'light' ? `light${this.hass.themes?.darkMode === false ? ' ha-light' : ''}` : ''} bg-${bg}${walling ? ' walling' : ''}`;
    const style = `--acc:${acc};--acc-ink:${ink(acc)}`;
    if (!this._outputs.length) return html`<ha-card class=${cls} style=${style}><div class="empty">${this._t('no_players')}</div></ha-card>`;
    const lib = this._libCfg(), t = this._t;
    const na = this._view(vm.out).attributes;
    const now = vm.status === 'playing' || vm.status === 'paused' ? { id: na.media_content_id ? String(na.media_content_id) : undefined, title: na.media_title, artist: na.media_artist } : undefined;
    let body: TemplateResult;
    if (this._layout === 'wide') {
      const stageH = this._def.stageH ?? SH;
      body = html`<div class="wrap" style="height:${stageH * this._scale}px"><div class="st ${this._theme}" style="height:${stageH}px;transform:scale(${this._scale})">
        ${this._def.wide(vm)}</div></div>`;
    } else if (this._layout === 'compact') body = compact(vm);
    else body = mini(vm, () => { this._dlg = true; this._dlgTab = lib ? 'lib' : 'player'; });
    return html`<ha-card class=${cls} style=${style}>
      ${this._themeNote ? html`<div class="tnote" role="status">${this._themeNote}</div>` : nothing}
      ${body}
      ${lib && this._layout !== 'mini' ? html`<hifi-library .hass=${this.hass} .cfg=${lib} .output=${vm.out} .caps=${this._caps(vm.out)} .t=${this._t}
        .theme=${this._theme} .outName=${vm.out ? (vm.out.browser ? vm.outName(vm.out) : vm.out.name) : '—'} .storeKey=${this._key('lib')} .now=${now} .quality=${this._show('quality')} .light=${this._mode() === 'light'} @hifi-phase=${this._onPhase} .alexa=${this._config.alexa_fallback !== false} .alexaMusic=${this._config.alexa_music || 'SPOTIFY'} @hifi-refresh=${() => { this._tick++; }} @hifi-stations=${this._onStations}></hifi-library>` : nothing}
      ${this._dlg ? html`<div class="dlg" role="dialog" aria-modal="true" aria-label=${vm.title}
          @click=${(e: Event) => { if (e.target === e.currentTarget) this._dlg = false; }} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Escape') this._dlg = false; }}>
        <div class="dlg-in ${this._theme}">
          <div class="ph-top">${mini(vm, () => { this._dlgTab = 'player'; }, false)}<button type="button" class="dlg-x" aria-label=${t('close')} @click=${() => { this._dlg = false; }}>✕</button></div>
          <div class="ph-bar"><span class="lab">${t('play_on').toLocaleUpperCase('el')}</span>${outputSelect(vm, this._def.outputStyle)}
            ${lib ? html`<div class="ph-tabs" role="tablist">
              <button type="button" role="tab" aria-selected=${this._dlgTab === 'player'} @click=${() => { this._dlgTab = 'player'; }}>${t('player').toLocaleUpperCase('el')}</button>
              <button type="button" role="tab" aria-selected=${this._dlgTab === 'lib'} @click=${() => { this._dlgTab = 'lib'; }}>${t('library').toLocaleUpperCase('el')}</button></div>` : nothing}</div>
          <div class="ph-body">${this._dlgTab === 'player' || !lib ? compact(vm)
            : html`<hifi-library .hass=${this.hass} .cfg=${{ ...lib, view: 'list', height: Math.max(260, window.innerHeight - 150) }} .output=${vm.out} .caps=${this._caps(vm.out)} .t=${this._t} .theme=${this._theme} .forceOpen=${true}
              .outName=${vm.out ? (vm.out.browser ? vm.outName(vm.out) : vm.out.name) : '—'} .storeKey=${this._key('lib')} .now=${now} .quality=${this._show('quality')} .light=${this._mode() === 'light'} @hifi-phase=${this._onPhase} .alexa=${this._config.alexa_fallback !== false} .alexaMusic=${this._config.alexa_music || 'SPOTIFY'} @hifi-refresh=${() => { this._tick++; }} @hifi-stations=${this._onStations}></hifi-library>`}</div>
        </div></div>` : nothing}
      ${this._spk ? this._speakers(vm) : nothing}
      ${this._eq && vm.eq ? this._eqPanel() : nothing}
      ${walling ? wallView(vm, { clock: hhmmss(new Date()).slice(0, 2).join(':'), shift: burnShift(Date.now()), close: this._wallClose }) : nothing}
      ${this._gal && this._config.theme_gallery !== false ? themeGallery({ t, themes: CATALOGUE, current: this._theme, theme: this._theme, query: this._galQ, tag: this._galTag,
        setQuery: (q) => { this._galQ = q; }, setTag: (g) => { this._galTag = g; },
        pick: (id) => { this._setTheme(id); this._closeGallery(); }, close: () => this._closeGallery() }) : nothing}
    </ha-card>`;
  }

  /** The Echos' own players next to Music Assistant's: they play when an Echo has no Alexa skill, so their changes matter too. */
  private _twinFor?: Output[];
  private _twinIds: string[] = [];
  private _twins() {
    if (this._twinFor !== this._outputs) {
      this._twinFor = this._outputs;
      this._twinIds = this._outputs.filter((o) => o.entity && isEcho(this.hass, o.entity)).map((o) => echoTwin(this.hass, o.entity)?.entity).filter(Boolean) as string[];
    }
    return this._twinIds;
  }
  protected override firstUpdated() { this._bindKnobs(); this._measure(); }
  /** Re-render only when something this card shows has changed, not on every state change in the house. */
  protected override shouldUpdate(ch: PropertyValues) {
    if (ch.size !== 1 || !ch.has('hass')) return true;
    const old = ch.get('hass') as HomeAssistant | undefined, h = this.hass;
    if (!old || !h || old.language !== h.language || old.locale?.language !== h.locale?.language || old.themes?.darkMode !== h.themes?.darkMode) return true;
    // what the library looks for sources in: Home Assistant started or connected again, integrations added or removed
    const a = old as any, b = h as any;
    if (a.connected !== b.connected || a.config?.state !== b.config?.state || a.services !== b.services || a.entities !== b.entities) return true;
    const ids = this._outputs.map((o) => o.entity).filter(Boolean) as string[];
    if (this._config.output_helper) ids.push(this._config.output_helper);
    ids.push(...this._twins());
    if (ids.some((id) => old.states[id] !== h.states[id])) return true;
    // a media player appearing or disappearing changes what discovery finds
    return this._playerSig(h) !== this._playerSig(old);
  }
  private _sigCache = new WeakMap<object, string>();
  private _playerSig(h: HomeAssistant) {
    let s = this._sigCache.get(h.states);
    if (s === undefined) {
      s = Object.keys(h.states).filter((k) => k.startsWith('media_player.')).map((k) => k + (h.states[k].state === 'unavailable' ? '0' : '1')).join(',');
      this._sigCache.set(h.states, s);
    }
    return s;
  }
  protected override updated(ch: PropertyValues) {
    // a theme loaded from its own file brings its CSS with it
    if (ch.has('_theme') && !THEMES.includes(this._def)) adoptCss(this.renderRoot, [this._def.styles.styleSheet]);
    if (ch.has('_dlg') && this._dlg) this.renderRoot.querySelector<HTMLElement>('.dlg-x')?.focus();
    if (ch.has('_wall') && this._wall) this.renderRoot.querySelector<HTMLElement>('.wall')?.focus();
    if (ch.has('_spk') && this._spk) this.renderRoot.querySelector<HTMLElement>('.spk .dlg-x')?.focus();
    if (ch.has('_eq') && this._eq) this.renderRoot.querySelector<HTMLElement>('.eqp .dlg-x')?.focus();
    if (ch.has('_gal') && this._gal) this.renderRoot.querySelector<HTMLElement>('.gal .gal-q')?.focus();
    this._idle = false;   // canvases may be new: draw them once
    this.toggleAttribute('fonts', false);
    if (this._config?.fonts === 'system') this.setAttribute('fonts', 'system');
    this._syncVol(); this._paintKnob();
    if (this._layout === 'wide') {
      const st = this.renderRoot.querySelector<HTMLElement>('.st');
      if (st && Math.abs(this._scale - (this._width || SW) / SW) > 1e-3) this._measure();
    }
  }
}

if (!customElements.get('hifi-music-player-card')) customElements.define('hifi-music-player-card', HifiMusicPlayerCard);

(window as any).customCards = (window as any).customCards || [];
if (!(window as any).customCards.some((c: any) => c.type === 'hifi-music-player-card')) {
  (window as any).customCards.push({
    type: 'hifi-music-player-card',
    name: 'HiFi Music Player',
    description: 'Hi-fi music player with Streamer and VU Console themes, automatic outputs and a built-in media browser.',
    preview: true,
    documentationURL: 'https://github.com/gekoul/hifi-music-player-card',
  });
}
console.info(`%c HIFI-MUSIC-PLAYER-CARD %c ${VERSION} `, 'background:#3ee6c4;color:#000;font-weight:700', 'background:#222;color:#fff');
