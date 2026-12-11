import type { ThemeMeta } from '../types';

/** __NAME__: what the theme menu, the editor and the gallery need, without the theme's code. */
export const meta: ThemeMeta = {
  id: '__ID__',
  // the three colours the theme menu shows
  swatch: ['#16181c', '__ACCENT__', '#f2f4f6'],
  // the default accent (the `accent` option overrides it)
  accent: '__ACCENT__',
  // style tags for the gallery's filters, from THEME_TAGS in src/themes/types.ts
  tags: [__TAGS__],
};
