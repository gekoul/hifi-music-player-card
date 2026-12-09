import type { Phase } from '../connect';
import type { Caps } from '../features';
import type { Localize } from '../localize';
import type { Output } from '../types';
import type { AudioFormat } from '../quality';

export type Status = 'playing' | 'paused' | 'idle' | 'unavailable';
/** Select `aura` in card configuration. Renderers also recognize the internal spelling `aurora`.
 * `THEMES` (registry.ts) is the list of IDs accepted by the theme configuration and shown in the menu.
 */
export type ThemeId = 'streamer' | 'console' | 'helm' | 'reel' | 'winamp' | 'vinyl' | 'cassette' | 'aura' | 'aurora';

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
  /** the themes the menu offers, in menu order, with their swatch colours */
  themes: { id: ThemeId; swatch: string[] }[];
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
