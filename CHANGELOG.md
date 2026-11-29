# Changelog

## 1.0.0-beta.9 — 2026-11-29

- Fix: after going to another dashboard view and back, the media browser started over and didn't show the playing track. It now opens where it was, with the playing track highlighted and scrolled into view.

## 1.0.0-beta.8 — 2026-11-29

- **Echo speakers**: when Music Assistant's Alexa skill isn't set up, radio plays through Alexa Media Player (Alexa is asked to play the station by name). Music gives a clear message. A notice in the media browser links to the skill guide (once per browser), and the Echo gets a RADIO tag. Checked again after a day. New option `alexa_fallback`.
- **Editor**: opens on a Basic page (theme, accent colour, players, media browser, pinned folders); All settings shows the five tabs. Colour picker for the accent colour. Pinned folders editor.

## 1.0.0-beta.7 — 2026-11-28

- Radio on This browser finds stations through Home Assistant's Radio Browser integration first; the public Radio Browser directory is the fallback.
- On speakers, a Music Assistant station that can't be opened plays from the station's own stream.

## 1.0.0-beta.6 — 2026-11-28

- Music Assistant radio stations play on This browser.
- The card says when a stream doesn't start in the browser (station offline, or http only on an https dashboard).
- A file that can't play in the browser no longer stops a folder.

## 1.0.0-beta.5 — 2026-11-28

- Helm: side blocks without a value stay plain colour; long titles wrap onto two lines.
- Fix: the Helm volume bar didn't respond to a mouse click or drag.
- Compact layout: the theme menu opens upwards.

## 1.0.0-beta.4 — 2026-11-28

- New **Helm** theme (wide, compact and mini layouts).
- **Theme menu** on the card replaces the two-way switch; new option `themes`.

## 1.0.0-beta.3 — 2026-11-28

- **Audio format**: codec, bit depth, sample rate, bitrate and HI-RES / LOSSLESS badges while playing; codec tags in the media browser. New option `show.quality`.

## 1.0.0-beta.2 — 2026-11-26

- The media browser highlights and follows the playing track.
- Titles in the last column are never cut.

## 1.0.0-beta.1 — 2026-11-26

- First public build: Streamer and VU Console themes, automatic player discovery (Music Assistant first, speakers otherwise), This browser output, media browser with folders, Music Assistant, JellyHA, libraries of other integrations, On this player, Play all and Shuffle, visual editor, English and Greek.
