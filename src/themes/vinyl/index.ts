import { html, nothing, type TemplateResult } from 'lit';
import { KNOB_ALU, knob, pos } from '../../ui';
import { keyLabel, outputSelect, spkBtn, statusHTML, themeToggle } from '../parts';
import type { ThemeDef, VM } from '../types';
import { styles } from './styles';

// ─────────────────────────── Turntable, wide ───────────────────────────
export function vinylWide(vm: VM): TemplateResult {
  const t = vm.t, c = vm.caps, playing = vm.status === 'playing';
  const keys = [c.prev && ['prev', '⏮'], (c.play || c.pause) && ['toggle', playing ? '❚❚' : '▶'], c.stop && ['stop', '■'], c.next && ['next', '⏭'], ['mute', vm.muted ? '🔇' : '🔈']].filter(Boolean) as [string, string][];
  return html`
    <div class="vi-stage vi-wood" style="${pos(16, 16, 1168, 428)}"></div>
    <div style="position:absolute;right:34px;top:28px;z-index:6">${themeToggle(vm)}</div>
    ${vm.brand ? html`<div class="vn-brand" style="${pos(42, 30)}z-index:5">${vm.brand}</div>` : nothing}
    <div class="vi-deck" style="${pos(48, 58, 350, 350)}">
      <div class="vi-disc vi-spin ${playing ? '' : 'paused'}">
        <div class="vi-label"><div class="vi-l1">${vm.title || '—'}</div><div class="vi-l2">${vm.artist || '—'}</div></div>
      </div>
      <div class="vi-arm ${playing || vm.status === 'paused' ? 'down' : ''}"></div>
    </div>
    <div class="vi-info" style="${pos(438, 82, 690, 326)}">
      <div class="vi-status">${statusHTML(vm)}</div>
      <div class="vi-title">${vm.title || t('nothing_playing')}</div>
      <div class="vi-artist">${[vm.artist, vm.album].filter(Boolean).join(' · ') || '—'}</div>
      <div class="vi-meta">${vm.fmtLine || vm.short}</div>
      ${vm.show('seek') ? html`<div class="vi-seek" @click=${vm.seek} role="slider" data-sk tabindex=${c.seek ? 0 : -1} aria-label=${t('position')} aria-valuemin="0" @keydown=${vm.seekKey}><i data-k="pfill" data-w="650"></i></div>
        <div class="vi-times"><span data-k="el">0:00</span><span data-k="rm"></span></div>` : nothing}
      <div class="vi-controls">${keys.map(([k, ic]) => html`<button type="button" class="tb ${k === 'toggle' ? 'big' : ''} ${k === 'mute' && vm.muted ? 'act' : ''}" aria-label=${keyLabel(vm, k)} aria-pressed=${k === 'mute' ? vm.muted : nothing} @click=${() => { vm.buzz(); vm.key(k); }}>${ic}</button>`)}</div>
      <div class="vi-bottom">
        ${vm.show('outputs') ? html`<div class="vi-output">${outputSelect(vm, 's', 'flex:1;height:34px')}${spkBtn(vm, 'tb', 'height:34px')}</div>` : nothing}
        ${vm.show('volume') ? html`<div class="vi-volume">${knob('s', 33, 33, 62, KNOB_ALU, 10, t('volume'))}<span>VOL <b data-k="vv">—</b>%</span></div>` : nothing}
      </div>
    </div>
  `;
}

export const vinyl: ThemeDef = {
  id: 'vinyl', swatch: ['#18191c', '#f59e0b', '#d1d5db'], accent: '#f59e0b', meterBars: 120, outputStyle: 's', wide: vinylWide, styles,
};
