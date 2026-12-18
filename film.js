(function () {
  'use strict';

  var FPS = 30;
  var DURATION = 40;

  var T = {
    introEnd: 1.0,
    threadIn: 6.85,
    scrollRepliesStart: 9.6,
    scrollRepliesEnd: 11.4,
    scrollFormStart: 12.6,
    scrollFormEnd: 13.9,
    focusClick: 14.5,
    typeStart: 14.85,
    submitClick: 19.5,
    viewerReplyIn: 19.68,
    clockFlip: 23.0,
    notify: 23.08,
    lordReplyIn: 23.22,
    scrollLordEnd: 23.95,
    glitchOutStart: 29.15,
    cut: 29.7,
    fadeOutStart: 35.2,
    fadeOutEnd: 37.5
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
    { t: 6.4 },
    { t: T.focusClick },
    { t: T.submitClick }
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
  var viewport = $('viewport');
  var browserWindow = $('browserWindow');
  var indexScene = $('indexScene');
  var threadScene = $('threadScene');
  var threadScroller = $('threadScroller');
  var urlText = $('urlText');
  var taskClock = $('taskClock');
  var post1007 = $('post1007');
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

  viewerReplyText.textContent = TYPED_TEXT;

  function rectOf(el) {
    return el.getBoundingClientRect();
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

  // ===== Timeline render =====
  function renderAt(seconds) {
    var t = seconds;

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
    if (t < 6.4) {
      indexOpacity = 1;
    } else if (t < T.threadIn) {
      indexOpacity = 1 - smooth(t, 6.4, 6.72);
      threadOpacity = 0;
    } else if (t < T.cut) {
      indexOpacity = 0;
      threadOpacity = smooth(t, T.threadIn, 7.1);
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
    post1007.classList.toggle('hovered', t >= 5.65 && t < 6.72);
    post1007.classList.toggle('deleted', t >= T.cut);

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
    var toastOut = 1 - smooth(t, 25.05, 25.45);
    var toastOpacity = toastIn * toastOut;
    toast.style.opacity = String(toastOpacity);
    toast.style.transform = 'translateY(' + (-10 * (1 - toastIn)).toFixed(2) + 'px)';

    // --- Scroll ---
    var scrollerRect = rectOf(threadScroller);
    void scrollerRect;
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
    } else if (t < 20.32) {
      scrollY = lerp(sForm, sViewer, easeInOut(smooth(t, T.viewerReplyIn, 20.32)));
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
    if (t >= 7.35 && t < 7.78) glitch = Math.max(glitch, 0.75);
    if (t >= 8.22 && t < 8.52) glitch = Math.max(glitch, 0.5);
    if (t >= 9.02 && t < 9.18) glitch = Math.max(glitch, 0.28);
    if (t >= 28.75 && t < 29.15) glitch = Math.max(glitch, 0.45);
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
      if (time < 4.0) {
        return lerpPt(pA, pB, easeInOut(smooth(time, 1.5, 4.0)));
      }
      if (time < 5.9) {
        return lerpPt(pB, titleTarget, easeInOut(smooth(time, 4.0, 5.9)));
      }
      if (time < 7.3) {
        var tiny = smooth(time, 5.9, 6.4);
        return { x: titleTarget.x + 2 * tiny, y: titleTarget.y + 1 * tiny };
      }
      if (time < 9.0) {
        return lerpPt(
          { x: titleTarget.x + 2, y: titleTarget.y + 1 },
          pBlankTop,
          easeInOut(smooth(time, 7.3, 9.0))
        );
      }
      if (time < 13.95) return pBlankTop;
      if (time < 14.45) {
        return lerpPt(pBlankTop, textareaTarget, easeInOut(smooth(time, 13.95, 14.45)));
      }
      if (time < 18.45) {
        return textareaTarget;
      }
      if (time < 19.05) {
        return lerpPt(textareaTarget, submitTarget, easeInOut(smooth(time, 18.45, 19.05)));
      }
      if (time < 19.62) {
        return submitTarget;
      }
      if (time < 20.9) {
        return lerpPt(submitTarget, pBlankBottom, easeInOut(smooth(time, 19.62, 20.9)));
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
  }

  window.renderAt = renderAt;
  window.FILM = { fps: FPS, duration: DURATION, cut: T.cut };
  window.__timeline = T;
  window.__typeTimes = typeTimes;

  renderAt(0);

  var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  ready.then(function () {
    renderAt(0);
    window.filmReady = true;
  });
})();
