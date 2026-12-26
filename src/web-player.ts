// Plays audio in this browser tab, with real level analysis through Web Audio.
// A small pool of elements, two of each kind: analysed ones (same-origin / CORS-enabled streams) feed one Web Audio
// input that drives the meters and the speakers; plain ones play cross-origin streams that would be silent through Web
// Audio. While a track plays, the next one loads in a spare element of its kind and starts the moment the first ends.

import type { AudioFormat } from './quality';
import { CONNECT_TIMEOUT, classify, type Phase } from './connect';
import { bindMediaSession } from './media-session';
import { bindStreamTitle } from './stream-title';
import { BANDS, EQ_KEY, gains, isFlat, validEq, type Eq } from './equaliser';
import type { TapeTag } from './mixtapes';

export interface Track {
  fmt?: AudioFormat;
  url: string;
  id?: string;          // the library item it came from (to show what is playing)
  title?: string;
  artist?: string;
  album?: string;
  art?: string;
  dur?: number;
  cross?: boolean;
  /** other addresses for the same stream, tried in turn when one fails */
  alt?: string[];
  /** every address, for Try again */
  urls?: string[];
  live?: boolean;
  /** the song a live station sends now (This browser), and whether it has answered since it started */
  song?: string;
  songSeen?: boolean;
  /** gets a fresh address when this one fails (a signed address that expired or was signed before a restart) */
  refresh?: () => Promise<string | undefined>;
  /** `refresh` was tried for this track since it was last started by hand */
  refreshed?: boolean;
  /** place in the list as it was loaded: turning shuffle off puts the queue back in this order */
  ord?: number;
  /** the mixtape it is played from, and its side (Cassette Deck) */
  tape?: TapeTag;
  /** the library item it came from, to look the track up again when a saved address is refused */
  ref?: { src: 'ms' | 'jh'; id: string; albumId?: string };
}

/** A copy of `a` in random order (Fisher–Yates). */
export const shuffled = <T,>(a: T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/** Tracks that fail one after another before the player stops and says why, instead of running through the list. */
export const MAX_FAILS = 3;

export interface Levels { l: number; r: number; spec: number[] }

const isCross = (u: string) => { try { return new URL(u, location.href).origin !== location.origin; } catch { return true; } };
const VOL_KEY = 'hifi_mpc_browser_vol';
/** the queue, track, position, Shuffle and Repeat, kept in this browser over a reload */
const SAVE_KEY = 'hifi_mpc_browser_queue';
const SAVE_MAX = 500;
/** The card option `crossfade`: seconds, 0 (off) to 12. */
export const clampCrossfade = (v: unknown): number => { const n = Number(v); return Number.isFinite(n) ? Math.min(12, Math.max(0, n)) : 0; };
const lsDel = (k: string) => { try { localStorage.removeItem(k); } catch { /* blocked */ } };
const lsGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* blocked */ } };

/** An element of the pool; analysed ones play through their own gain (the crossfade) into the shared input. */
interface Slot { el: HTMLAudioElement; analysed: boolean; node?: MediaElementAudioSourceNode; gain?: GainNode }

export class WebPlayerImpl {
  /** every audio element made so far (at most two of each kind) */
  private pool: Slot[] = [];
  private active: HTMLAudioElement | null = null;
  /** the next track, loading in a spare element */
  private prepared?: { el: HTMLAudioElement; idx: number; gen: number; track: Track; url: string };
  private ctx: AudioContext | null = null;
  /** where analysed elements play into: feeds the analysers and the speakers */
  private input: GainNode | null = null;
  /** seconds the next track overlaps the end of the last (0 = off); the last card to set it wins */
  crossfadeS = 0;
  /** a crossfade under way: `from` fades out, `to` (now playing) fades in, to volume `v` */
  private fade?: { from: HTMLAudioElement; to: HTMLAudioElement; v: number; t0: number; ms: number; timer: ReturnType<typeof setInterval> };
  private an: { L: AnalyserNode; R: AnalyserNode; S: AnalyserNode; tl: Float32Array<ArrayBuffer>; tr: Float32Array<ArrayBuffer>; f: Uint8Array<ArrayBuffer> } | null = null;
  private noGraph = false;
  /** the equaliser's settings, and its nodes: the level before the filters, the filters, and where the sound goes on */
  eq: Eq = validEq(null);
  private eqN?: { pre: GainNode; f: BiquadFilterNode[]; out: GainNode; on?: boolean };
  private zero = 0;
  private stopped = false;
  /** the current track failed on every address */
  failed = false;
  /** connecting / buffering / playing / stalled / failed, for the card to show */
  phase: Phase | null = null;
  /** seconds before a stream that hasn't started counts as failed */
  timeoutS = CONNECT_TIMEOUT;
  private played = false;
  private addrT0 = 0;
  /** a station is being looked up: no address is loading yet, so nothing can time out */
  private lookup = false;
  /** tracks skipped one after another because they failed; reset when one plays or the user starts something */
  private fails = 0;
  queue: Track[] = [];
  idx = -1;
  gen = 0;
  /** shuffle mode: what is still to come plays in random order (also for lists loaded later) */
  shuffle = false;
  /** repeat mode: 'all' goes from the last track back to the first, 'one' plays the track again when it ends */
  repeat: 'off' | 'all' | 'one' = 'off';
  private seq = 0;
  /** looks a saved track up again (set by the media browser, which knows the sources) */
  resolver?: (ref: NonNullable<Track['ref']>) => Promise<string | undefined>;
  /** restored from the last visit and not started yet: the player shows the track paused at `restoredPos` */
  restored = false;
  private restoredPos = 0;
  private dirty = false;
  /** this tab played something: only then does closing it save the queue (another tab may have saved since) */
  private touched = false;
  /** the page can set an element's volume (not on iPhone and iPad, where only the hardware buttons do) */
  private canVolume?: boolean;
  private savedAt = 0;
  readonly subs = new Set<() => void>();

