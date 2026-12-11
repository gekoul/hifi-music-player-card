# Architecture

One ES module, `dist/hifi-music-player-card.js`, built by Rollup from `src/` (TypeScript, Lit 3). It defines three custom elements: `hifi-music-player-card`, `hifi-music-player-card-editor` and `hifi-library` (the media browser drawer), and registers the card in `window.customCards`.

## Modules

| File | Role |
| --- | --- |
| `hifi-music-player-card.ts` | The card (LitElement). Config, output selection, layout choice, view model (`_vm()`), actions (play, volume, seek), the frame loop that draws times, meters and spectrum, radio mode, connecting/error states. |
| `themes.ts` | The layouts every theme shares: `compact` (tablet) and `mini` (phone row). Their root carries `data-theme=<id>` for a theme's own rules. |
| `themes/types.ts` | `VM` (everything a theme draws from: player state and the actions its controls call), `Status`, `ThemeId`, `ThemeMeta` and `THEME_TAGS` (a theme's catalogue entry and the fixed style tags), and `ThemeDef` / `FrameCtx` / `TickCtx` (what a theme's code declares). |
| `themes/catalogue.ts` | `CATALOGUE`: one `ThemeMeta` per theme, in menu order, without the themes' code: id, aliases, menu swatch, default accent, style tags. The menu, the editor, the configuration and the tests read it. `metaOf(id)` looks one up; `themeIdOf(name)` turns a configured or saved name into an id (aliases such as `aurora` → `aura`). |
| `themes/registry.ts` | `THEMES`: one `ThemeDef` per theme, in the catalogue's order (the first is the fallback): wide stage height, meter bands, VU needles, phone output-picker style, radio clock and colours, the wide template, and optional `frame` / `tick` hooks the card's loops call (the Reel's counter, tape packs and turning reels, the Cassette counter). `themeOf(id)` looks one up. The card reads everything theme-specific from here; it has no `_theme === '…'` checks. |
| `themes/<id>/` | One folder per theme (`streamer`, `console`, `helm`, `reel`, `winamp`, `vinyl`, `cassette`, `aura`): `meta.ts` holds its catalogue entry; `index.ts` holds the wide template and the theme's `ThemeDef` (Reel: also the reel geometry and its frame/tick hooks; Cassette: its counter hook); `styles.ts` holds the theme's CSS for the card (`styles`, all layouts, dark and light) and, where it has any, for the library drawer (`libStyles`). |
| `themes/parts/` | The building blocks themes draw their controls with: `transport`, `pressed`, `keyLabel`, `latched`, `favBtn` (keys); `outputSelect`, `spkBtn` (output); `themeToggle` (theme menu); `statusHTML`, `phaseBox`, `marquee` (status, connecting/failed); `artBox`, `txk` (cover, track-change animation). A theme arranges and styles them; it does not rebuild what they do. |
| `spectrum.ts` | Spectrum drawing styles (`bars`, `led`, `mirror`): pure geometry (`ledGrid`, `ledColumns`, `litDots`, `mirrorPoints`) and `drawSpectrum`, called from the card's meter loop. |
| `ui.ts` | Shared drawing pieces: stage size (`SW`×`SH` = 1200×460), `pos()`, `vu()` needle faces (VU, SIGNAL, KBPS scales), knobs, surfaces, fonts, `LS` (localStorage wrapper), `fmt`, `clamp`. |
| `styles.ts` | The shared CSS: card frame, compact and phone layouts, theme menu, phase box, Speakers, tap areas, track change, and the few rules two themes share (`cardStyles`), plus `cardLate`: three shared rules and the reduced-motion block for the spinners, which must load after the themes because they override theme rules of the same specificity. The card's static styles are `cardStyles`, every theme's `styles`, then `cardLate`. The library drawer loads every theme's `libStyles` first and its own shared CSS after them (its light-mode and selection rules win over a theme's). **Rule order matters**: a theme rule and a shared rule of the same specificity are decided by load order, so check a CSS move with `PIXELS=1 npx playwright test computed`. |
| `discovery.ts` | `buildOutputs(hass, config)`: which players are listed, in which order and groups. |
| `features.ts` | `supported_features` bits → `Caps` (which buttons show); `BROWSER_CAPS`. |
| `web-player.ts` | `WebPlayer`, one per page (`window.__hifiWebPlayer`), shared by all cards: queue, two `<audio>` elements (analysed for same-origin/CORS streams, plain for cross-origin), real levels (`levels()`), silence fallback, `buffer()`, `state()` shaped like a HA media_player. |
| `library.ts` | `hifi-library`: source discovery, columns/list views, playing (on speakers through HA services, in the browser through `WebPlayer`), queue, recently played, search, Echo notices. |
| `radio.ts` | Radio stream lookup for the browser: Music Assistant URIs → HA Radio Browser integration → public Radio Browser API; https-first ordering; `streamFormat()` (codec/bitrate of a stream address). |
| `radio-mode.ts` | Pure logic and canvas drawing for radio mode: `radioOn`, buffer/link state, KBPS scale, presets, `drawHealth`, `drawDial`. |
| `connect.ts` | Stream phases (connecting, buffering, playing, stalled, failed) and failure causes with what to tell the user. |
| `quality.ts` | `AudioFormat`: from JellyHA item details, file extensions, This browser tracks; `formatLine/Short/Badges`. |
| `alexa.ts` | Echo detection and the Alexa Media Player radio fallback. |
| `editor.ts` | Visual editor (`ha-form` schemas): Basic page and five tabs. Its theme lists come from `THEMES`, labelled with the `en` translation of each id. |
| `localize.ts`, `translations/*.json` | `t(key, vars)`; language from HA user or `language:`; English fallback. |
| `types.ts` | Card config and minimal HA types. |

