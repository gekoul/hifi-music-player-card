import type { Phase } from './connect';
import { html, nothing, svg, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import type { Caps } from './features';
import type { Localize } from './localize';
import type { Output } from './types';
import type { AudioFormat } from './quality';
import { AMBER, BRUSH, GLASS, HERO, KNOB_ALU, KNOB_DARK, MONO, VFD, WELL, WOOD, knob, pos, vu } from './ui';

export type Status = 'playing' | 'paused' | 'idle' | 'unavailable';
/** Select `aura` in card configuration. Renderers also recognize the internal spelling `aurora`.
 * `THEMES` is the list of IDs accepted by the theme configuration and shown in the menu.
 */
export type ThemeId = 'streamer' | 'console' | 'helm' | 'reel' | 'winamp' | 'vinyl' | 'cassette' | 'aura' | 'aurora';
/** Every theme, in menu order, with the colours its menu swatch shows. */
export const THEMES: { id: ThemeId; swatch: string[] }[] = [
  { id: 'streamer', swatch: ['#0c0d0f', '#3ee6c4', '#f4f6f8'] },
  { id: 'console', swatch: ['#6e4024', '#c6cad0', '#ffb347'] },
  { id: 'helm', swatch: ['#ff9c3a', '#cc99ff', '#99ccff'] },
  { id: 'reel', swatch: ['#c3c7cc', '#4a2e1a', '#efe6c8'] },
  { id: 'winamp', swatch: ['#232333', '#00e200', '#18305a'] },
  { id: 'vinyl', swatch: ['#18191c', '#f59e0b', '#d1d5db'] },
  { id: 'cassette', swatch: ['#2b2d31', '#ff6b35', '#f3ead2'] },
  { id: 'aura', swatch: ['#0a0f19', '#00d4ff', '#ec4899'] },
];

export interface VM {
  t: Localize;
  outputs: Output[];
  out?: Output;
  sel: number;
  status: Status;
  title: string;
  artist: string;
  album: string;
  art: string;
  placeholder?: string;
  chips: [string, string][];
  short: string;          // console chip (app name or LIVE)
  fmtLine: string;        // FLAC · 24-bit / 96 kHz · 4.6 Mbps
  fmtShort: string;       // FLAC 24/96 4608K
  fmt?: AudioFormat;
  /** radio mode: a live stream with no real levels; the meters show stream information */
  radio?: { station: string; song: string; preset: number; stream: string; signal: string };
  caps: Caps;
  shuffle: boolean;
  repeat: string;
  muted: boolean;
  light: boolean;
  brand: string;
  model: string;
  show: (k: string) => boolean;
  themeSwitch: boolean;
  theme: ThemeId;
  themes: ThemeId[];
  menuOpen: boolean;
  toggleMenu: () => void;
  toggleLibrary: () => void;
  hasLibrary: boolean;
  setVol: (f: number) => void;
  fmtBadges: string[];
  skip: { back: number; forward: number };
  srcLine: string;
  /** the selected player has Music Assistant's favourite button; `faved`: pressed for this track */
  fav: boolean;
  faved: boolean;
  /** a stream between "play" and sound, or one that failed: see connect.ts */
  phase?: Phase;
  phaseText: string;
  phaseShort: string;
  phaseRetry?: () => void;
  phaseOther?: () => void;
  /** a speaker to play on instead (failures in this browser) */
  phasePlayOn?: { name: string; go: () => void };
  phaseDismiss?: () => void;
  /** the Speakers panel can do something for the selected output */
  speakers: boolean;
  openSpeakers: () => void;
  key: (k: string) => void;
  /** a short vibration for a key press (phones that support it; off with `haptics: false`) */
  buzz: () => void;
  /** the track that was showing until a moment ago: set for about a second after the track changes, for the change animation */
  tx?: { id: number; title: string; artist: string; album: string; art: string };
  pick: (i: number) => void;
  setTheme: (t: ThemeId) => void;
  seek: (e: MouseEvent) => void;
  seekKey: (e: KeyboardEvent) => void;
  nextOutput: () => void;
  outName: (o: Output) => string;
}

/** A line that scrolls when it is longer than `max` characters (the radio's song title on the Console display). */
const marquee = (txt: string, style: string, max: number) => txt.length > max
  ? html`<div class="vfd mq-w" style="${style}font-size:22px;letter-spacing:.1em"><span class="mq" style="--d:${Math.round(txt.length * 0.45)}s">${txt}&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;${txt}&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;</span></div>`
  : html`<div class="vfd" style="${style}font-size:22px;letter-spacing:.1em">${txt}</div>`;

const statusHTML = (vm: VM) => {
  const s = vm.status, t = vm.t, ph = vm.phase;
  const lab = ph ? html`<span class="phs ${ph.kind}">${ph.kind === 'failed' ? '✕' : '◌'} ${vm.phaseShort}</span>` : s === 'playing' ? html`<span style="color:var(--acc)">● ${t('playing').toLocaleUpperCase('el')}</span>`
    : s === 'paused' ? html`<span style="color:#ffd166">❚❚ ${t('paused').toLocaleUpperCase('el')}</span>`
      : s === 'unavailable' ? html`<span style="color:#ff6b6b">● ${t('offline').toLocaleUpperCase('el')}</span>`
        : html`■ ${t('stopped').toLocaleUpperCase('el')}`;
  return html`${lab}&nbsp;&nbsp;·&nbsp;&nbsp;${(vm.out ? vm.outName(vm.out) : '—').toLocaleUpperCase('el')}`;
};

/**
 * Between "play" and sound: what the stream is doing (pulsing dots, a seconds counter, a moving bar);
 * after a failure: why, with Try again / Other stream / Play on … . Shown where the spectrum is.
 */
export const phaseBox = (vm: VM, style = '') => {
  const p = vm.phase, t = vm.t;
  if (!p) return nothing;
  if (p.kind === 'failed') return html`<div class="phb fail" role="alert" style=${style}>
    <div class="phm">${vm.phaseText}</div>
    <div class="phbt">
      ${vm.phaseRetry ? html`<button type="button" @click=${vm.phaseRetry}>${t('retry')}</button>` : nothing}
      ${vm.phaseOther && p.more ? html`<button type="button" @click=${vm.phaseOther}>${t('other_stream')}</button>` : nothing}
      ${vm.phasePlayOn ? html`<button type="button" @click=${vm.phasePlayOn.go}>${t('play_on_x', { output: vm.phasePlayOn.name })}</button>` : nothing}
      ${vm.phaseDismiss ? html`<button type="button" class="phx" aria-label=${t('close')} @click=${vm.phaseDismiss}>✕</button>` : nothing}
    </div></div>`;
  return html`<div class="phb wait ${p.kind}" role="status" style=${style}>
    <span class="phd" aria-hidden="true"><i></i><i></i><i></i></span><span class="phm" data-k="ph" .textContent=${vm.phaseText}></span>
    <span class="phbar" aria-hidden="true"><i></i></span></div>`;
};

/** Theme button (current theme name) that opens a menu of all offered themes with colour swatches. */
const themeToggle = (vm: VM, _dark?: string) => vm.themeSwitch && vm.themes.length > 1 ? html`<div class="tmenu ${vm.theme}">
  <button type="button" class="tbtn" aria-haspopup="menu" aria-expanded=${vm.menuOpen} aria-label="${vm.t('theme')}: ${vm.t(vm.theme)}"
    @click=${(e: Event) => { e.stopPropagation(); vm.toggleMenu(); }}>${vm.t(vm.theme).toLocaleUpperCase('el')} ▾</button>
  ${vm.menuOpen ? html`<div class="tlist" role="menu" @keydown=${(e: KeyboardEvent) => {
    const items = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=menuitemradio]')];
    const i = items.indexOf(e.target as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus(); }
    if (e.key === 'Escape' || e.key === 'Tab') vm.toggleMenu();
  }}>
    ${THEMES.filter((x) => vm.themes.includes(x.id)).map((x) => html`<button type="button" role="menuitemradio" aria-checked=${vm.theme === x.id}
      class=${vm.theme === x.id ? 'on' : ''} @click=${(e: Event) => { e.stopPropagation(); vm.setTheme(x.id); vm.toggleMenu(); }}>
      <span class="sw3">${x.swatch.map((c) => html`<i style="background:${c}"></i>`)}</span>${vm.t(x.id)}${vm.theme === x.id ? html`<span class="ck" aria-hidden="true"></span>` : nothing}</button>`)}
  </div>` : nothing}
</div>` : nothing;

