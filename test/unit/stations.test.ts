import { describe, expect, it } from 'vitest';

import { STATIONS_KEY, StationStore, findStation, initials, isOn, isStation, listed, setOn, stationKey, toggle, withLogo, type SData, type SEntry } from '../../src/stations';

const NOW = 1_800_000_000_000;
type It = { t: string };
const rb = (t: string): SEntry<It> => ({ k: `ms|media-source://radio_browser/${t}`, it: { t } });
const maFav = (t: string): SEntry<It> => ({ k: `ma|library://radio/${t}`, it: { t } });
const ks = (l: SEntry<It>[]) => l.map((e) => e.it.t);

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

describe('station keys and kinds', () => {
  it('keys a speaker preset by its speaker, everything else by source and id', () => {
    expect(stationKey({ src: 'pb', entity: 'media_player.wiim', id: 'preset/1' })).toBe('pb|media_player.wiim|preset/1');
    expect(stationKey({ src: 'ma', id: 'library://radio/7' })).toBe('ma|library://radio/7');
    expect(stationKey({ src: 'ms', id: 'media-source://radio_browser/abc' })).toBe('ms|media-source://radio_browser/abc');
  });
  it('knows a station from each source, and not a folder or a song', () => {
    expect(isStation({ src: 'ma', ctype: 'radio', id: 'library://radio/7' })).toBe(true);
    expect(isStation({ src: 'ma', ctype: 'album', id: 'library://album/1' })).toBe(false);
    expect(isStation({ src: 'ms', id: 'media-source://radio_browser/abc' })).toBe(true);
    expect(isStation({ src: 'ms', id: 'media-source://radio_browser/country/GR', nav: true })).toBe(false);
    expect(isStation({ src: 'ms', id: 'media-source://media_source/local/a.mp3' })).toBe(false);
    expect(isStation({ src: 'pb', mclass: 'channel', id: 'x/1' })).toBe(true);
    expect(isStation({ src: 'pb', mclass: 'music', id: 'x/1' })).toBe(false);
    expect(isStation({ src: 'pb', mclass: 'music', id: 'x/1' }, true)).toBe(true);
    expect(isStation({ src: 'pb', mclass: 'directory', id: 'x', nav: true }, true)).toBe(false);
  });
  it('initials: first letters of the first two words that start with a letter', () => {
    expect(initials('Melodia 99.2')).toBe('M');
    expect(initials('BBC Radio 3')).toBe('BR');
    expect(initials('Λάμψη 92.3')).toBe('Λ');
    expect(initials('  ')).toBe('');
  });
});

