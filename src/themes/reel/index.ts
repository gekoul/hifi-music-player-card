import { html, nothing, svg, type TemplateResult } from 'lit';
import { KNOB_ALU, knob, pos, vu } from '../../ui';
import { latchable, latched, outputSelect, phaseBox, spkBtn, statusHTML, themeToggle, txk, KEEP_IC, rowKeyName } from '../parts';
import type { FrameCtx, ThemeDef, TickCtx, VM } from '../types';
import { libStyles, styles } from './styles';

// ─────────────────────────── Reel, wide ───────────────────────────
/** Deck geometry (the deck drawing's own units): reel centres, flange radius, hub, the tape guides. */
export const REEL = { L: [150, 140] as const, R: [430, 140] as const, flange: 112, hub: 34, full: 104, gL: [108, 300] as const, gR: [472, 300] as const };
/**
 * Tape pack radii for a position (0 = all tape on the left reel, 1 = all on the right): the tape's area moves
 * from one reel to the other, so the radii follow the square root. Live radio sits half way.
 */
export function reelPacks(p: number): [number, number] {
  const a = REEL.hub ** 2, b = REEL.full ** 2 - a, f = Math.min(1, Math.max(0, p));
  return [Math.sqrt(a + b * (1 - f)), Math.sqrt(a + b * f)];
}
/** Where the tape leaves a pack of radius r on its way to guide g: the tangent on the outer side. */
export function reelTangent(c: readonly [number, number], r: number, g: readonly [number, number], outer: -1 | 1): [number, number] {
  const dx = g[0] - c[0], dy = g[1] - c[1], d = Math.hypot(dx, dy), th = Math.atan2(dy, dx), al = Math.acos(Math.min(1, r / d));
  const cands = [th + al, th - al].map((a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)] as [number, number]);
  return cands.sort((u, v) => (u[0] - v[0]) * outer)[1];
}
const flangePath = (cx: number, cy: number) => {
  const R = REEL.flange, P = (r: number, a: number) => `${(cx + r * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(cy + r * Math.sin(a * Math.PI / 180)).toFixed(1)}`;
  let d = `M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z`;
  for (const a of [-90, 30, 150]) {
    const a0 = a - 34, a1 = a + 34, r1 = 44, r2 = 98;
    d += `M${P(r2, a0)}A${r2} ${r2} 0 0 1 ${P(r2, a1)}L${P(r1, a1 - 8)}A${r1} ${r1} 0 0 0 ${P(r1, a0 + 8)}Z`;
  }
  return d;
};
/**
 * Two metal reels with their tape packs, the tape path over the guides, the head block and the capstan.
 * The card turns [data-reel] and sizes [data-pack] / [data-tape] while it plays. `small`: no labels (compact, mini).
 */
