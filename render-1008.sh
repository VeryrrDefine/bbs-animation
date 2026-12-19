#!/usr/bin/env bash
# Full rebuild for 《高价回收》 #1008 (40 s, 1920x1080, 30 fps).
# Run manually:  bash render-1008.sh
set -euo pipefail

cd "$(dirname "$0")"

echo "[1/4] Synthesizing audio-1008.wav ..."
python3 audio-1008.py

echo "[2/4] Rendering 1200 frames (40 s @ 30 fps) ..."
node render-1008.mjs --frames

echo "[3/4] Encoding bbs-story-1008.mp4 ..."
node render-1008.mjs --encode

echo "[4/4] Rendering cover-1008.png ..."
node render-cover-1008.mjs

echo "Done."
ls -lh bbs-story-1008.mp4 cover-1008.png