  constructor() {
    this.restore();
    try { this.eq = validEq(JSON.parse(lsGet(EQ_KEY) || 'null')); } catch { /* flat */ }
    if (typeof addEventListener === 'function') addEventListener('pagehide', () => this.leave());
    setInterval(() => {
      // save after a change, and every 5 s while playing (the position)
      if (this.dirty || (this.active && !this.active.paused && Date.now() - this.savedAt > 5000)) this.saveNow();
      this.tickPhase();
      if (!this.active || this.active.paused) return;
      this.checkSilence();
      this.emit();
    }, 1000);
  }

  private mk() {
    const a = new Audio();
    a.preload = 'auto';
    const v = lsGet(VOL_KEY);
    if (v !== null) a.volume = Math.min(1, Math.max(0, +v));
    a.muted = this.pool.some((p) => p.el.muted);
    a.addEventListener('ended', () => { if (a === this.active) this.next(true); });
    ['play', 'pause', 'loadedmetadata', 'volumechange', 'emptied', 'seeked', 'playing'].forEach((ev) => a.addEventListener(ev, () => { if (a === this.active && !(ev === 'volumechange' && this.fade)) this.emit(); }));
    a.addEventListener('timeupdate', () => { if (a === this.active) this.maybeFade(); });
    // a track's length, learnt when it loads (folder tracks come without one), so a saved queue can show it
    a.addEventListener('loadedmetadata', () => {
      const t = a === this.active ? this.cur() : a === this.prepared?.el ? this.prepared.track : undefined;
      if (t && !t.live && !t.dur && Number.isFinite(a.duration) && a.duration > 0) { t.dur = a.duration; this.dirty = true; }
    });
    // connecting → buffering → playing; a stall after it played
    ['loadedmetadata', 'loadeddata', 'progress', 'canplay'].forEach((ev) => a.addEventListener(ev, () => {
      if (a === this.active && !this.played && this.phase?.kind === 'connecting') { this.phase = { ...this.phase, kind: 'buffering' }; this.emit(); }
    }));
    a.addEventListener('playing', () => { if (a !== this.active) return; this.played = true; this.fails = 0; this.phase = { kind: 'playing', t0: Date.now(), title: this.cur()?.title }; this.prepare(); this.emit(); });
    ['waiting', 'stalled'].forEach((ev) => a.addEventListener(ev, () => {
      if (a === this.active && this.played && !a.paused && this.phase?.kind === 'playing') { this.phase = { ...this.phase, kind: 'stalled', t0: Date.now() }; this.emit(); }
    }));
    a.addEventListener('error', () => {
      // after Stop, a load that was still under way may fail: that must not start anything
      if (a !== this.active || !a.getAttribute('src') || this.stopped) return;
      const c = this.cur();
      // another address for the same stream: try it (plain element, as it is usually another server)
      if (c?.alt?.length) { c.url = c.alt.shift()!; c.cross = true; this.idx--; this.next(false, true); return; }
      // a signed address that may have run out (or was signed before a restart): ask once for a fresh one
      if (c?.refresh && !c.refreshed) {
        c.refreshed = true;
        const i = this.idx, g = this.gen, same = () => i === this.idx && g === this.gen && !this.stopped;
        c.refresh().then((u) => {
          if (!same()) return;
          if (u && u !== c.url) { c.url = u; c.urls = [u]; this.idx--; this.next(false, true); } else this.skipOrFail(a, c);
        }, () => { if (same()) this.skipOrFail(a, c); });
        return;
      }
      this.skipOrFail(a, c);
    });
    return a;
  }
  /** A track can't play: go on with the rest of the list, but stop after MAX_FAILS in a row and say why. */
  private skipOrFail(a: HTMLAudioElement, c: Track | undefined) {
    if (!c?.live && this.idx + 1 < this.queue.length && this.fails < MAX_FAILS - 1) { this.fails++; this.next(); return; }
    this.fails = 0;
    this.fail(classify({ code: a.error?.code, url: c?.url || '', pageHttps: location.protocol === 'https:', hlsOk: !!a.canPlayType('application/vnd.apple.mpegurl') }));
  }
  private analysed(el: HTMLAudioElement | null) { return !!el && !!this.pool.find((p) => p.el === el)?.analysed; }
  /** analysed and actually feeding the analysers (so silence there means silence) */
  private metered(el: HTMLAudioElement | null) { return !!el && !!this.pool.find((p) => p.el === el)?.node; }
  /** An element of the kind that is not playing and not holding the next track; made if there are fewer than two. */
  private spare(analysed: boolean): HTMLAudioElement | null {
    const busy = (e: HTMLAudioElement) => e === this.active || e === this.prepared?.el || e === this.fade?.from;
    const free = this.pool.find((p) => p.analysed === analysed && !busy(p.el));
    if (free) return free.el;
    if (this.pool.filter((p) => p.analysed === analysed).length >= 2) return null;
    const p: Slot = { el: this.mk(), analysed };
    if (this.canVolume === undefined) { const was = p.el.volume; p.el.volume = 0.5; this.canVolume = Math.abs(p.el.volume - 0.5) < 0.01; p.el.volume = was; }
    this.pool.push(p); this.connect(p);
    return p.el;
  }
  /** Stops an element and lets go of what it was loading. */
  private release(el: HTMLAudioElement) { el.pause(); el.removeAttribute('src'); try { el.load(); } catch { /* none */ } }
  private connect(p: Slot) {
    if (!p.analysed || p.node || !this.ctx || !this.input) return;
    try {
      const node = this.ctx.createMediaElementSource(p.el), gain = this.ctx.createGain();
      node.connect(gain); gain.connect(this.input);
      p.node = node; p.gain = gain;
    } catch { /* not allowed here */ }
  }
  /** The volume chosen on the card (kept in this browser). */
  private vol() { const sv = lsGet(VOL_KEY); return sv === null ? 1 : Math.min(1, Math.max(0, +sv)); }
  /** Sets an element to share `k` (0–1) of volume `v`: through its own gain when it has one, else its volume. */
  private level(el: HTMLAudioElement, k: number, v: number) {
    const g = this.pool.find((p) => p.el === el)?.gain;
    if (g) { g.gain.value = k; el.volume = v; } else el.volume = v * k;
  }
  /** An element about to get a track: full share of the chosen volume (a crossfade may have left it silent). */
  private fresh(el: HTMLAudioElement) { this.level(el, 1, this.fade ? this.fade.v : this.vol()); }
  media() { return this.active || this.spare(true)!; }

