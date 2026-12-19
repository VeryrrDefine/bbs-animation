# BBS Story — #1008 《高价回收》 (Code-Rendered Short Film)

A 40-second, 1920×1080, 30 fps short film about a midnight scam thread on a
fake BBS: a lurker opens thread #1008, watches a “高价回收” post lure user `3`
into paying 5 元 with a fake bank card, then the scammer reveals “我姓高名价”.
User `3` floods the thread with “你骗我”, the page freezes, and Admin Bot bans
the account: `User 3 has been banned because of spamming. Expires at 2026/12/21`.

The film stays in the lurker's viewpoint: the cursor only hovers, clicks,
scrolls and refreshes (no replies are typed). All motion is driven by the
deterministic timeline in `film.js`; audio is fully synthesized in `audio.py`.

## Final output

- `src/1008/bbs-story.mp4` — H.264 + AAC, 1920×1080 @ 30 fps, 40 s (1200 frames)
- `src/1008/cover.png` — 1920×1080 cover art (`src/1008/cover.html`, re-render with `node src/common/render-cover.mjs 1008`)
- `src/1008/SCRIPT.md` — full 40 s script, zoom cues and audio cues

Sources are split by directory: #1007 lives in `src/1007/`, #1008 in
`src/1008/`, and shared rendering code/assets live in `src/common/`.

## Source files

| File              | Purpose                                                               |
| ----------------- | --------------------------------------------------------------------- |
| `film.html`       | Index scene, thread #1008 scene, floors 2–9, HUD, overlays and cursor |
| `film.js`         | Deterministic 40 s timeline, live floor reveals, counters, camera     |
| `audio.py`        | Synthesizes all SFX into `audio.wav` (no external audio assets)       |
| `audio.wav`       | Generated soundtrack (ambient, wheel, beats, ding, spam, alarm)       |
| `cover.html`      | Cover art layout/styling (rendered to `cover.png`)                    |
| `render.sh`       | One-shot rebuild entrypoint (delegates to `src/common/build.sh 1008`) |
| `SCRIPT.md`       | 40 s script: shot list, camera/zoom cues, audio cues                  |
| `preview/`        | Sample stills at key timestamps                                       |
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
bash src/1008/render.sh        # full rebuild: audio + 1200 frames + mp4 + cover
```

Or step by step:

```bash
python3 src/1008/audio.py                  # regenerate src/1008/audio.wav
node src/common/render.mjs 1008 --preview  # key stills into src/1008/preview/
node src/common/render.mjs 1008 --frames   # render 1200 frames (auto workers)
node src/common/render.mjs 1008 --frames --workers=6  # override parallelism (4–6 works well on 8 cores)
node src/common/render.mjs 1008 --encode   # encode src/1008/bbs-story.mp4 from src/1008/frames/ + audio.wav
node src/common/render-cover.mjs 1008      # render src/1008/cover.png
```

Equivalent npm scripts: `npm run audio:1008`, `preview:1008`, `frames:1008`,
`encode:1008`, `cover:1008`, `build:1008`.

Frame rendering runs multiple headless Chromium instances in parallel and
pulls frames from a shared queue. The default is 4 workers on an 8-core
machine; raise it with `--workers=N` (or `WORKERS=N`) as long as you have
roughly 300 MB of free RAM per worker. ffmpeg/x264 multi-threads the encode.

## Timeline (seconds)

- `0.0–1.0` index fades in at scale `1.00`, clock `00:15`
- `1.0–3.0` cursor moves to thread #1008 title; hover, camera push `1.00 → 1.03`
- `3.0–3.4` click, flash/redirect to `/bbs/1008.html`, camera back to `1.00`
- `3.4–7.0` scroll past OP and floor 2, camera `1.00 → 1.06`
- `7.0–10.5` floor 3 revealed; push to `1.14`, focusing “运动 / 很行卡”
- `10.5–13.5` floor 4 revealed; card number `392076 114514 0702`, camera `1.22 → 1.28`
- `13.5–15.5` floor 5 “打款了”, pull back to `1.08`, 5 元 payment ding
- `15.5–19.0` floor 6 revealed; push `1.08 → 1.16` on “棍木 / 线下去找你”, heavy beat
- `19.0–22.0` floor 7 “我姓高名价”; slow push `1.28 → 1.32`; dead silence
  `20.2–20.8`, then a cold wooden-fish tone at `20.8`
- `22.0–29.0` floor 8 spam: one fixed-height floor only; its stream floods
  with “你骗我”, while a fold control shows `展开x个楼` (`x =
  floor(500 * easeIn(u)²)`, ending at `展开500个楼`) to represent the 500
  collapsed spam floors; virtual reply/floor counters also surge; camera pulls
  back `1.30 → 1.02` with shake and glitch pulse
- `29.0–31.0` page freezes; Admin Bot floor appears, red/cyan ban bar pops;
  push to `1.18` on the ban text; system alarm and breaker thud
- `31.0–35.0` hold ban text, then scroll slowly up to the untouched scam OP;
  camera relaxes `1.15 → 1.05`; electrical noise fades
- `35.0–38.0` refresh flash back to the index; #1008 still listed, reply count
  jumps to `507`, camera settles at `1.00`; low ending pad
- `38.0–40.0` fade to black with reverb tail

The clock is fixed to the film (no real time), and all thread data is embedded
in `film.html` so renders are deterministic. Audio event times match `film.js`.
The camera (`#camera`) scales/pans inside the clipped viewport, independent of
`#threadScroller` scroll; the HUD stays fixed outside the camera.
