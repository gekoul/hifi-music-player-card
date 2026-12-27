import { LitElement, css, html, nothing } from 'lit';
import { buildOutputs } from './discovery';
import { isEcho } from './alexa';
import { LANGS } from './localize';
import { CATALOGUE, themeIdOf } from './themes/catalogue';
import { THEMES } from './themes/registry';
import { THEME_TAGS, type ThemeTag } from './themes/types';
import { galleryMatches } from './gallery';
import type { Localize } from './localize';
import type { CardConfig, HomeAssistant, Output, OutputConfig } from './types';

type Tab = 'players' | 'library' | 'look' | 'layout' | 'controls';

const LABELS: Record<string, string> = {
  source: 'Which players to find', also: 'Also show these players', include: 'Only these players', exclude: 'Never show these players', include_areas: 'Only these areas', exclude_areas: 'Leave out these areas',
  prefer_music_assistant: 'Show Music Assistant players instead of duplicates', group_by: 'Group outputs by', show_unavailable: 'List offline players',
  browser_player: 'Add "This browser" as an output', default_output: 'Output selected on first load', output_helper: 'Sync output with an input_select helper (optional)',
  remember_output: 'Remember the chosen output in this browser', unavailable: 'Unavailable players',
  enabled: 'Show the media browser', sources: 'Sources (empty = all found)', start: 'Start folder (media-source path)', open: 'Drawer on load', height: 'Drawer height (px)',
  alexa_fallback: 'Echo speakers without Music Assistant\'s Alexa skill: play stations and mixes through Alexa',
  alexa_music: 'Music service for mixes on an Echo (linked in the Alexa app; you can type another one\'s id, such as DEEZER)',
  view: 'View', audio_only: 'Hide video and image files', cache_hours: 'Cache the folder tree for (hours)', refresh_minutes: 'Check for new sources every (minutes; 0 = no timer)',
  theme: 'Theme', themes: 'Pinned themes, at the top of the theme menu (none ticked = the eight built-in)', theme_switch: 'Show the theme menu', theme_gallery: 'Offer every theme (All themes… in the menu)', remember_theme: 'Remember the theme per browser', mode: 'Colours (all themes)', accent: 'Accent colour (hex)',
  brand: 'Brand text (Console, top left)', model: 'Model text (Console, top right)', background: 'Background', fonts: 'Fonts', placeholder_art: 'Placeholder artwork URL',
  layout: 'Layout', max_height: 'Maximum height (px)', idle_text: 'Text when nothing plays', wall_mode: 'Wall tablet: full-screen view after minutes without a touch (0 = off)',
  art: 'Artwork', spectrum: 'Spectrum', meters: 'Level meters / VU', seek: 'Seek bar', outputs: 'Output selector', switches: 'Switches (Console)', chips: 'Badges', volume: 'Volume knob', quality: 'Audio format (codec, resolution, bitrate)',
  back: 'Skip back (s)', forward: 'Skip forward (s)', step: 'Volume step (0–1)', max: 'Maximum volume (0–1)', confirm_timeout: 'Wait for the player to confirm volume (s)',
  crossfade: 'Crossfade on This browser (s, 0 = off)',
  visualizer: 'Visualiser', spectrum_style: 'Spectrum style', transitions: 'Animate track changes', haptics: 'Vibrate on key presses (phones)', radio_mode: 'Radio mode', reduced_motion: 'Reduced motion', pause_offscreen: 'Pause animation when off screen', language: 'Language',
};
const sel = (options: [string, string][]) => ({ select: { mode: 'dropdown', options: options.map(([value, label]) => ({ value, label })) } });
/** Every theme as [id, English name], in menu order (the editor is in English; the names are the translations' `en` entries). */
const THEME_NAMES = (): [string, string][] => CATALOGUE.map((x) => [x.id, LANGS.en[x.id] || x.id]);
/** The editor's texts for the theme gallery: the English translations the card's gallery uses. */
const EN = ((k: string, p?: Record<string, string>) => Object.entries(p || {}).reduce((s, [a, b]) => s.replace(`{${a}}`, () => b), (LANGS.en as Record<string, string>)[k] || k)) as unknown as Localize;
const PIN = html`<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M15 3l6 6-2.5.8-4 4 .7 4.7-2 2-4-4-5.2 5.2-1-1L8.2 15.5l-4-4 2-2 4.7.7 4-4z"/></svg>`;
/** Arrow keys between the gallery's tiles (up and down by a row of the grid). */
const tileKeys = (e: KeyboardEvent) => {
  const bs = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.em')], i = bs.indexOf(e.target as HTMLElement);
  if (i < 0) return;
  const cols = Math.max(1, bs.filter((x) => x.offsetTop === bs[0].offsetTop).length);
  const to = ({ ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols } as Record<string, number>)[e.key];
  if (to === undefined) return;
  e.preventDefault(); bs[Math.min(Math.max(to, 0), bs.length - 1)].focus();
};

