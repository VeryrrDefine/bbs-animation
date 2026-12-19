#!/usr/bin/env bash
# Full rebuild for 《我在雾里》 #1007 (46 s, 1920x1080, 30 fps).
# Run manually:  bash render-1007.sh
set -euo pipefail

cd "$(dirname "$0")"

echo "[1/4] Synthesizing audio-1007.wav ..."
python3 audio-1007.py

echo "[2/4] Rendering 1380 frames (46 s @ 30 fps) ..."
node render-1007.mjs --frames

echo "[3/4] Encoding bbs-story-1007.mp4 ..."
node render-1007.mjs --encode

echo "[4/4] Rendering cover-1007.png ..."
node render-cover-1007.mjs

echo "Done."
ls -lh bbs-story-1007.mp4 cover-1007.png
