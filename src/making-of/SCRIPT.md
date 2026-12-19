# 《代码如何拍出两部短片》— 幕后制作视频文字脚本

- 版本：v1（文字脚本，待确认后再进入分镜画面 / 配音 / 渲染）
- 规格：1920×1080 / 30 fps / 目标时长 **3 分 20 秒（200 s）**
- 形式：旁白 + 屏幕字幕 + 代码 / 终端 / 成片画面混剪；无真人出镜
- 内容：展示 `src/1007/`《我在雾里》与 `src/1008/`《高价回收》如何由代码生成画面、声音，并自动渲染为 MP4

---

## 一句话结构

> 先看两部成片 → 打开仓库目录 → 看画面怎么写 → 看声音怎么合成 → 看 Playwright 怎么逐帧截图 → 看 ffmpeg 怎么合成视频 → 一键重建。

---

## 旁白与分镜脚本

### S0 · 冷开场（0:00–0:10，10 s）

**画面**
- 黑场。
- 两段成片画面快速交叉闪现：`#1007` 的乱码帖子与整屏缩放、`#1008` 的“展开500个楼”与 Admin Bot 封禁条。
- 画面中央依次弹出三行字：
  - `46 s + 40 s`
  - `2580 frames`
  - `0 摄像机 · 0 演员 · 0 剪辑软件`
- 最后定格在终端光标。

**旁白**
> 这两部短片，一部 46 秒，一部 40 秒。
> 没有摄像机，没有演员，也没有剪辑软件。
> 它们一共 2580 帧——每一帧，每一秒声音，都是代码生成的。

**屏幕文字**
> 代码如何拍出两部短片
> Code-Rendered Short Films · Making Of

**声音**
- 低频环境底噪渐入；最后 0.5 s 收掉，留一个鼠标点击声。

---

### S1 · 两部成片与核心数字（0:10–0:28，18 s）

**画面**
- 左右分屏展示两部成片：
  - 左侧：`#1007 《我在雾里》`，46 s / 30 fps / 1380 帧
  - 右侧：`#1008 《高价回收》`，40 s / 30 fps / 1200 帧
- 两侧各播放 5–6 秒代表镜头：
  - #1007：乱码帖子 + 全屏缩放 + 字幕 S1
  - #1008：卡号 `392076 114514 0702` + “展开500个楼” + 封禁条
- 画面底部出现公共规格：`1920×1080 · 30 fps · H.264 + AAC · 48 kHz mono audio`

**旁白**
> 这是《我在雾里》和《高价回收》。
> 它们都属于同一个虚构论坛，但视觉和叙事完全不同：
> 一部用整屏缩放和故障效果讲一个帖子消失的故事；
> 一部用固定机位、滚动和刷屏计数讲一个诈骗与封禁的故事。
> 但它们的制作流程是一样的：一个 HTML 页面，一份确定性时间轴，一段合成音频，然后交给无头浏览器逐帧截图。

**屏幕文字**
> #1007 《我在雾里》 46 s · 1380 帧  
> #1008 《高价回收》 40 s · 1200 帧

---

### S2 · 仓库结构：每部片一个目录，公共代码放 common（0:28–0:48，20 s）

**画面**
- 终端执行 `tree -L 3 src`（或代码风格绘制目录树）。
- 目录树逐级展开并高亮：
  - `src/1007/`：`film.html`、`film.js`、`audio.py`、`cover.html`、`render.sh`、`README.md`、`SCRIPT.md`
  - `src/1008/`：同样的文件结构
  - `src/common/`：`render.mjs`、`render-cover.mjs`、`build.sh`、`browser.mjs`、`audio_dsp.py`、`assets/`
- 高亮公共文件并画箭头指向两部影片：`共享渲染 / 共享封面渲染 / 共享音频函数 / 共享字体与样式`。

**旁白**
> 项目按目录区分两部影片。
> 每部片都有自己的页面、时间轴、音频脚本、封面和说明文档。
> 重复的部分被抽到了 `src/common/`：渲染器、封面渲染、浏览器配置、音频基础函数和站点样式。
> 所以新增一部影片，只需要新增一个 `src/<编号>/` 目录，而不需要复制一套工具链。

**屏幕文字**
> `src/1007/` · `src/1008/` · `src/common/`

---

### S3 · 画面：一个 `renderAt(t)` 驱动整部电影（0:48–1:18，30 s）

**画面**
- 打开 `src/1008/film.js`，镜头推到顶部常量：
  ```js
  var FPS = 30;
  var DURATION = 40;
  ```
