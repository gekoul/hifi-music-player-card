import { describe, expect, it } from 'vitest';

import {
  LIKED_KEY, LIKED_MAX, NAME_MAX, canPlay, TAPES_KEY, TAPES_MAX, TAPE_TRACKS_MAX, UserList, addToTape, deleteTape, isLiked, moveInTape, newTape,
  removeFromTape, renameTape, tapeName, validLiked, validTapes, withLiked, type Liked, type TrackRef,
} from '../../src/mixtapes';

const NOW = 1_800_000_000_000;
const tr = (t: string): TrackRef => ({ k: `ms|media-source://media_source/local/${t}.mp3`, src: 'ms', id: `media-source://media_source/local/${t}.mp3`, t });
const names = (l: TrackRef[]) => l.map((x) => x.t);
const emptyLiked = (): Liked => validLiked(null);

function fakeWs() {
  const data: Record<string, unknown> = {};
  let fails = 0;
  const ws = async (m: Record<string, any>) => {
    if (fails > 0) { fails--; throw new Error('no connection'); }
    await Promise.resolve();
    if (m.type === 'frontend/get_user_data') return { value: data[m.key] ?? null };
    if (m.type === 'frontend/set_user_data') { data[m.key] = JSON.parse(JSON.stringify(m.value)); return null; }
    throw new Error('unknown ' + m.type);
  };
  return { ws, data, failNext: (n = 1) => { fails = n; } };
}
function fakeLs() {
  const m = new Map<string, string>();
  return { m, get: (k: string) => m.get(k) ?? null, set: (k: string, v: string) => { m.set(k, v); }, del: (k: string) => { m.delete(k); } };
}

describe('reading stored lists', () => {
  it('reads anything malformed as empty and drops entries without a key', () => {
    expect(validLiked(null)).toEqual({ v: 1, t: 0, items: [] });
    expect(validLiked({ v: 2, t: 5, items: [tr('a')] })).toEqual({ v: 1, t: 0, items: [] });
    expect(validLiked({ v: 1, t: 5 })).toEqual({ v: 1, t: 0, items: [] });
    expect(names(validLiked({ v: 1, t: 5, items: [tr('a'), { t: 'no key' }, null] }).items)).toEqual(['a']);
    expect(validTapes(undefined)).toEqual({ v: 1, t: 0, tapes: [] });
    const d = validTapes({ v: 1, t: 3, tapes: [{ id: 'x', name: 'X', made: 1, items: [tr('a'), { t: 'bad' }] }, { name: 'no id' }] });
    expect(d.tapes.map((x) => x.id)).toEqual(['x']);
    expect(names(d.tapes[0].items)).toEqual(['a']);
  });
});

describe('Liked', () => {
  it('adds to the front, once; liking again moves it to the front; off removes it', () => {
    let d = withLiked(emptyLiked(), tr('a'), true, NOW).d;
    d = withLiked(d, tr('b'), true, NOW + 1).d;
    expect(names(d.items)).toEqual(['b', 'a']);
    expect(d.t).toBe(NOW + 1);
    d = withLiked(d, tr('a'), true, NOW + 2).d;
    expect(names(d.items)).toEqual(['a', 'b']);
    expect(isLiked(d, tr('b').k)).toBe(true);
    d = withLiked(d, tr('b'), false, NOW + 3).d;
    expect(names(d.items)).toEqual(['a']);
    expect(isLiked(d, tr('b').k)).toBe(false);
  });
  it(`keeps ${LIKED_MAX} tracks: the next one drops the oldest`, () => {
    let d: Liked = { v: 1, t: 0, items: Array.from({ length: LIKED_MAX }, (_, i) => tr('t' + i)) };
    const r = withLiked(d, tr('new'), true, NOW);
    expect(r.dropped).toBe(true);
    expect(r.d.items.length).toBe(LIKED_MAX);
    expect(r.d.items[0].t).toBe('new');
    expect(r.d.items.some((x) => x.t === 't' + (LIKED_MAX - 1))).toBe(false);
    d = r.d;
    expect(withLiked(d, tr('new'), true, NOW + 1).dropped).toBe(false);
  });
});

