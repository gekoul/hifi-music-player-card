import { html, nothing, type TemplateResult } from 'lit';
import { BRUSH, GLASS, KNOB_ALU, VFD, WELL, WOOD, knob, pos, vu } from '../../ui';
import { latchable, latched, marquee, outputSelect, phaseBox, spkBtn, themeToggle, txk, KEEP_IC, rowKeyName } from '../parts';
import type { ThemeDef, VM } from '../types';
import { libStyles, styles } from './styles';

// ─────────────────────────── VU Console, wide ───────────────────────────
const conTitleSize = (s: string) => { const len = s.length; return len > 32 ? 14 : len > 26 ? 16 : len > 22 ? 19 : 22; };

export function consoleWide(vm: VM): TemplateResult {
  const t = vm.t, sh = vm.show;
  const tsize = conTitleSize(vm.title);
  const keys: [string, string, string][] = [];
  const c = vm.caps;
  if (c.prev) keys.push(['prev', '⏮', t('prev')]);
  if (c.seek) keys.push(['rew', '◀◀', `${vm.skip.back}s`]);
  if (c.play) keys.push(['play', '▶', t('play')]);
  if (c.pause) keys.push(['pause', '❚❚', t('pause')]);
  if (c.stop) keys.push(['stop', '■', t('stop')]);
  if (c.seek) keys.push(['ff', '▶▶', `${vm.skip.forward}s`]);
  if (c.next) keys.push(['next', '⏭', t('next')]);
  if (vm.fav) keys.push(['fav', vm.faved ? '♥' : '♡', t('favourite')]);
  if (vm.song) keys.push(['keep', KEEP_IC(vm), t('keep_short')]);
  const kw = keys.length ? Math.min(114, (856 - (keys.length - 1) * 8) / keys.length) : 0;
  const sw: [string, string, boolean][] = [];
  if (c.shuffle) sw.push(['shuffle', t('shuffle'), vm.shuffle]);
  if (c.repeat) sw.push(['repeat', t('repeat'), vm.repeat !== 'off']);
  if (c.mute) sw.push(['mute', t('mute'), vm.muted]);
  if (sh('meters')) sw.push(['light', t('meter_light'), vm.light]);
  const n = vm.outputs.length, list = n <= 9;
  const step = n > 1 ? 120 / (n - 1) : 0;
  const selA = list ? -60 + vm.sel * step : 0;
  const on = latched(vm);
  const R = vm.radio;
  const mode = vm.phase ? `${vm.phase.kind === 'failed' ? '✕' : '◌'} ${vm.phaseShort}` : R ? [`${vm.status === 'paused' ? '❚❚' : '▶'} ${t('radio').toLocaleUpperCase('el')}`, (vm.out ? vm.outName(vm.out) : '—').toLocaleUpperCase('el'), R.stream].filter(Boolean).join(' · ')
    : vm.status === 'playing' ? `▶ ${t('play').toLocaleUpperCase('el')}` : vm.status === 'paused' ? `❚❚ ${t('pause').toLocaleUpperCase('el')}` : vm.status === 'unavailable' ? `— ${t('offline').toLocaleUpperCase('el')}` : `■ ${t('stop').toLocaleUpperCase('el')}`;
  const meters = sh('meters');
  const DX = meters ? 490 : 60, DW = meters ? 426 : 856;
  return html`
  <div style="${pos(0, 10, 34, 440)}border-radius:8px 0 0 8px;${WOOD}"></div>
  <div style="${pos(1166, 10, 34, 440)}border-radius:0 8px 8px 0;${WOOD}"></div>
  <div class="panel" style="${pos(34, 10, 1132, 440)}background:${BRUSH},linear-gradient(180deg,#2a2c30 0%,#18191c 60%,#111214 100%);box-shadow:inset 0 1px 0 rgba(255,250,240,.18),inset 0 -1px 0 rgba(0,0,0,.6),0 14px 30px rgba(0,0,0,.55)"></div>
  <div style="position:absolute;right:30px;top:20px;z-index:3">${themeToggle(vm, '#0b0b0c')}</div>
  ${vm.brand ? html`<div class="c-brand" style="${pos(60, 26)}">${vm.brand}</div>` : nothing}
  ${vm.model ? html`<div class="c-lab" style="${pos(vm.themeSwitch ? 400 : 640, 29, 460)}text-align:${vm.themeSwitch ? 'right' : 'left'};font-size:10px;letter-spacing:.26em">${vm.model}</div>` : nothing}
  <div class="${vm.light ? '' : 'dim'}">${meters ? (vm.radio ? html`${vu(60, 56, 200, 160, 'L', vm.radio.signal, 'signal', t('signal').toLocaleUpperCase('el'))}${vu(274, 56, 200, 160, 'R', t('bitrate'), 'kbps')}`
    : html`${vu(60, 56, 200, 160, 'L', t('left'))}${vu(274, 56, 200, 160, 'R', t('right'))}`) : nothing}</div>
  <div style="${pos(DX, 56, DW, 160)}border-radius:6px;background:radial-gradient(ellipse at 50% 130%,#1a1006 0%,#050403 70%);overflow:hidden;${WELL}">
    <div class="vfd-s" style="${pos(16, 12, DW - 32)}">${R ? mode : `${mode} · ${(vm.out ? vm.outName(vm.out) : '—').toLocaleUpperCase('el')}`}</div>
    ${R ? html`${marquee(vm.title.toLocaleUpperCase('el'), pos(16, 32, DW - 32, 30), 24)}
      <div class="vfd-s" style="${pos(16, 62, DW - 32)}font-size:12px">${`PS ${R.station.toLocaleUpperCase('el')}${R.preset >= 0 ? ` · P${R.preset + 1}` : ''}`}</div>`
      : txk(vm, html`${vm.tx ? html`<div class="tx-wo" aria-hidden="true" style="${pos(0, 28, DW, 52)}"><div class="vfd" style="${pos(16, 4, DW - 32)}font-size:${conTitleSize(vm.tx.title)}px;letter-spacing:.1em">${vm.tx.title.toLocaleUpperCase('el')}</div>
        <div class="vfd-s" style="${pos(16, 34, DW - 32)}font-size:12px">${vm.tx.artist.toLocaleUpperCase('el')}</div></div><i class="tx-scan" style="${pos(0, 8, 6, 144)}"></i>` : nothing}
      <div class="${vm.tx ? 'tx-wi' : ''}" style="${pos(0, 28, DW, 52)}"><div class="vfd" style="${pos(16, 4, DW - 32)}font-size:${tsize}px;letter-spacing:.1em">${vm.title.toLocaleUpperCase('el')}</div>
      <div class="vfd-s" style="${pos(16, 34, DW - 32)}font-size:12px">${vm.artist.toLocaleUpperCase('el')}</div></div>`)}
    <div class="vfd" data-k="cel" style="${pos(16, 86)}font-size:34px">0:00</div>
    <div class="vfd-s" data-k="crm" style="${pos(150, 100)}font-family:${VFD};font-size:15px;letter-spacing:0"></div>
    <div class="vfd-s" style="${pos(DW - 236, 90, 220)}text-align:right;letter-spacing:.12em">${R ? 'RDS' : vm.fmtShort || vm.short}</div>
    ${sh('seek') ? html`<div style="${pos(16, 134, DW - 32, 2)}background:rgba(255,200,120,.15)"><div data-k="cfill" data-w=${DW - 32} style="${pos(0, 0, 0, 2)}background:var(--acc);box-shadow:0 0 6px var(--acc)"></div></div>` : nothing}
    ${GLASS}
  </div>
  ${phaseBox(vm, pos(60, 238, 856, 70))}
  ${sh('spectrum') ? html`<div style="${pos(60, 238, 856, 70)}border-radius:6px;background:#050506;overflow:hidden;${WELL}">
    <canvas data-cv="spc" data-pal="c" width="1664" height="100" style="${pos(12, 10, 832, 50)}"></canvas>${GLASS}</div>` : nothing}
  ${keys.map(([k, ic, l], i) => html`<button type="button" class="ck mech ${on(k) ? 'on' : ''}" style="${pos(60 + i * (kw + 8), 330, kw, 42)}${kw < 92 ? 'letter-spacing:.05em;gap:5px' : ''}" aria-pressed=${latchable(k) ? String(on(k)) : nothing} aria-label=${rowKeyName(vm, k, l)} @click=${() => { vm.buzz(); vm.key(k); }}><span>${ic}</span><span>${l.toLocaleUpperCase('el')}</span></button>`)}
  ${sh('switches') ? sw.map(([k, l, v], i) => html`<button type="button" class="tg ${v ? 'on' : ''}" aria-pressed=${v} style="${pos(60 + i * 150, 396)}" @click=${() => vm.key(k)}><span class="sw"><i></i></span><span class="tl">${l.toLocaleUpperCase('el')}</span></button>`) : nothing}
  ${sh('outputs') ? (list ? html`
    <button type="button" aria-label=${t('next_output')} style="${pos(936, 96, 72, 72)}border-radius:50%;cursor:pointer;background:radial-gradient(circle at 45% 30%,#f6f7f8,#b8bcc2 60%,#7c8188);box-shadow:inset 0 2px 2px rgba(255,255,255,.8),0 4px 8px rgba(0,0,0,.6),0 0 0 1px #000" @click=${vm.nextOutput}>
      <div style="${pos(34, 5, 4, 12)}border-radius:2px;background:#2b2e33;transform-origin:2px 31px;transform:rotate(${selA}deg)"></div></button>
    ${vm.outputs.map((o, i) => html`<button type="button" class="cl ${i === vm.sel ? 'on' : ''} ${o.na ? 'na' : ''}" style="${pos(1030, 70 + i * (n > 1 ? 136 / (n - 1) : 0), 128)}" @click=${() => vm.pick(i)}><i class="cd"></i><span class="cnm">${vm.outName(o).toLocaleUpperCase('el')}</span></button>`)}`
    : outputSelect(vm, 'c', pos(940, 110, 210, 30)))
    : nothing}
  ${sh('outputs') ? html`<div class="c-lab" style="${pos(912, 190, 120)}text-align:center;font-size:9px;letter-spacing:.3em">${t('output').toLocaleUpperCase('el')}</div>${spkBtn(vm, 'tb pill', pos(922, 212, 100, 20))}` : nothing}
  ${sh('volume') ? html`${knob('c', 1060, 330, 104, KNOB_ALU, 14, t('volume'))}
    <div class="c-lab" style="${pos(990, 408, 140)}text-align:center;font-size:9px;letter-spacing:.3em">${t('volume').toLocaleUpperCase('el')} <b class="cvv" data-k="vv" style="color:#ffe2b0">—</b></div>` : nothing}
`;
}

export const consoleTheme: ThemeDef = {
  id: 'console', meterBars: 180, needles: true, outputStyle: 'c', wide: consoleWide, styles, libStyles,
};
