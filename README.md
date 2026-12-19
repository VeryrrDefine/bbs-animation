# BBS Story — Code-Rendered Short Films

[中文文档](README.zh-CN.md)

Two deterministic, code-rendered short films about late-night threads on the
fake BBS (`veryrrd.googology.top`), plus their cover art and synthesized
soundtracks.

| Film | Directory | Duration | Output |
| ---- | --------- | -------- | ------ |
| #1007 《我在雾里》 | `src/1007/` | 46 s @ 30 fps | `src/1007/bbs-story.mp4`, `src/1007/cover.png` |
| #1008 《高价回收》 | `src/1008/` | 40 s @ 30 fps | `src/1008/bbs-story.mp4`, `src/1008/cover.png` |

Each film directory holds its own `film.html`, `film.js`, `audio.py`,
`cover.html`, `render.sh`, `README.md` and `SCRIPT.md`.

Shared code and assets live in `src/common/`:

- `src/common/render.mjs` — headless Chromium frame capture, still previews and
  ffmpeg encoding; reads `FPS` / `DURATION` from the selected film's `film.js`.
- `src/common/render-cover.mjs` — renders a film's `cover.html` to `cover.png`.
- `src/common/build.sh` — shared full rebuild driver (audio → frames → mp4 → cover).
- `src/common/browser.mjs` — shared headless Chromium launch/page setup.
- `src/common/audio_dsp.py` — shared audio primitives and WAV writer used by both `audio.py` files.
- `src/common/assets/` — shared site CSS and JetBrains Mono font.

## Requirements

- Node.js + `playwright-core` (`npm install`)
- System Chromium (`/usr/bin/chromium`, override with `CHROMIUM_PATH`)
- `ffmpeg` with `libx264` and `aac`
- Python 3 (standard library only)

## Quick start

From the repository root:

```bash
npm install

# Full rebuild of one film: audio + frames + mp4 + cover
bash src/1007/render.sh        # or: npm run build:1007
bash src/1008/render.sh        # or: npm run build:1008

# Or target one stage for a film id
node src/common/render.mjs 1008 --preview
node src/common/render.mjs 1008 --frames --workers=6
node src/common/render.mjs 1008 --encode
node src/common/render-cover.mjs 1008
python3 src/1008/audio.py
```

Generated `frames/`, `audio.wav`, `bbs-story.mp4` and preview stills stay
inside each film directory and are git-ignored. See each film's `README.md`
for its full timeline and `SCRIPT.md` for the shot / camera / audio cues.