describe('mixtape names', () => {
  it('trims and collapses spaces, cuts long names, and uses the date and time when empty', () => {
    expect(tapeName('  Late   night  ', NOW, 'en')).toBe('Late night');
    const blank = tapeName('', NOW, 'en'), spaces = tapeName('   ', NOW, 'el');
    expect(blank.length).toBeGreaterThan(4);
    expect(blank).toMatch(/\d/);
    expect(spaces).toMatch(/\d/);
    expect(tapeName('x'.repeat(80), NOW, 'en')).toBe('x'.repeat(NAME_MAX));
  });
});

describe('mixtapes', () => {
  it('a new mixtape goes first; the 51st is refused', () => {
    let d = validTapes(null);
    const a = newTape(d, 'A', [tr('a')], NOW); d = a.d;
    const b = newTape(d, 'B', [], NOW + 1); d = b.d;
    expect(a.id).toBeTruthy();
    expect(b.id).not.toBe(a.id);
    expect(d.tapes.map((x) => x.name)).toEqual(['B', 'A']);
    expect(d.tapes[1].made).toBe(NOW);
    for (let i = 2; i < TAPES_MAX; i++) d = newTape(d, 'n' + i, [], NOW + i).d;
    expect(d.tapes.length).toBe(TAPES_MAX);
    const over = newTape(d, 'too many', [], NOW + 99);
    expect(over.id).toBeNull();
    expect(over.d).toEqual(d);
  });
  it(`refuses tracks past ${TAPE_TRACKS_MAX} in all`, () => {
    let d = validTapes(null);
    const a = newTape(d, 'A', Array.from({ length: TAPE_TRACKS_MAX - 1 }, (_, i) => tr('t' + i)), NOW); d = a.d;
    expect(newTape(d, 'B', [tr('x'), tr('y')], NOW + 1).id).toBeNull();
    const one = addToTape(d, a.id!, [tr('x')], NOW + 2);
    expect(one.ok).toBe(true);
    const more = addToTape(one.d, a.id!, [tr('y')], NOW + 3);
    expect(more.ok).toBe(false);
    expect(more.d).toEqual(one.d);
  });
  it('adds to the end, also a track already there; moves, removes, renames and deletes', () => {
    let d = validTapes(null);
    const { id } = newTape(d, 'A', [tr('a'), tr('b')], NOW);
    d = newTape(d, 'A', [tr('a'), tr('b')], NOW).d;
    const tid = d.tapes[0].id;
    expect(id).toBeTruthy();
    d = addToTape(d, tid, [tr('a')], NOW + 1).d;
    expect(names(d.tapes[0].items)).toEqual(['a', 'b', 'a']);
    d = moveInTape(d, tid, 2, tr('a').k, -1, NOW + 2);
    expect(names(d.tapes[0].items)).toEqual(['a', 'a', 'b']);
    const top = moveInTape(d, tid, 0, tr('a').k, -1, NOW + 3), end = moveInTape(d, tid, 2, tr('b').k, 1, NOW + 3);
    expect(names(top.tapes[0].items)).toEqual(['a', 'a', 'b']);
    expect(names(end.tapes[0].items)).toEqual(['a', 'a', 'b']);
    d = removeFromTape(d, tid, 0, tr('a').k, NOW + 4);
    expect(names(d.tapes[0].items)).toEqual(['a', 'b']);
    d = renameTape(d, tid, tapeName('  Sunday   ', NOW, 'en'), NOW + 5);
    expect(d.tapes[0].name).toBe('Sunday');
    expect(d.t).toBe(NOW + 5);
    d = deleteTape(d, tid, NOW + 6);
    expect(d.tapes).toEqual([]);
  });
  it('a row edit made from an older view acts on that track, wherever it is now, or not at all', () => {
    let d = newTape(validTapes(null), 'A', ['a', 'b', 'c', 'd', 'e'].map((x) => tr(x)), NOW).d;
    const id = d.tapes[0].id, k = (x: string) => tr(x).k;
    // another device removed "b": the view still shows "e" as row 4, now row 3
    d = removeFromTape(d, id, 1, k('b'), NOW + 1);
    expect(names(removeFromTape(d, id, 4, k('e'), NOW + 2).tapes[0].items)).toEqual(['a', 'c', 'd']);
    expect(names(moveInTape(d, id, 4, k('e'), -1, NOW + 2).tapes[0].items)).toEqual(['a', 'c', 'e', 'd']);
    // a track no longer there: nothing changes
    expect(removeFromTape(d, id, 1, k('b'), NOW + 2)).toBe(d);
    expect(moveInTape(d, id, 1, k('b'), 1, NOW + 2)).toBe(d);
  });
});

