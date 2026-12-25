import { html, nothing, type TemplateResult } from 'lit';
import { pos } from '../../ui';
import { keepBtn, outputSelect, phaseBox, spkBtn, themeToggle } from '../parts';
import type { ThemeDef, VM } from '../types';
import { styles } from './styles';

// ─────────────────────────── Winamp 2.x, wide ───────────────────────────
export function winampWide(vm: VM): TemplateResult {
  const t = vm.t, sh = vm.show, c = vm.caps, f = vm.fmt;
  const khz = f?.rate ? (f.rate / 1000).toFixed(f.rate % 1000 ? 1 : 0) : '44';
  const kbps = f?.kbps ? String(Math.round(f.kbps)) : (vm.radio ? '128' : '320');
  const track = [vm.artist, vm.title].filter(Boolean).join(' - ') || vm.title || 'WINAMP';
  const keys = [
    c.prev && ['prev', '⏮', t('prev')], c.play && ['play', '▶', t('play')],
    c.pause && ['pause', '❚❚', t('pause')], c.stop && ['stop', '■', t('stop')],
    c.next && ['next', '⏭', t('next')],
  ].filter(Boolean) as [string, string, string][];
  const bar = (title: string, extra: TemplateResult | typeof nothing = nothing) => html`
    <div class="wa-titlebar"><span class="wa-bolt">⚡</span><span class="wa-brand">${title}</span><span class="wa-lines"><i></i><i></i><i></i></span>${extra}<span class="wa-winbtn">−</span><span class="wa-winbtn">×</span></div>`;
  return html`
    <section class="wa-window wa-main" style="${pos(10, 8, 1180, 322)}">
      ${bar((vm.brand || 'WINAMP').toLocaleUpperCase('el'), themeToggle(vm))}
      <div class="wa-lcd" style="${pos(12, 44, 510, 262)}">
        <span class="wa-state">${vm.status === 'playing' ? '▶' : vm.status === 'paused' ? '❚❚' : '■'}</span>
        <span class="wa-timer ${vm.radio ? 'radio' : ''}" data-k="el">0:00</span><span class="wa-rem ${vm.radio ? 'radio' : ''}" data-k="rm"></span>
        ${sh('spectrum') ? html`<canvas data-cv="spc" data-pal="w" width="528" height="226" style="${pos(234, 14, 264, 113)}"></canvas>` : nothing}
        ${phaseBox(vm, pos(234, 14, 264, 113))}
        <div class="wa-marquee-box" style="${pos(12, 148, 486, 42)}">
          ${track.length > 42 ? html`<span class="mq wa-track" style="--d:${Math.round(track.length * .35)}s">${track}&nbsp;&nbsp;***&nbsp;&nbsp;${track}&nbsp;&nbsp;***&nbsp;&nbsp;</span>` : html`<span class="wa-track">${track}</span>`}
        </div>
        <div class="wa-badges" style="${pos(12, 208, 486, 32)}"><span class="wa-badge">${kbps} <small>KBPS</small></span><span class="wa-badge">${khz} <small>KHZ</small></span><span class="wa-stereo"><b class=${vm.status === 'playing' ? 'on' : ''}>STEREO</b></span><span class="wa-sub">${(vm.out ? vm.outName(vm.out) : '—').toLocaleUpperCase('el')}</span></div>
      </div>
      ${sh('seek') ? html`<div class="wa-seek-groove" style="${pos(542, 76, 620, 20)}cursor:${c.seek ? 'pointer' : 'default'}" @click=${vm.seek} role="slider" data-sk tabindex=${c.seek ? 0 : -1} aria-label=${t('position')} aria-valuemin="0" @keydown=${vm.seekKey}><div data-k="pfill" data-w="616" style="${pos(0, 0, 0, 16)}background:#00e200"></div></div>` : nothing}
      <div class="wa-transport" style="${pos(542, 118, 620, 88)}">${keys.map(([k, ic, label]) => html`<button type="button" class="wa-key ${(k === 'play' && vm.status === 'playing') || (k === 'pause' && vm.status === 'paused') ? 'on' : ''}" aria-label=${label} @click=${() => { vm.buzz(); vm.key(k); }}>${ic}</button>`)}</div>
      <div class="wa-main-logo" style="${pos(542, 230, 620, 34)}">WINAMP 2.91 · HIFI AUDIO</div>
      ${keepBtn(vm, 'wa-tog', pos(1062, 230, 100, 34), true)}
      <div class="wa-footer" style="${pos(544, 290, 614, 18)}text-align:right">NULLSOFT WINAMP · IT REALLY WHIPS THE LLAMA'S ASS!</div>
    </section>
    <section class="wa-window wa-eq" style="${pos(10, 340, 1180, 250)}">
      ${bar('WINAMP EQUALIZER')}
      ${sh('volume') ? html`<div class="wa-label" style="${pos(18, 58)}">VOLUME <b data-k="vv">—</b>%</div>
        <div data-vk="h" role="slider" tabindex="0" aria-label=${t('volume')} aria-valuemin="0" aria-valuemax="100" class="wa-volbar" style="${pos(18, 82, 340, 30)}">
          ${Array.from({ length: 24 }, (_, i) => html`<i data-vseg=${i} style="left:${i * 13.8 + 4}px;width:10px;background:${i > 20 ? '#f22' : i > 16 ? '#fb0' : '#0e0'}"></i>`)}</div>` : nothing}
      <div class="wa-eq-screen" style="${pos(380, 46, 782, 155)}">
        <canvas data-cv="spc" data-pal="w" width="1564" height="310"></canvas>
        <span class="wa-eq-pre">PREAMP</span>
        <div class="wa-eq-freq"><span>60</span><span>170</span><span>310</span><span>600</span><span>1K</span><span>3K</span><span>6K</span><span>12K</span></div>
      </div>
      ${sh('outputs') ? html`<div class="wa-output" style="${pos(18, 128, 340, 36)}">${outputSelect(vm, 'w', 'flex:1;height:36px')}${spkBtn(vm, 'wa-btn-sm', 'width:70px;height:36px', false)}</div>` : nothing}
      ${sh('switches') ? html`<div class="wa-switches" style="${pos(18, 182, 340, 38)}">
        ${c.shuffle ? html`<button type="button" class="wa-tog ${vm.shuffle ? 'on' : ''}" aria-pressed=${vm.shuffle} @click=${() => vm.key('shuffle')}>SHUFFLE</button>` : nothing}
        ${c.repeat ? html`<button type="button" class="wa-tog ${vm.repeat !== 'off' ? 'on' : ''}" aria-pressed=${vm.repeat !== 'off'} @click=${() => vm.key('repeat')}>REPEAT</button>` : nothing}
        ${c.mute ? html`<button type="button" class="wa-tog ${vm.muted ? 'on' : ''}" aria-pressed=${vm.muted} @click=${() => vm.key('mute')}>MUTE</button>` : nothing}
        ${vm.hasLibrary ? html`<button type="button" class="wa-btn-sm" @click=${vm.toggleLibrary}>PL</button>` : nothing}
      </div>` : nothing}
      <div class="wa-footer wa-version" style="${pos(380, 218, 782, 18)}">${vm.fmtLine ? vm.fmtLine.toLocaleUpperCase('el') : 'WINAMP 2.91 · HIFI AUDIO'}</div>
    </section>`;
}

export const winamp: ThemeDef = {
  id: 'winamp', stageH: 600, meterBars: 64, outputStyle: 's', wide: winampWide, styles,
};
