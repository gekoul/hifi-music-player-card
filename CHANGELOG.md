# Changelog

## 1.16.1 — 2026-12-27

Fixes for speakers:

- The card no longer says that a speaker "didn't start" a station or a song while it is playing. This happened when the speaker started before Home Assistant had answered the card, and when you chose the station that was already on.
- When a speaker needs more than 20 seconds to start, the message goes away by itself once the music plays.

## 1.16.0 — 2026-12-27

**Search tells you where the music comes from, and new sources appear by themselves.**

Search:

- Every result has a small tag with its source: Tidal, Spotify, Radio Browser, Jellyfin, your folders, or **My library** for what you have saved in Music Assistant. On phones and narrow cards the source is on the second line.
- When the results come from more than one place, buttons above them show one source at a time. Playing a song then queues only the songs you see.
- The same tags and buttons are there when you look up a song you kept from the radio.
- A song from a streaming service can't play on This browser. The card now says so by name: "Tidal can't play in this browser. Choose a speaker."

Sources:

- The list of sources keeps itself up to date. Until now a new one could take up to 12 hours to appear, and a tablet on the wall didn't see it before the page was loaded again.
- The card checks when you open the library or come back to the page after more than 5 minutes, and every 60 minutes while the library is open. Set your own time in the editor (**Check for new sources every**), or with `library.refresh_minutes`; `0` turns the timer off.
- What you have open and selected stays as it is, and a source that is slow to answer is not removed.

Fixes:

- In light mode, the small buttons in the library (Play all, Shuffle, and Recent, Week and Month in History) are dark enough to read.
- In the Helm theme, the text of a pressed button in the library can be read.

## 1.15.1 — 2026-12-26

Fixes:

- A cover or a station logo that fails to load no longer hides the pictures that come after it (the cover in the compact player and the wall view; the rows of the library).
- Messages show a title with `$` in it as it is.
- In the Speakers panel, a speaker that could not join is no longer left ticked.

Fixes for the library:

- Your **stations** can't be replaced by a single station any more when Home Assistant doesn't answer while the card starts: a station can't be added until the list has been read, and the card says so.
- A station that is still being looked up for This browser no longer takes over from something you started meanwhile.
- The folder you are in is remembered again after you leave the dashboard view and come back.
- A new mixtape that couldn't be saved says "Not saved", not "Mixtapes are full".

Fixes for This browser:

- **Add to queue** and **Play next** work on every row of a folder, not only the first. **Play next** puts the track right after the one playing.
- Removing the playing track from Up next when it is the last one stops the music, instead of leaving it playing under another title.
- After the queue has ended, **Play** starts it again from the first track, and a track added then plays. So does a track added after you removed the last one.
- A track that is paused before it starts, or that the browser doesn't let start by itself, is shown as paused, not as "timed out".

## 1.15.0 — 2026-12-25

**Your mixtapes are cassettes now, and This browser has an equaliser.**

Mixtapes, in the **Cassette Deck** theme:

- **A handwritten cover.** An open mixtape shows its name and its songs on two sides, each with its playing time. Six papers to choose from: cream, blue, pink, green, yellow and grey. The mixtapes you already have get their two sides by themselves.
- **Side A and Side B on the deck.** The cassette in the window carries the mixtape's name on its paper. When the music goes on to side B, the cassette turns over, without a pause in the music. **Flip** turns it by hand and starts the other side from its first song.
- When the card knows the length of every song, the tape winds over the whole side, not song by song.
- It works on This browser and on speakers. For a speaker, the label shows on the device you started the mixtape from. In the phone's full player, Flip is there for This browser only.

The equaliser, in every theme:

- **EQ**, a new key next to the output list while This browser is the output, opens five bands (60 Hz to 12 kHz, up to 12 dB up or down) with the presets **Flat**, **Bass**, **Vocal** and **Treble**.
- **Loudness** gives fuller bass and treble when you listen quietly, and fades out as you turn the volume up. Not on iPhone and iPad, where a web page can't set the volume.
- The level meters and the spectrum show the sound after the equaliser. Each device keeps its own setting.
- It is for This browser only: the card can't change the sound of a speaker. Some radio stations don't allow their sound to be adjusted; the panel says so when one is playing.

