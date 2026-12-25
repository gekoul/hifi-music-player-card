import { expect, test } from '@playwright/test';
import { calls, load } from './helpers';

const R = (page: any, js: string) => page.evaluate(`(() => { const R = el.shadowRoot; return (${js}); })()`);

for (const theme of ['streamer', 'console', 'helm', 'reel']) {
  test(`Speakers: play together and move the music (${theme})`, async ({ page }) => {
    await load(page, { theme, remember_theme: false }, 1200, '&group=1');
    await R(page, `R.querySelector('.spkb').click()`);
    await page.waitForFunction(() => (window as any).el.shadowRoot.querySelector('.spk'));
    expect(await R(page, `R.querySelector('.spk').textContent`)).toContain('Play together with WiiM Attic');
    // play together with the Soundbar, then take it out again
    await R(page, `[...R.querySelectorAll('.spk-r')].find((l) => l.textContent.includes('Soundbar')).querySelector('input').click()`);
    await expect.poll(async () => (await calls(page)).find((c: any[]) => c[1] === 'join')?.[2]).toEqual({ entity_id: 'media_player.wiim_pro_6a20', group_members: ['media_player.soundbar_ma'] });
    await expect.poll(() => R(page, `[...R.querySelectorAll('.spk-r')].find((l) => l.textContent.includes('Soundbar')).querySelector('input').checked`)).toBe(true);
    await R(page, `[...R.querySelectorAll('.spk-r')].find((l) => l.textContent.includes('Soundbar')).querySelector('input').click()`);
    await expect.poll(async () => (await calls(page)).find((c: any[]) => c[1] === 'unjoin')?.[2]).toEqual({ entity_id: 'media_player.soundbar_ma' });
    // move the music to the Soundbar: the card follows it
    await R(page, `[...R.querySelectorAll('.spk-b')].find((b) => b.textContent.includes('Soundbar')).click()`);
    await expect.poll(() => page.evaluate(() => (window as any).calls.find((c: any[]) => c[1] === 'transfer_queue'))).toEqual(['music_assistant', 'transfer_queue', { source_player: 'media_player.wiim_pro_6a20', auto_play: true }, { entity_id: 'media_player.soundbar_ma' }]);
    await expect.poll(() => R(page, `!!R.querySelector('.spk')`)).toBe(false);
    await expect.poll(() => page.evaluate(() => (window as any).el.shadowRoot.textContent)).toMatch(/Soundbar|SOUNDBAR/);
  });
}

test('no Speakers button when there is nothing to group or move to', async ({ page }) => {
  await load(page);
  expect(await R(page, `!!R.querySelector('.spkb')`)).toBe(false);
});

test('a speaker that could not join is not left ticked', async ({ page }) => {
  await load(page, {}, 1200, '&group=1');
  await page.evaluate(() => { const w = window as any, cs = w.hass.callService; w.hass.callService = async (d: string, s: string, ...r: any[]) => { if (s === 'join') throw new Error('Player refused'); return cs(d, s, ...r); }; w.el._spk = true; });
  await page.waitForFunction(() => (window as any).el.shadowRoot.querySelector('.spk-r input'));
  await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.spk-r input').click());
  await expect.poll(() => page.evaluate(() => (window as any).el.shadowRoot.querySelector('.spk-err')?.textContent)).toBe('Player refused');
  expect(await page.evaluate(() => (window as any).el.shadowRoot.querySelector('.spk-r input').checked)).toBe(false);
});
