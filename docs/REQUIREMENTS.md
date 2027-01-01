# Requirements and decisions

What the HiFi Music Player card must do, what it must not do, and why. Decisions are George's unless noted; add new ones with a date.

## Purpose

A Home Assistant dashboard card for playing music that looks and works like premium hi-fi equipment, usable by anyone with HACS. It started as the custom music card of the author's own Home Assistant installation and became a public card on 2026-11-25.

## Fixed decisions

| Date | Decision |
| --- | --- |
| 2026-11-25 | Public repo on George's personal account (`gekoul/hifi-music-player-card`), MIT licence, installable through HACS, customisable by other users. |
| 2026-11-25 | Keep the in-browser player ("This browser" output). |
| 2026-11-26 | TypeScript + Lit. Minimum Home Assistant 2026.10. |
| 2026-11-26 | Test before every release (unit + browser tests in CI). |
| 2026-11-26 | Media browser is music-only (no video, images, cameras, TTS). |
| 2026-11-28 | Third theme, Helm: a retro-futuristic control panel. An original design, not a copy of any franchise's interface. |
| 2026-12-04 | Look and feel: mechanical latching keys (VU Console, Reel Deck) with optional vibration, track-change animations per theme (off with reduced motion or `transitions: false`), spectrum styles bars / LED / mirror. Same levels in every style: only the drawing changes. |
| 2026-12-03 | Fourth theme, Reel Deck: an open-reel tape deck. The reels turn only while playing and stand still with reduced motion; tape packs follow the real position (half way for live radio). |
| 2026-11-29 | Radio mode: when a live stream has no real levels, meters show real stream information, never simulated levels (see below). |
| 2026-11-29 | HACS must show version numbers: releases only (`hide_default_branch`), stable releases without a hyphen. |
| 2026-12-01 | 1.0.0 released as the first stable version; next step is the HACS default store. |
| 2026-12-05 | Themes from contributors are welcome: Winamp, Turntable, Cassette Deck and Aura (by @arkas80) ship in 1.3.0, reworked to the card's rules (named controls, dark and light, original designs). |
| 2026-12-09 | A **theme contract** (`test/e2e/contract.spec.ts`): every theme is checked the same way, in dark and light, for the same controls found by their accessible names. A check a theme can't pass yet is listed in `GAPS` with the reason, never skipped silently. |
| 2026-12-10 | Themes are modules: a theme declares what is particular to it (`ThemeDef` in `registry.ts`) and lives in its own folder; the card has no per-theme branches. `aurora` stays an alias of Aura. `npm run new-theme` starts a complete theme. (1.4.0, plan `docs/plans/1.4.0-theme-registry.md`.) |
| 2026-12-11 | In the HACS default list (now "Marketplace"); the README's Install button opens the card there. |
| 2026-12-11 | Many themes (plan `docs/plans/1.5.0-many-themes.md`): **the card file keeps the eight built-in themes**, which are the default themes; every theme added after them is a file of its own, loaded the first time it is picked. **Style tags are a fixed list** (Retro, Minimal, Light, Colourful, Skeuomorphic). **Pinned themes belong to the card** (`themes`); Recent is per browser. **All themes live in this repository**: anyone may add one by pull request; it is released only from here, after its checks. No theme code from other repositories. |
| 2026-12-12 | Theme menu: Pinned (`themes`, in the order given), Recent (the last three picked on this browser that aren't pinned), then **All themes…** with the count. A plain list when there is nothing but the pinned themes. `theme_gallery: false` keeps a card to its pinned themes. In light mode the menu is light, except on themes whose own panels are dark (Aura, Helm, Turntable, Winamp). |
| 2026-12-12 | Theme gallery on the card: tiles show colour swatches first (pictures later), with a search (name, id, author, style) and style chips; a tap uses the theme. **No pin key on the card**: pinning belongs to the card's configuration, so it is done in the editor. Full screen on a phone, opened from the Player tab's theme menu (no extra button on the mini row). |
| 2026-12-13 | Editor theme picker (Look tab): a strip of the pinned themes in menu order (‹ › reorder, ✕ unpins) and a gallery like the card's, where a tap sets the default theme and a pin key pins. The Basic page keeps its simple theme dropdown. The YAML stays `theme` / `themes`; unpinning the last removes `themes`. With `theme_gallery: false`, a default that isn't pinned is flagged (the card uses the first pinned theme). |
| 2026-12-13 | Checks at scale: on a pull request, the themes it adds or changes get the full contract and gallery pictures with the built-in ones; every other theme a quick check (loads with no page error, named buttons, contrast). A release (a version change) checks every theme in full. **Size budget**: the card file may grow by at most 10 KB per release, a theme file may be at most 40 KB; CI fails past either (`size-budget.json`, reset at each release). A 200-theme test build keeps the menu, gallery and editor right at scale. |
| 2026-12-13 | 1.5.0 released (many themes). |
| 2026-12-13 | This browser has a shuffle mode, so its Shuffle key shows a real state: on, the tracks still to come play in random order (also lists loaded later); off, the queue goes back to the order it was loaded in and carries on after the playing track. The media browser's Shuffle turns it on, Play all turns it off, a single row leaves it as it is (as on speakers). Not kept over a reload; no Repeat. 1.5.1. |
| 2026-12-14 | This browser (1.6.0, ideas 1, 2 and 4): lock-screen and media-key controls through the Media Session (the phone app's built-in browser view may not show them); gapless playback by loading the next track in a spare element (close to gapless; whole-file decoding rejected: it needs CORS on every server and downloads whole files); optional `crossfade` 0–12 s, never for radio or a next track that hasn't loaded, ended by any hand action; Repeat off/all/one; the queue, track, position, Shuffle and Repeat kept in this browser and restored paused (browsers block auto-play), with expired addresses looked up again by library item. The last card to load sets `crossfade`. |
| 2026-12-20 | Liked tracks and mixtapes (1.11.0, replaces idea 3; plan `docs/plans/1.11.0-mixtapes.md`): **the card's own lists per Home Assistant user** (keys `hifi_music_player_liked`, `hifi_music_player_mixtapes`), not playlists in Music Assistant or Jellyfin (Home Assistant has no service to create or edit them). The player's ♡ for a known track sets Liked and, on a Music Assistant player, also presses its favourite button; ♥ removes from Liked only. A list plays on each output what it can and says how many it skipped. Limits: Liked 1,000; 50 mixtapes, 3,000 tracks; names 60 characters. |
| 2026-12-22 | Cassette Deck redrawn (1.12.0; plan `docs/plans/1.12.0-cassette.md`): the cassette behind a metal lid with only its middle showing, slim vertical level bars, keys with a small lamp and a bar (no backlight; green for Play, amber for the rest), a vertical volume slider instead of a knob. Chosen from mock-ups. The tape winds from left to right, so the reels turn anticlockwise (also on the Reel Deck). |
| 2026-12-19 | Song title from the stream (1.10.0, idea 7; plan `docs/plans/1.10.0-stream-title.md`): **read in the browser**, from the stream's ICY metadata (`Icy-MetaData: 1`, up to the first block, then closed) or else the Icecast status page, every 30 s by one reader per page; a station that gives nothing on the first try isn't asked again while it plays. Shown only as sent (the station's own name, empty text or a lone dash left out); history keeps the station. Measured first: of 39 popular https stations about 11 gave a song (7 Greek: 1), the rest block a web page or send none; reading through Home Assistant isn't possible for a frontend card. Accepted as is. |
| 2026-12-17 | Wall-tablet mode (1.9.0, idea 12; plan `docs/plans/1.9.0-wall.md`): **an overlay inside the card** (like the phone dialog), not a separate card or a kiosk screensaver; layout C (artwork centred) chosen from three mock-ups. One option, `wall_mode` in minutes; only while playing; one layout for every theme; light mode from Home Assistant's theme variables. Podcasts and audiobooks (idea 3) set aside: no podcast or audiobook source to build and test against. |
| 2026-12-17 | Station favourites and logos (1.8.0, idea 8; plan `docs/plans/1.8.0-stations.md`): **the card's own list per Home Assistant user** (frontend per-user data, key `hifi_music_player_stations`), with Music Assistant's station favourites joined in, not Music Assistant favourites only (those miss Radio Browser and presets, and users without Music Assistant). Removing a Music Assistant favourite in the card hides it there (Home Assistant has no service to remove one). Logos only through Home Assistant's Radio Browser integration. A preset of another speaker plays on the chosen speaker through Radio Browser, never on its own speaker. |
| 2026-12-16 | Listening history (1.7.0, idea 6; plan `docs/plans/1.7.0-history.md`): **kept with the Home Assistant user** in the frontend's per-user data, not per browser (follows the person across devices and cards) and not from Home Assistant's recorded history (10 days by default, can't see This browser). Only plays started from the card count, a track as its album or folder. Plays kept 35 days, 200 entries. The old Recently played list moves in once, without dates. Lyrics (idea 5) dropped: it would send each track to an outside service. |
| 2026-12-25 | Keep the song you heard on the radio (1.14.0; plan `docs/plans/1.14.0-radio-songs.md`): **a list of its own** (not Liked: a song from the radio is only a text and can't play), 500 songs per Home Assistant user; **Find** searches and the user picks the match, the card never picks one itself |
| 2026-12-25 | Mixtapes as a cassette, and the equaliser (1.15.0; plan `docs/plans/1.15.0-cassette-and-equaliser.md`): the two sides are **worked out** from the mixtape, only the paper colour is stored; a speaker's label is known only to the browser that started the mixtape. The equaliser is for This browser only, kept per device |
| 2026-12-24 | Echo speakers without Music Assistant's skill (1.13.0; plan `docs/plans/1.13.0-echo.md`): through Alexa Devices or Alexa Media Player, **a request by name only** (nobody can send sound to an Echo). An Echo is listed once; the card names what Alexa really started and never retries by itself. Option `alexa_music` (Spotify by default, `none` for radio only). |
| 2026-12-25 | Bitrate of a station on a speaker (1.13.1): from Music Assistant's queue, else the Radio Browser directory entry of the stream's address. It is the station's own bitrate, not a measurement. Stations started outside Music Assistant show none. |
| 2026-12-25 | Dropped from the ideas: colours taken from the album cover, and pictures on the theme gallery tiles (the colour swatches stay). |
| 2026-12-27 | Where search results come from, and sources that stay up to date (1.16.0; plan `docs/plans/1.16.0-source-labels-design.md`): **a tag on each row and filter buttons**, not results grouped by service. A filter shows only what the search found. The sources are checked when the library opens or the page comes back (after 5 minutes, fixed) and every `library.refresh_minutes` (60 by default, the user's choice); **a failed check removes nothing**. Music Assistant's services as rows in Sources wait for Home Assistant 2027.1. |
| 2026-12-27 | "Didn't start" on a speaker (1.16.1): what the speaker plays is read **before** the request, so a speaker that answers quickly, or the station already on, counts as started. After 20 seconds the message shows, and goes away by itself if the music starts later. |

## Functional requirements

### Players and discovery
- Work with every `media_player`. With Music Assistant installed, list its players by default; otherwise list entities that look like speakers (play media, have volume; not TVs, remotes, Jellyfin/Plex sessions, buzzers, voice satellites).
- Let the user include/exclude by entity, area and integration, rename/hide/reorder (editor writes `discovery.overrides`), and keep the selection per browser or in an `input_select`.
- Show only the controls a player supports (`supported_features`); no dead buttons.
- "This browser" plays in the dashboard tab with real levels where the stream allows it, with a queue, Shuffle and Repeat, gapless playback and optional crossfade, lock-screen and media-key controls, and a queue kept over a reload, and an equaliser with Loudness.
- Echo speakers without Music Assistant's Alexa skill: stations and mixes by name through Alexa Devices or Alexa Media Player; the card says what Alexa really started, and what can't play.
- Speakers panel: group speakers, move the music to another Music Assistant player.

### Display
- Eight built-in themes (Streamer, VU Console, Helm, Reel Deck, Winamp, Turntable, Cassette Deck, Aura), each in wide, compact (tablet) and mini (phone) layouts, dark and light. Themes added later are files of their own next to the card, loaded when picked; if one can't be loaded the card says which file is missing and keeps its theme.
- Theme choice: the theme menu (Pinned, Recent, All themes…) and the theme gallery (search, style filters, keyboard, full screen on phones), fast with hundreds of themes. Each browser remembers its choice unless `remember_theme: false`.
- Audio format when known, only the known parts (`FLAC · 24-bit / 96 kHz · 4.6 Mbps`), HI-RES / LOSSLESS badges.
- Status that tells the truth: Connecting, Buffering, Reconnecting, "Sent to …" then "Playing on …", clear errors with what to do next.
- Radio mode (live stream, no levels for 2 s, or any speaker):
  - Streamer: 2-minute buffer-health graph, KB (bitrate) / BF (buffer) rows, time on air and clock.
  - VU Console: SIGNAL (buffer, or LINK on speakers) and KBPS needle meters on the same faces, a preset tuner dial, a radio-style display (song, `PS` station, clock, on-air time, RDS).
  - Helm: buffer health in Helm colours, KB / BF rows, big clock with ON AIR, KBPS side block.
  - Reel Deck: SIGNAL and KBPS needles as VU Console, clock with on-air time, the counter counts seconds on air.
  - Bitrate/codec for browser radio from the Radio Browser directory entry of the stream address; on a Music Assistant player the bitrate, codec and sample rate come from Music Assistant (else the same directory). Other speakers report none, so the KBPS meter stays at rest.

### Media browser
- Sources found automatically: HA media sources (folders, Samba/NFS through HA storage, Radio Browser, DLNA, Jellyfin/JellyHA), libraries reached through integrations' players (Plex, Sonos, Kodi, …), Music Assistant, "On this player".
- Finder-style columns (list on phones), Play / Play next / Add to queue / Play all / Shuffle, Up next queue, search (Music Assistant, Jellyfin, Radio Browser, opened folders), remembered place.
- Search results carry the service they come from, with a button per service when there are two or more.
- The Sources list keeps itself up to date without moving what the user has open.
- Kept with the Home Assistant user, so each person has their own on every device: History (recent, this week, this month), Stations with logos, Liked, My mixtapes, Heard on the radio (♪+ keeps the song a station sends; Find looks it up).
- In the Cassette Deck theme a mixtape is a cassette: cover, two sides, Flip; the cassette turns over when the side changes.

### Wall tablet
- `wall_mode` (minutes): while music plays and nobody touches the page, a full-screen view with the artwork, title, clock and a few big keys; a tap outside the keys closes it.

### Editor
- Visual editor with a Basic page and All settings (Players, Library, Look, Layout, Controls); every YAML option is reachable.
- Themes are chosen without YAML on the Look tab: pinned strip (order, unpin) and a gallery of every theme (default, pin).

### Quality
- Accessible: real buttons and sliders, keyboard order, screen-reader values, 4.5:1 contrast, tap targets ≥ 44 px on tablets/phones.
- Languages: English, Greek, German, French, Spanish, Italian; HA user language by default, `language:` overrides.
- Performance: re-render only when a shown entity changes; stop drawing off screen (`pause_offscreen`) and when nothing moves; honour reduced motion.
- Size: the card file grows by at most 10 KB per release; a theme file is at most 40 KB (checked in CI).
- Every theme passes the theme contract (or lists its gaps) and is reviewed in the gallery pictures, dark and light, at every width, before it is merged.

## Non-goals
- Video, photo or TV-remote features.
- Simulated meters or guessed metadata.
- Imitating a specific brand's or franchise's product design or interface.
- Connecting to network shares or services directly (the card always goes through Home Assistant).
- Loading theme code from anywhere but the card's own release (no theme packs from other repositories).
