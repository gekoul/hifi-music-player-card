# CLAUDE.md — HiFi Music Player card

A Home Assistant dashboard card (Lovelace custom element `custom:hifi-music-player-card`) that looks and works like hi-fi gear. Public, MIT, distributed through HACS. Owner: George Koulogiannis (`gekoul`). The card is developed in this repo only.

Read these before larger changes:
- `docs/REQUIREMENTS.md`: what the card must and must not do, and the decisions behind it.
- `docs/ARCHITECTURE.md`: modules, data flow, rendering and storage.
- `docs/RELEASING.md`: versions, releases, HACS and the default-store submission.
- `README.md` (user docs), `CHANGELOG.md`, `COMPATIBILITY.md`, `CONTRIBUTING.md`.

## Commands

```bash
npm ci
npm run typecheck        # tsc --noEmit (strict)
npm run build            # rollup → dist/hifi-music-player-card.js (minified, version baked in)
npm run test:unit        # Vitest, test/unit/**/*.test.ts (node)
npm run test:e2e         # Playwright, test/e2e/*.spec.ts against test/harness.html (mock HA) on :8790
npm test                 # both
npm run size             # size budget (after build): card growth since the last release ≤ 10 KB, theme files ≤ 40 KB
npm run gallery          # pictures of every theme, state and width → gallery/index.html
npm run new-theme -- <id> "Name"   # a new theme folder (a file of its own), catalogue, type and translations
```

Local refactor checks (not in CI): record on main with `PIXELS=1 npx playwright test pixels --update-snapshots` and `PIXELS=1 UPDATE=1 npx playwright test computed`, then compare on the branch with `PIXELS=1 npx playwright test pixels computed`. Never run two Playwright runs at once (they share port 8790). `HIFI_SKIP_TEST_BUILD=1` skips rebuilding `test/build` and `test/build-scale`.

The harness: `http://localhost:8790/test/harness.html?w=1200&cfg=<url-encoded JSON card config>` (`&lang=el`, `&echo`, `&group` add scenarios). `window.el` is the card, `window.hass` the mock, `window.calls` the service calls, `window.__hifiWebPlayer` the shared browser player. Helpers in `test/e2e/helpers.ts`.

## Rules (each one has bitten before)

1. **Honest information only.** Never simulate or guess data: unknown format fields stay empty, meters without real levels stay still (or show radio-mode stream information), a speaker that reports nothing shows nothing. "Animated" visuals are only behind the explicit `visualizer: animated` option.
2. **`dist/` is committed and must match the source.** Run `npm run build` and commit `dist/hifi-music-player-card.js` with every source change; CI fails on `git diff --exit-code -- dist/`. A version change also changes `dist/` (the version is baked in).
3. **Every user-visible string goes through `t()`** and exists in all six languages in `src/translations/` (en, el, de, fr, es, it). `test/unit/translations.test.ts` checks keys and `{placeholders}`. Editor labels in `src/editor.ts` are English only (consistent with the rest of the editor).
4. **Upper-case with `toLocaleUpperCase('el')`**, never `toUpperCase()`: Greek must lose its accents correctly.
5. **Layouts**: `wide` draws on a fixed 1200×460 stage scaled to the card width (`pos(x, y, w, h)` absolute positioning); `compact` and `mini` are flow layouts. Every change to a theme needs its wide, compact and mini forms checked, in dark and light (`mode`).
6. **Tap targets** ≥ 44 px in compact/mini; small wide-layout controls get an invisible larger hit area. Keyboard order and ARIA (sliders, `aria-pressed`) are tested in `usability.spec.ts`; keep them passing.
7. **Show only what the player supports**: buttons come from `supported_features` (`src/features.ts`); "This browser" uses `BROWSER_CAPS`.
8. **No new runtime dependencies** beyond `lit`. Fonts load from Google Fonts unless `fonts: system`.
9. **Themes are original designs.** Helm is a retro-futuristic panel of its own; do not turn it into a copy of a franchise's UI or add its names, marks or typefaces. Same for any new theme.
10. **Tests with every fix or feature**: a unit test for pure logic, a Playwright test for anything on screen. Mock new HA data in `test/harness.html`, never call real services.
11. **Docs move with the code**: README (option tables, sections), CHANGELOG entry under the next version, COMPATIBILITY.md when player behaviour is learned; design decisions with a date in `docs/REQUIREMENTS.md`.
12. **Themes**: the eight built-in themes stay in the card file; every new theme is a folder of its own that the build makes into its own file (`npm run new-theme`), with a catalogue entry (`meta.ts`) using the fixed style tags (`THEME_TAGS`). It passes the theme contract (a gap goes in `GAPS` with the reason) and its gallery pictures are reviewed before merging. Theme code comes only from this repository.
13. **Size budget**: CI fails if the card file grows more than 10 KB since the last release or a theme file passes 40 KB. Make it smaller, or move theme code out of the card file; don't raise the limits without George.

