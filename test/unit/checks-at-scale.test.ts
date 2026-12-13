import { describe, expect, it } from 'vitest';

// no Node types in this project, hence getBuiltinModule
const proc = (globalThis as any).process;
const { spawnSync } = proc.getBuiltinModule('child_process');
const fs = proc.getBuiltinModule('fs'), os = proc.getBuiltinModule('os'), path = proc.getBuiltinModule('path');
const run = (script: string, ...args: string[]) => spawnSync('node', [`scripts/${script}`, ...args], { encoding: 'utf8' }) as { status: number; stdout: string; stderr: string };

/** a dist folder with a card of `card` bytes and theme files of the given sizes, and a budget of 1000 bytes + 100, themes ≤ 500 */
function dist(card: number, themes: Record<string, number> = {}, crlf = false) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hifi-size-'));
  const body = (n: number) => (crlf ? 'x\r\n'.repeat(Math.floor(n / 2)) : 'x'.repeat(n));
  fs.writeFileSync(path.join(d, 'hifi-music-player-card.js'), body(card));
  for (const [f, n] of Object.entries(themes)) fs.writeFileSync(path.join(d, f), body(n));
  fs.writeFileSync(path.join(d, 'budget.json'), JSON.stringify({ card: { bytes: 1000, since: 'v1.0.0', growth: 100 }, themeFile: 500 }));
  return ['--dir', d, '--budget', path.join(d, 'budget.json')];
}

describe('size budget (scripts/size-check.mjs)', () => {
  it('passes within the growth allowed and the theme file size', () => {
    const r = run('size-check.mjs', ...dist(1100, { 'hifi-theme-a.1.js': 500 }));
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
  });
  it('fails when the card grew too much, saying by how much', () => {
    const r = run('size-check.mjs', ...dist(1101));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('grew by 0.1 KB since v1.0.0');
  });
  it('fails on a theme file over the limit, naming it', () => {
    const r = run('size-check.mjs', ...dist(1000, { 'hifi-theme-big.abc.js': 501 }));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('hifi-theme-big.abc.js is 0.5 KB');
  });
  it('measures a CRLF checkout as git stores it (LF)', () => {
    // 1100 bytes with LF; 1650 on disk with CRLF
    expect(run('size-check.mjs', ...dist(1100, {}, true)).status).toBe(0);
  });
});

describe('themes a pull request changes (scripts/changed-themes.mjs)', () => {
  it('lists the theme folders touched, once each, not the shared parts', () => {
    const r = run('changed-themes.mjs', '--files', 'src/themes/tubeamp/index.ts', 'src/themes/tubeamp/meta.ts', 'src/themes/parts/menu.ts', 'src/themes/oak/styles.ts', 'README.md');
    expect(r.stdout).toBe('tubeamp,oak');
  });
  it('lists nothing when no theme changed', () => {
    expect(run('changed-themes.mjs', '--files', 'src/editor.ts').stdout).toBe('');
  });
  it('asks for every theme (*) when the version changes: a release', () => {
    expect(run('changed-themes.mjs', '--files', 'package.json', '--version-changed').stdout).toBe('*');
  });
});