describe('station list', () => {
  it('lists own stations in the order added, then Music Assistant favourites that are not hidden or already there', () => {
    let d: SData<It> | null = null;
    d = toggle(d, [], rb('B').k, rb('B').it, NOW);
    d = toggle(d, [], rb('A').k, rb('A').it, NOW + 1);
    expect(ks(listed(d, [maFav('Z'), maFav('Y')]))).toEqual(['B', 'A', 'Z', 'Y']);
    const twice = toggle(d, [], maFav('Z').k, maFav('Z').it, NOW + 2);
    expect(ks(listed(twice, [maFav('Z')]))).toEqual(['B', 'A', 'Z']);
  });
  it('toggling an own station removes it; toggling it again adds it at the end', () => {
    let d = toggle(null, [], rb('A').k, rb('A').it, NOW);
    d = toggle(d, [], rb('B').k, rb('B').it, NOW);
    d = toggle(d, [], rb('A').k, rb('A').it, NOW);
    expect(ks(listed(d, []))).toEqual(['B']);
    expect(isOn(d, [], rb('A').k)).toBe(false);
    expect(d.hidden).toEqual([rb('A').k]);
    d = toggle(d, [], rb('A').k, rb('A').it, NOW);
    expect(ks(listed(d, []))).toEqual(['B', 'A']);
    expect(d.hidden).toEqual([]);
  });
  it('setOn does what the heart showed: adding a station already added elsewhere keeps it', () => {
    let d = toggle(null, [], rb('A').k, rb('A').it, NOW);
    d = setOn(d, [], rb('A').k, rb('A').it, true, NOW + 1);
    expect(ks(listed(d, []))).toEqual(['A']);
    d = setOn(d, [], rb('B').k, rb('B').it, false, NOW + 2);
    expect(ks(listed(d, []))).toEqual(['A']);
    d = setOn(d, [], rb('A').k, rb('A').it, false, NOW + 3);
    expect(listed(d, [])).toEqual([]);
  });
  it('removing a Music Assistant favourite hides it; adding it back shows it', () => {
    const ma = [maFav('Z')];
    let d = toggle(null, ma, ma[0].k, ma[0].it, NOW);
    expect(isOn(d, ma, ma[0].k)).toBe(false);
    expect(listed(d, ma)).toEqual([]);
    d = toggle(d, ma, ma[0].k, ma[0].it, NOW);
    expect(isOn(d, ma, ma[0].k)).toBe(true);
    expect(ks(listed(d, ma))).toEqual(['Z']);
  });
  it('keeps a logo with an own entry only', () => {
    let d = toggle(null, [], rb('A').k, rb('A').it, NOW);
    d = withLogo(d, rb('A').k, 'https://img/a.png', NOW);
    expect(listed(d, [])[0].logo).toBe('https://img/a.png');
    d = withLogo(d, 'ma|unknown', 'https://img/z.png', NOW);
    expect(listed(d, []).length).toBe(1);
  });
  it('reads anything that is not a station list as empty', () => {
    expect(listed({ v: 2 } as any, [])).toEqual([]);
    expect(listed({ v: 1, items: [{ x: 1 }, { k: 'a', it: {} }], hidden: 'no' } as any, []).map((e) => e.k)).toEqual(['a']);
  });
});

describe('station store', () => {
  it('writes each change to the user data', async () => {
    const f = fakeWs(), s = new StationStore<It>(f.ws, fakeLs());
    await s.load();
    await s.toggle(rb('A').k, rb('A').it, []);
    expect((f.data[STATIONS_KEY] as SData<It>).items.map((e) => e.k)).toEqual([rb('A').k]);
    await s.logo(rb('A').k, 'https://img/a.png');
    expect((f.data[STATIONS_KEY] as SData<It>).items[0].logo).toBe('https://img/a.png');
  });
  it('a second card that still shows ♡ for a station added elsewhere adds it, not removes it', async () => {
    const f = fakeWs(), a = new StationStore<It>(f.ws, fakeLs()), b = new StationStore<It>(f.ws, fakeLs());
    await b.load();
    await a.set(rb('A').k, rb('A').it, [], true);
    await b.set(rb('A').k, rb('A').it, [], true);
    expect(ks(listed(f.data[STATIONS_KEY] as SData<It>, []))).toEqual(['A']);
  });
  it('two toggles at once both reach the user data (each reads fresh)', async () => {
    const f = fakeWs(), a = new StationStore<It>(f.ws, fakeLs()), b = new StationStore<It>(f.ws, fakeLs());
    await Promise.all([a.toggle(rb('A').k, rb('A').it, []), b.toggle(rb('B').k, rb('B').it, []), a.toggle(rb('C').k, rb('C').it, [])]);
    expect((f.data[STATIONS_KEY] as SData<It>).items.map((e) => e.it.t).sort()).toEqual(['A', 'B', 'C']);
  });
  it('keeps a change in this browser when Home Assistant cannot be reached, and writes it there on the next load', async () => {
    const f = fakeWs(), ls = fakeLs(), s = new StationStore<It>(f.ws, ls);
    await s.load();
    f.failNext(1);
    await s.toggle(rb('A').k, rb('A').it, []);
    expect(ks(listed(s.data, []))).toEqual(['A']);
    expect(f.data[STATIONS_KEY]).toBeUndefined();
    expect(ls.m.size).toBe(1);
    await s.load();
    expect(ks(listed(f.data[STATIONS_KEY] as SData<It>, []))).toEqual(['A']);
    expect(ls.m.size).toBe(0);
  });
  it('an older browser copy does not overwrite a newer user list', async () => {
    const f = fakeWs(), ls = fakeLs();
    ls.set('hifi_mpc_stations', JSON.stringify(toggle(null, [], rb('OLD').k, rb('OLD').it, NOW)));
    f.data[STATIONS_KEY] = toggle(null, [], rb('NEW').k, rb('NEW').it, NOW + 1000);
    const s = new StationStore<It>(f.ws, ls);
    await s.load();
    expect(ks(listed(s.data, []))).toEqual(['NEW']);
    expect(ks(listed(f.data[STATIONS_KEY] as SData<It>, []))).toEqual(['NEW']);
    expect(ls.m.size).toBe(0);
  });
  it('uses the browser copy while Home Assistant cannot be read', async () => {
    const f = fakeWs(), ls = fakeLs();
    ls.set('hifi_mpc_stations', JSON.stringify(toggle(null, [], rb('A').k, rb('A').it, NOW)));
    f.failNext(1);
    const s = new StationStore<It>(f.ws, ls);
    await s.load();
    expect(ks(listed(s.data, []))).toEqual(['A']);
  });
});

