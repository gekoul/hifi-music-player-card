# Architecture

One ES module, `dist/hifi-music-player-card.js`, built by Rollup from `src/` (TypeScript, Lit 3), plus one file per theme outside it, `dist/hifi-theme-<id>.<hash>.js` (see `themes/loader.ts`; the eight built-in themes are in the card file). It defines three custom elements: `hifi-music-player-card`, `hifi-music-player-card-editor` and `hifi-library` (the media browser drawer), and registers the card in `window.customCards`.

## Modules

| File | Role |
| --- | --- |
| `hifi-music-player-card.ts` | The card (LitElement). Config, output selection, layout choice, view model (`_vm()`), actions (play, volume, seek), the frame loop that draws times, meters and spectrum, radio mode, connecting/error states. |
| `themes.ts` | The layouts every theme shares: `compact` (tablet) and `mini` (phone row). Their root carries `data-theme=<id>` for a theme's own rules. |
| `themes/types.ts` | `VM` (everything a theme draws from: player state and the actions its controls call), `Status`, `ThemeId`, `ThemeMeta` and `THEME_TAGS` (a theme's catalogue entry and the fixed style tags), and `ThemeDef` / `FrameCtx` / `TickCtx` (what a theme's code declares). |
| `themes/catalogue.ts` | `CATALOGUE`: one `ThemeMeta` per theme, in menu order, without the themes' code: id, aliases, menu swatch, default accent, style tags. The menu, the editor, the configuration and the tests read it. `metaOf(id)` looks one up; `themeIdOf(name)` turns a configured or saved name into an id (aliases such as `aurora` → `aura`). |
| `themes/loader.ts` | Themes outside the card file. `codeOf(id)` is a theme's code if the card has it (built in, or loaded); `loadTheme(id)` loads `hifi-theme-<id>.<hash>.js` from next to the card (once per page), `fileOf(id)` names it, `adoptCss` adds its CSS to a shadow root. A theme file never imports the card file (Home Assistant loads the card with `?v=…`, and the same file without it would run the card twice): the card hands it Lit, ui.ts and the parts as `KIT` through `globalThis.__hifiMusicPlayerKit`, and the build turns the theme's imports of those into reads from it. The card shows the current theme (on a new card, Streamer) until the file has loaded, and a `.tnote` message if it can't be loaded. |
| `themes/registry.ts` | `THEMES`: one `ThemeDef` per built-in theme (the first eight in the catalogue) (the first is the fallback): wide stage height, meter bands, VU needles, phone output-picker style, radio clock and colours, the wide template, and optional `frame` / `tick` hooks the card's loops call (the Reel's counter, tape packs and turning reels, the Cassette counter). `themeOf(id)` looks one up. The card reads everything theme-specific from here; it has no `_theme === '…'` checks. |
| `themes/<id>/` | One folder per theme (`streamer`, `console`, `helm`, `reel`, `winamp`, `vinyl`, `cassette`, `aura`): `meta.ts` holds its catalogue entry; `index.ts` holds the wide template and the theme's `ThemeDef` (Reel: also the reel geometry and its frame/tick hooks; Cassette: its counter hook); `styles.ts` holds the theme's CSS for the card (`styles`, all layouts, dark and light) and, where it has any, for the library drawer (`libStyles`). |
| `themes/parts/` | The building blocks themes draw their controls with: `transport`, `pressed`, `keyLabel`, `latched`, `favBtn` (keys); `outputSelect`, `spkBtn` (output); `themeToggle` and `hasThemeMenu` (theme menu, `parts/menu.ts`: Pinned and Recent groups, then "All themes…", which calls `vm.openGallery()`); `statusHTML`, `phaseBox`, `marquee` (status, connecting/failed); `artBox`, `txk` (cover, track-change animation). A theme arranges and styles them; it does not rebuild what they do. |
| `gallery.ts` | `themeGallery(props)`: the theme gallery, a dialog over the card (`.dlg.spk.gal`) with a search, style chips, a `role=status` count and a `role=listbox` of swatch tiles (roving tabindex; arrows move by a grid row, Home/End, Enter/Space pick; Escape or the backdrop close and the focus returns to the theme button). Tiles use `content-visibility:auto` and rows sized to their content, so hundreds stay fast. `galleryMatches()` (name, id, author, style and its translated name) is shared with the editor. |
| `spectrum.ts` | Spectrum drawing styles (`bars`, `led`, `mirror`): pure geometry (`ledGrid`, `ledColumns`, `litDots`, `mirrorPoints`) and `drawSpectrum`, called from the card's meter loop. |
| `ui.ts` | Shared drawing pieces: stage size (`SW`×`SH` = 1200×460), `pos()`, `vu()` needle faces (VU, SIGNAL, KBPS scales), knobs, surfaces, fonts, `LS` (localStorage wrapper), `fmt`, `clamp`. |
| `styles.ts` | The shared CSS: card frame, compact and phone layouts, theme menu, phase box, Speakers, tap areas, track change, and the few rules two themes share (`cardStyles`), plus `cardLate`: three shared rules and the reduced-motion block for the spinners, which must load after the themes because they override theme rules of the same specificity. The card's static styles are `cardStyles`, every theme's `styles`, then `cardLate`. The library drawer loads every theme's `libStyles` first and its own shared CSS after them (its light-mode and selection rules win over a theme's). **Rule order matters**: a theme rule and a shared rule of the same specificity are decided by load order, so check a CSS move with `PIXELS=1 npx playwright test computed`. |
| `discovery.ts` | `buildOutputs(hass, config)`: which players are listed, in which order and groups. |
| `features.ts` | `supported_features` bits → `Caps` (which buttons show); `BROWSER_CAPS`. |
| `web-player.ts` | `WebPlayer`, one per page (`window.__hifiWebPlayer`), shared by all cards: queue, two `<audio>` elements (analysed for same-origin/CORS streams, plain for cross-origin), real levels (`levels()`), silence fallback, `buffer()`, `state()` shaped like a HA media_player (with `shuffle`). Shuffle mode (`setShuffle`): each track keeps its place in the list (`ord`); on, the tracks after the playing one are shuffled and list tracks filled in later (`append(…, fill)`) go to a random place among them; off, the queue is sorted back by `ord`. Tracks added by hand sort last. |
| `library.ts` | `hifi-library`: source discovery, columns/list views, playing (on speakers through HA services, in the browser through `WebPlayer`), queue, recently played, search, Echo notices. |
| `radio.ts` | Radio stream lookup for the browser: Music Assistant URIs → HA Radio Browser integration → public Radio Browser API; https-first ordering; `streamFormat()` (codec/bitrate of a stream address). |
| `radio-mode.ts` | Pure logic and canvas drawing for radio mode: `radioOn`, buffer/link state, KBPS scale, presets, `drawHealth`, `drawDial`. |
| `connect.ts` | Stream phases (connecting, buffering, playing, stalled, failed) and failure causes with what to tell the user. |
| `quality.ts` | `AudioFormat`: from JellyHA item details, file extensions, This browser tracks; `formatLine/Short/Badges`. |
| `alexa.ts` | Echo detection and the Alexa Media Player radio fallback. |
| `editor.ts` | Visual editor (`ha-form` schemas): Basic page and five tabs. The Basic page's theme dropdown lists the catalogue. The Look tab's theme picker (`_themePicker()`) is a strip of the pinned themes (`themes`, reorder, unpin) and a gallery of the catalogue (`galleryMatches`, English texts): a tap writes `theme`, the pin key `themes` (an empty list removes the key). |
| `localize.ts`, `translations/*.json` | `t(key, vars)`; language from HA user or `language:`; English fallback. |
| `types.ts` | Card config and minimal HA types. |

