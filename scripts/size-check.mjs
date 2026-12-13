// The size budget (docs/plans/1.5.0-many-themes.md, "Checks at scale"), run by CI after the build:
// - the card file may grow by at most `card.growth` bytes since the size recorded in size-budget.json (the last
//   release's: `npm run size -- --update` records it when a release is made, docs/RELEASING.md);
// - each theme file (hifi-theme-*.js) may be at most `themeFile` bytes.
// Exits 1, saying which and by how much, past either.
// node scripts/size-check.mjs [--dir dist] [--budget size-budget.json] [--update]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 1 ? process.argv[i + 1] : d; };
const dir = arg('--dir', 'dist'), file = arg('--budget', 'size-budget.json');
const budget = JSON.parse(readFileSync(file, 'utf8'));
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
// counted with LF line ends, as git stores the file: a Windows checkout (CRLF) measures the same as CI
const read = (p) => Buffer.from(readFileSync(p, 'utf8').replace(/\r\n/g, '\n'));
const card = read(`${dir}/hifi-music-player-card.js`);

if (process.argv.includes('--update')) {
  const v = JSON.parse(readFileSync('package.json', 'utf8')).version;
  budget.card.bytes = card.length;
  budget.card.since = `v${v}`;
  writeFileSync(file, `${JSON.stringify(budget, null, 2)}\n`);
  console.log(`${file}: the card's growth is now counted from ${card.length} bytes (v${v})`);
  process.exit(0);
}

const bad = [];
const growth = card.length - budget.card.bytes;
console.log(`card: ${kb(card.length)} (${kb(gzipSync(card).length)} gzipped), ${growth >= 0 ? '+' : ''}${kb(growth)} since ${budget.card.since}; allowed +${kb(budget.card.growth)}`);
if (growth > budget.card.growth) {
  bad.push(`The card file grew by ${kb(growth)} since ${budget.card.since}, more than the ${kb(budget.card.growth)} allowed: make it smaller, or move code into a theme file.`);
}
for (const f of readdirSync(dir).filter((x) => /^hifi-theme-.*\.js$/.test(x)).sort()) {
  const n = read(`${dir}/${f}`).length;
  console.log(`${f}: ${kb(n)}`);
  if (n > budget.themeFile) bad.push(`${f} is ${kb(n)}: a theme file may be at most ${kb(budget.themeFile)}.`);
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