- 展示 `renderAt(seconds)` 的结构，镜头跟随关键步骤：
  1. 计算当前时间 `t`
  2. 更新场景淡入 / 楼层 reveal
  3. 更新计数器 / 刷屏折叠条
  4. 设置 `#threadScroller` 的 `scrollY`
  5. 根据目标元素测量包围盒，应用 `#camera` 的缩放和平移
- 画面右侧同步显示调用示意：
  ```js
  window.renderAt(i / 30);
  ```
- 插入 2 秒成片画面对照：时间 `22.0` → `28.9`，画面中的刷屏与计数器按脚本变化。
- 镜头短暂切到 `src/1007/film.js` 的 `renderWorldZoom(t, glitch, frameSeed)`：
  - 高亮 `Range` 测量文字包围盒
  - 高亮缩放公式 `translate(fx*(1-s), fy*(1-s)) scale(s)`
- 展示固定时钟与固定随机种子：没有读取系统时间，刷新多少次，同一秒永远是同一帧。

**旁白**
> 画面的核心是一个函数：`renderAt(t)`。
> 传入秒数，它就把页面更新成这一秒应该有的样子：哪一层楼出现，滚动到哪里，镜头推到哪个字，计数器跳到几。
> 摄像机不是录出来的，而是每帧先重置，再测量目标文字的包围盒，用 CSS transform 计算缩放和平移。
> 随机抖动也使用固定种子，所以同一秒永远是同一帧。
> 46 秒的电影，本质上就是 1380 次调用 `renderAt`；40 秒的电影，是 1200 次。

**屏幕文字**
> 确定性时间轴：`renderAt(seconds)`  
> 同一时间点 → 永远是同一帧

**声音**
- 鼠标点击、键盘轻敲、简短 UI blip。

---

### S4 · 两部片各自的视觉巧思（1:18–1:48，30 s）

**画面**
- 先切 #1007：
  - 成片片段：4.3–6.95 s 的标题 2.6× 整屏缩放
  - 下方出现时间轴条：`0.0 → 46.0 s`，标出 8 个缩放区间（①②③④⑤⑥⑦⑧）和 4 条字幕 S1–S4
  - 高亮 `film.html` 中的 `#world` 缩放层与 `#subtitle` 固定层
- 再切 #1008：
  - 成片片段：21.7–29.0 s 刷屏段
  - 高亮 `.spam-box` 只保留一个固定高度楼层，但内部 `.spam-stream` 不断滚动
  - 弹出公式：
    ```
    count = Math.floor(500 * easeIn(u)²)
    展开 count 个楼 → 展开500个楼
    ```
  - 画面中折叠条从 `展开1个楼` 快速递增到 `展开500个楼`
  - 高亮 `#camera` 与 `#threadScroller` 独立控制，HUD 固定在相机外
  - 右侧 HUD 计数飙升：`回复 507`、`楼层 508/508`、`封禁执行`

**旁白**
> 两部片的画面规则都写在各自的 `film.html` 和 `film.js` 里。
> 《我在雾里》把整个浏览器窗口包进一个世界层，围绕目标文字的中心做整屏缩放；字幕和黑场留在缩放层外，所以始终固定。
> 《高价回收》则把相机缩放和页面滚动拆成两条独立的轴。刷屏段虽然虚拟出了 500 层，但 DOM 里始终只保留一个固定高度的刷屏框，底部用“展开 x 个楼”来折叠表达，计数再用平方缓动冲到 500。
> 这些不是后期特效，而是页面本来就是这些状态。

**屏幕文字**
> #1007：全屏缩放 2.3×–2.7× · 8 个缩放点 · 4 条字幕  
> #1008：单楼刷屏框 · `展开x个楼` · 独立相机与滚动

---

### S5 · 声音：Python 标准库合成全部音效（1:48–2:16，28 s）

**画面**
- 打开 `src/1008/audio.py` 顶部：
  ```python
  SR = 48000
  DURATION = 40.0
  ```
- 镜头扫过事件常量表：`CLICK_IN = 3.0`、`PAY_DING = 14.0`、`HEAVY_BEAT = 16.35`、`DEAD_START = 20.20`、`DEAD_END = 20.80`、`SPAM_START = 22.0`、`SPAM_FREEZE = 29.0`、`ALARM_TIME = 29.34`。
- 展示 `src/common/audio_dsp.py` 的公共函数：`mouse_click`、`key_click`、`ping_note`、`whoosh`、`write_wav`。
- 终端运行 `python3 src/1008/audio.py`，输出：
  ```
  peak=0.886, gain=0.926
  Wrote .../src/1008/audio.wav (40.0s, 48000 Hz, mono)
  ```
