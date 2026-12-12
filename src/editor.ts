import { LitElement, css, html, nothing } from 'lit';
import { buildOutputs } from './discovery';
import { isEcho } from './alexa';
import { LANGS } from './localize';
import { CATALOGUE } from './themes/catalogue';
import type { CardConfig, HomeAssistant, OutputConfig } from './types';

type Tab = 'players' | 'library' | 'look' | 'layout' | 'controls';

const LABELS: Record<string, string> = {
  source: 'Which players to find', also: 'Also show these players', include: 'Only these players', exclude: 'Never show these players', include_areas: 'Only these areas', exclude_areas: 'Leave out these areas',
  prefer_music_assistant: 'Show Music Assistant players instead of duplicates', group_by: 'Group outputs by', show_unavailable: 'List offline players',
  browser_player: 'Add "This browser" as an output', default_output: 'Output selected on first load', output_helper: 'Sync output with an input_select helper (optional)',
  remember_output: 'Remember the chosen output in this browser', unavailable: 'Unavailable players',
  enabled: 'Show the media browser', sources: 'Sources (empty = all found)', start: 'Start folder (media-source path)', open: 'Drawer on load', height: 'Drawer height (px)',
  alexa_fallback: 'Echo speakers without Music Assistant\'s Alexa skill: play radio through Alexa Media Player',
  view: 'View', audio_only: 'Hide video and image files', cache_hours: 'Cache the folder tree for (hours)',
  theme: 'Theme', themes: 'Pinned themes, at the top of the theme menu (none ticked = the eight built-in)', theme_switch: 'Show the theme menu', theme_gallery: 'Offer every theme (All themes… in the menu)', remember_theme: 'Remember the theme per browser', mode: 'Colours (all themes)', accent: 'Accent colour (hex)',
  brand: 'Brand text (Console, top left)', model: 'Model text (Console, top right)', background: 'Background', fonts: 'Fonts', placeholder_art: 'Placeholder artwork URL',
  layout: 'Layout', max_height: 'Maximum height (px)', idle_text: 'Text when nothing plays',
  art: 'Artwork', spectrum: 'Spectrum', meters: 'Level meters / VU', seek: 'Seek bar', outputs: 'Output selector', switches: 'Switches (Console)', chips: 'Badges', volume: 'Volume knob', quality: 'Audio format (codec, resolution, bitrate)',
  back: 'Skip back (s)', forward: 'Skip forward (s)', step: 'Volume step (0–1)', max: 'Maximum volume (0–1)', confirm_timeout: 'Wait for the player to confirm volume (s)',
  visualizer: 'Visualiser', spectrum_style: 'Spectrum style', transitions: 'Animate track changes', haptics: 'Vibrate on key presses (phones)', radio_mode: 'Radio mode', reduced_motion: 'Reduced motion', pause_offscreen: 'Pause animation when off screen', language: 'Language',
};
const sel = (options: [string, string][]) => ({ select: { mode: 'dropdown', options: options.map(([value, label]) => ({ value, label })) } });
/** Every theme as [id, English name], in menu order (the editor is in English; the names are the translations' `en` entries). */
const THEME_NAMES = (): [string, string][] => CATALOGUE.map((x) => [x.id, LANGS.en[x.id] || x.id]);

export class HifiMusicPlayerCardEditor extends LitElement {
  static override properties = { hass: { attribute: false }, _config: { state: true }, _tab: { state: true }, _all: { state: true } };
  hass?: HomeAssistant;
  private _config!: CardConfig;
  private _tab: Tab = 'players';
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
    return this._form({ alexa_fallback: c.alexa_fallback !== false }, [{ name: 'alexa_fallback', selector: { boolean: {} } }],
      (v) => this._set(['alexa_fallback'], v.alexa_fallback ? undefined : false));
  }
  private _players(basic = false) {
    const c = this._config, manual = Array.isArray(c.outputs) || !!c.entity;
    const d = c.discovery || {};
    const found = this._found();
    const ov = d.overrides || {};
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
        ${found.map((o, i) => html`<div class="pl ${ov[o.id]?.hidden ? 'hid' : ''}">
          <span class="pid" title=${o.entity || ''}>${o.area ? html`<small>${o.area}</small>` : nothing}${o.entity}</span>
          <input type="text" .value=${ov[o.id]?.name || ''} placeholder=${o.name} aria-label="Name for ${o.entity}"
            @change=${(e: Event) => this._set(['discovery', 'overrides', o.id, 'name'], (e.target as HTMLInputElement).value.trim() || undefined)}>
          <button type="button" title="Move up" ?disabled=${i === 0} @click=${() => this._move(found.map((x) => x.id), i, -1)}>▲</button>
          <button type="button" title="Move down" ?disabled=${i === found.length - 1} @click=${() => this._move(found.map((x) => x.id), i, 1)}>▼</button>
          <button type="button" title=${ov[o.id]?.hidden ? 'Show' : 'Hide'} @click=${() => this._set(['discovery', 'overrides', o.id, 'hidden'], ov[o.id]?.hidden ? undefined : true)}>${ov[o.id]?.hidden ? 'Show' : 'Hide'}</button>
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
    const on = l !== false, data = { enabled: on, ...(typeof l === 'object' ? l : {}) } as Record<string, any>;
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
      ] : []),
    ], (v) => {
      const { enabled, ...rest } = v;
      if (!enabled) { this._set(['library'], false); return; }
      const clean: Record<string, any> = {};
      for (const [k, x] of Object.entries(rest)) if (x !== undefined && x !== '' && !(Array.isArray(x) && !x.length)) clean[k] = x;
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
  private _look() {
    return html`${this._form({ ...this._config, theme_switch: this._config.theme_switch !== false, theme_gallery: this._config.theme_gallery !== false, remember_theme: this._config.remember_theme !== false }, [
      { name: 'theme', selector: sel(THEME_NAMES()) },
      { name: 'themes', selector: { select: { multiple: true, mode: 'list', options: THEME_NAMES().map(([value, label]) => ({ value, label })) } } },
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
`;
}

if (!customElements.get('hifi-music-player-card-editor')) customElements.define('hifi-music-player-card-editor', HifiMusicPlayerCardEditor);
