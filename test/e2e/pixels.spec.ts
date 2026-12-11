import { expect, test } from '@playwright/test';
import { load } from './helpers';
import { CATALOGUE as DEFS } from '../../src/themes/catalogue';

/**
 * Pixel check for refactors: every theme, dark and light, at the wide, compact and phone widths, compared with
 * screenshots taken before the refactor. Local only (PIXELS=1): the screenshots are not committed, because
 * fonts render differently on each system. Take the baseline on main with `PIXELS=1 npx playwright test pixels
 * --update-snapshots`, then run without the flag after each step.
 */
test.skip(!(globalThis as any).process?.env?.PIXELS, 'pixel check runs only with PIXELS=1');

const THEMES = DEFS.map((d) => d.id);
for (const theme of THEMES) for (const mode of ['dark', 'light'] as const) for (const w of [1200, 720, 400]) {
  test(`${theme} ${mode} ${w}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-09T12:00:00Z'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await load(page, { theme, mode, remember_theme: false, visualizer: 'off', transitions: false, reduced_motion: true }, w);
    await page.waitForTimeout(300);
    await expect(page.locator('hifi-music-player-card')).toHaveScreenshot(`${theme}-${mode}-${w}.png`, { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.002 });
  });
}