- 音频波形可视化（由 WAV 读取生成）：
  - 20.20–20.80 s 区域完全空白，打出大字 `0.6 s 死寂`
  - 21.3–22.0 s 环境声重新回来
  - 29.34 s 双音警报、29.60 s 断路器 thud
- 快速切 #1007 音频：46 s 时间轴、8 个缩放 blip、键盘逐字敲击、通知 ping、故障噪声。

**旁白**
> 声音同样没有使用任何外部素材。
> 每个 `audio.py` 用 Python 标准库把正弦波、噪声包络和随机种子写进一个 48 kHz 单声道 WAV。
> 事件时间与 `film.js` 的常量逐一对齐：点击、滚轮、数字 tick、支付提示音、封禁警报。
> 《高价回收》还在 20.2 到 20.8 秒之间硬生生留了 0.6 秒绝对静音，再让冷木鱼单音把观众拽回来。
> 公共的音效基础函数放在 `src/common/audio_dsp.py`，最后统一归一化到 0.82 峰值以下。

**屏幕文字**
> 声音：`math` + `wave` + 固定随机种子  
> 公共 DSP：`src/common/audio_dsp.py`

---

### S6 · 渲染：Playwright 打开浏览器，逐帧截图（2:16–2:44，28 s）

**画面**
- 打开 `src/common/render.mjs`，逐段高亮：
  ```js
  const FPS = Number(fpsMatch[1]);
  const DURATION = Number(durationMatch[1]);
  const TOTAL_FRAMES = Math.round(FPS * DURATION);
  ```
- 高亮 `openFilm()`：启动无头 Chromium，1920×1080，打开 `film.html`，等待 `window.filmReady === true`。
- 高亮 `renderFrame()`：
  ```js
  await page.evaluate((t) => window.renderAt(t), time);
  // 等待两帧 rAF 后截图
  await page.screenshot({ path: filePath, type: 'png' });
  ```
- 动画演示多个 worker 共享队列：`worker 0..5` 从队列领取帧号 `i`，截图到 `frames/00000.png`。
- 终端执行：
  ```bash
  node src/common/render.mjs 1008 --frames --workers=6
  ```
  终端滚动输出：
  ```
  Rendering 1200 frames with 6 parallel Chromium worker(s) ...
  Rendered 150/1200 frames — ...
  ...
  All 1200 frames rendered in ...
  ```
- 快速缩略图墙：帧序列从 `00000.png` 到 `01199.png` 排列。

**旁白**
> 渲染器不关心影片内容：它读取所选影片的 `FPS` 和 `DURATION`，算出总帧数，然后启动多个无头 Chromium。
> 每个 worker 从共享队列拿一个帧号，打开同一份页面，调用 `renderAt(i / FPS)`，等待两帧 `requestAnimationFrame`，再截取 1920×1080 的 PNG。
> 两个 worker 互不干扰，所以可以并行；浏览器只负责把网页状态变成图片，没有任何录屏。
> 对 1200 帧的《高价回收》，6 个 worker 在这台机器上大约 49 秒就渲染完了。

**屏幕文字**
> Playwright · Chromium headless  
> `renderAt(i / FPS)` → `page.screenshot()` → `frames/%05d.png`

---

### S7 · 编码：ffmpeg 把帧序列和 WAV 合成 MP4（2:44–3:04，20 s）

**画面**
- 终端展示渲染器的 `encodeVideo()` 参数（逐行高亮）：
  ```bash
  ffmpeg -y -framerate 30 -i frames/%05d.png -i audio.wav \
    -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -r 30 \
    -movflags +faststart -c:a aac -b:a 160k -shortest bbs-story.mp4
  ```
- 终端执行 `node src/common/render.mjs 1008 --encode`，ffmpeg 输出滚动。
- `ffprobe` 检查结果弹出：
  - `h264 / aac`
  - `1920×1080`
  - `30/1`
  - `1200 frames`
  - `duration=40.000000`
- 再切 #1007 结果：
  - `1380 frames`
  - `duration=46.000000`
- 展示封面渲染：`node src/common/render-cover.mjs 1008` → `cover.png`。

**旁白**
> 当所有 PNG 和 `audio.wav` 准备就绪，ffmpeg 负责最后一步：30 帧每秒读入图片序列，编码为 H.264，CRF 17，`yuv420p` 像素格式，再配上 AAC 音频。
> `shortest` 保证音画长度一致，`faststart` 把索引放到文件开头，方便网页直接播放。
> 封面也是同一套 Chromium 渲染，只不过截取的是 `cover.html`。

