(function () {
  'use strict';

  var FPS = 30;
  var DURATION = 45;

  var T = {
    introEnd: 1.0,
    threadIn: 7.15,
    scrollRepliesStart: 9.8,
    scrollRepliesEnd: 12.4,
    scrollFormStart: 12.9,
    scrollFormEnd: 14.35,
    focusClick: 14.9,
    typeStart: 15.15,
    submitClick: 19.85,
    viewerReplyIn: 20.03,
    viewerScrollEnd: 20.6,
    clockFlip: 23.3,
    notify: 23.42,
    lordReplyIn: 23.6,
    scrollLordEnd: 24.35,
    glitchOutStart: 30.6,
    cut: 31.2,
    fadeOutStart: 40.8,
    fadeOutEnd: 43.2
  };

  // 全屏缩放时段（放大中心 = 目标文字中心）
  var ZOOM_T = {
    z1In: 4.3,
    z1Full: 5.0,
    z1OutStart: 6.35,
    z1OutEnd: 6.95,
    z2In: 7.4,
    z2Full: 8.05,
    z2OutStart: 8.7,
    z2OutEnd: 9.2,
    z3In: 14.9,
    z3Full: 15.55,
    z3OutStart: 22.0,
    z3OutEnd: 22.6,
    z4Start: 20.03,
    z4End: 20.75,
    z5In: 22.7,
    z5Full: 23.28,
    z5OutStart: 23.9,
    z5OutEnd: 24.5,
    z6In: 24.55,
    z6Full: 25.15,
    z7MorphStart: 25.05,
    z7MorphEnd: 25.75,
    z67End: 31.2,
    z8In: 33.0,
    z8Full: 33.55,
    z8OutStart: 36.65,
    z8OutEnd: 37.2
  };

  var TYPED_TEXT = '这帖子写的啥啊，全是乱码？';
  var TYPE_INTERVALS = [0.3, 0.24, 0.22, 0.26, 0.2, 0.24, 0.22, 0.42, 0.24, 0.2, 0.26, 0.26, 0.24];
  var typeTimes = [];
  (function () {
    var acc = T.typeStart;
    for (var i = 0; i < TYPED_TEXT.length; i++) {
      typeTimes.push(acc);
      acc += TYPE_INTERVALS[i] || 0.22;
    }
  })();

  var clicks = [
    { t: 6.6 },
    { t: T.focusClick },
    { t: T.submitClick }
  ];

  var SUBTITLES = [
    { in: 1.0, out: 4.0, speaker: '', text: '凌晨 00:12，深夜论坛。' },
    { in: 20.4, out: 22.7, speaker: '访客', text: '「这帖子写的啥啊，全是乱码？」' },
    { in: 25.2, out: 30.4, speaker: '楼主', text: '「这帖子我啥时候发的，怎么全是乱码，删了」' },
    { in: 33.0, out: 37.2, speaker: '', text: '第 1007 号帖子，消失了。' }
  ];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function smooth(t, a, b) {
    if (b === a) return t >= b ? 1 : 0;
    return clamp((t - a) / (b - a), 0, 1);
  }

  function easeInOut(u) {
    u = clamp(u, 0, 1);
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }

  function easeOut(u) {
    u = clamp(u, 0, 1);
    return 1 - Math.pow(1 - u, 3);
  }

  function easeInOutSine(u) {
    u = clamp(u, 0, 1);
    return 0.5 - 0.5 * Math.cos(Math.PI * u);
  }

  function frac(x) {
    return x - Math.floor(x);
  }

  function rand(seed) {
    return frac(Math.sin(seed * 12.9898 + 78.233) * 43758.5453);
  }

  function lerp(a, b, u) {
    return a + (b - a) * u;
  }

  function lerpPt(a, b, u) {
    return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
  }

  // ===== DOM refs =====
  var $ = function (id) { return document.getElementById(id); };
  var world = $('world');
  var viewport = $('viewport');
  var browserWindow = $('browserWindow');
  var indexScene = $('indexScene');
  var threadScene = $('threadScene');
  var threadScroller = $('threadScroller');
  var urlText = $('urlText');
  var taskClock = $('taskClock');
  var post1007 = $('post1007');
  var post1007Slot = $('post1007Slot');
  var threadTitle = $('threadTitle');
  var postGarbledLine = $('postGarbledLine');
  var repliesSection = $('repliesSection');
  var repliesHeading = $('repliesHeading');
  var filmReplyCount = $('filmReplyCount');
  var filmFloorCount = $('filmFloorCount');
  var viewerReply = $('viewerReply');
  var viewerReplyText = $('viewerReplyText');
  var lordReply = $('lordReply');
  var replyBox = $('replyBox');
  var fakeTextarea = $('fakeTextarea');
  var typedMeasure = $('typedMeasure');
  var typedText = $('typedText');
  var typingCaret = $('typingCaret');
  var replySubmit = $('replySubmit');
  var filmReplyStatus = $('filmReplyStatus');
  var toast = $('toast');
  var glitchBars = $('glitchBars');
  var flash = $('flash');
  var cursorEl = $('cursor');
  var clickRipple = $('clickRipple');
  var blackout = $('blackout');
  var subtitle = $('subtitle');
  var subtitleSpeaker = $('subtitleSpeaker');
  var subtitleText = $('subtitleText');

  viewerReplyText.textContent = TYPED_TEXT;

  function rectOf(el) {
    return el.getBoundingClientRect();
  }

  function textRectOf(el) {
    if (el) {
      var range = document.createRange();
      range.selectNodeContents(el);
      var r = range.getBoundingClientRect();
      if (r.width > 0.01 && r.height > 0.01) return r;
    }
    return rectOf(el);
  }

  function centerOfRect(r) {
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function unionRect(a, b) {
    var left = Math.min(a.left, b.left);
    var top = Math.min(a.top, b.top);
    var right = Math.max(a.right, b.right);
    var bottom = Math.max(a.bottom, b.bottom);
    return { left: left, top: top, width: right - left, height: bottom - top };
  }

  function pointIn(el, fx, fy) {
    var r = rectOf(el);
    return {
      x: r.left + r.width * fx,
      y: r.top + r.height * fy
    };
  }

  function contentTop(el) {
    var scrollerRect = rectOf(threadScroller);
    var r = rectOf(el);
    return r.top - scrollerRect.top;
  }

  // ===== 全屏缩放（屏幕放大） =====
  function renderWorldZoom(t, glitch, frameSeed) {
    var scale = 1;
    var fx = 960, fy = 540;
    var shakeX = 0, shakeY = 0;

    function envInOut(t, inA, inB, outA, outB) {
      return Math.min(
        easeInOutSine(smooth(t, inA, inB)),
        1 - easeInOutSine(smooth(t, outA, outB))
      );
    }

    if (t >= ZOOM_T.z1In && t < ZOOM_T.z1OutEnd) {
      // ① 列表 #1007 标题
      var r1 = textRectOf(post1007.querySelector('.post-title'));
      var c1 = centerOfRect(r1);
      var e1 = envInOut(t, ZOOM_T.z1In, ZOOM_T.z1Full, ZOOM_T.z1OutStart, ZOOM_T.z1OutEnd);
      scale = 1 + (2.6 - 1) * e1;
      fx = c1.x;
      fy = c1.y;
    } else if (t >= ZOOM_T.z2In && t < ZOOM_T.z2OutEnd) {
      // ② 帖子标题 + 乱码正文
      var r2 = unionRect(textRectOf(threadTitle), textRectOf(postGarbledLine));
      var c2 = centerOfRect(r2);
      var e2 = envInOut(t, ZOOM_T.z2In, ZOOM_T.z2Full, ZOOM_T.z2OutStart, ZOOM_T.z2OutEnd);
      scale = 1 + (1.85 - 1) * e2;
      fx = c2.x;
      fy = c2.y;
      if (glitch > 0.01) {
        scale += (rand(frameSeed * 8.3) - 0.5) * 0.035 * glitch * e2;
        shakeX = (rand(frameSeed * 9.7) - 0.5) * 10 * glitch;
        shakeY = (rand(frameSeed * 4.3) - 0.5) * 4 * glitch;
      }
    } else if (t >= ZOOM_T.z3In && t < ZOOM_T.z3OutEnd) {
      // ③ 输入框文字 → ④ 楼层 6 回复文字
      var e3 = envInOut(t, ZOOM_T.z3In, ZOOM_T.z3Full, ZOOM_T.z3OutStart, ZOOM_T.z3OutEnd);
      var rIn = textRectOf(typedMeasure);
      var cIn = centerOfRect(rIn);
      fx = cIn.x;
      fy = cIn.y;
      var targetScale = 2.4;
      if (t >= T.viewerReplyIn) {
        var rV = textRectOf(viewerReplyText);
        var cV = centerOfRect(rV);
        var u4 = easeInOutSine(smooth(t, ZOOM_T.z4Start, ZOOM_T.z4End));
        fx = lerp(cIn.x, cV.x, u4);
        fy = lerp(cIn.y, cV.y, u4);
        targetScale = lerp(2.4, 2.2, u4);
      }
      scale = 1 + (targetScale - 1) * e3;
    } else if (t >= ZOOM_T.z5In && t < ZOOM_T.z5OutEnd) {
      // ⑤ 任务栏时钟
      var r5 = textRectOf(taskClock);
      var c5 = centerOfRect(r5);
      var e5 = envInOut(t, ZOOM_T.z5In, ZOOM_T.z5Full, ZOOM_T.z5OutStart, ZOOM_T.z5OutEnd);
      scale = 1 + (2.7 - 1) * e5;
      fx = c5.x;
      fy = c5.y;
    } else if (t >= ZOOM_T.z6In && t < ZOOM_T.z67End) {
      // ⑥ 通知条 → ⑦ 楼主回复
      var e6 = easeInOutSine(smooth(t, ZOOM_T.z6In, ZOOM_T.z6Full));
      var rT = textRectOf(toast);
      var cT = centerOfRect(rT);
      fx = cT.x;
      fy = cT.y;
      if (t >= ZOOM_T.z7MorphStart) {
        var rL = textRectOf(lordReply.querySelector('.floor-body p'));
        var cL = centerOfRect(rL);
        var u7 = easeInOutSine(smooth(t, ZOOM_T.z7MorphStart, ZOOM_T.z7MorphEnd));
        fx = lerp(cT.x, cL.x, u7);
        fy = lerp(cT.y, cL.y, u7);
      }
      scale = 1 + (2.5 - 1) * e6;
      if (glitch > 0.01) {
        scale += (rand(frameSeed * 8.3) - 0.5) * 0.055 * glitch * e6;
        shakeX = (rand(frameSeed * 9.7) - 0.5) * 22 * glitch;
        shakeY = (rand(frameSeed * 4.3) - 0.5) * 10 * glitch;
      }
    } else if (t >= ZOOM_T.z8In && t < ZOOM_T.z8OutEnd) {
      // ⑧ 消失的 #1007 空槽
      var r8 = textRectOf(post1007Slot.querySelector('.post-title'));
      var c8 = centerOfRect(r8);
      var e8 = envInOut(t, ZOOM_T.z8In, ZOOM_T.z8Full, ZOOM_T.z8OutStart, ZOOM_T.z8OutEnd);
      scale = 1 + (2.3 - 1) * e8;
      fx = c8.x;
      fy = c8.y;
    }

    if (Math.abs(scale - 1) < 0.0005) {
      world.style.transform = 'none';
      return;
    }
    var tx = fx * (1 - scale) + shakeX;
    var ty = fy * (1 - scale) + shakeY;
    world.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) scale(' +
      scale.toFixed(4) + ')';
  }
  // ===== Subtitles =====
  function renderSubtitle(t) {
    var active = null;
    for (var i = 0; i < SUBTITLES.length; i++) {
      if (t >= SUBTITLES[i].in && t < SUBTITLES[i].out) {
        active = SUBTITLES[i];
        break;
      }
    }
    if (!active) {
      subtitle.style.opacity = '0';
      subtitle.style.transform = 'translate(-50%, 8px)';
      return;
    }
    var fin = smooth(t, active.in, active.in + 0.2);
    var fout = 1 - smooth(t, active.out - 0.2, active.out);
    subtitle.style.opacity = String(Math.min(fin, fout));
    subtitle.style.transform = 'translate(-50%,' + (8 * (1 - fin)).toFixed(2) + 'px)';
    subtitleSpeaker.textContent = active.speaker;
    subtitleText.textContent = active.text;
  }

  // ===== Timeline render =====
  function renderAt(seconds) {
    var t = seconds;

    // Reset zoom before measuring any element positions in screen space.
    world.style.transform = 'none';

    // --- Intro / end black fades ---
    var introBlack = 1 - smooth(t, 0, 0.9);
    var outroBlack = smooth(t, T.fadeOutStart, T.fadeOutEnd);
    blackout.style.opacity = String(Math.max(introBlack, outroBlack));

    // --- Browser window entrance ---
    var winP = easeOut(smooth(t, 0.05, 1.0));
    browserWindow.style.opacity = String(winP);
    browserWindow.style.transform = 'translateY(' + (14 * (1 - winP)).toFixed(2) + 'px) scale(' +
      (0.985 + 0.015 * winP).toFixed(4) + ')';

    // --- Scene visibility & URL ---
    var indexOpacity = 1;
    var threadOpacity = 0;
    if (t < 6.6) {
      indexOpacity = 1;
    } else if (t < T.threadIn) {
      indexOpacity = 1 - smooth(t, 6.6, 6.92);
      threadOpacity = 0;
    } else if (t < T.cut) {
      indexOpacity = 0;
      threadOpacity = smooth(t, T.threadIn, T.threadIn + 0.25);
    } else {
      indexOpacity = 0.35 + 0.65 * smooth(t, T.cut, T.cut + 0.3);
      threadOpacity = 0;
    }
    indexScene.style.opacity = String(indexOpacity);
    threadScene.style.opacity = String(threadOpacity);
    indexScene.style.visibility = indexOpacity > 0.001 ? 'visible' : 'hidden';
    threadScene.style.visibility = threadOpacity > 0.001 ? 'visible' : 'hidden';
    urlText.textContent = (t >= T.threadIn && t < T.cut)
      ? 'https://veryrrd.googology.top/bbs/1007.html'
      : 'https://veryrrd.googology.top/bbs/';
    taskClock.textContent = t >= T.clockFlip ? '00:13' : '00:12';

    // --- Index state ---
    post1007.classList.toggle('hovered', t >= 5.9 && t < 7.0);
    post1007.classList.toggle('deleted', t >= T.cut);
    var slotOn = t >= T.cut;
    post1007Slot.classList.toggle('show', slotOn);
    post1007Slot.style.opacity = slotOn
      ? String(0.55 * smooth(t, T.cut + 0.15, T.cut + 0.95))
      : '0';

    // --- Reply visibility ---
    var viewerVisible = t >= T.viewerReplyIn;
    var lordVisible = t >= T.lordReplyIn;

    if (viewerVisible) {
      viewerReply.style.display = '';
      var vp = smooth(t, T.viewerReplyIn, T.viewerReplyIn + 0.34);
      viewerReply.style.opacity = String(vp);
      viewerReply.style.transform = 'translateY(' + (10 * (1 - vp)).toFixed(2) + 'px)';
    } else {
      viewerReply.style.display = 'none';
    }

    if (lordVisible) {
      lordReply.style.display = '';
      var lp = smooth(t, T.lordReplyIn, T.lordReplyIn + 0.28);
      lordReply.style.opacity = String(lp);
      lordReply.style.transform = 'translateY(' + (12 * (1 - lp)).toFixed(2) + 'px)';
    } else {
      lordReply.style.display = 'none';
    }

    // --- Reply counters ---
    var replyCount = 4 + (viewerVisible ? 1 : 0) + (lordVisible ? 1 : 0);
    repliesHeading.textContent = '回复（' + replyCount + '）';
    filmReplyCount.textContent = replyCount + ' 回复';
    filmFloorCount.textContent = '楼层 1 / ' + (replyCount + 1);

    // --- Input / typing ---
    var focused = t >= T.focusClick && t < T.submitClick;
    var typedCount = 0;
    if (t >= T.typeStart && t < T.submitClick) {
      for (var i = 0; i < typeTimes.length; i++) {
        if (t >= typeTimes[i]) typedCount = i + 1;
      }
    }
    var currentText = t < T.submitClick ? TYPED_TEXT.slice(0, typedCount) : '';
    typedText.textContent = currentText;
    fakeTextarea.classList.toggle('focused', focused);
    fakeTextarea.classList.toggle('empty', currentText.length === 0);
    var caretOn = focused && (Math.floor((t - T.focusClick) * 1.8) % 2 === 0);
    typingCaret.style.opacity = caretOn ? '1' : '0';

    replySubmit.classList.toggle('hot', t >= T.submitClick - 0.45 && t < T.submitClick + 0.2);
    filmReplyStatus.textContent = t >= T.submitClick
      ? '[ 已发表 · 仅保存在本浏览器 ]'
      : '[ 演示模式 · 仅本地保存 ]';

    // --- Toast ---
    var toastIn = smooth(t, T.notify, T.notify + 0.24);
    var toastOut = 1 - smooth(t, 25.9, 26.3);
    var toastOpacity = toastIn * toastOut;
    toast.style.opacity = String(toastOpacity);
    toast.style.transform = 'translateY(' + (-10 * (1 - toastIn)).toFixed(2) + 'px)';

    // --- Scroll ---
    var maxScroll = Math.max(0, threadScroller.offsetHeight - viewport.clientHeight);
    var sReplies = clamp(contentTop(repliesSection) - 74, 0, maxScroll);
    var sForm = clamp(contentTop(replyBox) - 246, 0, maxScroll);
    var sViewer = clamp(contentTop(viewerReply) - 230, 0, maxScroll);
    var sLord = clamp(contentTop(lordReply) - 226, 0, maxScroll);

    var scrollY = 0;
    if (t < T.scrollRepliesStart) {
      scrollY = 0;
    } else if (t < T.scrollRepliesEnd) {
      scrollY = lerp(0, sReplies, easeInOut(smooth(t, T.scrollRepliesStart, T.scrollRepliesEnd)));
    } else if (t < T.scrollFormStart) {
      scrollY = sReplies;
    } else if (t < T.scrollFormEnd) {
      scrollY = lerp(sReplies, sForm, easeInOut(smooth(t, T.scrollFormStart, T.scrollFormEnd)));
    } else if (t < T.viewerReplyIn) {
      scrollY = sForm;
    } else if (t < T.viewerScrollEnd) {
      scrollY = lerp(sForm, sViewer, easeInOut(smooth(t, T.viewerReplyIn, T.viewerScrollEnd)));
    } else if (t < T.lordReplyIn) {
      scrollY = sViewer;
    } else if (t < T.scrollLordEnd) {
      scrollY = lerp(sViewer, sLord, easeInOut(smooth(t, T.lordReplyIn, T.scrollLordEnd)));
    } else {
      scrollY = sLord;
    }
    scrollY = clamp(scrollY, 0, maxScroll);
    threadScroller.style.transform = 'translate3d(0,' + (-scrollY).toFixed(2) + 'px,0)';

    // --- Glitch on thread title / garbled line / bars ---
    var glitch = 0;
    if (t >= 7.55 && t < 8.0) glitch = Math.max(glitch, 0.75);
    if (t >= 8.42 && t < 8.74) glitch = Math.max(glitch, 0.5);
    if (t >= 9.25 && t < 9.44) glitch = Math.max(glitch, 0.28);
    if (t >= 30.0 && t < T.glitchOutStart) glitch = Math.max(glitch, 0.18 + 0.27 * smooth(t, 30.0, 30.6));
    if (t >= T.glitchOutStart && t < T.cut) {
      glitch = Math.max(glitch, 0.55 + 0.45 * smooth(t, T.glitchOutStart, T.cut));
    }

    var frameSeed = Math.round(t * FPS);
    if (glitch > 0.001 && t >= T.threadIn && t < T.cut) {
      var gx = (rand(frameSeed * 1.13) - 0.5) * 12 * glitch;
      var gy = (rand(frameSeed * 2.71) - 0.5) * 4 * glitch;
      var flick = rand(frameSeed * 4.37) > 0.72 ? 1 - 0.5 * glitch : 1;
      threadTitle.style.transform = 'translate(' + gx.toFixed(2) + 'px,' + gy.toFixed(2) + 'px) skewX(' +
        ((rand(frameSeed * 3.11) - 0.5) * 4 * glitch).toFixed(2) + 'deg)';
      threadTitle.style.opacity = flick.toFixed(2);
      threadTitle.style.textShadow = (gx * 0.6).toFixed(1) + 'px 0 rgba(34,211,238,.55), ' +
        (-gx * 0.5).toFixed(1) + 'px 0 rgba(255,60,160,.35)';
      postGarbledLine.style.transform = 'translate(' + ((rand(frameSeed * 5.9) - 0.5) * 5 * glitch).toFixed(2) + 'px,0)';
      postGarbledLine.style.textShadow = (rand(frameSeed * 7.1) > 0.6)
        ? (gx * 0.35).toFixed(1) + 'px 0 rgba(34,211,238,.45)'
        : 'none';

      var bars = glitchBars.children;
      glitchBars.style.opacity = String(clamp(glitch * 1.15, 0, 1));
      for (var b = 0; b < bars.length; b++) {
        var seed = frameSeed * 1.71 + b * 5.3;
        bars[b].style.top = (rand(seed) * 920).toFixed(0) + 'px';
        bars[b].style.height = (2 + rand(seed + 1) * 9).toFixed(1) + 'px';
        bars[b].style.opacity = (0.25 + rand(seed + 2) * 0.6).toFixed(2);
        bars[b].style.background = rand(seed + 3) > 0.6
          ? 'rgba(255,60,160,.20)'
          : 'rgba(34,211,238,.20)';
      }
    } else {
      threadTitle.style.transform = 'none';
      threadTitle.style.opacity = '1';
      threadTitle.style.textShadow = 'none';
      postGarbledLine.style.transform = 'none';
      postGarbledLine.style.textShadow = 'none';
      glitchBars.style.opacity = '0';
      if (t >= T.threadIn && t < T.cut) {
        var sx = (rand(frameSeed * 6.3) - 0.5) * 1.4 * (t >= T.glitchOutStart ? smooth(t, T.glitchOutStart, T.cut) : 0);
        threadScene.style.transform = 'translateX(' + sx.toFixed(2) + 'px)';
      } else {
        threadScene.style.transform = 'none';
      }
    }
    if (glitch > 0.001 && t >= T.glitchOutStart && t < T.cut) {
      var sxOut = (rand(frameSeed * 6.3) - 0.5) * 3 * smooth(t, T.glitchOutStart, T.cut);
      threadScene.style.transform = 'translateX(' + sxOut.toFixed(2) + 'px)';
    } else if (!(t >= T.threadIn && t < T.cut) || glitch <= 0.001) {
      if (t >= T.threadIn && t < T.cut && glitch <= 0.001) {
        threadScene.style.transform = 'translateX(0px)';
      }
    }

    // --- Cut / navigation flash ---
    var flashOpacity = 0;
    if (t >= T.cut && t < T.cut + 0.18) {
      flashOpacity = 0.55 * (1 - (t - T.cut) / 0.18);
    }
    if (t >= T.threadIn && t < T.threadIn + 0.12) {
      flashOpacity = Math.max(flashOpacity, 0.12 * (1 - (t - T.threadIn) / 0.12));
    }
    flash.style.opacity = String(flashOpacity);

    // --- Cursor position ---
    var titleTarget = pointIn(post1007.querySelector('.post-title'), 0.46, 0.56);
    var textareaTarget = pointIn(fakeTextarea, 0.22, 0.3);
    var submitTarget = pointIn(replySubmit, 0.5, 0.5);

    function cursorPos(time) {
      var pA = { x: 1510, y: 840 };
      var pB = { x: 1120, y: 648 };
      var pBlankTop = { x: 1540, y: 680 };
      var pBlankBottom = { x: 1540, y: 720 };

      if (time < 1.5) return pA;
      if (time < 4.1) {
        return lerpPt(pA, pB, easeInOut(smooth(time, 1.5, 4.1)));
      }
      if (time < 6.0) {
        return lerpPt(pB, titleTarget, easeInOut(smooth(time, 4.1, 6.0)));
      }
      if (time < 6.95) {
        var tiny = smooth(time, 6.0, 6.6);
        return { x: titleTarget.x + 2 * tiny, y: titleTarget.y + 1 * tiny };
      }
      if (time < 8.6) {
        return lerpPt(
          { x: titleTarget.x + 2, y: titleTarget.y + 1 },
          pBlankTop,
          easeInOut(smooth(time, 6.95, 8.6))
        );
      }
      if (time < 14.35) return pBlankTop;
      if (time < 14.85) {
        return lerpPt(pBlankTop, textareaTarget, easeInOut(smooth(time, 14.35, 14.85)));
      }
      if (time < 19.0) {
        return textareaTarget;
      }
      if (time < 19.6) {
        return lerpPt(textareaTarget, submitTarget, easeInOut(smooth(time, 19.0, 19.6)));
      }
      if (time < 20.0) {
        return submitTarget;
      }
      if (time < 21.2) {
        return lerpPt(submitTarget, pBlankBottom, easeInOut(smooth(time, 20.0, 21.2)));
      }
      return pBlankBottom;
    }

    var cp = cursorPos(t);
    var cursorOpacity = smooth(t, 1.4, 1.9);
    var clickScale = 1;
    for (var c = 0; c < clicks.length; c++) {
      var dt = Math.abs(t - clicks[c].t);
      if (dt < 0.12) {
        clickScale = Math.min(clickScale, 0.9 + 0.1 * (dt / 0.12));
      }
    }
    cursorEl.style.opacity = String(cursorOpacity);
    cursorEl.style.transform = 'translate(' + cp.x.toFixed(2) + 'px,' + cp.y.toFixed(2) + 'px) scale(' +
      clickScale.toFixed(3) + ')';

    // --- Click ripple ---
    var rippleCache = window.__rippleCache || (window.__rippleCache = {});
    var activeClick = null;
    for (var k = 0; k < clicks.length; k++) {
      if (t >= clicks[k].t && t < clicks[k].t + 0.4) activeClick = clicks[k];
    }
    if (activeClick) {
      var ck = String(activeClick.t);
      if (!rippleCache[ck]) {
        if (t - activeClick.t < 0.08) {
          rippleCache[ck] = cursorPos(t);
        } else {
          rippleCache[ck] = cursorPos(activeClick.t);
        }
      }
      var rp = rippleCache[ck];
      var ru = (t - activeClick.t) / 0.4;
      clickRipple.style.left = rp.x.toFixed(2) + 'px';
      clickRipple.style.top = rp.y.toFixed(2) + 'px';
      clickRipple.style.opacity = String((1 - ru) * 0.85);
      clickRipple.style.transform = 'scale(' + (0.35 + ru * 1.6).toFixed(3) + ')';
    } else {
      clickRipple.style.opacity = '0';
    }

    // --- Full-screen zoom & subtitles ---
    renderWorldZoom(t, glitch, frameSeed);
    renderSubtitle(t);
  }
  window.renderAt = renderAt;
  window.FILM = { fps: FPS, duration: DURATION, cut: T.cut };
  window.__timeline = T;
  window.__zoomTimes = ZOOM_T;
  window.__typeTimes = typeTimes;
  window.__subtitles = SUBTITLES;

  renderAt(0);

  var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  ready.then(function () {
    renderAt(0);
    window.filmReady = true;
  });
})();
