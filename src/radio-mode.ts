// Radio mode: what the meters and spectrum show while a live stream plays and no real audio levels are
// available (a stream from another server without CORS headers in this browser, or any speaker).
// Everything drawn here is real information about the stream; nothing is simulated.

import type { AudioFormat } from './quality';

/** One second of buffer history. */
export interface BufSample { f: number; s?: number; stall: boolean }
/** Buffer health right now. `buf`: seconds buffered ahead in this browser. `link`: a speaker, only its state is known. */
export interface BufState { kind: 'buf' | 'link'; f: number; s?: number; stall: boolean }
export interface Preset { name: string; freq?: number; match?: string }

export const KBPS_SCALE = [32, 64, 96, 128, 192, 256, 320];
/** Needle position (0–1) on the KBPS meter scale, whose marks are evenly spaced. */
export function kbpsFrac(k?: number): number {
  if (!k || k <= 0) return 0;
  const S = KBPS_SCALE;
  if (k <= S[0]) return 0;
  for (let i = 1; i < S.length; i++) if (k <= S[i]) return (i - 1 + (k - S[i - 1]) / (S[i] - S[i - 1])) / (S.length - 1);
  return 1;
}

/** Buffer fill as a fraction of `full` seconds; a stall reads as (almost) empty. */
export function bufferState(ahead: number | null, stall: boolean, full = 20): BufState {
  if (ahead === null) return { kind: 'link', f: 0, stall };
  return { kind: 'buf', s: ahead, f: stall ? 0.03 : Math.min(1, Math.max(0, ahead / full)), stall };
}
/** For a speaker: only its state is known. */
export function linkState(state: string): BufState {
  return { kind: 'link', f: state === 'playing' ? 0.82 : state === 'buffering' ? 0.15 : 0, stall: state === 'buffering' };
}

/**
 * Whether radio mode is on. A live stream (no duration) that plays or is paused, and either a speaker (no
 * levels ever) or this browser with no levels, or only exact silence, for at least `quietMs`.
 */
export function radioOn(o: { enabled: boolean; live: boolean; browser: boolean; levels: boolean; quietSince: number; now: number; wasOn: boolean; quietMs?: number }): boolean {
  if (!o.enabled || !o.live) return false;
  if (!o.browser) return true;
  if (o.levels) return false;
  return o.wasOn || (o.quietSince > 0 && o.now - o.quietSince >= (o.quietMs ?? 2000));
}

/** The station's place among the presets (by name or `match`), or -1. */
export function presetIndex(presets: Preset[], ...texts: (string | undefined)[]): number {
  const hay = texts.filter(Boolean).join(' | ').toLowerCase();
  if (!hay) return -1;
  return presets.findIndex((p) => [p.name, p.match].filter(Boolean).some((t) => hay.includes(String(t).toLowerCase())));
}

/** "128K · MP3 · 44.1 KHZ" — only what is known. */
export function streamText(f?: AudioFormat): string {
  if (!f) return '';
  const r = f.rate ? `${Number.isInteger(f.rate / 1000) ? f.rate / 1000 : (f.rate / 1000).toFixed(1)} KHZ` : '';
  return [f.kbps ? `${Math.round(f.kbps)}K` : '', f.codec || '', r].filter(Boolean).join(' · ');
}

export const hhmmss = (d: Date) => [d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, '0'));

// ── drawing (canvas sizes are in device pixels; text sizes scale with the canvas height) ──

