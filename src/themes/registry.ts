import { streamer } from './streamer';
import { consoleTheme } from './console';
import { helm } from './helm';
import { reel } from './reel';
import { winamp } from './winamp';
import { vinyl } from './vinyl';
import { cassette } from './cassette';
import { aura } from './aura';
import type { ThemeDef } from './types';

/** The code of every built-in theme, in menu order (the same order as CATALOGUE in catalogue.ts). The first is the fallback for an unknown theme. */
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