  private graph() {
    if (this.noGraph) return;
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    try {
      const C = window.AudioContext || (window as any).webkitAudioContext;
      const ctx: AudioContext = new C();
      const input = ctx.createGain();
      const split = ctx.createChannelSplitter(2);
      const mk = (n: number) => { const x = ctx.createAnalyser(); x.fftSize = n; x.smoothingTimeConstant = 0.6; return x; };
      const L = mk(1024), R = mk(1024), S = mk(4096);
      // the meters show what is heard: after the equaliser
      const pre = ctx.createGain(), out = ctx.createGain();
      const f = BANDS.map((hz, i) => { const b = ctx.createBiquadFilter(); b.type = i === 0 ? 'lowshelf' : i === BANDS.length - 1 ? 'highshelf' : 'peaking'; b.frequency.value = hz; b.Q.value = 0.9; return b; });
      [pre, ...f, out].reduce((a, b) => { a.connect(b); return b; });
      out.connect(ctx.destination); out.connect(S); out.connect(split); split.connect(L, 0); split.connect(R, 1);
      this.ctx = ctx; this.input = input; this.eqN = { pre, f, out };
      this.applyEq();
      this.an = { L, R, S, tl: new Float32Array(1024), tr: new Float32Array(1024), f: new Uint8Array(S.frequencyBinCount) };
      this.pool.forEach((p) => this.connect(p));
    } catch { this.ctx = null; this.an = null; }
  }

  /** Changes the equaliser, at once and for the next visits. */
  setEq(e: Eq) { this.eq = validEq(e); lsSet(EQ_KEY, JSON.stringify(this.eq)); this.applyEq(); this.emit(); }
  /** Sets the filters for the equaliser and the volume; with all flat the sound goes round them, untouched. */
  private applyEq() {
    const n = this.eqN; if (!n || !this.input) return;
    const on = !isFlat(this.eq), { g, pre } = gains(this.eq, this.canVolume === false ? 1 : this.fade ? this.fade.v : this.vol());
    g.forEach((x, i) => { n.f[i].gain.value = x; });
    n.pre.gain.value = 10 ** (pre / 20);
    if (on !== n.on) { n.on = on; this.input.disconnect(); this.input.connect(on ? n.pre : n.out); }
  }
  /** The playing stream can't go through Web Audio (its server doesn't allow it), so the equaliser does nothing for it. */
  eqBlocked(): boolean { return !!this.active && !!this.cur() && !this.stopped && !this.failed && !this.metered(this.active); }
  /** Loudness needs a volume the page can set (not on iPhone and iPad). */
  get hasVolume() { if (this.canVolume === undefined) this.spare(true); return this.canVolume !== false; }

