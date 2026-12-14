// A page for the browser player in Node: window, location, localStorage and an <audio> element that keeps its
// state, counts the addresses it was given, and fires the events a test asks for.

export class FakeAudio {
  static all: FakeAudio[] = [];
  private _src = '';
  srcSets = 0;
  volume = 1; muted = false; paused = true; ended = false; currentTime = 0; duration = 60; preload = '';
  readyState = 4; error: { code: number } | null = null; buffered = { length: 0, start: () => 0, end: () => 0 };
  private ls = new Map<string, Array<{ f: () => void; once: boolean }>>();
  constructor() { FakeAudio.all.push(this); }
  get src() { return this._src; }
  set src(v: string) { this._src = v; this.srcSets++; this.ended = false; this.currentTime = 0; }
  addEventListener(t: string, f: () => void, o?: { once?: boolean }) { (this.ls.get(t) || this.ls.set(t, []).get(t)!).push({ f, once: !!o?.once }); }
  /** Fires an event, as the browser would. */
  fire(t: string) {
    if (t === 'ended') { this.ended = true; this.paused = true; }
    const l = this.ls.get(t) || [];
    this.ls.set(t, l.filter((x) => !x.once));
    l.forEach((x) => x.f());
  }
  getAttribute(k: string) { return k === 'src' ? this._src || null : null; }
  removeAttribute() { this._src = ''; }
  canPlayType() { return ''; }
  load() { /* nothing */ }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}

export class MemStorage {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}

/** Installs the page globals; returns the storage so a test can read or spoil what was saved. */
export function installPage(): MemStorage {
  const g = globalThis as any;
  const store = new MemStorage();
  g.window = g; g.location = { href: 'http://ha.local/', origin: 'http://ha.local', protocol: 'http:' };
  g.Audio = FakeAudio; g.localStorage = store;
  g.MediaMetadata = class { constructor(o: object) { Object.assign(this, o); } };
  return store;
}
