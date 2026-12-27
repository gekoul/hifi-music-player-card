# HiFi Music Player card

[![Install in Home Assistant](https://img.shields.io/badge/Install%20in-Home%20Assistant-41BDF5?style=for-the-badge&logo=homeassistant&logoColor=white)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=gekoul&repository=hifi-music-player-card&category=plugin)

A Home Assistant dashboard card with eight hi-fi themes, automatic player discovery and a built-in media browser. Pick a theme from the menu on the card.

![Streamer theme, with the spectrum and level meters moving to the music](images/streamer.png)

| | |
| --- | --- |
| **VU Console**<br>![VU Console theme](images/console.png) | **Helm**<br>![Helm theme](images/helm.png) |
| **Reel Deck**<br>![Reel Deck theme](images/reel.png) | **Cassette Deck**<br>![Cassette Deck theme](images/cassette.png) |
| **Winamp**<br>![Winamp theme](images/winamp.png) | **Aura**<br>![Aura theme](images/aura.png) |
| **Turntable**<br>![Turntable theme](images/vinyl.png) | **Streamer, light**<br>![Streamer theme in light mode](images/light.png) |

The spectrum and the meters in these pictures show the real levels of music playing in the browser. Speakers don't report levels to Home Assistant: see [`visualizer`](#controls-and-behaviour) for what the card shows then.

- Works with **every `media_player`** in Home Assistant, including the players Music Assistant creates. The card finds them by itself, or you choose and name them in the editor.
- Shows only the controls each player supports: no dead buttons.
- **Media browser drawer**: local folders, Samba/NFS shares, Music Assistant, Jellyfin, Plex, DLNA servers and radio, in Finder-style columns. Play, play next, add to queue, Play all and Shuffle. The playing track is highlighted and followed.
- **Audio format** on screen when it is known: `FLAC · 24-bit / 96 kHz · 4.6 Mbps`, with HI-RES and LOSSLESS badges.
- **This browser** output: plays on the device showing the dashboard, with real level meters and spectrum, a queue, Shuffle and Repeat, gapless playback and optional crossfade, and controls on the lock screen and media keys. The queue is still there after a reload. Radio stations included.
- **Song on air**: a station playing on This browser shows the song it sends (where the station allows a web page to ask), as speakers already do.
- **Equaliser** for This browser: five bands, four presets and Loudness. The meters show the result.
- **Radio mode**: when a live stream gives no real audio levels, the meters show real stream information instead of staying dark: buffer health, bitrate, station, clock and time on air.
- **Keep the song you heard on the radio**: **♪+** saves the song a station is playing to a list of your own, and **Find** looks it up in your music later.
- **Echo speakers**: radio stations, and a mix like a song, album or artist, through Alexa when Music Assistant's Alexa skill isn't set up. The card tells you what Alexa really started.
- **Speakers**: play on several speakers together, or move the music to another speaker. **Up next** shows the queue. **♡** adds the playing track to your **Liked** (and Music Assistant favourites), or the playing station to your **Stations**. **My mixtapes**: your own lists of tracks from any source; in the Cassette Deck theme each one is a cassette, with a handwritten cover and two sides.
- Lays itself out for any width: wide, compact (tablets) and mini (phones), with tap areas of at least 44 px on tablets and phones.
- Dark and light colours in every theme. Visual editor with a **Basic** page. English, Greek, German, French, Spanish and Italian. Keyboard and screen-reader friendly.

## Install

### Marketplace (HACS)

[![Install in Home Assistant](https://img.shields.io/badge/Install%20in-Home%20Assistant-41BDF5?style=for-the-badge&logo=homeassistant&logoColor=white)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=gekoul&repository=hifi-music-player-card&category=plugin)

The button opens the card in your Home Assistant's Marketplace (HACS): press **Download**, then reload the browser. The first time, My Home Assistant asks for your Home Assistant address.

Or open the Marketplace (HACS) yourself, search for **HiFi Music Player**, and **Download** it.

### Manual

Copy every `.js` file of the release (`hifi-music-player-card.js`, and the theme files `hifi-theme-*.js` if it has any) to
the same folder, for example `/config/www/`, and add the card as a dashboard resource:
`/local/hifi-music-player-card.js` (JavaScript module). The card loads a theme file from next to itself when the theme is
picked.

Requires Home Assistant **2026.10** or newer.

### Updating

Update in HACS, then reload the dashboard with a full refresh (Ctrl+F5, or close and reopen the app). Until then the browser may keep running the previous version.

## Quick start

```yaml
type: custom:hifi-music-player-card
```

That's all. When Music Assistant is installed, the card lists its players (Music Assistant already wraps AirPlay, Cast, DLNA, Sonos, Squeezebox, Alexa and more, and only exposes real audio outputs). Without Music Assistant it lists media players that look like speakers: they play media and have a volume, and are not TVs, remote-control entities, Jellyfin/Plex sessions, buzzers or voice satellites. Add anything else with `discovery.also`, or in the editor.

A fuller example:

```yaml
type: custom:hifi-music-player-card
theme: helm
themes: [streamer, helm]
accent: "#ff9c3a"
outputs: auto
discovery:
  exclude: [media_player.bedroom_tv]
  group_by: area
browser_player: true
library:
  folders:
    - path: media-source://media_source/local/Multimedia
      name: Multimedia
volume: { max: 0.7, step: 0.02 }
skip: { back: 10, forward: 30 }
brand: "The Smiths' House"
```

## The editor

Everything can be set in the visual editor (edit the dashboard, click the card, **Edit**). It opens on **Basic**:

- theme and accent colour (colour picker, with a **Default** button);
- players: find them automatically or choose them by hand; rename, hide and reorder each one; add "This browser";
- the Echo switch and the music service for its mixes, when one of your players is an Echo;
- the media browser on or off, and its pinned folders (add, rename, reorder, remove).

**All settings** shows every option in five tabs: Players, Library, Look, Layout and Controls. The editor remembers which view you used last. On **Look**, the card's themes are chosen in a gallery like the card's own: tap a tile to make it the default theme, use its pin key to pin it to the top of the theme menu, and reorder or unpin the pinned themes in the strip above.

## Themes

| Theme | Look |
| --- | --- |
| **Streamer** | Black glass, large artwork, spectrum and level meters. |
| **VU Console** | Brushed aluminium, two needle VU meters, a display window, your brand and model text on the face. |
| **Helm** | Retro-futuristic control panel: coloured side blocks (output, volume, kHz, bit, kbps), pill keys, a segmented volume bar. Long titles wrap onto two lines; blocks without a value stay plain colour. |
| **Reel Deck** | An open-reel tape deck: two metal reels that turn while it plays (the reel with less tape turns faster), tape packs that move from the left reel to the right as the track plays, a hand-written masking-tape label, a tape counter (seconds played), two VU meters and lever keys. The reels stand still with reduced motion. |
| **Winamp** | A retro desktop player: green text, classic transport keys, a small spectrum in the display and a large one, green to red, in the equalizer window. |
| **Turntable** | A vinyl player with a record and tonearm. |
| **Cassette Deck** | A cassette deck: the tape winding behind a metal lid, vertical level bars, keys with lamps and a volume slider. Your mixtapes play as cassettes with a side A and a side B. |
| **Aura** | A glass-style player that glows in cyan and pink, with a wide spectrum under the title. |

Every theme has dark and light colours: `mode: light`, or `mode: auto` to follow Home Assistant's dark / light setting (the light VU Console has a silver face, the light Helm a warm paper background, the light Reel Deck a silver face). The media browser follows.

### Look and feel

- **Mechanical keys** (VU Console, Reel Deck): the keys travel deeper and spring back. PLAY stays down while playing or paused, PAUSE stays down while paused, STOP springs back. On phones that support it a key press gives a short vibration (`haptics: false` turns it off).
- **Track changes** are animated in each theme's way: Streamer crossfades the cover and slides the new title in; VU Console wipes the display across with a scan line; Helm sweeps colour blocks over the title and pulls them back on the new one; Reel Deck peels the old tape label off and sticks a new one on. `transitions: false` or reduced motion turns them off.
- **Spectrum styles**: `spectrum_style: led` draws rows of LED dots, `mirror` a line mirrored around the centre; `bars` is the default.

| `led` | On a tablet |
| --- | --- |
| ![Spectrum as LED dots](images/led.png) | ![Streamer on a tablet](images/tablet.png) |

The **theme menu** (top right of the card) switches between them; each browser remembers its choice. The menu lists the card's **pinned** themes (`themes`; by default the eight built-in ones), the last three picked on this browser that aren't pinned (**Recent**), and **All themes…**, which opens the theme gallery: every theme as a tile, with a search and style filters (full screen on a phone). `theme_gallery: false` keeps the card to its pinned themes; `theme_switch: false` hides the menu. Each theme has its own layout for wide cards, tablets (compact) and phones (mini).

### Make your own theme

A theme is one folder of code: its layout for wide cards, its CSS and a few settings. The card does the rest (players, media browser, meters, errors, translations, the theme menu). One command starts a complete theme to build on:

```bash
npm run new-theme -- tubeamp "Tube Amp" --accent "#ff7a45"
```

[docs/THEMES.md](docs/THEMES.md) explains the layout, the CSS, the checks every theme must pass, and how to send it as a pull request.

## Options

YAML reference. All of it is also in the editor.

### Players

| Option | Default | What it does |
| --- | --- | --- |
| `entity` | — | One player only, no output selector |
| `outputs` | `auto` | `auto` finds players; or a list of `{entity, name, icon}` / `{browser: true, name}` |
| `discovery.source` | `auto` | `auto`: Music Assistant players when it is installed, otherwise speakers. Or `music_assistant`, `speakers`, `all` |
| `discovery.also` | — | Players to add on top of what is found |
| `discovery.include` / `exclude` | — | Only / never these players (auto mode) |
| `discovery.include_areas` / `exclude_areas` | — | Only / never these areas |
| `discovery.include_integrations` / `exclude_integrations` | — | e.g. `[cast]` |
| `discovery.prefer_music_assistant` | `true` | When a speaker exists natively and in Music Assistant, show it once (the Music Assistant one) |
| `discovery.group_by` | `area` | `area`, `integration` or `none` |
| `discovery.show_unavailable` | `false` | List offline players |
| `discovery.overrides` | — | Per player: `{name, icon, hidden, order}`. Written by the editor when you rename, hide or reorder |
| `browser_player` | `false` | Add the "This browser" output |
| `default_output` | first | Output selected on first load (name or entity) |
| `remember_output` | `true` | Remember the chosen output in this browser |
| `output_helper` | — | Keep the chosen output in an `input_select` (option names = output names) |
| `unavailable` | `dim` | `dim` or `hide` offline outputs |
| `alexa_fallback` | `true` | Echo speakers without Music Assistant's Alexa skill play stations and mixes through Alexa (see [Echo speakers](#echo-speakers)) |
| `alexa_music` | `SPOTIFY` | The music service Alexa takes a mix from, by its id in Alexa. It must be linked in the Alexa app. `none`: radio only |

### Look

| Option | Default | What it does |
| --- | --- | --- |
| `theme` | `streamer` | `streamer`, `console`, `helm`, `reel`, `winamp`, `vinyl`, `cassette` or `aura` |
| `themes` | the eight built-in | Pinned themes, at the top of the theme menu, in this order, e.g. `[streamer, helm]` |
| `theme_gallery` | `true` | `false`: only the pinned themes, no **All themes…** (a fixed set, e.g. a wall tablet) |
| `theme_switch` | `true` | Show the theme menu on the card |
| `remember_theme` | `true` | Remember the theme per browser |
| `mode` | `dark` | Colours of every theme and the media browser: `dark`, `light`, `auto` (follows Home Assistant) |
| `accent` | per theme | Accent colour, e.g. `"#7dd3fc"` (teal for Streamer, amber for Console, orange for Helm, gold for Reel Deck) |
| `spectrum_colors` | from accent | List of colours, bottom to top |
| `spectrum_style` | `bars` | `bars`, `led` (rows of LED dots) or `mirror` (a line mirrored around the centre) |
| `brand`, `model` | empty | Text printed on the Console face (Helm shows `brand` in its top bar) |
| `background` | `theme` | `theme`, `card` (your HA theme's card colour) or `transparent` |
| `fonts` | `web` | `system` avoids loading Google Fonts |
| `placeholder_art` | built-in | Image shown when there is no artwork |

### Layout

| Option | Default | What it does |
| --- | --- | --- |
| `layout` | `auto` | `auto` (by card width), `wide` (≥ 900 px), `compact`, `mini` |
| `max_height` | — | Switch to compact if wide would be taller than this |
| `show.*` | all `true` | `art`, `spectrum`, `meters`, `seek`, `outputs`, `switches`, `chips`, `volume`, `quality` (audio format) |
| `idle_text` | "Nothing playing" | |
| `wall_mode` | off | Minutes without a touch before the wall-tablet view covers the screen while music plays; `0` or unset is off |

### Controls and behaviour

| Option | Default | What it does |
| --- | --- | --- |
| `skip.back`, `skip.forward` | `10`, `30` | Seconds for the skip keys |
| `volume.step` | `0.02` | Knob step (wheel, keys) |
| `volume.max` | `1` | Top of the knob, e.g. `0.7` |
| `volume.confirm_timeout` | `20` | Seconds the knob stays grey waiting for the player to confirm |
| `visualizer` | `auto` | `auto`: real levels when available (This browser), otherwise still. `animated`: animate while playing. `off` |
| `radio_mode` | `auto` | Live streams without real levels show stream information on the meters (see [Radio mode](#radio-mode)). `off` leaves the meters as `visualizer` says |
| `radio_presets` | your stations | Stations on the Console tuner dial, in order: names, or `{name, freq, match}` (`freq` in MHz puts them on an FM scale; `match`: other text to recognise the station by) |
| `radio_buffer` | `20` | Seconds of buffer that count as full on the meters |
| `reduced_motion` | `auto` | Follows the system setting; `true` freezes meters |
| `transitions` | `true` | A short animation when the track changes (see [Look and feel](#look-and-feel)); off with reduced motion |
| `haptics` | `true` | A short vibration on key presses in VU Console and Reel Deck, on phones that support it (Android; iPhones don't) |
| `pause_offscreen` | `true` | Stop drawing when the card is off screen |
| `language` | HA language | `en`, `el`, `de`, `fr`, `es` or `it`. To add a language, see [CONTRIBUTING.md](CONTRIBUTING.md) |
| `crossfade` | `0` | This browser: seconds the next track overlaps the end of the last, 0 (off) to 12. Not for radio. A card without the option leaves it as it is; with different values on a page, the last card loaded wins. On iPhone and iPad, where a page can't set the volume, only tracks from Home Assistant itself fade; others follow on gapless |
| `connect_timeout` | `20` | Seconds a stream or speaker may take to start before the card says it failed (see [Connecting and errors](#connecting-and-errors)) |
| `key` | from the players | Name for what this card remembers per browser (output, theme, drawer). Set different keys when two cards with the same players should remember separately |

### Media browser

| Option | Default | What it does |
| --- | --- | --- |
| `library` | `true` | `false` hides the drawer |
| `library.sources` | all found | `folders`, `music_assistant`, `jellyfin`, `dlna`, `radio`, any integration name (`plex`, `sonos`, `kodi`…) or a media-source id |
| `library.folders` | — | Pinned folders: `{path, name}`, shown first in the drawer |
| `library.start` | Multimedia/Music if found | Folder the drawer opens in |
| `library.open` | `collapsed` | `expanded` to open on load (then remembered per browser) |
| `library.height` | `420` | Drawer height in px |
| `library.view` | `columns` | `columns` or `list` (phones always use list) |
| `library.audio_only` | `true` | Hide video and image files |
| `library.cache_hours` | `12` | How long folder listings are cached in the browser |
| `library.refresh_minutes` | `60` | Minutes between checks for new sources while the library is open (`0`: no timer, see [How it finds your music](#how-it-finds-your-music)) |

## Using the media browser

- Open it with the **Library** bar under the player. It plays on the output shown on the right of the bar.
- It opens where you left it, also after a reload. **History** at the top of Sources lists the albums, folders, playlists and stations you played: **Recent** (last played first), **This week** and **This month** (most played first), each with its number of plays and when it was last played. It is kept with your Home Assistant user, so it is the same on your phone, tablet and computer and on every card; another user has their own. Only what is started from the card counts (a track counts as its album or folder). When Home Assistant can't be reached, plays are kept in this browser and added later. **Clear history** empties it (tap twice). **Stations**, below it, lists your favourite stations from every source (Music Assistant, Radio Browser, a speaker's presets), each with its logo and where it came from; a ♡ on any station row adds or removes it. It is kept with your Home Assistant user too, and Music Assistant's own station favourites join it.
- **Liked** lists the tracks you liked with the ♡ on a track row (folders, Jellyfin, Music Assistant, a speaker's library, search, Up next), newest first, up to 1,000. **My mixtapes** holds your own lists: **Save as mixtape** on This browser's Up next, or the add key on a track row (into a mixtape, or a new one). Inside a mixtape: ▶, ↑ ↓, ✕, **Rename** and **Delete** (tap twice). Up to 50 mixtapes and 3,000 tracks in all. Both are kept with your Home Assistant user, like History.
- Play all, Shuffle or a row's ▶ in Liked or a mixtape play on the selected output what it can: This browser plays folder and Jellyfin tracks; a Music Assistant player also Music Assistant tracks; any speaker its own library. The rest are skipped, and the card says how many. Saving into Music Assistant or Jellyfin playlists isn't possible through Home Assistant, so mixtapes live in the card.
- **A mixtape as a cassette** (Cassette Deck theme): an open mixtape has a cover with its name, the songs and time of side A and side B, and six papers to choose from. The card splits the songs, in your order, so that the two sides are about as long. While it plays, the cassette on the deck has the mixtape's name on it; it turns over when side B begins, and **Flip** starts the other side from its first song. With Shuffle there are no sides. For a speaker, the label shows in the browser that started the mixtape, and Flip isn't in the phone's full player.

![A mixtape on the Cassette Deck: the label on the cassette, the two sides, Flip and the cover](images/tape.png)
- **Heard on the radio** lists the songs you kept with **♪+** while a station played them, newest first, up to 500, with the station and the time. **Find** (or a tap on the song) looks it up in Music Assistant, Jellyfin and the folders you have opened, and lists the tracks that match, for you to choose; ✕ takes the song off. Kept with your Home Assistant user, like Liked.

![Heard on the radio, with Find](images/heard.png)
- Fold away groups of Sources you don't use by clicking their heading; the card remembers it.
- Click a folder, album or playlist to open it in the next column; click a track to play it.
- Hover a row for **▶** (play), **⤵** (play next) and **+** (add to queue). Play next and the queue appear when the player supports them. On touch screens ▶ is always shown, also on album and folder rows, so they play without opening them.
- **Play all** and **Shuffle** above a list play the whole folder, album or playlist, in order or shuffled. On players that shuffle by themselves, and on This browser, Shuffle turns the player's shuffle on and Play all turns it off, so the player's Shuffle key shows which one is playing.
- The track that is playing is highlighted with a small equaliser, and the browser follows it when the next track starts.
- **Search** looks in Music Assistant, Jellyfin, Radio Browser stations and the folders already opened. A small tag on each result says where it comes from (Tidal, Spotify, Radio Browser, My library…), and with results from more than one place, buttons above them show one at a time. They filter what the search found: Music Assistant gives up to 12 results of each kind from all its services together. **My library** is what is saved in Music Assistant, from any service: Home Assistant doesn't say which.
- On speakers the card first says **Sent to …**, then **Playing on …** once the speaker reports the new track. If nothing starts within 20 seconds, it says so.
- Keyboard: arrow keys move between rows and columns, Enter plays. On the player, Tab goes theme menu → seek bar (← → to skip, Home / End) → transport → volume (arrow keys) → outputs → media browser.
- **Wall-tablet mode** (`wall_mode: 2`, for example): after that many minutes without a touch anywhere on the page, while music plays, the card shows a full-screen now-playing view for a tablet on the wall: the artwork in the middle, title and artist, the player's name, a clock, and big keys for volume, previous, play/pause and next. The keys act and the view stays; a tap anywhere else (or Escape) closes it, and it comes back after another wait. It closes on its own when the player stops. It is the same for every theme; in light mode it uses your Home Assistant theme's colours.
- On phones, tapping the mini player opens a full-screen view: the media browser, the output selector, and a **Player** tab with all the controls. A small now-playing bar stays at the top.
- Track rows show a small codec tag (`FLAC`, `MP3`, `HR` for hi-res) when it is known.
- **Up next** at the top of Sources shows the queue. For This browser: the whole queue, with ▶ (play now), ↑ ↓ (move) and ✕ (remove); with Shuffle on it shows the tracks to come in the order they will play. For Music Assistant players: what plays now and next and how many more are queued (Home Assistant reports no more than that), with **Clear the queue**.

## Speakers

The **⧉ Speakers** button next to the outputs (it shows only when there is something to do) opens a panel:

- **Play together with …**: tick other speakers to play the same music on them. Only speakers of the same integration that support grouping are listed (Music Assistant players, Sonos, and similar). Untick to take one out.
- **Move the music to …**: Music Assistant moves what is playing, with its queue, to another of its players and carries on there. The card switches to that speaker.

## Favourites

On Music Assistant players the card shows **♡** (a heart above the title in Streamer, a FAVOURITE / FAV key in VU Console, Helm and Reel Deck; the other themes have it in their tablet and phone layouts). It adds the playing track or station to Music Assistant's favourites, through the player's *Favorite current song* button, and turns into **♥**. For a station the card knows (played from the card, or in your Stations), on any speaker, ♡ adds it to or removes it from your **Stations** instead. For a track the card knows (played from the card, or in Liked), ♡ adds it to your **Liked** and, on a Music Assistant player, to Music Assistant's favourites too; ♥ takes it off Liked only (Home Assistant can't remove a Music Assistant favourite).

### How it finds your music

The drawer looks at what your Home Assistant already has and lists only music. Nothing is configured per integration:

1. **Home Assistant media sources**: local folders and network shares, Radio Browser, DLNA servers, Jellyfin, JellyHA and any other integration that adds one. Cameras, text-to-speech, images and video libraries are left out, as are movie, TV and Live TV branches inside a source.
2. **Libraries reached through an integration's players**: Plex, Emby, Kodi, Squeezebox, Spotify, Sonos, Roon, OwnTone, MPD, Volumio and others. One player of each integration is asked for its library. Integrations whose players only list apps (TVs, PCs) are skipped.
3. **Music Assistant**: favourites, recently added, artists, albums, playlists and radio stations.
4. **JellyHA**: your Jellyfin music as its real folder tree, plus playlists.
5. **On this player**: the selected output's own content, such as WiiM or Sonos presets, favourites and queue. It changes with the output.

The list keeps itself up to date: when you open the library, or come back to the page, after more than 5 minutes, and every `library.refresh_minutes` (60) while the library is open and the page is visible. A source you add or remove in Home Assistant appears or goes by itself, and what you have open stays open. A source that doesn't answer stays in the list.

Use `library.sources` to limit the list, by the keys above (`folders`, `music_assistant`, `jellyfin`, `radio`, `dlna`) or by any integration name (`plex`, `sonos`, `kodi`, …).

### Network shares (Samba / NFS)

The card never connects to a share itself. Add the share once in Home Assistant:
**Settings → System → Storage → Add network storage**, usage **Media**. It then appears under *Folders* in the drawer, and every player can stream from it through Home Assistant.

## Audio format

While something plays, the card shows its format when it is known, and only the parts that are known:
`FLAC · 24-bit / 96 kHz · 4.6 Mbps`, with HI-RES (24-bit or above 48 kHz), LOSSLESS and MONO / 5.1 badges. Helm shows the sample rate, bit depth and bitrate in its side blocks.

- Jellyfin through JellyHA: full details, also when a speaker plays a JellyHA stream.
- This browser: the details of the track it plays.
- Files: the codec from the file extension.
- Music Assistant players: the details Music Assistant has of the track or station (what it plays from, not the format it converts to for the speaker).
- Other players report no format to Home Assistant, so nothing is shown rather than a guess.

Turn it off with `show: { quality: false }`.

## Radio

Radio stations come from Music Assistant (its Radio section and favourites) and from Home Assistant's Radio Browser integration.

- **Speakers**: Music Assistant stations play through Music Assistant. If Music Assistant can no longer open a station, the card plays the station's own stream on the same speaker instead.
- **This browser**: Music Assistant streams only to its own players, so the card finds the station's own stream, first through Home Assistant's Radio Browser integration (by station, or by name and logo), then through the public Radio Browser directory. https streams are tried first, then the station's other streams.
- On an https dashboard, a station that streams only over plain http can't play in the browser (browsers block it). The card tells you when a stream doesn't start.
- **Echo speakers**: see below.

## Connecting and errors

From the moment you press play until there is sound, the player says what is happening: **CONNECTING…** (also while a station is looked up), then **BUFFERING…**, with a seconds counter where the spectrum is. If a stream stalls after it played, it says **RECONNECTING…** (and the radio-mode bars turn red).

If nothing plays, the player says why, in plain words, and offers what to do next:

- the station didn't answer (offline, or its stream moved);
- it streams only over plain http, which the browser blocks on a secure (https) dashboard;
- this browser can't play its stream format;
- it didn't start within `connect_timeout` seconds (20);
- no stream was found for the station;
- a speaker didn't start what was sent to it.

In this browser the buttons are **Try again**, **Other stream** and **Play on** a speaker; for a speaker, **Try again**. All have a close button.

*Other stream* appears when the station has more than one address. *Play on* switches to a speaker and plays the same thing there.

## Radio mode

A radio stream from another server plays in the browser without levels (the server sends no CORS headers), and speakers never report levels. Rather than dark or made-up meters, the card then shows what is really known about the stream. It switches on when a live stream (no duration) plays and no levels arrive for 2 seconds; music with real levels keeps the real meters.

**♪+ keeps the song.** While the station sends the name of the song, a ♪+ key (KEEP in VU Console, Helm, Reel Deck and Winamp) adds it to **Heard on the radio** in the library; tap it again to take it off. The key is there only when a song is known: on speakers when the player reports one, in This browser when the station lets a web page read it.

| Theme | Spectrum | Meters | Times |
| --- | --- | --- | --- |
| **Streamer** | Buffer health: one bar per second for the last 2 minutes, red where the stream stalled | **KB** row: bitrate (of 320 kbps). **BF** row: buffer fill, with a mark at the lowest point of the last minute. A line under it says the values in words | Time on air on the left, the clock on the right |
| **VU Console** | A tuner dial with your presets and a glowing pointer on the station | Left needle **SIGNAL** (buffer health 0–5); right needle **KBPS** (32–320). Same faces, radio scales | The display reads like a radio: song title (scrolling when long), `PS` station name and preset, clock and time on air, `RDS` |
| **Helm** | Buffer health in the Helm colours | **KB** / **BF** rows | Big clock, **ON AIR** time below it; the **KBPS** side block shows the stream bitrate |
| **Reel Deck** | (no spectrum) | **SIGNAL** and **KBPS** needles, as in VU Console; the tape packs stay half way | The clock, time on air below it; the counter counts the seconds on air |
| **Cassette Deck** | (no spectrum) | The two level bars become **SIGNAL** and **KBPS**; the tape packs stay half way | Time on air on the left, the clock on the right |
| **Winamp**, **Aura** | Buffer health, as in Streamer | (none) | Time on air, and the clock |

Where the information comes from:

- **Buffer** (This browser): how many seconds the browser has buffered ahead, and stalls. Speakers don't report a buffer, so the SIGNAL meter is labelled **LINK** and shows whether the speaker is playing or buffering.
- **Bitrate and codec**: for streams playing in the browser, from the Radio Browser directory's entry for that stream address. On a Music Assistant player, what Music Assistant knows of the station's stream, or else the directory's entry for its address. It is the station's own bitrate, not a measurement. Other speakers don't report it, so the KBPS meter stays at rest rather than guess.
- **Song title**: on a speaker, when it reports one apart from the station (Music Assistant usually does). On This browser, what the station sends: the card asks every 30 seconds, from the stream itself (its ICY metadata) or else the server's Icecast status page. Many stations don't let a web page ask; those show only the station's name.
- **Presets**: `radio_presets`, or your **Stations** in the order you added them, or else the stations you played recently in this browser, in alphabetical order.

Turn it off with `radio_mode: off`.

![Radio mode, Streamer](images/radio-streamer.png)

| | |
| --- | --- |
| ![Radio mode, VU Console](images/radio-console.png) | ![Radio mode, Helm](images/radio-helm.png) |
| ![Radio mode, Reel Deck](images/radio-reel.png) | ![Radio mode, Cassette Deck](images/radio-cassette.png) |

## Echo speakers

Music Assistant plays on an Echo only through its own Alexa skill, which you set up yourself. The skill needs an https address Amazon can reach from the internet (see the [Music Assistant guide](https://beta.music-assistant.io/player-support/alexa)). Without it, Music Assistant's Echo players are offline or refuse every command.

The card then uses the Echo's own player, from Home Assistant's [Alexa Devices](https://www.home-assistant.io/integrations/alexa_devices/) integration or from [Alexa Media Player](https://github.com/alandtse/alexa_media_player). Amazon lets nobody send sound to an Echo; Alexa can only be asked for something by name. So the card:

- plays **radio stations**: it asks Alexa for the station by name, with its country, and for a station of your own country also the city of Home Assistant's time zone. Alexa uses its own radio service, so not every station is there: some, several Greek ones among them, can't be found by any name. Play those on another speaker;
- offers **Mix like this** on a track, an album or an artist: Alexa plays music like it from a music service linked in your Alexa app (Spotify, unless you set `alexa_music`). Which songs you hear, and whether the one you picked is among them, depends on the service and your plan;
- **says what came up**: when Alexa starts another station than the one you picked, the card names it. It doesn't stop it or try again;
- says so when something can't play there: folders, playlists, mixtapes, Play next and the queue;
- shows a notice in the media browser with a **How to set it up** link (once per browser, with **Don't show again**).

An Echo whose Music Assistant player is offline appears in the output list with its own player. When Music Assistant doesn't know the Echo at all, add its player under **Also show these players** (`discovery.also`). A speaker group is listed only if it accepts play requests; those of Alexa Devices don't. An Echo that refuses Music Assistant gets an **ALEXA** tag (**RADIO** without a music service) and is checked again after a day; once the skill works, the Echo plays everything.

Turn all of this off with `alexa_fallback: false` (or the switch in the editor).

## The "This browser" output

- Plays through the dashboard tab and shows real levels on the meters and spectrum.
- Browsers need one tap before audio starts (autoplay rule).
- Streams from other servers without CORS headers still play, but without levels.
- Playback stops when the tab closes or the device sleeps.
- The lock screen, the notification area and media keys show the track and its artwork and control the player (play, pause, previous, next, seek) in Chrome, Edge, Safari and Firefox. The Home Assistant phone app's built-in browser view may not show them.
- **Equaliser**: the **EQ** key next to the output list opens five bands (60 Hz, 250 Hz, 1, 4 and 12 kHz; −12 to +12 dB), the presets Flat, Bass, Vocal and Treble, **Loudness** (more bass and treble the lower the volume, nothing from 70 % up; not on iPhone and iPad) and Reset. The overall level drops by the largest boost, so a boost doesn't distort. Each device keeps its own setting. It can't change the sound of a speaker, nor of a station whose server doesn't allow it; the panel says so.

![The equaliser of This browser](images/eq.png)
- Gapless: the next track loads while one plays and starts the moment it ends (close to gapless; not sample-exact). With `crossfade`, the next track starts that many seconds early and the volumes cross; a hand skip ends the fade at once.
- Repeat: off, all (after the last track comes the first), one (the track plays again). Not for radio.
- The queue, the track, its position, Shuffle and Repeat are kept in this browser. After a reload the player shows them paused; Play carries on where it was (browsers don't let a page start sound by itself). A saved address that has expired is looked up again in the library.
- Folders, Jellyfin/JellyHA, Radio Browser, Music Assistant radio and other media-source items play here. A file that can't play is skipped and the next one plays.
- Other Music Assistant items (tracks, albums, playlists) and libraries reached through other players (Plex, Sonos…) can't play here.

## Troubleshooting

| You see | What to do |
| --- | --- |
| A fix or feature from a new version is missing | Reload the dashboard with Ctrl+F5 (or close and reopen the app) after updating in HACS |
| A player you expected isn't listed | Add it with `discovery.also` or in the editor; check `discovery.source` |
| "can't play … the stream did not start in this browser" | The station is offline or streams only over plain http. Play it on a speaker instead |
| "… hasn't started …" | The speaker accepted the command but didn't start within 20 seconds: check that it is on and reachable |
| "an Echo plays only radio stations, or a mix…" | Set up Music Assistant's Alexa skill to play everything on the Echo |
| "Alexa is playing … instead" | Alexa's radio service found another station by that name, or doesn't have yours. Say the station's name to the Echo to hear what Alexa finds |
| "Alexa may not have this station" | Nothing started within 20 seconds. Alexa's radio service probably doesn't have the station: play it on another speaker |
| "Alexa can't use …" | Link the music service in the Alexa app, or set another one in `alexa_music` |
| An error message from a player | The card shows the player's own message; the Home Assistant log has the details |

## Player compatibility

| Integration | Status |
| --- | --- |
| Music Assistant (AirPlay, Cast, Squeezebox, DLNA, Snapcast…) | Tested |
| WiiM / LinkPlay | Tested |
| Jellyfin through JellyHA (library and streams) | Tested |
| Echo without Music Assistant's Alexa skill | Stations and mixes, through Alexa Devices or Alexa Media Player |
| Sonos, Google Cast, DLNA, HEOS, MusicCast, Bluesound, Spotify, Apple TV, Kodi, Plex | Not yet tested — reports welcome |

What works per feature, and how to test and report your player: [COMPATIBILITY.md](COMPATIBILITY.md). Use the **Player compatibility** issue form to add yours.

## Development

```bash
npm ci
npm run build      # dist/hifi-music-player-card.js
npm run watch
npm test           # unit tests (Vitest) and browser tests (Playwright, test/harness.html with a mock Home Assistant)
npm run new-theme  # start a new theme: see docs/THEMES.md
```

How the code is organised, the requirements behind it and the release process: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md), [docs/RELEASING.md](docs/RELEASING.md). [CLAUDE.md](CLAUDE.md) has the working rules for AI coding agents (Claude Code).

Releases: bump `version` in `package.json` and merge to `main`. The Release workflow tests, tags `vX.Y.Z` and publishes a GitHub release with the built file, which HACS installs. A version with a hyphen (`1.0.0-beta.1`) becomes a pre-release. Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Feature ideas

**Vote for what comes next:** [docs/IDEAS.md](docs/IDEAS.md) lists the ideas for the next versions, with a poll in the
card's [community forum thread](https://community.home-assistant.io/t/hifi-music-player-for-home-assistant-eight-themes-and-a-built-in-music-browser/1038118)
(open until 10 January 2027). The five with the most votes become feature requests here.

[Browse feature ideas](https://github.com/gekoul/hifi-music-player-card/issues?q=is%3Aissue+is%3Aopen+label%3Aenhancement) and react with 👍 on an idea’s first post to vote for it. If your idea is new, [submit a feature request](https://github.com/gekoul/hifi-music-player-card/issues/new?template=feature_request.yml) and describe what you’d like to do with the card.

## Contributors

- [George Koulogiannis (@gekoul)](https://github.com/gekoul) maintains the card.
- [@arkas80](https://github.com/arkas80) contributed the Winamp, Turntable, Cassette Deck and Aura themes in [PR #12](https://github.com/gekoul/hifi-music-player-card/pull/12).

## Licence

MIT
