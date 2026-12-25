import { html, nothing, svg, type TemplateResult } from 'lit';
import { PAPERS } from '../../mixtapes';
import { pos } from '../../ui';
import { keepBtn, latchable, latched, outputSelect, phaseBox, pressed, spkBtn, statusHTML, themeToggle, txk } from '../parts';
import type { FrameCtx, ThemeDef, TickCtx, VM } from '../types';
import { styles } from './styles';

// ─────────────────────────── the tape behind its window ───────────────────────────
/** Window geometry (the lid drawing's own units): hub centres, tape radii at an empty and a full hub. */
const HUB = { x: [150, 350] as const, y: 126, empty: 36, full: 96 };
/** Tape radii for a position (0 = all tape on the left hub, 1 = all on the right): the tape's area moves across. */
export function tapePacks(p: number): [number, number] {
  const a = HUB.empty ** 2, b = HUB.full ** 2 - a, f = Math.min(1, Math.max(0, p));
  return [Math.sqrt(a + b * (1 - f)), Math.sqrt(a + b * f)];
}
/** The gradients and the window's clip; `id` keeps two drawings on one card apart. */
const defs = (id: string) => svg`<defs>
  <linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop class="ca-d1" offset="0"></stop><stop class="ca-d2" offset=".08"></stop><stop class="ca-d3" offset=".6"></stop><stop class="ca-d4" offset="1"></stop></linearGradient>
  <linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1"><stop class="ca-e1" offset="0"></stop><stop class="ca-e2" offset=".5"></stop><stop class="ca-e3" offset="1"></stop></linearGradient>
  <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"></stop><stop offset=".42" stop-color="#fff" stop-opacity=".04"></stop><stop offset=".43" stop-color="#fff" stop-opacity="0"></stop></linearGradient>
  <radialGradient id="${id}l" r=".65"><stop offset="0" stop-color="#7a5426"></stop><stop offset=".6" stop-color="#33210f"></stop><stop offset="1" stop-color="#0c0805"></stop></radialGradient>
  <clipPath id="${id}c"><rect x="66" y="60" width="368" height="132" rx="14"></rect></clipPath></defs>`;
/** The label of a mixtape's cassette, above and below the hubs: side and name on its paper. */
const label = ({ tape: x }: VM) => {
  if (!x) return nothing;
  const [paper, band] = PAPERS[x.paper || 'cream'], name = [...x.name], cut = 27;
  return svg`<g class="ca-lbl">${[[60, 30, 86], [170, 22, 170]].map(([y, h, b]) => svg`<rect x="66" y=${y} width="368" height=${h} fill=${paper}></rect><rect x="66" y=${b} width="368" height="4" fill=${band}></rect>`)}
    ${x.side ? svg`${x.turn ? svg`<text class="was" x="80" y="81">${x.side === 'A' ? 'B' : 'A'}</text>` : nothing}<text class="is" x="80" y="81">${x.side}</text>` : nothing}
    <text class="nm" x=${x.side ? 106 : 80} y="80">${name.length > cut ? `${name.slice(0, cut).join('').trim()}…` : x.name}</text></g>`;
};
/** The window: the tape on its two hubs, lit from behind. The card sizes [data-tpk] and turns [data-hub] while it plays. */
const tapeWindow = (id: string, vm: VM) => {
  const r = tapePacks(vm.radio ? 0.5 : 0);
  return svg`<rect x="57" y="51" width="386" height="150" rx="22" fill="#08080a" stroke="url(#${id}e)" stroke-width="3"></rect>
  <g clip-path="url(#${id}c)"><rect x="66" y="60" width="368" height="132" fill="url(#${id}l)"></rect>
    <g class="ca-cass ${vm.tape?.turn ? `turn ${vm.tape.side}` : ''}">${HUB.x.map((x, i) => svg`<circle data-tpk=${i} cx=${x} cy=${HUB.y} r=${r[i].toFixed(1)} fill="#3d2113" stroke="#8a5534" stroke-width="2"></circle>`)}
    ${HUB.x.map((x, i) => svg`<g data-hub=${i}><circle cx=${x} cy=${HUB.y} r="31" fill="#dcd6c7"></circle><circle cx=${x} cy=${HUB.y} r="21" fill="#0b0b0c"></circle>
      ${[0, 60, 120, 180, 240, 300].map((a) => svg`<rect x=${x - 3} y="104" width="6" height="11" fill="#dcd6c7" transform="rotate(${a} ${x} ${HUB.y})"></rect>`)}
      <circle cx=${x} cy=${HUB.y} r="7" fill="#74777d"></circle></g>`)}${label(vm)}</g>
    <rect x="66" y="60" width="368" height="132" fill="url(#${id}g)"></rect></g>`;
};
/** Only the window (tablet and phone). */
export const cassetteWindow = (vm: VM, id: string): TemplateResult => html`<svg class="ca-win" aria-hidden="true" viewBox="54 48 392 156">${defs(id)}${tapeWindow(id, vm)}</svg>`;
/** The whole lid: bevelled plate, window, tape marks, and the heads in their housing (full-width layout). */
const cassetteLid = (vm: VM): TemplateResult => html`<svg class="ca-lid" aria-hidden="true" style="${pos(36, 58, 500, 346)}" viewBox="0 0 500 346">${defs('cal')}
  <rect class="ca-well" x="1" y="1" width="498" height="344" rx="10" stroke-width="2"></rect>
  <path d="M24 10H476L490 24V322L476 336H24L10 322V24Z" fill="url(#cald)" stroke="url(#cale)" stroke-width="2.5"></path>
  <path class="ca-plate" d="M40 38H460V214L404 250H96L40 214Z" stroke-width="1.5"></path>
  ${tapeWindow('cal', vm)}
  ${Array.from({ length: 11 }, (_, i) => svg`<rect class="ca-mark" x=${149 + i * 20} y="212" width="2" height=${i % 5 ? 7 : 12}></rect>`)}
  <path d="M110 326L136 256H364L390 326Z" fill="url(#cald)" stroke="url(#cale)" stroke-width="2.5"></path>
  <path class="ca-bay" d="M150 312L166 272H334L350 312Z"></path>
  ${[185, 232, 279].map((x) => svg`<rect x=${x} y="282" width="36" height="20" rx="3" fill="#8b8e95" stroke="#111"></rect><path d="M${x + 18} 284v16" stroke="#2c2e32" stroke-width="2"></path>`)}
</svg>`;

