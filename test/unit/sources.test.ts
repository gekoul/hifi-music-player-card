import { describe, expect, it } from 'vitest';
import { mergeRows, refreshMinutes, serviceName, serviceOf, sourceOf } from '../../src/sources';

describe('the service of a Music Assistant address', () => {
  it.each([
    ['tidal--abc123://album/1', 'tidal'], ['spotify://playlist/x', 'spotify'], ['ytmusic--z://track/1', 'ytmusic'],
    ['radiobrowser://radio/1', 'radiobrowser'], ['library://track/9', 'library'], ['builtin://playlist/1', 'library'],
    ['filesystem_smb--q://track/a.flac', 'folders'], ['filesystem_local://track/a.flac', 'folders'],
    ['', 'library'], [undefined, 'library'], ['nonsense', 'library'], ['://x', 'library'],
  ])('%s is %s', (uri, sv) => expect(serviceOf(uri)).toBe(sv));
});
describe('the service of a media source', () => {
  it.each([
    ['media-source://media_source/local/Music/a.mp3', 'folders'], ['ms/ds/1', 'folders'], [undefined, 'folders'],
    ['media-source://radio_browser/abc', 'radiobrowser'], ['media-source://jellyha/x', 'jellyfin'], ['media-source://jellyfin/x', 'jellyfin'],
    ['media-source://dlna_dms/server/1', 'dlna_dms'],
  ])('%s is %s', (id, sv) => expect(sourceOf(id)).toBe(sv));
});
describe('service names', () => {
  it.each([['tidal', 'Tidal'], ['ytmusic', 'YouTube Music'], ['youtube_music', 'YouTube Music'], ['radiobrowser', 'Radio Browser'], ['dlna_dms', 'DLNA'],
    ['some_new_service', 'Some new service'], ['constructor', 'Constructor']])('%s is shown as %s', (id, n) => expect(serviceName(id)).toBe(n));
});
describe('refresh_minutes', () => {
  it.each([[undefined, 60], [null, 60], ['', 60], ['abc', 60], [NaN, 60], [0, 0], ['0', 0], [-5, 0], [0.1, 1], [15, 15], ['30', 30], [5000, 1440], [Infinity, 60]])(
    '%s is %s', (v, n) => expect(refreshMinutes(v)).toBe(n));
});
describe('merging the rows of Sources', () => {
  const row = (id: string, x = {}) => ({ src: 'ms', id, t: id, ...x });
  const head = (t: string) => ({ kind: 'head', t });
  it('keeps the same objects when nothing changed', () => {
    const old = [head('Folders'), row('a'), row('b')];
    const m = mergeRows(old, [head('Folders'), row('a'), row('b')]);
    expect(m.changed).toBe(false);
    m.rows.forEach((r, i) => expect(r).toBe(old[i]));
  });
  it('adds and removes rows, and keeps the others', () => {
    const old = [head('Folders'), row('a'), row('b')];
    const m = mergeRows(old, [head('Folders'), row('b'), row('c')]);
    expect(m.changed).toBe(true);
    expect(m.rows.map((r) => r.t)).toEqual(['Folders', 'b', 'c']);
    expect(m.rows[1]).toBe(old[2]);
  });
  it('a renamed row stays the same row', () => {
    const old = [row('a')];
    const m = mergeRows(old, [row('a', { t: 'New name' })]);
    expect(m.changed).toBe(true);
    expect(m.rows[0]).toBe(old[0]);
    expect(old[0].t).toBe('New name');
  });
  it('a new order is a change', () => {
    expect(mergeRows([row('a'), row('b')], [row('b'), row('a')]).changed).toBe(true);
  });
  it('two rows that look the same stay two rows', () => {
    const m = mergeRows([row('a')], [row('a'), row('a')]);
    expect(m.rows).toHaveLength(2);
    expect(m.rows[0]).not.toBe(m.rows[1]);
  });
});
