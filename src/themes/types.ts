import type { CSSResult, TemplateResult } from 'lit';
import type { Phase } from '../connect';
import type { Caps } from '../features';
import type { Localize } from '../localize';
import type { Output } from '../types';
import type { AudioFormat } from '../quality';
import type { Paper } from '../mixtapes';

export type Status = 'playing' | 'paused' | 'idle' | 'unavailable';
/** Theme ids. A configuration may also use an old spelling (see `ThemeMeta.aliases`, e.g. `aurora` for `aura`); the card resolves it first.
 * `CATALOGUE` (catalogue.ts) is the list of ids accepted by the theme configuration and shown in the menu.
 */
export type ThemeId = 'streamer' | 'console' | 'helm' | 'reel' | 'winamp' | 'vinyl' | 'cassette' | 'aura';

/** Everything a theme draws from: the state of the selected player and the actions its controls call. */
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
  /** the pinned themes, at the top of the menu, with their swatch colours */
  themes: { id: ThemeId; swatch: string[] }[];
  /** up to three themes picked lately on this browser that aren't pinned */
  recent: { id: ThemeId; swatch: string[] }[];
  /** every theme the card may show ("All themes…"); empty with `theme_gallery: false` */
  allThemes: { id: ThemeId; swatch: string[] }[];
  /** opens the gallery of every theme ("All themes…") */
  openGallery: () => void;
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
  /** a station is playing a song that can be kept ("Heard on the radio"); `kept`: it is in the list */
  song?: { kept: boolean };
  /** the playing track is on one of the user's mixtapes. `side`: not while shuffled; `both`: it has a side B;
   * `turn`: the music has just gone on to this side; `flip`: plays the other side from its start */
  tape?: { name: string; paper?: Paper; side?: 'A' | 'B'; both: boolean; turn: boolean; flip?: () => void };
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
  /** This browser is selected: its equaliser, and whether it is set (the Speakers key's place, see spkBtn) */
  eq?: { on: boolean; open: () => void };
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

/** Called on every animation frame while the card is visible: things that follow the position (tape counters, tape packs). */
export interface FrameCtx {
  root: ParentNode;
  /** position 0…1 (0.5 for live radio) */
  p: number;
  /** seconds played (or on air, for radio) */
  secs: number;
  /** the side of a mixtape that plays: the track starts `at` seconds into its `len` */
  tape?: { at: number; len: number };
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

/** The fixed list of style tags the gallery filters by (docs/plans/1.5.0-many-themes.md, decision 2). Add to it here. */
export const THEME_TAGS = ['retro', 'minimal', 'light', 'colourful', 'skeuomorphic'] as const;
export type ThemeTag = typeof THEME_TAGS[number];

/** What the theme menu, the editor and the catalogue know about a theme, without its code (`src/themes/<id>/meta.ts`). */
export interface ThemeMeta {
  id: ThemeId;
  /** old spellings still accepted in the configuration and in saved settings */
  aliases?: string[];
  /** the three colours the theme menu shows */
  swatch: string[];
  /** default accent colour (the `accent` option overrides it) */
  accent: string;
  /** style tags from THEME_TAGS, for the gallery's filters */
  tags: ThemeTag[];
  /** who made it (themes sent by pull request); the gallery's search finds it */
  author?: string;
}

/** The theme's code: its layouts, CSS and drawing settings (`src/themes/<id>/index.ts`). */
export interface ThemeDef {
  id: ThemeId;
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
  /** the card's CSS for this theme (wide, compact and phone layouts; dark and light) */
  styles: CSSResult;
  /** the library drawer's CSS for this theme, if it has any */
  libStyles?: CSSResult;
  frame?(ctx: FrameCtx): void;
  tick?(ctx: TickCtx): void;
}
