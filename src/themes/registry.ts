import type { TemplateResult } from 'lit';
import { REEL, auroraWide, cassetteWide, consoleWide, helmWide, reelPacks, reelTangent, reelWide, streamerWide, vinylWide, winampWide } from '../themes';
import { AMBER, TEAL } from '../ui';
import type { ThemeId, VM } from './types';

/** Called on every animation frame while the card is visible: things that follow the position (tape counters, tape packs). */
export interface FrameCtx {
  root: ParentNode;
  /** position 0…1 (0.5 for live radio) */
  p: number;
  /** seconds played (or on air, for radio) */
  secs: number;
  /** per-card scratch space for the theme, kept between calls */
  state: Record<string, any>;
}
/** Called on every meter update (about 20 times a second): things that move on their own (reels). */
export interface TickCtx {
  root: ParentNode;
  /** playing, no connecting/failed phase, and motion allowed */
  moving: boolean;
  state: Record<string, any>;
}

/** Everything the card needs to know about a theme. */
export interface ThemeDef {
  id: ThemeId;
  /** the three colours the theme menu shows */
  swatch: string[];
  /** default accent colour (the `accent` option overrides it) */
  accent: string;
  /** height of the wide stage in stage units (width is always 1200); default 460 */
  stageH?: number;
  /** level bands asked of the browser player in the wide layout (the compact and phone layouts use 72) */
  meterBars: number;
  /** VU needles (`data-ndl`) the meter loop turns */
  needles?: boolean;
  /** style of the output picker in the phone dialog: `c` console-like, `s` streamer-like */
  outputStyle: 'c' | 's';
  /** radio mode, wide layout: the clock where the elapsed time was, listening time where the remaining time was */
  radioClock?: boolean;
  /** radio mode: colours of the stream-rate and buffer bars (default: the accent) */
  radioColours?: { kbps: string; buffer: string };
  /** the wide layout */
  wide(vm: VM): TemplateResult;
  frame?(ctx: FrameCtx): void;
  tick?(ctx: TickCtx): void;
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
/** Reel: both reels turn while playing; the one with less tape on it turns faster (the tape moves at one speed). */
function reelTick({ root, moving, state }: TickCtx) {
  const ang = (state.ang ||= { L: 0, R: 0, t: 0 }), packs: [number, number] = state.packs || [REEL.full, REEL.hub];
  const now = performance.now(), dt = ang.t ? Math.min(0.2, (now - ang.t) / 1000) : 0;
  ang.t = now;
  if (!moving || !dt) return;
  const v = 260; // tape speed in deck units a second
  ang.L += (v / packs[0]) * dt * 57.3; ang.R += (v / packs[1]) * dt * 57.3;
  root.querySelectorAll<SVGGElement>('[data-reel]').forEach((g) => {
    g.setAttribute('transform', `rotate(${(ang[g.dataset.reel as 'L' | 'R'] % 360).toFixed(1)} ${g.dataset.c})`);
  });
}
/** Cassette Deck: the four-digit tape counter. */
function cassetteFrame({ root, secs }: FrameCtx) {
  const ctr = String(Math.floor(Math.max(0, secs)) % 10000).padStart(4, '0');
  root.querySelectorAll<HTMLElement>('[data-k="cactr"]').forEach((e) => { e.textContent = ctr; });
}

/** Every theme, in menu order. The first is the fallback for an unknown theme. */
export const THEMES: ThemeDef[] = [
  { id: 'streamer', swatch: ['#0c0d0f', '#3ee6c4', '#f4f6f8'], accent: TEAL, meterBars: 120, outputStyle: 's', wide: streamerWide },
  { id: 'console', swatch: ['#6e4024', '#c6cad0', '#ffb347'], accent: AMBER, meterBars: 180, needles: true, outputStyle: 'c', wide: consoleWide },
  { id: 'helm', swatch: ['#ff9c3a', '#cc99ff', '#99ccff'], accent: '#ff9c3a', meterBars: 80, outputStyle: 's', radioClock: true, radioColours: { kbps: '#99ccff', buffer: '#ffcc99' }, wide: helmWide },
  { id: 'reel', swatch: ['#c3c7cc', '#4a2e1a', '#efe6c8'], accent: '#d9b45a', meterBars: 180, needles: true, outputStyle: 'c', wide: reelWide, frame: reelFrame, tick: reelTick },
  { id: 'winamp', swatch: ['#232333', '#00e200', '#18305a'], accent: '#00e200', stageH: 600, meterBars: 64, outputStyle: 's', wide: winampWide },
  { id: 'vinyl', swatch: ['#18191c', '#f59e0b', '#d1d5db'], accent: '#f59e0b', meterBars: 120, outputStyle: 's', wide: vinylWide },
  { id: 'cassette', swatch: ['#2b2d31', '#ff6b35', '#f3ead2'], accent: '#ff6b35', meterBars: 120, outputStyle: 'c', wide: cassetteWide, frame: cassetteFrame },
  { id: 'aura', swatch: ['#0a0f19', '#00d4ff', '#ec4899'], accent: '#00d4ff', meterBars: 120, outputStyle: 's', wide: auroraWide },
];

/** The theme with this id, or the first (Streamer). */
export const themeOf = (id: string | undefined): ThemeDef => THEMES.find((x) => x.id === id) || THEMES[0];
