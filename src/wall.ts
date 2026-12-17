import { css, html, nothing, type TemplateResult } from 'lit';
import { artBox } from './themes/parts';
import type { Status, VM } from './themes';

/**
 * Wall-tablet mode (`wall_mode`): after that many minutes without a touch, while the selected player plays, the card
 * covers the screen with a large now-playing view (docs/plans/1.9.0-wall-design.md, layout C).
 */

/** The view is due: on, playing, and no touch, key or mouse on the page for `minutes`. */
export const wallDue = (last: number, now: number, minutes: number | undefined, status: Status) =>
  !!minutes && minutes > 0 && status === 'playing' && now - last >= minutes * 60_000;

/** The view stays while the player plays, is paused, or buffers between tracks (its raw state); anything else closes it. */
export const wallKeep = (state: string) => state === 'playing' || state === 'paused' || state === 'buffering';

const SHIFTS: [number, number][] = [[0, 0], [4, 2], [-3, 5], [5, -4], [-5, -2], [2, -6], [-2, 3], [6, 4]];
/** A few pixels' shift that changes once a minute, so nothing stays lit in one place (screen burn-in). */
export const burnShift = (now: number): [number, number] => SHIFTS[Math.floor(now / 60_000) % SHIFTS.length];

/** The wall view. A key acts and the view stays; a tap anywhere else (or Escape) closes it. */
export function wallView(vm: VM, o: { clock: string; shift: [number, number]; close: () => void }): TemplateResult {
  const c = vm.caps, t = vm.t, vol = c.volSet || c.volStep, playing = vm.status === 'playing';
  const key = (k: string, ic: string, label: string, main = false) => html`<button type="button" class="wk ${main ? 'wp' : ''}" aria-label=${label}
    @click=${(e: Event) => { e.stopPropagation(); vm.buzz(); vm.key(k); }}>${ic}</button>`;
  const sub = [vm.artist, vm.album].filter(Boolean).join(' · ');
  return html`<div class="wall" role="dialog" aria-modal="true" aria-label=${vm.title} tabindex="-1"
      @click=${o.close} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Escape') o.close(); }}>
    <div class="wl-in" style="transform:translate(${o.shift[0]}px,${o.shift[1]}px)">
      <span class="wl-out">${vm.out ? vm.outName(vm.out) : ''}</span>
      <span class="wl-clk">${o.clock}</span>
      <div class="wl-art">${artBox(vm)}</div>
      <div class="wl-t">${vm.title}</div>
      ${sub ? html`<div class="wl-s">${sub}</div>` : nothing}
      <div class="wl-keys">
        ${vol ? key('voldown', '−', t('vol_down')) : nothing}
        ${c.prev ? key('prev', '⏮', t('prev')) : nothing}
        ${c.play || c.pause ? key('toggle', playing ? '❚❚' : '▶', playing ? t('pause') : t('play'), true) : nothing}
        ${c.next ? key('next', '⏭', t('next')) : nothing}
        ${vol ? key('volup', '+', t('vol_up')) : nothing}
      </div>
    </div>
  </div>`;
}

export const wallCss = css`
ha-card.walling{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;transform:none!important;filter:none!important}
.wall{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;cursor:default;
  background:#0d0e10;color:#e6e8eb;--wl-sub:#8b949e;--wl-line:rgba(255,255,255,.22);font-family:var(--hf)}
.light .wall{background:var(--primary-background-color,#f3f4f6);color:var(--primary-text-color,#14171a);
  --wl-sub:var(--secondary-text-color,#5b6472);--wl-line:var(--divider-color,rgba(0,0,0,.18))}
.wl-in{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;
  padding:5vmin;box-sizing:border-box;gap:1.6vmin;text-align:center}
.wl-out{position:absolute;top:4vmin;left:5vmin;font-size:2.6vmin;color:var(--wl-sub)}
.wl-clk{position:absolute;top:3vmin;right:5vmin;font-size:5vmin;color:var(--wl-sub);font-variant-numeric:tabular-nums}
.wl-art{position:relative;width:42vmin;height:42vmin;border-radius:2vmin;overflow:hidden;flex:none}
.wl-t{font-size:5vmin;font-weight:500;line-height:1.15;max-width:90%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wl-s{font-size:3vmin;color:var(--wl-sub);max-width:90%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wl-keys{display:flex;align-items:center;gap:3.2vmin;margin-top:1.6vmin}
.wk{width:10vmin;height:10vmin;min-width:48px;min-height:48px;border-radius:50%;border:1px solid var(--wl-line);background:transparent;
  color:inherit;font-size:3.6vmin;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.wk.wp{width:13vmin;height:13vmin;background:var(--acc);color:var(--acc-ink);border:none;font-size:4.4vmin}
.wk:focus-visible{outline:2px solid var(--acc);outline-offset:3px}
`;
