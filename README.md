# BBS Story — Code-Rendered Short Film

VeryrrDefine留言：wc这着实吓到我了，瘫坐眩晕

A 40-second, 1920×1080, 30 fps short film about a midnight visit to the fake BBS:
a visitor opens garbled thread #1007, posts a reply, and the original poster
replies: “这帖子我啥时候发的，怎么全是乱码，删了” — then the thread disappears.

## Final output

- `bbs-story.mp4` — H.264 + AAC, 1920×1080 @ 30 fps, 40 s
- `cover.png` — 1920×1080 cover art (`cover.html`, re-render with `npm run cover`)

## Source files

| File         | Purpose                                                                 |
| ------------ | ----------------------------------------------------------------------- |
| `film.html`  | All scenes and styling (index page, thread page, overlays, cursor)      |
| `cover.html` | Cover art layout/styling (rendered to `cover.png`)                      |
| `render-cover.mjs` | Renders `cover.html` to `cover.png` with Playwright               |
| `film.js`    | Deterministic timeline: `window.renderAt(seconds)`                      |
| `audio.py`   | Synthesizes all SFX into `audio.wav` (no external audio assets)         |
| `audio.wav`  | Generated soundtrack (ambient hum, clicks, typing, ping, glitch, thump) |
| `render.mjs` | Playwright frame capture + ffmpeg encoding                              |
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
python3 audio.py          # regenerate audio.wav
node render.mjs --preview # key stills into preview/
node render.mjs --all     # render 1200 frames into frames/ and encode bbs-story.mp4
```

`--frames` and `--encode` are also available separately. Rendering all 1200
frames takes about 3 minutes on this machine.

## Timeline (seconds)

- `0.0–1.0` browser window fades in on a midnight desktop, clock `00:12`
- `1.5–6.4` cursor browses the BBS index and clicks thread #1007
- `6.85–9.6` thread page loads; title/body glitch
- `9.6–14.2` scroll through replies to the reply form
- `14.5–19.5` visitor types and posts “这帖子写的啥啊，全是乱码？” (floor 6)
- `23.0` clock flips to `00:13`; notification ping
- `23.22–29.15` OP replies “这帖子我啥时候发的，怎么全是乱码，删了” (floor 7)
- `29.15–29.7` glitch bursts and cut
- `29.7–35.2` back on the index; thread #1007 is gone
- `35.2–40.0` fade to black

The clock is fixed to the film (no real time), and post data is embedded in
`film.html` so renders are deterministic. Audio event times match `film.js`.
