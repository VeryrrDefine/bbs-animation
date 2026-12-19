# BBS Story — #1007 《我在雾里》 (Code-Rendered Short Film)

VeryrrDefine留言：wc这着实吓到我了，瘫坐眩晕

A 46-second, 1920×1080, 30 fps short film about a midnight visit to the fake BBS:
a visitor opens garbled thread #1007, posts a reply, and the original poster
replies: “这帖子我啥时候发的，怎么全是乱码，删了” — then the thread disappears.
Full-screen zoom-ins center on the key text itself (no lens window), with 4
burned-in subtitles that stay fixed while the screen scales.

## Final output

- `src/1007/bbs-story.mp4` — H.264 + AAC, 1920×1080 @ 30 fps, 46 s
- `src/1007/cover.png` — 1920×1080 cover art (`src/1007/cover.html`, re-render with `node src/common/render-cover.mjs 1007`)
- `src/1007/SCRIPT.md` — full 46 s script with full-screen zoom and subtitle cues

Sources are split by directory: #1007 lives in `src/1007/`, #1008 in
`src/1008/`, and shared rendering code/assets live in `src/common/`.

## Source files

| File         | Purpose                                                                 |
| ------------ | ----------------------------------------------------------------------- |
| `film.html`  | All scenes, full-screen zoom wrapper, subtitles and styling            |
| `film.js`    | Deterministic timeline / full-screen zoom / subtitles: `renderAt(s)`   |
| `audio.py`   | Synthesizes all SFX into `audio.wav` (no external audio assets)         |
| `audio.wav`  | Generated soundtrack (ambient, clicks, typing, ping, glitch, mag blips) |
| `cover.html` | Cover art layout/styling (rendered to `cover.png`)                      |
| `render.sh`  | One-shot rebuild entrypoint (delegates to `src/common/build.sh 1007`)   |
| `SCRIPT.md`  | 46 s script: shot list, full-screen zoom cues, subtitles                |
| `preview/`   | Sample stills at key timestamps                                         |
| `../common/assets/` | Shared site CSS + JetBrains Mono font copied from the homepage project |
| `../common/render.mjs` | Shared Playwright frame capture + ffmpeg encoding                 |
| `../common/render-cover.mjs` | Shared Playwright cover renderer                            |
| `../common/build.sh` | Shared full-rebuild driver                                        |

## Requirements

- Node.js + `playwright-core` (`npm install`)
- System Chromium (`/usr/bin/chromium`, override with `CHROMIUM_PATH`)
- `ffmpeg` with `libx264` and `aac`
- Python 3 (standard library only)

## Re-render

From the repository root:

```bash
npm install
bash src/1007/render.sh        # full rebuild: audio + 1380 frames + mp4 + cover
```

Or step by step:

```bash
python3 src/1007/audio.py                  # regenerate src/1007/audio.wav
node src/common/render.mjs 1007 --preview  # key stills into src/1007/preview/
node src/common/render.mjs 1007 --frames   # render 1380 frames (auto workers)
node src/common/render.mjs 1007 --frames --workers=6  # override parallelism (4–6 works well on 8 cores)
node src/common/render.mjs 1007 --encode   # encode src/1007/bbs-story.mp4 from src/1007/frames/ + audio.wav
node src/common/render-cover.mjs 1007      # render src/1007/cover.png
```

Equivalent npm scripts: `npm run audio:1007`, `preview:1007`, `frames:1007`,
`encode:1007`, `cover:1007`, `build:1007`.

Frame rendering runs multiple headless Chromium instances in parallel and
pulls frames from a shared queue (good load balancing). The default is 4
workers on an 8-core machine; raise it with `--workers=N` (or `WORKERS=N`) as
long as you have roughly 300 MB of free RAM per worker. ffmpeg/x264 already
multi-threads its own encode.

## Timeline (seconds)

- `0.0–1.0` browser window fades in on a midnight desktop, clock `00:12`
- `1.0–4.3` cursor browses the BBS index; subtitle S1 `凌晨 00:12，深夜论坛。`
- `4.3–6.95` full-screen zoom ① (2.6×) centered on thread #1007 title; click at `6.6` (ease in-out sine)
- `6.6–7.15` transition to the thread page
- `7.4–9.2` zoom ② (1.85×) on title + garbled body; glitch pulses at `7.55` / `8.42`, slight zoom shake
- `9.8–14.35` scroll through replies to the reply form
- `14.9–20.03` zoom ③ (2.4×) centered on the input text as the visitor types
- `20.03–20.75` post; zoom pans to floor 6 text (④ 2.2×); subtitle S2 at `20.4–22.7`; zoom ④ pulls back `22.0–22.6`
- `22.7–24.9` zoom ⑤ (2.7×) on the taskbar clock: push in `22.7–23.25`, hold zoomed `23.25–24.2` (flips `00:12 → 00:13` at `23.8`, short beat before pull-back), pull back to full screen `24.2–24.9`
- `25.05–25.95` full screen: notification ping at `25.05` with toast sliding in, page scrolls to OP reply (`25.2–25.95`)
- `26.05–31.6` zoom ⑦ (2.5×) pushes directly onto the OP reply text `26.05–26.85` (no focus on top-right toast); subtitle S3 `26.5–30.8`
- `30.4–31.6` glitch builds, zoom shakes, cut at `31.6` (reset to 1×)
- `31.6–33.4` back on the index; #1007 replaced by a faint dashed `#1007 · 已删除` slot
- `33.4–37.6` zoom ⑧ (2.3×) on the slot title; subtitle S4 `第 1007 号帖子，消失了。`
- `37.6–41.2` zoom retracts, index holds
- `41.2–43.6` fade to black; `43.6–46.0` black tail

The clock is fixed to the film (no real time), and post data is embedded in
`film.html` so renders are deterministic. Audio event times match `film.js`.