export const outputSelect = (vm: VM, cls: string, style = '') => html`<select class="osel ${cls}" style=${style} aria-label=${vm.t('output')} @change=${(e: Event) => vm.pick(+(e.target as HTMLSelectElement).value)}>
  ${groups(vm.outputs).map(([g, list]) => g ? html`<optgroup label=${g}>${list.map(([o, i]) => html`<option value=${i} ?selected=${i === vm.sel}>${vm.outName(o)}</option>`)}</optgroup>`
    : list.map(([o, i]) => html`<option value=${i} ?selected=${i === vm.sel}>${vm.outName(o)}</option>`))}
</select>`;

function groups(outs: Output[]): [string | undefined, [Output, number][]][] {
  const m = new Map<string | undefined, [Output, number][]>();
  outs.forEach((o, i) => { const g = o.browser ? undefined : o.group; if (!m.has(g)) m.set(g, []); m.get(g)!.push([o, i]); });
  return [...m.entries()];
}

/** Mechanical keys (VU Console, Reel Deck): PLAY stays down while playing or paused, PAUSE stays down while paused, STOP springs back. */
export const latched = (vm: VM) => (k: string) => (k === 'play' && (vm.status === 'playing' || vm.status === 'paused')) || (k === 'pause' && vm.status === 'paused') || (k === 'fav' && vm.faved);
const latchable = (k: string) => k === 'play' || k === 'pause' || k === 'fav';
/** Re-creates its content for each track change, so the change animation starts again on every change. */
const txk = (vm: VM, tpl: TemplateResult) => keyed(vm.tx?.id ?? 0, tpl);

