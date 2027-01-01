# Releasing and HACS

## Versions

- Stable: `MAJOR.MINOR.PATCH` (`1.0.1` fixes, `1.1.0` features, `2.0.0` breaking config changes).
- Test builds: a hyphen (`1.1.0-beta.1`, `1.1.0-rc.1`). GitHub marks them pre-releases; HACS shows them only to users who turn on **Show beta versions** for this repository.
- `hacs.json` has `hide_default_branch: true`, so HACS never offers a commit of `main` (before 1.0.0 every release was a pre-release, and HACS showed a commit hash instead of a version).

## How to release

1. On a branch: set `version` in `package.json` and the two top `version` fields in `package-lock.json`.
2. Add the `CHANGELOG.md` entry `## X.Y.Z — YYYY-MM-DD`; update README for any new option or behaviour.
3. `npm run build` (the version is baked into `dist/`), `npm test`, then `npm run size -- --update`: the card's growth is
   counted from this release's size until the next one (`size-budget.json`). Commit `dist/` and `size-budget.json` with the rest.
   The release's pull request changes the version, so CI checks every theme in full and pictures all of them.
   When a theme's look changed, take the README's pictures again: `node scripts/pictures.mjs` (after the build).
4. Open a PR; wait for Validate; merge (squash).
5. The **Release** workflow (on `package.json` changes on `main`) sees an untagged version, runs the tests again, tags `vX.Y.Z` and publishes a GitHub release with every `dist/*.js` (the card and each theme file, `hifi-theme-<id>.<hash>.js`; HACS installs all of a release's files, flat, next to each other) and generated notes.
6. Replace the generated notes with the version's `CHANGELOG.md` entry, in the text George has approved: `gh release edit vX.Y.Z --notes-file <file>`, then read the release back and compare. HACS shows this text to users.
7. Check: the release exists, is (or is not) a pre-release as intended, and its asset reports the right version (`console.info` banner, `MUSIC-PLAYER-CARD`, in the browser console).

Users update in HACS, then reload the dashboard with a full refresh.

## HACS

- In the HACS default list since 2026-12-11 ([hacs/default#15409](https://github.com/hacs/default/pull/15409)): users find it by searching **HiFi Music Player**. The README's Install button opens its page in the Marketplace (HACS):
  `https://my.home-assistant.io/redirect/marketplace_repository/?owner=gekoul&repository=hifi-music-player-card&category=plugin`
- Requirements HACS checks on every release: public GitHub repo, description, topics, README, `hacs.json` (`name`, `filename`, `render_readme`, `homeassistant`, `hide_default_branch`), the HACS validation action passing.

### GitHub description (set in the repo's About ⚙)

> Hi-fi music player card for Home Assistant: eight themes and a theme gallery, radio mode, multi-speaker playback, automatic Music Assistant players and a built-in media browser (folders, Jellyfin, Plex, DLNA, radio).

## Publicity (after the store listing)

1. Home Assistant community forum, "Share your Projects!" → Dashboards & Frontend: one long-running thread for the card, [open since 2026-12](https://community.home-assistant.io/t/hifi-music-player-for-home-assistant-eight-themes-and-a-built-in-music-browser/1038118); post every release there.
2. Music Assistant community; r/homeassistant with a short demo video.
3. Keep it visibly alive: regular releases with changelogs, quick issue answers, compatibility reports (COMPATIBILITY.md).