// ─────────────────────────── controls ───────────────────────────
const ICON: Record<string, string> = {
  prev: 'M22 1L10 9l12 8ZM12 1L0 9l12 8Z', play: 'M7 0L21 9 7 18Z', pause: 'M6 0h5v18H6ZM15 0h5v18h-5Z', stop: 'M5 1h16v16H5Z', next: 'M4 1l12 8L4 17ZM14 1l12 8-12 8Z',
  mute: 'M1 6h5l7-6v18l-7-6H1ZM16.4 5L18 3.4 21 6.4 24 3.4 25.6 5 22.6 8l3 3L24 12.6 21 9.6 18 12.6 16.4 11 19.4 8Z', eject: 'M3 11h20L13 1ZM3 14h20v3H3Z',
};
const icon = (k: string) => html`<svg aria-hidden="true" viewBox="0 0 26 18"><path d=${ICON[k]}></path></svg>`;
/** A key with a lamp at the top and a bar at the bottom: lit while it is on, or pressed (styles.ts). */
const key = (vm: VM, k: 'prev' | 'play' | 'pause' | 'stop' | 'next' | 'mute', on: boolean) => html`<button type="button" class="ca-key ${k} ${on ? 'on' : ''}" aria-label=${vm.t(k)}
  aria-pressed=${latchable(k) || k === 'mute' ? String(on) : nothing} @click=${() => { vm.buzz(); vm.key(k === 'pause' && on ? 'play' : k); }}>${icon(k)}</button>`;
/** The transport keys the player supports. */
const keys = (vm: VM) => {
  const c = vm.caps, on = latched(vm);
  return (['prev', 'play', 'pause', 'stop', 'next'] as const).filter((k) => c[k]).map((k) => key(vm, k, on(k)));
};
/** A mixtape's sides, the one playing lit, and Flip. */
const sides = (vm: VM) => {
  const x = vm.tape;
  if (!x?.side) return nothing;
  return html`<div class="ca-sides">${(x.both ? ['A', 'B'] : ['A']).map((s) => html`<span class="ca-side-l ${s === x.side ? 'on' : ''}">${vm.t('side', { side: s })}</span>`)}
    ${x.flip ? html`<button type="button" class="ca-btn ca-flip" aria-label=${vm.t('flip_tape')} title=${vm.t('flip_tape')} @click=${() => { vm.buzz(); x.flip!(); }}>⟲ ${vm.t('flip')}</button>` : nothing}</div>`;
};
const muteKey = (vm: VM) => vm.caps.mute ? key(vm, 'mute', vm.muted) : nothing;
/** The volume: a vertical slider (`data-vk="v"`: the card moves it as far as the pointer). */
const fader = (vm: VM) => html`<div class="ca-vol"><div class="ca-fad" data-vk="v" role="slider" tabindex="0" aria-orientation="vertical" aria-label=${vm.t('volume')} aria-valuemin="0" aria-valuemax="100">
  <i class="ca-slot"></i><i class="ca-cap"></i></div><b class="ca-vv" data-k="vv">—</b></div>`;
