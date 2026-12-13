import { CATALOGUE } from '../src/themes/catalogue';

/**
 * Which themes the theme contract and the gallery check in full (docs/plans/1.5.0-many-themes.md, "Checks at scale").
 * HIFI_THEMES_FULL unset or `*` (locally, on main, on a release): every theme. Set by CI on a pull request to the
 * themes it adds or changes (scripts/changed-themes.mjs): those and the built-in ones in full; the rest get the
 * quick check (loads with no page error, names on every button, contrast) and no pictures.
 */
// no Node types in this project, hence getBuiltinModule
const proc = (globalThis as any).process;
const ids = CATALOGUE.map((x) => x.id as string);
/** the themes inside the card file: the ones registry.ts imports */
export const BUILT_IN: string[] = [...(proc.getBuiltinModule('fs').readFileSync('src/themes/registry.ts', 'utf8') as string)
  .matchAll(/from '\.\/([a-z0-9]+)'/g)].map((m) => m[1]).filter((id) => ids.includes(id));
const env: string | undefined = proc.env.HIFI_THEMES_FULL;
const changed = (env ?? '*').split(',').map((s) => s.trim());
export const FULL = ids.filter((id) => changed.includes('*') || BUILT_IN.includes(id) || changed.includes(id));
export const QUICK = ids.filter((id) => !FULL.includes(id));
