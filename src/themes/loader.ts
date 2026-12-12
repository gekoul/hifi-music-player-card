import * as lit from 'lit';
import * as ui from '../ui';
import * as parts from './parts';
import { THEMES } from './registry';
import type { ThemeDef } from './types';

/**
 * Themes outside the card file (docs/plans/1.5.0-many-themes.md, step 2).
 *
 * The eight built-in themes are in the card file (registry.ts). Every other theme in the catalogue is built into its
 * own file next to the card, `hifi-theme-<id>.<hash>.js`, and loaded the first time it is picked.
 *
 * A theme file never imports the card file: Home Assistant loads the card as `…/hifi-music-player-card.js?v=…`, and an
 * import of the same file without `?v=` would run the card a second time. Instead the card hands the theme the shared
 * code it draws with (Lit, ui.ts, the parts) through KIT_KEY before loading it; the build (rollup.config.mjs) turns
 * the theme's imports of those into reads from it, so a theme's source is written exactly like a built-in one.
 */

/** id → file name, filled in by the build. Empty in unit tests. */
declare const __THEME_FILES__: Record<string, string> | undefined;
const FILES: Record<string, string> = typeof __THEME_FILES__ !== 'undefined' ? __THEME_FILES__ : {};

/** Where a theme file finds the shared code. The build of theme files reads the same name. */
export const KIT_KEY = '__hifiMusicPlayerKit';
export const KIT = { lit, ui, parts };

const loaded = new Map<string, ThemeDef>();
const pending = new Map<string, Promise<ThemeDef>>();

/** The theme's code if the card has it now: built in, or loaded already. */
export const codeOf = (id: string): ThemeDef | undefined => THEMES.find((x) => x.id === id) || loaded.get(id);

/** The file a theme outside the card file is loaded from, or undefined for a built-in or unknown theme. */
export const fileOf = (id: string): string | undefined => FILES[id];

/** Loads a theme's code (once per page, however many cards ask). Rejects if the theme has no file or it fails to load. */
export function loadTheme(id: string, base: string = import.meta.url): Promise<ThemeDef> {
  const have = codeOf(id);
  if (have) return Promise.resolve(have);
  const was = pending.get(id);
  if (was) return was;
  const file = FILES[id];
  if (!file) return Promise.reject(new Error(`no file for theme "${id}"`));
  (globalThis as any)[KIT_KEY] = KIT;
  const p = import(/* @vite-ignore */ new URL(file, base).href).then((m: { theme?: ThemeDef }) => {
    if (!m.theme || m.theme.id !== id) throw new Error(`${file} is not the theme "${id}"`);
    loaded.set(id, m.theme);
    return m.theme;
  });
  pending.set(id, p);
  p.catch(() => pending.delete(id)); // a later pick tries again
  return p;
}

/** Adds a loaded theme's CSS to a shadow root: before the root's last sheet (the card: its late rules stay last), or
 * first (the media browser: the shared rules after it win, as they do over the built-in themes' library CSS). */
export function adoptCss(root: ShadowRoot | Element | DocumentFragment, sheets: (CSSStyleSheet | undefined)[], first = false): void {
  const r = root as ShadowRoot;
  if (!r.adoptedStyleSheets) return;
  const add = sheets.filter((s): s is CSSStyleSheet => !!s && !r.adoptedStyleSheets.includes(s));
  if (!add.length) return;
  const cur = [...r.adoptedStyleSheets];
  cur.splice(first ? 0 : Math.max(0, cur.length - 1), 0, ...add);
  r.adoptedStyleSheets = cur;
}
