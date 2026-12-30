#!/bin/bash
# Change Spotify's icon in the Dock and Finder.
#   ./icon.sh              pick from a list
#   ./icon.sh aurora       one of the icons in icons/
#   ./icon.sh my-icon.png  any picture (PNG, JPEG, ICNS…)
#   ./icon.sh reset        Spotify's own icon again
#   ./icon.sh list         the names
# The choice is remembered, and install.sh puts it back after a Spotify update.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
die() { printf '%s\n' "$*" >&2; exit 1; }
[[ "$(uname)" == Darwin ]] || die "Glasstify is for macOS."

names() { for f in "$here"/icons/*.png; do basename "$f" .png; done; }
saved="${XDG_CONFIG_HOME:-$HOME/.config}/glasstify/icon"
app="${GLASSTIFY_APP:-/Applications/Spotify.app}"
[[ -d "$app" || -n "${GLASSTIFY_APP:-}" ]] || app="$HOME/Applications/Spotify.app"
[[ -d "$app" ]] || die "Spotify.app was not found."

pick="${1:-}"
if [[ -z "$pick" ]]; then
  pick="$(names | osascript -l JavaScript -e '
    ObjC.import("Foundation");
    function run() {
      const input = $.NSString.alloc.initWithDataEncoding($.NSFileHandle.fileHandleWithStandardInput.readDataToEndOfFile, 4).js;
      const app = Application.currentApplication();
      app.includeStandardAdditions = true;
      const got = app.chooseFromList([...input.trim().split("\n"), "reset"], { withPrompt: "Spotify icon", withTitle: "Glasstify" });
      return got ? got[0] : "";
    }')"
  [[ -n "$pick" ]] || exit 0
fi

case "$pick" in
  list) names; exit ;;
  reset) image="" ;;
  --saved) [[ -f "$saved" ]] || exit 0; image="$saved" ;;
  *)
    if [[ -f "$here/icons/$pick.png" ]]; then image="$here/icons/$pick.png"
    elif [[ -f "$pick" ]]; then image="$(cd "$(dirname "$pick")" && pwd)/$(basename "$pick")"
    else die "There is no icon called \"$pick\". Try: $(names | tr '\n' ' ')"; fi ;;
esac

# The same thing Finder does when you paste a picture into Get Info. Paths go in as arguments, never as code.
result="$(osascript -l JavaScript -e '
  ObjC.import("AppKit");
  function run([app, image]) {
    const picture = image ? $.NSImage.alloc.initWithContentsOfFile(image) : $();
    if (image && (picture.isNil() || !picture.isValid)) return "unreadable";
    return $.NSWorkspace.sharedWorkspace.setIconForFileOptions(picture, app, 0) ? "ok" : "refused";
  }' "$app" "$image")"
case "$result" in
  ok) ;;
  unreadable) die "That file is not a picture macOS can read." ;;
  *) die "macOS did not allow the change. Allow your terminal in
System Settings > Privacy & Security > App Management, reopen it and retry." ;;
esac

if [[ -z "$image" ]]; then rm -f "$saved"
elif [[ "$image" != "$saved" ]]; then mkdir -p "$(dirname "$saved")"; cp "$image" "$saved"; fi
[[ "$pick" == --saved ]] || echo "Done. If the Dock still shows the old icon, quit Spotify and open it again."
