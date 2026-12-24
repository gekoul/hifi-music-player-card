// Echo speakers. Music Assistant can only play on an Echo through its own Alexa skill (which the user builds and
// exposes on a public https address). Without the skill, Music Assistant's Echo players refuse every command.
// The card then uses the Echo's own player, from Home Assistant's Alexa Devices integration or Alexa Media Player. Amazon
// takes no sound from outside, only requests by name: a radio station, or a mix like a song or an artist from a music
// service linked in the Alexa app. What Alexa then plays is its own choice, so the card checks and says what came up.

import { F } from './features';
import type { HomeAssistant } from './types';

/** The integrations whose Echo players take a request by name. */
export type Via = 'alexa_devices' | 'alexa_media';

const KEY = 'hifi_mpc_alexa';
const DAY = 24 * 3600e3;
export const SKILL_HELP = 'https://beta.music-assistant.io/player-support/alexa';

const ls = {
  get(): Record<string, any> { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } },
  set(v: Record<string, any>) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage blocked */ } },
};

/** The integration of an Echo's own player (undefined for Music Assistant's, and for other speakers). */
export function directVia(hass: HomeAssistant | undefined, entity?: string): Via | undefined {
  const p = entity ? hass?.entities?.[entity]?.platform : undefined;
  return p === 'alexa_devices' || p === 'alexa_media' ? p : undefined;
}

/** An Echo / Alexa device: by its integration, its device's maker or model, or its name. */
export function isEcho(hass: HomeAssistant | undefined, entity?: string): boolean {
  if (!hass || !entity) return false;
  if (directVia(hass, entity)) return true;
  const reg = hass.entities?.[entity];
  const dev = reg?.device_id ? hass.devices?.[reg.device_id] : undefined;
  if (dev && (/amazon|alexa/i.test(dev.manufacturer || '') || /echo|alexa/i.test(dev.model || ''))) return true;
  const name = `${entity} ${hass.states[entity]?.attributes?.friendly_name || ''} ${dev?.name_by_user || dev?.name || ''}`;
  return /\b(echo|alexa)\b|_echo_|echo_/i.test(name);
}

const base = (s: string) => s.toLowerCase().replace(/^media_player\./, '').replace(/_\d+$/, '').replace(/[^a-z0-9Ͱ-Ͽ]/g, '');

/** The Echo's own player (e.g. media_player.echo_pop next to Music Assistant's media_player.echo_pop_2), when it can be asked to play. */
export function echoTwin(hass: HomeAssistant | undefined, entity?: string): { entity: string; via: Via } | undefined {
  if (!hass || !entity) return undefined;
  const name = (e: string) => base(String(hass.states[e]?.attributes?.friendly_name || ''));
  const own = Object.values(hass.entities || {}).filter((e) => {
    const st = hass.states[e.entity_id];
    return directVia(hass, e.entity_id) && e.entity_id.startsWith('media_player.') && !!st && st.state !== 'unavailable' && !!(Number(st.attributes.supported_features) & F.PLAY_MEDIA);
  });
  const dev = hass.entities?.[entity]?.device_id, want = [base(entity), name(entity)].filter(Boolean);
  // itself, then the same physical device, then the same name
  const hit = own.find((e) => e.entity_id === entity) || (directVia(hass, entity) ? undefined
    : (dev && own.find((e) => e.device_id === dev)) || own.find((e) => want.includes(base(e.entity_id)) || want.includes(name(e.entity_id))));
  return hit ? { entity: hit.entity_id, via: directVia(hass, hit.entity_id)! } : undefined;
}

// ── what Alexa is asked for ──
/** Countries with several time zones: the zone's city says little about where a station is. */
const WIDE = /^(US|CA|AU|BR|RU|MX|ID|KZ|AR|CL|CN|CD|MN)$/;
const plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
/**
 * A station as Alexa's radio finds it: its name with the country it was found in, and for a station of the home
 * country the city of Home Assistant's time zone ("Rock FM 96.9" alone brings up another station).
 */
