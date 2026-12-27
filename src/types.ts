// Minimal Home Assistant frontend types used by the card.

import type { ThemeId } from './themes/types';

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
  last_changed?: string;
  last_updated?: string;
}

export interface HassEntityRegistryDisplayEntry {
  entity_id: string;
  device_id?: string;
  area_id?: string;
  platform?: string;
  hidden?: boolean;
  entity_category?: string | null;
  name?: string | null;
}

export interface HassDevice {
  id: string;
  area_id?: string | null;
  name?: string | null;
  name_by_user?: string | null;
  manufacturer?: string | null;
  model?: string | null;
}

export interface HassArea {
  area_id: string;
  name: string;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  entities?: Record<string, HassEntityRegistryDisplayEntry>;
  devices?: Record<string, HassDevice>;
  areas?: Record<string, HassArea>;
  language?: string;
  locale?: { language: string };
  themes?: { darkMode?: boolean };
  callService(domain: string, service: string, data?: Record<string, any>, target?: Record<string, any>): Promise<any>;
  callWS<T = any>(msg: Record<string, any>): Promise<T>;
  hassUrl?(path?: string): string;
}

export interface OutputConfig {
  entity?: string;
  name?: string;
  icon?: string;
  browser?: boolean;
}

export interface DiscoveryConfig {
  /** auto: Music Assistant players when installed, otherwise speakers; music_assistant; speakers; all */
  source?: 'auto' | 'music_assistant' | 'speakers' | 'all';
  /** players added by hand on top of what is found */
  also?: string[];
  include?: string[];
  exclude?: string[];
  include_areas?: string[];
  exclude_areas?: string[];
  include_integrations?: string[];
  exclude_integrations?: string[];
  prefer_music_assistant?: boolean;
  group_by?: 'none' | 'area' | 'integration';
  show_unavailable?: boolean;
  /** per-entity overrides from the editor: rename, icon, hide, order */
  overrides?: Record<string, { name?: string; icon?: string; hidden?: boolean; order?: number }>;
}

export interface LibraryConfig {
  sources?: 'auto' | string[];
  folders?: { path: string; name?: string }[];
  start?: string;
  open?: 'collapsed' | 'expanded';
  height?: number;
  view?: 'columns' | 'list';
  audio_only?: boolean;
  cache_hours?: number;
  /** minutes between checks for new sources while the library is open (60; 0 = no timer) */
  refresh_minutes?: number;
}

export interface CardConfig {
  type: string;
  /** storage key for what this card remembers per browser (output, theme, drawer); set it when two cards would otherwise share */
  key?: string;
  entity?: string;
  outputs?: 'auto' | OutputConfig[];
  discovery?: DiscoveryConfig;
  default_output?: string;
  output_helper?: string;
  remember_output?: boolean;
  unavailable?: 'dim' | 'hide';
  browser_player?: boolean;

  /** a theme id (see src/themes/registry.ts), or an old spelling such as `aurora` */
  theme?: ThemeId | 'aurora';
  /** themes offered in the theme menu (default: all) */
  themes?: (ThemeId | 'aurora')[];
  theme_switch?: boolean;
  /** false: the card shows only the pinned themes (`themes`), with no "All themes…" in the menu. Default true. */
  theme_gallery?: boolean;
  remember_theme?: boolean;
  mode?: 'auto' | 'dark' | 'light';
  accent?: string | number;
  spectrum_colors?: (string | number)[];
  brand?: string;
  model?: string;
  background?: 'theme' | 'card' | 'transparent';
  fonts?: 'web' | 'system';
  placeholder_art?: string;

  layout?: 'auto' | 'wide' | 'compact' | 'mini';
  max_height?: number;
  show?: Partial<Record<'art' | 'spectrum' | 'meters' | 'seek' | 'outputs' | 'switches' | 'chips' | 'volume' | 'theme_switch' | 'quality', boolean>>;
  idle_text?: string;
  /** wall-tablet mode: minutes without a touch before a full-screen now-playing view covers the page while playing (0 or unset: off) */
  wall_mode?: number;

  skip?: { back?: number; forward?: number };
  volume?: { step?: number; max?: number; confirm_timeout?: number };
  visualizer?: 'auto' | 'animated' | 'off';
  /** how the spectrum is drawn: bars (default), LED dots, or a mirrored line */
  spectrum_style?: 'bars' | 'led' | 'mirror';
  /** a short animation when the track changes (default on; off with reduced motion) */
  transitions?: boolean;
  /** a short vibration on key presses, on phones that support it (default on) */
  haptics?: boolean;
  /** live streams without real levels: show stream information on the meters (auto) or leave them still (off) */
  radio_mode?: 'auto' | 'off';
  /** stations for the Console tuner dial, in order; `freq` in MHz puts them on an FM scale. Default: recently played stations */
  radio_presets?: (string | { name: string; freq?: number; match?: string })[];
  /** seconds of buffer that count as a full buffer on the meters (default 20) */
  radio_buffer?: number;
  reduced_motion?: 'auto' | boolean;
  pause_offscreen?: boolean;
  language?: string;

  library?: boolean | LibraryConfig;
  /** Echo speakers without Music Assistant's Alexa skill: play stations and mixes through Alexa (default true) */
  alexa_fallback?: boolean;
  /** the music service Alexa takes a mix from, as Alexa names it (default SPOTIFY); none: no mixes */
  alexa_music?: string;
  /** seconds a stream may take to start before the card says it failed (default 20) */
  connect_timeout?: number;
  /** This browser: seconds the next track overlaps the end of the last, 0 (off, default) to 12 */
  crossfade?: number;
}

export interface Output {
  id: string;          // entity id, or "browser"
  entity?: string;
  name: string;
  icon?: string;
  browser?: boolean;
  area?: string;
  integration?: string;
  group?: string;
  ma?: boolean;        // provided by Music Assistant
  na?: boolean;        // currently unavailable
  alt?: string;        // an Echo's own player: Music Assistant's (offline) player that it stands in for
}

export interface PlayerView {
  state: string;
  attributes: Record<string, any>;
}
