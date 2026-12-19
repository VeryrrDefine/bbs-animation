# 《代码如何拍出两部短片》— Making-Of (Code-Rendered Short Film)

A 200-second, 1920×1080, 30 fps making-of film (6000 frames) that shows how
#1007 《我在雾里》 and #1008 《高价回收》 are generated from code. It runs in a
dark terminal style (`#070b14`, cyan `#22d3ee`, purple `#7c5cff`, JetBrains
Mono) and mixes real source excerpts, real terminal output, live iframes of
both films, measured waveforms, real frame thumbnails, covers and a
step-by-step rebuild on camera.

The narration is delivered as bottom Chinese subtitles (no voiceover); every
sound effect is synthesized in `audio.py` using the shared primitives in
`src/common/audio_dsp.py`. No external audio or video assets are used.

## Final output

- `src/making-of/making-of.mp4` — H.264 + AAC, 1920×1080 @ 30 fps, 200 s (6000 frames)
- `src/making-of/cover.png` — 1920×1080 cover art (`src/making-of/cover.html`, re-render with `node src/common/render-cover.mjs making-of`)
- `src/making-of/audio.wav` — 200 s, 48 kHz mono synthesized soundtrack (git-ignored, regenerate with `audio.py`)
- `src/making-of/SCRIPT.md` — approved script: scene breakdown, narration, on-screen text and audio cues

Generated `frames/`, `preview/`, `audio.wav` and `making-of.mp4` stay inside
`src/making-of/` and are git-ignored; `cover.png` and the 32 source thumbnails
under `assets/thumbs/` are tracked.

## Source files

| File | Purpose |
| ---- | ------- |
| `film.html` | Nine scene sections (S0–S8), hidden live iframes for #1007/#1008, code viewers, HUD and subtitle bar |
| `film.css` | Dark terminal visual system: panels, code highlighting, timelines, waveform/worker/frame-wall/encode/build layouts |
| `film.js` | `FPS=30`, `DURATION=200`, `OUTPUT='making-of.mp4'`; deterministic `window.renderAt(t)`, iframe driver, code viewers, 50+ captions, HUD, readiness boot |
| `audio.py` | Synthesizes all pads, whooshes, clicks, typing, log blips and ending chimes into `audio.wav` |
| `cover.html` | Cover layout/styling (rendered to `cover.png`) |
| `render.sh` | One-shot rebuild entrypoint (delegates to `src/common/build.sh making-of`) |
| `waveforms.js` | `WAVEFORMS` RMS envelope arrays measured from the real #1008, #1007 and zoom-window WAVs |
| `assets/thumbs/frame_XXXXX.jpg` | 32 real sampled stills from the #1008 frame render, used for the worker lanes, frame wall, MP4 tile and cover |
| `SCRIPT.md` | Approved 200 s script and appendices (timeline cue list, asset list, production notes) |
| `../common/` | Shared `render.mjs`, `render-cover.mjs`, `browser.mjs`, `build.sh`, `audio_dsp.py`, fonts and site CSS |

## Requirements

- Node.js + `playwright-core` (`npm install`)
- System Chromium (`/usr/bin/chromium`, override with `CHROMIUM_PATH`)
- `ffmpeg` with `libx264` and `aac`
- Python 3 (standard library only)

`src/common/browser.mjs` launches Chromium with
`--allow-file-access-from-files`, which lets the making-of page open
`../../1007/film.html` and `../../1008/film.html` in hidden iframes and drive
them directly through `contentWindow.renderAt(t)`.

## Re-render

From the repository root:

```bash
npm install
bash src/making-of/render.sh --workers=6   # audio + 6000 frames + mp4 + cover
# or: npm run build:making-of
```

Or step by step:

```bash
python3 src/making-of/audio.py                        # regenerate audio.wav (~30 s)
node src/common/render.mjs making-of --preview        # key stills into src/making-of/preview/
node src/common/render.mjs making-of --frames --workers=6  # render 6000 frames (auto workers if omitted)
node src/common/render.mjs making-of --encode         # encode src/making-of/making-of.mp4
node src/common/render-cover.mjs making-of            # render src/making-of/cover.png
```

Equivalent npm scripts: `npm run audio:making-of`, `preview:making-of`,
`frames:making-of`, `encode:making-of`, `cover:making-of`, `build:making-of`.
`render.mjs` reads `FPS`, `DURATION` and the optional `OUTPUT` filename from
`film.js`, so the final file is `src/making-of/making-of.mp4`. (The shared
`build.sh` still prints its generic `Encoding bbs-story.mp4 for making-of`
step line; the written file is `making-of.mp4`.)

Frame rendering uses parallel headless Chromium workers pulling from a shared
queue. Each worker opens the page, calls `window.renderAt(i / 30)`, waits for
assets and screenshots the 1920×1080 page. `film.js` exposes
`window.filmReady` only after both child iframes report `filmReady`, fonts are
loaded and all images are decoded, so every frame is deterministic. Measured
on this 8-core box: 5 workers rendered 6000 frames in ~384 s (≈15.6 fps
overall), `audio.py` took ~30 s and the ffmpeg/x264 encode ~89 s. Allocate
roughly 300 MB of free RAM per worker (4–5 workers is comfortable on 8 GB).

## Scene timeline (seconds)

