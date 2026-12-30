#!/bin/bash
# Put Spotify back as it was and remove the theme.
set -euo pipefail

command -v spicetify >/dev/null || { echo "Spicetify is not installed." >&2; exit 1; }
spicetify restore
spicetify config current_theme "" color_scheme "" >/dev/null
theme="$(dirname "$(spicetify path -c)")/Themes/Glasstify"
rm -f "$theme"/{color.ini,user.css,theme.js}
rmdir "$theme" 2>/dev/null || true
echo "Glasstify is removed."