export class HifiMusicPlayerCardEditor extends LitElement {
  static override properties = { hass: { attribute: false }, _config: { state: true }, _tab: { state: true }, _all: { state: true }, _tq: { state: true }, _ttag: { state: true } };
  hass?: HomeAssistant;
  private _config!: CardConfig;
  private _tab: Tab = 'players';
  /** the theme gallery's search and style filter */
  private _tq = '';
  private _ttag = '';
  /** basic page or every setting (remembered per browser) */
  private _all = (() => { try { return localStorage.getItem('hifi_mpc_editor') === 'all'; } catch { return false; } })();
  private _setAll(v: boolean) { this._all = v; try { localStorage.setItem('hifi_mpc_editor', v ? 'all' : 'basic'); } catch { /* not kept */ } }

  setConfig(c: CardConfig) { this._config = { ...c }; }

  override connectedCallback() {
    super.connectedCallback();
    // make sure HA's form elements are loaded (they are lazy-loaded by the frontend)
    void (async () => {
      if (customElements.get('ha-form') && customElements.get('ha-entity-picker')) return;
      try { const h = await (window as any).loadCardHelpers?.(); const c = await h?.createCardElement({ type: 'entities', entities: [] }); await c?.constructor?.getConfigElement?.(); } catch { /* best effort */ }
      this.requestUpdate();
    })();
  }

