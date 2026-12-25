import { html, nothing, type TemplateResult } from 'lit';
import { AMBER, KNOB_ALU, KNOB_DARK, MONO, knob, vu } from './ui';
import { artBox, favBtn, keepBtn, latched, outputSelect, phaseBox, pressed, spkBtn, statusHTML, themeToggle, transport, txk } from './themes/parts';
import { cassetteCompact, cassetteWindow } from './themes/cassette';
import { reelDeck } from './themes/reel';
import type { VM } from './themes/types';

// The types and the building blocks live in src/themes/. The theme list (src/themes/registry.ts) imports the templates
// from here, so the card imports it directly, not through this file.
export type { Status, ThemeId, VM } from './themes/types';
export { artBox, latched, outputSelect, phaseBox };

// ─────────────────────────── compact (all themes) ───────────────────────────
export function compact(vm: VM): TemplateResult {
  if (vm.theme === 'cassette') return cassetteCompact(vm);
  const t = vm.t, sh = vm.show, con = vm.theme === 'console', helm = vm.theme === 'helm', reel = vm.theme === 'reel', wa = vm.theme === 'winamp', vi = vm.theme === 'vinyl', au = vm.theme === 'aura';
  const btns = transport(vm);
  return html`<div class="cp ${con ? 'con' : helm ? 'helm' : reel ? 'reel' : wa ? 'wa' : vi ? 'vi' : au ? 'au' : 'str'}" data-theme=${vm.theme}>
    <div class="cp-top">
      ${reel ? html`<div class="cp-reels">${reelDeck(vm, true)}</div>` : con ? (sh('meters') ? html`<div class="cp-vu ${vm.light ? '' : 'dim'}"><div class="cp-vuw">${vm.radio ? vu(0, 0, 130, 100, 'L', vm.radio.signal, 'signal', t('signal').toLocaleUpperCase('el')) : vu(0, 0, 130, 100, 'L', t('left'))}</div><div class="cp-vuw">${vm.radio ? vu(0, 0, 130, 100, 'R', t('bitrate'), 'kbps') : vu(0, 0, 130, 100, 'R', t('right'))}</div></div>` : nothing)
        : helm ? html`<div class="cp-hblocks"><span style="background:#ff9c3a">${String(vm.sel + 1).padStart(2, '0')}</span><span style="background:#cc99ff"><b data-k="vv">—</b></span><span style="background:#99ccff">${vm.fmtShort.split(' ')[0] || ''}</span></div>`
        : vi ? html`<div class="cp-vi-disc ${vm.status === 'playing' ? 'vi-spin' : ''}"></div>`
        : au ? html`<div class="cp-au-art" style=${vm.art ? `background-image:url("${vm.art.replace(/"/g, '%22')}")` : ''}></div>`
        : sh('art') && !wa ? html`<div class="cp-art">${artBox(vm)}</div>` : nothing}
      <div class="cp-info ${con ? 'cp-vfd' : wa ? 'cp-walcd' : ''}">
        <div class="cp-status">${statusHTML(vm)}</div>
        ${txk(vm, html`<div class="cp-title ${vm.tx ? 'tx-up' : ''}">${con || helm || wa ? vm.title.toLocaleUpperCase('el') : vm.title}</div>
        <div class="cp-artist ${vm.tx ? 'tx-up' : ''}">${con ? vm.artist.toLocaleUpperCase('el') : vm.artist}</div>`)}
        ${vm.fmtLine ? html`<div class="cp-fmt">${con ? vm.fmtShort : vm.fmtLine}</div>` : vm.radio?.stream ? html`<div class="cp-fmt">${vm.radio.stream}</div>` : nothing}
        ${sh('chips') && !con ? html`<div class="cp-chips">${vm.chips.map(([c, k]) => html`<span class="chip ${k}">${c}</span>`)}</div>` : nothing}
        ${sh('seek') ? html`<div class="cp-seek" @click=${vm.seek} role="slider" data-sk tabindex=${vm.caps.seek ? 0 : -1} aria-label=${vm.t('position')} aria-valuemin="0" @keydown=${vm.seekKey}><div data-k="pfill" data-w="%" class="cp-fill"></div></div>
          <div class="cp-times"><span data-k="el">0:00</span><span data-k="rm"></span></div>` : nothing}
      </div>
    </div>
    ${phaseBox(vm)}
    ${sh('spectrum') ? html`<div class="cp-spc"><canvas data-cv="spc" data-pal=${con || reel ? 'c' : helm ? 'h' : wa ? 'w' : 's'} width="1200" height="80"></canvas></div>` : nothing}
    <div class="cp-bot">
      <div class="cp-tr">${btns.map((b) => html`<button type="button" class="tb ${b.size === 62 ? 'big' : ''} ${(b.k === 'shuffle' && vm.shuffle) || (b.k === 'repeat' && vm.repeat !== 'off') ? 'act' : ''}" aria-label=${b.label} aria-pressed=${pressed(vm, b.k) ?? nothing} @click=${() => vm.key(b.k)}>${b.ic}</button>`)}
        ${vm.caps.stop ? html`<button type="button" class="tb" aria-label=${t('stop')} @click=${() => vm.key('stop')}>■</button>` : nothing}
        ${favBtn(vm, 'tb')}${keepBtn(vm, 'tb')}
        ${vm.caps.mute ? html`<button type="button" class="tb ${vm.muted ? 'act' : ''}" aria-label=${t('mute')} @click=${() => vm.key('mute')}>${vm.muted ? '🔇' : '🔈'}</button>` : nothing}</div>
      <div class="cp-right">
        ${sh('outputs') ? html`${outputSelect(vm, con || reel ? 'c' : 's')}${spkBtn(vm, 'tb', '', false)}` : nothing}
        ${sh('volume') ? (helm ? html`<div data-vk="h" role="slider" tabindex="0" aria-label=${t('volume')} class="hm-vseg cp-hvseg">
            ${Array.from({ length: 16 }, (_, i) => html`<i data-vseg=${i} style="left:${i * 10}px;width:7px;background:${i >= 14 ? '#ff5a4a' : '#ffcc99'}"></i>`)}</div>`
          : html`<div class="cp-knob">${knob('k', 44, 44, 64, con || reel ? KNOB_ALU : KNOB_DARK, 12, t('volume'))}</div>`) : nothing}
        ${sh('volume') ? html`<div class="cp-vv"><b data-k="vv">—</b></div>` : nothing}
        ${themeToggle(vm)}
      </div>
    </div>
  </div>`;
}