## Data flow

1. `hass` arrives → `shouldUpdate` re-renders only when a shown entity (outputs, `output_helper`) changed, the language/dark mode changed, or media players appeared/disappeared.
2. `willUpdate` rebuilds outputs (`discovery.ts`) and resolves the selected output (remembered per browser, `default_output`, or `output_helper`).
3. `_view(output)` gives a player view: `hass.states[entity]`, or `WebPlayer.state()` for This browser.
4. `_vm()` turns it into the `VM` the templates render (title, chips, caps, format, radio info, handlers).
5. Themes: `_themes()` is the pinned list (`themes` in order, else the eight built-in), `_offered()` adds every catalogue theme unless `theme_gallery: false`, `_recent()` the browser's last three picks that are offered and not pinned; `_cfgTheme` is `theme` if offered, else the first pinned. A theme without code yet is loaded (`loader.ts`) and the current one stays until it is ready.
6. `render()` picks the layout by card width (`_measure()`: wide ≥ 900 px, compact ≥ 480 px, mini below; hysteresis; `layout` and `max_height` override) and the theme.
7. The frame loop (`requestAnimationFrame`, paused off screen and when idle) updates times every 250 ms and meters every 45 ms, writing straight into elements marked `data-k`, `data-cv` (canvases) and `data-ndl` (needles), not through Lit re-renders.