export function reelDeck(vm: VM, small = false): TemplateResult {
  const [pl, pr] = reelPacks(vm.radio ? 0.5 : 0);
  const reel = (side: 'L' | 'R', c: readonly [number, number], r: number) => svg`
    <circle data-pack=${side} cx=${c[0]} cy=${c[1]} r=${r.toFixed(1)} fill="#4a2e1a"></circle>
    <circle cx=${c[0]} cy=${c[1]} r=${REEL.full} fill="none" stroke="rgba(0,0,0,.25)" stroke-width="0"></circle>
    <g data-reel=${side} data-c="${c[0]} ${c[1]}">
      <path d=${flangePath(c[0], c[1])} fill="url(#rlm)" fill-rule="evenodd" stroke="#6f747b" stroke-width="1"></path>
      <circle cx=${c[0]} cy=${c[1]} r=${REEL.flange - 4} fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"></circle>
      <circle cx=${c[0]} cy=${c[1]} r="30" fill="#2a2c30" stroke="#8d9299" stroke-width="2"></circle>
      ${[0, 120, 240].map((a) => svg`<rect x=${c[0] - 4} y=${c[1] - 26} width="8" height="12" rx="2" fill="#c3c7cc" transform="rotate(${a} ${c[0]} ${c[1]})"></rect>`)}
      <circle cx=${c[0]} cy=${c[1]} r="9" fill="#0d0e10"></circle>
    </g>`;
  const tl = reelTangent(REEL.L, pl, REEL.gL, -1), tr = reelTangent(REEL.R, pr, REEL.gR, 1);
  return html`<svg class="rdeck" aria-hidden="true" viewBox=${small ? '34 26 512 306' : '0 0 580 350'} preserveAspectRatio="xMidYMid meet">
    <defs><radialGradient id="rlm" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#eef0f2"></stop><stop offset=".55" stop-color="#c3c7cc"></stop><stop offset="1" stop-color="#8a9097"></stop></radialGradient>
      <linearGradient id="rhd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a9097"></stop><stop offset=".5" stop-color="#f1f3f5"></stop><stop offset="1" stop-color="#7c8188"></stop></linearGradient></defs>
    <rect x="190" y="262" width="200" height="78" rx="8" fill="#0f1012" stroke="#2c2e32"></rect>
    <line data-tape="L" x1=${tl[0].toFixed(1)} y1=${tl[1].toFixed(1)} x2=${REEL.gL[0]} y2=${REEL.gL[1]} stroke="#3a2414" stroke-width="2.5"></line>
    <line data-tape="R" x1=${tr[0].toFixed(1)} y1=${tr[1].toFixed(1)} x2=${REEL.gR[0]} y2=${REEL.gR[1]} stroke="#3a2414" stroke-width="2.5"></line>
    <path d="M${REEL.gL[0]} ${REEL.gL[1]} A10 10 0 0 0 ${REEL.gL[0] + 10} 310 L${REEL.gR[0] - 10} 310 A10 10 0 0 0 ${REEL.gR[0]} ${REEL.gR[1]}" fill="none" stroke="#3a2414" stroke-width="2.5"></path>
    ${[REEL.gL, REEL.gR].map((g, i) => svg`<circle cx=${g[0] + (i ? -10 : 10)} cy=${g[1]} r="10" fill="url(#rhd)" stroke="#55595f"></circle><circle cx=${g[0] + (i ? -10 : 10)} cy=${g[1]} r="3" fill="#2a2c30"></circle>`)}
    ${[['ERASE', 222], ['REC', 270], ['PLAY', 318]].map(([n, x]) => svg`<rect x=${+x} y="286" width="38" height="22" rx="4" fill="url(#rhd)" stroke="#55595f"></rect>
      ${small ? nothing : svg`<text x=${+x + 19} y="330" text-anchor="middle" font-family="'Archivo Narrow','Arial Narrow',sans-serif" font-size="9" font-weight="700" letter-spacing="1.5" fill="#8d9299">${n}</text>`}`)}
    <circle cx="372" cy="306" r="3.5" fill="#d7dade"></circle><circle cx="372" cy="322" r="11" fill="#151618" stroke="#2c2e32"></circle>
    ${reel('L', REEL.L, pl)}${reel('R', REEL.R, pr)}
  </svg>`;
}

