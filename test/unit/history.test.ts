import { describe, expect, it } from 'vitest';

import { HISTORY_KEY, HistoryStore, ago, merge, record, seed, view, type HData } from '../../src/history';

const D = 86400;
const NOW = 1_800_000_000;
const ks = (rows: { e: { k: string }; n: number }[]) => rows.map((r) => `${r.e.k}:${r.n}`);

/** a fake Home Assistant websocket with one user's frontend data */
function fakeWs() {
  const data: Record<string, unknown> = {};
  let fails = 0;
  const ws = async (m: Record<string, any>) => {
    if (fails > 0) { fails--; throw new Error('no connection'); }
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

describe('history data', () => {
  it('counts plays and puts the last played first', () => {
    let h = record(null, 'A', { t: 'A' }, NOW - 300);
    h = record(h, 'B', { t: 'B' }, NOW - 200);
    h = record(h, 'A', { t: 'A2' }, NOW - 100);
    expect(ks(view(h, 'recent', NOW))).toEqual(['A:2', 'B:1']);
    expect(h.items[0].it).toEqual({ t: 'A2' });
    expect(h.items[0].last).toBe(NOW - 100);
  });

  it('week and month edges; plays older than 35 days are dropped on the next write, last stays', () => {
    const h: HData = { v: 1, items: [{ k: 'A', it: {}, plays: [NOW - 7 * D, NOW - 7 * D - 1, NOW - 30 * D, NOW - 36 * D], last: NOW - 7 * D }] };
    expect(ks(view(h, 'week', NOW))).toEqual(['A:1']);
    expect(ks(view(h, 'month', NOW))).toEqual(['A:3']);
    const h2 = record(h, 'B', {}, NOW);
    const a = h2.items.find((e) => e.k === 'A')!;
    expect(a.plays).toEqual([NOW - 7 * D, NOW - 7 * D - 1, NOW - 30 * D]);
    expect(a.last).toBe(NOW - 7 * D);
  });

  it('week and month: most plays first, ties by last played, none for an entry with no plays there', () => {
    const h: HData = { v: 1, items: [
      { k: 'A', it: {}, plays: [NOW - 100], last: NOW - 100 },
      { k: 'B', it: {}, plays: [NOW - 50, NOW - 60], last: NOW - 50 },
      { k: 'C', it: {}, plays: [NOW - 10], last: NOW - 10 },
      { k: 'D', it: {}, plays: [NOW - 20 * D], last: NOW - 20 * D },
      { k: 'E', it: {}, plays: [] },
    ] };
    expect(ks(view(h, 'week', NOW))).toEqual(['B:2', 'C:1', 'A:1']);
    expect(ks(view(h, 'month', NOW))).toEqual(['B:2', 'C:1', 'A:1', 'D:1']);
  });

  it('keeps 200 entries: undated ones go first, then the oldest', () => {
    let h: HData = seed(null, [{ k: 'old', it: {} }]);
    for (let i = 0; i < 200; i++) h = record(h, `k${i}`, {}, NOW - 1000 + i);
    expect(h.items).toHaveLength(200);
    expect(h.items.some((e) => e.k === 'old')).toBe(false);
    h = record(h, 'new', {}, NOW);
    expect(h.items).toHaveLength(200);
    expect(h.items.some((e) => e.k === 'k0')).toBe(false);
  });

  it('seed adds undated entries only to an empty history; Recent lists them after the dated ones', () => {
    const s = seed(null, [{ k: 'X', it: {} }, { k: 'Y', it: {} }]);
    expect(s.items.map((e) => [e.k, e.last, e.plays.length])).toEqual([['X', undefined, 0], ['Y', undefined, 0]]);
    expect(seed(record(null, 'A', {}, NOW), [{ k: 'X', it: {} }]).items.map((e) => e.k)).toEqual(['A']);
    const h = record(s, 'A', {}, NOW);
    expect(ks(view(h, 'recent', NOW))).toEqual(['A:1', 'X:0', 'Y:0']);
    expect(view(h, 'week', NOW).map((r) => r.e.k)).toEqual(['A']);
  });

  it('merge keeps each play once and the newer item', () => {
    const a: HData = { v: 1, items: [{ k: 'A', it: { t: 'old' }, plays: [NOW - 20, NOW - 30], last: NOW - 20 }] };
    const b: HData = { v: 1, items: [{ k: 'A', it: { t: 'new' }, plays: [NOW - 10, NOW - 20], last: NOW - 10 }, { k: 'B', it: {}, plays: [NOW - 5], last: NOW - 5 }] };
    const m = merge(a, b);
    const A = m.items.find((e) => e.k === 'A')!;
    expect(A.plays).toEqual([NOW - 10, NOW - 20, NOW - 30]);
    expect(A.it).toEqual({ t: 'new' });
    expect(A.last).toBe(NOW - 10);
    expect(m.items.map((e) => e.k)).toEqual(['B', 'A']);
  });

  it('anything that is not a history reads as empty', () => {
    for (const bad of [null, 5, 'x', {}, { v: 2, items: [] }, { v: 1, items: 'no' }]) expect(view(bad as any, 'recent', NOW)).toEqual([]);
  });

  it('dates in words, in the card\'s language', () => {
    expect(ago(NOW, NOW, 'en')).toBe('today');
    expect(ago(NOW - D, NOW, 'en')).toBe('yesterday');
    expect(ago(NOW - 5 * D, NOW, 'en')).toBe('5 days ago');
    expect(ago(NOW - 90 * D, NOW, 'en')).toBe('3 months ago');
  });
});

describe('history store (per Home Assistant user)', () => {
  it('two stores of one user (two cards) both keep their plays', async () => {
    const f = fakeWs();
    const a = new HistoryStore(f.ws, fakeLs()), b = new HistoryStore(f.ws, fakeLs());
    await a.load(); await b.load();
    await a.add('A', {}, NOW - 2);
    await b.add('B', {}, NOW - 1);
    expect(ks(view(await a.load(), 'recent', NOW))).toEqual(['B:1', 'A:1']);
    expect((f.data[HISTORY_KEY] as HData).items).toHaveLength(2);
  });

  it('when Home Assistant can\'t be reached the play stays in this browser and joins the user\'s history later, once', async () => {
    const f = fakeWs(), ls = fakeLs();
    const s = new HistoryStore(f.ws, ls);
    f.failNext(1);
    const h = await s.add('A', {}, NOW - 5);
    expect(ks(view(h, 'recent', NOW))).toEqual(['A:1']);
    expect(ls.m.has('hifi_mpc_history')).toBe(true);
    const h2 = await s.load();
    expect(ks(view(h2, 'recent', NOW))).toEqual(['A:1']);
    expect(ls.m.has('hifi_mpc_history')).toBe(false);
    expect(ks(view(f.data[HISTORY_KEY] as HData, 'recent', NOW))).toEqual(['A:1']);
    await s.add('A', {}, NOW);
    expect(ks(view(await s.load(), 'recent', NOW))).toEqual(['A:2']);
  });

  it('clear empties the user\'s history and this browser\'s copy', async () => {
    const f = fakeWs(), ls = fakeLs();
    const s = new HistoryStore(f.ws, ls);
    await s.add('A', {}, NOW);
    ls.set('hifi_mpc_history', JSON.stringify(record(null, 'B', {}, NOW)));
    await s.clear();
    expect(view(f.data[HISTORY_KEY] as HData, 'recent', NOW)).toEqual([]);
    expect(ls.m.has('hifi_mpc_history')).toBe(false);
    expect(view(await s.load(), 'recent', NOW)).toEqual([]);
  });

  it('seedFrom fills an empty history once', async () => {
    const f = fakeWs();
    const s = new HistoryStore(f.ws, fakeLs());
    await s.seedFrom([{ k: 'X', it: {} }]);
    await s.seedFrom([{ k: 'Y', it: {} }]);
    expect((await s.load()).items.map((e) => e.k)).toEqual(['X']);
  });
  it('seedFrom does nothing for a user who had a history and cleared it', async () => {
    const f = fakeWs();
    const s = new HistoryStore(f.ws, fakeLs());
    await s.add('A', {}, NOW);
    await s.clear();
    await s.seedFrom([{ k: 'X', it: {} }]);
    expect((await s.load()).items).toEqual([]);
  });
});

describe("history store, calls one after another", () => {
  it("two plays started together are both kept", async () => {
    const f = fakeWs(), s = new HistoryStore(f.ws, fakeLs());
    await Promise.all([s.add("A", { t: "A" }, NOW - 2), s.add("B", { t: "B" }, NOW - 1)]);
    expect((f.data[HISTORY_KEY] as HData<unknown>).items.map((e) => e.k).sort()).toEqual(["A", "B"]);
  });
  it("Clear while a play is being written is not undone by it", async () => {
    const f = fakeWs(), s = new HistoryStore(f.ws, fakeLs());
    await s.add("A", { t: "A" }, NOW - 5);
    await Promise.all([s.add("B", { t: "B" }, NOW - 1), s.clear()]);
    expect((f.data[HISTORY_KEY] as HData<unknown>).items).toEqual([]);
  });
});