/** Where the scale's marks stand on the bars: 0 is where the VU Console's needle shows 0 VU. */
const DB = [10, 5, 0, -5, -10, -20, -30].map((v) => [v, (v + 35.6) / 50] as const);
/** Two level bars; for live radio signal and bit rate, like the needles of the other decks. The card sets [data-lvl]. */
const levels = (vm: VM, scale: boolean) => html`<div class="ca-lev ${vm.radio ? 'radio' : ''}" aria-hidden="true">
  <div class="ca-bar"><i data-lvl="L"></i></div>
  ${scale ? html`<div class="ca-db">${vm.radio ? nothing : DB.map(([v, f]) => html`<span class=${v > 0 ? 'hot' : ''} style="bottom:${(f * 100).toFixed(1)}%">${v > 0 ? `+${v}` : v}</span>`)}</div>` : nothing}
  <div class="ca-bar"><i data-lvl="R"></i></div>
  ${scale ? html`<span class="ca-ch">${vm.radio ? vm.t('signal') : 'L'}</span><span class="ca-ch r">${vm.radio ? 'kbps' : 'R'}</span>` : nothing}</div>`;
const seekBar = (vm: VM) => html`<div class="ca-seek" @click=${vm.seek} role="slider" data-sk tabindex=${vm.caps.seek ? 0 : -1} aria-label=${vm.t('position')} aria-valuemin="0" @keydown=${vm.seekKey}><i data-k="pfill" data-w="%"></i></div>
  <div class="ca-times"><span data-k="el">0:00</span><span data-k="rm"></span></div>`;
const song = (vm: VM, album: boolean) => txk(vm, html`<div class="ca-title ${vm.tx ? 'tx-up' : ''}">${vm.title}</div>
  <div class="ca-artist ${vm.tx ? 'tx-up' : ''}">${[vm.artist, album && vm.album].filter(Boolean).join(' · ')}</div>`);

// ─────────────────────────── full width ───────────────────────────
export function cassetteWide(vm: VM): TemplateResult {
  const sh = vm.show;
  return html`
    <div class="ca-face" style="${pos(6, 6, 1188, 448)}"></div>
    <div class="ca-status" style="${pos(40, 26, 800)}">${statusHTML(vm)}</div>
    <div style="position:absolute;right:32px;top:20px;z-index:3">${themeToggle(vm)}</div>
    ${cassetteLid(vm)}
    ${vm.hasLibrary ? html`<button type="button" class="ca-eject" style="${pos(452, 354, 56, 28)}" aria-label=${vm.t('library')} title=${vm.t('library')} @click=${() => { vm.buzz(); vm.toggleLibrary(); }}>${icon('eject')}</button>` : nothing}
    ${phaseBox(vm, pos(56, 304, 460, 84))}
    ${sh('meters') ? html`<div class="ca-box" style="${pos(562, 58, 134, 346)}">${levels(vm, true)}</div>` : nothing}
    <strong class="ca-counter" data-k="cactr" aria-hidden="true" style="${pos(724, 58)}">0000</strong>
    <div class="ca-fmt" style="${pos(842, 70, 226)}">${vm.radio?.stream || vm.fmtShort}</div>
    <div style="${pos(724, 114, 344)}">${song(vm, true)}</div>
    ${sh('seek') ? html`<div style="${pos(724, 190, 344)}">${seekBar(vm)}</div>` : nothing}
    <div class="ca-keys" style="${pos(724, vm.tape?.side ? 240 : 250, 344, 62)}">${keys(vm)}</div>
    ${vm.tape?.side ? html`<div style="${pos(724, 309, 344, 34)}">${sides(vm)}</div>` : nothing}
    ${sh('outputs') || vm.song ? html`<div class="ca-out" style="${pos(724, 350, 344, 44)}">${sh('outputs') ? html`${outputSelect(vm, 'c')}${spkBtn(vm, 'ca-btn')}` : nothing}${keepBtn(vm, 'ca-btn')}</div>` : nothing}
    ${sh('volume') ? html`<div class="ca-box" style="${pos(1092, 58, 76, 272)}">${fader(vm)}</div>` : nothing}
    <div class="ca-keys" style="${pos(1092, 340, 76, 62)}">${muteKey(vm)}</div>`;
}