## Meters

- **Real levels**: only for This browser with a same-origin or CORS-enabled stream (Web Audio analysers). A cross-origin stream reads as exact digital zero; after 4 s the player moves it to the plain element so it plays audibly, without levels.
- **Radio mode** (`radio_mode: auto`): a live stream (no duration) with no levels for 2 s, or any speaker → meters and spectrum show buffer health, bitrate, presets and times (`radio-mode.ts`). Turned off with `radio_mode: off`.
- **Otherwise** still, unless `visualizer: animated`.

## Storage (localStorage, per browser)

Keys are `hifi_mpc_<name>:<card id>`, where the card id is `key` from the config, or `output_helper`/`entity`, or a hash of the player settings: `out` (selected output), `theme`, `recent` (the last themes picked, for the menu's Recent group), `light` (meter light), `lib` with suffixes `:path`, `:open`, `:fold`, `:recent`. The browser player keeps its volume in `hifi_mpc_browser_vol`. Station lookups are cached for 30 days.

## Making a theme

`npm run new-theme -- <id> "Name"` (`scripts/new-theme.mjs`, templates in `scripts/new-theme/`) creates `src/themes/<id>/` and adds the theme to the catalogue, the `ThemeId` type and the translations. The build (`rollup.config.js`) makes every theme folder that `registry.ts` does not import into a theme file of its own: one Rollup build per theme, so no two share a chunk, before the card's build, which gets their file names as `__THEME_FILES__`. Old theme files are deleted first. [THEMES.md](THEMES.md) is the guide.

## Tests

- `test/unit/*.test.ts` (Vitest, node): pure modules (discovery, features, quality, radio, radio mode, connect, ui, translations).
- `test/e2e/lazy-themes.spec.ts`: themes outside the card file, on the tests' own build (`test/build/`, made before the tests by `test/build-test.ts` with `HIFI_TEST=1`), which adds a test-only theme from `test/fixtures/themes/` and is loaded with a `?v=` query, as Home Assistant does (`test/harness.html?build=test`).
- `test/e2e/*.spec.ts` (Playwright): the built `dist/` file in `test/harness.html` with a mock `hass` (states, entities, areas, devices, `callService`, `callWS` answers for media browsing, Music Assistant, JellyHA, Radio Browser). Tests that need the browser player replace methods on `window.__hifiWebPlayer`; external hosts are mocked with `page.route`.
- `test/e2e/scale.spec.ts`: the card built with 200 made-up catalogue entries (`HIFI_TEST=scale` → `test/build-scale/`, `?build=scale`, `test/fixtures/scale-themes.json`): the menu, the gallery (open time, tile heights, scrolling), search, filters, keys and the editor's picker.
- `test/e2e/contract.spec.ts`: the theme contract (20 checks per theme, dark and light). `test/themes-under-test.ts` decides which themes get it in full: all of them unless `HIFI_THEMES_FULL` names the changed ones (CI on a pull request); the others get the quick check (`QUICK_CHECKS`: names and contrast, and no page error).
- `test/gallery/` (`npm run gallery`, not a test): a screenshot of every theme, dark and light, playing, paused, on the radio and after a failed stream, at 1200, 720 and 400 px, in `gallery/` (not committed), with `gallery/index.html` showing them in a grid.
- Local checks for refactors, not run in CI: `PIXELS=1 npx playwright test pixels` (screenshots) and `PIXELS=1 npx playwright test computed` (computed styles), each compared with a record taken on main with `UPDATE=1`.
- Size budget (`npm run size`, `scripts/size-check.mjs`, `size-budget.json`): the card file's growth since the last release (at most 10 KB) and each theme file's size (at most 40 KB), counted with LF line ends. `npm run size -- --update` records a release's size.
- CI (`.github/workflows/validate.yml`): HACS validation, typecheck, build, `dist` up to date, size budget, unit, e2e on every push and PR. On a pull request `scripts/changed-themes.mjs` sets `HIFI_THEMES_FULL` to the themes it adds or changes (`*`, every theme, when it changes the version), and the gallery of those and the built-in themes is attached as the `theme-gallery` artifact (kept 14 days). The Release workflow repeats the checks, the size budget included, before publishing.
