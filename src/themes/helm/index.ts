import { html, nothing, type TemplateResult } from 'lit';
import { pos } from '../../ui';
import { hasThemeMenu, phaseBox, spkBtn, statusHTML, themeToggle, txk, KEEP_IC, rowKeyName } from '../parts';
import type { ThemeDef, VM } from '../types';
import { libStyles, styles } from './styles';

// ─────────────────────────── Helm, wide ───────────────────────────
const HC = { or: '#ff9c3a', pe: '#ffcc99', la: '#cc99ff', pu: '#9966cc', bl: '#99ccff', rd: '#ff5a4a', tn: '#d9a066', ye: '#ffdd55' };
/** Helm title size: short titles one big line; longer ones wrap onto two smaller lines and move the lines below down by dy. */
const helmTitle = (s: string) => { const len = s.length, two = len > 22, tsize = !two ? 48 : len > 60 ? 26 : len > 40 ? 30 : 34; return { two, tsize, dy: two ? Math.round(tsize * 2.1) - 52 : 0 }; };

export function helmWide(vm: VM): TemplateResult {
  const t = vm.t, sh = vm.show, c = vm.caps;
  const pill = (x: number, y: number, w: number, h: number, col: string, side: 'both' | 'left' | 'right' = 'both') =>
    `${pos(x, y, w, h)}background:${col};border-radius:${side === 'both' ? `${h / 2}px` : side === 'left' ? `${h / 2}px 0 0 ${h / 2}px` : `0 ${h / 2}px ${h / 2}px 0`};`;
  // short titles: one big line; longer ones wrap onto two smaller lines (never cut), and the lines below move down
  const { two, tsize, dy } = helmTitle(vm.title);
  const keys: [string, string, string, string][] = [];
  if (c.prev) keys.push(['prev', '⏮', t('prev'), HC.la]);
  if (c.seek) keys.push(['rew', '◀◀', `${vm.skip.back} S`, HC.bl]);
  if (c.play) keys.push(['play', '▶', t('play'), HC.or]);
  if (c.pause) keys.push(['pause', '❚❚', t('pause'), HC.pe]);
  if (c.stop) keys.push(['stop', '■', t('stop'), HC.rd]);
  if (c.seek) keys.push(['ff', '▶▶', `${vm.skip.forward} S`, HC.bl]);
  if (c.next) keys.push(['next', '⏭', t('next'), HC.la]);
  if (vm.fav) keys.push(['fav', vm.faved ? '♥' : '♡', t('fav_short'), HC.rd]);
  if (vm.song) keys.push(['keep', KEEP_IC(vm), t('keep_short'), HC.or]);
  const kw = keys.length ? Math.min(106, (776 - (keys.length - 1) * 6) / keys.length) : 0;
  const on = (k: string) => (k === 'play' && vm.status === 'playing') || (k === 'pause' && vm.status === 'paused') || (k === 'stop' && vm.status === 'idle') || (k === 'fav' && vm.faved) || (k === 'keep' && !!vm.song?.kept);
  const segs = 24;
  const f = vm.fmt, khz = f?.rate ? (Number.isInteger(f.rate / 1000) ? String(f.rate / 1000) : (f.rate / 1000).toFixed(1)) : '';
  const blocks: [string, string, string][] = [
    [HC.or, t('output'), String(vm.sel + 1).padStart(2, '0')], [HC.pe, t('volume'), ''], [HC.la, 'KHZ', khz || '—'],
    [HC.bl, 'BIT', f?.bits ? String(f.bits) : '—'], [HC.tn, 'KBPS', f?.kbps ? String(Math.round(f.kbps)) : '—']];
  return html`
  <div class="hm hm-bg" style="${pos(0, 0, 1200, 460)}background:#000"></div>
  <!-- top bar -->
  <div style="${pill(12, 12, 90, 36, HC.or, 'left')}"></div><div style="${pos(108, 12, 260, 36)}background:${HC.pe}"></div><div style="${pos(374, 12, 60, 36)}background:${HC.la}"></div>
  <div class="hm-title" style="${pos(446, 12, 400, 36)}">${(vm.brand || t('audio_console')).toLocaleUpperCase('el')}</div>
  <div style="${pos(860, 12, 90, 36)}background:${HC.bl}"></div><div style="${pos(956, 12, 90, 36)}background:${HC.la}"></div>
  <div style="${pos(1052, 12, 136, 36)}z-index:4">${hasThemeMenu(vm) ? themeToggle(vm) : html`<div style="${pill(0, 0, 136, 36, HC.or, 'right')}"></div>`}</div>
  <!-- numbered side blocks -->
  ${blocks.map(([col, lab, val], i) => {
    const known = i <= 1 || (val && val !== '—');   // output and volume are always known; format blocks only while it is
    return html`<div class="hm-blk" style="${pos(12, 58 + i * 52, 90, 46)}background:${col}">${known ? html`<small>${lab.toLocaleUpperCase('el')}</small>${i === 1 ? html`<b data-k="vv">—</b>` : val}` : nothing}</div>`;
  })}
  <!-- display -->
  <div style="${pos(116, 58, 760, 300)}border:3px solid ${HC.pu};border-radius:28px 0 0 28px;border-right:none;box-sizing:border-box"></div>
  <div style="${pos(876, 58, 8, 300)}background:${HC.pu}"></div>
  <div class="hm-stat" style="${pos(146, 76, 520)}">${statusHTML(vm)}</div>
  <div class="hm-tt ${two ? 'two' : ''}" style="${pos(146, 100, 540)}font-size:${tsize}px">${vm.title.toLocaleUpperCase('el')}</div>
  <div class="hm-ar" style="${pos(146, 152 + dy, 540)}">${[vm.artist, vm.album].filter(Boolean).join(' / ').toLocaleUpperCase('el')}</div>
  ${txk(vm, vm.tx ? (() => { const p = vm.tx!, g = helmTitle(p.title), h = Math.max(dy, g.dy) + 82; return html`<div class="tx-hold" aria-hidden="true" style="${pos(140, 96, 556, h)}">
    <div class="hm-tt ${g.two ? 'two' : ''}" style="${pos(6, 4, 540)}font-size:${g.tsize}px">${p.title.toLocaleUpperCase('el')}</div>
    <div class="hm-ar" style="${pos(6, 56 + g.dy, 540)}">${[p.artist, p.album].filter(Boolean).join(' / ').toLocaleUpperCase('el')}</div></div>
    <i class="tx-sw a" style="${pos(140, 96, 556, h)}"></i><i class="tx-sw b" style="${pos(140, 96, 556, h)}"></i>`; })() : html``)}
  ${vm.radio?.stream && !(sh('quality') && vm.fmtLine) ? html`<div class="hm-fmt" style="${pos(146, 182 + dy, 540)}">${vm.radio.stream}</div>` : nothing}
  ${sh('quality') && vm.fmtLine ? html`<div class="hm-fmt" style="${pos(146, 182 + dy, 540)}">${vm.fmtLine.toLocaleUpperCase('el')}${vm.fmtBadges.map((b, i) => html`<span style="background:${[HC.ye, HC.la, HC.bl][i % 3]}">${b}</span>`)}</div>` : nothing}
  ${sh('seek') ? html`<div class="hm-clk" data-k="el" style="${pos(690, 92, 176)}">0:00</div>
    <div class="hm-rem" style="${pos(690, 166, 176)}">${(vm.radio ? t('on_air') : t('remaining')).toLocaleUpperCase('el')} <span data-k="rm"></span></div>` : nothing}
  ${sh('spectrum') ? html`<canvas data-cv="spc" data-pal="h" width="1400" height="192" style="${pos(146, 214 + dy, 700, 96 - dy)}"></canvas>` : nothing}
  ${phaseBox(vm, pos(146, 214 + dy, 700, 96 - dy))}
  ${sh('seek') ? html`<div style="${pos(146, 320, 700, 10)}cursor:${c.seek ? 'pointer' : 'default'}" @click=${vm.seek} role="slider" data-sk tabindex=${vm.caps.seek ? 0 : -1} aria-label=${vm.t('position')} aria-valuemin="0" @keydown=${vm.seekKey}><div class="hm-trk" style="${pos(0, 2, 700, 6)}background:#20140a;border-radius:3px">
    <div data-k="pfill" data-w="700" style="${pos(0, 0, 0, 6)}background:var(--acc);border-radius:3px"></div></div></div>` : nothing}
  <!-- right column -->
  ${sh('volume') ? html`<div class="hm-volp" style="${pill(898, 58, 290, 40, HC.or)}">${t('volume').toLocaleUpperCase('el')} <b data-k="vv">—</b></div>
    <div data-vk="h" role="slider" tabindex="0" aria-label=${t('volume')} aria-valuemin="0" aria-valuemax="100" class="hm-vseg" style="${pos(898, 108, 290, 26)}">
      ${Array.from({ length: segs }, (_, i) => html`<i data-vseg=${i} style="left:${i * (290 / segs)}px;width:${290 / segs - 3}px;background:${i >= segs - 3 ? HC.rd : HC.pe}"></i>`)}
    </div>` : nothing}
  ${sh('meters') ? html`<div class="hm-ch" style="${pos(898, 146)}">${vm.radio ? 'KB' : 'L'}</div><div class="hm-ch" style="${pos(898, 164)}">${vm.radio ? 'BF' : 'R'}</div>
    <canvas data-cv="mtr" width="548" height="40" style="${pos(914, 148, 274, 20)}"></canvas>` : nothing}
  ${sh('switches') ? html`${c.shuffle ? html`<div class="hm-lab cut" style="${pos(898, 192, 88)}" title=${t('shuffle')}>${t('shuffle').toLocaleUpperCase('el')}</div>
      <button type="button" class="hm-pill ${vm.shuffle ? 'on' : ''}" aria-label=${t('shuffle')} aria-pressed=${vm.shuffle} style="${pos(990, 190, 56, 22)}" @click=${() => vm.key('shuffle')}>${vm.shuffle ? 'ON' : 'OFF'}</button>` : nothing}
    ${c.repeat ? html`<div class="hm-lab cut" style="${pos(1056, 192, 72)}" title=${t('repeat')}>${t('repeat').toLocaleUpperCase('el')}</div>
      <button type="button" class="hm-pill ${vm.repeat !== 'off' ? 'on' : ''}" aria-label=${t('repeat')} aria-pressed=${vm.repeat !== 'off'} style="${pos(1132, 190, 56, 22)}" @click=${() => vm.key('repeat')}>${vm.repeat.toLocaleUpperCase('el')}</button>` : nothing}` : nothing}
  ${sh('outputs') ? html`<div class="hm-lab or" style="${pos(898, 226)}">${t('play_on').toLocaleUpperCase('el')}</div>${spkBtn(vm, 'hm-pill', pos(1058, 222, 130, 22))}
    <div class="hm-outs" style="${pos(898, 250, 290, 108)}">${vm.outputs.map((o, i) => html`<button type="button" class="hm-out ${i === vm.sel ? 'on' : ''} ${o.na ? 'na' : ''}" @click=${() => vm.pick(i)}>${i === vm.sel ? '● ' : ''}${vm.outName(o).toLocaleUpperCase('el')}</button>`)}</div>` : nothing}
  <!-- bottom bar: transport -->
  <div style="${pill(12, 372, 90, 76, HC.la, 'left')}"></div>
  ${keys.map(([k, ic, l, col], i) => html`<button type="button" class="hm-key ${on(k) ? 'on' : ''}" aria-label=${rowKeyName(vm, k, l)} aria-pressed=${k === 'fav' ? vm.faved : k === 'keep' ? !!vm.song?.kept : nothing} style="${pos(108 + i * (kw + 6), 372, kw, 76)}background:${col}" @click=${() => vm.key(k)}><span>${ic}</span><span>${l.toLocaleUpperCase('el')}</span></button>`)}
  ${vm.hasLibrary ? html`<button type="button" class="hm-lib" style="${pill(898, 372, 290, 76, HC.pu, 'right')}" @click=${vm.toggleLibrary}>${t('library').toLocaleUpperCase('el')} ▾</button>`
    : html`<div style="${pill(898, 372, 290, 76, HC.pu, 'right')}"></div>`}`;
}

export const helm: ThemeDef = {
  id: 'helm', meterBars: 80, outputStyle: 's', radioClock: true, radioColours: { kbps: '#99ccff', buffer: '#ffcc99' }, wide: helmWide, styles, libStyles,
};