const placeholderArt = html`<svg aria-hidden="true" viewBox="0 0 300 300" style="position:absolute;inset:0;width:100%;height:100%"><defs><linearGradient id="hmpsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2a3f"></stop><stop offset=".55" stop-color="#1f5a6e"></stop><stop offset="1" stop-color="#d98a3d"></stop></linearGradient></defs><rect width="300" height="300" fill="url(#hmpsky)"></rect><circle cx="150" cy="150" r="92" fill="#0b0c0e"></circle><circle cx="150" cy="150" r="80" fill="none" stroke="#24272c" stroke-dasharray="1 3"></circle><circle cx="150" cy="150" r="60" fill="none" stroke="#1c1f23"></circle><circle cx="150" cy="150" r="26" fill="var(--acc)"></circle><circle cx="150" cy="150" r="4" fill="#0b0c0e"></circle></svg>`;

export const artBox = (vm: VM) => html`${vm.placeholder ? html`<img alt="" src=${vm.placeholder} style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">` : placeholderArt}
  ${vm.art ? html`<img alt="" src=${vm.art} style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" @error=${(e: Event) => { (e.target as HTMLElement).hidden = true; }}>` : nothing}`;

interface Btn { k: string; ic: string; label: string; size: number }
const spkBtn = (vm: VM, cls: string, style = '', label = true) => vm.speakers ? html`<button type="button" class="${cls} spkb" style=${style}
  title=${vm.t('speakers')} aria-label=${vm.t('speakers')} aria-haspopup="dialog" @click=${vm.openSpeakers}>${label ? `⧉ ${vm.t('speakers').toLocaleUpperCase('el')}` : '⧉'}</button>` : nothing;
const favBtn = (vm: VM, cls: string, style = '') => vm.fav ? html`<button type="button" class="${cls} fav ${vm.faved ? 'act' : ''}" style=${style} aria-pressed=${vm.faved}
  title=${vm.t(vm.faved ? 'in_favourites' : 'add_favourite')} aria-label=${vm.t(vm.faved ? 'in_favourites' : 'add_favourite')} @click=${() => vm.key('fav')}>${vm.faved ? '♥' : '♡'}</button>` : nothing;

/** aria-pressed for the two switches among the transport buttons; undefined for the others. */
const pressed = (vm: VM, k: string): 'true' | 'false' | undefined =>
  k === 'shuffle' ? String(vm.shuffle) as 'true' | 'false' : k === 'repeat' ? String(vm.repeat !== 'off') as 'true' | 'false' : undefined;

/** What a screen reader says for a key drawn only as a symbol (◀◀, ■, 🔈 …). */
const keyLabel = (vm: VM, k: string) => vm.t((k === 'toggle' ? (vm.status === 'playing' ? 'pause' : 'play') : k) as Parameters<Localize>[0]);

function transport(vm: VM): Btn[] {
  const c = vm.caps, t = vm.t, b: Btn[] = [];
  if (c.shuffle) b.push({ k: 'shuffle', ic: '⇄', label: t('shuffle'), size: 30 });
  if (c.prev) b.push({ k: 'prev', ic: '⏮', label: t('prev'), size: 40 });
  if (c.seek) b.push({ k: 'rew', ic: `↺${vm.skip.back}`, label: `${t('back')} ${vm.skip.back}s`, size: 40 });
  if (c.play || c.pause) b.push({ k: 'toggle', ic: vm.status === 'playing' ? '❚❚' : '▶', label: vm.status === 'playing' ? t('pause') : t('play'), size: 62 });
  if (c.seek) b.push({ k: 'ff', ic: `${vm.skip.forward}↻`, label: `${t('forward')} ${vm.skip.forward}s`, size: 40 });
  if (c.next) b.push({ k: 'next', ic: '⏭', label: t('next'), size: 40 });
  if (c.repeat) b.push({ k: 'repeat', ic: '⟳', label: t('repeat'), size: 30 });
  return b;
}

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

// ─────────────────────────── VU Console, wide ───────────────────────────
const conTitleSize = (s: string) => { const len = s.length; return len > 32 ? 14 : len > 26 ? 16 : len > 22 ? 19 : 22; };
/** Helm title size: short titles one big line; longer ones wrap onto two smaller lines and move the lines below down by dy. */
const helmTitle = (s: string) => { const len = s.length, two = len > 22, tsize = !two ? 48 : len > 60 ? 26 : len > 40 ? 30 : 34; return { two, tsize, dy: two ? Math.round(tsize * 2.1) - 52 : 0 }; };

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
  ${keys.map(([k, ic, l], i) => html`<button type="button" class="ck mech ${on(k) ? 'on' : ''}" style="${pos(60 + i * (kw + 8), 330, kw, 42)}" aria-pressed=${latchable(k) ? String(on(k)) : nothing} aria-label=${k === 'fav' ? t(vm.faved ? 'in_favourites' : 'add_favourite') : l} @click=${() => { vm.buzz(); vm.key(k); }}><span>${ic}</span><span>${l.toLocaleUpperCase('el')}</span></button>`)}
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

// ─────────────────────────── Helm, wide ───────────────────────────
const HC = { or: '#ff9c3a', pe: '#ffcc99', la: '#cc99ff', pu: '#9966cc', bl: '#99ccff', rd: '#ff5a4a', tn: '#d9a066', ye: '#ffdd55' };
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
  const kw = keys.length ? Math.min(106, (776 - (keys.length - 1) * 6) / keys.length) : 0;
  const on = (k: string) => (k === 'play' && vm.status === 'playing') || (k === 'pause' && vm.status === 'paused') || (k === 'stop' && vm.status === 'idle') || (k === 'fav' && vm.faved);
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
  <div style="${pos(1052, 12, 136, 36)}z-index:4">${vm.themeSwitch && vm.themes.length > 1 ? themeToggle(vm) : html`<div style="${pill(0, 0, 136, 36, HC.or, 'right')}"></div>`}</div>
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
  ${keys.map(([k, ic, l, col], i) => html`<button type="button" class="hm-key ${on(k) ? 'on' : ''}" aria-label=${k === 'fav' ? t(vm.faved ? 'in_favourites' : 'add_favourite') : l} aria-pressed=${k === 'fav' ? vm.faved : nothing} style="${pos(108 + i * (kw + 6), 372, kw, 76)}background:${col}" @click=${() => vm.key(k)}><span>${ic}</span><span>${l.toLocaleUpperCase('el')}</span></button>`)}
  ${vm.hasLibrary ? html`<button type="button" class="hm-lib" style="${pill(898, 372, 290, 76, HC.pu, 'right')}" @click=${vm.toggleLibrary}>${t('library').toLocaleUpperCase('el')} ▾</button>`
    : html`<div style="${pill(898, 372, 290, 76, HC.pu, 'right')}"></div>`}`;
}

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
  ${keys.map(([k, ic, l], i) => html`<button type="button" class="ck rk mech ${on(k) ? 'on' : ''}" style="${pos(44 + i * (kw + 6), 376, kw, 50)}" aria-pressed=${latchable(k) ? String(on(k)) : nothing} aria-label=${k === 'fav' ? t(vm.faved ? 'in_favourites' : 'add_favourite') : l} @click=${() => { vm.buzz(); vm.key(k); }}><span>${ic}</span><span>${l.toLocaleUpperCase('el')}</span></button>`)}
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

