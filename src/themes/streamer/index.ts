import { html, nothing, type TemplateResult } from 'lit';
import { HERO, KNOB_DARK, knob, pos } from '../../ui';
import { artBox, favBtn, keepBtn, outputSelect, phaseBox, pressed, spkBtn, statusHTML, themeToggle, transport, txk } from '../parts';
import type { ThemeDef, VM } from '../types';
import { libStyles, styles } from './styles';

// ─────────────────────────── Streamer, wide ───────────────────────────
export function streamerWide(vm: VM): TemplateResult {
  const t = vm.t, sh = vm.show;
  const artOn = sh('art');
  const X = artOn ? 372 : 60, IW = artOn ? 480 : 792;
  let x = X;
  const btns = transport(vm).map((b) => {
    const el = html`<button type="button" class="tb ${b.size === 62 ? 'big' : ''} ${(b.k === 'shuffle' && vm.shuffle) || (b.k === 'repeat' && vm.repeat !== 'off') ? 'act' : ''}"
      style="${pos(x, 376 - b.size / 2, b.size, b.size)}" aria-label=${b.label} aria-pressed=${pressed(vm, b.k) ?? nothing} @click=${() => vm.key(b.k)}>${b.ic}</button>`;
    x += b.size + 22; return el;
  });
  const many = vm.outputs.length > 10;
  return html`
  <div class="panel" style="${pos(14, 14, 1172, 432)}border-radius:18px;${HERO}"></div>
  <div style="position:absolute;right:30px;top:20px;z-index:3">${themeToggle(vm, 'rgba(128,128,128,.14)')}</div>
  <div style="${pos(14, 14, 1172, 432)}border-radius:18px;pointer-events:none;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.03) 48%,transparent 56%)"></div>
  ${artOn ? html`<div style="${pos(40, 40, 300, 300)}border-radius:10px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.06)">${txk(vm, html`<div class="${vm.tx ? 'tx-zoom' : ''}" style="position:absolute;inset:0">${artBox(vm)}</div>
    ${vm.tx?.art && vm.tx.art !== vm.art ? html`<img class="tx-fade" alt="" src=${vm.tx.art} style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">` : nothing}`)}</div>
  <div class="s-lab" style="${pos(40, 356)}">${t('now_playing_on').toLocaleUpperCase('el')}</div>
  <div class="s-out" style="${pos(40, 372, 300)}">${vm.out ? vm.outName(vm.out) : '—'}</div>
  <div class="s-src" style="${pos(40, 394, 300)}">${vm.srcLine}</div>` : nothing}
  <div class="s-status" style="${pos(X, 44)}">${statusHTML(vm)}</div>
  ${sh('chips') ? html`<div style="${pos(X, 64, IW, 22)}display:flex;gap:6px">${vm.chips.map(([c, k]) => html`<span class="chip ${k}">${c}</span>`)}</div>` : nothing}
  ${favBtn(vm, 'tb', pos(X + IW - 32, 56, 32, 32))}
  ${keepBtn(vm, 'tb', pos(X + IW - (vm.fav ? 72 : 32), 56, 32, 32))}
  ${txk(vm, html`${vm.tx ? html`<div class="tx-gone" aria-hidden="true"><div class="s-title" style="${pos(X, 96, IW)}">${vm.tx.title}</div>
    <div class="s-artist" style="${pos(X, 144, IW)}">${vm.tx.artist}</div><div class="s-album" style="${pos(X, 170, IW)}">${vm.tx.album}</div></div>` : nothing}
  <div class="${vm.tx ? 'tx-up' : ''}"><div class="s-title" style="${pos(X, 96, IW)}">${vm.title}</div>
  <div class="s-artist" style="${pos(X, 144, IW)}">${vm.artist}</div>
  <div class="s-album" style="${pos(X, 170, IW)}">${vm.album}</div></div>`)}
  ${sh('seek') ? html`<div style="${pos(X, 198, IW, 16)}cursor:${vm.caps.seek ? 'pointer' : 'default'}" @click=${vm.seek} role="slider" data-sk tabindex=${vm.caps.seek ? 0 : -1} aria-label=${vm.t('position')} aria-valuemin="0" @keydown=${vm.seekKey}>
      <div style="${pos(0, 6, IW, 4)}border-radius:2px;background:rgba(128,128,128,.25)">
        <div data-k="pfill" data-w=${IW} style="${pos(0, 0, 0, 4)}border-radius:2px;background:var(--acc);box-shadow:0 0 8px var(--acc)"></div>
        ${vm.caps.seek ? html`<div data-k="pdot" data-w=${IW} style="${pos(-6, -4, 12, 12)}border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.6)"></div>` : nothing}
      </div></div>
    ${vm.fmtLine ? html`<div class="s-fmt" style="${pos(X + 60, 214, IW - 120)}">${vm.fmtLine}</div>` : nothing}
    <div class="s-time" data-k="el" style="${pos(X, 214)}">0:00</div><div class="s-time" data-k="rm" style="${vm.radio ? pos(X + IW - 120, 214, 120) : pos(X + IW - 40, 214, 40)}text-align:right"></div>` : nothing}
  ${phaseBox(vm, pos(X, 236, IW, 84))}
  ${sh('spectrum') ? html`<canvas data-cv="spc" data-pal="s" width=${IW * 2} height="108" style="${pos(X, 236, IW, 54)}"></canvas>` : nothing}
  ${sh('meters') ? html`<div class="s-ch" style="${pos(X, 298)}">${vm.radio ? 'KB' : 'L'}</div><div class="s-ch" style="${pos(X, 308)}">${vm.radio ? 'BF' : 'R'}</div>
    <canvas data-cv="mtr" width=${(IW - 14) * 2} height="40" style="${pos(X + 14, 300, IW - 14, 20)}"></canvas>
    ${vm.radio ? html`<div class="s-ch s-rcap" data-k="rcap" style="${pos(X, 324, IW)}"></div>` : nothing}` : nothing}
  ${btns}
  ${vm.caps.stop ? html`<button type="button" class="tb pill" style="${pos(x + 6, 366, 70, 20)}" @click=${() => vm.key('stop')}>■ ${t('stop').toLocaleUpperCase('el')}</button>` : nothing}
  <div style="${pos(884, 40, 1, 380)}background:linear-gradient(180deg,transparent,rgba(128,128,128,.2),transparent)"></div>
  ${sh('volume') ? html`${knob('s', 1035, 140, 120, KNOB_DARK, 18, t('volume'))}
    <div class="s-vol" style="${pos(955, 230, 160)}">${t('volume').toLocaleUpperCase('el')} <b data-k="vv">—</b></div>` : nothing}
  ${sh('outputs') ? html`<div class="s-lab" style="${pos(912, 258)}">${t('play_on').toLocaleUpperCase('el')}</div>${spkBtn(vm, 'tb pill', pos(1052, 252, 100, 20))}
    ${many ? outputSelect(vm, 's', pos(912, 276, 240, 30)) : vm.outputs.map((o, i) => html`<button type="button" class="ob ${i === vm.sel ? 'on' : ''} ${o.na ? 'na' : ''}" style="${pos(912 + (i % 2) * 124, 274 + Math.floor(i / 2) * 31, 116, 26)}" @click=${() => vm.pick(i)}><span class="od"></span>${vm.outName(o)}</button>`)}` : nothing}
`;
}

export const streamer: ThemeDef = {
  id: 'streamer', meterBars: 120, outputStyle: 's',
  wide: streamerWide, styles, libStyles,
};
