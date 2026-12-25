import { expect, test, type Page } from '@playwright/test';
import { calls, clearCalls, load } from './helpers';
import { CATALOGUE as DEFS } from '../../src/themes/catalogue';
import type { ThemeId } from '../../src/themes/types';
import { BUILT_IN, QUICK } from '../themes-under-test';

/**
 * The theme contract: what every theme must offer in its wide layout, checked the same way for every theme
 * in dark and light. Controls are found by their accessible name (what a screen reader says), never by a
 * theme's class names, so a theme passes only if its controls are named and behave like everyone else's.
 * On a pull request only the themes it adds or changes, and the built-in ones, get every check; the rest get the quick
 * check (QUICK_CHECKS, and no page error), so the run stays short however many themes there are (test/themes-under-test.ts).
 */
/** every theme in the registry, a new one included */
const THEMES = DEFS.map((d) => d.id);
type Theme = ThemeId;
type Check = 'names' | 'transport' | 'stop' | 'switches' | 'no-switches' | 'seek' | 'volume' | 'mute' | 'output' | 'menu'
  | 'favourite' | 'keep' | 'now-playing' | 'failed' | 'radio' | 'contrast' | 'motion' | 'hidden';

/**
 * Gaps the contract found in the themes as they were on 2026-12-09 (1.3.2). Each is marked as an expected
 * failure: when a gap is fixed, its test passes, Playwright reports it, and it must be taken off this list.
 */
const GAPS: Partial<Record<Theme, Check[]>> = {
  streamer: ['mute'],                               // no Mute key
  console: ['seek'],                                // times only, no position bar
  helm: ['mute'],                                   // no Mute key
  winamp: ['favourite'],                            // no ♥
  vinyl: ['switches', 'favourite', 'failed'],       // no Shuffle/Repeat, no ♥, no error box
  cassette: ['switches', 'favourite'],              // no Shuffle/Repeat, no ♥ at full width
  aura: ['switches', 'favourite'],                  // no Shuffle/Repeat, no ♥
};

/** the quick check, for themes a pull request doesn't touch: loads with no page error, names on every button, contrast */
const QUICK_CHECKS: Check[] = ['names', 'contrast'];

// a missing control fails in 3 s, not after the 30 s test timeout
test.use({ actionTimeout: 3000 });

const MA = 'media_player.wiim_pro_6a20';
const card = (page: Page) => page.locator('.st');
const button = (page: Page, name: RegExp) => card(page).getByRole('button', { name });
const slider = (page: Page, name: RegExp) => card(page).getByRole('slider', { name });

async function report(page: Page, attrs: Record<string, unknown>) {
  await page.evaluate(([id, attrs]) => {
    const w = window as any, s = w.hass.states[id];
    w.hass = { ...w.hass, states: { ...w.hass.states, [id]: { ...s, attributes: { ...s.attributes, ...attrs } } } };
    w.el.hass = w.hass;
  }, [MA, attrs] as const);
}
const lastCall = async (page: Page) => (await calls(page)).filter((c: any[]) => c[0] === 'media_player').map((c: any[]) => c[1]);

/** Picks an output by its name through whatever the theme offers: a select, or a button per output. */
async function pickOutput(page: Page, name: RegExp) {
  const sel = card(page).locator('select[aria-label="Output"]');
  if (await sel.count()) {
    const label = await sel.first().evaluate((s: HTMLSelectElement, src) => [...s.options].find((o) => new RegExp(src, 'i').test(o.text))?.label, name.source);
    await sel.first().selectOption({ label: label! });
  } else await button(page, name).first().click();
}

