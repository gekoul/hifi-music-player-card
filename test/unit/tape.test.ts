import { describe, expect, it } from 'vitest';

import { newTape, runOf, setPaper, sideB, tapeAt, tapeTag, validTapes, type TrackRef } from '../../src/mixtapes';

const tr = (t: string, dur?: number, s?: string): TrackRef => ({ k: `ms|${t}`, src: 'ms', id: `ms/${t}`, t, ...(dur ? { dur } : {}), ...(s ? { s } : {}) });
const tape = (items: TrackRef[], paper?: any) => ({ id: 'x', name: 'Summer', made: 1, items, ...(paper ? { paper } : {}) });

describe('the sides of a mixtape', () => {
  it('are cut where the two are closest in length', () => {
    expect(sideB([60, 60, 60, 60].map((d) => tr('a', d)))).toBe(2);
    expect(sideB([300, 60, 60, 60, 60].map((d) => tr('a', d)))).toBe(1);
    expect(sideB([60, 60, 60, 60, 300].map((d) => tr('a', d)))).toBe(4);
  });
  it('count a track of unknown length as an average one', () => {
    expect(sideB([tr('a'), tr('b'), tr('c'), tr('d')])).toBe(2);
    expect(sideB([tr('a', 100), tr('b'), tr('c', 100), tr('d')])).toBe(2);
  });
  it('an odd number leaves the longer side first', () => { expect(sideB([tr('a'), tr('b'), tr('c')])).toBe(2); });
  it('one track, or none: no side B', () => { expect(sideB([tr('a')])).toBe(1); expect(sideB([])).toBe(0); });
});

describe('what the deck shows for a track', () => {
  const x = tape([tr('a', 60), tr('b', 60), tr('c', 60), tr('d', 60)], 'blue');
  it('its side, and where it is on that side', () => {
    expect(tapeTag(x, 1)).toEqual({ id: 'x', name: 'Summer', paper: 'blue', side: 'A', both: true, at: 60, len: 120 });
    expect(tapeTag(x, 2)).toMatchObject({ side: 'B', at: 0, len: 120 });
  });
  it('no place on the side when a length on it is unknown', () => {
    const t = tapeTag(tape([tr('a', 60), tr('b'), tr('c', 60), tr('d', 60)]), 1);
    expect(t.side).toBe('A'); expect(t.at).toBeUndefined(); expect(t.len).toBeUndefined();
  });
  it('one track: side A only', () => { expect(tapeTag(tape([tr('a', 60)]), 0)).toMatchObject({ side: 'A', both: false }); });
});

describe('a mixtape on a speaker', () => {
  const r = runOf(tape([tr('01 Money for Nothing.mp3', 60, 'Dire Straits'), tr('Walk of Life', 60), tr('Money for Nothing', 60)]), false);
  it('the playing track is found by its id, or by title and artist', () => {
    expect(tapeAt(r, { id: 'ms/Walk of Life' })).toBe(1);
    expect(tapeAt(r, { title: 'walk of life', artist: 'Dire Straits' })).toBe(1);
    expect(tapeAt(r, { title: 'Money for Nothing', artist: 'Dire Straits' })).toBe(0);
  });
  it('a track that is on it twice: the one at or after the last place', () => { expect(tapeAt(r, { title: 'Money for Nothing' }, 1)).toBe(2); });
  it('another track, or nothing: not found', () => { expect(tapeAt(r, { title: 'Hey Jude' })).toBe(-1); expect(tapeAt(r, {})).toBe(-1); });
});

describe('the paper of a cover', () => {
  it('is kept with the mixtape and read back; an unknown one is dropped', () => {
    const { d, id } = newTape(validTapes(null), 'S', [], 1);
    const p = setPaper(d, id!, 'pink', 2);
    expect(p.t).toBe(2);
    expect(validTapes(JSON.parse(JSON.stringify(p))).tapes[0].paper).toBe('pink');
    const bad = JSON.parse(JSON.stringify(p)); bad.tapes[0].paper = 'url(x)';
    expect('paper' in validTapes(bad).tapes[0]).toBe(false);
  });
});
