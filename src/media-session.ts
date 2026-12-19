// Lock screen, notification area and media keys for the browser player (the browser's Media Session).
// Follows the page's one player, so it works whichever card started the music.

import type { WebPlayerImpl } from './web-player';

const abs = (u: string) => { try { return new URL(u, location.href).href; } catch { return u; } };

export function bindMediaSession(wp: WebPlayerImpl, nav: Navigator | undefined = (globalThis as any).navigator): void {
  const ms = nav?.mediaSession;
  if (!ms) return;
  const on = (n: string, f: (d?: any) => void) => { try { ms.setActionHandler(n as MediaSessionAction, f); } catch { /* not supported here */ } };
  on('play', () => wp.cmd('play'));
  on('pause', () => wp.cmd('pause'));
  on('stop', () => wp.cmd('stop'));
  on('previoustrack', () => wp.cmd('prev'));
  on('nexttrack', () => wp.cmd('next'));
  on('seekto', (d) => { if (d && Number.isFinite(d.seekTime)) wp.cmd('seek', d.seekTime); });
  let shown = '', posAt = 0;
  wp.subs.add(() => {
    const t = wp.cur(), s = wp.state();
    const song = t?.live ? t.song : undefined;
    const key = t ? `${t.id || t.url}|${t.title}|${song || ''}` : '';
    if (key !== shown) {
      shown = key;
      try {
        ms.metadata = t ? new MediaMetadata({ title: song || t.title || '', artist: (song ? t.title : t.artist) || '', album: t.album || '', artwork: t.art ? [{ src: abs(t.art) }] : [] }) : null;
      } catch { /* no MediaMetadata */ }
    }
    ms.playbackState = s.state === 'playing' ? 'playing' : s.state === 'paused' ? 'paused' : 'none';
    const d = Number(s.attributes.media_duration), p = Number(s.attributes.media_position);
    if (ms.setPositionState && Number.isFinite(d) && d > 0 && Date.now() - posAt > 1000) {
      posAt = Date.now();
      try { ms.setPositionState({ duration: d, position: Math.min(Math.max(0, p || 0), d), playbackRate: 1 }); } catch { /* bad values */ }
    }
  });
}
