# Player compatibility

The card works with any Home Assistant `media_player`: it shows only the controls each player says it supports. How well a player plays music from the media browser, reports what it plays, or groups with others depends on its integration. This page collects what has been tried.

## Results so far

| Integration | Controls | Media browser | Up next | Speakers (group / move) | Favourite | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Music Assistant (AirPlay, Cast, Squeezebox, DLNA, Snapcast…) | ✓ | ✓ | now + next | ✓ / ✓ | ✓ | Tested |
| WiiM / LinkPlay (native) | ✓ | ✓ | its own queue under *On this player* | — | — | Tested |
| Jellyfin through JellyHA | ✓ | ✓ | — | — | — | Tested |
| This browser | ✓ | ✓ | full queue | — | — | Tested |
| Echo through Music Assistant, without the Alexa skill | radio only | radio only (through Alexa Media Player) | — | — | — | Tested |
| Echo Pop through Alexa Devices, without the Alexa skill | mixes only (Spotify, free plan) | by name | — | — | — | The requests to Alexa tested by hand (December 2026); the card itself not yet on a real Echo |
| Sonos | | | | | | Not yet tested |
| Google Cast | | | | | | Not yet tested |
| DLNA / UPnP (native) | | | | | | Not yet tested |
| HEOS, MusicCast, Bluesound | | | | | | Not yet tested |
| Spotify, Apple TV, Kodi, Plex | | | | | | Not yet tested |

"Tested" means used day to day by the author. Rows marked "Not yet tested" are waiting for your report.

## How to report

1. Add the card with your player (in the editor, **Players** tab, or `discovery.also`).
2. Try what applies, and note what happens:
   - play, pause, stop, previous, next, seek, volume, mute, shuffle, repeat;
   - play a folder, an album and a radio station from the media browser;
   - **Up next**: does it list what plays now and next?
   - **Speakers**: play together with another speaker, and move the music to another one;
   - the **♡** favourite button (Music Assistant players);
   - does the card say **Playing on …** after **Sent to …**? If it says the player hasn't started while music plays, the player doesn't report what it plays.
3. Open an issue: **Issues → New issue → Player compatibility report**, and fill in the form. Include the integration, the player model and, for anything that failed, the message the card showed and any error from **Settings → System → Logs**.

Thank you: each report helps the next person with the same speaker.