// ─────────────────────────── tablet, and the phone's full player ───────────────────────────
export function cassetteCompact(vm: VM): TemplateResult {
  const t = vm.t, sh = vm.show, c = vm.caps;
  const small = ([['shuffle', '⇄', t('shuffle')], ['rew', `↺${vm.skip.back}`, `${t('back')} ${vm.skip.back}s`], ['ff', `${vm.skip.forward}↻`, `${t('forward')} ${vm.skip.forward}s`], ['repeat', '⟳', t('repeat')]] as const)
    .filter(([k]) => (k === 'shuffle' ? c.shuffle : k === 'repeat' ? c.repeat : c.seek));
  return html`<div class="cp ca" data-theme=${vm.theme}>
    <div class="ca-main">
      <div class="ca-cols">
        <div class="ca-left"><div class="ca-deck">${cassetteWindow(vm, 'cac')}${sh('meters') ? html`<div class="ca-box">${levels(vm, false)}</div>` : nothing}</div>
          <div class="cp-status ca-status">${statusHTML(vm)}</div>${song(vm, false)}</div>
        <div class="ca-right"><div class="ca-row"><span class="ca-fmt">${vm.radio?.stream || vm.fmtShort}</span>${themeToggle(vm)}</div>
          ${sh('outputs') ? html`<div class="ca-out">${outputSelect(vm, 'c')}${spkBtn(vm, 'ca-btn', '', false)}</div>` : nothing}
          ${sh('chips') ? html`<div class="cp-chips">${vm.chips.map(([x, k]) => html`<span class="chip ${k}">${x}</span>`)}</div>` : nothing}
          ${sh('seek') ? seekBar(vm) : nothing}</div>
      </div>
      ${phaseBox(vm)}
      <div class="ca-keys">${keys(vm)}${muteKey(vm)}</div>
      ${sides(vm)}
      ${small.length || vm.fav || vm.song ? html`<div class="ca-keys sm">${small.map(([k, ic, l]) => html`<button type="button" class="ca-key ${pressed(vm, k) === 'true' ? 'on' : ''}" aria-label=${l} aria-pressed=${pressed(vm, k) ?? nothing} @click=${() => vm.key(k)}>${ic}</button>`)}
        ${vm.fav ? html`<button type="button" class="ca-key ${vm.faved ? 'on' : ''}" aria-pressed=${vm.faved} title=${t(vm.faved ? 'in_favourites' : 'add_favourite')} aria-label=${t(vm.faved ? 'in_favourites' : 'add_favourite')} @click=${() => vm.key('fav')}>${vm.faved ? '♥' : '♡'}</button>` : nothing}${keepBtn(vm, 'ca-key')}</div>` : nothing}
    </div>
    ${sh('volume') ? html`<div class="ca-box ca-side">${fader(vm)}</div>` : nothing}
  </div>`;
}

/** The four-digit tape counter, and the tape moving from the left hub to the right one. */
function cassetteFrame({ root, p, secs, tape, state }: FrameCtx) {
  const ctr = String(Math.floor(Math.max(0, secs)) % 10000).padStart(4, '0');
  root.querySelectorAll<HTMLElement>('[data-k="cactr"]').forEach((e) => { if (e.textContent !== ctr) e.textContent = ctr; });
  const r: [number, number] = state.packs = tapePacks(tape ? (tape.at + secs) / tape.len : p);
  root.querySelectorAll<SVGCircleElement>('[data-tpk]').forEach((e) => e.setAttribute('r', r[+e.dataset.tpk!].toFixed(1)));
}
/** The hubs turn anticlockwise while playing (the tape runs from left to right); the one with less tape turns faster. */
function cassetteTick({ root, moving, state }: TickCtx) {
  const packs: [number, number] = state.packs || tapePacks(0), ang: number[] = (state.hubs ||= [0, 0]);
  // a slow device takes smaller steps: a big one would be seen as a turn the other way
  const now = performance.now(), dt = state.hubT ? Math.min(0.08, (now - state.hubT) / 1000) : 0;
  state.hubT = now;
  if (!moving || !dt) return;
  const v = 95; // tape speed in lid units a second
  packs.forEach((r, i) => { ang[i] = (ang[i] - (v / r) * dt * 57.3) % 360; });
  root.querySelectorAll<SVGGElement>('[data-hub]').forEach((g) => { const i = +g.dataset.hub!; g.setAttribute('transform', `rotate(${ang[i].toFixed(1)} ${HUB.x[i]} ${HUB.y})`); });
}

export const cassette: ThemeDef = {
  id: 'cassette', meterBars: 120, outputStyle: 'c', wide: cassetteWide, frame: cassetteFrame, tick: cassetteTick, styles,
};