**屏幕文字**
> `frames/%05d.png` + `audio.wav` → `bbs-story.mp4`  
> H.264 · CRF 17 · AAC 160k

---

### S8 · 一键重建与结尾（3:04–3:20，16 s）

**画面**
- 终端执行：
  ```bash
  bash src/1008/render.sh --workers=6
  ```
  依次亮起四个步骤：
  ```
  [1/4] Synthesizing audio.wav for #1008 ...
  [2/4] Rendering frames for #1008 ...
  [3/4] Encoding bbs-story.mp4 for #1008 ...
  [4/4] Rendering cover.png for #1008 ...
  ```
- 画面分成四格：音频波形 / 帧序列缩略图 / MP4 播放 / 封面。
- 镜头回到仓库根目录，依次出现两部成片的海报和文件：
  - `src/1007/bbs-story.mp4`
  - `src/1008/bbs-story.mp4`
- 最后黑场，出现结束语：
  > 代码写好了，电影就自己拍完了。

**旁白**
> 所以重新制作一部片，只需要一条命令。
> `render.sh` 依次合成音频、渲染帧、编码视频、生成封面。
> 如果改一行时间轴或一个音效，再运行一次，整部片就会从同一份代码里重新长出来。
> 这就是用代码拍电影：画面、声音、时间，全部可读、可改、可重建。

**屏幕文字**
> `bash src/1007/render.sh`  
> `bash src/1008/render.sh`  
> 代码写好了，电影就自己拍完了。

---

## 附录 A · 成片素材时间点清单（剪辑引用）

| 影片 | 时间点 | 用途 |
| --- | --- | --- |
| #1007 | 4.3–6.95 s | 开场闪现 / 整屏缩放示例 |
| #1007 | 7.4–9.2 s | 乱码帖子与故障抖动 |
| #1007 | 14.9–20.03 s | 输入文字与缩放 |
| #1007 | 23.8–24.9 s | 时钟翻牌与拉回整屏 |
| #1007 | 33.4–37.6 s | 空槽与字幕 S4 |
| #1008 | 0.5–3.0 s | 列表与点击进入 #1008 |
| #1008 | 10.9–13.2 s | 卡号 `392076 114514 0702` 高亮 |
| #1008 | 18.6–21.8 s | “我姓高名价”与停顿 |
| #1008 | 22.0–29.0 s | 刷屏、折叠条 `展开x个楼` |
| #1008 | 29.3–31.0 s | Admin Bot 封禁条 |
| #1008 | 35.0–36.0 s | 刷新回列表，`507 回复` |

## 附录 B · 画面素材清单

- 两部成片的源文件和目录树（代码高亮 / 终端风格）。
- `src/1008/film.js`：`FPS`、`DURATION`、`renderAt()`、`spamCount`、`foldCount` 片段。
- `src/1007/film.js`：`renderWorldZoom()` 与缩放区间片段。
- `src/common/render.mjs`：`openFilm()`、`renderFrame()`、`renderAllFrames()`、`encodeVideo()` 片段。
- `src/common/build.sh` 与 `src/common/render-cover.mjs`。
- `src/common/audio_dsp.py` 与 `src/1008/audio.py` 片段；WAV 波形 / 频谱图。
- 真实终端输出：音频生成、1200 帧渲染进度、ffmpeg 编码、`ffprobe` 结果。
- 生成物特写：`frames/%05d.png` 缩略图墙、`audio.wav`、`bbs-story.mp4`、`cover.png`。

## 附录 C · 制作备注

- 视觉风格建议沿用 #1008 的深色终端界面：背景 `#070b14`，青色 `#22d3ee`，紫色 `#7c5cff`，代码使用 JetBrains Mono，中文使用 WenQuanYi Zen Hei / 思源宋体。
- 代码镜头建议用真实源码渲染 + 行高亮，不要改成伪代码；关键数字、函数名、命令与仓库一致。
- 旁白语速约 4–4.5 字/秒；若不做配音，直接把旁白作为底部字幕，屏幕文字保留在对应画面内。
- 全片不依赖外部版权音乐，可使用项目 `src/common/audio_dsp.py` 合成点击、whoosh、低频 pad 作为转场音。
- 目标输出：`making-of.mp4`，1920×1080 / 30 fps / 约 200 s；后续可复用 `src/common/render.mjs` 的逐帧截图思路，新增 `src/making-of/` 目录实现。
