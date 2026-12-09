import { REEL, auroraWide, cassetteWide, consoleWide, helmWide, reelPacks, reelTangent, reelWide, vinylWide, winampWide } from '../themes';
import { AMBER } from '../ui';
import { streamer } from './streamer';
import type { FrameCtx, ThemeDef, TickCtx } from './types';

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
  streamer,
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
