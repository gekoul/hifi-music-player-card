import { expect, test, type Page } from '@playwright/test';
import { load } from '../e2e/helpers';
import { FULL } from '../themes-under-test';

/**
 * Screenshot gallery (`npm run gallery`): not a test, a picture of every theme, dark and light, in four states, at the
 * wide, tablet and phone widths. Writes gallery/<theme>-<mode>-<state>-<width>.png; test/gallery/index.mjs then writes
 * gallery/index.html. CI uploads the folder on pull requests, so a reviewer can see every theme without running anything.
 * On a pull request: the themes it adds or changes and the built-in ones; every theme otherwise, and on a release
 * (HIFI_THEMES_FULL, test/themes-under-test.ts).
 */
const THEMES = FULL;
// the theme list, in menu order, for index.mjs (which can't read the TypeScript registry); no Node types in this project, hence getBuiltinModule
const fs = (globalThis as any).process.getBuiltinModule('fs');
fs.mkdirSync('gallery', { recursive: true });
fs.writeFileSync('gallery/themes.json', JSON.stringify(THEMES));
const STATES = ['playing', 'paused', 'radio', 'failed'] as const;
const MA = 'media_player.wiim_pro_6a20';

/** Changes the mock player's state and attributes, as Home Assistant would. */
const report = (page: Page, state: string | null, attrs: Record<string, unknown> = {}) => page.evaluate(([id, state, attrs]) => {
  const w = window as any, s = w.hass.states[id];
  w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...s, ...(state ? { state } : {}), attributes: { ...s.attributes, ...(attrs as object) } } } };
  w.el.hass = w.hass;
}, [MA, state, attrs] as const);

for (const theme of THEMES) for (const mode of ['dark', 'light'] as const) for (const state of STATES) for (const w of [1200, 720, 400]) {
  test(`${theme} ${mode} ${state} ${w}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-10T12:00:00Z'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await load(page, { theme, mode, remember_theme: false, remember_output: false, visualizer: 'off', transitions: false, reduced_motion: true }, w);
    if (state === 'paused') await report(page, 'paused');
    if (state === 'radio') await report(page, 'playing', { media_title: 'Kashmir', media_artist: 'Zeppelin Radio', media_album_name: undefined, media_duration: undefined, media_position: 0, media_content_id: 'library://radio/3' });
    if (state === 'failed') {
      // the browser output, with every track missing: the player gives up on the last one. The picture shows whatever
      // the theme shows then (an alert box with Try again in most; a line of text at phone width and in some themes)
      await page.route('**/media/*.wav', (r) => r.fulfill({ status: 404 }));
      await page.evaluate(() => { const el = (window as any).el; el._pick(el._outputs.findIndex((o: any) => o.browser)); });
      await page.evaluate(() => (window as any).__hifiWebPlayer.load(['A', 'B', 'C'].map((t) => ({ url: `/media/${t}.wav`, title: t }))));
      await expect.poll(() => page.evaluate(() => { const p = (window as any).__hifiWebPlayer.phase; return p?.kind === 'failed' && p.title === 'C'; }), { timeout: 15000 }).toBe(true);
    }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await page.locator('hifi-music-player-card').screenshot({ path: `gallery/${theme}-${mode}-${state}-${w}.png`, animations: 'disabled', caret: 'hide' });
  });
}
