// The themes a pull request adds or changes (folders under src/themes/), for CI: they get the full theme contract
// and gallery pictures, like the built-in themes; every other theme gets the quick check (test/themes-under-test.ts).
// Prints their ids, comma-separated (nothing when none), or `*` (every theme in full) when the pull request changes
// the version in package.json: a release gets the full contract and gallery on every theme.
// node scripts/changed-themes.mjs [base, default origin/main]
// node scripts/changed-themes.mjs --files <path>... [--version-changed]   (no git: for the unit test)
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
let files, versionChanged;
if (args[0] === '--files') {
  files = args.slice(1).filter((a) => a !== '--version-changed');
  versionChanged = args.includes('--version-changed');
} else {
  const range = `${args[0] || 'origin/main'}...HEAD`;
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
  files = git('diff', '--name-only', range).split('\n').filter(Boolean);
  versionChanged = /^[+-]\s*"version"\s*:/m.test(git('diff', range, '--', 'package.json'));
}
if (versionChanged) process.stdout.write('*');
else process.stdout.write([...new Set(files.map((f) => f.match(/^src\/themes\/([a-z0-9]+)\//)?.[1]).filter((id) => id && id !== 'parts'))].join(','));
