import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// The browser player needs a page: a window, a location and an audio element that does nothing.
class FakeAudio {
  src = ''; volume = 1; muted = false; paused = true; ended = false; currentTime = 0; duration = 60; preload = '';
  readyState = 4; error = null; buffered = { length: 0 };
  addEventListener() { /* no events */ }
  getAttribute(k: string) { return k === 'src' ? this.src : null; }
  removeAttribute() { this.src = ''; }
  canPlayType() { return ''; }
  load() { /* nothing */ }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}
let WP: any;
beforeAll(async () => {
  const g = globalThis as any;
  g.window = g; g.location = { href: 'http://ha.local/', origin: 'http://ha.local', protocol: 'http:' };
  g.Audio = FakeAudio; g.localStorage = { getItem: () => null, setItem: () => {} };
  WP = (await import('../../src/web-player')).WebPlayer;
});

const list = (n: number) => Array.from({ length: n }, (_, i) => ({ url: `http://ha.local/t${i}.flac`, title: `T${i}` }));
const titles = () => WP.queue.map((t: any) => t.title);
const upcoming = () => titles().slice(WP.idx + 1);

describe('shuffle on This browser', () => {
  beforeEach(() => { WP.setShuffle(false); WP.load(list(12), 0); });

  it('reports shuffle in its state, off by default', () => {
    expect(WP.state().attributes.shuffle).toBe(false);
    WP.setShuffle(true);
    expect(WP.state().attributes.shuffle).toBe(true);
  });

  it('turning it on shuffles only what is still to come; the playing track keeps playing', () => {
    WP.cmd('next'); WP.cmd('next');          // T2 playing, T0 and T1 played
    WP.setShuffle(true);
    expect(WP.cur().title).toBe('T2');
    expect(titles().slice(0, 3)).toEqual(['T0', 'T1', 'T2']);
    expect([...upcoming()].sort()).toEqual(list(12).slice(3).map((t) => t.title).sort());
    expect(upcoming()).not.toEqual(list(12).slice(3).map((t) => t.title));   // 1 in 9! to fail by chance
  });

  it('turning it off puts the queue back in its own order and goes on after the playing track', () => {
    WP.setShuffle(true);
    WP.cmd('next'); WP.cmd('next');
    const now = WP.cur().title;
    WP.setShuffle(false);
    expect(titles()).toEqual(list(12).map((t) => t.title));
    expect(WP.cur().title).toBe(now);
    expect(WP.idx).toBe(+now.slice(1));
  });

  it('a list loaded in shuffle mode starts with the chosen track and plays the rest in random order', () => {
    WP.setShuffle(true);
    WP.load(list(12), 5);
    expect(WP.idx).toBe(0);
    expect(WP.cur().title).toBe('T5');
    expect([...upcoming()].sort()).toEqual(list(12).filter((_, i) => i !== 5).map((t) => t.title).sort());
    WP.setShuffle(false);
    expect(titles()).toEqual(list(12).map((t) => t.title));
    expect(WP.idx).toBe(5);
  });

  it('a list filled in track by track lands among the tracks to come; tracks added by hand stay last', () => {
    WP.setShuffle(true);
    const all = list(12), g = WP.load([{ ...all[3], ord: 3 }], 0);
    WP.append(g, { url: 'http://ha.local/mine.flac', title: 'Mine' });
    all.forEach((t, i) => { if (i !== 3) WP.append(g, { ...t, ord: i }, true); });
    expect(WP.cur().title).toBe('T3');
    expect(WP.queue).toHaveLength(13);
    WP.setShuffle(false);
    expect(titles()).toEqual([...all.map((t) => t.title), 'Mine']);
    expect(WP.cur().title).toBe('T3');
  });

  it('a list loaded with shuffle off plays in order', () => {
    WP.load(list(5), 2);
    expect(WP.cur().title).toBe('T2');
    expect(titles()).toEqual(['T0', 'T1', 'T2', 'T3', 'T4']);
  });
});
