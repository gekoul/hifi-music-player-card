// npm run new-theme -- <id> ["Name"] [--accent #rrggbb] [--tags retro,minimal] [--check]
//
// Starts a new theme: creates src/themes/<id>/ from the templates in scripts/new-theme/ (a plain layout with every
// control the theme contract checks), adds it to the registry and the ThemeId type, and gives it a name in the six
// translations. Then: npm run build, open test/harness.html, and see docs/THEMES.md.
// --check only checks that all of this would work (used by the unit tests), and writes nothing.
import fs from 'node:fs';

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
const check = args.includes('--check'); if (check) args.splice(args.indexOf('--check'), 1);
const accent = flag('--accent') || '#4fa3ff';
const tagArg = flag('--tags') || 'minimal';
const [id, nameArg] = args;
const fail = (m) => { console.error(`new-theme: ${m}`); process.exit(1); };

if (!id) fail('usage: npm run new-theme -- <id> ["Name"] [--accent #rrggbb] [--tags retro,minimal]');
if (!/^[a-z][a-z0-9]{1,23}$/.test(id)) fail(`"${id}": the id is the theme's name in the configuration (theme: ${id}); use 2–24 lower-case letters and digits, starting with a letter`);
if (!/^#[0-9a-f]{6}$/i.test(accent)) fail(`--accent "${accent}": use a colour like #4fa3ff`);
const name = nameArg || id[0].toUpperCase() + id.slice(1);
const VAR = `${id}Theme`;

const files = new Map(); // path → new content
const read = (f) => fs.readFileSync(f, 'utf8');
const eol = (s) => (s.includes('\r\n') ? '\r\n' : '\n');

// the theme ids the card knows today, from the ThemeId type
const typesFile = 'src/themes/types.ts';
const types = read(typesFile);
const union = types.match(/export type ThemeId = ([^;]+);/);
if (!union) fail(`${typesFile}: no "export type ThemeId = …;" line`);
const ids = [...union[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
if (ids.includes(id)) fail(`a theme "${id}" exists already`);
if (fs.existsSync(`src/themes/${id}`)) fail(`src/themes/${id}/ exists already`);
files.set(typesFile, types.replace(union[0], `export type ThemeId = ${union[1]} | '${id}';`));

// its style tags, from the fixed list
const tagList = types.match(/export const THEME_TAGS = \[([^\]]+)\]/);
if (!tagList) fail(`${typesFile}: no "export const THEME_TAGS = [ … ]"`);
const known = [...tagList[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
const tags = tagArg.split(',').map((x) => x.trim()).filter(Boolean);
const bad = tags.filter((x) => !known.includes(x));
if (!tags.length || bad.length) fail(`--tags "${tagArg}": use one or more of ${known.join(', ')}`);

// the catalogue: an import, and the theme at the end of the menu
const catFile = 'src/themes/catalogue.ts';
let cat = read(catFile);
const cn = eol(cat), MVAR = `${id}Meta`;
const metaImports = [...cat.matchAll(/^import \{ meta as [a-zA-Z0-9]+ \} from '\.\/[a-z0-9]+\/meta';$/gm)];
if (!metaImports.length) fail(`${catFile}: no theme imports found`);
const lastMeta = metaImports[metaImports.length - 1];
cat = cat.slice(0, lastMeta.index + lastMeta[0].length) + `${cn}import { meta as ${MVAR} } from './${id}/meta';` + cat.slice(lastMeta.index + lastMeta[0].length);
const catList = cat.match(/export const CATALOGUE: ThemeMeta\[\] = \[([\s\S]*?)\];/);
if (!catList) fail(`${catFile}: no "export const CATALOGUE: ThemeMeta[] = [ … ];"`);
cat = cat.replace(catList[0], `export const CATALOGUE: ThemeMeta[] = [${catList[1].replace(/\s*$/, '')}${cn}  ${MVAR},${cn}];`);
files.set(catFile, cat);

// the registry: an import, and the theme at the end of the menu
const regFile = 'src/themes/registry.ts';
let reg = read(regFile);
const n = eol(reg);
const imports = [...reg.matchAll(/^import \{ [^}]+ \} from '\.\/[a-z0-9]+';$/gm)];
if (!imports.length) fail(`${regFile}: no theme imports found`);
const last = imports[imports.length - 1];
reg = reg.slice(0, last.index + last[0].length) + `${n}import { ${VAR} } from './${id}';` + reg.slice(last.index + last[0].length);
const list = reg.match(/export const THEMES: ThemeDef\[\] = \[([\s\S]*?)\];/);
if (!list) fail(`${regFile}: no "export const THEMES: ThemeDef[] = [ … ];"`);
reg = reg.replace(list[0], `export const THEMES: ThemeDef[] = [${list[1].replace(/\s*$/, '')}${n}  ${VAR},${n}];`);
files.set(regFile, reg);

// its name in every translation, after the last theme name
for (const f of fs.readdirSync('src/translations').filter((x) => x.endsWith('.json'))) {
  const p = `src/translations/${f}`, s = read(p), j = JSON.parse(s), out = {};
  const after = [...ids].reverse().find((x) => x in j);
  if (!after) fail(`${p}: none of the theme names (${ids.join(', ')}) is there`);
  for (const [k, v] of Object.entries(j)) { out[k] = v; if (k === after) out[id] = name; }
  files.set(p, (JSON.stringify(out, null, 2) + '\n').replace(/\n/g, eol(s)));
}

// the theme's own folder, from the templates
const fill = (s) => s.replaceAll('__ID__', id).replaceAll('__NAME__', name).replaceAll('__VAR__', VAR).replaceAll('__ACCENT__', accent)
  .replaceAll('__TAGS__', tags.map((x) => `'${x}'`).join(', '));
for (const t of ['meta.ts', 'index.ts', 'styles.ts']) files.set(`src/themes/${id}/${t}`, fill(read(`scripts/new-theme/${t}.tpl`)));

if (check) { console.log(`new-theme --check: ${files.size} files would change for "${id}"`); process.exit(0); }
fs.mkdirSync(`src/themes/${id}`, { recursive: true });
for (const [p, s] of files) fs.writeFileSync(p, s);
console.log(`New theme "${name}" (${id}):
  src/themes/${id}/meta.ts     its menu colours, accent and tags
  src/themes/${id}/index.ts    its layout and settings
  src/themes/${id}/styles.ts   its CSS
  + the catalogue, the registry, the ThemeId type, and its name in the six translations (translate it there if it needs it)
Next: npm run build, then node test/serve.mjs and open http://localhost:8790/test/harness.html?cfg={"theme":"${id}"}
Before a pull request: npm test and npm run gallery; see docs/THEMES.md.`);
