(function () {
  'use strict';

  var FPS = 30;
  var DURATION = 40;

  var T = {
    introEnd: 1.0,
    hoverStart: 2.0,
    click: 3.0,
    threadIn: 3.2,
    threadSettled: 3.45,
    floor3Reveal: 6.72,
    floor4Reveal: 10.15,
    floor5Reveal: 13.15,
    floor6Reveal: 15.10,
    floor7Reveal: 18.55,
    floor8Reveal: 21.70,
    spamStart: 22.0,
    spamFreeze: 29.0,
    adminReveal: 29.05,
    banPopStart: 29.30,
    banPopEnd: 29.60,
    scrollUpStart: 32.35,
    scrollUpEnd: 34.25,
    refresh: 35.0,
    fadeOutStart: 38.0,
    fadeOutEnd: 39.6
  };

  var CAM_KEYS = [
    { t: 0.00, name: 'post1008', scale: 1.00, pan: 0.00 },
    { t: 1.00, name: 'post1008', scale: 1.00, pan: 0.00 },
    { t: 2.25, name: 'post1008', scale: 1.03, pan: 0.35 },
    { t: 2.85, name: 'post1008', scale: 1.03, pan: 0.35 },
    { t: 3.00, name: 'post1008', scale: 1.00, pan: 0.00 },
    { t: 3.40, name: 'mainPost', scale: 1.00, pan: 0.00 },
    { t: 3.80, name: 'floor2', scale: 1.00, pan: 0.00 },
    { t: 6.60, name: 'floor2', scale: 1.06, pan: 0.40 },
    { t: 7.00, name: 'floor3Focus', scale: 1.07, pan: 0.55 },
    { t: 8.05, name: 'floor3Focus', scale: 1.14, pan: 1.00 },
    { t: 10.15, name: 'floor3Focus', scale: 1.14, pan: 1.00 },
    { t: 11.10, name: 'floor4Card', scale: 1.22, pan: 1.00 },
    { t: 12.20, name: 'floor4Card', scale: 1.28, pan: 1.00 },
    { t: 13.35, name: 'floor4Card', scale: 1.28, pan: 1.00 },
    { t: 14.10, name: 'floor5Text', scale: 1.08, pan: 1.00 },
    { t: 15.25, name: 'floor5Text', scale: 1.08, pan: 1.00 },
    { t: 16.25, name: 'floor6Focus', scale: 1.16, pan: 1.00 },
    { t: 18.85, name: 'floor6Focus', scale: 1.16, pan: 1.00 },
    { t: 19.55, name: 'floor7Text', scale: 1.28, pan: 1.00 },
    { t: 20.75, name: 'floor7Text', scale: 1.32, pan: 1.00 },
    { t: 21.95, name: 'floor7Text', scale: 1.32, pan: 1.00 },
    { t: 22.35, name: 'floor8Spam', scale: 1.24, pan: 0.85 },
    { t: 23.20, name: 'floor8Spam', scale: 1.02, pan: 0.80 },
    { t: 24.00, name: 'floor8Spam', scale: 1.03, pan: 0.80 },
    { t: 29.00, name: 'floor8Spam', scale: 1.03, pan: 0.80 },
    { t: 29.15, name: 'floor8Spam', scale: 1.03, pan: 0.80 },
    { t: 29.35, name: 'floor9Ban', scale: 1.05, pan: 0.90 },
    { t: 30.15, name: 'floor9Ban', scale: 1.18, pan: 1.00 },
    { t: 31.30, name: 'floor9Ban', scale: 1.18, pan: 1.00 },
    { t: 32.20, name: 'floor9Ban', scale: 1.15, pan: 1.00 },
    { t: 32.50, name: 'floor9Ban', scale: 1.15, pan: 0.00 },
    { t: 34.25, name: 'mainPost', scale: 1.08, pan: 0.00 },
    { t: 34.95, name: 'mainPost', scale: 1.05, pan: 0.70 },
    { t: 35.02, name: 'post1008', scale: 1.04, pan: 0.35 },
    { t: 35.95, name: 'post1008', scale: 1.00, pan: 0.00 },
    { t: 38.00, name: 'post1008', scale: 1.00, pan: 0.00 }
  ];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function smooth(t, a, b) {
    if (b === a) return t >= b ? 1 : 0;
    return clamp((t - a) / (b - a), 0, 1);
  }

  function easeOut(u) {
    u = clamp(u, 0, 1);
    return 1 - Math.pow(1 - u, 3);
  }

  function easeInOutSine(u) {
    u = clamp(u, 0, 1);
    return 0.5 - 0.5 * Math.cos(Math.PI * u);
  }

  function easeOutBack(u) {
    u = clamp(u, 0, 1);
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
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

  var $ = function (id) { return document.getElementById(id); };

  var desktop = $('desktop');
  var browserWindow = $('browserWindow');
  var viewport = $('viewport');
  var camera = $('camera');
  var indexScene = $('indexScene');
  var threadScene = $('threadScene');
  var threadScroller = $('threadScroller');
  var threadHud = $('threadHud');
  var urlText = $('urlText');
  var taskClock = $('taskClock');
  var post1008 = $('post1008');
  var post1008Replies = $('post1008Replies');
  var mainPost = $('mainPost');
  var mainPostText = $('mainPostText');
  var repliesHeading = $('repliesHeading');
  var threadReplyCount = $('threadReplyCount');
  var threadFloorCount = $('threadFloorCount');
  var hudReplies = $('hudReplies');
  var hudFloors = $('hudFloors');
  var hudLiveText = $('hudLiveText');
  var floor2 = $('floor2');
  var floor3 = $('floor3');
  var floor4 = $('floor4');
  var floor5 = $('floor5');
  var floor6 = $('floor6');
  var floor7 = $('floor7');
  var floor8 = $('floor8');
  var floor9 = $('floor9');
  var focusMove = $('focusMove');
  var focusBank = $('focusBank');
  var cardNumber = $('cardNumber');
  var floor5Text = $('floor5Text');
  var focusStick = $('focusStick');
  var focusOffline = $('focusOffline');
  var floor7Text = $('floor7Text');
  var spamBox = $('spamBox');
  var spamStream = $('spamStream');
  var spamFoldCount = $('spamFoldCount');
  var banBar = $('banBar');
  var banText = $('banText');
  var adminFloorNo = $('adminFloorNo');
  var cursorEl = $('cursor');
  var clickRipple = $('clickRipple');
  var flash = $('flash');
  var alertFlash = $('alertFlash');
  var scanlines = $('scanlines');
  var glitchBars = $('glitchBars');
  var blackout = $('blackout');

  viewport.style.transformOrigin = '50% 42%';
  camera.style.transformOrigin = '50% 42%';

  function rectOf(el) {
    return el.getBoundingClientRect();
  }

  function unionRect(els) {
    var left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (var i = 0; i < els.length; i++) {
      var r = rectOf(els[i]);
      left = Math.min(left, r.left);
      top = Math.min(top, r.top);
      right = Math.max(right, r.right);
      bottom = Math.max(bottom, r.bottom);
    }
    return { left: left, top: top, right: right, bottom: bottom, width: right - left, height: bottom - top };
  }

  function targetElements(name) {
    switch (name) {
      case 'post1008':
        return [post1008.querySelector('.post-title')];
      case 'mainPost':
        return [mainPostText];
      case 'floor2':
        return [floor2.querySelector('.floor-body p')];
      case 'floor3Focus':
        return [focusMove, focusBank];
      case 'floor4Card':
        return [cardNumber];
      case 'floor5Text':
        return [floor5Text];
      case 'floor6Focus':
        return [focusStick, focusOffline];
      case 'floor7Text':
        return [floor7Text];
      case 'floor8Spam':
        return [spamBox];
      case 'floor9Ban':
        return [banText];
      default:
        return [mainPostText];
    }
  }

  function targetCenterY(name, vpRect) {
    var r = unionRect(targetElements(name));
    return r.top + r.height / 2 - vpRect.top;
  }

  function contentCenterY(name) {
    var r = unionRect(targetElements(name));
    var sr = rectOf(threadScroller);
    return r.top + r.height / 2 - sr.top;
  }

  function applyReveal(el, p) {
    el.style.opacity = p >= 0.999 ? '1' : p.toFixed(3);
    el.style.transform = p >= 0.999 ? 'none' : 'translateY(' + ((1 - p) * 12).toFixed(2) + 'px)';
  }

  function indexPointLocal(vpRect) {
    var r = rectOf(post1008.querySelector('.post-title'));
    return {
      x: r.left - vpRect.left + r.width * 0.42,
      y: r.top - vpRect.top + r.height * 0.58
    };
  }

  function renderAt(seconds) {
    var t = seconds;

    camera.style.transform = 'none';

    var vpRect = rectOf(viewport);
    var vpW = viewport.clientWidth;
    var vpH = viewport.clientHeight;
    var anchor = { x: vpW * 0.5, y: vpH * 0.42 };

    // --- Intro / outro black ---
    var introBlack = 1 - smooth(t, 0, 0.9);
    var outroBlack = smooth(t, T.fadeOutStart, T.fadeOutEnd);
    blackout.style.opacity = String(Math.max(introBlack, outroBlack));

    // --- Browser window entrance ---
    var winP = easeOut(smooth(t, 0.05, 1.0));
    browserWindow.style.opacity = String(winP);
    browserWindow.style.transform = 'translateY(' + (14 * (1 - winP)).toFixed(2) + 'px) scale(' +
      (0.985 + 0.015 * winP).toFixed(4) + ')';

    // --- Scene visibility ---
    var indexOpacity = 1;
    var threadOpacity = 0;
    if (t >= T.click && t < T.threadSettled) {
      indexOpacity = 1 - smooth(t, T.click, T.click + 0.22);
      threadOpacity = smooth(t, T.threadIn, T.threadSettled);
    } else if (t >= T.threadSettled && t < T.refresh) {
      indexOpacity = 0;
      threadOpacity = 1;
    } else if (t >= T.refresh && t < T.refresh + 0.55) {
      indexOpacity = smooth(t, T.refresh + 0.05, T.refresh + 0.35);
      threadOpacity = 1 - smooth(t, T.refresh, T.refresh + 0.18);
    } else if (t >= T.refresh + 0.55) {
      indexOpacity = 1;
      threadOpacity = 0;
    }
    indexScene.style.opacity = indexOpacity.toFixed(3);
    threadScene.style.opacity = threadOpacity.toFixed(3);
    indexScene.style.visibility = indexOpacity > 0.001 ? 'visible' : 'hidden';
    threadScene.style.visibility = threadOpacity > 0.001 ? 'visible' : 'hidden';
    threadHud.style.opacity = threadOpacity.toFixed(3);
    threadHud.style.visibility = threadOpacity > 0.001 ? 'visible' : 'hidden';

    var inThreadUrl = t >= T.click + 0.04 && t < T.refresh + 0.03;
    urlText.textContent = inThreadUrl
      ? 'https://veryrrd.googology.top/bbs/1008.html'
      : 'https://veryrrd.googology.top/bbs/';
    taskClock.textContent = '00:15';

    // --- Index hover / refreshed reply count ---
    post1008.classList.toggle('hovered', t >= T.hoverStart && t < T.click + 0.04);
    var refreshed = t >= T.refresh + 0.08;
    var indexReplyNum = refreshed ? '507' : '4';
    var strong = post1008Replies.querySelector('strong');
    if (strong.textContent !== indexReplyNum) strong.textContent = indexReplyNum;
    post1008Replies.classList.toggle('abnormal', refreshed);

    // --- Floor reveals (single spam floor only) ---
    var reveals = [
      [floor2, 0, 1],
      [floor3, T.floor3Reveal, 0.28],
      [floor4, T.floor4Reveal, 0.28],
      [floor5, T.floor5Reveal, 0.28],
      [floor6, T.floor6Reveal, 0.28],
      [floor7, T.floor7Reveal, 0.28],
      [floor8, T.floor8Reveal, 0.28],
      [floor9, T.adminReveal, 0.26]
    ];
    for (var ri = 0; ri < reveals.length; ri++) {
      var item = reveals[ri];
      var p = item[1] === 0 ? 1 : easeOut(smooth(t, item[1], item[1] + item[2]));
      applyReveal(item[0], p);
    }

    // --- Virtual counters: one visible spam floor, replies/floor count surge ---
    var spamU = clamp((t - T.spamStart) / (T.spamFreeze - T.spamStart), 0, 1);
    var spamCount = Math.floor(500 * spamU * spamU);
    var spamReplies = 0;
    if (t >= 21.8) spamReplies = Math.max(1, Math.min(500, spamCount));
    var adminOn = t >= T.adminReveal;
    var baseReplies = 0;
    if (t >= 3.4) baseReplies = 1;
    if (t >= 6.8) baseReplies = 2;
    if (t >= 10.23) baseReplies = 3;
    if (t >= 13.23) baseReplies = 4;
    if (t >= 15.18) baseReplies = 5;
    if (t >= 18.63) baseReplies = 6;
    var replyCount = baseReplies + spamReplies + (adminOn ? 1 : 0);
    var totalFloors = replyCount + 1;
    var currentFloor = 2;
    if (t >= 6.8) currentFloor = 3;
    if (t >= 10.23) currentFloor = 4;
    if (t >= 13.23) currentFloor = 5;
    if (t >= 15.18) currentFloor = 6;
    if (t >= 18.63) currentFloor = 7;
    if (t >= 21.8) currentFloor = 8;
    if (adminOn) currentFloor = totalFloors;

    if (repliesHeading.textContent !== '回复（' + replyCount + '）') {
      repliesHeading.textContent = '回复（' + replyCount + '）';
    }
    if (threadReplyCount.textContent !== replyCount + ' 回复') {
      threadReplyCount.textContent = replyCount + ' 回复';
    }
    if (threadFloorCount.textContent !== '楼层 1 / ' + totalFloors) {
      threadFloorCount.textContent = '楼层 1 / ' + totalFloors;
    }
    var hudRepStr = String(replyCount);
    if (hudReplies.textContent !== hudRepStr) hudReplies.textContent = hudRepStr;
    var hudFloorStr = '楼层 ' + currentFloor + ' / ' + totalFloors;
    if (hudFloors.textContent !== hudFloorStr) hudFloors.textContent = hudFloorStr;
    var liveStr = t >= T.banPopStart ? '封禁执行' : (t >= T.spamStart && t < T.spamFreeze ? '刷屏中' : '自动刷新');
    if (hudLiveText.textContent !== liveStr) hudLiveText.textContent = liveStr;
    threadHud.classList.toggle('spamming', t >= T.spamStart && t < T.spamFreeze);
    threadHud.classList.toggle('banned', t >= T.banPopStart);
    adminFloorNo.textContent = String(adminOn ? totalFloors : 9);

    // --- Spam floor visual (only one floor, repeated text clipped in fixed box) ---
    // The 500 virtual spam floors are represented as a folded group: "展开x个楼".
    var foldCount = t >= 21.7 ? Math.max(1, Math.min(500, spamCount)) : 1;
    var foldCountStr = String(foldCount);
    if (spamFoldCount.textContent !== foldCountStr) spamFoldCount.textContent = foldCountStr;
    if (t >= 21.7) {
      var reps = 1 + Math.floor(spamCount * 0.24);
      var spamStr = '你骗我'.repeat(reps) + (spamU > 0.08 ? '……' : '');
      if (spamStream.textContent !== spamStr) spamStream.textContent = spamStr;
    } else if (spamStream.textContent !== '你骗我') {
      spamStream.textContent = '你骗我';
    }

    // --- Highlight words / card number ---
    focusMove.classList.toggle('lit', t >= 7.55 && t < 10.2);
    focusBank.classList.toggle('lit', t >= 7.55 && t < 10.2);
    cardNumber.classList.toggle('lit', t >= 10.65 && t < 13.35);
    focusStick.classList.toggle('lit', t >= 16.0 && t < 18.9);
    focusOffline.classList.toggle('lit', t >= 16.0 && t < 18.9);

    // --- Scroll (independent of camera zoom) ---
    var maxScroll = Math.max(0, threadScroller.offsetHeight - vpH);
    function scrollFor(name, extra) {
      return clamp(contentCenterY(name) - anchor.y + (extra || 0), 0, maxScroll);
    }
    var s2 = scrollFor('floor2');
    var s3 = scrollFor('floor3Focus');
    var s4 = scrollFor('floor4Card');
    var s5 = scrollFor('floor5Text');
    var s6 = scrollFor('floor6Focus');
    var s7 = scrollFor('floor7Text');
    var s8 = scrollFor('floor8Spam');
    var s9 = scrollFor('floor9Ban');

    var scrollY = 0;
    if (t >= 3.4 && t < 35.0) {
      if (t < 3.8) scrollY = 0;
      else if (t < 6.6) scrollY = lerp(0, s2, easeInOutSine(smooth(t, 3.8, 6.6)));
      else if (t < 6.9) scrollY = s2;
      else if (t < 8.0) scrollY = lerp(s2, s3, easeInOutSine(smooth(t, 6.9, 8.0)));
      else if (t < 10.2) scrollY = s3;
      else if (t < 11.0) scrollY = lerp(s3, s4, easeInOutSine(smooth(t, 10.2, 11.0)));
      else if (t < 13.2) scrollY = s4;
      else if (t < 14.0) scrollY = lerp(s4, s5, easeInOutSine(smooth(t, 13.2, 14.0)));
      else if (t < 15.2) scrollY = s5;
      else if (t < 16.0) scrollY = lerp(s5, s6, easeInOutSine(smooth(t, 15.2, 16.0)));
      else if (t < 18.55) scrollY = s6;
      else if (t < 19.5) scrollY = lerp(s6, s7, easeInOutSine(smooth(t, 18.55, 19.5)));
      else if (t < 21.75) scrollY = s7;
      else if (t < 22.6) scrollY = lerp(s7, s8, easeInOutSine(smooth(t, 21.75, 22.6)));
      else if (t < 29.0) {
        var creep = 24 * easeInOutSine(smooth(t, 22.6, 29.0));
        var jitter = 3.5 * Math.sin(t * 19.0) * Math.sin(Math.PI * clamp((t - 22.6) / 6.4, 0, 1));
        scrollY = s8 + creep + jitter;
      } else if (t < 29.1) {
        scrollY = s8 + 24;
      } else if (t < 29.8) {
        scrollY = lerp(s8 + 24, s9, easeInOutSine(smooth(t, 29.1, 29.8)));
      } else if (t < 32.35) {
        scrollY = s9;
      } else if (t < 34.25) {
        scrollY = lerp(s9, 0, easeInOutSine(smooth(t, 32.35, 34.25)));
      } else {
        scrollY = 0;
      }
    }
    scrollY = clamp(scrollY, 0, maxScroll);
    threadScroller.style.transform = 'translate3d(0,' + (-scrollY).toFixed(2) + 'px,0)';

    // --- Ban bar pop / alert flash / scanline & glitch overlays ---
    var banP = smooth(t, T.banPopStart, T.banPopEnd);
    banBar.style.opacity = banP > 0 ? smooth(t, T.banPopStart, T.banPopStart + 0.12).toFixed(3) : '0';
    banBar.style.transform = 'scaleX(' + (0.2 + 0.8 * easeOutBack(banP)).toFixed(3) + ')';

    var alert = 0;
    if (t >= 29.0 && t < 29.16) alert = Math.max(alert, 0.20 * (1 - smooth(t, 29.0, 29.16)));
    if (t >= 29.28 && t < 30.05) {
      var ap = smooth(t, 29.28, 29.42);
      alert = Math.max(alert, 0.34 * ap * (1 - smooth(t, 29.55, 30.05)));
    }
    alertFlash.style.opacity = alert.toFixed(3);

    var spamPeriod = (t >= T.spamStart && t < T.spamFreeze) ? clamp((t - T.spamStart) / 7, 0, 1) : 0;
    var freezeKick = (t >= 29.0 && t < 29.15) ? (1 - smooth(t, 29.0, 29.15)) : 0;
    scanlines.style.opacity = clamp(0.14 * spamPeriod + 0.5 * alert + 0.25 * freezeKick, 0, 0.6).toFixed(3);

    var glitchAmt = clamp(spamPeriod * 0.58 + alert * 1.1 + freezeKick * 0.45, 0, 1);
    var frameSeed = Math.round(t * FPS);
    if (glitchAmt > 0.03) {
      var bars = glitchBars.children;
      glitchBars.style.opacity = clamp(glitchAmt * 1.15, 0, 1).toFixed(3);
      for (var b = 0; b < bars.length; b++) {
        var seed = frameSeed * 1.71 + b * 5.3;
        bars[b].style.top = (rand(seed) * (vpH - 20)).toFixed(0) + 'px';
        bars[b].style.height = (2 + rand(seed + 1) * 8).toFixed(1) + 'px';
        bars[b].style.opacity = (0.2 + rand(seed + 2) * 0.65).toFixed(2);
        bars[b].style.background = rand(seed + 3) > 0.58
          ? 'rgba(255,77,109,.24)'
          : 'rgba(34,211,238,.20)';
      }
    } else {
      glitchBars.style.opacity = '0';
    }

    // --- Flash on click / page load / refresh ---
    var flashOpacity = 0;
    if (t >= T.click && t < T.click + 0.16) {
      flashOpacity = Math.max(flashOpacity, 0.38 * (1 - (t - T.click) / 0.16));
    }
    if (t >= 3.28 && t < 3.44) {
      flashOpacity = Math.max(flashOpacity, 0.10 * (1 - (t - 3.28) / 0.16));
    }
    if (t >= T.refresh && t < T.refresh + 0.16) {
      flashOpacity = Math.max(flashOpacity, 0.34 * (1 - (t - T.refresh) / 0.16));
    }
    flash.style.opacity = flashOpacity.toFixed(3);

    // --- Cursor (lurker: hover / click / scroll / refresh only) ---
    var idxTarget = indexPointLocal(vpRect);
    var idleIndex = { x: vpW * 0.86, y: vpH * 0.74 };
    var indexCursor = idxTarget;
    if (t < 1.0) indexCursor = idleIndex;
    else if (t < 2.25) {
      var moveU = easeInOutSine(smooth(t, 1.0, 2.25));
      indexCursor = {
        x: lerp(idleIndex.x, idxTarget.x, moveU),
        y: lerp(idleIndex.y, idxTarget.y, moveU)
      };
    } else if (t < T.click) {
      indexCursor = {
        x: idxTarget.x + 1.2 * Math.sin((t - 2.25) * 2.2),
        y: idxTarget.y + 0.8 * Math.cos((t - 2.25) * 1.7)
      };
    } else if (t < T.refresh) {
      indexCursor = idleIndex;
    }

    var threadRest = { x: vpW * 0.87, y: vpH * 0.62 };
    var spamShakeEnv = 0;
    if (t >= 22.6 && t < 29.0) {
      spamShakeEnv = easeInOutSine(smooth(t, 22.6, 23.4)) * (1 - smooth(t, 28.85, 29.0));
    }
    var upI = easeInOutSine(smooth(t, T.scrollUpStart, T.scrollUpEnd));
    var threadCursor = { x: threadRest.x, y: threadRest.y - 66 * upI };
    if (spamShakeEnv > 0) {
      threadCursor.x += (Math.sin(t * 47.0) * 12 + (rand(frameSeed * 1.7) - 0.5) * 18) * spamShakeEnv;
      threadCursor.y += (Math.cos(t * 39.0) * 8 + (rand(frameSeed * 2.3) - 0.5) * 14 + 22) * spamShakeEnv;
    }

    var cursorPos;
    var cursorOpacity;
    if (t < T.click) {
      cursorPos = indexCursor;
      cursorOpacity = smooth(t, 0.7, 1.05);
    } else if (t < 3.42) {
      cursorPos = idxTarget;
      cursorOpacity = 1 - smooth(t, T.click, T.click + 0.22);
    } else if (t < T.refresh) {
      cursorPos = threadCursor;
      cursorOpacity = smooth(t, 3.42, 3.72);
    } else {
      cursorPos = idleIndex;
      cursorOpacity = (1 - smooth(t, T.refresh, T.refresh + 0.14)) +
        smooth(t, T.refresh + 0.32, T.refresh + 0.58);
      cursorOpacity = clamp(cursorOpacity, 0, 1);
    }

    var clickScale = 1;
    var dtClick = Math.abs(t - T.click);
    if (dtClick < 0.12) clickScale = 0.9 + 0.1 * (dtClick / 0.12);
    cursorEl.style.opacity = cursorOpacity.toFixed(3);
    cursorEl.style.transform = 'translate(' + cursorPos.x.toFixed(2) + 'px,' + cursorPos.y.toFixed(2) + 'px) scale(' +
      clickScale.toFixed(3) + ')';

    // --- Click ripple ---
    if (t >= T.click && t < T.click + 0.45) {
      var ru = (t - T.click) / 0.45;
      clickRipple.style.left = idxTarget.x.toFixed(2) + 'px';
      clickRipple.style.top = idxTarget.y.toFixed(2) + 'px';
      clickRipple.style.opacity = String((1 - ru) * 0.85);
      clickRipple.style.transform = 'scale(' + (0.35 + ru * 1.7).toFixed(3) + ')';
    } else {
      clickRipple.style.opacity = '0';
    }

    // --- Camera: independent from scroll; transform-origin 50% 42% ---
    var ki = 0;
    while (ki < CAM_KEYS.length - 2 && t > CAM_KEYS[ki + 1].t) ki++;
    var k0 = CAM_KEYS[ki];
    var k1 = CAM_KEYS[Math.min(ki + 1, CAM_KEYS.length - 1)];
    var camScale, camPan, focusY;
    if (t <= k0.t) {
      camScale = k0.scale;
      camPan = k0.pan;
      focusY = targetCenterY(k0.name, vpRect);
    } else if (t >= k1.t) {
      camScale = k1.scale;
      camPan = k1.pan;
      focusY = targetCenterY(k1.name, vpRect);
    } else {
      var ku = easeInOutSine((t - k0.t) / (k1.t - k0.t));
      camScale = lerp(k0.scale, k1.scale, ku);
      camPan = lerp(k0.pan, k1.pan, ku);
      var y0 = targetCenterY(k0.name, vpRect);
      var y1 = targetCenterY(k1.name, vpRect);
      focusY = lerp(y0, y1, ku);
    }

    var camX = 0;
    var camY = (anchor.y - focusY) * camScale * camPan;

    // Subtle hand-held pulse / shake during spam flood
    if (spamShakeEnv > 0) {
      camScale += (Math.sin((t - 22.0) * Math.PI * 4.6) * 0.010 +
        (rand(frameSeed * 3.1) - 0.5) * 0.008) * spamShakeEnv;
      camX += (rand(frameSeed * 7.3) - 0.5) * 5.5 * spamShakeEnv;
      camY += (rand(frameSeed * 5.7) - 0.5) * 4.5 * spamShakeEnv;
    }
    // Heavy beat on "棍木"
    if (t >= 16.3 && t < 16.6) {
      camY += 3.2 * Math.exp(-(t - 16.3) * 10) * Math.sin((t - 16.3) * 46);
    }
    // Breaker kick when ban bar pops
    if (t >= 29.3 && t < 29.55) {
      var kick = 1 - smooth(t, 29.3, 29.55);
      camX += (rand(frameSeed * 9.1) - 0.5) * 5 * kick;
      camY += 4.5 * kick;
    }

    if (Math.abs(camScale - 1) < 0.0005 && Math.abs(camX) < 0.02 && Math.abs(camY) < 0.02) {
      camera.style.transform = 'none';
    } else {
      camera.style.transform = 'translate3d(' + camX.toFixed(2) + 'px,' + camY.toFixed(2) + 'px,0) scale(' +
        camScale.toFixed(4) + ')';
    }
  }

  window.renderAt = renderAt;
  window.FILM = { fps: FPS, duration: DURATION };
  window.__timeline = T;
  window.__camKeys = CAM_KEYS;

  renderAt(0);

  var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  ready.then(function () {
    renderAt(0);
    window.filmReady = true;
  });
})();