describe('a change before the list was ever read', () => {
  it('is refused, so it cannot replace the user\'s list later', async () => {
    const f = fakeWs(), ls = fakeLs();
    f.data[STATIONS_KEY] = { v: 1, t: NOW, items: [rb('Rock FM'), rb('Lampsi')], hidden: [] };
    const s = new StationStore<It>(f.ws, ls);
    f.failNext(2);
    await s.load();
    await expect(s.set(rb('Kiss').k, { t: 'Kiss' }, [], true)).rejects.toThrow();
    expect(ls.m.size).toBe(0);
    expect(ks((await s.load()).items)).toEqual(['Rock FM', 'Lampsi']);
    await s.set(rb('Kiss').k, { t: 'Kiss' }, [], true);
    expect(ks((f.data[STATIONS_KEY] as SData<It>).items)).toEqual(['Rock FM', 'Lampsi', 'Kiss']);
  });
});

describe('finding a station in Radio Browser (through Home Assistant)', () => {
  const node = (title: string, id: string, thumbnail?: string) => ({ title, media_content_id: 'media-source://radio_browser/' + id, thumbnail });
  const ha = (lists: Record<string, ReturnType<typeof node>[]>) => ({ resolve: async () => null, country: async (cc: string) => { if (cc === 'XX') throw new Error('down'); return lists[cc] || []; } });
  it('takes the best match in the first country that has one: its id and logo', async () => {
    const h = ha({ GR: [node('Rock FM 96.9 Athens', 'a', 'https://img/a.png'), node('Rock FM 96.9', 'b', 'https://img/b.png')], GB: [node('Rock FM 96.9', 'c')] });
    expect(await findStation('Rock FM 96.9', undefined, h, ['GR', 'GB'])).toEqual({ id: 'media-source://radio_browser/b', logo: 'https://img/b.png' });
    expect(await findStation('Rock FM 96.9', undefined, h, ['XX', 'GB'])).toEqual({ id: 'media-source://radio_browser/c' });
  });
  it('nothing when no station matches, or without Home Assistant\'s Radio Browser', async () => {
    expect(await findStation('Lampsi 92.3', undefined, ha({ GR: [node('Rock FM 96.9', 'b')] }), ['GR'])).toBeNull();
    expect(await findStation('Rock FM 96.9', undefined, undefined, ['GR'])).toBeNull();
  });
});
