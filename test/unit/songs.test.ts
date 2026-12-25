import { describe, expect, it } from 'vitest';
import { SONGS_MAX, isKept, radioSong, songQuery, validSongs, withSong, type Song } from '../../src/songs';

const s = (t: string, a?: string): Song => ({ k: `${a || ''}|${t}`.toLowerCase(), t, s: a, st: 'Radio', at: 1 });

describe('the song a station sends', () => {
  it('speaker: title, artist and the station in the album', () => {
    expect(radioSong({ media_title: 'MAN EATER', media_artist: 'HALL AND OATS', media_album_name: 'Zeppelin' }, false))
      .toEqual({ k: 'hall and oats|man eater', t: 'MAN EATER', s: 'HALL AND OATS', st: 'Zeppelin' });
  });
  it('speaker: the station in the artist, or in the channel', () => {
    expect(radioSong({ media_title: 'Kashmir', media_artist: 'Zeppelin Radio' }, false)).toEqual({ k: '|kashmir', t: 'Kashmir', s: undefined, st: 'Zeppelin Radio' });
    expect(radioSong({ media_title: 'Kashmir', media_artist: 'Led Zeppelin', media_channel: 'Rock FM' }, false)).toMatchObject({ s: 'Led Zeppelin', st: 'Rock FM' });
  });
  it('speaker: only the station is known, or the title is the station: no song', () => {
    expect(radioSong({ media_title: 'Zeppelin' }, false)).toBeNull();
    expect(radioSong({ media_title: 'Zeppelin', media_artist: 'zeppelin ' }, false)).toBeNull();
    expect(radioSong({ media_title: 'Zeppelin 106.7', media_artist: 'Live', media_album_name: 'x' }, false, ['Zeppelin 106.7'])).toBeNull();
    expect(radioSong({}, false)).toBeNull();
  });
  it('speaker: an ordinary track without a length is not the radio', () => {
    const a = { media_title: 'So Far Away', media_artist: 'Dire Straits', media_album_name: 'Brothers in Arms' };
    for (const id of ['library://track/5', 'spotify://track/abc', 'spotify:track:abc', 'library://podcast_episode/2', 'library://audiobook/2']) expect(radioSong({ ...a, media_content_id: id }, false)).toBeNull();
    expect(radioSong({ ...a, media_content_id: 'library://radio/5' }, false)).not.toBeNull();
  });
  it('This browser: the text read from the stream, as sent', () => {
    expect(radioSong({ media_title: 'Rock FM', media_artist: 'Live radio', hifi_song: 'Queen - Innuendo' }, true)).toEqual({ k: '|queen - innuendo', t: 'Queen - Innuendo', s: undefined, st: 'Rock FM' });
    expect(radioSong({ media_title: 'Rock FM', media_artist: 'Live radio' }, true)).toBeNull();
    expect(radioSong({ media_title: 'Rock FM', hifi_song: 'rock fm' }, true)).toBeNull();
  });
});

describe('the list', () => {
  it('newest first, once each; off removes', () => {
    let d = validSongs(null);
    d = withSong(d, s('a'), true, 10).d; d = withSong(d, s('b'), true, 20).d; d = withSong(d, s('a'), true, 30).d;
    expect(d.items.map((x) => x.t)).toEqual(['a', 'b']);
    expect(isKept(d, s('a').k)).toBe(true);
    d = withSong(d, s('a'), false, 40).d;
    expect(d.items.map((x) => x.t)).toEqual(['b']);
    expect(d.t).toBe(40);
  });
  it('over the limit the oldest drops, and it is told', () => {
    let d = validSongs({ v: 1, t: 1, items: Array.from({ length: SONGS_MAX }, (_, i) => s(`n${i}`)) });
    const r = withSong(d, s('new'), true, 2);
    expect(r.dropped).toBe(true);
    expect(r.d.items).toHaveLength(SONGS_MAX);
    expect(r.d.items[0].t).toBe('new');
  });
  it('reads anything malformed as empty and drops entries without a key or title', () => {
    expect(validSongs({ v: 2, items: [s('a')] }).items).toEqual([]);
    expect(validSongs({ v: 1, t: 1, items: [s('a'), null, { k: 'x' }, { t: 'x' }] }).items.map((x) => x.t)).toEqual(['a']);
  });
});

describe('what Find searches for', () => {
  it('artist and title for Music Assistant, the title alone elsewhere', () => {
    expect(songQuery({ t: 'Man Eater', s: 'Hall and Oates' })).toEqual({ full: 'Hall and Oates - Man Eater', title: 'Man Eater' });
  });
  it('splits "Artist - Title" and leaves out additions in brackets', () => {
    expect(songQuery({ t: 'Queen - Innuendo (Remastered 2011) [Live]' })).toEqual({ full: 'Queen - Innuendo', title: 'Innuendo' });
    expect(songQuery({ t: 'Kashmir' })).toEqual({ full: 'Kashmir', title: 'Kashmir' });
    expect(songQuery({ t: '(I Can\'t Get No) Satisfaction', s: 'The Rolling Stones' }).title).toBe("(I Can't Get No) Satisfaction");
    expect(songQuery({ t: 'Anti-Hero', s: 'Taylor Swift' }).title).toBe('Anti-Hero');
  });
});