  /** Plays `list` from `start`. In shuffle mode the track at `start` plays first and the rest follow in random order. */
  load(list: Track[], start = 0) {
    const first = list[start];
    let q = list.filter((t) => t && t.url).map((t, i) => ({ ...t, alt: t.alt && [...t.alt], urls: t.urls || [t.url, ...(t.alt || [])], cross: t.cross ?? isCross(t.url), ord: t.ord ?? i }));
    let at = Math.max(0, list.filter((t, i) => i < start && t && t.url).length);
    if (this.shuffle && q.length > 1 && first?.url) { const f = q.splice(at, 1)[0]; q = [f, ...shuffled(q)]; at = 0; }
    this.endFade();
    this.dropPrepared();
    this.queue = q;
    this.idx = at - 1;
    this.gen++;
    this.fails = 0;
    this.next();
    return this.gen;
  }
  /**
   * Adds a track to the end. `fill`: the rest of a list being loaded track by track, which in
   * shuffle mode goes to a random place among the tracks still to come. `next`: right after the playing track.
   */
  append(gen: number, t: Track, fill = false, next = false) {
    if (gen !== this.gen || !t?.url) return;
    // tracks added by hand stay after the list when shuffle is turned off; one added to play next stays after the playing track
    const tr = { ...t, cross: t.cross ?? isCross(t.url), ord: t.ord ?? (next && this.cur() ? (this.cur()!.ord ?? 0) + 0.5 : 1e6 + this.seq++) };
    // the queue is over: its last track ended, or was taken out while it played (then the element is empty, not `ended`)
    const over = this.idx >= this.queue.length;
    this.dirty = true;
    if (next) this.queue.splice(Math.min(this.idx + 1, this.queue.length), 0, tr);
    else if (fill && this.shuffle) { const lo = this.idx + 1, at = lo + Math.floor(Math.random() * (this.queue.length - lo + 1)); this.queue.splice(at, 0, tr); }
    else this.queue.push(tr);
    // then the new track plays
    if (over) { this.idx = this.queue.length - 2; this.next(); } else this.requeue();
    this.emit();
  }
  /**
   * Shuffle on: the tracks still to come are put in random order. Off: the queue goes back to the
   * order it was loaded in, and carries on after the track that is playing.
   */
  setRepeat(r: 'off' | 'all' | 'one') { if (r !== this.repeat) { this.repeat = r; this.dirty = true; this.requeue(); this.emit(); } }
  setShuffle(on: boolean) {
    if (on === this.shuffle) return;
    this.shuffle = on; this.dirty = true;
    const cur = this.cur();
    if (on) this.queue = [...this.queue.slice(0, this.idx + 1), ...shuffled(this.queue.slice(this.idx + 1))];
    else {
      this.queue = this.queue.map((t, i) => ({ t, i })).sort((a, b) => (a.t.ord ?? 1e9) - (b.t.ord ?? 1e9) || a.i - b.i).map((x) => x.t);
      if (cur) this.idx = this.queue.indexOf(cur);
    }
    this.requeue();
    this.emit();
  }
  /** `sameTrack`: another address of the same track (the connecting time keeps counting). */
  next(auto = false, sameTrack = false) {
    this.restored = false; this.dirty = true; this.touched = true;
    const c = this.cur();
    // repeat one: the track that ended starts again, from the beginning (not for a live stream)
    if (auto && this.repeat === 'one' && c && !c.live) { const a = this.media(); try { a.currentTime = 0; } catch { /* not seekable */ } a.play().catch(() => this.emit()); this.emit(); return; }
    // repeat all: after the last track comes the first
    if (this.idx + 1 >= this.queue.length && this.repeat === 'all' && this.queue.length && !sameTrack && !c?.live) this.idx = -1;
    if (this.idx + 1 >= this.queue.length) { if (auto) this.idx = this.queue.length; if (auto) this.phase = null; this.emit(); return; }
    this.idx++;
    const t = this.queue[this.idx];
    // the track loaded ahead (gapless), or a fresh load: in the playing element if it is of the right kind, else a spare
    const p = this.prepared, ahead = !!p && p.track === t && p.url === t.url && p.gen === this.gen && !p.el.error;
    let a: HTMLAudioElement;
    if (ahead) { a = p!.el; this.prepared = undefined; }
    else {
      this.dropPrepared();
      const kind = !t.cross && !this.noGraph;
      a = this.active && this.analysed(this.active) === kind ? this.active : this.spare(kind)!;
      this.fresh(a);
    }
    const old = this.active;
    this.active = a;
    if (old && old !== a && old !== this.fade?.from) this.release(old);
    this.stopped = false; this.zero = 0; this.failed = false; this.played = false; this.lookup = false;
    this.addrT0 = Date.now();
    this.phase = { kind: 'connecting', t0: sameTrack && this.phase ? this.phase.t0 : Date.now(), title: t.title, more: !!t.alt?.length };
    if (this.analysed(a)) this.graph();
    if (!ahead) a.src = t.url;
    a.play().catch(() => this.emit());
    this.emit();
  }
  /**
   * Loads the next track (by queue order and Repeat) into a spare element, paused, so it starts the moment the
   * playing one ends. Not for live streams, Repeat one, or after the last track with Repeat off.
   */
  prepare() {
    const c = this.cur();
    let ni = -1;
    if (c && !c.live && this.repeat !== 'one') ni = this.idx + 1 < this.queue.length ? this.idx + 1 : this.repeat === 'all' ? 0 : -1;
    const t = ni >= 0 && ni !== this.idx ? this.queue[ni] : undefined;
    if (!t || t.live) { this.dropPrepared(); return; }
    const p = this.prepared;
    if (p && p.track === t && p.url === t.url && p.gen === this.gen) return;
    this.dropPrepared();
    const el = this.spare(!t.cross && !this.noGraph);
    if (!el) return;
    this.fresh(el);
    el.src = t.url;
    this.prepared = { el, idx: ni, gen: this.gen, track: t, url: t.url };
  }
  /**
   * Crossfade: in the last `crossfadeS` seconds of a track, the next one (loaded ahead and ready) starts silent and the
   * volumes cross. Not for live streams, nor when the next track has not loaded.
   */
  private maybeFade() {
    const a = this.active, c = this.cur(), p = this.prepared;
    if (this.fade || this.crossfadeS <= 0 || !a || a.paused || !c || c.live || !Number.isFinite(a.duration)) return;
    if (!p || p.gen !== this.gen || p.el.error || p.el.readyState < 3) return;
    const left = a.duration - a.currentTime;
    if (left <= 0 || left > this.crossfadeS) return;
    const v = this.vol(), to = p.el;
    // where the page cannot set volume (iPhone, iPad) only elements with their own gain can fade: else gapless
    if (!this.canVolume && !(this.metered(a) && this.metered(to))) return;
    this.level(to, 0, v);
    this.fade = { from: a, to, v, t0: Date.now(), ms: left * 1000, timer: setInterval(() => this.tickFade(), 50) };
    this.next();
  }
  private tickFade() {
    const f = this.fade; if (!f) return;
    const k = Math.min(1, (Date.now() - f.t0) / f.ms);
    this.level(f.from, 1 - k, f.v); this.level(f.to, k, f.v);
    if (k >= 1) { this.endFade(); this.prepare(); this.emit(); }
  }
  /** Ends a crossfade at once: the old track stops, the new one is at full volume. */
  private endFade() {
    const f = this.fade; if (!f) return;
    this.fade = undefined;
    clearInterval(f.timer);
    if (f.from !== this.active) this.release(f.from);
    this.level(f.to, 1, f.v);
  }
  private dropPrepared() {
    const p = this.prepared;
    this.prepared = undefined;
    if (p && p.el !== this.active) this.release(p.el);
  }
  /** The queue or Repeat changed: load what now comes next (once the current track plays). */
  private requeue() { if (this.played) this.prepare(); else this.dropPrepared(); }
  /** Resolves when the current track starts (true) or fails on every address (false); undefined after `ms`. */
  started(gen: number, ms = 15000): Promise<boolean | undefined> {
    return new Promise((res) => {
      const t0 = Date.now();
      const iv = setInterval(() => {
        const a = this.active;
        if (gen !== this.gen) { clearInterval(iv); res(undefined); return; }
        if (this.failed) { clearInterval(iv); res(false); return; }
        if (a && !a.paused && a.currentTime > 0) { clearInterval(iv); res(true); return; }
        if (Date.now() - t0 > ms) { clearInterval(iv); res(undefined); }
      }, 250);
    });
  }
  /** The track failed: stop loading, and say why. */
  private fail(cause: Phase['cause']) {
    const a = this.active, c = this.cur();
    if (a) { a.pause(); a.removeAttribute('src'); try { a.load(); } catch { /* none */ } }
    this.failed = true;
    this.phase = { kind: 'failed', t0: this.phase?.t0 || Date.now(), title: c?.title, cause, more: !!c?.alt?.length };
    this.emit();
  }
  /** Once a second: give up on an address that hasn't started in time (then the next address, if any). */
  private tickPhase() {
    const p = this.phase;
    if (!p || (p.kind !== 'connecting' && p.kind !== 'buffering')) return;
    if (this.active?.paused && this.stopped) { this.phase = null; return; }
    // looking a station up: count the seconds, but the time limit is for loading an address, which hasn't begun
    if (this.lookup) { this.emit(); return; }
    // paused before it started (by hand, or the browser refused to start it): nothing is loading against the clock
    if (this.active?.paused) { this.phase = null; this.emit(); return; }
    const b = this.buffer();
    if (p.kind === 'buffering' && b) p.ready = b.ahead;
    if (Date.now() - this.addrT0 > this.timeoutS * 1000) {
      const c = this.cur();
      if (c?.alt?.length) { c.url = c.alt.shift()!; c.cross = true; this.idx--; this.next(false, true); return; }
      this.fail('timeout');
      return;
    }
    this.emit();
  }
  /** Before a track is known (a station being looked up): show "Connecting". */
  preparing(title: string) {
    this.endFade();
    this.dropPrepared();
    this.gen++; this.active?.pause(); this.failed = false; this.lookup = true;
    this.phase = { kind: 'connecting', t0: Date.now(), title };
    this.emit();
  }
  /** The lookup found no stream. */
  failLookup(title: string) { this.lookup = false; this.phase = { kind: 'failed', t0: this.phase?.t0 || Date.now(), title, cause: 'notfound' }; this.emit(); }
  /** After a failure: start the track again from its first address. */
  retry() {
    const c = this.cur(); if (!c) return;
    const all = c.urls || [c.url];
    c.url = all[0]; c.alt = all.slice(1); c.cross = c.cross ?? isCross(c.url);
    c.refreshed = false; this.fails = 0;
    this.idx--; this.next();
  }
  /** After a failure: try the station's next address. */
  otherStream() {
    const c = this.cur(); if (!c?.alt?.length) return;
    c.url = c.alt.shift()!; c.cross = true;
    this.idx--; this.next();
  }
  /** Hide a failure message. */
  dismiss() { if (this.phase?.kind === 'failed') { this.phase = null; this.emit(); } }
  prev() {
    const a = this.media();
    if (this.idx <= 0 && a.currentTime <= 3 && this.repeat === 'all' && this.queue.length > 1) { this.idx = this.queue.length - 2; this.next(); return; }
    if (a.currentTime > 3 || this.idx <= 0) { try { a.currentTime = 0; } catch { /* live */ } return; }
    this.idx -= 2; this.next();
  }
  cur(): Track | undefined { return this.queue[this.idx]; }
  /** Up next: play queue entry `i` now. */
  jump(i: number) { if (i < 0 || i >= this.queue.length) return; this.endFade(); this.idx = i - 1; this.next(); }
  /** Up next: take entry `i` out (the playing track moves on to the next one). */
  remove(i: number) {
    if (i < 0 || i >= this.queue.length) return;
    this.dirty = true;
    this.endFade();
    if (i === this.idx) {
      this.queue.splice(i, 1); this.idx--;
      // nothing comes after it: the music stops, as at the end of the queue
      if (this.idx + 1 >= this.queue.length && (this.repeat !== 'all' || !this.queue.length)) {
        this.dropPrepared();
        if (this.active) this.release(this.active);
        this.idx = this.queue.length; this.phase = null;
        this.emit(); return;
      }
      this.next(); return;
    }
    this.queue.splice(i, 1);
    if (i < this.idx) this.idx--;
    this.requeue();
    this.emit();
  }
  /** Up next: move entry `i` one place up (-1) or down (+1); the playing track keeps playing. */
  move(i: number, d: -1 | 1) {
    this.dirty = true;
    const j = i + d;
    if (i < 0 || j < 0 || i >= this.queue.length || j >= this.queue.length) return;
    [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
    if (this.idx === i) this.idx = j; else if (this.idx === j) this.idx = i;
    this.requeue();
    this.emit();
  }

  cmd(k: string, arg?: number) {
    // a hand action ends a crossfade at once (volume and mute apply to both tracks)
    if (k !== 'mute') this.endFade();
    const a = this.media();
    // after a reload: start the saved track, at the saved position
    if (this.restored) {
      if (k === 'seek' && arg !== undefined) { this.restoredPos = Math.max(0, arg); this.dirty = true; this.emit(); return; }
      if (k === 'stop') { this.restoredPos = 0; this.dirty = true; this.emit(); return; }
      if (k !== 'play' && k !== 'next' && k !== 'prev' && k !== 'mute') return;
      if (k === 'play') {
        const pos = this.restoredPos, c = this.cur();
        this.idx--; this.next();
        if (c && !c.live && pos > 0) {
          // only for that track: not for the next one if it is skipped or Next is pressed first
          const el = this.media(), g = this.gen;
          el.addEventListener('loadedmetadata', () => { if (this.cur() !== c || this.gen !== g || this.active !== el) return; try { el.currentTime = pos; } catch { /* not seekable */ } }, { once: true });
        }
        return;
      }
    }
    // Play after a failure (or a failed load stopped by hand): start the track again, fresh address included
    if (k === 'play' && this.cur() && (this.failed || a.error)) { this.retry(); return; }
    // Play after the queue ended: from its first track
    if (k === 'play' && !this.cur() && this.queue.length) { this.fails = 0; this.idx = -1; this.next(); return; }
    if (k === 'play') {
      const c = this.cur();
      if (c) {
        if (this.analysed(a)) this.graph();
        if (this.stopped && c.cross) a.src = c.url;
        // it was paused before it started: connecting counts from now
        if (!this.played && !this.phase) { this.addrT0 = Date.now(); this.phase = { kind: 'connecting', t0: Date.now(), title: c.title, more: !!c.alt?.length }; }
        a.play().catch(() => this.emit());
      }
    }
    else if (k === 'pause') a.pause();
    else if (k === 'stop') { this.phase = null; this.dropPrepared(); a.pause(); try { if (this.cur()?.cross) { a.removeAttribute('src'); a.load(); } else a.currentTime = 0; } catch { /* not seekable */ } this.stopped = true; this.emit(); return; }
    else if (k === 'next') { this.fails = 0; this.next(); }
    else if (k === 'prev') { this.fails = 0; this.prev(); }
    else if (k === 'seek' && arg !== undefined) { try { a.currentTime = Math.max(0, arg); } catch { /* live */ } }
    else if (k === 'mute') { const m = !a.muted; this.pool.forEach((p) => { p.el.muted = m; }); this.emit(); return; }
    if (['play', 'next', 'prev', 'seek'].includes(k)) this.stopped = false;
  }
  setVol(v: number) {
    if (this.fade) this.fade.v = v;
    this.pool.forEach((p) => { p.el.volume = v; });
    lsSet(VOL_KEY, String(v));
    if (this.eq.loud) this.applyEq();
    this.emit();
  }

  /** Reports the transport state. An unpaused element can report `playing` while the
   * connection phase is still buffering. Use `phase` to wait for the browser's `playing` event.
   */
  state(): { state: string; attributes: Record<string, any> } {
    const a = this.active, t = this.cur();
    const sv = lsGet(VOL_KEY);
    const vol = this.fade ? this.fade.v : a ? a.volume : sv === null ? 1 : +sv;
    if (t && this.restored) {
      return { state: 'paused', attributes: {
        media_title: t.title, media_artist: t.artist, media_content_id: t.id || t.url, hifi_format: t.fmt, media_album_name: t.album, entity_picture: t.art,
        media_duration: t.live ? 0 : t.dur, media_position: this.restoredPos, media_position_updated_at: new Date().toISOString(),
        volume_level: vol, is_volume_muted: this.pool.some((p) => p.el.muted), shuffle: this.shuffle, repeat: this.repeat,
      } };
    }
    if (!a || !t) return { state: 'idle', attributes: { volume_level: vol, shuffle: this.shuffle, repeat: this.repeat } };
    const live = !Number.isFinite(a.duration);
    return {
      state: this.failed || this.stopped || a.ended ? 'idle' : a.paused ? 'paused' : 'playing',
      attributes: {
        media_title: t.title, media_artist: t.artist, media_content_id: t.id || t.url, hifi_format: t.fmt, media_album_name: t.album, entity_picture: t.art,
        hifi_song: t.live ? t.song : undefined,
        media_duration: live ? (t.cross || t.live ? 0 : t.dur) : a.duration,
        media_position: a.currentTime, media_position_updated_at: new Date().toISOString(),
        volume_level: vol, is_volume_muted: a.muted, shuffle: this.shuffle, repeat: this.repeat,
      },
    };
  }

  /**
   * Seconds buffered ahead of the play position and whether playback is stalled waiting for data.
   * Works for streams from any server (no CORS needed). null when nothing is loaded.
   */
  buffer(): { ahead: number; stall: boolean } | null {
    const a = this.active;
    if (!a || !a.getAttribute('src')) return null;
    let ahead = 0;
    try { const b = a.buffered; for (let i = 0; i < b.length; i++) if (b.start(i) <= a.currentTime + 0.5 && b.end(i) >= a.currentTime) ahead = b.end(i) - a.currentTime; } catch { /* none */ }
    // before the first sound it is connecting or buffering, not a stall
    return { ahead, stall: this.played && !a.paused && (a.readyState < 3 || a.seeking) };
  }
  /** Sets what is known about the current track's format once a lookup finishes (radio). */
  setFormat(id: string | undefined, f: AudioFormat | undefined) {
    const c = this.cur();
    if (!c || !f || (id && c.id !== id)) return;
    c.fmt = { ...f, ...c.fmt }; this.emit();
  }

  /** Real levels while the analysed element plays; null otherwise. */
  levels(B: number): Levels | null {
    const an = this.an;
    if (!an || !this.ctx || !this.active || !this.metered(this.active) || this.active.paused) return null;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    const rms = (x: AnalyserNode, buf: Float32Array<ArrayBuffer>) => { x.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return Math.sqrt(s / buf.length); };
    const lvl = (r: number) => Math.min(1, Math.max(0, (20 * Math.log10(r + 1e-9) + 43) / 50));
    an.S.getByteFrequencyData(an.f);
    const ny = this.ctx.sampleRate / 2, N = an.f.length, spec = new Array<number>(B);
    for (let b = 0; b < B; b++) {
      const f0 = 31 * Math.pow(16000 / 31, b / B), f1 = 31 * Math.pow(16000 / 31, (b + 1) / B);
      const i0 = Math.floor(f0 / ny * N), i1 = Math.max(i0 + 1, Math.ceil(f1 / ny * N));
      let mx = 0;
      for (let i = i0; i < i1 && i < N; i++) mx = Math.max(mx, an.f[i]);
      spec[b] = Math.pow(mx / 255, 1.4);
    }
    const l = rms(an.L, an.tl), r = rms(an.R, an.tr);
    return { l: lvl(l), r: lvl(r), spec };
  }
  /**
   * A stream from a server without CORS headers reads as exact digital zero through Web Audio and plays muted.
   * Checked once a second from the player itself (so it works even when no card is drawing meters):
   * after 4 s of exact zero the track moves to the plain element. Only that track: the next one tries Web Audio again.
   */
  private checkSilence() {
    const an = this.an;
    const a = this.active;
    if (!an || !a || !this.metered(a) || a.paused || a.currentTime < 2) { this.zero = 0; return; }
    an.L.getFloatTimeDomainData(an.tl); an.R.getFloatTimeDomainData(an.tr);
    // the equaliser's filters may leave a trace far below anything that can be heard
    const none = (x: number) => Math.abs(x) < 1e-9, zero = an.tl.every(none) && an.tr.every(none);
    if (!zero) { this.zero = 0; return; }
    if (++this.zero >= 4) this.fallback();
  }
  private fallback() {
    const old = this.active!, t = old.currentTime, src = old.src;
    this.zero = 0;
    let a = this.spare(false);
    if (!a) { this.dropPrepared(); a = this.spare(false); }
    if (!a) { this.endFade(); a = this.spare(false); }
    if (!a) return;
    const cur = this.cur(); if (cur) cur.cross = true;
    this.fresh(a); this.active = a; this.release(old); a.src = src;
    a.addEventListener('loadedmetadata', () => { try { a.currentTime = t; } catch { /* not seekable */ } }, { once: true });
    a.play().catch(() => this.emit());
  }
  /** The page is closing: save, but only if this tab changed or played the queue (another tab may have saved since). */
  leave() { if (this.dirty || this.touched) this.saveNow(); }
  /** Writes the queue, track, position, Shuffle and Repeat to this browser (at most 500 tracks around the playing one). */
  saveNow() {
    this.dirty = false; this.savedAt = Date.now();
    if (!this.queue.length) { lsDel(SAVE_KEY); return; }
    const n = this.queue.length, done = this.idx >= n;
    const i = done ? 0 : Math.min(Math.max(0, this.idx), n - 1);
    const from = Math.max(0, Math.min(i - 50, n - SAVE_MAX));
    const queue = this.queue.slice(from, from + SAVE_MAX).map(({ refresh, refreshed, cross, song, songSeen, ...t }) => t);
    const pos = done ? 0 : this.restored ? this.restoredPos : this.active && !this.cur()?.live ? this.active.currentTime || 0 : 0;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, idx: i - from, pos, shuffle: this.shuffle, repeat: this.repeat, queue })); } catch { /* full or blocked */ }
  }
  /** Reads what `saveNow` wrote; anything that doesn't look right is ignored and the player starts empty. */
  private restore() {
    let s: any;
    try { s = JSON.parse(lsGet(SAVE_KEY) || 'null'); } catch { return; }
    if (!s || s.v !== 1 || !Array.isArray(s.queue)) return;
    const q: Track[] = s.queue.filter((t: any) => t && typeof t.url === 'string' && t.url);
    if (!q.length || q.length !== s.queue.length) return;
    for (const t of q) {
      t.cross = isCross(t.url);
      const ref = t.ref;
      if (ref && !t.live) t.refresh = () => this.resolver ? this.resolver(ref) : Promise.resolve(undefined);
    }
    this.queue = q;
    this.idx = Math.min(Math.max(0, Number(s.idx) | 0), q.length - 1);
    this.restoredPos = Math.max(0, Number(s.pos) || 0);
    this.shuffle = s.shuffle === true;
    this.repeat = s.repeat === 'all' || s.repeat === 'one' ? s.repeat : 'off';
    this.seq = q.length;
    this.restored = true;
  }
  emit() { this.subs.forEach((f) => { try { f(); } catch { /* subscriber gone */ } }); }
}

// One player per page, shared by every card instance (and other cards that want it).
const KEY = '__hifiWebPlayer';
export const WebPlayer: WebPlayerImpl = (window as any)[KEY] || ((window as any)[KEY] = (() => { const p = new WebPlayerImpl(); bindMediaSession(p); bindStreamTitle(p); return p; })());
