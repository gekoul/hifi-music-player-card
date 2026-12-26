import en from './translations/en.json';
import el from './translations/el.json';
import de from './translations/de.json';
import fr from './translations/fr.json';
import es from './translations/es.json';
import it from './translations/it.json';
import type { HomeAssistant } from './types';

/** To add a language: copy en.json to <code>.json, translate the values, add it here and to the editor's list. */
export const LANGS: Record<string, Record<string, string>> = { en, el, de, fr, es, it };
export type Key = keyof typeof en;

export function localizer(hass?: HomeAssistant, forced?: string) {
  const lang = (forced || hass?.locale?.language || hass?.language || 'en').split('-')[0];
  const table = LANGS[lang] || en;
  return (key: Key, vars?: Record<string, string | number>) => {
    let s = table[key] ?? (en as Record<string, string>)[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, () => String(v));
    return s;
  };
}
export type Localize = ReturnType<typeof localizer>;
