# Releasing and HACS

## Versions

- Stable: `MAJOR.MINOR.PATCH` (`1.0.1` fixes, `1.1.0` features, `2.0.0` breaking config changes).
- Test builds: a hyphen (`1.1.0-beta.1`, `1.1.0-rc.1`). GitHub marks them pre-releases; HACS shows them only to users who turn on **Show beta versions** for this repository.
- `hacs.json` has `hide_default_branch: true`, so HACS never offers a commit of `main` (before 1.0.0 every release was a pre-release, and HACS showed a commit hash instead of a version).

## How to release

1. On a branch: set `version` in `package.json` and the two top `version` fields in `package-lock.json`.
2. Add the `CHANGELOG.md` entry `## X.Y.Z — YYYY-MM-DD`; update README for any new option or behaviour.
3. `npm run build` (the version is baked into `dist/`), `npm test`, commit `dist/` with the rest.
4. Open a PR; wait for Validate; merge (squash).
5. The **Release** workflow (on `package.json` changes on `main`) sees an untagged version, runs the tests again, tags `vX.Y.Z` and publishes a GitHub release with `dist/hifi-music-player-card.js` and generated notes.
6. Check: the release exists, is (or is not) a pre-release as intended, and its asset reports the right version (`console.info` banner, `MUSIC-PLAYER-CARD`, in the browser console).

Users update in HACS, then reload the dashboard with a full refresh.

## HACS

- Installs today as a **custom repository** (type Dashboard), or through the README's one-click button:
  `https://my.home-assistant.io/redirect/hacs_repository/?owner=gekoul&repository=hifi-music-player-card&category=plugin`
- Requirements HACS checks: public GitHub repo, description, topics, README, `hacs.json` (`name`, `filename`, `render_readme`, `homeassistant`, `hide_default_branch`), the HACS validation action passing.

### Default store submission (open item)

Only the repository owner may submit. Steps for George:

1. Open `https://github.com/hacs/default/edit/master/plugin` (GitHub forks it).
2. Add `  "gekoul/hifi-music-player-card",` after `"geertmeersman/garmin-cards",` (the list is alphabetical, case-insensitive).
3. Create a new branch (not master), title `Adds new plugin [gekoul/hifi-music-player-card]`, and fill the template:

```
## Checklist

- [x] I've read the [publishing documentation](https://hacs.xyz/docs/publish/start).
- [x] I've added the [HACS action](https://hacs.xyz/docs/publish/action) to my repository.
- [ ] (For integrations only) I've added the [hassfest action](https://developers.home-assistant.io/blog/2020/04/16/hassfest/) to my repository.
- [x] The actions are passing without any disabled checks in my repository.
- [x] I've added a link to the action run on my repository below in the links section.
- [x] I've created a new release of the repository after the validation actions were run successfully.

## Links

Link to current release: <https://github.com/gekoul/hifi-music-player-card/releases/tag/v1.0.0>
Link to successful HACS action (without the `ignore` key): <https://github.com/gekoul/hifi-music-player-card/actions/runs/46745666198>
Link to successful hassfest action (if integration): <>
```

Do not request reviewers (the template says such PRs are closed). If a newer release exists when submitting, link that release and its Validate run instead.

### GitHub description (open item, set in the repo's About ⚙)

> Hi-fi music player card for Home Assistant: Streamer, VU Console, Helm and Reel Deck themes, radio mode, multi-speaker playback, automatic Music Assistant players and a built-in media browser (folders, Jellyfin, Plex, DLNA, radio).

## Publicity (after the store listing)

1. Home Assistant community forum, "Share your Projects!" → Dashboards & Frontend: one long-running thread for the card (GIFs of each theme, why it exists, install button, link); post every release there.
2. Music Assistant community; r/homeassistant with a short demo video.
3. Keep it visibly alive: regular releases with changelogs, quick issue answers, compatibility reports (COMPATIBILITY.md).