## 1.14.0 — 2026-12-25

- **Keep the song you heard on the radio.** While a station plays and sends the name of the song, a new key, **♪+**, keeps it with one tap. Tap it again to take the song off. It is in every theme, and in the phone's full player.
- **Heard on the radio**, a new list in the library, holds the songs you kept, newest first: the song, the artist, the station and when you heard it. Up to 500 songs. Each person in the house has their own list, on every device.
- **Find** on a song looks it up in Music Assistant and in your own library, and shows the tracks that match. You choose the right one, and play it, like it or add it to a mixtape as usual.
- The key appears only when the station sends the song and the player reports it. In This browser, many stations don't let a web page read the song, so there is no key.

## 1.13.1 — 2026-12-25

- **The bitrate of a station on a speaker.** While a station plays on a Music Assistant player, the card now shows its bitrate, codec and sample rate: on the KBPS meter, in the line of text under it and in the audio format. They come from Music Assistant; when it doesn't know the bitrate, the card looks the station's address up in the Radio Browser directory. It is the station's own bitrate, not a measurement of what reaches the speaker.
- **The format of tracks on Music Assistant players** shows too, where Music Assistant knows it (for example `FLAC · 24-bit / 96 kHz`).
- Stations started outside Music Assistant still show no bitrate, rather than a guess.

## 1.13.0 — 2026-12-24

