// A test-only theme, built into its own file by the browser tests' build (never shipped): it checks that themes outside
// the card file load, switch, style the card and fail well. Made from scripts/new-theme templates.
import { html, nothing, type TemplateResult } from 'lit';
import { KNOB_DARK, knob, pos } from '../../../../src/ui';
import { artBox, favBtn, keepBtn, outputSelect, phaseBox, pressed, spkBtn, statusHTML, themeToggle, transport } from '../../../../src/themes/parts';
import type { ThemeDef, VM } from '../../../../src/themes/types';
import { styles } from './styles';

// Lazy Test, made with `npm run new-theme`. A starting point: every control the theme contract checks is here,
// named for screen readers, in a plain layout. Change the look in styles.ts and the layout here; see docs/THEMES.md.

/** The wide layout: a 1200 × 460 stage, scaled to the card's width. `pos(x, y, w, h)` places an element on it. */
export function lazytestThemeWide(vm: VM): TemplateResult {
  const t = vm.t, sh = vm.show;
  const X = sh('art') ? 360 : 40, W = 880 - X;
  let x = X;
  // the transport keys the player supports (shuffle, prev, back, play/pause, forward, next, repeat), in a row
  const keys = transport(vm).map((b) => {
    const big = b.k === 'toggle';
    const el = html`<button type="button" class="lazytest-key ${big ? 'big' : ''}" style="${pos(x, 352 - b.size / 2, b.size, b.size)}"
      aria-label=${b.label} aria-pressed=${pressed(vm, b.k) ?? nothing} @click=${() => vm.key(b.k)}>${b.ic}</button>`;
    x += b.size + 12; return el;
  });
  return html`
  <div class="lazytest-bg" style="${pos(0, 0, 1200, 460)}"></div>
  <div style="position:absolute;right:28px;top:20px;z-index:3">${themeToggle(vm)}</div>
  ${sh('art') ? html`<div class="lazytest-art" style="${pos(40, 40, 290, 290)}">${artBox(vm)}</div>` : nothing}
  <div class="lazytest-status" style="${pos(X, 44)}">${statusHTML(vm)}</div>
  ${favBtn(vm, 'lazytest-key', pos(X + W - 36, 36, 36, 36))}
  ${keepBtn(vm, 'lazytest-key', pos(X + W - 80, 36, 36, 36))}
  <div class="lazytest-title" style="${pos(X, 84, W)}">${vm.title}</div>
  <div class="lazytest-artist" style="${pos(X, 132, W)}">${vm.artist}</div>
  <div class="lazytest-album" style="${pos(X, 160, W)}">${vm.album}</div>
  ${sh('seek') ? html`<div style="${pos(X, 196, W, 16)}cursor:${vm.caps.seek ? 'pointer' : 'default'}" @click=${vm.seek} role="slider" data-sk
      tabindex=${vm.caps.seek ? 0 : -1} aria-label=${t('position')} aria-valuemin="0" @keydown=${vm.seekKey}>
      <div class="lazytest-bar" style="${pos(0, 6, W, 4)}"><div class="lazytest-fill" data-k="pfill" data-w=${W} style="${pos(0, 0, 0, 4)}"></div></div></div>
    <div class="lazytest-time" data-k="el" style="${pos(X, 214)}">0:00</div>
    <div class="lazytest-time" data-k="rm" style="${pos(X + W - 120, 214, 120)}text-align:right"></div>` : nothing}
  ${phaseBox(vm, pos(X, 236, W, 84))}
  ${keys}
  ${vm.caps.stop ? html`<button type="button" class="lazytest-key" style="${pos(x, 332, 40, 40)}" aria-label=${t('stop')} @click=${() => vm.key('stop')}>■</button>` : nothing}
  ${vm.caps.mute ? html`<button type="button" class="lazytest-key ${vm.muted ? 'act' : ''}" style="${pos(x + 52, 332, 40, 40)}" aria-label=${t('mute')}
      aria-pressed=${vm.muted} @click=${() => vm.key('mute')}>${vm.muted ? '🔇' : '🔈'}</button>` : nothing}
  ${sh('volume') ? html`${knob('s', 1040, 140, 110, KNOB_DARK, 16, t('volume'))}
    <div class="lazytest-label" style="${pos(960, 222, 160)}text-align:center">${t('volume').toLocaleUpperCase('el')} <b data-k="vv">—</b></div>` : nothing}
  ${sh('outputs') ? html`<div class="lazytest-label" style="${pos(920, 262)}">${t('play_on').toLocaleUpperCase('el')}</div>
    ${spkBtn(vm, 'lazytest-key pill', pos(1060, 256, 100, 22))}
    ${outputSelect(vm, 's', pos(920, 284, 240, 30))}` : nothing}
`;
}

// the menu's colours, the accent and the tags are in meta.ts
export const lazytestTheme: ThemeDef = {
  id: 'lazytest' as ThemeDef['id'], // not a ThemeId: it is not in the shipped catalogue
  // level bands the browser player measures for this theme's meters; 'c' or 's': the output picker's style on phones
  meterBars: 72, outputStyle: 's',
  wide: lazytestThemeWide, styles,
};
