#!/usr/bin/env bash
# Shared full rebuild driver for a film directory under src/.
# Usage: bash src/common/build.sh <film-id> [render flags, e.g. --workers=6]
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: bash src/common/build.sh <film-id> [render flags]" >&2
  exit 1
fi

FILM="$1"
shift
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
FILM_DIR="$ROOT/src/$FILM"

if [[ ! -d "$FILM_DIR" ]]; then
  echo "Unknown film: $FILM" >&2
  exit 1
fi

echo "[1/4] Synthesizing audio.wav for #$FILM ..."
python3 "$FILM_DIR/audio.py"

echo "[2/4] Rendering frames for #$FILM ..."
node "$ROOT/src/common/render.mjs" "$FILM" --frames "$@"

echo "[3/4] Encoding bbs-story.mp4 for #$FILM ..."
node "$ROOT/src/common/render.mjs" "$FILM" --encode

echo "[4/4] Rendering cover.png for #$FILM ..."
node "$ROOT/src/common/render-cover.mjs" "$FILM"

echo "Done."
ls -lh "$FILM_DIR/bbs-story.mp4" "$FILM_DIR/cover.png"
