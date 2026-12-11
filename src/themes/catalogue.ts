import { meta as streamer } from './streamer/meta';
import { meta as consoleMeta } from './console/meta';
import { meta as helm } from './helm/meta';
import { meta as reel } from './reel/meta';
import { meta as winamp } from './winamp/meta';
import { meta as vinyl } from './vinyl/meta';
import { meta as cassette } from './cassette/meta';
import { meta as aura } from './aura/meta';
import type { ThemeMeta } from './types';

/**
 * Every theme the card offers, in menu order, without the themes' code: what the theme menu, the editor and the
 * configuration need. The first is the fallback for an unknown theme. The code is in registry.ts (THEMES).
 */
export const CATALOGUE: ThemeMeta[] = [
  streamer,
  consoleMeta,
  helm,
  reel,
  winamp,
  vinyl,
  cassette,
  aura,
];

/** The catalogue entry for this id, or the first (Streamer). */
export const metaOf = (id: string | undefined): ThemeMeta => CATALOGUE.find((x) => x.id === id) || CATALOGUE[0];

/** A configured or saved theme name as a theme id: aliases (e.g. `aurora`) resolve to their theme; anything else is returned as it is. */
export const themeIdOf = (name: unknown): string => { const n = String(name ?? ''); return (CATALOGUE.find((x) => x.id === n || x.aliases?.includes(n)) || { id: n }).id; };
