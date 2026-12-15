import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { installPage } from './fake-audio';

// The browser's media session (lock screen, notification, media keys), recorded.
const session = () => {
  const s: any = { metadata: null, playbackState: 'none', handlers: {} as Record<string, (d?: any) => void>, positions: [] as any[] };
  s.setActionHandler = (n: string, f: (d?: any) => void) => { s.handlers[n] = f; };
  s.setPositionState = (o: any) => { s.positions.push(o); };
  return s;
};

let WebPlayerImpl: any, bindMediaSession: any;
beforeAll(async () => {
  installPage();
  ({ WebPlayerImpl } = await import('../../src/web-player'));
  ({ bindMediaSession } = await import('../../src/media-session'));
});

const list = (n: number) => Array.from({ length: n }, (_, i) => ({ url: `http://ha.local/t${i}.flac`, title: `T${i}`, artist: 'A', album: 'B', art: '/img/x.jpg' }));

describe('lock-screen and media-key controls', () => {
  let wp: any, ms: any;
  beforeEach(() => { wp = new WebPlayerImpl(); ms = session(); bindMediaSession(wp, { mediaSession: ms } as any); });

  it('sets title, artist, album and artwork of the playing track', () => {
    wp.load(list(2));
    expect(ms.metadata).toMatchObject({ title: 'T0', artist: 'A', album: 'B' });
    expect(ms.metadata.artwork[0].src).toBe('http://ha.local/img/x.jpg');
  });

  it('registers play, pause, stop, previoustrack, nexttrack, seekto', () => {
    for (const n of ['play', 'pause', 'stop', 'previoustrack', 'nexttrack', 'seekto']) expect(typeof ms.handlers[n]).toBe('function');
  });

  it('nexttrack handler moves to the next track', () => {
    wp.load(list(2));
    ms.handlers.nexttrack();
    expect(wp.cur().title).toBe('T1');
    expect(ms.metadata.title).toBe('T1');
  });

  it('seekto handler seeks', () => {
    wp.load(list(2));
    ms.handlers.seekto({ seekTime: 42 });
    expect(wp.media().currentTime).toBe(42);
  });

  it('playbackState follows the player', () => {
    expect(ms.playbackState).toBe('none');
    wp.load(list(2));
    expect(ms.playbackState).toBe('playing');
    wp.cmd('pause'); wp.emit();
    expect(ms.playbackState).toBe('paused');
  });

  it('does nothing without mediaSession', () => {
    const p = new WebPlayerImpl();
    expect(() => { bindMediaSession(p, {} as any); p.load(list(1)); }).not.toThrow();
  });
});