## Data flow

1. `hass` arrives → `shouldUpdate` re-renders only when a shown entity (outputs, `output_helper`) changed, the language/dark mode changed, or media players appeared/disappeared.
2. `willUpdate` rebuilds outputs (`discovery.ts`) and resolves the selected output (remembered per browser, `default_output`, or `output_helper`).
3. `_view(output)` gives a player view: `hass.states[entity]`, or `WebPlayer.state()` for This browser.
4. `_vm()` turns it into the `VM` the templates render (title, chips, caps, format, radio info, handlers).
5. `render()` picks the layout by card width (`_measure()`: wide ≥ 900 px, compact ≥ 480 px, mini below; hysteresis; `layout` and `max_height` override) and the theme.
6. The frame loop (`requestAnimationFrame`, paused off screen and when idle) updates times every 250 ms and meters every 45 ms, writing straight into elements marked `data-k`, `data-cv` (canvases) and `data-ndl` (needles), not through Lit re-renders.

## Meters

- **Real levels**: only for This browser with a same-origin or CORS-enabled stream (Web Audio analysers). A cross-origin stream reads as exact digital zero; after 4 s the player moves it to the plain element so it plays audibly, without levels.
- **Radio mode** (`radio_mode: auto`): a live stream (no duration) with no levels for 2 s, or any speaker → meters and spectrum show buffer health, bitrate, presets and times (`radio-mode.ts`). Turned off with `radio_mode: off`.
- **Otherwise** still, unless `visualizer: animated`.

## Storage (localStorage, per browser)

Keys are `hifi_mpc_<name>:<card id>`, where the card id is `key` from the config, or `output_helper`/`entity`, or a hash of the player settings: `out` (selected output), `theme`, `light` (meter light), `lib` with suffixes `:path`, `:open`, `:fold`, `:recent`. The browser player keeps its volume in `hifi_mpc_browser_vol`. Station lookups are cached for 30 days.

## Making a theme

`npm run new-theme -- <id> "Name"` (`scripts/new-theme.mjs`, templates in `scripts/new-theme/`) creates `src/themes/<id>/` and adds the theme to the catalogue, the registry, the `ThemeId` type and the translations. [THEMES.md](THEMES.md) is the guide.

## Tests

- `test/unit/*.test.ts` (Vitest, node): pure modules (discovery, features, quality, radio, radio mode, connect, ui, translations).
- `test/e2e/*.spec.ts` (Playwright): the built `dist/` file in `test/harness.html` with a mock `hass` (states, entities, areas, devices, `callService`, `callWS` answers for media browsing, Music Assistant, JellyHA, Radio Browser). Tests that need the browser player replace methods on `window.__hifiWebPlayer`; external hosts are mocked with `page.route`.
- `test/gallery/` (`npm run gallery`, not a test): a screenshot of every theme, dark and light, playing, paused, on the radio and after a failed stream, at 1200, 720 and 400 px, in `gallery/` (not committed), with `gallery/index.html` showing them in a grid.
- Local checks for refactors, not run in CI: `PIXELS=1 npx playwright test pixels` (screenshots) and `PIXELS=1 npx playwright test computed` (computed styles), each compared with a record taken on main with `UPDATE=1`.
- CI (`.github/workflows/validate.yml`): HACS validation, typecheck, build, `dist` up to date, unit, e2e on every push and PR. On a pull request it also builds the gallery and attaches it as the `theme-gallery` artifact (kept 14 days).
