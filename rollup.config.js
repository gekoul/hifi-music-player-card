import typescript from '@rollup/plugin-typescript';
import resolve from '@rollup/plugin-node-resolve';
import json from '@rollup/plugin-json';
import replace from '@rollup/plugin-replace';
import terser from '@rollup/plugin-terser';
import { existsSync, readFileSync, readdirSync, unlinkSync } from 'fs';
import path from 'path';

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'));
const dev = process.env.ROLLUP_WATCH;
// HIFI_TEST=1: the browser tests' build, in test/build/, with the test-only themes in test/fixtures/themes/ (never shipped)
// HIFI_TEST=scale: the many-themes check's build, in test/build-scale/: the card with 200 made-up catalogue entries
// (test/fixtures/scale-themes.json; they have no theme file), for scale.spec.ts
const scale = process.env.HIFI_TEST === 'scale';
const test = !!process.env.HIFI_TEST && !scale;
const out = scale ? 'test/build-scale' : test ? 'test/build' : 'dist';
const SRC = path.resolve('src');
// must match KIT_KEY in src/themes/loader.ts
const KIT_KEY = '__hifiMusicPlayerKit';

// Themes outside the card file (docs/plans/1.5.0-many-themes.md): every theme folder that registry.ts does not import.
const builtIn = [...readFileSync('src/themes/registry.ts', 'utf8').matchAll(/from '\.\/([a-z0-9]+)'/g)].map((m) => m[1]);
const folders = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : [])
  .filter((d) => d.isDirectory() && existsSync(`${dir}/${d.name}/index.ts`)).map((d) => ({ id: d.name, dir: path.resolve(dir, d.name) }));
const lazy = [
  ...folders('src/themes').filter((t) => t.id !== 'parts' && !builtIn.includes(t.id)),
  ...(test ? folders('test/fixtures/themes') : []),
];
// test-only themes' catalogue entries (their meta.json); the shipped catalogue has none
const extraCatalogue = scale ? JSON.parse(readFileSync('test/fixtures/scale-themes.json', 'utf8')) : test ? folders('test/fixtures/themes').map((t) => JSON.parse(readFileSync(`${t.dir}/meta.json`, 'utf8'))) : [];

// old theme files would stay next to the card after a theme changes (their names carry a hash): remove them first
if (existsSync(out)) for (const f of readdirSync(out)) if (/^hifi-theme-.*\.js$/.test(f)) unlinkSync(`${out}/${f}`);

/** id → file name of each theme file built, for the card (__THEME_FILES__ in loader.ts) */
const themeFiles = {};

const ts = () => typescript({ outDir: out, noEmit: false, declaration: false });
/**
 * The translations repeat every key's name; the card keeps the names once, in English, and the other languages as plain
 * lists in the same order. A language with a missing or unknown key stops the build.
 */
const keysOnce = () => ({
  name: 'translation-keys-once',
  transform(code, id) {
    const m = id.split(path.sep).join('/').match(/src\/translations\/(\w+)\.json$/);
    if (!m || m[1] === 'en') return null;
    const keys = Object.keys(JSON.parse(readFileSync('src/translations/en.json', 'utf8'))), table = JSON.parse(code);
    const odd = [...keys.filter((k) => !(k in table)), ...Object.keys(table).filter((k) => !keys.includes(k))];
    if (odd.length) this.error(`${m[1]}.json does not have the same keys as en.json: ${odd.join(', ')}`);
    return { code: `import en from './en.json';\nconst l = ${JSON.stringify(keys.map((k) => table[k]))};\nexport default Object.fromEntries(Object.keys(en).map((k, i) => [k, l[i]]));`, map: null };
  },
});
const min = () => !dev && terser({ format: { comments: false } });

/**
 * A theme file gets Lit, ui.ts and the parts from the card at run time (KIT_KEY), not a copy of its own: it is written
 * like a built-in theme (`import { html } from 'lit'`, `from '../../ui'`, `from '../parts'`) and this turns those
 * imports into reads from the kit. Anything else it imports must be in its own folder.
 */
const themeKit = (theme) => ({
  name: 'hifi-theme-kit',
  resolveId(source, importer) {
    if (source === `\0theme:${theme.id}`) return source;
    if (source.startsWith('\0')) return null;
    if (source === 'lit') return '\0kit:lit';
    if (!importer || importer.startsWith('\0')) return null;
    if (!source.startsWith('.')) this.error(`theme "${theme.id}" imports "${source}": a theme may import only lit, ui.ts, the parts and its own files`);
    const p = path.resolve(path.dirname(importer), source).replace(/\.ts$/, '');
    const rel = path.relative(SRC, p).split(path.sep).join('/');
    if (rel === 'ui') return '\0kit:ui';
    if (rel === 'themes/parts' || rel === 'themes/parts/index') return '\0kit:parts';
    if (!(p + path.sep).startsWith(theme.dir + path.sep)) this.error(`theme "${theme.id}" imports "${source}" from outside its folder: a theme may import only lit, ui.ts, the parts and its own files`);
    return null;
  },
  load(id) {
    if (id === `\0theme:${theme.id}`) {
      // the file exports its ThemeDef as `theme`, whatever the theme calls it
      const file = JSON.stringify(path.join(theme.dir, 'index.ts').split(path.sep).join('/'));
      return `import * as m from ${file};\nexport const theme = Object.values(m).find((v) => v && typeof v === 'object' && v.id === ${JSON.stringify(theme.id)} && typeof v.wide === 'function');`;
    }
    if (id.startsWith('\0kit:')) return { code: `export const __kit = globalThis[${JSON.stringify(KIT_KEY)}].${id.slice(5)};`, syntheticNamedExports: '__kit' };
    return null;
  },
  generateBundle(_o, bundle) {
    const entry = Object.values(bundle).find((c) => c.type === 'chunk' && c.isEntry);
    themeFiles[theme.id] = entry.fileName;
  },
});

// one build per theme file, so no two themes share a chunk; they run before the card's, which needs their file names
const themeBuilds = lazy.map((theme) => ({
  input: { [theme.id]: `\0theme:${theme.id}` },
  output: { dir: out, format: 'es', sourcemap: false, entryFileNames: 'hifi-theme-[name].[hash].js' },
  plugins: [themeKit(theme), json(), ts(), min()],
}));

export default [
  ...themeBuilds,
  {
    input: 'src/hifi-music-player-card.ts',
    output: { file: `${out}/hifi-music-player-card.js`, format: 'es', sourcemap: false, inlineDynamicImports: true },
    plugins: [
      replace({ preventAssignment: true, values: {
        __VERSION__: JSON.stringify(pkg.version),
        __THEME_FILES__: () => JSON.stringify(themeFiles),
        __EXTRA_CATALOGUE__: () => JSON.stringify(extraCatalogue),
      } }),
      resolve(), keysOnce(), json({ include: '**/en.json' }), ts(), min(),
    ],
  },
];