export function reelWide(vm: VM): TemplateResult {
  const t = vm.t, sh = vm.show, c = vm.caps, R = vm.radio;
  const keys: [string, string, string][] = [];
  if (c.seek) keys.push(['rew', '◀◀', `${vm.skip.back}s`]);
  if (c.prev) keys.push(['prev', '⏮', t('prev')]);
  if (c.play) keys.push(['play', '▶', t('play')]);
  if (c.pause) keys.push(['pause', '❚❚', t('pause')]);
  if (c.stop) keys.push(['stop', '■', t('stop')]);
  if (c.next) keys.push(['next', '⏭', t('next')]);
  if (c.seek) keys.push(['ff', '▶▶', `${vm.skip.forward}s`]);
  if (vm.fav) keys.push(['fav', vm.faved ? '♥' : '♡', t('fav_short')]);
  if (vm.song) keys.push(['keep', KEEP_IC(vm), t('keep_short')]);
  const kw = keys.length ? Math.min(80, (548 - (keys.length - 1) * 6) / keys.length) : 0;
  const on = latched(vm);
  const sw: [string, string, boolean][] = [];
  if (c.shuffle) sw.push(['shuffle', t('shuffle'), vm.shuffle]);
  if (c.repeat) sw.push(['repeat', t('repeat'), vm.repeat !== 'off']);
  if (c.mute) sw.push(['mute', t('mute'), vm.muted]);
  if (sh('meters')) sw.push(['light', t('meter_light'), vm.light]);
  const meters = sh('meters');
  const fmt = R ? R.stream : vm.fmtShort || vm.short;
  return html`
  <div class="panel" style="${pos(10, 10, 1180, 440)}border-radius:14px"></div>
  ${[[24, 24], [1168, 24], [24, 428], [1168, 428]].map(([x, y]) => html`<i class="r-screw" style="${pos(x - 5, y - 5, 10, 10)}"></i>`)}
  <div style="position:absolute;right:40px;top:24px;z-index:3">${themeToggle(vm)}</div>
  ${vm.brand ? html`<div class="c-brand" style="${pos(44, 22)}font-size:12px">${vm.brand}</div>` : nothing}
  <div style="${pos(30, 22, 580, 350)}">${reelDeck(vm)}</div>
  ${keys.map(([k, ic, l], i) => html`<button type="button" class="ck rk mech ${on(k) ? 'on' : ''}" style="${pos(44 + i * (kw + 6), 376, kw, 50)}" aria-pressed=${latchable(k) ? String(on(k)) : nothing} aria-label=${rowKeyName(vm, k, l)} @click=${() => { vm.buzz(); vm.key(k); }}><span>${ic}</span><span>${l.toLocaleUpperCase('el')}</span></button>`)}
  <div style="${pos(624, 28, 1, 404)}background:linear-gradient(180deg,transparent,rgba(255,255,255,.12),transparent)"></div>
  ${txk(vm, html`<div class="r-tape ${vm.tx ? 'tx-stick' : ''}" style="${pos(644, 34, 380, 70)}">
    <div class="r-title">${vm.title}</div>
    <div class="r-artist">${[vm.artist, vm.album].filter(Boolean).join(' · ')}</div>
  </div>
  ${vm.tx ? html`<div class="r-tape tx-peel" aria-hidden="true" style="${pos(644, 34, 380, 70)}">
    <div class="r-title">${vm.tx.title}</div>
    <div class="r-artist">${[vm.tx.artist, vm.tx.album].filter(Boolean).join(' · ')}</div>
  </div>` : nothing}`)}
  <div class="r-stat" style="${pos(644, 116, 520)}">${statusHTML(vm)}</div>
  <div class="r-ctr" data-k="ctr" aria-hidden="true" style="${pos(644, 136, 112, 38)}"><i>0</i><i>0</i><i>0</i><i>0</i></div>
  <div class="r-time" data-k="cel" style="${pos(772, 136)}">0:00</div>
  <div class="r-rem" data-k="crm" style="${pos(772, 166, 220)}"></div>
  ${fmt ? html`<div class="r-fmt" style="${pos(940, 150, 226)}">${fmt}</div>` : nothing}
  ${sh('seek') ? html`<div style="${pos(644, 186, 522, 14)}cursor:${c.seek ? 'pointer' : 'default'}" @click=${vm.seek} role="slider" data-sk tabindex=${c.seek ? 0 : -1} aria-label=${t('position')} aria-valuemin="0" @keydown=${vm.seekKey}>
    <div style="${pos(0, 5, 522, 4)}border-radius:2px;background:rgba(0,0,0,.55);box-shadow:inset 0 1px 1px #000,0 1px 0 rgba(255,255,255,.08)">
      <div data-k="cfill" data-w="522" style="${pos(0, 0, 0, 4)}border-radius:2px;background:var(--acc)"></div></div></div>` : nothing}
  <div class="${vm.light ? '' : 'dim'}">${meters ? (R ? html`${vu(644, 212, 172, 124, 'L', R.signal, 'signal', t('signal').toLocaleUpperCase('el'))}${vu(830, 212, 172, 124, 'R', t('bitrate'), 'kbps')}`
    : html`${vu(644, 212, 172, 124, 'L', t('left'))}${vu(830, 212, 172, 124, 'R', t('right'))}`) : nothing}</div>
  ${phaseBox(vm, pos(644, 212, 358, 124))}
  ${sh('volume') ? html`${knob('r', 1090, 268, 88, KNOB_ALU, 12, t('volume'))}
    <div class="c-lab" style="${pos(1020, 328, 140)}text-align:center;font-size:9px;letter-spacing:.24em">${t('volume').toLocaleUpperCase('el')} <b class="cvv" data-k="vv" style="color:#d9b45a">—</b></div>` : nothing}
  ${sh('outputs') ? html`${outputSelect(vm, 'c', pos(644, 352, 330, 30))}${spkBtn(vm, 'tb pill', pos(988, 357, 110, 20))}` : nothing}
  ${sh('switches') ? sw.map(([k, l, v], i) => html`<button type="button" class="tg ${v ? 'on' : ''}" aria-pressed=${v} style="${pos(644 + i * 130, 404)}" @click=${() => vm.key(k)}><span class="sw"><i></i></span><span class="tl">${l.toLocaleUpperCase('el')}</span></button>`) : nothing}
`;
}


