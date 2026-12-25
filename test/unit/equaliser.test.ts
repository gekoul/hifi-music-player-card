import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { FakeAudio, MemStorage, installPage } from './fake-audio';
import { BANDS, EQ_KEY, FLAT, PRESETS, gains, isFlat, preset, validEq } from '../../src/equaliser';

describe('the gains of the equaliser', () => {
  it('five bands, flat by default', () => {
    expect(BANDS).toEqual([60, 250, 1000, 4000, 12000]);
    expect(gains(FLAT, 1)).toEqual({ g: [0, 0, 0, 0, 0], pre: 0 });
    expect(isFlat(FLAT)).toBe(true);
  });
  it('the level drops by the largest boost, and not for a cut', () => {
    expect(gains({ g: [6, 3, 0, 0, 1], loud: false }, 1)).toEqual({ g: [6, 3, 0, 0, 1], pre: -6 });
    expect(gains({ g: [-6, 0, 0, 0, 0], loud: false }, 1).pre).toBe(0);
  });
  it('loudness: more bass and treble the lower the volume, none from 70 %', () => {
    const at = (v: number) => gains({ g: [0, 0, 0, 0, 0], loud: true }, v).g;
    expect(at(1)).toEqual([0, 0, 0, 0, 0]);
    expect(at(0.7)).toEqual([0, 0, 0, 0, 0]);
    expect(at(0.35)[0]).toBeCloseTo(4); expect(at(0)[0]).toBeCloseTo(8);
    expect(at(0.2)[4]).toBeGreaterThan(at(0.5)[4]);
    expect(at(0)[2]).toBe(0);
  });
  it('loudness never adds more than the volume has taken away', () => {
    for (let v = 0.05; v < 1; v += 0.05) expect(gains({ g: [0, 0, 0, 0, 0], loud: true }, v).g[0]).toBeLessThanOrEqual(-20 * Math.log10(v));
  });
  it('names the preset that is set', () => {
    for (const k of Object.keys(PRESETS) as (keyof typeof PRESETS)[]) expect(preset(PRESETS[k])).toBe(k);
    expect(preset([1, 2, 3, 4, 5])).toBeUndefined();
  });
  it('what was saved is read back within limits; anything else is flat', () => {
    expect(validEq({ g: [99, -99, 1.4, 0, 0], loud: true })).toEqual({ g: [12, -12, 1, 0, 0], loud: true });
    for (const bad of [null, 5, { g: [1] }, { g: 'x' }, { g: [1, 2, 3, 4, null] }]) expect(validEq(bad)).toEqual(FLAT);
  });
});

// Web Audio as far as the player uses it: which node feeds which
class Node { out: Node[] = []; gain = { value: 1 }; frequency = { value: 0 }; Q = { value: 0 }; type = ''; fftSize = 0; frequencyBinCount = 8; constructor(public kind: string) {}
  connect(n: Node) { this.out.push(n); } disconnect() { this.out = []; } }
class Ctx { static last: Ctx; destination = new Node('out'); state = 'running'; made: Node[] = []; constructor() { Ctx.last = this; }
  private mk(k: string) { const n = new Node(k); this.made.push(n); return n; }
  createGain() { return this.mk('gain'); } createChannelSplitter() { return this.mk('split'); } createAnalyser() { return this.mk('an'); } createBiquadFilter() { return this.mk('eq'); } createMediaElementSource() { return this.mk('src'); } }
const between = () => { const seen: string[] = []; let n: Node | undefined = Ctx.last.made.find((x) => x.kind === 'src')!; while (n && n.kind !== 'out') { seen.push(n.kind); n = n.out.find((x) => x.kind !== 'an' && x.kind !== 'split'); } return n ? seen : null; };

describe('the equaliser of This browser', () => {
  let Impl: any, W: any, store: MemStorage;
  beforeAll(async () => { store = installPage(); (globalThis as any).AudioContext = Ctx; ({ WebPlayerImpl: Impl } = await import('../../src/web-player')); });
  beforeEach(() => { store.clear(); FakeAudio.all.length = 0; W = new Impl(); });
  const play = (cross = false) => W.load([{ url: 'http://ha.local/a.mp3', title: 'A', cross }]);
  const filters = () => Ctx.last.made.filter((x) => x.kind === 'eq');

  it('flat: the sound does not pass through the filters', () => { play(); expect(between()).not.toContain('eq'); });
  it('set while playing: five filters between the player and the speakers, with the gains', () => {
    play(); W.setEq({ g: [6, 3, 0, 0, 1], loud: false });
    expect(between()!.filter((k) => k === 'eq')).toHaveLength(5);
    expect(filters().map((f) => f.gain.value)).toEqual([6, 3, 0, 0, 1]);
    W.setEq(FLAT);
    expect(between()).not.toContain('eq');
  });
  it('set before playing: used from the start, and still there after a reload', () => {
    W.setEq({ g: [0, 0, 0, 3, 6], loud: false });
    expect(JSON.parse(store.getItem(EQ_KEY)!)).toEqual({ g: [0, 0, 0, 3, 6], loud: false });
    W = new Impl(); play();
    expect(W.eq.g).toEqual([0, 0, 0, 3, 6]);
    expect(filters().map((f) => f.gain.value)).toEqual([0, 0, 0, 3, 6]);
  });
  it('loudness follows the volume', () => {
    play(); W.setEq({ g: [0, 0, 0, 0, 0], loud: true }); W.setVol(0.35);
    expect(filters()[0].gain.value).toBeCloseTo(4);
    W.setVol(1);
    expect(filters()[0].gain.value).toBe(0);
  });
  it('a stream outside Web Audio cannot be adjusted, and the player says so', () => {
    expect(W.eqBlocked()).toBe(false);
    play(); expect(W.eqBlocked()).toBe(false);
    play(true); expect(W.eqBlocked()).toBe(true);
  });
});