  private _emit(c: CardConfig) {
    this._config = c;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: c }, bubbles: true, composed: true }));
  }
  // Both setters remove cleared fields so the card can apply its defaults.
  // Preserve explicit false values because they can override enabled defaults.
  private _set(path: string[], v: unknown) {
    const c: any = structuredClone(this._config);
    let o = c;
    path.slice(0, -1).forEach((k) => { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; });
    const last = path[path.length - 1];
    if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) delete o[last]; else o[last] = v;
    this._emit(c);
  }
  private _form(data: Record<string, any>, schema: any[], onChange: (v: Record<string, any>) => void) {
    return html`<ha-form .hass=${this.hass} .data=${data} .schema=${schema} .computeLabel=${(s: any) => LABELS[s.name] || s.name}
      @value-changed=${(e: CustomEvent) => onChange(e.detail.value)}></ha-form>`;
  }
  private _merge(base: string[] | null, v: Record<string, any>) {
    const c: any = structuredClone(this._config);
    let o = c;
    (base || []).forEach((k) => { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; });
    for (const [k, x] of Object.entries(v)) { if (x === undefined || x === '' || (Array.isArray(x) && !x.length)) delete o[k]; else o[k] = x; }
    this._emit(c);
  }

  // ── tabs ──
  private _found() {
    const c = this._config, d = c.discovery || {};
    if (!this.hass || Array.isArray(c.outputs) || c.entity) return [];
    return buildOutputs(this.hass, { ...c, discovery: { ...d, overrides: Object.fromEntries(Object.entries(d.overrides || {}).map(([k, v]) => [k, { ...v, hidden: false }])) }, browser_player: false });
  }
  /** the Echo switch, shown when an Echo is among the players */
  private _echoSwitch(force = false) {
    const c = this._config, ents = Array.isArray(c.outputs) ? c.outputs.map((o) => o.entity) : c.entity ? [c.entity] : this._found().map((o) => o.entity);
    if (!force && !ents.some((e) => isEcho(this.hass, e))) return nothing;
    const on = c.alexa_fallback !== false;
    return this._form({ alexa_fallback: on, alexa_music: c.alexa_music || 'SPOTIFY' }, [{ name: 'alexa_fallback', selector: { boolean: {} } },
      ...(on ? [{ name: 'alexa_music', selector: { select: { mode: 'dropdown', custom_value: true, options: [{ value: 'SPOTIFY', label: 'Spotify' }, { value: 'none', label: 'None (radio only)' }] } } }] : [])],
    (v) => this._merge(null, { alexa_fallback: v.alexa_fallback ? undefined : false, alexa_music: !v.alexa_music || v.alexa_music === 'SPOTIFY' ? undefined : v.alexa_music }));
  }
  private _players(basic = false) {
    const c = this._config, manual = Array.isArray(c.outputs) || !!c.entity;
    const d = c.discovery || {};
    const found = this._found();
    const ov = d.overrides || {};
    // an Echo's own player is hidden along with the Music Assistant player it stands in for, until it is shown itself
    const hid = (o: Output) => ov[o.id]?.hidden ?? (o.alt ? ov[o.alt]?.hidden : undefined);
    return html`
      <div class="row"><span class="lab">Outputs</span>
        <div class="seg">
          <button type="button" class=${manual ? '' : 'on'} @click=${() => { const n: any = { ...c, outputs: 'auto' }; delete n.entity; this._emit(n); }}>Find automatically</button>
          <button type="button" class=${manual ? 'on' : ''} @click=${() => { const n: any = { ...c, outputs: (found.length ? found : []).map((o) => ({ entity: o.entity, name: o.name })) }; delete n.entity; this._emit(n); }}>Choose by hand</button>
        </div></div>
      ${manual ? this._manual() : html`
        ${basic ? nothing : this._form(d, [
          { name: 'source', selector: sel([['auto', 'Automatic: Music Assistant players if installed, otherwise speakers'], ['music_assistant', 'Music Assistant players only'], ['speakers', 'Anything that looks like a speaker'], ['all', 'Every media player']]) },
          { name: 'also', selector: { entity: { multiple: true, filter: { domain: 'media_player' } } } },
          { name: 'exclude', selector: { entity: { multiple: true, filter: { domain: 'media_player' } } } },
          { name: 'include_areas', selector: { area: { multiple: true } } },
          { name: 'exclude_areas', selector: { area: { multiple: true } } },
          { name: 'group_by', selector: sel([['area', 'Area'], ['integration', 'Integration'], ['none', 'No groups']]) },
          { name: 'prefer_music_assistant', selector: { boolean: {} } },
          { name: 'show_unavailable', selector: { boolean: {} } },
        ], (v) => this._merge(['discovery'], v))}
        <div class="sub">Players found (${found.length}) — rename, hide or reorder</div>
        ${found.map((o, i) => html`<div class="pl ${hid(o) ? 'hid' : ''}">
          <span class="pid" title=${o.entity || ''}>${o.area ? html`<small>${o.area}</small>` : nothing}${o.entity}</span>
          <input type="text" .value=${ov[o.id]?.name || ''} placeholder=${o.name} aria-label="Name for ${o.entity}"
            @change=${(e: Event) => this._set(['discovery', 'overrides', o.id, 'name'], (e.target as HTMLInputElement).value.trim() || undefined)}>
          <button type="button" title="Move up" ?disabled=${i === 0} @click=${() => this._move(found.map((x) => x.id), i, -1)}>▲</button>
          <button type="button" title="Move down" ?disabled=${i === found.length - 1} @click=${() => this._move(found.map((x) => x.id), i, 1)}>▼</button>
          <button type="button" title=${hid(o) ? 'Show' : 'Hide'} @click=${() => this._set(['discovery', 'overrides', o.id, 'hidden'], !hid(o) ? true : o.alt && ov[o.alt]?.hidden ? false : undefined)}>${hid(o) ? 'Show' : 'Hide'}</button>
        </div>`)}`}
      ${basic ? html`${manual ? nothing : this._form(c, [{ name: 'browser_player', selector: { boolean: {} } }], (v) => this._merge(null, v))}${this._echoSwitch()}` : html`${this._echoSwitch(true)}${this._form(c, [
        ...(manual ? [] : [{ name: 'browser_player', selector: { boolean: {} } }]),
        { name: 'default_output', selector: { text: {} } },
        { name: 'remember_output', selector: { boolean: {} } },
        { name: 'unavailable', selector: sel([['dim', 'Dim'], ['hide', 'Hide']]) },
        { name: 'output_helper', selector: { entity: { filter: { domain: 'input_select' } } } },
      ], (v) => this._merge(null, v))}`}`;
  }
  private _move(ids: string[], i: number, d: number) {
    const order = [...ids];
    const [x] = order.splice(i, 1); order.splice(i + d, 0, x);
    const c: any = structuredClone(this._config);
    c.discovery = c.discovery || {}; c.discovery.overrides = c.discovery.overrides || {};
    order.forEach((id, k) => { c.discovery.overrides[id] = { ...(c.discovery.overrides[id] || {}), order: k }; });
    this._emit(c);
  }
  private _manual() {
    const list: OutputConfig[] = Array.isArray(this._config.outputs) ? this._config.outputs : this._config.entity ? [{ entity: this._config.entity }] : [];
    const put = (l: OutputConfig[]) => { const n: any = { ...this._config, outputs: l }; delete n.entity; this._emit(n); };
    return html`${list.map((o, i) => html`<div class="mo">
      ${o.browser ? html`<span class="pid">This browser</span>` : html`<ha-selector .hass=${this.hass} .selector=${{ entity: { filter: { domain: 'media_player' } } }} .value=${o.entity}
        @value-changed=${(e: CustomEvent) => { const l = [...list]; l[i] = { ...o, entity: e.detail.value }; put(l); }}></ha-selector>`}
      <input type="text" .value=${o.name || ''} placeholder="Name" aria-label="Name" @change=${(e: Event) => { const l = [...list]; l[i] = { ...o, name: (e.target as HTMLInputElement).value.trim() || undefined }; put(l); }}>
      <button type="button" title="Move up" ?disabled=${i === 0} @click=${() => { const l = [...list]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; put(l); }}>▲</button>
      <button type="button" title="Remove" @click=${() => put(list.filter((_, k) => k !== i))}>✕</button>
    </div>`)}
    <div class="adds"><button type="button" class="add" @click=${() => put([...list, { entity: '' }])}>+ Add player</button>
      ${list.some((o) => o.browser) ? nothing : html`<button type="button" class="add" @click=${() => put([...list, { browser: true, name: 'This browser' }])}>+ Add "This browser"</button>`}</div>`;
  }
  private _library() {
    const l = this._config.library;
    const on = l !== false, data = { enabled: on, refresh_minutes: 60, ...(typeof l === 'object' ? l : {}) } as Record<string, any>;
    const srcs = Array.isArray(data.sources) ? data.sources : [];
    return html`${this._form({ ...data, sources: srcs }, [
      { name: 'enabled', selector: { boolean: {} } },
      ...(on ? [
        { name: 'sources', selector: { select: { multiple: true, mode: 'list', options: [
          { value: 'folders', label: 'Local and network-share folders' }, { value: 'music_assistant', label: 'Music Assistant library' },
          { value: 'jellyfin', label: 'Jellyfin' }, { value: 'plex', label: 'Plex' }, { value: 'dlna', label: 'DLNA / UPnP servers' }, { value: 'radio', label: 'Radio Browser' }] } } },
        { name: 'start', selector: { text: {} } },
        { name: 'open', selector: sel([['collapsed', 'Collapsed'], ['expanded', 'Open']]) },
        { name: 'view', selector: sel([['columns', 'Columns'], ['list', 'List']]) },
        { name: 'height', selector: { number: { min: 200, max: 1200, step: 10, mode: 'box' } } },
        { name: 'audio_only', selector: { boolean: {} } },
        { name: 'cache_hours', selector: { number: { min: 0, max: 168, mode: 'box' } } },
        { name: 'refresh_minutes', selector: { number: { min: 0, max: 1440, mode: 'box' } } },
      ] : []),
    ], (v) => {
      const { enabled, ...rest } = v;
      if (!enabled) { this._set(['library'], false); return; }
      const clean: Record<string, any> = {};
      for (const [k, x] of Object.entries(rest)) if (!(k === 'refresh_minutes' && x === 60) && x !== undefined && x !== '' && !(Array.isArray(x) && !x.length)) clean[k] = x;
      this._set(['library'], Object.keys(clean).length ? clean : undefined);
    })}
    ${on ? this._folders() : nothing}
    <p class="hint">Network shares (Samba/NFS) are added once in Home Assistant: Settings → System → Storage → Add network storage, usage "Media". They then appear under Folders.</p>`;
  }
  /** Pinned folders at the top of the drawer */
  private _folders() {
    const l = this._config.library, cur = typeof l === 'object' ? l : {};
    const list = cur.folders || [];
    const put = (f: { path: string; name?: string }[]) => this._set(['library'], { ...cur, folders: f.length ? f : undefined });
    const edit = (i: number, k: 'path' | 'name', v: string) => { const f = list.map((x) => ({ ...x })); (f[i] as any)[k] = v.trim() || undefined; put(f.filter((x) => x.path !== undefined)); };
    return html`<div class="sub">Pinned folders</div>
      ${list.map((f, i) => html`<div class="mo fo">
        <input type="text" .value=${f.path || ''} placeholder="media-source://media_source/local/Music" aria-label="Folder path" @change=${(e: Event) => edit(i, 'path', (e.target as HTMLInputElement).value)}>
        <input type="text" class="nm" .value=${f.name || ''} placeholder="Name" aria-label="Folder name" @change=${(e: Event) => edit(i, 'name', (e.target as HTMLInputElement).value)}>
        <button type="button" title="Move up" ?disabled=${i === 0} @click=${() => { const f2 = [...list]; [f2[i - 1], f2[i]] = [f2[i], f2[i - 1]]; put(f2); }}>▲</button>
        <button type="button" title="Remove" aria-label="Remove ${f.name || f.path}" @click=${() => put(list.filter((_, k) => k !== i))}>✕</button>
      </div>`)}
      <div class="adds"><button type="button" class="add" @click=${() => put([...list, { path: '' }])}>+ Add folder</button></div>
      <p class="hint">A path from Home Assistant's media browser, e.g. <code>media-source://media_source/local/Music</code>.</p>`;
  }
  /** Accent colour: colour picker plus the value as text */
  private _accent() {
    const a = this._config.accent, hex = typeof a === 'string' && /^#[0-9a-f]{6}$/i.test(a) ? a : '';
    const set = (v: string) => this._set(['accent'], v.trim() || undefined);
    return html`<div class="row acc"><span class="lab">Accent colour</span>
      <span class="accv">
        <input type="color" .value=${hex || '#2ee6c8'} aria-label="Accent colour" @input=${(e: Event) => set((e.target as HTMLInputElement).value)}>
        <input type="text" .value=${a === undefined ? '' : String(a)} placeholder="Theme default" aria-label="Accent colour value" @change=${(e: Event) => set((e.target as HTMLInputElement).value)}>
        ${a === undefined ? nothing : html`<button type="button" class="add" @click=${() => set('')}>Default</button>`}
      </span></div>`;
  }
  private _basic() {
    const l = this._config.library, on = l !== false;
    return html`
      ${this._form(this._config, [{ name: 'theme', selector: sel(THEME_NAMES()) }], (v) => this._merge(null, v))}
      ${this._accent()}
      <div class="sub">Players</div>
      ${this._players(true)}
      <div class="sub">Media browser</div>
      ${this._form({ enabled: on }, [{ name: 'enabled', selector: { boolean: {} } }], (v) => this._set(['library'], v.enabled ? (typeof l === 'object' ? l : undefined) : false))}
      ${on ? this._folders() : nothing}`;
  }
  /**
   * The card's themes without YAML: a strip of the pinned ones (`themes`, in menu order: arrows reorder, ✕ unpins) and a
   * gallery of every theme, as on the card: a tap makes a theme the default (`theme`), the pin key pins it.
   */
  private _themePicker() {
    const c = this._config, all = CATALOGUE.map((x) => x.id) as string[];
    const pinned = [...new Set((c.themes || []).map(themeIdOf))].filter((x) => all.includes(x));
    const pins = pinned.length ? pinned : THEMES.map((x) => x.id as string);
    const offered = c.theme_gallery === false ? pins : all, want = themeIdOf(c.theme);
    const def = offered.includes(want) ? want : pins[0];
    const setPins = (p: string[]) => this._set(['themes'], p);
    const move = (i: number, d: number) => { const p = [...pinned]; [p[i], p[i + d]] = [p[i + d], p[i]]; setPins(p); };
    const sw = (id: string) => html`<span class="sw">${(CATALOGUE.find((x) => x.id === id)?.swatch || []).map((k) => html`<i style="background:${k}"></i>`)}</span>`;
    const badge = html`<span class="dflt">default</span>`;
    const list = galleryMatches({ t: EN, themes: CATALOGUE, query: this._tq, tag: this._ttag });
    return html`<div class="sub">Pinned themes <span class="hint">at the top of the theme menu, in this order</span></div>
      <div class="pins">${pinned.length ? pinned.map((id, i) => html`<span class="pc">${sw(id)}${EN(id as any)}${id === def ? badge : nothing}
        <button type="button" aria-label="Move ${EN(id as any)} earlier" ?disabled=${i === 0} @click=${() => move(i, -1)}>‹</button>
        <button type="button" aria-label="Move ${EN(id as any)} later" ?disabled=${i === pinned.length - 1} @click=${() => move(i, 1)}>›</button>
        <button type="button" aria-label="Unpin ${EN(id as any)}" @click=${() => setPins(pinned.filter((x) => x !== id))}>✕</button></span>`)
        : html`<p class="hint">None pinned: the theme menu lists the eight built-in themes.</p>`}</div>
      ${want && c.theme && !offered.includes(want) ? html`<p class="hint warn">With "Offer every theme" off, the card uses ${EN(def as any)} (the first pinned theme) instead of ${EN(want as any)}.</p>` : nothing}
      <div class="sub">All themes <span class="hint">tap a tile to make it the default; the pin key pins it</span></div>
      <input class="tq" type="search" .value=${this._tq} placeholder=${EN('gallery_search')} aria-label=${EN('gallery_search')} @input=${(e: Event) => { this._tq = (e.target as HTMLInputElement).value; }}>
      <div class="tags" role="group" aria-label=${EN('gallery_styles')}>${(['', ...THEME_TAGS] as ('' | ThemeTag)[]).map((g) => html`<button type="button" class=${this._ttag === g ? 'on' : ''}
        aria-pressed=${this._ttag === g} @click=${() => { this._ttag = g; }}>${g ? EN(`tag_${g}`) : EN('gallery_any')}</button>`)}</div>
      ${this._tq || this._ttag ? html`<p class="hint" role="status">${list.length ? EN('gallery_found', { n: String(list.length) }) : EN('gallery_none')}</p>` : nothing}
      <div class="eg" role="list" aria-label="All themes" @keydown=${tileKeys}>${list.map((x) => { const on = pinned.includes(x.id); return html`<div role="listitem" class="et ${x.id === def ? 'd' : ''}">
        <button type="button" class="em" aria-pressed=${x.id === def} aria-label="${EN(x.id)}: make it the default" @click=${() => this._set(['theme'], x.id)}>${sw(x.id)}
          <span class="nm2">${EN(x.id)}${x.id === def ? badge : nothing}</span></button>
        <button type="button" class="pk ${on ? 'on' : ''}" aria-pressed=${on} aria-label="Pin ${EN(x.id)}" @click=${() => setPins(on ? pinned.filter((p) => p !== x.id) : [...pinned, x.id])}>${PIN}</button>
      </div>`; })}</div>`;
  }
  private _look() {
    return html`${this._themePicker()}${this._form({ ...this._config, theme_switch: this._config.theme_switch !== false, theme_gallery: this._config.theme_gallery !== false, remember_theme: this._config.remember_theme !== false }, [
      { name: 'theme_switch', selector: { boolean: {} } },
      { name: 'theme_gallery', selector: { boolean: {} } },
      { name: 'remember_theme', selector: { boolean: {} } },
      { name: 'mode', selector: sel([['dark', 'Dark'], ['light', 'Light'], ['auto', 'Follow Home Assistant']]) },
      { name: 'brand', selector: { text: {} } },
      { name: 'model', selector: { text: {} } },
      { name: 'background', selector: sel([['theme', 'Theme panel'], ['card', 'Card background'], ['transparent', 'Transparent']]) },
      { name: 'fonts', selector: sel([['web', 'Web fonts (Google Fonts)'], ['system', 'System fonts (offline)']]) },
      { name: 'placeholder_art', selector: { text: {} } },
    ], (v) => this._merge(null, v))}${this._accent()}`;
  }
  private _layoutTab() {
    const s = this._config.show || {};
    return html`${this._form(this._config, [
      { name: 'layout', selector: sel([['auto', 'Automatic (by width)'], ['wide', 'Wide'], ['compact', 'Compact'], ['mini', 'Mini']]) },
      { name: 'max_height', selector: { number: { min: 120, max: 1200, mode: 'box' } } },
      { name: 'idle_text', selector: { text: {} } },
      { name: 'wall_mode', selector: { number: { min: 0, max: 120, step: 1, mode: 'box' } } },
    ], (v) => this._merge(null, v))}
    <div class="sub">Shown parts</div>
    ${this._form(Object.fromEntries(['art', 'spectrum', 'meters', 'seek', 'outputs', 'switches', 'chips', 'volume', 'quality'].map((k) => [k, (s as any)[k] !== false])),
      ['art', 'spectrum', 'meters', 'seek', 'outputs', 'switches', 'chips', 'volume', 'quality'].map((name) => ({ name, selector: { boolean: {} } })),
      (v) => { const n: Record<string, boolean> = {}; Object.entries(v).forEach(([k, x]) => { if (x === false) n[k] = false; }); this._set(['show'], Object.keys(n).length ? n : undefined); })}`;
  }
  private _controls() {
    return html`${this._form(this._config.skip || {}, [
      { name: 'back', selector: { number: { min: 1, max: 120, mode: 'box' } } },
      { name: 'forward', selector: { number: { min: 1, max: 300, mode: 'box' } } },
    ], (v) => this._merge(['skip'], v))}
    ${this._form(this._config.volume || {}, [
      { name: 'step', selector: { number: { min: 0.01, max: 0.2, step: 0.01, mode: 'box' } } },
      { name: 'max', selector: { number: { min: 0.05, max: 1, step: 0.05, mode: 'box' } } },
      { name: 'confirm_timeout', selector: { number: { min: 1, max: 60, mode: 'box' } } },
    ], (v) => this._merge(['volume'], v))}
    ${this._form({ crossfade: this._config.crossfade ?? 0 }, [
      { name: 'crossfade', selector: { number: { min: 0, max: 12, step: 1, mode: 'box' } } },
    ], (v) => this._merge(null, { crossfade: Math.min(12, Math.max(0, Number(v.crossfade) || 0)) }))}
    ${this._form({ ...this._config, transitions: this._config.transitions !== false, haptics: this._config.haptics !== false, pause_offscreen: this._config.pause_offscreen !== false }, [
      { name: 'visualizer', selector: sel([['auto', 'Real levels only'], ['animated', 'Animate when no real levels'], ['off', 'Off']]) },
      { name: 'spectrum_style', selector: sel([['bars', 'Bars'], ['led', 'LED dots'], ['mirror', 'Mirror']]) },
      { name: 'radio_mode', selector: sel([['auto', 'Stream information on the meters'], ['off', 'Off']]) },
      { name: 'transitions', selector: { boolean: {} } },
      { name: 'haptics', selector: { boolean: {} } },
      { name: 'pause_offscreen', selector: { boolean: {} } },
      { name: 'language', selector: sel([['', 'Home Assistant language'], ['en', 'English'], ['el', 'Ελληνικά'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano']]) },
    ], (v) => this._merge(null, v))}`;
  }

  protected override render() {
    if (!this._config) return nothing;
    const tabs: [Tab, string][] = [['players', 'Players'], ['library', 'Library'], ['look', 'Look'], ['layout', 'Layout'], ['controls', 'Controls']];
    const mode = html`<div class="row top"><span class="hint">${this._all ? 'Every setting' : 'The main settings. Everything else keeps its default.'}</span>
      <div class="seg"><button type="button" class=${this._all ? '' : 'on'} aria-pressed=${!this._all} @click=${() => this._setAll(false)}>Basic</button>
        <button type="button" class=${this._all ? 'on' : ''} aria-pressed=${this._all} @click=${() => this._setAll(true)}>All settings</button></div></div>`;
    if (!this._all) return html`${mode}<div class="body">${this._basic()}</div>`;
    return html`${mode}<div class="tabs" role="tablist">${tabs.map(([k, l]) => html`<button type="button" role="tab" aria-selected=${this._tab === k} class=${this._tab === k ? 'on' : ''} @click=${() => { this._tab = k; }}>${l}</button>`)}</div>
      <div class="body">${this._tab === 'players' ? this._players() : this._tab === 'library' ? this._library() : this._tab === 'look' ? this._look() : this._tab === 'layout' ? this._layoutTab() : this._controls()}</div>`;
  }

  static override styles = css`
:host{display:block}
.tabs{display:flex;gap:4px;border-bottom:1px solid var(--divider-color);margin-bottom:12px;overflow-x:auto}
.tabs button{border:none;background:none;padding:10px 12px;font:500 14px var(--paper-font-body1_-_font-family,inherit);color:var(--secondary-text-color);cursor:pointer;border-bottom:2px solid transparent}
.tabs button.on{color:var(--primary-color);border-bottom-color:var(--primary-color)}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.lab{font-weight:500}
.seg{display:flex;border:1px solid var(--divider-color);border-radius:8px;overflow:hidden}
.seg button{border:none;background:none;padding:8px 12px;cursor:pointer;color:var(--primary-text-color)}
.seg button.on{background:var(--primary-color);color:var(--text-primary-color,#fff)}
.sub{margin:16px 0 8px;font-weight:500;color:var(--secondary-text-color)}
.pl,.mo{display:flex;align-items:center;gap:6px;margin-bottom:6px}
.pl.hid{opacity:.5}
.pid{flex:1;min-width:0;font-size:12px;color:var(--secondary-text-color);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:flex;flex-direction:column}
.pid small{font-size:10px;opacity:.8}
.mo ha-selector{flex:1;min-width:0}
input[type=text]{flex:1;min-width:0;padding:8px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);font:inherit}
.pl button,.mo button,.add{border:1px solid var(--divider-color);background:none;border-radius:6px;padding:6px 8px;cursor:pointer;color:var(--primary-text-color)}
.pl button:disabled,.mo button:disabled{opacity:.3;cursor:default}
.adds{display:flex;gap:8px;margin:8px 0 16px}
.hint{font-size:12px;color:var(--secondary-text-color);margin:0}
.row.top{margin-bottom:16px}
.fo .nm{flex:0 0 30%}
.acc .accv{display:flex;align-items:center;gap:8px;flex:1;justify-content:flex-end}
.acc .accv input[type=text]{flex:0 1 160px}
input[type=color]{width:40px;height:34px;padding:2px;border:1px solid var(--divider-color);border-radius:6px;background:none;cursor:pointer}
code{font-size:11px}
ha-form{display:block;margin-bottom:12px}
.sub .hint{display:inline;font-weight:400;margin-left:4px}
.hint.warn{color:var(--warning-color,#b26a00);margin:4px 0 8px}
.pins{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px}
.pc{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--divider-color);border-radius:16px;padding:2px 4px 2px 8px;font-size:13px}
.pc button{border:none;background:none;color:var(--secondary-text-color);cursor:pointer;min-width:28px;min-height:28px;border-radius:14px;font-size:15px}
.pc button:disabled{opacity:.3;cursor:default}
.sw{display:inline-flex;width:24px;height:12px;border-radius:3px;overflow:hidden;flex:none}.sw i{flex:1}
.dflt{font-size:11px;padding:1px 6px;border-radius:8px;background:var(--primary-color);color:var(--text-primary-color,#fff)}
input[type=search].tq{width:100%;box-sizing:border-box;padding:8px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);font:inherit}
.tags{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
.tags button{border:1px solid var(--divider-color);background:none;border-radius:14px;padding:4px 10px;min-height:28px;cursor:pointer;color:var(--primary-text-color);font:inherit;font-size:12px}
.tags button.on{background:var(--primary-color);border-color:var(--primary-color);color:var(--text-primary-color,#fff)}
.eg{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;margin:4px 0 16px}
.et{position:relative;border:1px solid var(--divider-color);border-radius:10px;overflow:hidden;content-visibility:auto;contain-intrinsic-size:auto 84px}
.et.d{border:2px solid var(--primary-color)}
.em{display:flex;flex-direction:column;width:100%;border:none;background:none;padding:0;cursor:pointer;color:var(--primary-text-color);font:inherit;text-align:left}
.em .sw{width:100%;height:44px;border-radius:0}
.em .nm2{display:flex;justify-content:space-between;align-items:center;gap:4px;padding:6px 8px;font-size:13px}
.pk{position:absolute;top:6px;right:6px;width:28px;height:28px;border-radius:14px;border:none;background:rgba(0,0,0,.55);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center}
.pk.on{background:#fff;color:#111;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
.em:focus-visible,.pk:focus-visible,.pc button:focus-visible,.tags button:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
`;
}

if (!customElements.get('hifi-music-player-card-editor')) customElements.define('hifi-music-player-card-editor', HifiMusicPlayerCardEditor);