/** Reel: the tape counter (seconds played, or on air) and the tape packs moving from the left reel to the right. */
function reelFrame({ root, p, secs, state }: FrameCtx) {
  const ctr = String(Math.floor(Math.max(0, secs)) % 10000).padStart(4, '0');
  root.querySelectorAll<HTMLElement>('[data-k="ctr"]').forEach((e) => e.querySelectorAll('i').forEach((d, i) => { if (d.textContent !== ctr[i]) d.textContent = ctr[i]; }));
  const [l, r] = reelPacks(p);
  state.packs = [l, r];
  root.querySelectorAll<SVGCircleElement>('[data-pack]').forEach((e) => e.setAttribute('r', (e.dataset.pack === 'L' ? l : r).toFixed(1)));
  const tl = reelTangent(REEL.L, l, REEL.gL, -1), tr = reelTangent(REEL.R, r, REEL.gR, 1);
  root.querySelectorAll<SVGLineElement>('[data-tape]').forEach((e) => { const q = e.dataset.tape === 'L' ? tl : tr; e.setAttribute('x1', q[0].toFixed(1)); e.setAttribute('y1', q[1].toFixed(1)); });
}
/**
 * Reel: both reels turn anticlockwise while playing, so the tape runs from the left reel onto the right one (it hangs
 * on their outer sides); the one with less tape on it turns faster (the tape moves at one speed).
 */
function reelTick({ root, moving, state }: TickCtx) {
  const ang = (state.ang ||= { L: 0, R: 0, t: 0 }), packs: [number, number] = state.packs || [REEL.full, REEL.hub];
  // a slow device takes smaller steps: a big one would be seen as a turn the other way
  const now = performance.now(), dt = ang.t ? Math.min(0.08, (now - ang.t) / 1000) : 0;
  ang.t = now;
  if (!moving || !dt) return;
  const v = 260; // tape speed in deck units a second
  ang.L -= (v / packs[0]) * dt * 57.3; ang.R -= (v / packs[1]) * dt * 57.3;
  root.querySelectorAll<SVGGElement>('[data-reel]').forEach((g) => {
    g.setAttribute('transform', `rotate(${(ang[g.dataset.reel as 'L' | 'R'] % 360).toFixed(1)} ${g.dataset.c})`);
  });
}

export const reel: ThemeDef = {
  id: 'reel', meterBars: 180, needles: true, outputStyle: 'c', wide: reelWide, frame: reelFrame, tick: reelTick, styles, libStyles,
};
