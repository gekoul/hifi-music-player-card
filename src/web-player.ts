// Plays audio in this browser tab, with real level analysis through Web Audio.
// Two elements: one connected to an analyser (same-origin / CORS-enabled streams),
// one plain (cross-origin streams that would play silent through Web Audio).

import type { AudioFormat } from './quality';
import { CONNECT_TIMEOUT, classify, type Phase } from './connect';
import { bindMediaSession } from './media-session';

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
  /** gets a fresh address when this one fails (a signed address that expired or was signed before a restart) */
  refresh?: () => Promise<string | undefined>;
  /** `refresh` was tried for this track since it was last started by hand */
  refreshed?: boolean;
  /** place in the list as it was loaded: turning shuffle off puts the queue back in this order */
  ord?: number;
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
const lsDel = (k: string) => { try { localStorage.removeItem(k); } catch { /* blocked */ } };
const lsGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* blocked */ } };

export class WebPlayerImpl {
  private audio: HTMLAudioElement | null = null;
  private audioX: HTMLAudioElement | null = null;
  private active: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private an: { L: AnalyserNode; R: AnalyserNode; S: AnalyserNode; tl: Float32Array<ArrayBuffer>; tr: Float32Array<ArrayBuffer>; f: Uint8Array<ArrayBuffer> } | null = null;
  private noGraph = false;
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
  private savedAt = 0;
  readonly subs = new Set<() => void>();