| Scene | Time | Length | Content |
| ----- | ---- | ------ | ------- |
| S0 · Cold open | 0–10 | 10 s | Black; fast flashes from #1007 and #1008; three stat lines `46 s + 40 s`, `2580 frames`, `0 摄像机 · 0 演员 · 0 剪辑软件`; title `代码如何拍出两部短片`; typed `render --code`; click and blackout intro |
| S1 · Two films | 10–28 | 18 s | Side-by-side cards and live loops of #1007 《我在雾里》 (46 s · 1380 frames) and #1008 《高价回收》 (40 s · 1200 frames); spec chips `1920×1080 · 30 fps · H.264 + AAC · 48 kHz mono audio` |
| S2 · Repository | 28–48 | 20 s | `tree -L 3 src` grows line by line: `src/1007/`, `src/1008/`, `src/making-of/`; `src/common/` files highlight and flow cards map each shared module to both films |
| S3 · `renderAt(t)` | 48–78 | 30 s | Real `src/1008/film.js` and `src/1007/film.js` excerpts highlight `FPS`, `DURATION`, `renderAt(t)`, counters, fold count, `renderWorldZoom` and deterministic `rand(seed)`; a live #1008 iframe runs 22.0→28.9 s then a #1007 iframe runs 4.5→6.7 s; closing summary spins counts 0→1380/1200/2580 |
| S4 · Visual tricks | 78–108 | 30 s | #1007: pinned live iframe playing 4.3→19.2 s, zoom intervals ①–⑧, subtitle bands S1–S4 and fixed subtitle layer; #1008: pinned live iframe playing 21.7→36.7 s, formula `count = Math.floor(500 * easeIn(u)²)`, fold label animating `展开x个楼` 1→500, one `.spam-box` DOM floor, HUD counters and independent `#camera` / `#threadScroller` |
| S5 · Synthesized sound | 108–136 | 28 s | Real `src/1008/audio.py` and `src/common/audio_dsp.py` excerpts; terminal output from `python3 src/1008/audio.py`; measured #1008 waveform with event markers and a zoomed 19.0–23.0 s window showing the 0.6 s dead region (`DEAD_START 20.20`→`DEAD_END 20.80`, `WOOD_TONE 20.80`); switch to the measured #1007 46 s waveform |
| S6 · Frame rendering | 136–164 | 28 s | Real `src/common/render.mjs` excerpts (`FPS`/`DURATION`/`TOTAL_FRAMES`, `openFilm()`, `renderFrame()`); terminal log of `node src/common/render.mjs 1008 --frames --workers=6`; six worker lanes advancing through queue frames with real thumbnails; 32-tile frame wall |
| S7 · Encode + cover | 164–184 | 20 s | ffmpeg command and flags highlighted; encode progress 0→1200; ffprobe result cards for #1008 (1200 frames, 40.000000 s) and #1007 (1380 frames, 46.000000 s); cover render commands and actual `cover.png` thumbnails for both films |
| S8 · One command + ending | 184–200 | 16 s | Typed `bash src/1008/render.sh --workers=6`; four build steps light in sequence (audio → frames → encode → cover) with live waveform, frame thumbnails, MP4 preview and cover tiles; gallery returns to the two final MP4s and posters; typed closing line `代码写好了，电影就自己拍完了。` and fade out |

## Audio design

`audio.py` is 200.0 s of 48 kHz mono PCM built only from `math`, `random`,
`array` and the shared primitives `SR, clamp, smooth, mouse_click, key_click,
ping_note, whoosh, write_wav` from `src/common/audio_dsp.py`:

- Per-scene additive pads (D minor → F/C → Dm/Gm → Am/C → Dm/F → Cm/Am → Em/G →
  F#m/A → G/C) under the whole film, with scene-boundary whooshes and low
  thumps at 10, 28, 48, 78, 93, 108, 136, 164 and 184 s.
- Synced UI events: S0 flashes and stat blips, title hit, `render --code` keys,
  closing mouse click; S1 loop chimes, cycle switches and spec chips; S2 tree
  typing (21 lines), flow-card pings and common highlight; S3 code-step typing
  bursts, count ticks and final chord; S4 pin chimes, accelerating fold-count
  blips, freeze thump, alarm double-blip, breaker thud and refresh whoosh;
  S5 zoom ticks around the dead region, wood-block tone at 116.45 s and eight
  #1007 blip notes; S6 render-log milestones, worker progress ticks, phase
  switches and completion chord; S7 encode riser, ffprobe spec ticks, result
  chimes and cover-card pings; S8 command typing, four step-completion chimes,
  gallery pings, closing typed line and final chime.
- Master gain brings the mix to 0.78 peak (mean ≈ -23 dB), then head/tail
  fades leave true silence during the 0.02–0.42 s black fade-in and after
  199.86 s.

## Styling notes

- Background `#070b14`; accents cyan `#22d3ee`, purple `#7c5cff`; warm
  highlight `#ffd166`; danger `#ff5d7a`.
- JetBrains Mono (`../common/assets/JetBrainsMono-Regular.woff2`) for code,
  terminal and HUD labels; WenQuanYi Zen Hei for Chinese UI text; Source Han
  Serif / Noto Serif SC for display headings and subtitles.
- All on-screen code comes from the actual project files or is reproduced from
  them; the S3/S5/S6 code viewers highlight the real relevant line numbers.
- `waveforms.js` is static data measured from the real generated WAVs, so the
  making-of itself stays deterministic and can be rendered without re-reading
  audio at frame time.
