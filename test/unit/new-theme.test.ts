import { describe, expect, it } from 'vitest';

// no Node types in this project, hence getBuiltinModule
const { spawnSync } = (globalThis as any).process.getBuiltinModule('child_process');
const run = (...args: string[]) => spawnSync('node', ['scripts/new-theme.mjs', ...args], { encoding: 'utf8' }) as { status: number; stdout: string; stderr: string };

// `npm run new-theme` edits the registry, the ThemeId type and the translations by finding them in the source:
// if one of them is rewritten in a way it no longer recognises, this fails before a contributor finds out.
describe('npm run new-theme', () => {
  it('would make a theme: its three files, the catalogue, the type and the six translations (not the registry: it is a theme file of its own)', () => {
    const r = run('--check', 'zzcheck', 'Check');
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('11 files would change');
  });
  it('refuses an id that exists, and one that is not lower-case letters and digits', () => {
    expect(run('--check', 'helm').stderr).toContain('exists already');
    expect(run('--check', 'Tube-Amp').status).toBe(1);
    expect(run('--check', 'x').status).toBe(1);
  });
  it('takes style tags from the fixed list only', () => {
    expect(run('--check', 'zzcheck', '--tags', 'retro,light').status).toBe(0);
    expect(run('--check', 'zzcheck', '--tags', 'shiny').stderr).toContain('use one or more of');
  });
});
