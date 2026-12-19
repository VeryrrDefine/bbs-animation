#!/usr/bin/env bash
# Full rebuild for 《代码如何拍出两部短片》 making-of (200 s, 1920x1080, 30 fps).
# Run from anywhere: bash src/making-of/render.sh [--workers=N]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
exec bash "$ROOT/src/common/build.sh" making-of "$@"