/** Buffer health, one bar per second, newest on the right. Red bars: the stream stalled. */
export function drawHealth(g: CanvasRenderingContext2D, W: number, H: number, hist: BufSample[], cur: BufState, o: { fill: string | CanvasGradient; dim: string; stall: string; text: string; back: string; font: string; full: number; bars?: number; labels: { buffer: string; link: string; now: string; stall: string; ago: string } }) {
  const B = o.bars ?? 120, pitch = W / B, bw = Math.max(1, pitch - 2);
  g.clearRect(0, 0, W, H);
  g.fillStyle = o.dim; for (let b = 0; b < B; b++) g.fillRect(b * pitch, 0, bw, H);
  const off = B - hist.length;
  hist.forEach((x, i) => { const h = x.stall ? H : Math.max(2, x.f * H); g.fillStyle = x.stall ? o.stall : o.fill; g.fillRect((off + i) * pitch, H - h, bw, h); });
  const fs = Math.max(10, Math.round(H / 6.5));
  g.font = `600 ${fs}px ${o.font}`; g.textBaseline = 'top';
  const lab = cur.kind === 'buf' ? `${o.labels.buffer} · ${o.full}S` : o.labels.link, right = cur.stall ? o.labels.stall : o.labels.now;
  const pad = Math.round(fs * 0.3), wl = g.measureText(lab).width + pad * 2, wr = g.measureText(right).width + pad * 2, wa = g.measureText(o.labels.ago).width + pad * 2;
  g.fillStyle = o.back; g.fillRect(0, 0, wl, fs + pad * 2); g.fillRect(W - wr, 0, wr, fs + pad * 2); g.fillRect(0, H - fs - pad * 2, wa, fs + pad * 2);
  g.fillStyle = o.text; g.fillText(lab, pad, pad); g.fillText(right, W - wr + pad, pad); g.fillText(o.labels.ago, pad, H - fs - pad);
}

/** A tuner dial with the presets and a glowing pointer on the station; MHz when every preset has a frequency. */
export function drawDial(g: CanvasRenderingContext2D, W: number, H: number, presets: Preset[], idx: number, ptr: { x: number | null }, o: { scale: string; mark: string; text: string; on: string; glow: string; pointer: string; font: string; notInPresets: string }) {
  const mhz = presets.length > 0 && presets.every((p) => Number(p.freq) > 0);
  const pad = Math.round(W * 0.07), X0 = pad, X1 = W - pad, lo = 87.5, hi = 108, line = Math.round(H * 0.58);
  const fsN = Math.max(10, Math.round(H * 0.22)), fsS = Math.max(9, Math.round(H * 0.19));
  const xOf = (i: number) => (mhz ? X0 + (Number(presets[i].freq) - lo) / (hi - lo) * (X1 - X0) : X0 + (presets.length > 1 ? i / (presets.length - 1) : 0.5) * (X1 - X0));
  g.clearRect(0, 0, W, H);
  g.strokeStyle = o.scale; g.lineWidth = 2; g.beginPath(); g.moveTo(X0, line); g.lineTo(X1, line); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `400 ${fsN}px ${o.font}`;
  if (mhz) {
    for (let f = 88; f <= 108; f += 0.5) {
      const x = X0 + (f - lo) / (hi - lo) * (X1 - X0), maj = f % 2 === 0;
      g.globalAlpha = maj ? 0.8 : 0.35; g.fillStyle = o.mark; g.fillRect(x - 1, maj ? line - H * 0.18 : line - H * 0.1, 2, maj ? H * 0.18 : H * 0.1);
      g.globalAlpha = 1; if (maj) { g.fillStyle = o.text; g.fillText(String(f), x, line - H * 0.26); }
    }
    g.textAlign = 'left'; g.fillText('MHz', 4, line - H * 0.26); g.textAlign = 'center';
  } else presets.forEach((_, i) => { const x = xOf(i); g.fillStyle = o.mark; g.fillRect(x - 1, line - H * 0.18, 2, H * 0.18); g.fillStyle = o.text; g.fillText(String(i + 1), x, line - H * 0.26); });
  g.font = `400 ${fsS}px ${o.font}`;
  presets.forEach((p, i) => {
    const x = xOf(i), on = i === idx;
    g.fillStyle = on ? o.on : o.text; g.shadowColor = on ? o.glow : 'transparent'; g.shadowBlur = on ? 10 : 0;
    g.fillText(p.name.toLocaleUpperCase('el').slice(0, 16), x, line + H * 0.3);
    g.beginPath(); g.arc(x, line, on ? 4 : 2.5, 0, 7); g.fill();
  });
  g.shadowBlur = 0;
  const tx = idx >= 0 ? xOf(idx) : X0 - 20;
  ptr.x = ptr.x == null ? X0 - 20 : ptr.x + (tx - ptr.x) * 0.12;
  g.fillStyle = o.pointer; g.shadowColor = o.pointer; g.shadowBlur = 14; g.fillRect(ptr.x - 2, 4, 4, H - 8); g.shadowBlur = 0;
  if (idx < 0) { g.textAlign = 'left'; g.fillStyle = o.text; g.fillText(o.notInPresets, X0 + 10, line + H * 0.3); }
  return Math.abs(tx - ptr.x) > 0.5;   // still moving
}
