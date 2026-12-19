# BBS Story — 代码渲染短片合集

两部关于虚构论坛（`veryrrd.googology.top`）深夜帖子的确定性代码渲染短片，
包含各自的封面与合成配乐，以及一部展示这两部片如何由代码生成的 200 秒幕后制作片。

[English README](README.md)

| 影片 | 目录 | 时长 | 输出 |
| ---- | ---- | ---- | ---- |
| #1007 《我在雾里》 | `src/1007/` | 46 秒 @ 30 fps | `src/1007/bbs-story.mp4`、`src/1007/cover.png` |
| #1008 《高价回收》 | `src/1008/` | 40 秒 @ 30 fps | `src/1008/bbs-story.mp4`、`src/1008/cover.png` |
| 幕后制作《代码如何拍出两部短片》 | `src/making-of/` | 200 秒 @ 30 fps | `src/making-of/making-of.mp4`、`src/making-of/cover.png` |

每个影片目录都包含自己的 `film.html`、`film.js`、`audio.py`、
`cover.html`、`render.sh`、`README.md` 和 `SCRIPT.md`。幕后制作片沿用同一
结构，并额外包含 `film.css`、实测 `waveforms.js` 与 `assets/thumbs/` 中
32 张真实成片帧缩略图。

公共代码与资源位于 `src/common/`：

- `src/common/render.mjs` — 无头 Chromium 逐帧截图、静帧预览与 ffmpeg 编码；
  `FPS` / `DURATION` 直接读取自所选影片的 `film.js`。
- `src/common/render-cover.mjs` — 将影片的 `cover.html` 渲染为 `cover.png`。
- `src/common/build.sh` — 公共完整重建驱动（音频 → 帧序列 → mp4 → 封面）。
- `src/common/browser.mjs` — 公共无头 Chromium 启动与页面配置。
- `src/common/audio_dsp.py` — 所有 `audio.py` 共用的音频基础函数与 WAV 写入器。
- `src/common/assets/` — 公共站点 CSS 与 JetBrains Mono 字体。

## 环境要求

- Node.js + `playwright-core`（`npm install`）
- 系统 Chromium（`/usr/bin/chromium`，可用 `CHROMIUM_PATH` 覆盖）
- 支持 `libx264` 与 `aac` 的 `ffmpeg`
- Python 3（仅用标准库）

## 快速开始

在仓库根目录执行：

```bash
npm install

# 完整重建单部影片：音频 + 帧序列 + mp4 + 封面
bash src/1007/render.sh        # 或：npm run build:1007
bash src/1008/render.sh        # 或：npm run build:1008
bash src/making-of/render.sh --workers=6   # 或：npm run build:making-of

# 或按影片编号执行单个阶段
node src/common/render.mjs 1008 --preview
node src/common/render.mjs 1008 --frames --workers=6
node src/common/render.mjs 1008 --encode
node src/common/render-cover.mjs 1008
python3 src/1008/audio.py
```

生成的 `frames/`、`audio.wav`、成片 MP4（#1007、#1008 为 `bbs-story.mp4`，
幕后制作片为 `making-of.mp4`）和预览静帧都会保存在各自的影片目录中，并已被
git 忽略。完整时间轴见各影片的 `README.md`，镜头与音频提示见
`SCRIPT.md`。幕后制作片同样按此流程渲染，九个场景与实时 iframe 驱动方式见
`src/making-of/README.md`。
