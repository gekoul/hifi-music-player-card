// Echo speakers. Music Assistant can only play on an Echo through its own Alexa skill (which the user builds and
// exposes on a public https address). Without the skill, Music Assistant's Echo players refuse every command.
// The card then falls back to Alexa Media Player for radio: it asks Alexa to play the station by name.

import type { HomeAssistant } from './types';

const KEY = 'hifi_mpc_alexa';
const DAY = 24 * 3600e3;
export const SKILL_HELP = 'https://beta.music-assistant.io/player-support/alexa';

const ls = {
  get(): Record<string, any> { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } },
  set(v: Record<string, any>) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage blocked */ } },
};

/** An Echo / Alexa device: by its device's maker or model, or by its name. */
export function isEcho(hass: HomeAssistant | undefined, entity?: string): boolean {
  if (!hass || !entity) return false;
  const reg = hass.entities?.[entity];
  const dev = reg?.device_id ? hass.devices?.[reg.device_id] : undefined;
  if (dev && (/amazon/i.test(dev.manufacturer || '') || /echo|alexa/i.test(dev.model || ''))) return true;
  const name = `${entity} ${hass.states[entity]?.attributes?.friendly_name || ''} ${dev?.name_by_user || dev?.name || ''}`;
  return /\b(echo|alexa)\b|_echo_|echo_/i.test(name) && reg?.platform !== 'alexa_media';
}

const base = (s: string) => s.toLowerCase().replace(/^media_player\./, '').replace(/_\d+$/, '').replace(/[^a-z0-9Ͱ-Ͽ]/g, '');

/** The same Echo in Alexa Media Player (e.g. media_player.echo_pop next to Music Assistant's media_player.echo_pop_2). */
export function ampTwin(hass: HomeAssistant | undefined, entity?: string): string | undefined {
  if (!hass || !entity) return undefined;
  const reg = hass.entities?.[entity];
  const want = [base(entity), base(String(hass.states[entity]?.attributes?.friendly_name || ''))].filter(Boolean);
  const amp = Object.values(hass.entities || {}).filter((e) => e.platform === 'alexa_media' && e.entity_id.startsWith('media_player.') && e.entity_id !== entity);
  // same physical device first, then same name
  const same = reg?.device_id ? amp.find((e) => e.device_id === reg.device_id) : undefined;
  if (same) return same.entity_id;
  const hit = amp.find((e) => want.includes(base(e.entity_id)) || want.includes(base(String(hass.states[e.entity_id]?.attributes?.friendly_name || ''))));
  return hit?.entity_id;
}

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
