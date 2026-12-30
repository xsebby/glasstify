#!/bin/bash
# Install Glasstify into the Spotify Mac app through Spicetify. Safe to run again to update.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
die() { printf '%s\n' "$*" >&2; exit 1; }

[[ "$(uname)" == Darwin ]] || die "Glasstify is for macOS."
[[ $EUID -ne 0 ]] || die "Run this without sudo."
command -v spicetify >/dev/null || die "Spicetify is missing. Install it with: brew install spicetify-cli"
[[ -d /Applications/Spotify.app || -d "$HOME/Applications/Spotify.app" ]] || die "Spotify.app was not found. The Mac App Store and web versions are not supported."

themes="$(dirname "$(spicetify path -c)")/Themes"
mkdir -p "$themes/Glasstify"
cp "$here"/theme/{color.ini,user.css,theme.js} "$themes/Glasstify/"

spicetify config current_theme Glasstify color_scheme Dark inject_css 1 inject_theme_js 1 replace_colors 1 >/dev/null

log="$(mktemp)"
trap 'rm -f "$log"' EXIT
# "apply" is enough on a patched app; a fresh or updated Spotify needs a backup first.
if ! spicetify apply >"$log" 2>&1 && ! spicetify backup apply >"$log" 2>&1; then
  tail -n 15 "$log" >&2
  die "
Spicetify could not patch Spotify. If it says it cannot write to the app, allow your
terminal in System Settings > Privacy & Security > App Management, reopen it and retry."
fi
"$here/icon.sh" --saved || echo "Your icon could not be put back." >&2
echo "Glasstify is installed. Its settings are in Spotify's profile menu."
