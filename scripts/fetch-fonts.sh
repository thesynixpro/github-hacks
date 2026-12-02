#!/usr/bin/env bash
# fetch-fonts.sh — download the two OFL typefaces into public/fonts/.
#
# The TTFs are binary, so they are NOT committed to git. They are the exact
# upstream variable-font files from google/fonts (the same bytes the local dev
# copy uses), fetched by URL and cached in public/fonts/.
#
#   bash scripts/fetch-fonts.sh
#
# Idempotent: skips a font that is already present and non-trivial in size.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/public/fonts"
mkdir -p "$DEST"

SPACE_URL="https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf"
MONO_URL="https://raw.githubusercontent.com/google/fonts/main/ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf"
OFL_SPACE="https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/OFL.txt"
OFL_MONO="https://raw.githubusercontent.com/google/fonts/main/ofl/jetbrainsmono/OFL.txt"

fetch() {
  local url="$1" out="$2"
  if [ -f "$out" ] && [ "$(wc -c < "$out")" -gt 20000 ]; then
    printf '  ok    %s (cached)\n' "$(basename "$out")"
    return 0
  fi
  printf '  get   %s\n' "$(basename "$out")"
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$url" -o "$out"
  elif command -v wget >/dev/null 2>&1; then
    wget -q "$url" -O "$out"
  else
    printf '  FAIL  neither curl nor wget is available\n' >&2
    return 1
  fi
}

fetch "$SPACE_URL" "$DEST/SpaceGrotesk.ttf"
fetch "$MONO_URL"  "$DEST/JetBrainsMono.ttf"
fetch "$OFL_SPACE" "$DEST/OFL-SpaceGrotesk.txt"
fetch "$OFL_MONO"  "$DEST/OFL-JetBrainsMono.txt"

printf '  OK    fonts ready in public/fonts\n'
[exit code: 0]