import { html, nothing, type TemplateResult } from 'lit';
import { pos } from '../../ui';
import { outputSelect, phaseBox, spkBtn, statusHTML, themeToggle } from '../parts';
import type { ThemeDef, VM } from '../types';
import { styles } from './styles';

// ─────────────────────────── Aurora modern glass, wide ───────────────────────────
export function auraWide(vm: VM): TemplateResult {
  const t = vm.t, c = vm.caps, playing = vm.status === 'playing';
  const keys = [c.prev && ['prev', '⏮', t('prev')], (c.play || c.pause) && ['toggle', playing ? '❚❚' : '▶', playing ? t('pause') : t('play')], c.stop && ['stop', '■', t('stop')], c.next && ['next', '⏭', t('next')], ['mute', vm.muted ? '🔇' : '🔈', t('mute')]].filter(Boolean) as [string, string, string][];
  const art = vm.art || vm.placeholder || '';
  return html`
    <i class="au-blob b1"></i><i class="au-blob b2"></i><i class="au-blob b3"></i>
    <div class="au-stage" style="${pos(16, 16, 1168, 428)}"><div class="au-glass">
      <div class="au-top"><span class="au-status">${statusHTML(vm)}</span><div class="au-chips">${vm.fmtLine ? html`<span class="au-chip">${vm.fmtLine}</span>` : nothing}<span class="au-chip"><b data-k="vv">—</b>%</span>${themeToggle(vm)}</div></div>
      <div class="au-main">
        <div class="au-art" style=${art ? `background-image:url("${art.replace(/"/g, '%22')}")` : ''}></div>
        <div class="au-info"><div class="au-title">${vm.title || 'Nothing playing'}</div><div class="au-artist">${vm.artist || '—'}</div><div class="au-label">${vm.album || (vm.out ? vm.outName(vm.out) : '')}</div>
          ${vm.show('spectrum') ? html`<div class="au-bars"><canvas data-cv="spc" data-pal="h" width="1200" height="120"></canvas></div>` : nothing}
          ${phaseBox(vm)}
          ${vm.show('seek') ? html`<div class="au-progress" @click=${vm.seek} role="slider" data-sk tabindex=${c.seek ? 0 : -1} aria-label=${t('position')} aria-valuemin="0" @keydown=${vm.seekKey}><i class="au-fill" data-k="pfill" data-w="%"></i></div><div class="au-times"><span data-k="el">0:00</span><span data-k="rm"></span></div>` : nothing}
        </div>
      </div>
      <div class="au-bottom"><div class="au-controls">${keys.map(([k, ic, label]) => html`<button type="button" class="au-btn ${k === 'toggle' ? 'big' : ''} ${k === 'mute' && vm.muted ? 'on' : ''}" aria-label=${label} aria-pressed=${k === 'mute' ? vm.muted : nothing} @click=${() => { vm.buzz(); vm.key(k); }}>${ic}</button>`)}</div>
        <div class="au-actions">${vm.show('outputs') ? html`${outputSelect(vm, 's', 'width:250px;height:38px')}${spkBtn(vm, 'au-btn', 'width:44px;height:38px', false)}` : nothing}
          ${vm.show('volume') ? html`<div data-vk="h" role="slider" tabindex="0" aria-label=${t('volume')} aria-valuemin="0" aria-valuemax="100" class="au-vol">${Array.from({ length: 20 }, (_, i) => html`<i data-vseg=${i} style="left:${i * 6}px"></i>`)}</div>` : nothing}</div>
      </div>
    </div></div>`;
}

export const aura: ThemeDef = {
  id: 'aura', aliases: ['aurora'], swatch: ['#0a0f19', '#00d4ff', '#ec4899'], accent: '#00d4ff', meterBars: 120, outputStyle: 's', wide: auraWide, styles,
};
