/**
 * The equaliser of This browser: five bands, four presets and Loudness. Plain data and numbers; web-player.ts puts the
 * filters in its Web Audio path. Kept in this browser: another device has its own speakers.
 */
export const EQ_KEY = 'hifi_mpc_browser_eq';
export const BANDS = [60, 250, 1000, 4000, 12000] as const;
/** the most a band can be raised or lowered, in dB */
export const EQ_MAX = 12;
/** gain of each band in dB; `loud`: more bass and treble at low volume */
export interface Eq { g: number[]; loud: boolean }
export const FLAT: Eq = { g: [0, 0, 0, 0, 0], loud: false };
export const PRESETS = { flat: [0, 0, 0, 0, 0], bass: [6, 3, 0, 0, 1], vocal: [-3, 0, 3, 3, 0], treble: [0, 0, 0, 3, 6] };
export type Preset = keyof typeof PRESETS;
/** what Loudness adds at silence; less as the volume goes up, nothing from LOUD_TO */
const LOUD = [8, 3, 0, 1, 4], LOUD_TO = 0.7;

export const isFlat = (e: Eq) => !e.loud && e.g.every((x) => !x);
export const preset = (g: number[]): Preset | undefined => (Object.keys(PRESETS) as Preset[]).find((k) => PRESETS[k].every((x, i) => x === g[i]));

/** The filters' gains at volume `v` (0–1), and the level before them: down by the largest boost set, so it can't distort. */
export function gains(e: Eq, v: number): { g: number[]; pre: number } {
  const k = e.loud ? Math.max(0, 1 - v / LOUD_TO) : 0;
  return { g: e.g.map((x, i) => x + LOUD[i] * k), pre: Math.min(0, -Math.max(...e.g)) || 0 };
}

export function validEq(d: unknown): Eq {
  const o = d as Eq | null;
  if (!o || !Array.isArray(o.g) || o.g.length !== BANDS.length || !o.g.every((x) => Number.isFinite(x))) return FLAT;
  return { g: o.g.map((x) => Math.max(-EQ_MAX, Math.min(EQ_MAX, Math.round(x)))), loud: o.loud === true };
}