// ─────────────────────────── Aurora modern glass, wide ───────────────────────────
export function auroraWide(vm: VM): TemplateResult {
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

// ─────────────────────────── compact (all themes) ───────────────────────────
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

export function compact(vm: VM): TemplateResult {
  const t = vm.t, sh = vm.show, con = vm.theme === 'console', helm = vm.theme === 'helm', reel = vm.theme === 'reel', wa = vm.theme === 'winamp', vi = vm.theme === 'vinyl', ca = vm.theme === 'cassette', au = vm.theme === 'aura' || vm.theme === 'aurora';
  const btns = transport(vm);
  return html`<div class="cp ${con ? 'con' : helm ? 'helm' : reel ? 'reel' : wa ? 'wa' : vi ? 'vi' : ca ? 'ca' : au ? 'au' : 'str'}">
    <div class="cp-top">
      ${reel ? html`<div class="cp-reels">${reelDeck(vm, true)}</div>` : con ? (sh('meters') ? html`<div class="cp-vu ${vm.light ? '' : 'dim'}"><div class="cp-vuw">${vm.radio ? vu(0, 0, 130, 100, 'L', vm.radio.signal, 'signal', t('signal').toLocaleUpperCase('el')) : vu(0, 0, 130, 100, 'L', t('left'))}</div><div class="cp-vuw">${vm.radio ? vu(0, 0, 130, 100, 'R', t('bitrate'), 'kbps') : vu(0, 0, 130, 100, 'R', t('right'))}</div></div>` : nothing)
        : helm ? html`<div class="cp-hblocks"><span style="background:#ff9c3a">${String(vm.sel + 1).padStart(2, '0')}</span><span style="background:#cc99ff"><b data-k="vv">—</b></span><span style="background:#99ccff">${vm.fmtShort.split(' ')[0] || ''}</span></div>`
        : vi ? html`<div class="cp-vi-disc ${vm.status === 'playing' ? 'vi-spin' : ''}"></div>`
        : ca ? html`<div class="cp-ca-tape"><i></i><i></i><span>TYPE II</span></div>`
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
        ${favBtn(vm, 'tb')}
        ${vm.caps.mute ? html`<button type="button" class="tb ${vm.muted ? 'act' : ''}" aria-label=${t('mute')} @click=${() => vm.key('mute')}>${vm.muted ? '🔇' : '🔈'}</button>` : nothing}</div>
      <div class="cp-right">
        ${sh('outputs') ? html`${outputSelect(vm, con || reel || ca ? 'c' : 's')}${spkBtn(vm, 'tb', '', false)}` : nothing}
        ${sh('volume') ? (helm ? html`<div data-vk="h" role="slider" tabindex="0" aria-label=${t('volume')} class="hm-vseg cp-hvseg">
            ${Array.from({ length: 16 }, (_, i) => html`<i data-vseg=${i} style="left:${i * 10}px;width:7px;background:${i >= 14 ? '#ff5a4a' : '#ffcc99'}"></i>`)}</div>`
          : html`<div class="cp-knob">${knob('k', 44, 44, 64, con || reel || ca ? KNOB_ALU : KNOB_DARK, 12, t('volume'))}</div>`) : nothing}
        ${sh('volume') ? html`<div class="cp-vv"><b data-k="vv">—</b></div>` : nothing}
        ${themeToggle(vm)}
      </div>
    </div>
  </div>`;
}

// ─────────────────────────── mini (one row) ───────────────────────────
export function mini(vm: VM, open: () => void, withVolume = true): TemplateResult {
  const t = vm.t, con = vm.theme === 'console', helm = vm.theme === 'helm', reel = vm.theme === 'reel', wa = vm.theme === 'winamp', vi = vm.theme === 'vinyl', ca = vm.theme === 'cassette', au = vm.theme === 'aura' || vm.theme === 'aurora';
  return html`<div class="mn ${con ? 'con' : helm ? 'helm' : reel ? 'reel' : wa ? 'wa' : vi ? 'vi' : ca ? 'ca' : au ? 'au' : 'str'}">
    <button type="button" class="mn-open" aria-label=${vm.title} @click=${open}>
      ${reel ? html`<div class="mn-reels">${reelDeck(vm, true)}</div>` : con ? html`<div class="mn-vu ${vm.light ? '' : 'dim'}">${vm.radio ? vu(0, 0, 72, 52, 'L', vm.radio.signal, 'signal', 'SIG') : vu(0, 0, 72, 52, 'L', t('left'))}</div>` : helm ? html`<span class="mn-cap"></span>` : wa ? html`<span class="mn-wacap">⚡</span>` : vi ? html`<span class="mn-vi-disc ${vm.status === 'playing' ? 'vi-spin' : ''}"></span>` : ca ? html`<span class="mn-ca-tape"><i></i><i></i></span>` : au ? html`<span class="mn-au-art" style=${vm.art ? `background-image:url("${vm.art.replace(/"/g, '%22')}")` : ''}></span>` : html`<div class="mn-art">${artBox(vm)}</div>`}
      <span class="mn-txt">${txk(vm, html`<span class="mn-title ${vm.tx ? 'tx-up' : ''}">${vm.title}</span>`)}<span class="mn-artist">${vm.phase ? vm.phaseText : vm.artist || (vm.out ? vm.outName(vm.out) : '')}</span></span>
    </button>
    ${vm.caps.play || vm.caps.pause ? html`<button type="button" class="tb big" aria-label=${vm.status === 'playing' ? t('pause') : t('play')} @click=${() => vm.key('toggle')}>${vm.status === 'playing' ? '❚❚' : '▶'}</button>` : nothing}
    ${vm.caps.next ? html`<button type="button" class="tb" aria-label=${t('next')} @click=${() => vm.key('next')}>⏭</button>` : nothing}
    ${withVolume && vm.show('volume') ? html`<button type="button" class="tb" aria-label="${t('volume')} −" @click=${() => vm.key('voldown')}>−</button><b class="mn-vv" data-k="vv">—</b><button type="button" class="tb" aria-label="${t('volume')} +" @click=${() => vm.key('volup')}>+</button>` : nothing}
  </div>`;
}

export const AM = AMBER;
export { MONO };
