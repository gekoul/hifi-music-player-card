import { streamer } from './streamer';
import { consoleTheme } from './console';
import { helm } from './helm';
import { reel } from './reel';
import { winamp } from './winamp';
import { vinyl } from './vinyl';
import { cassette } from './cassette';
import { aura } from './aura';
import type { ThemeDef } from './types';

/** Every theme, in menu order. The first is the fallback for an unknown theme. */
export const THEMES: ThemeDef[] = [
  streamer,
  consoleTheme,
  helm,
  reel,
  winamp,
  vinyl,
  cassette,
  aura,
];

/** The theme with this id, or the first (Streamer). */
export const themeOf = (id: string | undefined): ThemeDef => THEMES.find((x) => x.id === id) || THEMES[0];

/** A configured or saved theme name as a theme id: aliases (e.g. `aurora`) resolve to their theme; anything else is returned as it is. */
export const themeIdOf = (name: unknown): string => { const n = String(name ?? ''); return (THEMES.find((x) => x.id === n || x.aliases?.includes(n)) || { id: n }).id; };
