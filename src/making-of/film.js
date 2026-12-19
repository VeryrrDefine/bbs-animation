(function () {
  'use strict';

  var FPS = 30;
  var DURATION = 200;
  var OUTPUT = 'making-of.mp4';

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function smooth(t, a, b) {
    if (a === b) return t >= b ? 1 : 0;
    return clamp((t - a) / (b - a), 0, 1);
  }

  function lerp(a, b, u) {
    return a + (b - a) * u;
  }

  function easeInOutSine(u) {
    u = clamp(u, 0, 1);
    return 0.5 - 0.5 * Math.cos(Math.PI * u);
  }

  function easeOutCubic(u) {
    u = clamp(u, 0, 1);
    return 1 - Math.pow(1 - u, 3);
  }

  function pad5(n) {
    var s = String(Math.max(0, Math.floor(n)));
    while (s.length < 5) s = '0' + s;
    return s;
  }

  function fmtTime2(t) {
    return (Math.round(t * 100) / 100).toFixed(2);
  }

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  var $ = function (id) { return document.getElementById(id); };

  // ================= live film iframes =================
  var f1007 = $('film1007');
  var f1008 = $('film1008');
  var lastT = { '1007': null, '1008': null };

  function drive(id, filmTime) {
    var f = id === '1007' ? f1007 : f1008;
    var ft = clamp(filmTime, 0, id === '1007' ? 46 : 40);
    if (lastT[id] === ft) return;
    lastT[id] = ft;
    try {
      var cw = f.contentWindow;
      if (cw && typeof cw.renderAt === 'function') cw.renderAt(ft);
    } catch (err) { /* frame still loading */ }
  }

  function place(id, x, y, scale) {
    var f = id === '1007' ? f1007 : f1008;
    f.style.opacity = '1';
    f.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + scale.toFixed(6) + ')';
  }

  function hideFilm(id) {
    var f = id === '1007' ? f1007 : f1008;
    f.style.opacity = '0';
  }

  function hideBoth() {
    hideFilm('1007');
    hideFilm('1008');
  }

  // ================= code viewer =================
  function highlight(src) {
    var s = escHtml(src);
    var re = /(\/\/[^\n]*|#[^\n]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(\b(?:var|function|return|if|else|for|while|const|let|async|await|new|import|from|def|class|with|as|in|is|not|and|or|None|True|False|typeof)\b)|(\b[A-Za-z_$][\w$]*(?=\s*\())|(\b\d+(?:\.\d+)?\b)/g;
    var out = '';
    var last = 0;
    var m;
    while ((m = re.exec(s))) {
      if (m.index > last) out += s.slice(last, m.index);
      if (m[1]) out += '<span class="tok-com">' + m[1] + '</span>';
      else if (m[2]) out += '<span class="tok-str">' + m[2] + '</span>';
      else if (m[3]) out += '<span class="tok-kw">' + m[3] + '</span>';
      else if (m[4]) out += '<span class="tok-fn">' + m[4] + '</span>';
      else if (m[5]) out += '<span class="tok-num">' + m[5] + '</span>';
      last = re.lastIndex;
    }
    if (last < s.length) out += s.slice(last);
    return out;
  }

  function wrapCode(src, maxChars) {
    if (src.length <= maxChars) return [src];
    var out = [];
    var rest = src;
    var guard = 0;
    while (rest.length > maxChars && guard++ < 8) {
      var cut = rest.lastIndexOf(' ', maxChars);
      if (cut < Math.floor(maxChars * 0.45)) cut = maxChars;
      out.push(rest.slice(0, cut).replace(/\s+$/, ''));
      rest = '    ' + rest.slice(cut).replace(/^\s+/, '');
    }
    out.push(rest);
    return out;
  }

  var CODE_VIEWERS = {};

  function buildCode(id, rows, maxChars) {
    var box = $(id);
    box.innerHTML = '';
    var byLine = {};
    for (var i = 0; i < rows.length; i++) {
      var n = rows[i][0];
      var raw = rows[i][1];
      var segs = wrapCode(raw, maxChars);
      for (var si = 0; si < segs.length; si++) {
        var d = document.createElement('div');
        d.className = 'cl' + (si > 0 ? ' cont' : '');
        var ln = document.createElement('span');
        ln.className = 'ln';
        ln.textContent = si === 0 ? String(n) : '';
        var sp = document.createElement('span');
        sp.className = 'src';
        sp.innerHTML = highlight(segs[si]);
        d.appendChild(ln);
        d.appendChild(sp);
        box.appendChild(d);
        if (si === 0) {
          if (!byLine[n]) byLine[n] = [];
          byLine[n].push(d);
        }
      }
    }
    var viewer = { box: box, byLine: byLine, lastKey: '\u0000' };
    CODE_VIEWERS[id] = viewer;
    return viewer;
  }

  function setCodeActive(viewer, nums) {
    var key = nums.join(',');
    if (viewer.lastKey === key) return;
    viewer.lastKey = key;
    var set = {};
    for (var i = 0; i < nums.length; i++) set[nums[i]] = 1;
    for (var ln in viewer.byLine) {
      if (!Object.prototype.hasOwnProperty.call(viewer.byLine, ln)) continue;
      var arr = viewer.byLine[ln];
      var on = !!set[ln];
      for (var j = 0; j < arr.length; j++) arr[j].classList.toggle('hl', on);
    }
  }

  function showLayer(id, on) {
    var el = $(id);
    el.classList.toggle('on', !!on);
    el.style.opacity = on ? '1' : '0';
  }

  function setText(el, str) {
    if (el && el.textContent !== str) el.textContent = str;
  }

  // ================= S2 tree + shared flows =================
  var TREE = [
    ['<span class="dir">src/</span>', '', ''],
    ['├── <span class="dir p1007">1007/</span>', '《我在雾里》', ''],
    ['│   ├── <span class="file">film.html</span> · <span class="file">film.js</span>', '页面与 renderAt 时间轴', ''],
    ['│   ├── <span class="file">audio.py</span>', 'Python 标准库合成配乐', ''],
    ['│   ├── <span class="file">cover.html</span> · <span class="file">cover.png</span>', '封面页面与成图', ''],
    ['│   ├── <span class="file">render.sh</span>', '→ build.sh 1007', ''],
    ['│   └── <span class="file">README.md</span> · <span class="file">SCRIPT.md</span>', '说明与脚本', ''],
    ['├── <span class="dir p1008">1008/</span>', '《高价回收》', ''],
    ['│   ├── <span class="file">film.html</span> · <span class="file">film.js</span>', '页面与 renderAt 时间轴', ''],
    ['│   ├── <span class="file">audio.py</span>', 'Python 标准库合成配乐', ''],
    ['│   ├── <span class="file">cover.html</span> · <span class="file">cover.png</span>', '封面页面与成图', ''],
    ['│   ├── <span class="file">render.sh</span>', '→ build.sh 1008', ''],
    ['│   └── <span class="file">README.md</span> · <span class="file">SCRIPT.md</span>', '说明与脚本', ''],
    ['├── <span class="dir hot-dir">common/</span>', '共享工具链', 'common'],
    ['│   ├── <span class="hot-file">render.mjs</span>', 'Playwright 逐帧截图 + ffmpeg 编码', 'common'],
    ['│   ├── <span class="hot-file">render-cover.mjs</span>', 'Chromium 封面截图', 'common'],
    ['│   ├── <span class="hot-file">browser.mjs</span>', 'Chromium 启动配置', 'common'],
    ['│   ├── <span class="hot-file">audio_dsp.py</span>', '公共 DSP 音效函数', 'common'],
    ['│   ├── <span class="hot-file">build.sh</span>', '四步构建驱动', 'common'],
    ['│   └── <span class="hot-file">assets/</span>', 'JetBrains Mono · theme.css', 'common'],
    ['└── <span class="dir">making-of/</span>', '《代码如何拍出两部短片》', '']
  ];
  var treeLines = [];
  (function initTree() {
    var body = $('s2Tree');
    for (var i = 0; i < TREE.length; i++) {
      var d = document.createElement('div');
      d.className = 'tree-line branch';
      d.innerHTML = '<span class="tree-main">' + TREE[i][0] + '</span>' +
        (TREE[i][1] ? '<span class="com">' + TREE[i][1] + '</span>' : '');
      d.setAttribute('data-common', TREE[i][2] === 'common' ? '1' : '0');
      body.appendChild(d);
      treeLines.push(d);
    }
  })();

  var FLOWS = [
    {
      file: 'render.mjs', desc: 'Playwright 逐帧截图 · ffmpeg 编码',
      pills: [['1007', 'p1007'], ['1008', 'p1008'], ['making-of', '']]
    },
    {
      file: 'render-cover.mjs', desc: 'Chromium 打开 cover.html 截一帧',
      pills: [['cover.html', ''], ['→ cover.png', 'p1008']]
    },
    {
      file: 'audio_dsp.py', desc: '正弦 / 噪声包络 / 写 WAV 的公共函数',
      pills: [['1007 audio.py', 'p1007'], ['1008 audio.py', 'p1008']]
    },
    {
      file: 'assets/', desc: 'JetBrains Mono 字体与站点 theme.css',
      pills: [['theme.css', ''], ['fonts', 'p1008']]
    },
    {
      file: 'build.sh', desc: 'audio → frames → MP4 → cover',
      pills: [['render.sh', 'p1007'], ['--workers=6', 'p1008']]
    }
  ];
  var flowEls = [];
  (function initFlows() {
    var box = $('s2Flows');
    for (var i = 0; i < FLOWS.length; i++) {
      var f = FLOWS[i];
      var d = document.createElement('div');
      d.className = 'flow-card';
      var pills = '';
      for (var j = 0; j < f.pills.length; j++) {
        pills += '<span class="film-pill ' + f.pills[j][1] + '">' + f.pills[j][0] + '</span>';
      }
      d.innerHTML =
        '<div><div class="fc-file">' + f.file + '</div><div class="fc-desc">' + f.desc + '</div></div>' +
        '<div class="fc-arrow">→</div>' +
        '<div class="flow-pills">' + pills + '</div>';
      box.appendChild(d);
      flowEls.push(d);
    }
  })();

  // ================= S4 timelines =================
  var ZOOM_INTERVALS = [
    { n: '①', a: 4.3, b: 6.95, s: 2.6 },
    { n: '②', a: 7.4, b: 9.2, s: 1.85 },
    { n: '③', a: 14.9, b: 22.6, s: 2.4 },
    { n: '④', a: 20.03, b: 20.75, s: 2.2 },
    { n: '⑤', a: 22.7, b: 24.9, s: 2.7 },
    { n: '⑥', a: 24.9, b: 26.05, s: 1.0, full: true },
    { n: '⑦', a: 26.05, b: 31.6, s: 2.5 },
    { n: '⑧', a: 33.4, b: 37.6, s: 2.3 }
  ];
  var SUBTITLES_1007 = [
    { in: 1.0, out: 4.0, label: 'S1 深夜论坛' },
    { in: 20.4, out: 22.7, label: 'S2 访客：乱码？' },
    { in: 26.5, out: 30.8, label: 'S3 楼主：删了' },
    { in: 33.4, out: 37.6, label: 'S4 帖子消失了' }
  ];
  var s4aPins = [];
  var s4aCaps = [];
  (function initS4ATimeline() {
    var track = $('s4ATrack');
    var caps = $('s4ACaps');
    var total = 46;
    for (var i = 0; i < ZOOM_INTERVALS.length; i++) {
      var z = ZOOM_INTERVALS[i];
      var r = document.createElement('div');
      r.style.cssText = 'position:absolute;top:8px;bottom:8px;border-radius:4px;left:' +
        (z.a / total * 100).toFixed(3) + '%;width:' + ((z.b - z.a) / total * 100).toFixed(3) + '%;' +
        (z.full ? 'border:1px dashed rgba(148,180,220,.32);background:rgba(148,180,220,.05);' :
          'background:rgba(139,124,255,.22);border:1px solid rgba(139,124,255,.5);box-shadow:0 0 12px rgba(139,124,255,.18);');
      track.appendChild(r);
      var p = document.createElement('div');
      p.className = 'tl-pin';
      p.style.left = ((z.a + z.b) / 2 / total * 100).toFixed(3) + '%';
      p.textContent = z.n;
      p.title = z.n + ' ' + z.a + '–' + z.b + ' s · ' + z.s.toFixed(2) + '×';
      track.appendChild(p);
      s4aPins.push({ el: p, z: z });
    }
    for (var j = 0; j < SUBTITLES_1007.length; j++) {
      var s = SUBTITLES_1007[j];
      var c = document.createElement('div');
      c.className = 'tl-cap';
      c.style.left = (s.in / total * 100).toFixed(3) + '%';
      c.style.width = ((s.out - s.in) / total * 100).toFixed(3) + '%';
      c.textContent = s.label;
      caps.appendChild(c);
      s4aCaps.push({ el: c, s: s });
    }
  })();

  var s4bPhases = [
    { a: 21.7, b: 22.0, label: '', red: false },
    { a: 22.0, b: 29.0, label: '单楼刷屏 · 展开 1 → 500 个楼', red: false },
    { a: 29.0, b: 29.6, label: '封禁', red: true },
    { a: 29.6, b: 35.0, label: '封禁执行 · 回滚', red: true },
    { a: 35.0, b: 36.7, label: '刷新列表', red: false }
  ];
  (function initS4BTimeline() {
    var track = $('s4BTrack');
    var a0 = 21.7;
    var span = 15.0;
    for (var i = 0; i < s4bPhases.length; i++) {
      var ph = s4bPhases[i];
      var d = document.createElement('div');
      d.className = 'tl-phase' + (ph.red ? ' red' : '');
      d.style.left = ((ph.a - a0) / span * 100).toFixed(3) + '%';
      d.style.width = ((ph.b - ph.a) / span * 100).toFixed(3) + '%';
      d.style.padding = '0 4px';
      d.style.overflow = 'hidden';
      d.textContent = ph.label;
      track.appendChild(d);
    }
    $('s4BSub').innerHTML =
      '<span>t = <b id="s4BSubTime">21.70 s</b> → 36.70 s</span>' +
      '<span>spamStart <b>22.0</b></span>' +
      '<span>freeze <b>29.0</b></span>' +
      '<span>adminReveal <b>29.05</b></span>' +
      '<span>banPop <b>29.30 → 29.60</b></span>' +
      '<span>refresh <b>35.0</b></span>';
  })();

  // ================= S5 waveforms =================
  var waveBars = {};
  function buildWave(id, data) {
    var box = $(id);
    box.innerHTML = '';
    var max = 0;
    for (var k = 0; k < data.length; k++) if (data[k] > max) max = data[k];
    max = Math.max(max, 0.001);
    var arr = [];
    for (var i = 0; i < data.length; i++) {
      var b = document.createElement('i');
      var v = data[i];
      var pct = v <= 0.0005 ? 0 : Math.pow(v / max, 0.75) * 100;
      b.style.height = pct.toFixed(1) + '%';
      b.style.opacity = pct > 0 ? '1' : '0';
      box.appendChild(b);
      arr.push(b);
    }
    waveBars[id] = arr;
  }
  var WAVES = window.WAVEFORMS || { '1008': [], '1007': [], zoom1008: [] };
  buildWave('s5BarsMain1008', WAVES['1008'] || []);
  buildWave('s5BarsMain1007', WAVES['1007'] || []);
  buildWave('s5BarsZoom', WAVES.zoom1008 || []);

  function addMark(box, t, minT, maxT, label, low, cls, alt) {
    var d = document.createElement('div');
    d.className = 'wmark' + (low ? ' low' : '') + (alt ? ' alt' : '') + (cls ? ' ' + cls : '');
    d.style.left = ((t - minT) / (maxT - minT) * 100).toFixed(3) + '%';
    d.innerHTML = '<span>' + label + '</span>';
    box.appendChild(d);
    return d;
  }

  function addBand(box, a, b, minT, maxT, cls, label, labelTop, alt) {
    var d = document.createElement('div');
    d.className = 'wband ' + cls;
    d.style.left = ((a - minT) / (maxT - minT) * 100).toFixed(3) + '%';
    d.style.width = ((b - a) / (maxT - minT) * 100).toFixed(3) + '%';
    if (label) {
      var sp = document.createElement('span');
      sp.textContent = label;
      var pos;
      if (labelTop) pos = 'top:' + (alt ? '-7px' : '-22px') + ';';
      else pos = 'bottom:' + (alt ? '-9px' : '-24px') + ';';
      sp.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);' + pos +
        'line-height:14px;font-family:var(--mono);font-size:11.5px;color:' +
        (cls === 'dead' ? '#ff9fb2' : (cls === 'typing' ? '#c6b8ff' : '#ffd166')) +
        ';white-space:nowrap;';
      d.appendChild(sp);
    }
    box.appendChild(d);
    return d;
  }

  (function initS5Marks() {
    var m1008 = $('s5MarksMain1008');
    addMark(m1008, 3.0, 0, 40, 'CLICK 3.0', false);
    addMark(m1008, 14.0, 0, 40, 'PAY 14.0', true);
    addMark(m1008, 16.35, 0, 40, 'HEAVY 16.35', false);
    addBand(m1008, 20.2, 20.8, 0, 40, 'dead', 'DEAD 0.6 s', true, true);
    addMark(m1008, 20.8, 0, 40, 'WOOD 20.8', true);
    addMark(m1008, 22.0, 0, 40, 'SPAM 22.0', false);
    addMark(m1008, 29.0, 0, 40, 'FREEZE 29.0', true);
    addMark(m1008, 29.34, 0, 40, 'ALARM 29.34', false);
    addMark(m1008, 29.60, 0, 40, 'THUD 29.60', true, 'red', true);
    addMark(m1008, 35.0, 0, 40, 'REFRESH 35.0', false);

    var m1007 = $('s5MarksMain1007');
    addMark(m1007, 4.3, 0, 46, 'zoom① 4.3', false);
    addMark(m1007, 6.6, 0, 46, 'click 6.6', true);
    addMark(m1007, 7.4, 0, 46, 'zoom② 7.4', false, '', true);
    addMark(m1007, 14.9, 0, 46, 'zoom③ 14.9', true);
    addBand(m1007, 15.15, 19.6, 0, 46, 'typing', 'typing 15.15–19.6', true);
    addMark(m1007, 20.03, 0, 46, 'zoom④ 20.03', true);
    addMark(m1007, 22.7, 0, 46, 'zoom⑤ 22.7', false);
    addMark(m1007, 25.05, 0, 46, 'ping 25.05', true);
    addMark(m1007, 26.05, 0, 46, 'zoom⑦ 26.05', false, '', true);
    addBand(m1007, 30.4, 31.6, 0, 46, 'typing', 'glitch 30.4–31.6', false, true);
    addMark(m1007, 33.4, 0, 46, 'zoom⑧ 33.4', false);
    addMark(m1007, 41.2, 0, 46, 'fade 41.2', true);

    var mZoom = $('s5MarksZoom');
    addBand(mZoom, 20.2, 20.8, 19, 23, 'dead');
    addMark(mZoom, 20.8, 19, 23, 'WOOD 20.80', false);
    addMark(mZoom, 21.3, 19, 23, '环境声回归 21.3', false);
    addMark(mZoom, 22.0, 19, 23, 'SPAM 22.0', false);
  })();

  // ================= S6 parallel workers / wall =================
  var THUMB_FRAMES = [0, 39, 77, 116, 155, 193, 232, 271, 309, 348, 387, 425, 464, 503, 541, 580,
    619, 658, 696, 735, 774, 812, 851, 890, 928, 967, 1006, 1044, 1083, 1122, 1160, 1199];
  function thumbSrc(i) {
    i = Math.max(0, Math.min(THUMB_FRAMES.length - 1, i));
    return 'assets/thumbs/frame_' + pad5(THUMB_FRAMES[i]) + '.jpg';
  }
  var laneRefs = [];
  (function initS6Lanes() {
    var box = $('s6Lanes');
    for (var k = 0; k < 6; k++) {
      var d = document.createElement('div');
      d.className = 'lane';
      d.innerHTML =
        '<div class="lane-head"><span>W' + k + '</span><i></i></div>' +
        '<img alt="">' +
        '<div class="lane-frame">#00000</div>' +
        '<div class="lane-bar"><i></i></div>';
      box.appendChild(d);
      var img = d.querySelector('img');
      img.src = thumbSrc((k * 5) % 32);
      laneRefs.push({
        el: d,
        img: img,
        label: d.querySelector('.lane-frame'),
        bar: d.querySelector('.lane-bar i'),
        lastSrc: img.getAttribute('src'),
        lastFrame: -1,
        lastActive: null
      });
    }
  })();
  var wallTiles = [];
  (function initS6Wall() {
    var box = $('s6WallGrid');
    for (var i = 0; i < 32; i++) {
      var d = document.createElement('div');
      d.className = 'wall-tile';
      d.innerHTML = '<img src="' + thumbSrc(i) + '" alt=""><span>#' + pad5(THUMB_FRAMES[i]) + '</span>';
      box.appendChild(d);
      wallTiles.push(d);
    }
  })();
  var s6LogLines = [];
  (function initS6Log() {
    var rows = [
      { at: 2.0, cls: 'cmd', html: '<span class="prompt">$</span>node src/common/render.mjs 1008 --frames --workers=6' },
      { at: 2.5, cls: '', html: 'Rendering <em>1200</em> frames with 6 parallel Chromium worker(s) ...' },
      { at: 5.0, cls: '', html: 'Rendered 150/1200 frames — 6.4s (23.4 fps, worker 2)' },
      { at: 7.5, cls: '', html: 'Rendered 300/1200 frames — 12.5s (24.0 fps, worker 0)' },
      { at: 10.0, cls: '', html: 'Rendered 450/1200 frames — 18.4s (24.5 fps, worker 4)' },
      { at: 12.5, cls: '', html: 'Rendered 600/1200 frames — 24.7s (24.3 fps, worker 1)' },
      { at: 15.0, cls: '', html: 'Rendered 750/1200 frames — 30.9s (24.3 fps, worker 5)' },
      { at: 17.5, cls: '', html: 'Rendered 900/1200 frames — 37.2s (24.2 fps, worker 3)' },
      { at: 20.0, cls: '', html: 'Rendered 1050/1200 frames — 43.4s (24.2 fps, worker 2)' },
      { at: 22.5, cls: '', html: 'Rendered 1200/1200 frames — 49.2s (24.4 fps, worker 0)' },
      { at: 22.7, cls: 'ok', html: 'All 1200 frames rendered in 49.2s' }
    ];
    var box = $('s6TermBody');
    for (var i = 0; i < rows.length; i++) {
      var d = document.createElement('div');
      d.className = 'tline ' + rows[i].cls;
      d.innerHTML = rows[i].html;
      box.appendChild(d);
      s6LogLines.push({ el: d, at: rows[i].at });
    }
  })();

  // ================= S6/S5/S3 code excerpts =================
  var V = {};
  V.s3_1008 = buildCode('s3Layer1008', [
    [4, 'var FPS = 30;'],
    [5, 'var DURATION = 40;'],
    [229, 'function renderAt(seconds) {'],
    [230, '  var t = seconds;'],
    [232, '  camera.style.transform = \'none\';'],
    [298, '  for (var ri = 0; ri < reveals.length; ri++) {'],
    [300, '    var p = item[1] === 0 ? 1 : easeOut(smooth(t, item[1], item[1] + item[2]));'],
    [301, '    applyReveal(item[0], p);'],
    [304, '  // --- Virtual counters: one visible spam floor, replies/floor count surge ---'],
    [305, '  var spamU = clamp((t - T.spamStart) / (T.spamFreeze - T.spamStart), 0, 1);'],
    [306, '  var spamCount = Math.floor(500 * spamU * spamU);'],
    [317, '  var replyCount = baseReplies + spamReplies + (adminOn ? 1 : 0);'],
    [318, '  var totalFloors = replyCount + 1;'],
    [347, '  // --- Spam floor visual (only one floor, repeated text clipped in fixed box) ---'],
    [349, '  var foldCount = t >= 21.7 ? Math.max(1, Math.min(500, spamCount)) : 1;'],
    [414, '  threadScroller.style.transform = \'translate3d(0,\' + (-scrollY).toFixed(2) + \'px,0)\';'],
    [579, '    camera.style.transform = \'translate3d(\' + camX.toFixed(2) + \'px,\' + camY.toFixed(2) + \'px,0) scale(\' +'],
    [580, '      camScale.toFixed(4) + \')\';'],
    [582, '}'],
    [584, 'window.renderAt = renderAt;']
  ], 92);

  V.s3_1007 = buildCode('s3Layer1007', [
    [4, 'var FPS = 30;'],
    [5, 'var DURATION = 46;'],
    [111, 'function rand(seed) {'],
    [112, '  return frac(Math.sin(seed * 12.9898 + 78.233) * 43758.5453);'],
    [113, '}'],
    [168, '  var range = document.createRange();'],
    [169, '  range.selectNodeContents(el);'],
    [170, '  var r = range.getBoundingClientRect();'],
    [204, 'function renderWorldZoom(t, glitch, frameSeed) {'],
    [205, '  var scale = 1;'],
    [206, '  var fx = 960, fy = 540;'],
    [218, '  var r1 = textRectOf(post1007.querySelector(\'.post-title\'));'],
    [219, '  var c1 = centerOfRect(r1);'],
    [221, '  scale = 1 + (2.6 - 1) * e1;'],
    [222, '  fx = c1.x;'],
    [223, '  fy = c1.y;'],
    [285, '  if (Math.abs(scale - 1) < 0.0005) {'],
    [286, '    world.style.transform = \'none\';'],
    [287, '    return;'],
    [288, '  }'],
    [289, '  var tx = fx * (1 - scale) + shakeX;'],
    [290, '  var ty = fy * (1 - scale) + shakeY;'],
    [291, '  world.style.transform = \'translate3d(\' + tx.toFixed(2) + \'px,\' + ty.toFixed(2) + \'px,0) scale(\' +'],
    [292, '    scale.toFixed(4) + \')\';'],
    [293, '}']
  ], 92);

  V.s5_py = buildCode('s5LayerPy', [
    [11, 'from audio_dsp import SR, clamp, smooth, mouse_click, key_click, ping_note, whoosh, write_wav'],
    [13, 'DURATION = 40.0'],
    [14, 'N = int(SR * DURATION)'],
    [16, '# Timeline constants (keep in sync with film.js)'],
    [20, 'CLICK_IN = 3.0'],
    [35, 'PAY_DING = 14.0'],
    [36, 'HEAVY_BEAT = 16.35'],
    [37, 'DEAD_START = 20.20'],
    [38, 'DEAD_END = 20.80'],
    [39, 'WOOD_TONE = 20.80'],
    [40, 'SPAM_START = 22.0'],
    [41, 'SPAM_FREEZE = 29.0'],
    [42, 'ALARM_TIME = 29.34'],
    [43, 'BREAKER_TIME = 29.60'],
    [44, 'REFRESH_TIME = 35.0'],
    [49, 'rng = random.Random(20261218)'],
    [210, 'add_at(PAY_DING, ping_note(1318.51, 0.75, decay=6.0, amp=0.19, third_scale=0.35), 1.0)'],
    [244, 'add_at(HEAVY_BEAT, heavy_beat(), 0.95)'],
    [272, 'add_at(WOOD_TONE, wooden_fish(), 1.0)'],
    [305, '# (c) counter beeps: virtual count = 500 * u^2, beep at each +10'],
    [306, 'for c in range(10, 501, 10):'],
    [307, '    u = math.sqrt(c / 500.0)'],
    [308, '    bt = SPAM_START + 7.0 * u'],
    [348, 'add_at(ALARM_TIME, alarm_beep(980.0, 0.105, 0.105), 1.0)'],
    [349, 'add_at(ALARM_TIME + 0.115, alarm_beep(740.0, 0.095, 0.095), 1.0)'],
    [367, 'add_at(BREAKER_TIME, breaker_thud(), 0.95)'],
    [435, 'write_wav(WAV_PATH, mix)']
  ], 72);

  V.s5_dsp = buildCode('s5LayerDsp', [
    [1, '"""Shared DSP primitives for the BBS short-film soundtracks."""'],
    [2, 'import math'],
    [3, 'import random'],
    [4, 'import struct'],
    [5, 'import wave'],
    [7, 'SR = 48000'],
    [21, 'def mouse_click(seed=1):'],
    [36, 'def key_click(seed):'],
    [51, 'def ping_note(freq, dur, decay=5.0, amp=0.22, harmonic=0.18, third_scale=0.0):'],
    [68, 'def whoosh(dur, seed, amp=0.06):'],
    [82, 'def write_wav(path, mix):'],
    [83, '    peak = max(abs(v) for v in mix)'],
    [84, '    gain = 0.82 / peak if peak > 0.82 else 1.0'],
    [85, '    print(f\'peak={peak:.3f}, gain={gain:.3f}\')'],
    [87, '    frames = bytearray()'],
    [88, '    for v in mix:'],
    [89, '        x = clamp(v * gain, -1.0, 1.0)'],
    [90, '        frames += struct.pack(\'<h\', int(round(x * 32767)))'],
    [92, '    with wave.open(path, \'wb\') as w:'],
    [93, '        w.setnchannels(1)'],
    [94, '        w.setsampwidth(2)'],
    [95, '        w.setframerate(SR)'],
    [96, '        w.writeframes(bytes(frames))'],
    [98, '    print(\'Wrote\', path, f\'({len(mix) / SR:.1f}s, {SR} Hz, mono)\')']
  ], 72);

  V.s6_1 = buildCode('s6Layer1', [
    [38, 'const filmSource = fs.readFileSync(filmJs, \'utf8\');'],
    [39, 'const fpsMatch = filmSource.match(/var\\s+FPS\\s*=\\s*(\\d+(?:\\.\\d+)?)\\s*;/);'],
    [40, 'const durationMatch = filmSource.match(/var\\s+DURATION\\s*=\\s*(\\d+(?:\\.\\d+)?)\\s*;/);'],
    [45, 'const FPS = Number(fpsMatch[1]);'],
    [46, 'const DURATION = Number(durationMatch[1]);'],
    [47, 'const TOTAL_FRAMES = Math.round(FPS * DURATION);'],
    [48, 'const outputMatch = filmSource.match(/var\\s+OUTPUT\\s*=\\s*[\'\"]([^\'\"]+)[\'\"]\\s*;/);'],
    [49, 'const OUTPUT_NAME = outputMatch ? outputMatch[1] : \'bbs-story.mp4\';'],
    [50, 'const FILM_URL = pathToFileURL(filmHtml).href;']
  ], 82);

  V.s6_2 = buildCode('s6Layer2', [
    [111, 'async function openFilm() {'],
    [112, '  const browser = await launchBrowser();'],
    [113, '  const page = await newViewportPage(browser);'],
    [118, '  await page.goto(FILM_URL, { waitUntil: \'load\' });'],
    [119, '  await page.waitForFunction(() => window.filmReady === true, null, { timeout: 30000 });'],
    [120, '  return { browser, page };'],
    [121, '}'],
    [123, 'async function renderFrame(page, time, filePath) {'],
    [124, '  await page.evaluate((t) => {'],
    [125, '    window.renderAt(t);'],
    [126, '  }, time);'],
    [127, '  await page.evaluate(() => new Promise((resolve) => {'],
    [128, '    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));'],
    [129, '  }));'],
    [130, '  await page.screenshot({ path: filePath, type: \'png\' });'],
    [131, '}']
  ], 82);

  V.s6_3 = buildCode('s6Layer3', [
    [157, 'async function renderAllFrames() {'],
    [158, '  const framesDir = path.join(filmDir, \'frames\');'],
    [162, '  const workers = resolveWorkerCount();'],
    [163, '  const started = Date.now();'],
    [164, '  let nextFrame = 0;'],
    [168, '  console.log(`Rendering ${TOTAL_FRAMES} frames with ${workers} parallel Chromium worker(s) ...`);'],
    [170, '  async function worker(workerId) {'],
    [171, '    const { browser, page } = await openFilm();'],
    [173, '    while (!failed) {'],
    [174, '      const i = nextFrame++;'],
    [175, '      if (i >= TOTAL_FRAMES) break;'],
    [176, '      const time = i / FPS;'],
    [177, '      const file = path.join(framesDir, `${String(i).padStart(5, \'0\')}.png`);'],
    [179, '        await renderFrame(page, time, file);'],
    [202, '  const rejected = results.find((r) => r.status === \'rejected\');'],
    [203, '  console.log(`All ${TOTAL_FRAMES} frames rendered in ${((Date.now() - started) / 1000).toFixed(1)}s`);']
  ], 82);

  // ================= S8 init =================
  var s8AudioBars = [];
  (function initS8() {
    var w = WAVES['1008'] || [];
    var box = $('s8AudioBars');
    var groups = 64;
    var max = 0.001;
    for (var i = 0; i < w.length; i++) if (w[i] > max) max = w[i];
    for (var g = 0; g < groups; g++) {
      var a = Math.floor(g * w.length / groups);
      var b = Math.max(a + 1, Math.floor((g + 1) * w.length / groups));
      var v = 0;
      for (var j = a; j < b && j < w.length; j++) if (w[j] > v) v = w[j];
      var bar = document.createElement('i');
      var pct = v <= 0.0005 ? 0 : Math.pow(v / max, 0.75) * 100;
      bar.style.height = pct.toFixed(1) + '%';
      bar.style.opacity = '0.3';
      box.appendChild(bar);
      s8AudioBars.push(bar);
    }

    var miniBox = $('s8MiniFrames');
    var picks = [0, 6, 12, 18, 24, 31];
    for (var k = 0; k < picks.length; k++) {
      var im = document.createElement('img');
      im.src = thumbSrc(picks[k]);
      im.alt = '';
      im.style.opacity = '0.28';
      miniBox.appendChild(im);
    }

    var mp4Body = $('s8TileMp4').querySelector('.s8-tilebody');
    var mp4Img = document.createElement('img');
    mp4Img.id = 's8Mp4Img';
    mp4Img.alt = '';
    mp4Img.src = thumbSrc(0);
    mp4Img.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover;';
    mp4Body.insertBefore(mp4Img, mp4Body.firstChild);
  })();

  // ================= narration captions =================
  var CAPTIONS = [
    [0.8, 3.6, '这两部短片，一部 46 秒，一部 40 秒。'],
    [3.8, 6.8, '没有摄像机，没有演员，也没有剪辑软件。'],
    [7.0, 9.6, '一共 2580 帧——每一帧，每一秒声音，都是代码生成的。'],
    [10.3, 12.8, '这是《我在雾里》和《高价回收》。'],
    [13.0, 18.4, '它们同属一个虚构论坛，但视觉和叙事完全不同。'],
    [18.6, 22.4, '一部用整屏缩放和故障效果，讲一个帖子消失的故事；'],
    [22.6, 25.4, '一部用固定机位、滚动和刷屏计数，讲诈骗与封禁。'],
    [25.6, 27.8, '但它们的制作流程，其实完全一样。'],
    [28.4, 33.2, '项目按目录区分两部影片，每部片都有自己的页面、时间轴、音频脚本和封面。'],
    [33.4, 38.4, '重复的部分被抽到了 src/common：渲染器、封面渲染、浏览器配置、音频函数和样式。'],
    [38.6, 44.0, '所以新增一部影片，只需要新增一个 src/<编号>/ 目录，'],
    [44.2, 47.7, '而不需要复制一整套工具链。'],
    [48.4, 52.4, '画面的核心是一个函数：renderAt(t)。'],
    [52.6, 56.2, '传入秒数，它就把页面更新成这一秒该有的样子。'],
    [56.4, 61.0, '哪一层楼出现、滚动到哪里、镜头推到哪个字、计数器跳到几。'],
    [61.2, 64.2, '摄像机每帧先重置，再测量目标文字的包围盒，'],
    [64.4, 67.6, '用 CSS transform 计算缩放和平移。'],
    [67.8, 71.4, '随机抖动也使用固定种子，所以同一秒永远是同一帧。'],
    [71.6, 74.8, '46 秒的电影，是 1380 次 renderAt 调用；'],
    [75.0, 77.6, '40 秒的电影是 1200 次。合计 2580 帧。'],
    [78.4, 81.6, '两部片的画面规则，都写在各自的 film.html 和 film.js 里。'],
    [81.8, 87.8, '《我在雾里》把整个窗口包进一个世界层，围绕目标文字中心做整屏缩放。'],
    [88.0, 92.4, '字幕和黑场留在缩放层外，所以始终固定。'],
    [93.2, 97.8, '《高价回收》把相机缩放和页面滚动拆成两条独立的轴。'],
    [98.0, 101.0, '刷屏段虽然虚拟出 500 层，DOM 里却始终只有一个固定高度的刷屏框。'],
    [101.2, 104.8, '底部用“展开 x 个楼”折叠表达，计数再用平方缓动冲到 500。'],
    [105.0, 107.6, '这些不是后期特效，而是页面本来就是这些状态。'],
    [108.4, 111.4, '声音同样没有使用任何外部素材。'],
    [111.6, 114.4, '每个 audio.py 用 Python 标准库合成 48 kHz 单声道 WAV。'],
    [114.6, 117.8, '事件时间与 film.js 的常量逐一对齐：点击、滚轮、数字 tick、警报。'],
    [118.0, 121.0, '《高价回收》在 20.2 到 20.8 秒之间，留了 0.6 秒绝对静音，'],
    [121.2, 124.0, '再用一记冷木鱼单音把观众拽回来。'],
    [124.2, 129.8, '公共的音效基础函数放在 src/common/audio_dsp.py，最后统一归一化。'],
    [130.0, 132.8, '《我在雾里》的音频对应 46 秒时间轴：'],
    [133.0, 135.7, '8 个缩放 blip、逐字敲击、通知 ping 和故障噪声。'],
    [136.4, 139.0, '渲染器不关心影片内容：读取 FPS 和 DURATION，算出总帧数，'],
    [139.2, 142.0, '再启动多个无头 Chromium。'],
    [142.2, 146.6, '每个 worker 从共享队列拿一个帧号，打开同一份页面，调用 renderAt(i / FPS)，'],
    [146.8, 150.2, '等两帧 requestAnimationFrame，再截取 1920×1080 的 PNG。'],
    [150.4, 154.8, 'worker 之间互不干扰，所以可以并行；浏览器只把状态变成图片，没有录屏。'],
    [155.0, 160.4, '对 1200 帧的《高价回收》，6 个 worker 在这台机器上大约 49 秒就渲染完了。'],
    [160.6, 163.6, '30 fps 的时间，就是每秒 30 次 renderAt。'],
    [164.4, 167.2, '当 PNG 和 audio.wav 准备就绪，ffmpeg 负责最后一步：'],
    [167.4, 171.0, '30 fps 读入图片序列，编码 H.264，CRF 17，yuv420p，再配上 AAC。'],
    [171.2, 175.4, 'shortest 保证音画长度一致，faststart 把索引放到文件开头。'],
    [175.6, 180.4, '《我在雾里》46 秒 1380 帧，《高价回收》40 秒 1200 帧，均为 1920×1080。'],
    [180.6, 183.6, '封面也是同一套 Chromium 渲染，只不过截取的是 cover.html。'],
    [184.4, 187.1, '所以重新制作一部片，只需要一条命令。'],
    [187.3, 190.4, 'render.sh 依次合成音频、渲染帧、编码视频、生成封面。'],
    [190.6, 194.4, '改一行时间轴或一个音效，整部片就会从同一份代码里重新长出来。'],
    [194.6, 198.7, '这就是用代码拍电影：画面、声音、时间，全部可读、可改、可重建。']
  ];

  // ================= HUD ticks / init refs =================
  (function initHudTicks() {
    var bounds = [10, 28, 48, 78, 108, 136, 164, 184];
    for (var i = 0; i < bounds.length; i++) {
      var d = document.createElement('div');
      d.className = 'hud-tick';
      d.style.left = (bounds[i] / DURATION * 100).toFixed(3) + '%';
      $('stage').appendChild(d);
    }
  })();

  var SCENES = [
    { id: 's0', a: 0, b: 10, chapter: 'S0 · COLD OPEN' },
    { id: 's1', a: 10, b: 28, chapter: 'S1 · TWO FILMS' },
    { id: 's2', a: 28, b: 48, chapter: 'S2 · REPOSITORY' },
    { id: 's3', a: 48, b: 78, chapter: 'S3 · renderAt(t)' },
    { id: 's4', a: 78, b: 108, chapter: 'S4 · VISUAL TRICKS' },
    { id: 's5', a: 108, b: 136, chapter: 'S5 · SYNTHESIZED SOUND' },
    { id: 's6', a: 136, b: 164, chapter: 'S6 · FRAME RENDER' },
    { id: 's7', a: 164, b: 184, chapter: 'S7 · ENCODE + COVER' },
    { id: 's8', a: 184, b: 200, chapter: 'S8 · ONE COMMAND' }
  ];
  var sceneEls = {};
  for (var si = 0; si < SCENES.length; si++) sceneEls[SCENES[si].id] = $(SCENES[si].id);

  // ================= HUD + captions + scenes =================
  var lastHudFrame = -1;
  var lastHudTime = '';
  var lastHudChapter = '';
  var hudFrameEl = $('hudFrame');
  var hudTimeEl = $('hudTime');
  var hudChapterEl = $('hudChapter');
  var hudProgressEl = $('hudProgress');
  var captionEl = $('caption');
  var captionTextEl = $('captionText');
  var lastCaption = '';

  function updateHud(t) {
    var frame = Math.max(0, Math.min(5999, Math.floor(t * FPS + 0.0001)));
    if (frame !== lastHudFrame) {
      lastHudFrame = frame;
      hudFrameEl.textContent = pad5(frame);
    }
    var tt = Math.max(0, Math.min(DURATION, t));
    var mm = Math.floor(tt / 60);
    var ss = tt - mm * 60;
    var timeStr = (mm < 10 ? '0' : '') + mm + ':' +
      (ss < 10 ? '0' : '') + Math.floor(ss) + '.' + Math.floor((ss - Math.floor(ss)) * 10);
    if (timeStr !== lastHudTime) {
      lastHudTime = timeStr;
      hudTimeEl.textContent = timeStr;
    }
    var chap = '';
    for (var i = 0; i < SCENES.length; i++) {
      if (t >= SCENES[i].a && t < SCENES[i].b) { chap = SCENES[i].chapter; break; }
    }
    if (chap !== lastHudChapter) {
      lastHudChapter = chap;
      hudChapterEl.textContent = chap;
    }
    hudProgressEl.style.width = (clamp(t / DURATION, 0, 1) * 100).toFixed(3) + '%';
  }

  function updateCaption(t) {
    var act = null;
    for (var i = 0; i < CAPTIONS.length; i++) {
      if (t >= CAPTIONS[i][0] && t < CAPTIONS[i][1]) { act = CAPTIONS[i]; break; }
    }
    if (!act) {
      captionEl.style.opacity = '0';
      return;
    }
    var op = Math.min(smooth(t, act[0], act[0] + 0.16), 1 - smooth(t, act[1] - 0.14, act[1]));
    captionEl.style.opacity = op.toFixed(3);
    if (lastCaption !== act[2]) {
      lastCaption = act[2];
      captionTextEl.textContent = act[2];
    }
  }

  function updateScenes(t) {
    for (var i = 0; i < SCENES.length; i++) {
      var sc = SCENES[i];
      var el = sceneEls[sc.id];
      if (t < sc.a || t >= sc.b) {
        el.style.visibility = 'hidden';
        el.style.opacity = '0';
        continue;
      }
      el.style.visibility = 'visible';
      if (sc.id === 's8') {
        el.style.opacity = '1';
        continue;
      }
      var fin = sc.id === 's0' ? (t >= 0.02 ? 1 : 0) : smooth(t, sc.a, sc.a + 0.22);
      var fout = 1 - smooth(t, sc.b - 0.2, sc.b);
      el.style.opacity = Math.min(fin, fout).toFixed(3);
    }
  }

  function statInOut(el, u, a, b) {
    var op = Math.min(smooth(u, a, a + 0.2), 1 - smooth(u, b - 0.16, b));
    el.style.opacity = op.toFixed(3);
    el.style.transform = 'translateY(' + ((1 - smooth(u, a, a + 0.25)) * 18).toFixed(2) + 'px)';
  }

  // ================= S0 · cold open =================
  var s0Veil = $('s0Veil');
  var s0Stat1 = $('s0Stat1');
  var s0Stat2 = $('s0Stat2');
  var s0Stat3 = $('s0Stat3');
  var s0Title = $('s0Title');
  var s0Tag = $('s0Tag');
  var s0Cmd = $('s0Cmd');
  var s0Cursor = s0Title.querySelector('.block-cursor');

  function updateS0(t) {
    var veil = 0;
    if (t >= 0.35 && t < 1.05) {
      hideFilm('1008');
      drive('1007', 7.2 + (t - 0.35) * 1.15);
      place('1007', 0, 0, 1);
      veil = 0.14;
    } else if (t >= 1.5 && t < 2.2) {
      hideFilm('1007');
      drive('1008', 23.65 + (t - 1.5) * 1.1);
      place('1008', 0, 0, 1);
      veil = 0.14;
    } else {
      hideBoth();
    }
    s0Veil.style.opacity = veil.toFixed(3);
    statInOut(s0Stat1, t, 2.6, 4.0);
    statInOut(s0Stat2, t, 4.4, 5.8);
    statInOut(s0Stat3, t, 6.2, 7.5);
    var titleOp = smooth(t, 7.45, 7.72) * (1 - smooth(t, 9.42, 9.65));
    s0Title.style.opacity = titleOp.toFixed(3);
    s0Title.style.transform = 'translateY(' + ((1 - smooth(t, 7.45, 7.85)) * 16).toFixed(2) + 'px)';
    var tagOp = Math.min(smooth(t, 7.55, 7.85), 1 - smooth(t, 9.4, 9.6));
    s0Tag.style.opacity = tagOp.toFixed(3);
    var cmd = 'render --code';
    var n = Math.floor(clamp((t - 8.0) / 1.0, 0, 1) * cmd.length);
    setText(s0Cmd, cmd.slice(0, n));
    s0Cursor.style.opacity = (Math.floor(t * 2.4) % 2 === 0) ? '1' : '0.16';
  }

  // ================= S1 · two films =================
  var s1CardA = $('s1CardA');
  var s1CardB = $('s1CardB');
  var s1TimeA = $('s1TimeA');
  var s1TimeB = $('s1TimeB');
  var s1Spec = $('s1Spec');
  var S1_BASE_1007 = [4.4, 15.0, 25.55];
  var S1_BASE_1008 = [10.3, 21.8, 29.0];

  function updateS1(t) {
    var u = t - 10;
    var inA = smooth(u, 0.15, 0.55);
    var inB = smooth(u, 0.35, 0.75);
    s1CardA.style.opacity = inA.toFixed(3);
    s1CardA.style.transform = 'translateY(' + ((1 - inA) * 24).toFixed(2) + 'px)';
    s1CardB.style.opacity = inB.toFixed(3);
    s1CardB.style.transform = 'translateY(' + ((1 - inB) * 24).toFixed(2) + 'px)';

    if (u >= 0.52) {
      var local = u - 0.52;
      var cycle = Math.min(2, Math.floor(local / 6));
      var l = local - cycle * 6;
      var tA = S1_BASE_1007[cycle] + l;
      var tB = S1_BASE_1008[cycle] + l;
      drive('1007', tA);
      place('1007', 66, 206, 860 / 1920);
      drive('1008', tB);
      place('1008', 994, 206, 860 / 1920);
      setText(s1TimeA, fmtTime2(tA) + ' s');
      setText(s1TimeB, fmtTime2(tB) + ' s');
    } else {
      hideBoth();
    }

    var specOp = smooth(u, 15.3, 15.9);
    s1Spec.style.opacity = specOp.toFixed(3);
    s1Spec.style.transform = 'translateY(' + ((1 - specOp) * 12).toFixed(2) + 'px)';
  }

  // ================= S2 · repository =================
  var s2Note = $('s2Note');
  var S2_FLOW_TIMES = [11.0, 12.4, 13.8, 15.2, 16.6];

  function updateS2(t) {
    hideBoth();
    var u = t - 28;
    for (var i = 0; i < treeLines.length; i++) {
      var el = treeLines[i];
      var appear = 0.45 + i * 0.145;
      var op = smooth(u, appear, appear + 0.26);
      el.style.opacity = op.toFixed(3);
      el.style.transform = 'translateX(' + ((1 - op) * -8).toFixed(2) + 'px)';
      var hot = el.getAttribute('data-common') === '1' && u >= 9.3;
      el.classList.toggle('hot', hot);
    }
    for (var j = 0; j < flowEls.length; j++) {
      var f = flowEls[j];
      var fo = smooth(u, S2_FLOW_TIMES[j], S2_FLOW_TIMES[j] + 0.35);
      f.style.opacity = fo.toFixed(3);
      f.style.transform = 'translateY(' + ((1 - fo) * 14).toFixed(2) + 'px)';
    }
    s2Note.classList.toggle('on', u >= 17.4);
  }

  // ================= S3 · deterministic timeline =================
  var s3File = $('s3File');
  var s3Summary = $('s3Summary');
  var s3Badge = $('s3Badge');
  var s3Time = $('s3Time');
  var s3FootLeft = $('s3FootLeft');
  var s3FootRight = $('s3FootRight');
  var s3StepsTimeline = $('s3StepsTimeline');
  var s3StepsZoom = $('s3StepsZoom');
  var s3StepElsA = s3StepsTimeline.querySelectorAll('.call-step');
  var s3StepElsB = s3StepsZoom.querySelectorAll('.call-step');
  var s3CountA = $('s3CountA');
  var s3CountB = $('s3CountB');
  var s3CountC = $('s3CountC');
  var lastS3Badge = { badge: '', time: '', left: '', right: '', file: '' };

  function setStepActive(list, idx) {
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('on', i === idx);
  }

  function updateS3(t) {
    var u = t - 48;
    var sumOp = smooth(u, 25.0, 25.35);
    s3Summary.style.opacity = sumOp.toFixed(3);

    if (u < 16.2) {
      hideFilm('1007');
      showLayer('s3Layer1008', true);
      showLayer('s3Layer1007', false);
      setText(s3File, 'src/1008/film.js');
      s3StepsTimeline.style.display = 'grid';
      s3StepsZoom.style.display = 'none';

      var ft = 22.0 + clamp((u - 1.4) / (15.0 - 1.4), 0, 1) * 6.9;
      if (u >= 0.25) {
        drive('1008', ft);
        place('1008', 1142, 386, 700 / 1920);
      } else {
        hideFilm('1008');
      }

      if (lastS3Badge.badge !== '1008') {
        lastS3Badge.badge = '1008';
        s3Badge.textContent = '#1008 · 实时成片对照';
        s3FootLeft.innerHTML = 'FPS 30 · DURATION 40';
        s3FootRight.innerHTML = 'frames: <b>1200</b> · <b>renderAt(i / FPS)</b>';
      }
      setText(s3Time, 't = ' + fmtTime2(ft) + ' s');

      var acts = [];
      if (u >= 0.5 && u < 3.6) acts = [4, 5, 229, 230];
      else if (u >= 3.6 && u < 6.8) acts = [298, 300, 301];
      else if (u >= 6.8 && u < 10.2) acts = [304, 305, 306, 317, 318, 347, 349];
      else if (u >= 10.2 && u < 12.8) acts = [414];
      else if (u >= 12.8) acts = [232, 579, 580];
      setCodeActive(V.s3_1008, acts);

      var thresholds = [0.5, 3.6, 6.8, 10.2, 12.8];
      var stepIdx = -1;
      for (var i = 0; i < thresholds.length; i++) if (u >= thresholds[i]) stepIdx = i;
      setStepActive(s3StepElsA, stepIdx);
    } else if (u < 25.0) {
      hideFilm('1008');
      showLayer('s3Layer1008', false);
      showLayer('s3Layer1007', true);
      setText(s3File, 'src/1007/film.js');
      s3StepsTimeline.style.display = 'none';
      s3StepsZoom.style.display = 'grid';

      var ft7 = 4.5 + clamp((u - 16.2) / (24.0 - 16.2), 0, 1) * 2.2;
      drive('1007', ft7);
      place('1007', 1142, 386, 700 / 1920);

      if (lastS3Badge.badge !== '1007') {
        lastS3Badge.badge = '1007';
        s3Badge.textContent = '#1007 · renderWorldZoom 对照';
        s3FootLeft.innerHTML = 'FPS 30 · DURATION 46';
        s3FootRight.innerHTML = 'frames: <b>1380</b> · <b>renderAt(i / FPS)</b>';
      }
      setText(s3Time, 't = ' + fmtTime2(ft7) + ' s');

      var acts7 = [];
      var w = u - 16.2;
      if (w < 2.4) acts7 = [168, 169, 170, 204, 205, 206, 218, 219];
      else if (w < 4.8) acts7 = [221, 222, 223, 285, 286, 289, 290, 291, 292];
      else if (w < 7.2) acts7 = [111, 112, 113, 4, 5];
      else acts7 = [112, 291, 292];
      setCodeActive(V.s3_1007, acts7);

      var th7 = [0.25, 2.4, 4.8, 7.2];
      var idx7 = -1;
      for (var k = 0; k < th7.length; k++) if (w >= th7[k]) idx7 = k;
      setStepActive(s3StepElsB, idx7);
    } else {
      hideBoth();
      showLayer('s3Layer1008', false);
      showLayer('s3Layer1007', true);
      var p = easeOutCubic(clamp((u - 25.25) / 1.85, 0, 1));
      setText(s3CountA, String(Math.floor(1380 * p)));
      setText(s3CountB, String(Math.floor(1200 * p)));
      setText(s3CountC, String(Math.floor(2580 * p)));
    }
    if (u < 25.0) {
      setText(s3CountA, '0');
      setText(s3CountB, '0');
      setText(s3CountC, '0');
    }
  }

  // ================= S4 · visual tricks =================
  var s4A = $('s4A');
  var s4B = $('s4B');
  var s4AZoomLabel = $('s4AZoomLabel');
  var s4ATime = $('s4ATime');
  var s4APlayhead = $('s4APlayhead');
  var s4WorldDiagram = $('s4WorldDiagram');
  var s4BPhase = $('s4BPhase');
  var s4BPhaseBadge = $('s4BPhaseBadge');
  var s4BTime = $('s4BTime');
  var s4Fold = $('s4Fold');
  var s4BFrameFold = $('s4BFrameFold');
  var s4FoldBar = $('s4FoldBar');
  var s4SpamDemo = $('s4SpamDemo');
  var s4HudPanel = $('s4HudPanel');
  var s4HudReplies = $('s4HudReplies');
  var s4HudFloors = $('s4HudFloors');
  var s4HudLive = $('s4HudLive');
  var s4BPlayhead = $('s4BPlayhead');
  var s4BSubTime = $('s4BSubTime');
  var s4BNote = $('s4BNote');
  var spamScrollMax = 0;
  s4SpamDemo.textContent = new Array(90).join('你骗我') + '……';

  function zoomInfoAt(tf) {
    if (tf >= 20.03 && tf < 20.75) return ZOOM_INTERVALS[3];
    for (var i = 0; i < ZOOM_INTERVALS.length; i++) {
      var z = ZOOM_INTERVALS[i];
      if (i === 3) continue;
      if (i === 5) continue;
      if (tf >= z.a && tf < z.b) return z;
    }
    if (tf >= 24.9 && tf < 26.05) return ZOOM_INTERVALS[5];
    return null;
  }

  function updateS4(t) {
    var u = t - 78;
    if (u < 15) {
      s4A.style.opacity = '1';
      s4B.style.opacity = '0';
      hideFilm('1008');
      var ft = 4.3 + clamp(u, 0, 14.9);
      if (u >= 0.24) {
        drive('1007', ft);
        place('1007', 75, 141, 0.5);
      } else {
        hideFilm('1007');
      }
      var z = zoomInfoAt(ft);
      setText(s4AZoomLabel, z ? (z.n + ' ' + z.s.toFixed(2) + '×') : '全屏 1.00×');
      setText(s4ATime, fmtTime2(ft) + ' s');
      for (var i = 0; i < s4aPins.length; i++) {
        var pin = s4aPins[i];
        pin.el.classList.toggle('on', !!z && z.n === pin.z.n);
      }
      for (var j = 0; j < s4aCaps.length; j++) {
        var cap = s4aCaps[j];
        cap.el.classList.toggle('on', ft >= cap.s.in && ft < cap.s.out);
      }
      s4APlayhead.style.left = (ft / 46 * 100).toFixed(3) + '%';
      var sc = z && !z.full ? z.s : 1;
      var wscale = 1 + (sc - 1) * 0.13;
      s4WorldDiagram.style.transform = 'scale(' + wscale.toFixed(3) + ')';
    } else {
      s4A.style.opacity = '0';
      s4B.style.opacity = '1';
      hideFilm('1007');
      var w = clamp(u - 15, 0, 15);
      var ft8 = 21.7 + w;
      if (w < 14.74) {
        drive('1008', ft8);
        place('1008', 75, 141, 0.5);
      } else {
        hideFilm('1008');
      }

      var spamU = clamp((ft8 - 22.0) / (29.0 - 22.0), 0, 1);
      var spamCount = Math.floor(500 * spamU * spamU);
      var fold = ft8 >= 21.7 ? Math.max(1, Math.min(500, spamCount)) : 1;
      setText(s4Fold, String(fold));
      setText(s4BFrameFold, String(fold));
      s4FoldBar.style.width = ((fold - 1) / 499 * 100).toFixed(2) + '%';

      if (ft8 >= 22.0) {
        if (!spamScrollMax) spamScrollMax = Math.max(0, s4SpamDemo.scrollHeight - s4SpamDemo.clientHeight);
        if (spamScrollMax > 0) s4SpamDemo.scrollTop = Math.floor(((ft8 - 22.0) * 95) % spamScrollMax);
      } else {
        s4SpamDemo.scrollTop = 0;
      }

      var spamReplies = ft8 >= 21.8 ? Math.max(1, Math.min(500, spamCount)) : 0;
      var adminOn = ft8 >= 29.05;
      var baseReplies = 0;
      if (ft8 >= 3.4) baseReplies = 1;
      if (ft8 >= 6.8) baseReplies = 2;
      if (ft8 >= 10.23) baseReplies = 3;
      if (ft8 >= 13.23) baseReplies = 4;
      if (ft8 >= 15.18) baseReplies = 5;
      if (ft8 >= 18.63) baseReplies = 6;
      var replyCount = baseReplies + spamReplies + (adminOn ? 1 : 0);
      var totalFloors = replyCount + 1;
      var currentFloor = 2;
      if (ft8 >= 6.8) currentFloor = 3;
      if (ft8 >= 10.23) currentFloor = 4;
      if (ft8 >= 13.23) currentFloor = 5;
      if (ft8 >= 15.18) currentFloor = 6;
      if (ft8 >= 18.63) currentFloor = 7;
      if (ft8 >= 21.8) currentFloor = 8;
      if (adminOn) currentFloor = totalFloors;
      setText(s4HudReplies, String(replyCount));
      setText(s4HudFloors, currentFloor + ' / ' + totalFloors);
      var liveStr = ft8 >= 29.3 ? '封禁执行' : (ft8 >= 22.0 && ft8 < 29.0 ? '刷屏中' : '自动刷新');
      setText(s4HudLive, liveStr);
      s4HudPanel.classList.toggle('ban', ft8 >= 29.0);

      var phase = ft8 < 22.0 ? '预热' : (ft8 < 29.0 ? '刷屏中' : (ft8 < 29.3 ? '冻结' : (ft8 < 29.6 ? '封禁弹入' : (ft8 < 35.0 ? '封禁执行' : '刷新回列表'))));
      setText(s4BPhase, phase);
      setText(s4BTime, fmtTime2(ft8) + ' s');
      setText(s4BSubTime, fmtTime2(ft8) + ' s');
      s4BPlayhead.style.left = (clamp((ft8 - 21.7) / 15.0, 0, 1) * 100).toFixed(3) + '%';
      s4BNote.innerHTML = '展开 <b>' + fold + '</b> 个楼 · 单个 <b>.spam-box</b>';
    }
  }

  // ================= S5 · synthesized audio =================
  var s5CodeFile = $('s5CodeFile');
  var s5Term1008 = $('s5Term1008');
  var s5Term1007 = $('s5Term1007');
  var s5WaveId = $('s5WaveId');
  var s5WaveTitle = $('s5WaveTitle');
  var s5WaveMeta = $('s5WaveMeta');
  var s5BarsMain1008 = $('s5BarsMain1008');
  var s5BarsMain1007 = $('s5BarsMain1007');
  var s5MarksMain1008 = $('s5MarksMain1008');
  var s5MarksMain1007 = $('s5MarksMain1007');
  var s5PlayMain1008 = $('s5PlayMain1008');
  var s5PlayMain1007 = $('s5PlayMain1007');
  var s5DeadCallout = $('s5DeadCallout');
  var s5ZoomArea = document.querySelector('.s5-zoom .wave-area');
  var s5ZoomPlay = document.createElement('div');
  s5ZoomPlay.className = 'wave-playhead';
  s5ZoomPlay.id = 's5PlayZoom';
  s5ZoomPlay.style.opacity = '0';
  s5ZoomArea.appendChild(s5ZoomPlay);

  function updateS5(t) {
    hideBoth();
    var u = t - 108;
    var isB = u >= 13.4;
    showLayer('s5LayerPy', !isB);
    showLayer('s5LayerDsp', isB);
    setText(s5CodeFile, isB ? 'src/common/audio_dsp.py' : 'src/1008/audio.py');

    if (!isB) {
      var acts;
      if (u < 3.4) acts = [11, 13, 14];
      else if (u < 6.2) acts = [20, 35, 36, 37, 38, 39];
      else if (u < 9.6) acts = [40, 41, 42, 43, 44, 49];
      else acts = [210, 244, 272, 305, 306, 307, 308, 348, 349, 367, 435];
      setCodeActive(V.s5_py, acts);
    } else {
      var w = u - 13.4;
      var acts2;
      if (w < 4.0) acts2 = [1, 7, 21, 36, 51, 68, 82];
      else if (w < 8.0) acts2 = [82, 83, 84, 85, 87, 88, 89, 90];
      else if (w < 11.5) acts2 = [92, 93, 94, 95, 96, 98];
      else acts2 = [98];
      setCodeActive(V.s5_dsp, acts2);
    }

    s5Term1008.style.display = isB ? 'none' : 'block';
    s5Term1007.style.display = isB ? 'block' : 'none';
    s5BarsMain1008.style.display = isB ? 'none' : 'flex';
    s5BarsMain1007.style.display = isB ? 'flex' : 'none';
    s5MarksMain1008.style.display = isB ? 'none' : 'block';
    s5MarksMain1007.style.display = isB ? 'block' : 'none';
    s5PlayMain1008.style.display = isB ? 'none' : 'block';
    s5PlayMain1007.style.display = isB ? 'block' : 'none';

    if (!isB) {
      setText(s5WaveId, '#1008');
      setText(s5WaveTitle, '《高价回收》 · 40.0 s');
      setText(s5WaveMeta, '240 envelope buckets · events aligned with film.js');
      var p = clamp((u - 0.7) / (12.6 - 0.7), 0, 1);
      s5PlayMain1008.style.left = (p * 100).toFixed(3) + '%';
    } else {
      setText(s5WaveId, '#1007');
      setText(s5WaveTitle, '《我在雾里》 · 46.0 s');
      setText(s5WaveMeta, '240 envelope buckets · 8 zoom blips · typing · glitch');
      var p7 = clamp((u - 14.0) / (26.5 - 14.0), 0, 1);
      s5PlayMain1007.style.left = (p7 * 100).toFixed(3) + '%';
    }

    var zoomT = 19 + clamp((u - 6.4) / 4.0, 0, 1) * 4;
    s5ZoomPlay.style.left = ((zoomT - 19) / 4 * 100).toFixed(3) + '%';
    s5ZoomPlay.style.opacity = (isB ? 0 : smooth(u, 6.2, 6.5)).toFixed(3);
    var call = smooth(u, 7.3, 7.62) * (1 - smooth(u, 12.9, 13.35));
    s5DeadCallout.style.opacity = call.toFixed(3);
  }

  // ================= S6 · frame rendering =================
  var s6NextFrame = $('s6NextFrame');
  var s6QueueFill = $('s6QueueFill');
  var s6WallCount = $('s6WallCount');
  var s6LanesBox = $('s6Lanes');

  function updateS6(t) {
    hideBoth();
    var u = t - 136;
    var phase = u < 7.2 ? 1 : (u < 14.0 ? 2 : 3);
    showLayer('s6Layer1', phase === 1);
    showLayer('s6Layer2', phase === 2);
    showLayer('s6Layer3', phase === 3);

    if (phase === 1) {
      var a1 = u < 2.6 ? [38, 39, 40] : (u < 4.5 ? [45, 46] : [47, 48, 49, 50]);
      setCodeActive(V.s6_1, a1);
    } else if (phase === 2) {
      var w2 = u - 7.2;
      var a2 = w2 < 2.3 ? [111, 112, 113, 118, 119, 120] : [123, 124, 125, 126, 127, 128, 129, 130];
      setCodeActive(V.s6_2, a2);
    } else {
      var w3 = u - 14.0;
      var a3;
      if (w3 < 2.2) a3 = [157, 158, 162, 163, 164];
      else if (w3 < 4.8) a3 = [168, 170, 171];
      else if (w3 < 8.2) a3 = [173, 174, 175, 176, 177, 179];
      else a3 = [202, 203];
      setCodeActive(V.s6_3, a3);
    }

    var p = clamp((u - 2.5) / 20.0, 0, 1);
    var base = Math.floor(p * 1200);
    for (var i = 0; i < s6LogLines.length; i++) {
      s6LogLines[i].el.classList.toggle('on', u >= s6LogLines[i].at);
    }
    setText(s6NextFrame, pad5(Math.min(1200, base)));
    s6QueueFill.style.width = (p * 100).toFixed(2) + '%';

    for (var k = 0; k < laneRefs.length; k++) {
      var lane = laneRefs[k];
      var lf = Math.min(1199, Math.max(0, base - (5 - k) * 3));
      if (lane.lastFrame !== lf) {
        lane.lastFrame = lf;
        lane.label.textContent = '#' + pad5(lf);
        var ti = Math.round(lf / 1199 * 31);
        var src = thumbSrc(ti);
        if (lane.lastSrc !== src) {
          lane.lastSrc = src;
          lane.img.src = src;
        }
      }
      lane.bar.style.width = (((lf + 1) / 1200) * 100).toFixed(2) + '%';
      var active = u > 2.55 && p < 0.9995;
      if (lane.lastActive !== active) {
        lane.lastActive = active;
        lane.el.classList.toggle('active', active);
      }
    }

    var lit = 0;
    for (var w = 0; w < wallTiles.length; w++) {
      var on = p >= (w + 0.55) / 32;
      if (on) lit++;
      wallTiles[w].classList.toggle('on', on);
    }
    setText(s6WallCount, lit + ' / 32 采样帧 · ' + Math.min(1200, base) + ' PNG · 1920×1080');
  }

  // ================= S7 · encode + covers =================
  var s7EncFill = $('s7EncFill');
  var s7EncFrame = $('s7EncFrame');
  var s7EncPct = $('s7EncPct');
  var s7Res1008 = $('s7Res1008');
  var s7Res1007 = $('s7Res1007');
  var s7Cover = $('s7Cover');
  var s7Cv1008 = $('s7Cv1008');
  var s7Cv1007 = $('s7Cv1007');
  var s7OutLines = document.querySelectorAll('#s7Out .tl');
  var s7Specs = document.querySelectorAll('.res-spec');

  function pad4(n) {
    var s = String(Math.max(0, Math.floor(n)));
    while (s.length < 4) s = '0' + s;
    return s;
  }

  function updateS7(t) {
    hideBoth();
    var u = t - 164;
    var p = clamp((u - 0.7) / (5.1 - 0.7), 0, 1);
    var frames = Math.round(p * 1200);
    s7EncFill.style.width = (p * 100).toFixed(2) + '%';
    setText(s7EncFrame, pad4(frames));
    setText(s7EncPct, Math.round(p * 100) + '%');

    for (var i = 0; i < s7OutLines.length; i++) {
      s7OutLines[i].classList.toggle('on', u >= parseFloat(s7OutLines[i].getAttribute('data-in')));
    }
    for (var j = 0; j < s7Specs.length; j++) {
      s7Specs[j].classList.toggle('on', u >= parseFloat(s7Specs[j].getAttribute('data-in')));
    }
    s7Res1008.classList.toggle('on', u >= 5.45);
    s7Res1008.classList.toggle('active', u >= 5.45 && u < 8.15);
    s7Res1007.classList.toggle('on', u >= 8.2);
    s7Res1007.classList.toggle('active', u >= 8.2 && u < 11.2);

    var cv = smooth(u, 11.4, 12.1);
    s7Cover.style.opacity = cv.toFixed(3);
    s7Cover.style.transform = 'translateY(' + ((1 - cv) * 16).toFixed(2) + 'px)';
    s7Cv1008.classList.toggle('on', u >= 11.8);
    s7Cv1007.classList.toggle('on', u >= 12.5);
  }

  // ================= S8 · one command + ending =================
  var s8Build = $('s8Build');
  var s8Gallery = $('s8Gallery');
  var s8Ending = $('s8Ending');
  var s8Typed = $('s8Typed');
  var s8Done = $('s8Done');
  var s8EndText = $('s8EndingText');
  var s8EndSub = $('s8EndSub');
  var s8AudioBars = Array.prototype.slice.call($('s8AudioBars').children);
  var s8MiniImgs = Array.prototype.slice.call($('s8MiniFrames').children);
  var s8Mp4Img = $('s8Mp4Img');
  var s8Cursor = s8Build.querySelector('.block-cursor');
  var s8EndCursor = s8Ending.querySelector('.cursor-block');
  var s8Tiles = [$('s8TileAudio'), $('s8TileFrames'), $('s8TileMp4'), $('s8TileCover')];
  var s8Pipes = [$('s8Pipe1'), $('s8Pipe2'), $('s8Pipe3'), $('s8Pipe4')];
  var s8Arrows = [$('s8Arrow1'), $('s8Arrow2'), $('s8Arrow3')];
  var S8_STEPS = [
    { a: 1.35, b: 2.8, el: $('s8Step1'), st: $('s8St1'), bar: $('s8Bar1') },
    { a: 2.9, b: 4.8, el: $('s8Step2'), st: $('s8St2'), bar: $('s8Bar2') },
    { a: 4.9, b: 6.7, el: $('s8Step3'), st: $('s8St3'), bar: $('s8Bar3') },
    { a: 6.8, b: 8.2, el: $('s8Step4'), st: $('s8St4'), bar: $('s8Bar4') }
  ];
  var s8LastMp4Idx = -1;

  function updateS8(t) {
    hideBoth();
    var u = t - 184;
    var buildOp = smooth(u, 0, 0.22) * (1 - smooth(u, 9.08, 9.32));
    s8Build.style.opacity = buildOp.toFixed(3);
    s8Build.style.visibility = u < 9.35 ? 'visible' : 'hidden';

    var cmd = 'bash src/1008/render.sh --workers=6';
    var n = Math.floor(clamp((u - 0.25) / 1.0, 0, 1) * cmd.length);
    setText(s8Typed, cmd.slice(0, n));
    s8Cursor.style.opacity = (Math.floor(t * 2.4) % 2 === 0) ? '1' : '0.14';

    for (var i = 0; i < S8_STEPS.length; i++) {
      var st = S8_STEPS[i];
      if (!st._last || st._last.on !== (u >= st.a)) {
        st._last = st._last || {};
        st._last.on = u >= st.a;
        st.el.classList.toggle('on', u >= st.a);
      }
      var pr = clamp((u - st.a) / (st.b - st.a), 0, 1);
      st.bar.style.width = (pr * 100).toFixed(1) + '%';
      var done = u >= st.b;
      var status = done ? '✓ done' : '…';
      if (st._last.status !== status) {
        st._last.status = status;
        st.st.textContent = status;
        st.st.classList.toggle('done', done);
      }
    }
    s8Done.classList.toggle('on', u >= 8.3);

    s8Tiles[0].classList.toggle('on', u >= 1.55);
    s8Tiles[1].classList.toggle('on', u >= 3.05);
    s8Tiles[2].classList.toggle('on', u >= 5.05);
    s8Tiles[3].classList.toggle('on', u >= 6.95);
    for (var q = 0; q < 4; q++) s8Pipes[q].classList.toggle('on', u >= S8_STEPS[q].a);
    for (var a = 0; a < 3; a++) s8Arrows[a].classList.toggle('on', u >= S8_STEPS[a].b);

    var pA = clamp((u - 1.35) / (2.8 - 1.35), 0, 1);
    for (var b = 0; b < s8AudioBars.length; b++) {
      s8AudioBars[b].style.opacity = (b / s8AudioBars.length) <= pA ? '1' : '0.28';
    }
    var pF = clamp((u - 2.9) / (4.8 - 2.9), 0, 1);
    for (var m = 0; m < s8MiniImgs.length; m++) {
      s8MiniImgs[m].style.opacity = ((m + 0.5) / s8MiniImgs.length) <= pF ? '1' : '0.28';
    }
    if (u >= 4.9) {
      var ft = (u - 4.9) * 1.9;
      var mi = Math.round((ft % 40) / 40 * 31);
      if (mi !== s8LastMp4Idx) {
        s8LastMp4Idx = mi;
        s8Mp4Img.src = thumbSrc(mi);
      }
    }

    var gOp = smooth(u, 9.2, 9.55) * (1 - smooth(u, 12.45, 12.7));
    s8Gallery.style.opacity = gOp.toFixed(3);
    s8Gallery.style.visibility = (u >= 9.15 && u < 12.75) ? 'visible' : 'hidden';
    var g1 = smooth(u, 9.35, 9.75);
    var g2 = smooth(u, 10.0, 10.4);
    var c1 = $('gcard1007');
    var c2 = $('gcard1008');
    c1.style.opacity = g1.toFixed(3);
    c1.style.transform = 'translateY(' + ((1 - g1) * 26).toFixed(2) + 'px)';
    c2.style.opacity = g2.toFixed(3);
    c2.style.transform = 'translateY(' + ((1 - g2) * 26).toFixed(2) + 'px)';

    var eOp = smooth(u, 12.55, 12.85);
    s8Ending.style.opacity = eOp.toFixed(3);
    var endStr = '代码写好了，电影就自己拍完了。';
    var en = Math.floor(clamp((u - 12.9) / 1.55, 0, 1) * endStr.length);
    setText(s8EndText, endStr.slice(0, en));
    s8EndCursor.style.opacity = (Math.floor(t / 0.45) % 2 === 0) ? '1' : '0.12';
    s8EndSub.style.opacity = smooth(u, 14.75, 15.05).toFixed(3);
  }

  // ================= master timeline =================
  var blackoutEl = $('blackout');
  var lastActiveScene = '';

  function renderAt(t) {
    t = clamp(Number(t) || 0, 0, DURATION);

    updateScenes(t);

    var active = null;
    for (var i = 0; i < SCENES.length; i++) {
      var sc = SCENES[i];
      if (t >= sc.a && t < sc.b) { active = sc.id; break; }
    }
    if (active === 's0') updateS0(t);
    else if (active === 's1') updateS1(t);
    else if (active === 's2') updateS2(t);
    else if (active === 's3') updateS3(t);
    else if (active === 's4') updateS4(t);
    else if (active === 's5') updateS5(t);
    else if (active === 's6') updateS6(t);
    else if (active === 's7') updateS7(t);
    else if (active === 's8') updateS8(t);

    // blackout at head and tail
    var boStart = 1 - smooth(t, 0.02, 0.42);
    var boEnd = smooth(t, 199.12, 199.72);
    var bo = Math.max(boStart, boEnd);
    blackoutEl.style.opacity = bo.toFixed(3);

    updateHud(t);
    updateCaption(t);
  }

  window.renderAt = renderAt;
  renderAt(0);

  function assetsReady() {
    try {
      if (!f1007.contentWindow || f1007.contentWindow.filmReady !== true) return false;
      if (!f1008.contentWindow || f1008.contentWindow.filmReady !== true) return false;
      if (typeof f1007.contentWindow.renderAt !== 'function') return false;
      if (typeof f1008.contentWindow.renderAt !== 'function') return false;
    } catch (err) {
      return false;
    }
    if (document.fonts && document.fonts.status !== 'loaded') return false;
    var imgs = document.images;
    for (var i = 0; i < imgs.length; i++) {
      if (!imgs[i].complete || imgs[i].naturalWidth === 0) return false;
    }
    return true;
  }

  function bootWhenReady() {
    var tries = 0;
    function poll() {
      if (assetsReady()) {
        lastT['1007'] = null;
        lastT['1008'] = null;
        renderAt(0);
        window.filmReady = true;
        return;
      }
      if (tries++ < 800) setTimeout(poll, 40);
      else window.filmReady = true;
    }
    poll();
  }

  if (document.readyState === 'complete') bootWhenReady();
  else window.addEventListener('load', bootWhenReady);
})();