  constructor() {
    this.restore();
    if (typeof addEventListener === 'function') addEventListener('pagehide', () => this.saveNow());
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
    a.addEventListener('ended', () => { if (a === this.active) this.next(true); });
    ['play', 'pause', 'loadedmetadata', 'volumechange', 'emptied', 'seeked', 'playing'].forEach((ev) => a.addEventListener(ev, () => { if (a === this.active) this.emit(); }));
    // connecting → buffering → playing; a stall after it played
    ['loadedmetadata', 'loadeddata', 'progress', 'canplay'].forEach((ev) => a.addEventListener(ev, () => {
      if (a === this.active && !this.played && this.phase?.kind === 'connecting') { this.phase = { ...this.phase, kind: 'buffering' }; this.emit(); }
    }));
    a.addEventListener('playing', () => { if (a !== this.active) return; this.played = true; this.fails = 0; this.phase = { kind: 'playing', t0: Date.now(), title: this.cur()?.title }; this.emit(); });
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
  private el() { if (!this.audio) this.audio = this.mk(); return this.audio; }
  private elX() { if (!this.audioX) this.audioX = this.mk(); return this.audioX; }
  media() { return this.active || this.el(); }

  private graph() {
    if (this.noGraph) return;
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    try {
      const C = window.AudioContext || (window as any).webkitAudioContext;
      const ctx: AudioContext = new C();
      const src = ctx.createMediaElementSource(this.el());
      const split = ctx.createChannelSplitter(2);
      const mk = (n: number) => { const x = ctx.createAnalyser(); x.fftSize = n; x.smoothingTimeConstant = 0.6; return x; };
      const L = mk(1024), R = mk(1024), S = mk(4096);
      src.connect(ctx.destination); src.connect(S); src.connect(split); split.connect(L, 0); split.connect(R, 1);
      this.ctx = ctx;
      this.an = { L, R, S, tl: new Float32Array(1024), tr: new Float32Array(1024), f: new Uint8Array(S.frequencyBinCount) };
    } catch { this.ctx = null; this.an = null; }
  }

  /** Plays `list` from `start`. In shuffle mode the track at `start` plays first and the rest follow in random order. */
  load(list: Track[], start = 0) {
    const first = list[start];
    let q = list.filter((t) => t && t.url).map((t, i) => ({ ...t, alt: t.alt && [...t.alt], urls: t.urls || [t.url, ...(t.alt || [])], cross: t.cross ?? isCross(t.url), ord: t.ord ?? i }));
    let at = Math.max(0, list.filter((t, i) => i < start && t && t.url).length);
    if (this.shuffle && q.length > 1 && first?.url) { const f = q.splice(at, 1)[0]; q = [f, ...shuffled(q)]; at = 0; }
    this.queue = q;
    this.idx = at - 1;
    this.gen++;
    this.fails = 0;
    this.next();
    return this.gen;
  }
  /**
   * Adds a track to the end. `fill`: the rest of a list being loaded track by track, which in
   * shuffle mode goes to a random place among the tracks still to come.
   */
  append(gen: number, t: Track, fill = false) {
    if (gen !== this.gen || !t?.url) return;
    // tracks added by hand stay after the list when shuffle is turned off
    const tr = { ...t, cross: t.cross ?? isCross(t.url), ord: t.ord ?? 1e6 + this.seq++ };
    this.dirty = true;
    if (fill && this.shuffle) { const lo = this.idx + 1, at = lo + Math.floor(Math.random() * (this.queue.length - lo + 1)); this.queue.splice(at, 0, tr); }
    else this.queue.push(tr);
    if (this.idx >= this.queue.length - 1 && this.media().ended) this.next();
    this.emit();
  }
  /**
   * Shuffle on: the tracks still to come are put in random order. Off: the queue goes back to the
   * order it was loaded in, and carries on after the track that is playing.
   */
  setRepeat(r: 'off' | 'all' | 'one') { if (r !== this.repeat) { this.repeat = r; this.dirty = true; this.emit(); } }
  setShuffle(on: boolean) {
    if (on === this.shuffle) return;
    this.shuffle = on; this.dirty = true;
    const cur = this.cur();
    if (on) this.queue = [...this.queue.slice(0, this.idx + 1), ...shuffled(this.queue.slice(this.idx + 1))];
    else {
      this.queue = this.queue.map((t, i) => ({ t, i })).sort((a, b) => (a.t.ord ?? 1e9) - (b.t.ord ?? 1e9) || a.i - b.i).map((x) => x.t);
      if (cur) this.idx = this.queue.indexOf(cur);
    }
    this.emit();
  }
  /** `sameTrack`: another address of the same track (the connecting time keeps counting). */
  next(auto = false, sameTrack = false) {
    this.restored = false; this.dirty = true;
    const c = this.cur();
    // repeat one: the track that ended starts again, from the beginning (not for a live stream)
    if (auto && this.repeat === 'one' && c && !c.live) { const a = this.media(); try { a.currentTime = 0; } catch { /* not seekable */ } a.play().catch(() => this.emit()); this.emit(); return; }
    // repeat all: after the last track comes the first
    if (this.idx + 1 >= this.queue.length && this.repeat === 'all' && this.queue.length && !sameTrack && !c?.live) this.idx = -1;
    if (this.idx + 1 >= this.queue.length) { if (auto) this.idx = this.queue.length; if (auto) this.phase = null; this.emit(); return; }
    this.idx++;
    const t = this.queue[this.idx];
    const a = t.cross || this.noGraph ? this.elX() : this.el();
    if (this.active && this.active !== a) this.active.pause();
    this.active = a; this.stopped = false; this.zero = 0; this.failed = false; this.played = false; this.lookup = false;
    this.addrT0 = Date.now();
    this.phase = { kind: 'connecting', t0: sameTrack && this.phase ? this.phase.t0 : Date.now(), title: t.title, more: !!t.alt?.length };
    if (a === this.audio) this.graph();
    a.src = t.url;
    a.play().catch(() => this.emit());
    this.emit();
  }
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
  jump(i: number) { if (i < 0 || i >= this.queue.length) return; this.idx = i - 1; this.next(); }
  /** Up next: take entry `i` out (the playing track moves on to the next one). */
  remove(i: number) {
    if (i < 0 || i >= this.queue.length) return;
    this.dirty = true;
    if (i === this.idx) { this.queue.splice(i, 1); this.idx--; this.next(); return; }
    this.queue.splice(i, 1);
    if (i < this.idx) this.idx--;
    this.emit();
  }
  /** Up next: move entry `i` one place up (-1) or down (+1); the playing track keeps playing. */
  move(i: number, d: -1 | 1) {
    this.dirty = true;
    const j = i + d;
    if (i < 0 || j < 0 || i >= this.queue.length || j >= this.queue.length) return;
    [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
    if (this.idx === i) this.idx = j; else if (this.idx === j) this.idx = i;
    this.emit();
  }

  cmd(k: string, arg?: number) {
    const a = this.media();
    // after a reload: start the saved track, at the saved position
    if (this.restored) {
      if (k === 'seek' && arg !== undefined) { this.restoredPos = Math.max(0, arg); this.dirty = true; this.emit(); return; }
      if (k !== 'play' && k !== 'next' && k !== 'prev') return;
      if (k === 'play') {
        const pos = this.restoredPos, c = this.cur();
        this.idx--; this.next();
        if (c && !c.live && pos > 0) { const el = this.media(); el.addEventListener('loadedmetadata', () => { try { el.currentTime = pos; } catch { /* not seekable */ } }, { once: true }); }
        return;
      }
    }
    // Play after a failure (or a failed load stopped by hand): start the track again, fresh address included
    if (k === 'play' && this.cur() && (this.failed || a.error)) { this.retry(); return; }
    if (k === 'play') { const c = this.cur(); if (c) { if (a === this.audio) this.graph(); if (this.stopped && c.cross) a.src = c.url; a.play().catch(() => {}); } }
    else if (k === 'pause') a.pause();
    else if (k === 'stop') { this.phase = null; a.pause(); try { if (this.cur()?.cross) { a.removeAttribute('src'); a.load(); } else a.currentTime = 0; } catch { /* not seekable */ } this.stopped = true; this.emit(); return; }
    else if (k === 'next') { this.fails = 0; this.next(); }
    else if (k === 'prev') { this.fails = 0; this.prev(); }
    else if (k === 'seek' && arg !== undefined) { try { a.currentTime = Math.max(0, arg); } catch { /* live */ } }
    else if (k === 'mute') { a.muted = !a.muted; this.emit(); return; }
    if (['play', 'next', 'prev', 'seek'].includes(k)) this.stopped = false;
  }
  setVol(v: number) {
    [this.audio, this.audioX].forEach((x) => { if (x) x.volume = v; });
    if (!this.audio) this.el().volume = v;
    lsSet(VOL_KEY, String(v));
    this.emit();
  }

  /** Reports the transport state. An unpaused element can report `playing` while the
   * connection phase is still buffering. Use `phase` to wait for the browser's `playing` event.
   */
  state(): { state: string; attributes: Record<string, any> } {
    const a = this.active, t = this.cur();
    const sv = lsGet(VOL_KEY);
    const vol = a ? a.volume : sv === null ? 1 : +sv;
    if (t && this.restored) {
      return { state: 'paused', attributes: {
        media_title: t.title, media_artist: t.artist, media_content_id: t.id || t.url, hifi_format: t.fmt, media_album_name: t.album, entity_picture: t.art,
        media_duration: t.live ? 0 : t.dur, media_position: this.restoredPos, media_position_updated_at: new Date().toISOString(),
        volume_level: vol, is_volume_muted: false, shuffle: this.shuffle, repeat: this.repeat,
      } };
    }
    if (!a || !t) return { state: 'idle', attributes: { volume_level: vol, shuffle: this.shuffle, repeat: this.repeat } };
    const live = !Number.isFinite(a.duration);
    return {
      state: this.failed || this.stopped || a.ended ? 'idle' : a.paused ? 'paused' : 'playing',
      attributes: {
        media_title: t.title, media_artist: t.artist, media_content_id: t.id || t.url, hifi_format: t.fmt, media_album_name: t.album, entity_picture: t.art,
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
    if (!an || !this.ctx || !this.audio || this.active !== this.audio || this.audio.paused) return null;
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
    if (!an || !this.audio || this.active !== this.audio || this.audio.paused || this.audio.currentTime < 2) { this.zero = 0; return; }
    an.L.getFloatTimeDomainData(an.tl); an.R.getFloatTimeDomainData(an.tr);
    const zero = an.tl.every((x) => x === 0) && an.tr.every((x) => x === 0);
    if (!zero) { this.zero = 0; return; }
    if (++this.zero >= 4) this.fallback();
  }
  private fallback() {
    const old = this.audio!, t = old.currentTime, src = old.src;
    old.pause(); old.removeAttribute('src'); old.load();
    this.zero = 0;
    const cur = this.cur(); if (cur) cur.cross = true;
    const a = this.elX(); this.active = a; a.src = src;
    a.addEventListener('loadedmetadata', () => { try { a.currentTime = t; } catch { /* not seekable */ } }, { once: true });
    a.play().catch(() => this.emit());
  }
  /** Writes the queue, track, position, Shuffle and Repeat to this browser (at most 500 tracks around the playing one). */
  saveNow() {
    this.dirty = false; this.savedAt = Date.now();
    if (!this.queue.length) { lsDel(SAVE_KEY); return; }
    const n = this.queue.length, i = Math.min(Math.max(0, this.idx), n - 1);
    const from = Math.max(0, Math.min(i - 50, n - SAVE_MAX));
    const queue = this.queue.slice(from, from + SAVE_MAX).map(({ refresh, refreshed, cross, ...t }) => t);
    const pos = this.restored ? this.restoredPos : this.active && !this.cur()?.live ? this.active.currentTime || 0 : 0;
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
export const WebPlayer: WebPlayerImpl = (window as any)[KEY] || ((window as any)[KEY] = (() => { const p = new WebPlayerImpl(); bindMediaSession(p); return p; })());
