# Glasstify

Spotify for Mac, dressed like Apple Music, in Liquid Glass.

- **Glass that bends light.** The player and toolbar refract what scrolls under them, with a lens map drawn to each control's exact size.
- **Edge-to-edge layout.** Pages run under a floating library, toolbar, queue and player.
- **Colour from the cover.** Albums, playlists and artists tint the whole window.
- **A full-window player.** Click the cover in the player: moving artwork colours and big synced lyrics. Click a line to jump there, Esc to close. Option-click the full screen button for Spotify's own.
- **Light and dark**, clearer glass and an accent taken from the artwork, under *Glasstify settings* in the profile menu.

It changes how Spotify looks and nothing else: no ad blocking, no unlocked features, no requests to anyone but Spotify.

## Install

```sh
brew install spicetify-cli
./install.sh
```

If Spicetify cannot write to Spotify, allow your terminal in **System Settings > Privacy & Security > App Management**, reopen it and run the script again.

Spotify removes the theme when it updates itself. Run `./install.sh` again to bring it back. `./uninstall.sh` restores Spotify.

## Develop

`theme/` is what Spicetify loads: `user.css` for the look, `theme.js` for lenses, artwork colour and the full-window player, `color.ini` for Spotify's base palette. There is no build step.

```sh
/Applications/Spotify.app/Contents/MacOS/Spotify --remote-debugging-port=9229 '--remote-allow-origins=*'
node tools/live.mjs               # push theme/ into the running app
node tools/cdp.mjs shot out.png   # screenshot; see the file for eval, click, hover, size
```

The debugging port gives any local program control of the Spotify window, so only open it while developing.

Prefer `data-testid`, ids and `Root__*` / `main-*` names in selectors. Hashed class names change with every Spotify release.

## Credits

Inspired by [Chroma](https://github.com/skopevoj/spoti.pw) for iOS; none of its code is used. [mcloud](https://github.com/mcloudHQ/mcloud) and [Glasswork](https://github.com/brandons/glasswork) were useful references for how Spotify's Mac client behaves. Built on [Spicetify](https://spicetify.app).

Not affiliated with Spotify or Apple.