/** Contrast ratio between an element's text and the first solid background behind it; null when an image or gradient is behind it. */
const contrastOf = (page: Page, text: string) => page.evaluate((txt) => {
  const R = (window as any).el.shadowRoot as ShadowRoot;
  // the smallest visible element whose text holds it (themes write it in capitals, or in a longer line)
  const all = [...R.querySelectorAll<HTMLElement>('.st *')].filter((e) => e.offsetParent !== null && e.textContent!.toLowerCase().includes(txt.toLowerCase()))
    .sort((a, b) => a.textContent!.length - b.textContent!.length);
  const e = all[0];
  if (!e) return null;
  const rgb = (c: string) => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  let bg: number[] | null = null;
  for (let p: HTMLElement | null = e; p; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.backgroundImage !== 'none') return null;
    const c = rgb(cs.backgroundColor);
    if (c.length >= 3 && (c[3] ?? 1) > 0.9) { bg = c; break; }
  }
  if (!bg) return null;
  const fg = rgb(getComputedStyle(e).color), a = lum(fg), b = lum(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}, text);

const checks: Record<Check, (page: Page, theme: Theme) => Promise<void>> = {
  /** every button has a name with at least one letter or digit: a screen reader can't read "◀◀" or "🔈" */
  async names(page) {
    const bad = await card(page).getByRole('button').evaluateAll((bs) => bs.map((b) => (b.getAttribute('aria-label') || b.textContent || '').trim()).filter((n) => !/[\p{L}\p{N}]/u.test(n)));
    expect(bad, 'buttons without a readable name').toEqual([]);
  },
  async transport(page) {
    await clearCalls(page);
    await button(page, /^(prev|previous)$/i).first().click();
    await button(page, /^next$/i).first().click();
    await button(page, /^pause$/i).first().click();
    await expect.poll(() => lastCall(page)).toEqual(['media_previous_track', 'media_next_track', 'media_pause']);
  },
  async stop(page) {
    await clearCalls(page);
    await button(page, /stop/i).first().click();
    await expect.poll(() => lastCall(page)).toEqual(['media_stop']);
  },
  /** a player that reports shuffle and repeat: both switches, named, with their state for screen readers */
  async switches(page) {
    for (const n of [/^shuffle$/i, /^repeat$/i]) await expect(button(page, n).first()).toHaveAttribute('aria-pressed', 'false');
    await report(page, { shuffle: true });
    await expect(button(page, /^shuffle$/i).first()).toHaveAttribute('aria-pressed', 'true');
    await clearCalls(page);
    await button(page, /^shuffle$/i).first().click();
    await expect.poll(() => calls(page)).toEqual([['media_player', 'shuffle_set', { entity_id: MA, shuffle: false }]]);
  },
  /** a player that never reports shuffle and repeat: no switches it can't show */
  async 'no-switches'(page) {
    await report(page, { shuffle: undefined, repeat: undefined });
    await expect(button(page, /^(shuffle|repeat)$/i)).toHaveCount(0);
  },
  async seek(page) {
    const s = slider(page, /position/i).first();
    await expect(s).toBeVisible();
    await clearCalls(page);
    await s.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => lastCall(page)).toEqual(['media_seek']);
  },
  async volume(page) {
    const s = slider(page, /volume/i).first();
    await expect(s).toBeVisible();
    await clearCalls(page);
    await s.focus();
    await page.keyboard.press('ArrowUp');
    await expect.poll(() => lastCall(page)).toEqual(['volume_set']);
  },
  async mute(page) {
    const b = button(page, /^mute$/i).first();
    await expect(b).toHaveAttribute('aria-pressed', 'false');
    await clearCalls(page);
    await b.click();
    await expect.poll(() => lastCall(page)).toEqual(['volume_mute']);
  },
  async output(page) {
    const before = await page.evaluate(() => (window as any).el._selId);
    await pickOutput(page, /browser/i);
    await expect.poll(() => page.evaluate(() => (window as any).el._selId)).not.toBe(before);
  },
  async menu(page) {
    await button(page, /^theme:/i).click();
    // with no `themes` set, the menu lists the built-in themes; the others are in "All themes…"
    await expect(card(page).getByRole('menuitemradio')).toHaveCount(BUILT_IN.length);
  },
  /** Music Assistant players have a favourite button; its state is told to screen readers */
  async favourite(page) {
    await expect(button(page, /favourite/i).first()).toHaveAttribute('aria-pressed', 'false');
  },
  /** a song on the radio: a key keeps it, and tells screen readers whether it is kept; no key for ordinary tracks */
  async keep(page) {
    await expect(button(page, /^keep this song$/i)).toHaveCount(0);
    await report(page, { media_title: 'Kashmir', media_artist: 'Led Zeppelin', media_album_name: 'Zeppelin Radio', media_duration: undefined, media_position: 0, media_content_id: 'library://radio/3' });
    const k = button(page, /^keep this song$/i);
    await expect(k).toHaveAttribute('aria-pressed', 'false');
    await k.click();
    await expect(k).toHaveAttribute('aria-pressed', 'true');
    await k.click();
    await expect(k).toHaveAttribute('aria-pressed', 'false');
  },
  async 'now-playing'(page) {
    const txt = (await card(page).innerText()).toLowerCase();
    expect(txt).toContain('brothers in arms');
    expect(txt).toContain('dire straits');
  },
  /** after a failure the theme says why and offers Try again */
  async failed(page) {
    await pickOutput(page, /browser/i);
    await page.route('**/media/*.wav', (r) => r.fulfill({ status: 404 }));
    await page.evaluate(() => (window as any).__hifiWebPlayer.load(['A', 'B', 'C'].map((t) => ({ url: `/media/${t}.wav`, title: t }))));
    await expect(card(page).getByRole('alert')).toBeVisible({ timeout: 10000 });
    await expect(card(page).getByRole('alert').getByRole('button', { name: /try again/i })).toBeVisible();
  },
  /** a live stream: the station or the song is shown */
  async radio(page) {
    await report(page, { media_title: 'Kashmir', media_artist: 'Zeppelin Radio', media_album_name: undefined, media_duration: undefined, media_position: 0, media_content_id: 'library://radio/3' });
    await expect.poll(async () => (await card(page).innerText()).toLowerCase()).toMatch(/kashmir|zeppelin radio/);
  },
  /** the title and artist are readable: 4.5:1 where the background behind them is a plain colour */
  async contrast(page) {
    for (const t of ['Brothers in Arms', 'Dire Straits']) {
      const c = await contrastOf(page, t);
      if (c === null) continue;
      expect(c, `contrast of "${t}"`).toBeGreaterThanOrEqual(4.5);
    }
  },
  /** with reduced motion nothing keeps moving (CSS animations; the reels are checked in their own spec) */
  async motion(page) {
    await page.waitForTimeout(400);
    const running = await page.evaluate(() => ((window as any).el.shadowRoot as ShadowRoot).getAnimations()
      .filter((a) => a.playState === 'running' && (a.effect?.getTiming().iterations === Infinity)).map((a) => (a as any).animationName || 'animation'));
    expect(running, 'endless animations with reduced motion').toEqual([]);
  },
  /** parts switched off in `show` leave no control behind, and nothing breaks */
  async hidden(page) {
    await expect(slider(page, /position/i)).toHaveCount(0);
    await expect(slider(page, /volume/i)).toHaveCount(0);
    await expect(card(page).locator('select[aria-label="Output"]')).toHaveCount(0);
  },
};

const setup: Partial<Record<Check, { cfg?: Record<string, unknown>; motion?: boolean }>> = {
  hidden: { cfg: { show: { seek: false, volume: false, outputs: false } } },
  motion: { motion: true },
};

for (const theme of THEMES) {
  for (const mode of ['dark', 'light'] as const) {
    const quick = QUICK.includes(theme);
    test.describe(`${theme}, ${mode}${quick ? ' (quick)' : ''}`, () => {
      for (const check of Object.keys(checks) as Check[]) {
        if (quick && !QUICK_CHECKS.includes(check)) continue;
        // the checks that don't depend on colours run once, in dark
        if (mode === 'light' && !['names', 'contrast', 'now-playing'].includes(check)) continue;
        test(check, async ({ page }) => {
          if (GAPS[theme]?.includes(check)) test.fail(true, `known gap: ${theme} ${check}`);
          const s = setup[check];
          if (s?.motion) await page.emulateMedia({ reducedMotion: 'reduce' });
          const errors = await load(page, { theme, remember_theme: false, mode, ...(s?.cfg || {}) });
          await checks[check](page, theme);
          expect(errors).toEqual([]);
        });
      }
    });
  }
}
