// Spectrum drawing styles: bars (the default), LED dots, and a mirrored line.
// The levels are the same in every style; only the way they are drawn changes.

export type SpecStyle = 'bars' | 'led' | 'mirror';
export const SPEC_STYLES: SpecStyle[] = ['bars', 'led', 'mirror'];
export const specStyle = (v: unknown): SpecStyle => (v === 'led' || v === 'mirror' ? v : 'bars');

const clamp01 = (v: number) => Math.min(1, Math.max(0, v || 0));

/** LED grid for a canvas height: about one dot row every 7 units, 6 to 10 rows (so the dots stay readable); dots a little smaller than their pitch. */
export function ledGrid(H: number): { rows: number; pitch: number; dot: number } {
  const rows = Math.min(10, Math.max(6, Math.round(H / 7)));
  const pitch = H / rows;
  return { rows, pitch, dot: Math.max(2, pitch * 0.62) };
}

/** How many LED rows a level lights: none at silence, otherwise at least one. */
export const litDots = (v: number, rows: number) => (v <= 0.003 ? 0 : Math.max(1, Math.min(rows, Math.round(clamp01(v) * rows))));

/** LED columns: dots about as far apart across as up, never more columns than bands; each column shows the loudest band it covers. */
export function ledColumns(spec: number[], W: number, H: number): number[] {
  const { pitch } = ledGrid(H);
  const n = Math.min(spec.length, Math.max(8, Math.round(W / (pitch * 1.25))));
  const out: number[] = [];
  for (let c = 0; c < n; c++) {
    const a = Math.floor((c * spec.length) / n), b = Math.max(a + 1, Math.floor(((c + 1) * spec.length) / n));
    let m = 0; for (let i = a; i < b; i++) m = Math.max(m, spec[i] || 0);
    out.push(m);
  }
  return out;
}

/** Mirror: one point per band, x at the band's centre, half-height from the centre line (85 % of half the canvas at full level). */
export function mirrorPoints(spec: number[], W: number, H: number): [number, number][] {
  const n = spec.length, pitch = W / Math.max(1, n);
  return spec.map((v, i) => [i * pitch + pitch / 2, clamp01(v) * (H / 2) * 0.85]);
}

export interface SpecPaint { fill: CanvasGradient | string; mirror: CanvasGradient | string; acc: string }

/** Colour gradients for a canvas: upward for bars and LEDs; from the centre outwards for the mirror. */
export function specPaint(g: CanvasRenderingContext2D, H: number, cols: string[], acc: string): SpecPaint {
  const add = (gr: CanvasGradient, at: number, c: string) => { try { gr.addColorStop(at, c); } catch { gr.addColorStop(at, acc); } };
  const n = cols.length;
  const up = g.createLinearGradient(0, H, 0, 0);
  cols.forEach((c, i) => add(up, n > 1 ? i / (n - 1) : 0, String(c)));
  const mid = g.createLinearGradient(0, 0, 0, H);
  cols.forEach((c, i) => { const f = n > 1 ? i / (n - 1) : 0; add(mid, 0.5 - f / 2, String(c)); add(mid, 0.5 + f / 2, String(c)); });
  return { fill: up, mirror: mid, acc };
}

/** Draws one frame of the spectrum in the chosen style. */
export function drawSpectrum(g: CanvasRenderingContext2D, W: number, H: number, spec: number[], style: SpecStyle, p: SpecPaint) {
  g.clearRect(0, 0, W, H);
  if (style === 'led') {
    const { rows, pitch, dot } = ledGrid(H), cols = ledColumns(spec, W, H), cw = W / cols.length, dw = Math.max(1, cw * 0.72), pad = (pitch - dot) / 2;
    g.globalAlpha = 0.07; g.fillStyle = p.acc;
    for (let c = 0; c < cols.length; c++) for (let r = 0; r < rows; r++) g.fillRect(c * cw, H - (r + 1) * pitch + pad, dw, dot);
    g.globalAlpha = 1; g.fillStyle = p.fill;
    for (let c = 0; c < cols.length; c++) {
      const lit = litDots(cols[c], rows);
      for (let r = 0; r < lit; r++) g.fillRect(c * cw, H - (r + 1) * pitch + pad, dw, dot);
    }
    return;
  }
  if (style === 'mirror') {
    const pts = mirrorPoints(spec, W, H), mid = H / 2;
    g.globalAlpha = 0.15; g.fillStyle = p.acc; g.fillRect(0, mid - 0.5, W, 1);
    if (!pts.some(([, a]) => a > 0.5)) { g.globalAlpha = 1; return; }
    const edge = (sign: 1 | -1) => {
      g.moveTo(0, mid);
      let px = 0, py = mid;
      for (const [x, a] of pts) { const y = mid - sign * a; g.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); px = x; py = y; }
      g.quadraticCurveTo(px, py, W, mid);
    };
    g.beginPath(); edge(1); edge(-1); g.closePath();
    g.globalAlpha = 0.2; g.fillStyle = p.mirror; g.fill();
    g.globalAlpha = 1; g.strokeStyle = p.mirror; g.lineWidth = Math.max(1.5, H / 60);
    g.beginPath(); edge(1); g.stroke();
    g.beginPath(); edge(-1); g.stroke();
    return;
  }
  const B = spec.length, pitch = W / B, bw = Math.max(1, pitch - 2);
  g.globalAlpha = 0.08; g.fillStyle = p.acc; for (let b = 0; b < B; b++) g.fillRect(b * pitch, 0, bw, H);
  g.globalAlpha = 1; g.fillStyle = p.fill;
  for (let b = 0; b < B; b++) { const h = Math.max(2, spec[b] * H); g.fillRect(b * pitch, H - h, bw, h); }
}