## Git and release workflow

- Never push to `main` directly. Branch, open a PR, wait for **Validate** (HACS validation + typecheck/build/dist check/unit/e2e), then merge (squash). Merge only when George has asked for it.
- A release happens when `package.json` `version` on `main` has no tag yet: the Release workflow tests, tags `vX.Y.Z` and publishes `dist/hifi-music-player-card.js`. A hyphen (`1.1.0-beta.1`) makes a pre-release that HACS shows only with "Show beta versions". Keep `package-lock.json`'s top `version` in step.
- `hacs.json` has `hide_default_branch: true`: HACS offers releases only. Do not remove it.
- Commit messages: imperative summary line, body explaining why; end with the session's attribution lines.
- Dependabot opens dev-dependency and action updates; merge them when Validate passes.

## Environment notes

- Playwright in sandboxed environments may lack the browser build the installed `@playwright/test` expects (and be unable to download it). Run the suite against an installed Chromium with a temporary config that sets `use.launchOptions.executablePath`; do not commit it. CI installs its own browser.
- GitHub GraphQL may be unavailable from automated sessions: use the REST API (`gh api repos/gekoul/hifi-music-player-card/...`) for PRs, merges, runs and releases. Repository settings (description, topics) may have to be changed by George in the GitHub UI.
- On Windows the checkout has CRLF line ends (edit with newline-aware scripts); the size budget counts LF, as git stores files.
- Known local-only flakes (2026-12-13, Windows): `radio.spec.ts` "a working station plays and shows as live" (the tone stream still buffering after 1.5 s; passes in CI) and `computed` "aura light 1200 speakers/library" (a 0.06 px text width that comes and goes, on main too).

## Where things stand (update this section when it changes)

- Current release: **v1.16.1** (2026-12-27). Since 1.5.0: browser player (1.6), history (1.7), stations (1.8), wall tablet (1.9), song titles (1.10), Liked and mixtapes (1.11), Cassette Deck redrawn (1.12), Echo (1.13), songs from the radio (1.14), mixtapes as a cassette and the equaliser (1.15), search tags and sources that stay up to date (1.16). Each has a plan in `docs/plans/`; the decisions are in `docs/REQUIREMENTS.md`.
- Next: the forum vote closes on 10 January 2027; then the open ideas in `docs/IDEAS.md` are looked at again. Set for later: "Music services" in Sources, on Home Assistant 2027.1 (`docs/plans/1.16.0-source-labels-design.md`, Later).
- In the HACS default list (now called "Marketplace") since 2026-12-11.
- No theme ships as a file of its own yet; when the first does, check that HACS serves it from `/hacsfiles/` to `import()` (docs/plans/1.5.0-many-themes.md §8).
- Publicity: see `docs/RELEASING.md` (the forum thread is open).
- Untested players: Sonos, Cast, DLNA, HEOS, MusicCast, Bluesound, Spotify, Apple TV, Kodi, Plex (see COMPATIBILITY.md).
