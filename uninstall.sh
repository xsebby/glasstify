#!/bin/bash
# Put Spotify back as it was and remove the theme.
set -euo pipefail

command -v spicetify >/dev/null || { echo "Spicetify is not installed." >&2; exit 1; }
spicetify restore
if [[ -f "${XDG_CONFIG_HOME:-$HOME/.config}/glasstify/icon" ]]; then # only an icon we set
  "$(cd "$(dirname "$0")" && pwd)/icon.sh" reset >/dev/null || echo "The icon could not be put back." >&2
fi
spicetify config current_theme "" color_scheme "" >/dev/null
theme="$(dirname "$(spicetify path -c)")/Themes/Glasstify"
rm -f "$theme"/{color.ini,user.css,theme.js}
rmdir "$theme" 2>/dev/null || true
echo "Glasstify is removed."
