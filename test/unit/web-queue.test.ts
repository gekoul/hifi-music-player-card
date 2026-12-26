import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { FakeAudio, MemStorage, installPage } from './fake-audio';

let WebPlayerImpl: any, MAX_FAILS = 0, WP: any, store: MemStorage, clampCrossfade: (v: unknown) => number;
beforeAll(async () => { store = installPage(); ({ WebPlayerImpl, MAX_FAILS, clampCrossfade } = await import('../../src/web-player')); });
beforeEach(() => store.clear());

const list = (n: number) => Array.from({ length: n }, (_, i) => ({ url: `http://ha.local/t${i}.flac`, title: `T${i}` }));
const titles = () => WP.queue.map((t: any) => t.title);
const upcoming = () => titles().slice(WP.idx + 1);

describe('shuffle on This browser', () => {
  beforeEach(() => { WP = new WebPlayerImpl(); WP.load(list(12), 0); });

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

const fail = (a: FakeAudio) => { a.error = { code: 4 }; a.fire('error'); };

describe('repeat on This browser', () => {
  beforeEach(() => { WP = new WebPlayerImpl(); WP.load(list(3), 0); });

  it('reports repeat, off by default', () => {
    expect(WP.state().attributes.repeat).toBe('off');
    WP.setRepeat('all');
    expect(WP.state().attributes.repeat).toBe('all');
  });

  it('repeat all: the end of the queue goes back to the first track', () => {
    WP.setRepeat('all'); WP.jump(2);
    WP.next(true);
    expect(WP.cur().title).toBe('T0');
  });

  it('repeat all: Next on the last track goes to the first', () => {
    WP.setRepeat('all'); WP.jump(2);
    WP.cmd('next');
    expect(WP.idx).toBe(0);
  });

  it('repeat all: Previous on the first track goes to the last', () => {
    WP.setRepeat('all');
    WP.cmd('prev');
    expect(WP.idx).toBe(2);
  });

  it('repeat one: the track ends and starts again', () => {
    WP.setRepeat('one'); WP.jump(1);
    const a = WP.media(); a.currentTime = 59;
    a.fire('ended');
    expect(WP.cur().title).toBe('T1');
    expect(WP.media().currentTime).toBe(0);
    expect(WP.media().paused).toBe(false);
  });

  it('repeat one: Next by hand still moves on', () => {
    WP.setRepeat('one');
    WP.cmd('next');
    expect(WP.idx).toBe(1);
  });

  it('repeat off: the end of the queue stops', () => {
    WP.jump(2);
    WP.next(true);
    expect(WP.idx).toBe(3);
    expect(WP.phase).toBeNull();
  });

  it('repeat one on a failing track stops after MAX_FAILS', () => {
    WP = new WebPlayerImpl(); WP.setRepeat('one'); WP.load(list(1), 0);
    for (let i = 0; i < MAX_FAILS + 2 && WP.phase?.kind !== 'failed'; i++) fail(WP.media());
    expect(WP.phase?.kind).toBe('failed');
    const sets = FakeAudio.all.reduce((n, x) => n + x.srcSets, 0);
    fail(WP.media());
    expect(FakeAudio.all.reduce((n, x) => n + x.srcSets, 0)).toBe(sets);
  });

  it('repeat all on a queue where every track fails stops after MAX_FAILS', () => {
    WP.setRepeat('all');
    for (let i = 0; i < 20 && WP.phase?.kind !== 'failed'; i++) fail(WP.media());
    expect(WP.phase?.kind).toBe('failed');
  });
});

const KEY = 'hifi_mpc_browser_queue';
const saved = () => JSON.parse(store.getItem(KEY) || 'null');
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('the queue is kept over a reload', () => {
  beforeEach(() => { WP = new WebPlayerImpl(); WP.load(list(12), 0); });

  it('saves the queue, track, position, shuffle and repeat', () => {
    WP.jump(4); WP.media().currentTime = 33;
    WP.setShuffle(true); WP.setRepeat('all');
    WP.saveNow();
    const s = saved();
    expect(s).toMatchObject({ v: 1, idx: 4, pos: 33, shuffle: true, repeat: 'all' });
    expect(s.queue).toHaveLength(12);
    expect(s.queue[4].title).toBe('T4');
    expect(s.queue[0].refresh).toBeUndefined();
  });

  it("a station's song is not kept over a reload", () => {
    WP.load([{ url: 'https://s.example/live', title: 'Imagine 897', artist: 'Live radio', live: true, cross: true }], 0);
    WP.cur().song = 'Talking Heads - Psycho Killer'; WP.cur().songSeen = true;
    WP.saveNow();
    expect(saved().queue[0].song).toBeUndefined();
    expect(saved().queue[0].songSeen).toBeUndefined();
    WP = new WebPlayerImpl();
    expect(WP.cur().title).toBe('Imagine 897');
    expect(WP.state().attributes.hifi_song).toBeUndefined();
  });

  it('a new player restores it paused', () => {
    WP.jump(4); WP.media().currentTime = 33; WP.setRepeat('one'); WP.saveNow();
    const order = titles(), sets = FakeAudio.all.reduce((n, x) => n + x.srcSets, 0);
    WP = new WebPlayerImpl();
    expect(titles()).toEqual(order);
    expect(WP.cur().title).toBe('T4');
    const st = WP.state();
    expect(st.state).toBe('paused');
    expect(st.attributes).toMatchObject({ media_title: 'T4', media_position: 33, repeat: 'one', shuffle: false });
    expect(WP.restored).toBe(true);
    expect(FakeAudio.all.reduce((n, x) => n + x.srcSets, 0)).toBe(sets);
  });

  it('Play after a restore starts the saved track at the saved position', () => {
    WP.jump(4); WP.media().currentTime = 33; WP.saveNow();
    WP = new WebPlayerImpl();
    WP.cmd('play');
    const a = WP.media();
    expect(a.src).toBe('http://ha.local/t4.flac');
    a.fire('loadedmetadata');
    expect(a.currentTime).toBe(33);
    expect(a.paused).toBe(false);
    expect(WP.restored).toBe(false);
  });

  it('restored track with a refused address is looked up again', async () => {
    WP.load([{ url: 'http://ha.local/old.flac?authSig=x', title: 'A', ref: { src: 'ms', id: 'ms/ds/1' } }]); WP.saveNow();
    WP = new WebPlayerImpl();
    const asked: unknown[] = [];
    WP.resolver = async (ref: unknown) => { asked.push(ref); return 'http://ha.local/new.flac?authSig=y'; };
    WP.cmd('play');
    fail(WP.media());
    await tick(); await tick();
    expect(asked).toEqual([{ src: 'ms', id: 'ms/ds/1' }]);
    expect(WP.media().src).toBe('http://ha.local/new.flac?authSig=y');
    expect(WP.phase?.kind).not.toBe('failed');
  });

  it('radio stations keep their addresses', () => {
    WP.load([{ url: 'http://radio.example/a', alt: ['http://radio.example/b'], title: 'Station', live: true }]); WP.saveNow();
    WP = new WebPlayerImpl();
    expect(WP.cur()).toMatchObject({ url: 'http://radio.example/a', alt: ['http://radio.example/b'], live: true });
    expect(WP.cur().refresh).toBeUndefined();
  });

  it('bad saved data starts an empty player', () => {
    for (const bad of ['{', '{"v":0}', '{"v":1,"queue":"x"}', '{"v":1,"queue":[{"title":"no url"}],"idx":0}', 'null']) {
      store.setItem(KEY, bad);
      expect(() => { WP = new WebPlayerImpl(); }).not.toThrow();
      expect(WP.queue).toHaveLength(0);
      expect(WP.state().state).toBe('idle');
    }
  });

  it('saves at most 500 tracks', () => {
    WP.load(list(900), 600); WP.saveNow();
    const s = saved();
    expect(s.queue).toHaveLength(500);
    expect(s.queue[s.idx].title).toBe('T600');
  });
});

describe('gapless: the next track loads while one plays', () => {
  beforeEach(() => { WP = new WebPlayerImpl(); WP.load(list(3), 0); });
  const prep = () => WP.prepared;
  const kind = (el: unknown) => WP.pool.find((p: any) => p.el === el)?.analysed;
  /** elements neither playing nor holding the next track must not be loading anything */
  const idle = () => WP.pool.filter((p: any) => p.el !== WP.media() && p.el !== prep()?.el).map((p: any) => p.el.src);

  it('the next track is loaded while the current one plays', () => {
    WP.prepare();
    expect(prep().el).not.toBe(WP.media());
    expect(prep().el.src).toBe('http://ha.local/t1.flac');
    expect(prep().el.paused).toBe(true);
  });

  it('when the track ends the prepared one starts at once', () => {
    WP.prepare();
    const el = prep().el, sets = el.srcSets;
    WP.media().fire('ended');
    expect(WP.media()).toBe(el);
    expect(WP.cur().title).toBe('T1');
    expect(el.srcSets).toBe(sets);
    expect(el.paused).toBe(false);
    expect(idle()).toEqual(['']);
  });

  it('nothing is prepared for a live track, repeat one, or the last track with repeat off', () => {
    WP.load([{ url: 'http://radio.example/a', title: 'S', live: true }, ...list(1)]); WP.prepare();
    expect(prep()).toBeUndefined();
    WP.load(list(3)); WP.setRepeat('one'); WP.prepare();
    expect(prep()).toBeUndefined();
    WP.setRepeat('off'); WP.jump(2); WP.prepare();
    expect(prep()).toBeUndefined();
    WP.setRepeat('all'); WP.prepare();
    expect(prep().el.src).toBe('http://ha.local/t0.flac');
  });

  it('a change to the queue drops the prepared track', () => {
    const changes: Array<[string, () => void]> = [['move', () => WP.move(1, 1)], ['remove', () => WP.remove(1)], ['jump', () => WP.jump(1)], ['shuffle', () => WP.setShuffle(true)]];
    for (const [name, change] of changes) {
      WP = new WebPlayerImpl(); WP.load(list(6), 0); WP.prepare();
      change();
      WP.prepare();
      expect(prep()?.el.src, name).toBe(WP.queue[WP.idx + 1].url);
      expect(idle().every((s: string) => s === ''), name).toBe(true);
    }
  });

  it('cross-origin and same-origin tracks use the matching element kind', () => {
    WP.load([...list(1), { url: 'http://other.example/x.mp3', title: 'X' }, ...list(1)]);
    WP.prepare();
    expect(kind(prep().el)).toBe(false);
    WP.media().fire('ended');
    expect(WP.cur().title).toBe('X');
    WP.prepare();
    expect(kind(prep().el)).toBe(true);
  });
});

describe('crossfade', () => {
  let a: FakeAudio, p: FakeAudio;
  beforeEach(() => {
    vi.useFakeTimers();
    WP = new WebPlayerImpl(); WP.load(list(3), 0);
    a = WP.media(); a.fire('playing');   // the track plays: the next one loads
    p = WP.prepared.el;
  });
  afterEach(() => vi.useRealTimers());
  const at = (t: number) => { a.currentTime = t; a.fire('timeupdate'); };
  const playing = () => WP.pool.filter((x: any) => !x.el.paused).map((x: any) => x.el);

  it('crossfade 0: no overlap', () => {
    at(59.5);
    expect(p.paused).toBe(true);
    a.fire('ended');
    expect(WP.media()).toBe(p);
  });

  it('crossfade 4: the next track starts 4 s before the end and the volumes cross', () => {
    WP.crossfadeS = 4;
    at(55);
    expect(p.paused).toBe(true);
    at(56);
    expect(p.paused).toBe(false);
    expect(p.volume).toBe(0);
    expect(WP.cur().title).toBe('T1');
    vi.advanceTimersByTime(2000);
    expect(a.volume).toBeCloseTo(0.5, 1);
    expect(p.volume).toBeCloseTo(0.5, 1);
    vi.advanceTimersByTime(2100);
    expect(a.paused).toBe(true);
    expect(p.volume).toBe(1);
    expect(playing()).toEqual([p]);
    expect(WP.state().attributes.volume_level).toBe(1);
  });

  it('no crossfade for live tracks or when the next track has not loaded', () => {
    WP.crossfadeS = 4;
    p.readyState = 1;
    at(57);
    expect(p.paused).toBe(true);
    WP.load([{ url: 'http://radio.example/a', title: 'S', live: true }, ...list(1)]);
    const r = WP.media(); r.fire('playing'); r.currentTime = 57; r.fire('timeupdate');
    expect(playing()).toEqual([r]);
  });

  it('next during a crossfade leaves one track playing', () => {
    WP.crossfadeS = 4;
    at(57);
    vi.advanceTimersByTime(1000);
    WP.cmd('next');
    expect(WP.cur().title).toBe('T2');
    expect(playing()).toHaveLength(1);
    expect(playing()[0].src).toBe('http://ha.local/t2.flac');
    expect(playing()[0].volume).toBe(1);
    vi.advanceTimersByTime(5000);
    expect(playing()).toHaveLength(1);
    expect(playing()[0].volume).toBe(1);
  });

  it('volume and mute during a crossfade apply to both', () => {
    WP.crossfadeS = 4;
    at(57);
    vi.advanceTimersByTime(1000);
    WP.setVol(0.5);
    expect(WP.state().attributes.volume_level).toBe(0.5);
    WP.cmd('mute');
    expect(a.muted && p.muted).toBe(true);
    vi.advanceTimersByTime(4000);
    expect(p.volume).toBe(0.5);
    expect(playing()).toEqual([p]);
  });

  it('crossfade is clamped to 0–12', () => {
    expect(clampCrossfade(30)).toBe(12);
    expect(clampCrossfade(-1)).toBe(0);
    expect(clampCrossfade(undefined)).toBe(0);
    expect(clampCrossfade('3')).toBe(3);
    expect(clampCrossfade('x')).toBe(0);
  });
});

describe('review fixes', () => {
  afterEach(() => vi.useRealTimers());

  it('after a crossfade the next track plays at full volume', () => {
    vi.useFakeTimers();
    WP = new WebPlayerImpl(); WP.crossfadeS = 4; WP.load(list(4), 0);
    const a = WP.media(); a.fire('playing');
    a.currentTime = 56; a.fire('timeupdate');
    vi.advanceTimersByTime(4100);
    expect(WP.prepared.el.volume, 'the track loaded ahead').toBe(1);
    WP.cmd('next');
    expect(WP.media().volume, 'the track started by Next').toBe(1);
  });

  it('the saved position is only for the saved track', () => {
    WP = new WebPlayerImpl(); WP.load(list(3), 0); WP.media().currentTime = 42; WP.saveNow();
    WP = new WebPlayerImpl();
    WP.cmd('play');
    WP.cmd('next');
    const el = WP.media(); el.fire('loadedmetadata');
    expect(WP.cur().title).toBe('T1');
    expect(el.currentTime).toBe(0);
  });

  it('a tab that did not play leaves the saved queue alone when it closes', () => {
    const empty = new WebPlayerImpl();
    const B = new WebPlayerImpl(); B.load(list(3), 0); B.saveNow();
    const restoredOnly = new WebPlayerImpl();
    B.jump(2); B.saveNow();
    empty.leave(); restoredOnly.leave();
    expect(saved()?.idx).toBe(2);
    B.leave();
    expect(saved()?.idx).toBe(2);
  });

  it('no crossfade where the page cannot set an element\'s volume (iPhone, iPad)', () => {
    vi.useFakeTimers();
    const g = globalThis as any, Real = g.Audio;
    g.Audio = class extends FakeAudio { constructor() { super(); Object.defineProperty(this, 'volume', { get: () => 1, set: () => {} }); } };
    try {
      WP = new WebPlayerImpl(); WP.crossfadeS = 4; WP.load(list(3), 0);
      const a = WP.media(); a.fire('playing');
      const p = WP.prepared.el;
      a.currentTime = 57; a.fire('timeupdate');
      expect(p.paused).toBe(true);
      a.fire('ended');
      expect(WP.media()).toBe(p);
    } finally { g.Audio = Real; }
  });
});

describe('1.6.1: a queue brought back after a reload', () => {
  afterEach(() => vi.useRealTimers());

  it('Mute works before Play, the state says so, and Play keeps it muted', () => {
    WP = new WebPlayerImpl(); WP.load(list(3), 0); WP.media().currentTime = 20; WP.saveNow();
    WP = new WebPlayerImpl();
    WP.cmd('mute');
    expect(WP.state().attributes.is_volume_muted).toBe(true);
    WP.cmd('play');
    expect(WP.media().muted).toBe(true);
    expect(WP.state().attributes.is_volume_muted).toBe(true);
  });

  it('Stop before Play goes back to the start of the track', () => {
    WP = new WebPlayerImpl(); WP.load(list(3), 0); WP.media().currentTime = 20; WP.saveNow();
    WP = new WebPlayerImpl();
    WP.cmd('stop');
    expect(WP.state().attributes.media_position).toBe(0);
  });

  it('a folder track shows its length before Play (learnt while it played, kept in the save)', () => {
    WP = new WebPlayerImpl(); WP.load(list(3), 0);
    const a = WP.media(); a.duration = 185; a.fire('loadedmetadata'); a.fire('playing');
    const p = WP.prepared.el; p.duration = 201; p.fire('loadedmetadata');
    WP.saveNow();
    expect(saved().queue[1].dur, 'the track loaded ahead').toBe(201);
    WP = new WebPlayerImpl();
    expect(WP.state().attributes.media_duration).toBe(185);
  });

  it('a queue played to its end comes back at its first track, from the start', () => {
    WP = new WebPlayerImpl(); WP.load(list(3), 0);
    WP.jump(2); const a = WP.media(); a.currentTime = 60; a.fire('ended');
    WP.saveNow();
    expect(saved()).toMatchObject({ idx: 0, pos: 0 });
  });
});

describe('1.6.1: a silent stream during a crossfade', () => {
  afterEach(() => vi.useRealTimers());

  it('moves to the plain player without a crash when both plain players are busy', () => {
    vi.useFakeTimers();
    const far = (n: number) => ({ url: `http://other.host/s${n}.mp3`, title: `F${n}` });
    WP = new WebPlayerImpl(); WP.crossfadeS = 4;
    WP.load([far(0), { url: 'http://ha.local/t1.flac', title: 'T1' }, far(2)], 0);
    const a = WP.media(); a.fire('playing');
    a.currentTime = 57; a.fire('timeupdate');          // crossfade: T1 plays, F0 fades out
    const b = WP.media(); expect(WP.cur().title).toBe('T1');
    b.fire('playing');                                  // F2 loads ahead in the other plain player
    expect(() => WP.fallback()).not.toThrow();
    expect(WP.cur().cross).toBe(true);
    expect(WP.analysed(WP.media())).toBe(false);
    expect(WP.media().src).toBe('http://ha.local/t1.flac');
  });
});

describe('the end of the queue, and tracks added by hand', () => {
  beforeEach(() => { WP = new WebPlayerImpl(); });
  const start = () => { const a = WP.media(); a.fire('playing'); return a; };

  it('removing the playing track when it is the last one stops the music', () => {
    WP.load(list(2), 1); const a = start();
    WP.remove(1);
    expect(a.paused).toBe(true);
    expect(a.getAttribute('src')).toBeNull();
    expect(WP.state().state).toBe('idle');
    expect(titles()).toEqual(['T0']);
  });

  it('removing it with Repeat all goes on with the first track', () => {
    WP.load(list(2), 1); start(); WP.setRepeat('all');
    WP.remove(1);
    expect(WP.cur().title).toBe('T0');
    expect(WP.media().paused).toBe(false);
  });

  it('Play after the queue ended starts it again from the first track', () => {
    WP.load(list(2), 1); const a = start(); a.fire('ended');
    expect(WP.state().state).toBe('idle');
    WP.cmd('play');
    expect(WP.cur().title).toBe('T0');
    expect(WP.media().paused).toBe(false);
  });

  it('a track added after the queue ended plays', () => {
    const g = WP.load(list(1), 0); start().fire('ended');
    WP.append(g, { url: 'http://ha.local/new.flac', title: 'NEW' });
    expect(WP.cur().title).toBe('NEW');
    expect(WP.media().src).toBe('http://ha.local/new.flac');
    expect(WP.media().paused).toBe(false);
  });

  // the queue is over, but no track ended: the element was emptied, so its own `ended` says nothing
  for (const next of [false, true]) it(`a track added after the playing last one was removed plays (${next ? 'Play next' : 'Add to queue'})`, () => {
    const g = WP.load(list(2), 1); start();
    WP.remove(1);
    WP.append(g, { url: 'http://ha.local/new.flac', title: 'NEW' }, false, next);
    expect(titles()).toEqual(['T0', 'NEW']);
    expect(WP.cur().title).toBe('NEW');
    expect(WP.media().src).toBe('http://ha.local/new.flac');
    expect(WP.media().paused).toBe(false);
  });

  it('the same when the only track was removed', () => {
    const g = WP.load(list(1), 0); start();
    WP.remove(0);
    WP.append(g, { url: 'http://ha.local/new.flac', title: 'NEW' });
    expect(WP.media().src).toBe('http://ha.local/new.flac');
    expect(WP.media().paused).toBe(false);
  });

  it('Play next puts a track right after the playing one, Add to queue at the end', () => {
    const g = WP.load(list(3), 0); start();
    WP.append(g, { url: 'http://ha.local/a.flac', title: 'ADD' });
    WP.append(g, { url: 'http://ha.local/n.flac', title: 'NEXT' }, false, true);
    expect(titles()).toEqual(['T0', 'NEXT', 'T1', 'T2', 'ADD']);
    // and it stays there when shuffle is turned on and off again
    WP.setShuffle(true); WP.setShuffle(false);
    expect(titles()).toEqual(['T0', 'NEXT', 'T1', 'T2', 'ADD']);
  });
});

describe('a track paused before it started', () => {
  beforeEach(() => { vi.useFakeTimers(); WP = new WebPlayerImpl(); WP.timeoutS = 20; });
  afterEach(() => vi.useRealTimers());

  it('does not time out while it is paused; Play connects again', () => {
    WP.load(list(1), 0); WP.media().fire('loadedmetadata');
    WP.cmd('pause');
    vi.advanceTimersByTime(25000);
    expect(WP.failed).toBe(false);
    expect(WP.phase).toBeNull();
    expect(WP.state().state).toBe('paused');
    WP.cmd('play');
    expect(WP.phase.kind).toBe('connecting');
    vi.advanceTimersByTime(25000);
    expect(WP.phase).toMatchObject({ kind: 'failed', cause: 'timeout' });
  });

  it('is shown as paused, not as timed out, when the browser refuses to start it', async () => {
    const play = FakeAudio.prototype.play;
    FakeAudio.prototype.play = function () { return Promise.reject(new Error('NotAllowedError')); };
    try {
      WP.load(list(1), 0);
      await vi.advanceTimersByTimeAsync(25000);
      expect(WP.failed).toBe(false);
      expect(WP.phase).toBeNull();
      expect(WP.state().state).toBe('paused');
    } finally { FakeAudio.prototype.play = play; }
  });
});