describe('UserList', () => {
  const mk = (h: ReturnType<typeof fakeWs>, l: ReturnType<typeof fakeLs>) => new UserList<Liked>(LIKED_KEY, 'hifi_mpc_liked', validLiked, h.ws, l);
  it('two cards changing at the same time: both changes land', async () => {
    const h = fakeWs(), l = fakeLs();
    const a = mk(h, l), b = mk(h, l);
    await Promise.all([
      a.change((d) => withLiked(d, tr('a'), true, NOW).d),
      b.change((d) => withLiked(d, tr('b'), true, NOW + 1).d),
    ]);
    expect(names((h.data[LIKED_KEY] as Liked).items).sort()).toEqual(['a', 'b']);
  });
  it('keeps a change in this browser when Home Assistant cannot be reached, and writes it there later when newer', async () => {
    const h = fakeWs(), l = fakeLs(), a = mk(h, l);
    await a.load();
    h.failNext(1);
    await a.change((d) => withLiked(d, tr('a'), true, NOW).d);
    expect(h.data[LIKED_KEY]).toBeUndefined();
    expect(l.m.has('hifi_mpc_liked')).toBe(true);
    const d = await mk(h, l).load();
    expect(names(d.items)).toEqual(['a']);
    expect(names((h.data[LIKED_KEY] as Liked).items)).toEqual(['a']);
    expect(l.m.has('hifi_mpc_liked')).toBe(false);
  });
  it('refuses a change while the list was never read, so a near-empty copy never replaces the real list', async () => {
    const h = fakeWs(), l = fakeLs();
    h.data[LIKED_KEY] = { v: 1, t: NOW, items: [tr('x'), tr('y')] };
    const a = mk(h, l);
    h.failNext(1);
    await expect(a.change((d) => withLiked(d, tr('a'), true, NOW + 5).d)).rejects.toThrow();
    expect(l.m.has('hifi_mpc_liked')).toBe(false);
    expect(names((await mk(h, l).load()).items)).toEqual(['x', 'y']);
  });
  it('drops an older copy in this browser instead of writing it', async () => {
    const h = fakeWs(), l = fakeLs();
    h.data[LIKED_KEY] = { v: 1, t: NOW + 10, items: [tr('server')] };
    l.set('hifi_mpc_liked', JSON.stringify({ v: 1, t: NOW, items: [tr('old')] }));
    const d = await mk(h, l).load();
    expect(names(d.items)).toEqual(['server']);
    expect(l.m.has('hifi_mpc_liked')).toBe(false);
  });
  it('mixtapes use their own key', async () => {
    const h = fakeWs(), l = fakeLs();
    const s = new UserList(TAPES_KEY, 'hifi_mpc_mixtapes', validTapes, h.ws, l);
    await s.change((d) => newTape(d, 'A', [tr('a')], NOW).d);
    expect((h.data[TAPES_KEY] as any).tapes[0].name).toBe('A');
  });
});

describe('canPlay', () => {
  const r = (src: TrackRef['src'], entity?: string): TrackRef => ({ k: `${src}|x`, src, id: 'x', t: 'x', ...(entity ? { entity } : {}) });
  const browser = { browser: true }, ma = { ma: true, entity: 'media_player.ma' }, spk = { entity: 'media_player.spk' };
  it('This browser plays folder and Jellyfin tracks only', () => {
    expect(['ms', 'jh', 'ma', 'pb'].map((s) => canPlay(r(s as TrackRef['src'], 'media_player.spk'), browser))).toEqual([true, true, false, false]);
  });
  it('a Music Assistant player plays everything but another speaker\'s library', () => {
    expect(['ms', 'jh', 'ma'].map((s) => canPlay(r(s as TrackRef['src']), ma))).toEqual([true, true, true]);
    expect(canPlay(r('pb', 'media_player.spk'), ma)).toBe(false);
    expect(canPlay(r('pb', 'media_player.ma'), ma)).toBe(true);
  });
  it('another speaker plays no Music Assistant tracks', () => {
    expect(['ms', 'jh', 'ma'].map((s) => canPlay(r(s as TrackRef['src']), spk))).toEqual([true, true, false]);
    expect(canPlay(r('pb', 'media_player.spk'), spk)).toBe(true);
    expect(canPlay(r('pb', 'media_player.other'), spk)).toBe(false);
  });
});