export function stationPhrase(name: string, o: { country?: string; home?: string; zone?: string }): string {
  const cc = o.country?.toUpperCase();
  if (!cc) return name;
  let land = '';
  try { land = new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) || ''; } catch { /* not a country code */ }
  const city = cc === o.home?.toUpperCase() && !WIDE.test(cc) && o.zone?.includes('/') ? o.zone.split('/').pop()!.replace(/_/g, ' ') : '';
  const out = [name];
  for (const x of [city, land]) if (x && !plain(out.join(' ')).includes(plain(x))) out.push(x);
  return out.join(' ');
}
/** A title without what a file name puts around it. */
export function cleanTitle(s: string): string {
  const t = s.replace(/\.(mp3|flac|m4a|aac|ogg|opus|wav|wma|alac|aiff?)$/i, '');
  return (t === s ? s : t.replace(/^\s*\d{1,3}[\s.\-_)]+/, '') || t).trim();
}
export const mixPhrase = (title: string, artist?: string) => [cleanTitle(title), artist].filter(Boolean).join(' by ');

// ── what came up ──
const FREQ = /\d{2,3}[.,]\d+/;
const bare = (s: string, drop: string[] = []) => {
  const all = plain(s).replace(/[^\p{L}\p{N}.,]+/gu, ' ');
  const cut = all.replace(new RegExp(FREQ, 'g'), ' ').split(/[\s.,]+/).filter((w) => w && !/^(fm|radio|ραδιο)$/.test(w) && !drop.includes(w)).join('');
  return cut || all.replace(/[\s.,]+/g, '');
};
const latin = (s: string) => /[a-z]/.test(bare(s));
/** Greek letters α–ω in Latin ones, and spellings that vary made the same, to compare names across the two alphabets. */
const LAT = 'a,v,g,d,e,z,i,th,i,k,l,m,n,x,o,p,r,s,s,t,i,f,h,ps,o'.split(',');
const fold = (s: string) => s.replace(/[α-ω]/g, (c) => LAT[c.charCodeAt(0) - 945]).replace(/ch/g, 'h').replace(/o?[uy]|oi/g, 'i');
/**
 * Is the station Alexa plays the one that was asked for? By name, in Greek or Latin letters; two different frequencies are
 * two stations, but the same frequency alone proves nothing.
 * `phrase`: the request itself; the place it adds to the name may be in Alexa's name too.
 */
export function sameStation(asked: string, playing: string, phrase = asked): boolean {
  const f = (s: string) => parseFloat(s.match(FREQ)?.[0].replace(',', '.') || '0'), a = f(asked), b = f(playing);
  if (a && b && a !== b) return false;
  const want = bare(asked), two = latin(asked) !== latin(playing);
  return [bare(playing), bare(playing, plain(phrase.slice(asked.length)).split(' '))].some((x) => x === want || (two && fold(x) === fold(want)));
}
/** Alexa doesn't have the music service that was asked for (not linked, or not a service of this account). */
export const noService = (e: unknown) => (e as any)?.translation_key === 'invalid_music_provider' || /invalid.{0,20}provider/i.test(String((e as any)?.message || e));

/** This Echo refused Music Assistant recently: go straight to the fallback (checked again after a day). */
export function radioOnly(entity: string): boolean { const t = ls.get().ro?.[entity]; return !!t && Date.now() - t < DAY; }
export function markRadioOnly(entity: string, on = true) {
  const s = ls.get(); s.ro = s.ro || {};
  if (on) s.ro[entity] = Date.now(); else delete s.ro[entity];
  ls.set(s);
}
/** Ever needed the fallback (for the tag on the output and the notice). */
export function knownRadioOnly(entity: string): boolean { return !!ls.get().ro?.[entity]; }
export function noticeDismissed(): boolean { return !!ls.get().hide; }
export function dismissNotice() { const s = ls.get(); s.hide = true; ls.set(s); }

/** A refused command from Music Assistant's Alexa player (rather than a missing file or a bad request). */
export const refused = (e: unknown) => /command to the player failed|failed to perform|unavailable|not available|refus|timed? ?out|no response/i.test(String((e as any)?.message || e));
