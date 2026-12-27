import { test, expect } from '@playwright/test';
import { load } from './helpers';

async function editor(page: any, cfg: Record<string, unknown>) {
  await load(page, {}, 1200, '&echo=1');
  await page.evaluate((c: any) => {
    const w = window as any;
    try { localStorage.removeItem('hifi_mpc_editor'); } catch { /* */ }
    const ed = document.createElement('hifi-music-player-card-editor') as any;
    ed.setConfig(c); ed.hass = w.hass; w.ed = ed; w.edCfg = null;
    ed.addEventListener('config-changed', (e: any) => { w.edCfg = e.detail.config; });
    document.body.appendChild(ed);
  }, { type: 'custom:hifi-music-player-card', ...cfg });
  await page.waitForFunction(() => (window as any).ed.shadowRoot?.querySelector('.body'));
}
const q = (page: any, js: string) => page.evaluate(`(() => { const R = window.ed.shadowRoot; return (${js}); })()`);

test('the editor opens on the basic settings', async ({ page }) => {
  await editor(page, {});
  const txt = await q(page, `R.textContent`);
  expect(txt).toContain('Accent colour');
  expect(txt).toContain('Pinned folders');
  expect(txt).toContain('Players found');
  expect(await q(page, `!!R.querySelector('.tabs')`)).toBe(false);
  // an Echo is among the players: its switch is offered
  expect(await q(page, `[...R.querySelectorAll('ha-form')].some((f) => f.schema?.some((s) => s.name === 'alexa_fallback'))`)).toBe(true);
  await q(page, `[...R.querySelectorAll('.seg button')].find((b) => b.textContent.includes('All settings')).click()`);
  await page.waitForTimeout(100);
  expect(await q(page, `R.querySelectorAll('.tabs button').length`)).toBe(5);
});

test('pinned folders and the accent colour are edited without YAML', async ({ page }) => {
  await editor(page, { library: { height: 500 } });
  await q(page, `[...R.querySelectorAll('.add')].find((b) => b.textContent.includes('Add folder')).click()`);
  await page.waitForTimeout(50);
  await q(page, `(() => { const i = R.querySelector('.fo input'); i.value = 'media-source://media_source/local/Music'; i.dispatchEvent(new Event('change')); })()`);
  await page.waitForTimeout(50);
  await q(page, `(() => { const i = R.querySelector('.fo input.nm'); i.value = 'Music'; i.dispatchEvent(new Event('change')); })()`);
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => (window as any).edCfg.library)).toEqual({ height: 500, folders: [{ path: 'media-source://media_source/local/Music', name: 'Music' }] });
  await q(page, `(() => { const i = R.querySelector('input[type=color]'); i.value = '#ff9c3a'; i.dispatchEvent(new Event('input')); })()`);
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => (window as any).edCfg.accent)).toBe('#ff9c3a');
  await q(page, `[...R.querySelectorAll('.acc .add')].find((b) => b.textContent === 'Default').click()`);
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => 'accent' in (window as any).edCfg)).toBe(false);
});

test('Controls tab: the Crossfade field writes crossfade', async ({ page }) => {
  await editor(page, {});
  await q(page, `[...R.querySelectorAll('.seg button')].find((b) => b.textContent.includes('All settings')).click()`);
  await page.waitForTimeout(100);
  await q(page, `[...R.querySelectorAll('.tabs button')].find((b) => b.textContent.includes('Controls')).click()`);
  await page.waitForTimeout(100);
  const form = `[...R.querySelectorAll('ha-form')].find((f) => f.schema?.some((s) => s.name === 'crossfade'))`;
  expect(await q(page, `(() => { const f = ${form}; const s = f && f.schema.find((x) => x.name === 'crossfade'); return s && { label: f.computeLabel(s), min: s.selector.number.min, max: s.selector.number.max }; })()`))
    .toEqual({ label: 'Crossfade on This browser (s, 0 = off)', min: 0, max: 12 });
  await q(page, `(() => { const f = ${form}; f.dispatchEvent(new CustomEvent('value-changed', { detail: { value: { ...f.data, crossfade: 3 } } })); })()`);
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => (window as any).edCfg.crossfade)).toBe(3);
  // 0 is written too, so this card turns crossfade off (a card without the option leaves it as it is)
  await q(page, `(() => { const f = ${form}; f.dispatchEvent(new CustomEvent('value-changed', { detail: { value: { ...f.data, crossfade: 0 } } })); })()`);
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => (window as any).edCfg.crossfade)).toBe(0);
});

test('the music service for mixes on an Echo: Spotify writes nothing, another one or none is kept', async ({ page }) => {
  await editor(page, {});
  const pick = (v: string) => q(page, `(() => { const f = [...R.querySelectorAll('ha-form')].find((f) => f.schema?.some((s) => s.name === 'alexa_music')); f.dispatchEvent(new CustomEvent('value-changed', { detail: { value: { alexa_fallback: true, alexa_music: '${v}' } } })); })()`);
  await pick('none');
  expect(await page.evaluate(() => (window as any).edCfg.alexa_music)).toBe('none');
  await pick('SPOTIFY');
  expect(await page.evaluate(() => 'alexa_music' in (window as any).edCfg)).toBe(false);
});

test('the check for new sources: 60 minutes shown, and only another number is written', async ({ page }) => {
  await editor(page, { library: { height: 500 } });
  await q(page, `[...R.querySelectorAll('.seg button')].find((b) => b.textContent.includes('All settings')).click()`);
  await expect.poll(() => q(page, `R.querySelectorAll('.tabs button').length`)).toBe(5);
  await q(page, `[...R.querySelectorAll('.tabs button')].find((b) => /library|media/i.test(b.textContent)).click()`);
  await page.waitForTimeout(100);
  const form = `[...R.querySelectorAll('ha-form')].find((f) => f.schema?.some((s) => s.name === 'refresh_minutes'))`;
  expect(await q(page, `${form}.data.refresh_minutes`)).toBe(60);
  const set = (v: string) => q(page, `(() => { const f = ${form}; f.dispatchEvent(new CustomEvent('value-changed', { detail: { value: { ...f.data, ${v} } } })); })()`);
  await set('height: 450');
  await expect.poll(() => page.evaluate(() => (window as any).edCfg.library)).toEqual({ height: 450 });
  await set('refresh_minutes: 0');
  await expect.poll(() => page.evaluate(() => (window as any).edCfg.library)).toEqual({ height: 450, refresh_minutes: 0 });
  await set('refresh_minutes: 60');
  await expect.poll(() => page.evaluate(() => (window as any).edCfg.library)).toEqual({ height: 450 });
});
