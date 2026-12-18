#!/usr/bin/env bash
# Full rebuild for 《我在雾里》 (45 s, 1920x1080, 30 fps).
# This script was written but NOT executed yet.
# Run manually when ready:  bash render.sh
set -euo pipefail

cd "$(dirname "$0")"

echo "[1/4] Synthesizing audio.wav ..."
python3 audio.py

echo "[2/4] Rendering 1350 frames (45 s @ 30 fps) ..."
node render.mjs --frames

echo "[3/4] Encoding bbs-story.mp4 ..."
node render.mjs --encode

echo "[4/4] Rendering cover.png ..."
node render-cover.mjs

echo "Done."
ls -lh bbs-story.mp4 cover.png
