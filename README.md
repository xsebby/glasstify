# Glasstify

Spotify for Mac, dressed like Apple Music, in Liquid Glass.

- **Glass that bends light.** The player and toolbar refract what scrolls under them, with a lens map drawn to each control's exact size.
- **Edge-to-edge layout.** Pages run under a floating library, toolbar, queue and player.
- **Colour from the cover.** Albums, playlists and artists tint the whole window.
- **A full-window player.** Click the cover in the player, Esc to close. Backgrounds move in the cover's colours (Aurora, Silk, Liquid, Bokeh), and the cover can be a vinyl or a CD that slides out and spins. Option-click the full screen button for Spotify's own.
- **Word-by-word lyrics** with second voices, backing vocals, translations and romanised lines when a song has them. Click a line to jump there. Songs with only line timing get estimated word timing, which you can turn off.
- **Over 40 options** under *Glasstify settings* in the profile menu: glass, colours, fonts, player shape and buttons, backgrounds, lyrics, what to hide. There are presets, and you can copy your look and send it to someone.
- **Icons.** `./icon.sh` changes Spotify's icon in the Dock.

It changes how Spotify looks and nothing else: no ad blocking, no unlocked features.

## Where lyrics come from

Spotify only times lyrics by line. For word timing, opening the full-window player sends the song's title, first artist and length to [BiniLyrics](https://lyrics-api.binimum.org) (served by lrc.red), then [Unison](https://unison.boidu.dev) if that has nothing, and [LRCLIB](https://lrclib.net) if Spotify has no synced lyrics either. No account details or cookies are sent, but like any website they see your IP address. Turn off *Word by word* under Lyrics to stop this and use Spotify's lyrics alone.

A match is compared with Spotify's own text and timing, and dropped if it is another song or version. If a song is still off, *Timing of this song* shifts it, and that is remembered.

## Install

```sh
brew install spicetify-cli
./install.sh
```

If Spicetify cannot write to Spotify, allow your terminal in **System Settings > Privacy & Security > App Management**, reopen it and run the script again.

## Icon

```sh
./icon.sh              # pick from a list
./icon.sh aurora       # aurora, evergreen, glass, midnight, ocean, snow, sunset, vinyl
./icon.sh picture.png  # your own
./icon.sh reset        # Spotify's
```

## Update and remove

Spotify removes the theme when it updates itself. Run `./install.sh` again to bring it back, with your icon. `./uninstall.sh` restores Spotify.

## Develop

`theme/` is what Spicetify loads: `user.css` for the look, `theme.js` for lenses, artwork colour, lyrics, settings and the full-window player, `color.ini` for Spotify's base palette. There is no build step.

```sh
/Applications/Spotify.app/Contents/MacOS/Spotify --remote-debugging-port=9229 '--remote-allow-origins=*'
node tools/live.mjs               # push theme/ into the running app
node tools/check.mjs              # end-to-end checks, muted; have a song loaded
node tools/cdp.mjs shot out.png   # screenshot; see the file for eval, click, hover, size
```

The debugging port gives any local program control of the Spotify window, so only open it while developing.

Prefer `data-testid`, ids and `Root__*` / `main-*` names in selectors. Hashed class names change with every Spotify release.

## Credits

Inspired by [Chroma](https://github.com/skopevoj/spoti.pw) for iOS; none of its code is used. [mcloud](https://github.com/mcloudHQ/mcloud) and [Glasswork](https://github.com/brandons/glasswork) were useful references for how Spotify's Mac client behaves. Built on [Spicetify](https://spicetify.app).

Not affiliated with Spotify or Apple.
