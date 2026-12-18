# BBS Story — Code-Rendered Short Film

VeryrrDefine留言：wc这着实吓到我了，瘫坐眩晕

A 45-second, 1920×1080, 30 fps short film about a midnight visit to the fake BBS:
a visitor opens garbled thread #1007, posts a reply, and the original poster
replies: “这帖子我啥时候发的，怎么全是乱码，删了” — then the thread disappears.
Full-screen zoom-ins center on the key text itself (no lens window), with 4
burned-in subtitles that stay fixed while the screen scales.

## Final output

- `bbs-story.mp4` — H.264 + AAC, 1920×1080 @ 30 fps, 45 s
- `cover.png` — 1920×1080 cover art (`cover.html`, re-render with `npm run cover`)
- `SCRIPT.md` — full 45 s script with screen-magnifier and subtitle cues

## Source files

| File         | Purpose                                                                 |
| ------------ | ----------------------------------------------------------------------- |
| `film.html`  | All scenes, full-screen zoom wrapper, subtitles and styling             |
| `cover.html` | Cover art layout/styling (rendered to `cover.png`)                      |
| `render-cover.mjs` | Renders `cover.html` to `cover.png` with Playwright               |
| `film.js`    | Deterministic timeline / full-screen zoom / subtitles: `renderAt(s)`    |
| `audio.py`   | Synthesizes all SFX into `audio.wav` (no external audio assets)         |
| `audio.wav`  | Generated soundtrack (ambient, clicks, typing, ping, glitch, mag blips) |
| `render.mjs` | Playwright frame capture + ffmpeg encoding                              |
| `render.sh`  | One-shot rebuild script (manual run; not executed automatically)        |
| `SCRIPT.md`  | 45 s script: shot list, magnifier cues, subtitles                       |
| `assets/`    | Site CSS + JetBrains Mono font copied from the homepage project         |
| `preview/`   | Sample stills at key timestamps                                         |

## Requirements

- Node.js + `playwright-core` (`npm install`)
- System Chromium (`/usr/bin/chromium`, override with `CHROMIUM_PATH`)
- `ffmpeg` with `libx264` and `aac`
- Python 3 (standard library only)

## Re-render

```bash
npm install
bash render.sh             # full rebuild: audio + 1350 frames + mp4 + cover
```

Or step by step:

```bash
python3 audio.py           # regenerate audio.wav
node render.mjs --preview  # key stills into preview/
node render.mjs --frames   # render 1350 frames into frames/
node render.mjs --encode   # encode bbs-story.mp4 from frames/ + audio.wav
node render-cover.mjs      # render cover.png
```

Rendering all 1350 frames takes roughly 3–4 minutes on this machine.

## Timeline (seconds)

- `0.0–1.0` browser window fades in on a midnight desktop, clock `00:12`
- `1.0–4.3` cursor browses the BBS index; subtitle S1 `凌晨 00:12，深夜论坛。`
- `4.3–6.95` full-screen zoom ① (2.6×) centered on thread #1007 title; click at `6.6` (ease in-out sine)
- `6.6–7.15` transition to the thread page
- `7.4–9.2` zoom ② (1.85×) on title + garbled body; glitch pulses at `7.55` / `8.42`, slight zoom shake
- `9.8–14.35` scroll through replies to the reply form
- `14.9–20.03` zoom ③ (2.4×) centered on the input text as the visitor types
- `20.03–20.75` post; zoom pans to floor 6 text (④ 2.2×); subtitle S2 at `20.4–22.7`; zoom ④ pulls back `22.0–22.6`
- `22.7–24.5` zoom ⑤ (2.7×) on the taskbar clock: push in `22.7–23.28`, hold `23.28–23.9` (flips `00:12 → 00:13` at `23.3`), pull back `23.9–24.5`
- `24.55–25.75` zoom ⑥ (2.5×) pushes in on the notification `24.55–25.15`, then pans to OP reply text `25.05–25.75`
- `25.75–31.2` zoom ⑦ (2.5×) on “这帖子我啥时候发的，怎么全是乱码，删了”; subtitle S3 `25.2–30.4`
- `30.0–31.2` glitch builds, zoom shakes, cut at `31.2` (reset to 1×)
- `31.2–33.0` back on the index; #1007 replaced by a faint dashed `#1007 · 已删除` slot
- `33.0–37.2` zoom ⑧ (2.3×) on the slot title; subtitle S4 `第 1007 号帖子，消失了。`
- `37.2–40.8` zoom retracts, index holds
- `40.8–43.2` fade to black; `43.2–45.0` black tail

The clock is fixed to the film (no real time), and post data is embedded in
`film.html` so renders are deterministic. Audio event times match `film.js`.
