/*!
 * portal-app.js — Master Choreography, Preloader, Optical X-Ray Lens,
 * Sticky Scrollytelling Sync, Mechanics Lab Binding, JointGallery Launcher & Cinema
 */
(function (global) {
  'use strict';

  var reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==========================================================================
     1) Procedural WebAudio Tactile Micro-Sound Engine (Muted by default)
     ========================================================================== */
  var audioState = { enabled: false, ctx: null };
  var portalMusic = global.ZhejiangMusic ? new global.ZhejiangMusic() : null;
  var scrollAudioState = { lastY: 0, lastT: 0, speed: 0, lastChapter: 'top', raf: 0 };

  function ensureAudioCtx() {
    if (!audioState.ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (AC) audioState.ctx = new AC();
    }
    if (audioState.ctx && audioState.ctx.state === 'suspended') {
      audioState.ctx.resume();
    }
    return audioState.ctx;
  }

  function playWoodTap(freq) {
    if (!audioState.enabled) return;
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq || 190, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /* ==========================================================================
     2) Preloader & Hero Entrance + Outbound Portal Curtain
     ========================================================================== */
  function initPreloader() {
    var pre = document.getElementById('preloader');
    var spanReadout = document.getElementById('pre-span-val');
    var seal = document.getElementById('pre-seal');
    if (!pre) {
      document.body.classList.add('ready');
      return;
    }

    var done = false;
    function finish() {
      if (done) return;
      done = true;
      if (seal) seal.classList.add('stamped');
      setTimeout(function () {
        pre.classList.add('is-done');
        document.body.classList.add('ready');
      }, reducedMotion ? 0 : 120);
    }

    if (reducedMotion) {
      if (spanReadout) spanReadout.textContent = '29.00 m';
      finish();
      return;
    }

    pre.addEventListener('click', finish);
    var start = performance.now();
    var dur = 420;

    function tick(now) {
      if (done) return;
      var u = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - u, 3);
      if (spanReadout) spanReadout.textContent = (eased * 29.0).toFixed(2) + ' m';
      if (u < 1) {
        requestAnimationFrame(tick);
      } else {
        finish();
      }
    }
    requestAnimationFrame(tick);
  }

  function initPortalCurtain() {
    var curtain = document.getElementById('portal-curtain');
    var labelEl = document.getElementById('curtain-label');
    if (!curtain) return;

    document.querySelectorAll('a[data-portal-nav]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || link.target === '_blank') return;
        e.preventDefault();
        var href = link.getAttribute('href');
        if (labelEl) labelEl.textContent = link.getAttribute('data-portal-nav') || '正在进入展厅';
        playWoodTap(220);
        curtain.classList.add('active');
        setTimeout(function () { global.location.href = href; }, 340);
      });
    });
  }

  /* ==========================================================================
     3) Custom Architectural Reticle Cursor + Magnetic Buttons
     ========================================================================== */
  function initCursorAndMagnets() {
    var dot = document.querySelector('.reticle');
    var ring = document.querySelector('.reticle-ring');
    var tagEl = ring ? ring.querySelector('.reticle-tag') : null;
    if (!dot || !ring || !global.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var rx = -100, ry = -100, tx = -100, ty = -100;
    var active = false;

    global.addEventListener('pointermove', function (e) {
      tx = e.clientX;
      ty = e.clientY;
      dot.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
      if (!active) { rx = tx; ry = ty; active = true; }

      var target = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
      if (target && tagEl) {
        tagEl.textContent = target.getAttribute('data-cursor');
        ring.classList.add('has-tag');
      } else {
        ring.classList.remove('has-tag');
      }

      var onLight = e.target && e.target.closest ? e.target.closest('.band-light') : null;
      ring.classList.toggle('is-light', !!onLight);
    });

    function loop() {
      if (active) {
        rx += (tx - rx) * 0.18;
        ry += (ty - ry) * 0.18;
        ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    /* Magnetic pull on key CTAs */
    document.querySelectorAll('[data-magnetic]').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width * 0.5)) * 0.16;
        var dy = (e.clientY - (r.top + r.height * 0.5)) * 0.22;
        btn.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.transform = '';
      });
    });
  }

  /* ==========================================================================
     4) Header Glass Scroll State + Luban Carpenter's Scroll Gauge
     ========================================================================== */
  function initScrollAndLuban() {
    var header = document.querySelector('header.top');
    var needle = document.getElementById('luban-needle');
    var readout = document.getElementById('luban-readout');
    var pips = Array.prototype.slice.call(document.querySelectorAll('#luban-pips button'));
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.topnav a'));
    var sections = pips.map(function (b) { return document.getElementById(b.getAttribute('data-target')); });

    pips.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var el = document.getElementById(btn.getAttribute('data-target'));
        if (el) {
          playWoodTap(260);
          el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
        }
      });
    });

    function onScroll() {
      var sy = global.scrollY || global.pageYOffset || 0;
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - global.innerHeight);
      var prog = Math.max(0, Math.min(1, sy / maxScroll));

      if (header) header.classList.toggle('scrolled', sy > 48);
      if (needle) needle.style.top = (prog * 100).toFixed(2) + '%';
      if (readout) readout.textContent = (prog * 51.87).toFixed(2) + 'm';

      /* Feed hero WebGL subtle scroll camera drift */
      if (global.PortalWebGL) {
        var heroH = Math.max(1, global.innerHeight);
        global.PortalWebGL.setScrollProgress(Math.min(1, sy / heroH));
      }

      /* Highlight active chapter pip */
      var activeId = 'top';
      var probeY = sy + global.innerHeight * 0.35;
      sections.forEach(function (sec) {
        if (sec && sec.offsetTop <= probeY) activeId = sec.id;
      });
      pips.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-target') === activeId);
      });
      navLinks.forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('href') === '#' + activeId);
      });

      /* Scroll-driven Southern Zhejiang Music Dynamics (filter opens on scroll, chapter chime on crossing!) */
      if (portalMusic && portalMusic.enabled) {
        var nowMs = performance.now();
        var dtMs = Math.max(16, nowMs - scrollAudioState.lastT);
        var instSpeed = Math.min(1.0, Math.abs(sy - scrollAudioState.lastY) / (dtMs * 1.4));
        scrollAudioState.speed = Math.max(scrollAudioState.speed * 0.72, instSpeed);
        scrollAudioState.lastY = sy;
        scrollAudioState.lastT = nowMs;
        portalMusic.setScrollMotion(scrollAudioState.speed, prog);

        if (activeId !== scrollAudioState.lastChapter) {
          scrollAudioState.lastChapter = activeId;
          var chapIdx = sections.findIndex(function (s) { return s && s.id === activeId; });
          portalMusic.playChapterGlissando(Math.max(0, chapIdx));
        }
      }
    }

    /* Smooth decay of scroll velocity back to serene reading tone when scrolling pauses */
    setInterval(function () {
      if (portalMusic && portalMusic.enabled && scrollAudioState.speed > 0.01) {
        scrollAudioState.speed *= 0.80;
        var syNow = global.scrollY || global.pageYOffset || 0;
        var maxS = Math.max(1, document.documentElement.scrollHeight - global.innerHeight);
        portalMusic.setScrollMotion(scrollAudioState.speed, Math.min(1, syNow / maxS));
      }
    }, 120);

    global.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ==========================================================================
     5) Hero Live Shader & Explode Dock Controls
     ========================================================================== */
  function initHeroControls() {
    var canvas = document.getElementById('hero-canvas');
    if (global.PortalWebGL && canvas) {
      global.PortalWebGL.init(canvas);
    }

    var modeBtns = Array.prototype.slice.call(document.querySelectorAll('#hero-shader-pills button'));
    var explodeInput = document.getElementById('hero-explode');
    var explodeOut = document.getElementById('hero-explode-val');

    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        modeBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var mode = btn.getAttribute('data-shader');
        playWoodTap(240);
        if (global.PortalWebGL) global.PortalWebGL.setMode(mode);
      });
    });

    if (explodeInput) {
      explodeInput.addEventListener('input', function () {
        var val = parseFloat(explodeInput.value) || 0;
        if (explodeOut) explodeOut.textContent = Math.round(val * 100) + '%';
        if (global.PortalWebGL) global.PortalWebGL.setExplode(val);
      });
    }
  }

  /* ==========================================================================
     6) Chapter 01: Kinetic Scrub Manifesto + 3D Tilt Cards + Odometer
     ========================================================================== */
  function initChapter01() {
    var quoteEl = document.getElementById('manifesto-quote');
    var words = quoteEl ? Array.prototype.slice.call(quoteEl.querySelectorAll('.scrub-word')) : [];
    var section = document.getElementById('manifesto');

    function updateScrub() {
      if (!section || !words.length) return;
      var rect = section.getBoundingClientRect();
      var vh = global.innerHeight || 800;
      var prog = Math.max(0, Math.min(1, (vh * 0.85 - rect.top) / (vh * 0.72)));
      var litCount = Math.ceil(prog * words.length);
      words.forEach(function (w, i) { w.classList.toggle('lit', i < litCount); });
    }
    if (!reducedMotion) {
      global.addEventListener('scroll', updateScrub, { passive: true });
      updateScrub();
    } else {
      words.forEach(function (w) { w.classList.add('lit'); });
    }

    /* 3D Perspective Tilt Cards with Specular Sheen */
    document.querySelectorAll('.tilt-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / Math.max(1, r.width);
        var py = (e.clientY - r.top) / Math.max(1, r.height);
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        var rx = (0.5 - py) * 10;
        var ry = (px - 0.5) * 10;
        card.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      });
      card.addEventListener('pointerleave', function () {
        card.style.transform = '';
      });
    });

    /* Eased Odometer Count-Up */
    var counters = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
    var counted = false;
    function runCounters() {
      if (counted) return;
      counted = true;
      counters.forEach(function (el) {
        var target = parseFloat(el.getAttribute('data-count'));
        var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
        if (reducedMotion) { el.textContent = target.toFixed(dec); return; }
        var t0 = performance.now();
        var dur = 1100;
        function step(now) {
          var u = Math.min(1, (now - t0) / dur);
          var e = 1 - Math.pow(1 - u, 4);
          el.textContent = (target * e).toFixed(dec);
          if (u < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }

    if (section && 'IntersectionObserver' in global) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { runCounters(); io.disconnect(); }
      }, { threshold: 0.25 });
      io.observe(section);
    } else {
      runCounters();
    }
  }

  /* ==========================================================================
     7) Chapter 02: Optical X-Ray Lens & Curtain Split Comparator
     ========================================================================== */
  function initXRayStage() {
    var stage = document.getElementById('xray-stage');
    var baseImg = document.getElementById('xray-base');
    var revImg = document.getElementById('xray-reveal');
    var coordsEl = document.getElementById('xray-coords');
    var badgeBase = document.getElementById('xray-label-base');
    var badgeRev = document.getElementById('xray-label-rev');
    var radiusSlider = document.getElementById('xray-radius');
    if (!stage || !baseImg || !revImg) return;

    var PAIRS = {
      arch:      { base: 'assets/bridge-full.png',     rev: 'assets/arch.png',                bTxt: '廊屋全貌', rTxt: '编木拱全架（隐去廊屋）' },
      san:       { base: 'assets/bridge-full.png',     rev: 'assets/san.png',                 bTxt: '廊屋全貌', rTxt: '第一系统 · 三节苗（3 根）' },
      wu:        { base: 'assets/bridge-full.png',     rev: 'assets/wu.png',                  bTxt: '廊屋全貌', rTxt: '第二系统 · 五节苗（5 根）' },
      blueprint: { base: 'assets/showcase-pavilion.png', rev: 'assets/showcase-blueprint.png', bTxt: '数字孪生 · 实景', rTxt: '工程蓝图线稿着色器' },
      ink:       { base: 'assets/showcase-pavilion.png', rev: 'assets/showcase-ink.png',       bTxt: '数字孪生 · 实景', rTxt: '宣纸水墨着色器' }
    };

    var curX = 52, curY = 48, tarX = 52, tarY = 48;
    var activeLoop = false;

    function updateCoords(pxPct, pyPct) {
      if (!coordsEl) return;
      var xm = ((pxPct / 100) - 0.5) * 34;
      var ym = (0.78 - (pyPct / 100)) * 12;
      coordsEl.textContent = 'X ' + (xm >= 0 ? '+' : '') + xm.toFixed(2) + 'm · Y ' + ym.toFixed(2) + 'm';
    }

    function applyPos(x, y) {
      stage.style.setProperty('--lx', x.toFixed(2) + '%');
      stage.style.setProperty('--ly', y.toFixed(2) + '%');
      stage.style.setProperty('--split', x.toFixed(2) + '%');
      updateCoords(x, y);
    }

    function stepLens() {
      curX += (tarX - curX) * 0.22;
      curY += (tarY - curY) * 0.22;
      applyPos(curX, curY);
      if (Math.abs(tarX - curX) > 0.05 || Math.abs(tarY - curY) > 0.05) {
        requestAnimationFrame(stepLens);
      } else {
        activeLoop = false;
      }
    }

    function handleMove(e) {
      var r = stage.getBoundingClientRect();
      tarX = Math.max(4, Math.min(96, ((e.clientX - r.left) / Math.max(1, r.width)) * 100));
      tarY = Math.max(6, Math.min(94, ((e.clientY - r.top) / Math.max(1, r.height)) * 100));
      if (!activeLoop) { activeLoop = true; requestAnimationFrame(stepLens); }
    }

    stage.addEventListener('pointermove', handleMove);
    stage.addEventListener('pointerdown', handleMove);

    /* Layer selection pills */
    var layerBtns = Array.prototype.slice.call(document.querySelectorAll('#xray-layers button'));
    layerBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        layerBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var p = PAIRS[btn.getAttribute('data-layer')];
        if (!p) return;
        playWoodTap(280);
        baseImg.src = p.base;
        revImg.src = p.rev;
        if (badgeBase) badgeBase.textContent = p.bTxt;
        if (badgeRev) badgeRev.textContent = p.rTxt;
      });
    });

    /* Mode toggle: Loupe vs Curtain Split */
    var modeBtns = Array.prototype.slice.call(document.querySelectorAll('#xray-modes button'));
    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        modeBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var isCurtain = btn.getAttribute('data-xmode') === 'curtain';
        stage.classList.toggle('mode-curtain', isCurtain);
        playWoodTap(210);
      });
    });

    if (radiusSlider) {
      radiusSlider.addEventListener('input', function () {
        stage.style.setProperty('--lr', radiusSlider.value + 'px');
      });
    }

    applyPos(52, 48);
  }

  /* ==========================================================================
     8) Chapter 03: Sticky 6-Phase CAD Scrollytelling Sync
     ========================================================================== */
  function initScrollyWeave() {
    var cadCanvas = document.getElementById('cad-canvas');
    var section = document.getElementById('weave');
    var cards = Array.prototype.slice.call(document.querySelectorAll('.weave-card'));
    var mobPills = Array.prototype.slice.call(document.querySelectorAll('#cad-mobile-pills button'));
    var statusText = document.getElementById('cad-status-text');
    var statusStep = document.getElementById('cad-status-step');
    if (!cadCanvas || !cards.length) return;

    var cadEngine = global.PortalSim ? global.PortalSim.initCadStage(cadCanvas) : null;
    var NAMES = [
      '01 立牛头 · 双向推力落岸',
      '02 编三节苗 · 临时支架承托',
      '03 编五节苗 · 机构转为结构',
      '04 锁拱定型 · 剪刀苗抗侧晃',
      '05 拆架合龙 · 微沉自稳高潮',
      '06 起廊压顶 · 越压越紧'
    ];
    var currentIdx = 0;

    function activatePhase(idx, scrollCard) {
      idx = Math.max(0, Math.min(cards.length - 1, idx));
      if (idx !== currentIdx) {
        currentIdx = idx;
      }
      cards.forEach(function (c, i) { c.classList.toggle('active', i === idx); });
      mobPills.forEach(function (b, i) { b.classList.toggle('active', i === idx); });
      if (statusText) statusText.textContent = NAMES[idx] || '';
      if (statusStep) statusStep.textContent = 'PHASE 0' + (idx + 1) + ' / 06';
      if (cadEngine) cadEngine.setPhase(idx);
      if (scrollCard && cards[idx]) {
        cards[idx].scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
    }

    cards.forEach(function (c, i) {
      c.addEventListener('click', function () {
        playWoodTap(230 + i * 25);
        activatePhase(i, false);
      });
    });
    mobPills.forEach(function (b, i) {
      b.addEventListener('click', function () {
        playWoodTap(230 + i * 25);
        activatePhase(i, false);
      });
    });

    function onScroll() {
      if (!section) return;
      var vh = global.innerHeight || 800;
      var targetY = vh * 0.48;
      var bestIdx = 0;
      var bestDist = Infinity;
      cards.forEach(function (card, i) {
        var r = card.getBoundingClientRect();
        var cy = r.top + r.height * 0.5;
        var d = Math.abs(cy - targetY);
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      });
      if (bestIdx !== currentIdx) activatePhase(bestIdx, false);
    }

    global.addEventListener('scroll', onScroll, { passive: true });
    activatePhase(0, false);
  }

  /* ==========================================================================
     9) Chapter 04: Interactive Mechanics & Counterfactual Sandbox
     ========================================================================== */
  function initMechanicsLab() {
    var simCanvas = document.getElementById('sim-canvas');
    if (!simCanvas || !global.PortalSim) return;

    var elTL = document.getElementById('tel-thrust-l');
    var elTR = document.getElementById('tel-thrust-r');
    var elSag = document.getElementById('tel-sag');
    var elStat = document.getElementById('tel-status');
    var elStatCell = document.getElementById('tel-status-cell');
    var elNote = document.getElementById('lab-mode-note');
    var elDeepLink = document.getElementById('lab-deeplink');
    var loadSlider = document.getElementById('lab-load-slider');
    var loadVal = document.getElementById('lab-load-val');
    var cfBtns = Array.prototype.slice.call(document.querySelectorAll('.cf-btn'));
    var resetBtn = document.getElementById('lab-reset');

    var NOTES = {
      normal: '完整双系：三节苗与五节苗互别嵌合，桥面自重越压越紧，对称传递水平推力入两岸牛头。',
      wu: '抽去五节苗（反事实）：第一系统退化为可变机构，丧失多跨别压咬合，荷载下跨中剧烈失稳下沉。',
      braces: '抽去剪刀苗（反事实）：横向与斜向稳定系统失效，山谷侧风穿过时整座桥体出现持续横向侧晃。',
      nails: '换作铁钉（相传典故）：相传文兴桥曾试以铁钉固接导致应力集中劈裂木材、桥身倾斜，后复归榫卯。'
    };

    var lab = global.PortalSim.initMechanicsLab(simCanvas, function (m) {
      if (elTL) elTL.textContent = Math.round(m.thrustL) + ' kN';
      if (elTR) elTR.textContent = Math.round(m.thrustR) + ' kN';
      if (elSag) elSag.textContent = m.sagCm.toFixed(1) + ' cm';
      if (elStat) elStat.textContent = m.statusLabel;
      if (elStatCell) {
        elStatCell.classList.toggle('warn', m.statusTone === 'warn');
        elStatCell.classList.toggle('ok', m.statusTone === 'ok');
      }
    });

    function selectMode(mode) {
      cfBtns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-cf') === mode); });
      lab.setMode(mode);
      playWoodTap(mode === 'normal' ? 280 : 140);
      if (elNote) elNote.textContent = NOTES[mode] || NOTES.normal;
      if (elDeepLink) {
        elDeepLink.setAttribute('href', mode === 'normal' ? 'prototype/index.html?built=1' : 'prototype/index.html?built=1&cf=' + mode);
      }
    }

    cfBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectMode(btn.getAttribute('data-cf'));
      });
    });

    if (loadSlider) {
      loadSlider.addEventListener('input', function () {
        var tons = parseFloat(loadSlider.value) || 6;
        if (loadVal) loadVal.textContent = tons.toFixed(1) + ' t';
        lab.setLoadTons(tons);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (loadSlider) loadSlider.value = '6';
        if (loadVal) loadVal.textContent = '6.0 t';
        lab.reset();
        selectMode('normal');
      });
    }
  }

  /* ==========================================================================
     10) Chapter 05: Native 3D Six-Joinery Atlas Launcher (JointGallery)
     ========================================================================== */
  function initJoineryLauncher() {
    function openJoint(idx) {
      if (!global.JointGallery) return;
      playWoodTap(260);
      if (global.PortalWebGL) global.PortalWebGL.setPaused(true);
      global.JointGallery.open(idx);

      /* Resume Hero WebGL once JointGallery closes */
      var checkClosed = setInterval(function () {
        if (!global.JointGallery.isOpen()) {
          clearInterval(checkClosed);
          if (global.PortalWebGL) global.PortalWebGL.setPaused(false);
        }
      }, 250);
    }

    document.querySelectorAll('.joint-card').forEach(function (card) {
      card.addEventListener('click', function () {
        var idx = parseInt(card.getAttribute('data-joint') || '0', 10);
        openJoint(idx);
      });
    });

    document.querySelectorAll('[data-open-gallery]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        openJoint(parseInt(btn.getAttribute('data-open-gallery') || '0', 10));
      });
    });
  }

  /* ==========================================================================
     11) Chapter 06: Widescreen Atmospheric Cinema Gallery
     ========================================================================== */
  function initCinemaGallery() {
    var sec = document.getElementById('cinema');
    var slides = Array.prototype.slice.call(document.querySelectorAll('.cinema-slide'));
    var thumbs = Array.prototype.slice.call(document.querySelectorAll('.cinema-thumb'));
    var titleEl = document.getElementById('cinema-title');
    var descEl = document.getElementById('cinema-desc');
    var countEl = document.getElementById('cinema-count');
    var swatchEl = document.getElementById('cinema-swatches');
    var prevBtn = document.getElementById('cinema-prev');
    var nextBtn = document.getElementById('cinema-next');
    if (!slides.length) return;

    var MOODS = [
      { title: '飞檐暮霭 · 数字孪生实景', desc: '黄昏斜照穿透杉木廊檐，溪面水光折射双系编木拱弧影。', glow: 'rgba(216,163,99,0.22)', colors: ['#d8a363', '#8c3b29', '#2b221a', '#557268'] },
      { title: '宣纸丹青 · 传统水墨着色器', desc: '自定义 GLSL 菲涅尔墨线勾边与宣纸晕染，复原宋元山林画卷意境。', glow: 'rgba(180,172,158,0.18)', colors: ['#eae2d1', '#b83728', '#3c3630', '#7e7365'] },
      { title: '工程蓝图 · 线框测绘透视', desc: '双系统主轴与二十间廊柱以矢量化亮青线稿呈现，读清结构尺度。', glow: 'rgba(88,166,196,0.24)', colors: ['#122633', '#58a6c4', '#e8c47a', '#1f4155'] },
      { title: '泗溪夜灯 · 廊桥灯火倒影', desc: '夜幕降临后，廊屋檐灯与桥心重檐阁照明在溪水之上铺开长廊光带。', glow: 'rgba(224,132,68,0.24)', colors: ['#0c0e14', '#e8a85a', '#b64b30', '#1d2d3d'] },
      { title: '全景复原 · 廿间二十柱八十四立', desc: '51.87 米全长、东西双端 16/26 级石阶与山涧地形的程序化全貌。', glow: 'rgba(166,118,74,0.20)', colors: ['#b88a56', '#723a29', '#41594e', '#1a1510'] }
    ];

    var current = 0;

    function goTo(idx) {
      current = (idx + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('active', i === current); });
      thumbs.forEach(function (t, i) { t.classList.toggle('active', i === current); });
      var m = MOODS[current];
      if (m) {
        if (titleEl) titleEl.textContent = m.title;
        if (descEl) descEl.textContent = m.desc;
        if (countEl) countEl.textContent = '0' + (current + 1) + ' / 0' + slides.length;
        if (sec) sec.style.setProperty('--mood-glow', m.glow);
        if (swatchEl) {
          swatchEl.innerHTML = m.colors.map(function (c) {
            return '<i style="background:' + c + '" title="' + c + '"></i>';
          }).join('');
        }
      }
    }

    thumbs.forEach(function (t, i) {
      t.addEventListener('click', function () { playWoodTap(250); goTo(i); });
    });
    if (prevBtn) prevBtn.addEventListener('click', function () { playWoodTap(220); goTo(current - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { playWoodTap(250); goTo(current + 1); });

    goTo(0);
  }

  /* ==========================================================================
     12) Chapter 07: Interactive Elevation Blueprint Diagram
     ========================================================================== */
  function initElevationBlueprint() {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.dim-card'));
    var zones = Array.prototype.slice.call(document.querySelectorAll('.elev-zone'));
    var readout = document.getElementById('elev-readout');
    if (!cards.length || !zones.length) return;

    var LABELS = {
      total:  '桥廊总长 51.87 m · 含两端廊屋引桥与重檐阁',
      span:   '主拱净跨 29.00 m · 无石墩，全靠编木拱跨越溪面',
      bays:   '桥屋 20 间 · 中央三间起双层重檐楼阁，压稳拱顶',
      cols:   '84 根廊柱 · 穿斗木构对称落于纵横梁系之上',
      nails:  '0 颗铁钉 · 全桥以榫卯别压与木销锁固成一体',
      stairs: '东西石阶 16 / 26 级 · 顺应泗溪两岸自然地势差'
    };

    function focusZone(key) {
      cards.forEach(function (c) { c.classList.toggle('active', c.getAttribute('data-zone') === key); });
      zones.forEach(function (z) { z.classList.toggle('active', z.getAttribute('data-zone') === key); });
      if (readout) readout.textContent = LABELS[key] || LABELS.span;
    }

    cards.forEach(function (card) {
      var z = card.getAttribute('data-zone');
      card.addEventListener('pointerenter', function () { focusZone(z); });
      card.addEventListener('click', function () { playWoodTap(270); focusZone(z); });
    });

    focusZone('span');
  }

  /* ==========================================================================
     13) Sound Toggle Binding & Boot
     ========================================================================== */
  function initSoundButton() {
    var btn = document.getElementById('sound-toggle');
    var dock = document.getElementById('portal-music-dock');
    var closeBtn = document.getElementById('pm-collapse');
    var playBtn = document.getElementById('pm-play-btn');
    var volSlider = document.getElementById('pm-vol');
    var curNameEl = document.getElementById('pm-current-name');
    var pillStateEl = document.getElementById('pm-pill-state');
    var trackBtns = Array.prototype.slice.call(document.querySelectorAll('#pm-tracks .pm-track'));

    var SHORT_NAMES = { caicha: '采茶舞曲', duiniao: '对鸟', yuzhou: '渔舟唱晚' };

    function syncPortalMusicUI() {
      var playing = !!(portalMusic && portalMusic.enabled);
      audioState.enabled = playing;
      if (btn) {
        btn.classList.toggle('on', playing);
        btn.setAttribute('aria-pressed', String(playing));
      }
      if (playBtn) playBtn.textContent = playing ? '❚❚' : '▶';
      if (pillStateEl) pillStateEl.textContent = playing ? '随滑演奏中' : '已静音';
      var mode = portalMusic ? portalMusic.mode : 'caicha';
      if (curNameEl) curNameEl.textContent = playing ? (SHORT_NAMES[mode] || '采茶舞曲') : '清音';
      trackBtns.forEach(function (tb) {
        tb.classList.toggle('active', tb.getAttribute('data-track') === mode);
      });
    }

    function toggleMusicPlayback(forceOn) {
      if (!portalMusic) {
        audioState.enabled = !audioState.enabled;
        if (btn) btn.classList.toggle('on', audioState.enabled);
        return;
      }
      if (forceOn === true) portalMusic.start(portalMusic.mode);
      else portalMusic.toggle();
      if (portalMusic.enabled) {
        ensureAudioCtx();
        portalMusic.setScrollMotion(0.35, 0);
      }
      syncPortalMusicUI();
    }

    if (btn && dock) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var wasOpen = dock.classList.contains('open');
        dock.classList.toggle('open', !wasOpen);
        btn.setAttribute('aria-expanded', String(!wasOpen));
        // Auto-start 《采茶舞曲》 smoothly on first click when silent!
        if (!wasOpen && portalMusic && !portalMusic.enabled) {
          toggleMusicPlayback(true);
        }
      });
      dock.addEventListener('click', function (e) { e.stopPropagation(); });
      global.addEventListener('click', function () {
        dock.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      });
    }

    if (closeBtn && dock) {
      closeBtn.addEventListener('click', function () {
        dock.classList.remove('open');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
    }

    if (playBtn) {
      playBtn.addEventListener('click', function () { toggleMusicPlayback(); });
    }

    if (volSlider && portalMusic) {
      volSlider.addEventListener('input', function () {
        portalMusic.setVolume(parseInt(this.value, 10) / 100);
      });
    }

    trackBtns.forEach(function (tb) {
      tb.addEventListener('click', function () {
        if (!portalMusic) return;
        var track = this.getAttribute('data-track');
        portalMusic.setMode(track);
        if (!portalMusic.enabled) portalMusic.start(track);
        syncPortalMusicUI();
      });
    });

    syncPortalMusicUI();
  }


  /* ==========================================================================
     14) Cinema Hero: Depth Parallax, Ambient Morning Mist/Leaves & Vista <-> 3D X-Ray
     ========================================================================== */
  function initCinemaHero() {
    var heroEl = document.getElementById('hero-stage');
    var photoLayer = document.getElementById('hero-photo-layer');
    var ambCanvas = document.getElementById('hero-ambient-canvas');
    var switchBtns = document.querySelectorAll('#hero-view-switch button');
    var explodeSlider = document.getElementById('hero-explode');
    var shaderBtns = document.querySelectorAll('#hero-shader-pills button');
    var topHeader = document.querySelector('header.top');
    if (!heroEl) return;

    function syncHeaderScroll() {
      if (topHeader) topHeader.classList.toggle('scrolled', (global.scrollY || 0) > 48);
    }
    syncHeaderScroll();
    global.addEventListener('scroll', syncHeaderScroll, { passive: true });

    function setHeroView(mode) {
      var is3d = (mode === 'xray3d');
      heroEl.classList.toggle('is-vista', !is3d);
      heroEl.classList.toggle('is-xray3d', is3d);
      heroEl.setAttribute('data-cursor', is3d ? '3D ARCH' : 'BEIJIAN');
      for (var i = 0; i < switchBtns.length; i++) {
        var active = switchBtns[i].getAttribute('data-hview') === mode;
        switchBtns[i].classList.toggle('active', active);
        switchBtns[i].setAttribute('aria-selected', active ? 'true' : 'false');
      }
      playWoodTap(is3d ? 240 : 185);
    }

    for (var bi = 0; bi < switchBtns.length; bi++) {
      switchBtns[bi].addEventListener('click', function () {
        setHeroView(this.getAttribute('data-hview'));
      });
    }
    for (var si = 0; si < shaderBtns.length; si++) {
      shaderBtns[si].addEventListener('click', function () {
        if (!heroEl.classList.contains('is-xray3d')) setHeroView('xray3d');
      });
    }
    if (explodeSlider) {
      explodeSlider.addEventListener('input', function () {
        if (parseFloat(this.value) > 0.02 && !heroEl.classList.contains('is-xray3d')) {
          setHeroView('xray3d');
        }
      });
    }

    // Subtle pointer depth parallax on sunlit Hero painting
    if (photoLayer && !reducedMotion) {
      var px = 0, py = 0, tx = 0, ty = 0;
      heroEl.addEventListener('pointermove', function (e) {
        var r = heroEl.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        tx = ((e.clientX - r.left) / r.width - 0.5) * -18;
        ty = ((e.clientY - r.top) / r.height - 0.5) * -11;
      });
      heroEl.addEventListener('pointerleave', function () { tx = 0; ty = 0; });
      (function parallaxTick() {
        px += (tx - px) * 0.06;
        py += (ty - py) * 0.06;
        photoLayer.style.transform = 'translate3d(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px,0)';
        requestAnimationFrame(parallaxTick);
      })();
    }

    // Living Atmospheric Canvas: Golden Morning Dust Motes + Gentle Drifting Maple/Tea Leaves
    if (ambCanvas && !reducedMotion) {
      var ctx = ambCanvas.getContext('2d');
      if (!ctx) return;
      var W = 0, H = 0, dpr = Math.min(2, global.devicePixelRatio || 1);
      function resizeAmb() {
        W = heroEl.clientWidth || global.innerWidth;
        H = heroEl.clientHeight || global.innerHeight;
        ambCanvas.width = Math.round(W * dpr);
        ambCanvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resizeAmb();
      global.addEventListener('resize', resizeAmb);

      var motes = [];
      for (var m = 0; m < 34; m++) {
        motes.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.85,
          r: 1.0 + Math.random() * 2.2,
          vx: 0.14 + Math.random() * 0.22,
          vy: -0.05 + Math.random() * 0.14,
          ph: Math.random() * Math.PI * 2,
          a: 0.14 + Math.random() * 0.28
        });
      }
      var leaves = [];
      for (var l = 0; l < 18; l++) {
        var isMaple = l % 3 !== 0;
        leaves.push({
          x: W * (0.25 + Math.random() * 0.85),
          y: Math.random() * H,
          vx: -0.55 - Math.random() * 0.65,
          vy: 0.28 + Math.random() * 0.42,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.025,
          sz: isMaple ? (5.5 + Math.random() * 4.5) : (4.2 + Math.random() * 3.0),
          col: isMaple ? 'rgba(186, 66, 42, 0.72)' : 'rgba(148, 168, 92, 0.64)',
          ph: Math.random() * Math.PI * 2
        });
      }

      var t0 = performance.now();
      function drawAmb(now) {
        requestAnimationFrame(drawAmb);
        if ((global.scrollY || 0) > H + 120) return;
        var t = (now - t0) * 0.001;
        ctx.clearRect(0, 0, W, H);

        for (var i = 0; i < motes.length; i++) {
          var p = motes[i];
          p.x += p.vx + Math.sin(t * 0.45 + p.ph) * 0.15;
          p.y += p.vy + Math.cos(t * 0.35 + p.ph) * 0.12;
          if (p.x > W + 10) p.x = -10;
          if (p.y < -10) p.y = H * 0.85;
          if (p.y > H * 0.92) p.y = 10;
          var twinkle = 0.55 + 0.45 * Math.sin(t * 1.4 + p.ph);
          ctx.fillStyle = 'rgba(255, 232, 184,' + (p.a * twinkle).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }

        for (var j = 0; j < leaves.length; j++) {
          var lf = leaves[j];
          lf.x += lf.vx + Math.sin(t * 0.9 + lf.ph) * 0.28;
          lf.y += lf.vy + Math.cos(t * 1.1 + lf.ph) * 0.16;
          lf.rot += lf.vrot;
          if (lf.x < -20 || lf.y > H + 20) {
            lf.x = W * (0.55 + Math.random() * 0.52);
            lf.y = -14 - Math.random() * 60;
          }
          ctx.save();
          ctx.translate(lf.x, lf.y);
          ctx.rotate(lf.rot);
          ctx.scale(1, 0.58 + 0.35 * Math.sin(t * 2.0 + lf.ph));
          ctx.fillStyle = lf.col;
          ctx.beginPath();
          ctx.moveTo(0, -lf.sz);
          ctx.quadraticCurveTo(lf.sz * 0.72, 0, 0, lf.sz);
          ctx.quadraticCurveTo(-lf.sz * 0.72, 0, 0, -lf.sz);
          ctx.fill();
          ctx.restore();
        }
      }
      requestAnimationFrame(drawAmb);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initSoundButton();
    initPreloader();
    initPortalCurtain();
    initCinemaHero();
    initCursorAndMagnets();
    initScrollAndLuban();
    initHeroControls();
    initChapter01();
    initXRayStage();
    initScrollyWeave();
    initMechanicsLab();
    initJoineryLauncher();
    initCinemaGallery();
    initElevationBlueprint();
  });
})(window);