- **Echo speakers through Home Assistant's own Alexa Devices integration**, as well as Alexa Media Player. An Echo whose Music Assistant player is offline (no Alexa skill) now appears in the output list with its own player.
- **Mix like this.** On an Echo that plays through Alexa, tracks, albums and artists have a **Mix like this** key: Alexa plays music like it from a service linked in your Alexa app. Spotify by default; new option `alexa_music` for another one, or `none` for radio only.
- **Stations by name and place.** Alexa is asked for a station with its country (and, for your own country, the city of Home Assistant's time zone), so that it finds the right one among stations with similar names.
- **What Alexa really started.** The card waits for the Echo's answer and names it, also when it is another station than the one you picked. A station of the same name on another frequency counts as another station. When nothing starts, the card says that Alexa may not have the station; some, several Greek ones among them, can't be found by any name. A change of volume no longer counts as an answer.
- **Reels on slow devices.** When a device draws only a few frames a second, the reels of the Reel Deck and the Cassette Deck could seem to turn backwards. They now turn more slowly there instead.
- An Echo no longer offers Play next and Add to queue when it can't do them, and the card says why a folder, a playlist or a mixtape can't play there.

## 1.12.0 — 2026-12-22

- **Cassette Deck, redrawn.** The cassette sits behind a metal lid with one wide window: you see the hubs turn and the tape wind from the left one to the right one, with the tape heads below. Next to it, two slim vertical level bars (amber, red above 0); for live radio they show the signal and the bit rate.
- **New keys on the Cassette Deck.** A small lamp at the top of each key and a bar at the bottom light when the key is pressed or selected: green for Play, amber for the others. Separate Play and Pause keys, a vertical volume slider with Mute below it, and an eject key that opens the library. A stream that is connecting or has failed now shows its message on this theme too, with Try again.
- **Tablet and phone** versions of the same deck: the window, the level bars instead of the spectrum strip (tablet), the same keys. In light mode the deck is silver, and its text and face follow Home Assistant's theme when that is light.
- The Cassette Deck's default accent colour is now amber (`#f2a33a`); set `accent: "#ff6b35"` for the old orange.
- **Reel Deck and Cassette Deck: the reels turn the right way.** They turned clockwise, against the tape; now they turn anticlockwise, as on a real deck, and on the Reel Deck the right reel winds up the tape as it fills.

## 1.11.0 — 2026-12-20

- **Liked.** A ♡ on every track row (folders, Jellyfin, Music Assistant, a speaker's library, search, Up next) adds the track to **Liked**, at the top of the library; tap ♥ to take it off. Newest first, up to 1,000 tracks (the oldest drops off, and the card says so once).
- **The player's ♡ for a track the card knows** (played from the card, or in Liked): it adds the track to Liked and, on a Music Assistant player, also to Music Assistant's favourites; ♥ takes it off Liked only (Home Assistant can't remove a Music Assistant favourite). The heart shows whether the track is in Liked. Stations work as before; for a track the card doesn't know, ♡ adds it to Music Assistant's favourites, as before.
- **My mixtapes.** Your own lists of tracks from any source: **Save as mixtape** on This browser's Up next, or the add key on a track row (into a mixtape, or a new one). Inside a mixtape: ▶, ↑ ↓, ✕, **Rename** and **Delete** (tap twice). Each mixtape row shows its tracks, time and the first track's artwork. Up to 50 mixtapes and 3,000 tracks in all; a name is cut to 60 characters, and an empty one becomes the date and time.
- **Playing a list.** Play all, Shuffle and a row's ▶ (from that row on) play on the selected output what it can: This browser plays folder and Jellyfin tracks, a Music Assistant player also Music Assistant tracks, a speaker its own library. The card says how many it skipped; when nothing can play it says so and the music playing goes on. Jellyfin addresses are fetched fresh before they play.
- Liked and My mixtapes are kept with your Home Assistant user, like History and Stations, so each person has their own on every device (in this browser while Home Assistant can't be reached).

## 1.10.0 — 2026-12-19

- **The song a station sends, on This browser.** While a station plays in the browser, the card asks the station every 30 seconds for the song it is playing: from the stream itself, or else from the server's status page. The song becomes the title, with the station on the line under it; it also shows in radio mode, on the phone's lock screen and in the wall view. Only what the station sends is shown, never a guess; text that is just the station's name is left out. Many stations don't let a web page ask, so they keep showing only their name (in a test of 39 popular stations, about one in four gave the song). On speakers nothing changes: Music Assistant already reports the song.

## 1.9.0 — 2026-12-17

- **Wall-tablet mode.** With `wall_mode: <minutes>`, a tablet on the wall shows what is playing full screen after that many minutes without a touch: the artwork in the middle, title and artist, the player's name, a clock, and five big keys (volume down, previous, play/pause, next, volume up). The keys act and the view stays; a tap anywhere else, or Escape, gives the dashboard back. It comes only while music plays, stays while paused, and goes when the player stops. Light mode takes its colours from your Home Assistant theme; the content moves a few pixels each minute so nothing burns into the screen.

## 1.8.0 — 2026-12-17

- **Stations.** Your favourite stations in one list at the top of the library, whichever source each came from: Music Assistant, Radio Browser, or a speaker's own presets. Each row shows the station's logo and where it came from; tap it to play on the selected speaker. A speaker's preset played on another speaker, and a Music Assistant station on a speaker outside Music Assistant, is found by name in Radio Browser (through Home Assistant) and played from there.
- **♡ on every station.** Station rows in any list have a heart: tap to add the station, tap again to remove it. The player's ♡ key adds or removes the station that is playing, on any speaker, when the card knows it (played from the card, or already in your list); for songs it still adds to Music Assistant's favourites.
- Music Assistant's own station favourites show in the list without adding them; removing one in the card hides it there only (Home Assistant can't remove a Music Assistant favourite).
- **Logos.** The source's picture, or else a logo found by name through Home Assistant's Radio Browser integration and kept with the station; otherwise the station's initials, in the theme's colour. While one of your stations plays and the speaker shows no picture, its logo is the artwork.
- The list is kept with your Home Assistant user, like History (in this browser while Home Assistant can't be reached).
- The VU Console tuner dial uses your stations as presets, in the order you added them, when `radio_presets` isn't set.

## 1.7.0 — 2026-12-16

- **History.** Recently played becomes History: **Recent** (last played first), **This week** and **This month** (most played first), each row with its number of plays and when it was last played. It is kept with your Home Assistant user, so the same history shows on your phone, tablet and computer and on every card, and each user has their own. Only music started from the card counts; a track counts as its album or folder. If Home Assistant can't be reached, plays are kept in this browser and added once it can. **Clear history** in the column's header empties it (tap again to confirm). The Recently played list a browser had moves in once, without dates.
- The ideas list for the vote: synced lyrics is dropped; podcasts and audiobooks, song titles from the stream, station favourites and wall-tablet mode are being built.

## 1.6.1 — 2026-12-16

Fixes to This browser, from the 1.6.0 review.

- **After a reload, before Play:** Mute works and the player shows it (it stays muted when you press Play); Stop goes back to the start of the track. Before, both did nothing until Play.
- **Track length after a reload.** Folder tracks come without a length; the player now learns it when a track loads and saves it with the queue, so after a reload the seek bar shows the length before Play.
- **A queue played to its end** comes back at its first track, from the start. Before, it came back at the last track’s final second.
- Fix: a stream from another server that plays silent through the meters moves to the plain player, as before; during a crossfade with the next track already loaded there could be no plain player free, and the card stopped with an error. It now lets go of the track loaded ahead (and if need be ends the fade) first.

## 1.6.0 — 2026-12-15

This browser plays more like a music player: lock-screen controls, Repeat, a queue that survives a reload, gapless playback and crossfade.

- **Lock screen and media keys.** On This browser, the phone's lock screen, the notification area and the keyboard's media keys show the track and its artwork and control the player: play, pause, previous, next and seek. Chrome, Edge, Safari and Firefox; the Home Assistant phone app's built-in browser view may not show them.
- **Repeat** on This browser: off, all (after the last track comes the first) and one (the track plays again). The Repeat key shows on This browser wherever the theme draws one for speakers. A track that keeps failing still stops after three tries.
- **The queue is kept over a reload.** The queue, the track, its position, Shuffle and Repeat are saved in this browser. After a reload the player shows them paused; Play carries on where it was. A saved folder or Jellyfin address that has expired is looked up again; radio stations keep their addresses.
- **Gapless.** The next track loads while one plays and starts the moment it ends.
- **Crossfade.** New option `crossfade` (seconds, 0–12, default 0 = off; in the editor's Controls tab): the next track starts that many seconds before the end and the volumes cross. Not for radio, nor when the next track hasn't loaded; Next, Previous or a row in Up next ends the fade at once. On iPhone and iPad only tracks from Home Assistant itself fade (a page can't set the volume there); others follow on gapless.

## 1.5.1 — 2026-12-13

- **Shuffle on This browser.** The browser player has a shuffle mode, and the player shows its Shuffle key on This browser too (in the themes and layouts that draw one). On, the tracks still to come play in random order; off, they go back to their own order and the music carries on after the track that is playing. Shuffle above a list in the media browser turns it on and Play all turns it off, so after a shuffled start the key stays lit instead of the shuffle showing only in a message. Up next shows the tracks in the order they will play.

## 1.5.0 — 2026-12-13

Many themes: a short theme menu, a gallery of every theme on the card and in the editor, themes that load only when picked, and checks that keep up as themes are added. The eight built-in themes look and work as before.

- **Checks for many themes.** CI holds a size budget: the card file may grow by at most 10 KB per release and a theme file may be at most 40 KB (`size-budget.json`, `npm run size`). On a pull request, the themes it adds or changes get the full theme contract and gallery pictures, with the eight built-in ones; every other theme gets a quick check (loads with no error, named buttons, readable title). A release checks every theme in full. A new test builds the card with 200 made-up themes and checks the menu, the gallery, its search, filters and keys, and the editor's picker.
- Fix: the gallery's tiles kept their size only while they all fitted; with many themes they shrank to a thin strip. They keep their height now and the gallery scrolls. On a phone, tiles no longer stretch to fill the screen.
- **Themes in the editor.** The Look tab chooses the card's themes in a gallery like the card's: tap a tile for the default theme (`theme`), its pin key pins it (`themes`), and a strip of the pinned themes reorders (‹ ›) and unpins (✕) them in menu order. Search and style filters as on the card. Replaces the theme dropdown and the checkbox list on the Look tab (the Basic page keeps its dropdown). The YAML is the same.
- **Theme gallery.** **All themes…** in the theme menu opens a panel with every theme as a tile (its colours, name and style), a search (name, style or author) and style filters (Retro, Minimal, Light, Colourful, Skeuomorphic). Tap a tile to use the theme. Arrow keys move between tiles, Enter picks, Escape closes; full screen on a phone (in the player, on its Player tab). Tiles off screen are not drawn, so a long list stays fast.
- **A shorter theme menu.** It lists the card's pinned themes (`themes`, now in the order you give; by default the eight built-in ones), the last three picked on this browser that aren't pinned (**Recent**), and **All themes…**. With nothing but the pinned themes it is the same list as before. New option `theme_gallery: false` keeps a card to its pinned themes (before, `themes` did that; now other themes stay reachable through **All themes…**). The menu is light in light mode (Aura, Helm, Turntable and Winamp keep their own).
- **Themes load when they are picked.** Every theme added after the eight built-in ones is a file of its own next to the card (`hifi-theme-<id>.<hash>.js`), loaded the first time someone picks it, so the card stays small however many themes there are. The release carries all the files and HACS installs them together. If a theme's file can't be loaded (a manual install with only the card file), the card says which file is missing and keeps its theme. `npm run new-theme` makes themes this way. There are no such themes yet: the eight are still in the card file.
- **Install button** in the README: it opens the card in your Home Assistant's Marketplace (HACS), where you press Download. The old buttons and the custom-repository steps are gone.
- **Make your own theme:** `npm run new-theme -- <id> "Name"` starts a complete theme (every control the theme contract checks, dark and light), and [docs/THEMES.md](docs/THEMES.md) explains the rest.
- Internal: each theme's menu colours, accent, aliases and style tags moved to a small catalogue entry (`src/themes/<id>/meta.ts`, listed in `src/themes/catalogue.ts`), apart from its code. The menu, the editor and the configuration read the catalogue. This is step 1 of loading themes only when they are picked (docs/plans/1.5.0-many-themes.md); nothing changes on screen.
- Internal: the tablet and phone layouts carry the theme id (`data-theme`), so a theme can style them. The tests and the gallery take the theme list from the catalogue, so a new theme is tested and pictured without editing them.

## 1.4.0 — 2026-12-11

Themes are rebuilt as modules, one folder each, so a new theme can be added without touching the card. Nothing changes on screen except the fixes below.

- **In the HACS default list:** search for HiFi Music Player in HACS. Installing it as a custom repository still works.
- Fix: **a page error while a stream was connecting or failing.** The connecting/failed text was updated in a way that broke the card's next redraw ("Cannot set properties of null"). It has been there since 1.0.0-rc.2.
- Fix: **`theme: aurora` showed Streamer.** The old spelling of Aura is accepted again, in `theme`, in `themes` and in a theme saved on the device.
- Fix: **Aura's background kept moving** when the device asks for reduced motion.
- Screen readers: the Turntable and Cassette Deck keys are named (Prev, Play, Pause, Stop, Next, Mute). Helm's Shuffle and Repeat switches say what they are and whether they're on, and so does its favourite key. Winamp's Shuffle, Repeat and Mute say whether they're on.
- Internal: a theme registry (`src/themes/registry.ts`). Each theme declares its accent, stage height, meters, output-picker style and per-frame drawing in one place, and the card looks them up instead of checking theme names. The visual editor builds its theme lists from it.
- Internal: each theme lives in its own folder, `src/themes/<id>/`, with its template, its settings and its CSS (card and media browser); the shared building blocks (keys, output picker, theme menu, status, connecting/failed box, cover) are in `src/themes/parts/`. Moving the CSS changed which of two equally specific rules loads last in a few places (Helm and Winamp compact theme button, Helm media browser in light mode, reduced motion on the Turntable and Cassette spinners); the load order now gives the same result as before. Four CSS rules for an `aurora` class the card never sets were removed.
- Tests: a theme contract (`test/e2e/contract.spec.ts`) checks every theme, in dark and light, for the same controls and behaviour, found by their accessible names; the controls some themes still lack are listed as known gaps. A unit test fails if a theme has no name in any of the six languages.
- Tests: a screenshot gallery (`npm run gallery`): every theme in dark and light, playing, paused, on the radio and after a failed stream, at three widths, with an index page. Pull requests attach it as a CI artifact. Two local checks for refactors compare screenshots (`PIXELS=1 npx playwright test pixels`) and computed styles (`PIXELS=1 npx playwright test computed`) with a record taken on main; both matched for every step of this release.

## 1.3.2 — 2026-12-06

Fixes for **This browser** when tracks can't be played, for example after Home Assistant restarts while the dashboard stays open.

- Fix: **the player no longer runs through the whole list** when every track fails. It skips at most two tracks that can't play; after three in a row it stops and says why, with Try again.
- Fix: **Stop always stops.** A track that failed to load after Stop was pressed could start the next one.
- Fix: **Jellyfin (JellyHA) tracks keep playing after Home Assistant restarts.** JellyHA's stream addresses are signed, and a restart makes the old signatures invalid. The card now notices the reconnect and gets fresh addresses for an album the next time you play from it: one request per album, not per track. Addresses that are still good are never fetched again; one that is about to run out (they last 24 hours) is renewed before it plays. If a track is still refused, the card asks for a fresh address once before moving on.
- Play after a failure starts the track again.

## 1.3.1 — 2026-12-06

- Fix: **Shuffle and Repeat looked dead in the light colours**. In Streamer and VU Console (tablet layout) with `mode: light` (or `auto` on a light HA theme), the light-mode button style hid the "on" look, so pressing Shuffle seemed to do nothing. "On" is now a filled accent ring with a dot under the button, in dark and light.
- Fix: **players that claim Shuffle / Repeat but never report them** (JellyHA, some desktop players) no longer show those switches. The card couldn't show their state, and every press sent "on" again. Shuffle play in the media browser still works on them.
- The Streamer and tablet Shuffle / Repeat buttons tell screen readers whether they are on (`aria-pressed`).

## 1.3.0 — 2026-12-05

- Added four themes: **Winamp**, **Turntable**, **Cassette Deck** and **Aura**. Thanks to [@arkas80](https://github.com/arkas80) for [contributing the themes](https://github.com/gekoul/hifi-music-player-card/pull/12).
- The theme menu respects an explicit `themes` list. Cards without a list offer all eight themes.

## 1.2.0 — 2026-12-04

- **Mechanical keys** in VU Console and Reel Deck: deeper key travel and a spring on release; PLAY stays down while playing or paused, PAUSE stays down while paused, STOP springs back. A short vibration on key presses on phones that support it (new option `haptics`, default on).
- **Track change animations** in every theme: Streamer crossfades the cover and slides the title in, VU Console wipes the display with a scan line, Helm sweeps colour blocks over the title, Reel Deck peels the tape label off and sticks a new one on. The tablet and phone layouts slide the new title in. New option `transitions` (default on); off with reduced motion.
- **Spectrum styles**: new option `spectrum_style`: `bars` (default), `led` (LED dots) or `mirror` (a line mirrored around the centre), in every theme's colours.

## 1.1.0 — 2026-12-03

- New **Reel Deck** theme: an open-reel tape deck. Two metal reels turn while it plays (the one with less tape faster), the tape packs move from the left reel to the right as the track plays, a hand-written masking-tape label with title and artist, a tape counter, two VU meters (SIGNAL / KBPS in radio mode), lever keys, an output-level knob. Wide, compact and mini layouts, dark and light colours. `theme: reel`.
- Fix: while a station was still being looked up, the timer could show a false "didn't start within 20 seconds" for a moment.

## 1.0.0 — 2026-12-01

First stable release: the same card as 1.0.0-rc.2, which had no reported problems.

- HACS now shows version numbers (1.0.0, 1.0.1 …) and offers releases only, never a commit from the main branch (`hide_default_branch`). Pre-releases (beta, rc) appear only when **Show beta versions** is on for this repository in HACS.
- Build and test tools updated (Rollup, Vitest, Playwright).

In short, what 1.0 brings: Streamer, VU Console and Helm themes in dark and light; automatic player discovery; the media browser for folders, Music Assistant, Jellyfin, Plex, DLNA and radio; This browser output with real meters; radio mode; the Speakers panel; Up next; favourites; Echo radio through Alexa; English, Greek, German, French, Spanish and Italian.

## 1.0.0-rc.2 — 2026-11-29

- **Connecting / buffering on the player**: from the moment you press play (also while a station is looked up), the status line says CONNECTING… or BUFFERING… and the spectrum area shows pulsing dots, a live seconds counter and a moving bar. RECONNECTING… when a stream stalls after it played.
- **No red bars while connecting**: in radio mode red now only means a stall after the music started.
- **Clear errors with what to do next**: the station didn't answer, only streams over plain http (blocked on a secure page), a format this browser can't play, no start within the time limit, no stream found, or the speaker didn't start. Buttons: Try again, Other stream (when the station has more addresses), Play on <speaker> (for failures in this browser), close.
- **Speakers** show Connecting… until they report the new track, then the error after the time limit.
- New option `connect_timeout` (seconds, default 20).
- **Faster radio start**: station lookups ask every country at once, and stations found are remembered for 30 days in this browser (forgotten again if all their addresses fail).

## 1.0.0-rc.1 — 2026-11-29

Release candidate for 1.0.0.

- **Up next**: the queue at the top of Sources. This browser: the whole queue, with play, move up / down and remove. Music Assistant players: now, next and how many more, with Clear the queue.
- **Light colours for every theme**: `mode: light` / `auto` now also gives VU Console a silver face and Helm a warm paper background; the media browser and the phone view follow.
- **Favourite**: ♡ adds the playing track or station to Music Assistant favourites.
- **Speakers panel**: play on several speakers together (grouping), and move the music to another Music Assistant player (queue transfer).
- **Languages**: German, French, Spanish and Italian, a test that every language has every key, and a translation guide (CONTRIBUTING.md).
- **Compatibility**: COMPATIBILITY.md with results per feature and how to test a player; a fuller report form.
- Fix: an Echo playing radio through Alexa no longer gets a false "hasn't started" warning.

## 1.0.0-beta.12 — 2026-11-29

- **Radio mode**: when a live stream plays without real levels (a stream from another server in this browser, or any speaker), the meters show real stream information instead of staying dark. Streamer: a 2-minute buffer-health graph, bitrate and buffer rows, time on air and the clock. VU Console: SIGNAL and KBPS needle meters, a tuner dial with your presets, a radio-style display. Helm: buffer health in the Helm colours, KB / BF rows, big clock with time on air. New options `radio_mode`, `radio_presets`, `radio_buffer`.
- Bitrate and codec of radio streams playing in the browser, from the Radio Browser directory.
- README: one-click **Add to HACS** button (My Home Assistant link) and radio-mode screenshots.
- Fix: the Helm KHZ / BIT / KBPS blocks showed the wrong value when only the codec and bitrate were known.

## 1.0.0-beta.11 — 2026-11-29

- **Play folders without opening them**: on touch screens the ▶ button shows on every album and folder row that can play, in every column (on desktops it shows on hover, as before).
- **Search finds radio stations** from Home Assistant's Radio Browser integration (in Home Assistant's country and GR, GB, US, DE, FR, IT), and searches every folder opened in this session.
- **Keyboard**: the theme menu comes first, then the seek bar, which is now a slider (← → by the skip steps, Home / End); screen readers hear the position.
- **Honest feedback on speakers**: "Sent to …" when the command goes out, "Playing on …" once the speaker reports the new track, and a warning if nothing starts within 20 seconds.
- The tablet layout's seek bar has a 44 px tall tap area.

## 1.0.0-beta.10 — 2026-11-29

Usability, from a test of everyday tasks on desktop, tablet and phone:
- **Tap areas**: buttons in the tablet and phone layouts are at least 44 px. Small controls in the wide layouts (Console switches and outputs, Helm pills and outputs, Streamer Stop) get a larger invisible tap area; their look is unchanged. On touch screens the media browser's rows and buttons are larger too.
- **Phone**: tapping the mini player opens a full-screen view with the media browser already open, the output selector, and Player / Library tabs. A small now-playing bar with play/pause and next stays at the top.
- **Remembered place**: the media browser opens in the folder it was in, also after a reload.
- **Recently played**: the last 12 albums, folders, playlists and stations played, at the top of Sources.
- **Tidier Sources**: groups can be folded away (remembered); "Radio stations" (Music Assistant) and "Radio · Radio Browser" are named apart; JellyHA's own source is left out when "Jellyfin · Folders" shows the same music.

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