// ─────────────────────────── mini (one row) ───────────────────────────
export function mini(vm: VM, open: () => void, withVolume = true): TemplateResult {
  const t = vm.t, con = vm.theme === 'console', helm = vm.theme === 'helm', reel = vm.theme === 'reel', wa = vm.theme === 'winamp', vi = vm.theme === 'vinyl', ca = vm.theme === 'cassette', au = vm.theme === 'aura';
  return html`<div class="mn ${con ? 'con' : helm ? 'helm' : reel ? 'reel' : wa ? 'wa' : vi ? 'vi' : ca ? 'ca' : au ? 'au' : 'str'}" data-theme=${vm.theme}>
    <button type="button" class="mn-open" aria-label=${vm.title} @click=${open}>
      ${reel ? html`<div class="mn-reels">${reelDeck(vm, true)}</div>` : con ? html`<div class="mn-vu ${vm.light ? '' : 'dim'}">${vm.radio ? vu(0, 0, 72, 52, 'L', vm.radio.signal, 'signal', 'SIG') : vu(0, 0, 72, 52, 'L', t('left'))}</div>` : helm ? html`<span class="mn-cap"></span>` : wa ? html`<span class="mn-wacap">⚡</span>` : vi ? html`<span class="mn-vi-disc ${vm.status === 'playing' ? 'vi-spin' : ''}"></span>` : ca ? html`<span class="mn-ca">${cassetteWindow(vm, 'cam')}</span>` : au ? html`<span class="mn-au-art" style=${vm.art ? `background-image:url("${vm.art.replace(/"/g, '%22')}")` : ''}></span>` : html`<div class="mn-art">${artBox(vm)}</div>`}
      <span class="mn-txt">${txk(vm, html`<span class="mn-title ${vm.tx ? 'tx-up' : ''}">${vm.title}</span>`)}<span class="mn-artist">${vm.phase ? vm.phaseText : vm.artist || (vm.out ? vm.outName(vm.out) : '')}</span></span>
    </button>
    ${vm.caps.play || vm.caps.pause ? html`<button type="button" class="tb big${ca ? ` lamp ${vm.status === 'playing' ? 'on' : ''}` : ''}" aria-label=${vm.status === 'playing' ? t('pause') : t('play')} @click=${() => vm.key('toggle')}>${vm.status === 'playing' ? '❚❚' : '▶'}</button>` : nothing}
    ${vm.caps.next ? html`<button type="button" class="tb${ca ? ' lamp' : ''}" aria-label=${t('next')} @click=${() => vm.key('next')}>⏭</button>` : nothing}
    ${withVolume && vm.show('volume') ? html`<button type="button" class="tb" aria-label="${t('volume')} −" @click=${() => vm.key('voldown')}>−</button><b class="mn-vv" data-k="vv">—</b><button type="button" class="tb" aria-label="${t('volume')} +" @click=${() => vm.key('volup')}>+</button>` : nothing}
  </div>`;
}

export const AM = AMBER;
export { MONO };
