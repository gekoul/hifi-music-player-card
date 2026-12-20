# Ideas for the next versions

These are the ideas for what the card could do next. **You choose which ones get built.**

## How the vote works

- **Round 1 (open until 10 January 2027):** vote for up to five ideas in the poll in the card's thread on the
  Home Assistant community forum,
  [HiFi Music Player for Home Assistant](https://community.home-assistant.io/t/hifi-music-player-for-home-assistant-eight-themes-and-a-built-in-music-browser/1038118).
  Results show once you have voted.
- **Then:** the five ideas with the most votes become
  [feature requests on GitHub](https://github.com/gekoul/hifi-music-player-card/issues?q=is%3Aissue+is%3Aopen+label%3Aenhancement),
  with their vote counts, and are built in that order. React with 👍 on a request's first post to keep voting there.
- **Your own idea:** reply in the forum thread, or
  [send a feature request](https://github.com/gekoul/hifi-music-player-card/issues/new?template=feature_request.yml).
  New ideas join the list for the next round.

Some things the card will not do, whatever the votes: video, photo or TV-remote features; meters or track details that
are guessed rather than reported; copying a brand's product design; connecting to services or shares directly instead
of through Home Assistant.

"This browser" below means the card's own player, which plays on the device showing the dashboard.

## The ideas

### Playback

1. **Sleep timer.** Stop after 15, 30 or 60 minutes, at the end of the track or at the end of the album, with a gentle
   fade-out. Works on This browser and on speakers (on speakers, the card lowers the volume and stops the player).
2. **Equaliser and loudness on This browser.** A small equaliser (bass, mid, treble or a few bands) and a loudness
   switch, done in the browser's own audio processing, so what you hear is what the controls show. Not for speakers:
   the card can't change their sound.

### Library

3. **Playlists from the card.** Built in 1.11.0 as **Liked tracks and mixtapes** (see Already built).

### Speakers and rooms

4. **Listening presets.** One tap starts a saved combination: which speakers play together, a station or playlist and
   the volume ("Dinner", "Morning", "Party"). Set up in the card's editor.
5. **Per-speaker volume and lip-sync offset in the Speakers panel.** Each speaker in a group gets its own volume
   slider, and, where the speaker supports it, a delay setting to line it up with a TV or another room.

### Look

6. **Colours taken from the album cover.** The theme's accent colour follows the artwork of the track that is playing,
   within the theme's own style and still readable in dark and light mode. Can be turned off.
7. **Shuffle and Repeat in every theme and on phones.** Turntable, Cassette Deck and Aura, and the phone layout of
   every theme, get Shuffle and Repeat keys (today only Streamer, VU Console, Helm, Reel Deck and Winamp show them, on
   wider screens).
8. **Pictures on the theme gallery tiles.** Each tile in **All themes…** shows a small picture of the theme instead of
   its colours only.
9. **A new theme.** Say in the forum which style you would like (a jukebox, a car stereo, an e-ink panel, a pocket
   radio, …); the most wanted style becomes the next built-in theme.

## Set aside

- **Podcasts and audiobooks that resume.** Episodes and books from Music Assistant carry on where you stopped (also on
  another speaker), show which episodes you have heard, and list a book's chapters. Set aside until there is a podcast
  or audiobook source to build and test it against; say in the forum if you would use it.

## Already built

These were on the list and are now in the card, so they are not in the vote:

- **Liked tracks and mixtapes.** (1.11.0, idea 3) A ♡ on every track for your Liked list, and your own mixtapes of
  tracks from any source, kept with your Home Assistant user. Saving into Music Assistant or Jellyfin playlists isn't
  possible through Home Assistant, so the lists live in the card.
- **Song title from the station's stream.** (1.10.0) On This browser, the song the station sends, where the station
  lets a web page ask (about one station in four).
- **Wall-tablet mode.** (1.9.0) A full-screen "now playing" view for a tablet on the wall: large artwork, title, a clock
  and a few big keys; it appears after a while without touches and goes away when tapped.
- **Station favourites and logos from every source.** (1.8.0) One list of favourite stations, whichever source they
  came from (Music Assistant, Radio Browser, the speaker's presets), each with its logo.
- **Listening history.** (1.7.0) What you played most this week and this month, and when you last played an album,
  kept with your Home Assistant user.
- **Lock-screen and media-key controls for This browser.** (1.6.0) While the card plays on a phone or tablet, the lock screen
  and the notification area show the track, artwork and play / pause / next; on a computer, the keyboard's media keys
  work. Speakers already have their own controls in Home Assistant.
- **Gapless playback and crossfade on This browser.** (1.6.0) No gap between the tracks of a live album; an optional fade from
  one track into the next (off by default, a few seconds when on). Speakers do this themselves, if they can.
- **Repeat on This browser, and keep the queue after a reload.** (1.6.0) Repeat one track or the whole queue. After a reload
  or on returning to the dashboard, the queue, the track and Shuffle are still there, ready to play on.
