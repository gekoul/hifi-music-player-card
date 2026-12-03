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

## Functional requirements

### Players and discovery
- Work with every `media_player`. With Music Assistant installed, list its players by default; otherwise list entities that look like speakers (play media, have volume; not TVs, remotes, Jellyfin/Plex sessions, buzzers, voice satellites).
- Let the user include/exclude by entity, area and integration, rename/hide/reorder (editor writes `discovery.overrides`), and keep the selection per browser or in an `input_select`.
- Show only the controls a player supports (`supported_features`); no dead buttons.
- "This browser" plays in the dashboard tab with real levels where the stream allows it.
- Echo speakers without Music Assistant's Alexa skill: radio through Alexa Media Player, with honest notices.
- Speakers panel: group speakers, move the music to another Music Assistant player.

### Display
- Four themes (Streamer, VU Console, Helm, Reel Deck), each in wide, compact (tablet) and mini (phone) layouts, dark and light.
- Audio format when known, only the known parts (`FLAC · 24-bit / 96 kHz · 4.6 Mbps`), HI-RES / LOSSLESS badges.
- Status that tells the truth: Connecting, Buffering, Reconnecting, "Sent to …" then "Playing on …", clear errors with what to do next.
- Radio mode (live stream, no levels for 2 s, or any speaker):
  - Streamer: 2-minute buffer-health graph, KB (bitrate) / BF (buffer) rows, time on air and clock.
  - VU Console: SIGNAL (buffer, or LINK on speakers) and KBPS needle meters on the same faces, a preset tuner dial, a radio-style display (song, `PS` station, clock, on-air time, RDS).
  - Helm: buffer health in Helm colours, KB / BF rows, big clock with ON AIR, KBPS side block.
  - Reel Deck: SIGNAL and KBPS needles as VU Console, clock with on-air time, the counter counts seconds on air.
  - Bitrate/codec for browser radio from the Radio Browser directory entry of the stream address; speakers report none, so the KBPS meter stays at rest.

### Media browser
- Sources found automatically: HA media sources (folders, Samba/NFS through HA storage, Radio Browser, DLNA, Jellyfin/JellyHA), libraries reached through integrations' players (Plex, Sonos, Kodi, …), Music Assistant, "On this player".
- Finder-style columns (list on phones), Play / Play next / Add to queue / Play all / Shuffle, Up next queue, Recently played, search (Music Assistant, Jellyfin, Radio Browser, opened folders), remembered place.

### Editor
- Visual editor with a Basic page and All settings (Players, Library, Look, Layout, Controls); every YAML option is reachable.

### Quality
- Accessible: real buttons and sliders, keyboard order, screen-reader values, 4.5:1 contrast, tap targets ≥ 44 px on tablets/phones.
- Languages: English, Greek, German, French, Spanish, Italian; HA user language by default, `language:` overrides.
- Performance: re-render only when a shown entity changes; stop drawing off screen (`pause_offscreen`) and when nothing moves; honour reduced motion.

## Non-goals
- Video, photo or TV-remote features.
- Simulated meters or guessed metadata.
- Imitating a specific brand's or franchise's product design or interface.
- Connecting to network shares or services directly (the card always goes through Home Assistant).
