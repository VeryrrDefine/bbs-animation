#!/usr/bin/env bash
# Full rebuild for 《高价回收》 #1008 (40 s, 1920x1080, 30 fps).
# Run from anywhere: bash src/1008/render.sh [--workers=N]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
exec bash "$ROOT/src/common/build.sh" 1008 "$@"
