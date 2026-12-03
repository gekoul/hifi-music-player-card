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
```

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
11. **Docs move with the code**: README (option tables, sections), CHANGELOG entry under the next version, COMPATIBILITY.md when player behaviour is learned.

## Git and release workflow

- Never push to `main` directly. Branch, open a PR, wait for **Validate** (HACS validation + typecheck/build/dist check/unit/e2e), then merge (squash). Merge only when George has asked for it.
- A release happens when `package.json` `version` on `main` has no tag yet: the Release workflow tests, tags `vX.Y.Z` and publishes `dist/hifi-music-player-card.js`. A hyphen (`1.1.0-beta.1`) makes a pre-release that HACS shows only with "Show beta versions". Keep `package-lock.json`'s top `version` in step.
- `hacs.json` has `hide_default_branch: true`: HACS offers releases only. Do not remove it.
- Commit messages: imperative summary line, body explaining why; end with the session's attribution lines.
- Dependabot opens dev-dependency and action updates; merge them when Validate passes.

## Environment notes

- Playwright in sandboxed environments may lack the browser build the installed `@playwright/test` expects (and be unable to download it). Run the suite against an installed Chromium with a temporary config that sets `use.launchOptions.executablePath`; do not commit it. CI installs its own browser.
- GitHub GraphQL may be unavailable from automated sessions: use the REST API (`gh api repos/gekoul/hifi-music-player-card/...`) for PRs, merges, runs and releases. Repository settings (description, topics) may have to be changed by George in the GitHub UI.

## Where things stand (update this section when it changes)

- Current release: **v1.2.0** (2026-12-04): mechanical keys, track-change animations, spectrum styles. v1.1.0 (2026-12-03) added the Reel Deck theme. v1.0.0 (2026-12-01) was the first stable. Pre-releases before it: 1.0.0-beta.1…12, rc.1, rc.2.
- HACS default store: submission PR to `hacs/default` (add `gekoul/hifi-music-player-card` to `plugin`, alphabetical, after `geertmeersman/garmin-cards`) is to be opened by George from his account; text in `docs/RELEASING.md`.
- GitHub description still to update (text in `docs/RELEASING.md`).
- Publicity plan (after store listing): Home Assistant forum thread in "Share your Projects!", Music Assistant community, r/homeassistant; README GIFs of the four themes.
- Untested players: Sonos, Cast, DLNA, HEOS, MusicCast, Bluesound, Spotify, Apple TV, Kodi, Plex (see COMPATIBILITY.md).
