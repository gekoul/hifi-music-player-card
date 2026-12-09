import { html, nothing, type TemplateResult } from 'lit';
import { KNOB_ALU, knob, pos } from '../../ui';
import { keyLabel, outputSelect, spkBtn, statusHTML, themeToggle } from '../parts';
import type { FrameCtx, ThemeDef, VM } from '../types';
import { styles } from './styles';

// ─────────────────────────── Cassette deck, wide ───────────────────────────
export function cassetteWide(vm: VM): TemplateResult {
  const t = vm.t, c = vm.caps, playing = vm.status === 'playing';
  const keys = [c.prev && ['prev', '◀◀'], (c.play || c.pause) && ['toggle', playing ? '❚❚' : '▶'], c.stop && ['stop', '■'], c.next && ['next', '▶▶'], ['mute', vm.muted ? '🔇' : '🔈']].filter(Boolean) as [string, string][];
  return html`
    <div class="ca-body" style="${pos(16, 16, 1168, 428)}"></div>
    <div class="ca-top" style="${pos(42, 34, 1114, 34)}"><span class="ca-label">COUNTER</span><strong class="ca-counter" data-k="cactr">0000</strong><span class="ca-label">${vm.fmtLine || 'TYPE II · NR ON'}</span>${themeToggle(vm)}</div>
    <div class="ca-tape" style="${pos(260, 82, 680, 200)}"><div class="ca-mark"><span>SIDE A</span><span>C-60</span></div><div class="ca-window" style="${pos(68, 50, 544, 100)}"><i class="ca-reel ${playing ? 'spinning' : ''}" style="${pos(46, 15, 70, 70)}"></i><i class="ca-reel ${playing ? 'spinning' : ''}" style="${pos(428, 15, 70, 70)}"></i><i class="ca-ribbon" style="left:80px;right:80px"></i><i class="ca-head ${playing ? 'playing' : ''}"></i></div></div>
    <div class="ca-info" style="${pos(42, 306, 430, 74)}"><div class="ca-status">${statusHTML(vm)}</div><div class="ca-title">${vm.title || 'Nothing playing'}</div><div class="ca-artist">${[vm.artist, vm.album].filter(Boolean).join(' · ') || '—'}</div></div>
    <div class="ca-controls" style="${pos(480, 306, 340, 62)}">${keys.map(([k, ic]) => html`<button type="button" class="ca-btn ${k === 'toggle' && playing ? 'on big' : k === 'toggle' ? 'big' : k === 'mute' && vm.muted ? 'on' : ''}" aria-label=${keyLabel(vm, k)} aria-pressed=${k === 'mute' ? vm.muted : nothing} @click=${() => { vm.buzz(); vm.key(k); }}>${ic}</button>`)}</div>
    ${vm.show('outputs') ? html`<div class="ca-output" style="${pos(800, 312, 300, 38)}">${outputSelect(vm, 'c', 'flex:1;height:38px')}${spkBtn(vm, 'ca-btn', 'width:76px;height:38px')}</div>` : nothing}
    ${vm.show('seek') ? html`<div class="ca-seek" style="${pos(42, 398, 900, 8)}" @click=${vm.seek} role="slider" data-sk tabindex=${c.seek ? 0 : -1} aria-label=${t('position')} aria-valuemin="0" @keydown=${vm.seekKey}><i data-k="pfill" data-w="900"></i></div><div class="ca-times" style="${pos(42, 412, 900)}"><span data-k="el">0:00</span><span data-k="rm"></span></div>` : nothing}
    ${vm.show('volume') ? html`${knob('c', 1090, 382, 78, KNOB_ALU, 11, t('volume'))}<div class="cs-vol" style="${pos(1025, 427, 130)}">VOL <b data-k="vv">—</b></div>` : nothing}`;
}


/** Cassette Deck: the four-digit tape counter. */
function cassetteFrame({ root, secs }: FrameCtx) {
  const ctr = String(Math.floor(Math.max(0, secs)) % 10000).padStart(4, '0');
  root.querySelectorAll<HTMLElement>('[data-k="cactr"]').forEach((e) => { e.textContent = ctr; });
}

export const cassette: ThemeDef = {
  id: 'cassette', swatch: ['#2b2d31', '#ff6b35', '#f3ead2'], accent: '#ff6b35', meterBars: 120, outputStyle: 'c', wide: cassetteWide, frame: cassetteFrame, styles,
};
