/*!
 * portal-sim.js — Two High-DPI Interactive Canvas Engines:
 *   1) initCadStage: 6-phase continuous construction choreography (#cad-canvas)
 *   2) initMechanicsLab: Live 29m draggable-load three-hinged arch & counterfactual lab (#sim-canvas)
 *
 * Notice: All diagrams & force streams are schematic educational visualizations
 * (简化三铰拱科普示意 · 非测绘/有限元依据).
 */
(function (global) {
  'use strict';

  var api = {
    initCadStage: initCadStage,
    initMechanicsLab: initMechanicsLab
  };
  global.PortalSim = api;

  var SAN = [[-14.5, 1.10], [-4.74, 5.90], [4.74, 5.90], [14.5, 1.10]];
  var WU  = [[-14.5, 1.10], [-9.48, 4.03], [-4.74, 5.54], [4.74, 5.54], [9.48, 4.03], [14.5, 1.10]];
  var NODES = [[-9.48, 4.03], [-4.74, 5.72], [4.74, 5.72], [9.48, 4.03]];

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }

  function setupCanvas(canvas) {
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth || 720;
    var h = canvas.clientHeight || 420;
    var tw = Math.floor(w * dpr);
    var th = Math.floor(h * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function makeMapper(w, h, yFloor) {
    var scale = Math.min((w - 84) / 36, (h - 90) / 13.5);
    var cx = w * 0.5;
    var cy = h * (yFloor || 0.78);
    return {
      scale: scale,
      cx: cx,
      cy: cy,
      toX: function (xm) { return cx + xm * scale; },
      toY: function (ym) { return cy - ym * scale; },
      toM: function (px) { return (px - cx) / scale; }
    };
  }

  function drawGridAndRiver(ctx, w, h, map, time) {
    ctx.clearRect(0, 0, w, h);

    /* Subtle CAD grid */
    ctx.strokeStyle = 'rgba(216, 163, 99, 0.06)';
    ctx.lineWidth = 1;
    var step = 32;
    ctx.beginPath();
    for (var gx = map.cx % step; gx < w; gx += step) {
      ctx.moveTo(gx, 0); ctx.lineTo(gx, h);
    }
    for (var gy = map.cy % step; gy < h; gy += step) {
      ctx.moveTo(0, gy); ctx.lineTo(w, gy);
    }
    ctx.stroke();

    /* Center symmetry axis */
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = 'rgba(216, 163, 99, 0.18)';
    ctx.beginPath();
    ctx.moveTo(map.cx, 18);
    ctx.lineTo(map.cx, h - 18);
    ctx.stroke();
    ctx.restore();

    /* Rippling creek below arch */
    var waterY = map.toY(-0.55);
    var grad = ctx.createLinearGradient(0, waterY, 0, h);
    grad.addColorStop(0, 'rgba(36, 72, 84, 0.28)');
    grad.addColorStop(1, 'rgba(10, 14, 18, 0.82)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, waterY, w, h - waterY);

    ctx.strokeStyle = 'rgba(128, 194, 214, 0.24)';
    ctx.lineWidth = 1;
    for (var row = 0; row < 4; row++) {
      var ry = waterY + 10 + row * 12;
      ctx.beginPath();
      for (var rx = 20; rx < w - 20; rx += 16) {
        var wy = ry + Math.sin(rx * 0.045 + time * 1.8 + row * 1.4) * 1.8;
        if (rx === 20) ctx.moveTo(rx, wy); else ctx.lineTo(rx, wy);
      }
      ctx.stroke();
    }

    /* Masonry stone abutments at +/- 14.5m */
    [-1, 1].forEach(function (dir) {
      var xEdge = map.toX(dir * 14.2);
      var yTop = map.toY(1.15);
      var yBot = h;
      ctx.fillStyle = '#251e18';
      ctx.strokeStyle = 'rgba(216, 163, 99, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (dir < 0) {
        ctx.moveTo(0, yTop);
        ctx.lineTo(xEdge, yTop);
        ctx.lineTo(xEdge + 12, yBot);
        ctx.lineTo(0, yBot);
      } else {
        ctx.moveTo(w, yTop);
        ctx.lineTo(xEdge, yTop);
        ctx.lineTo(xEdge - 12, yBot);
        ctx.lineTo(w, yBot);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  function drawBeamSegment(ctx, x0, y0, x1, y1, thickness, color, glowColor, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 12;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    /* Subtle centerline highlight */
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,244,225,0.28)';
    ctx.lineWidth = Math.max(1, thickness * 0.22);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  /* ==========================================================================
     1) Chapter 03 Sticky CAD Stage (6 Continuous Construction Phases)
     ========================================================================== */
  function initCadStage(canvasEl) {
    if (!canvasEl) return { setPhase: function () {}, setProgress: function () {} };

    var st = {
      targetProgress: 0,
      currentProgress: 0,
      inView: true,
      startTime: performance.now(),
      particles: []
    };
    for (var i = 0; i < 38; i++) {
      st.particles.push({ t: Math.random(), dir: i % 2 === 0 ? -1 : 1, speed: 0.22 + Math.random() * 0.14 });
    }

    if ('IntersectionObserver' in global) {
      new IntersectionObserver(function (entries) {
        st.inView = entries[0].isIntersecting;
      }, { threshold: 0.02 }).observe(canvasEl);
    }

    function drawSegmentInterpolated(ctx, map, poly, segIdx, prog, thickness, color, glow) {
      var a = poly[segIdx];
      var b = poly[segIdx + 1];
      var p = easeOutCubic(prog);
      var x0 = map.toX(a[0]), y0 = map.toY(a[1]);
      var x1 = lerp(x0, map.toX(b[0]), p);
      var y1 = lerp(y0, map.toY(b[1]), p);
      drawBeamSegment(ctx, x0, y0, x1, y1, thickness, color, glow, p);
    }

    function render(now) {
      requestAnimationFrame(render);
      if (!st.inView) return;

      st.currentProgress += (st.targetProgress - st.currentProgress) * 0.12;
      var p = st.currentProgress; // 0.0 .. 5.0
      var t = (now - st.startTime) * 0.001;

      var s = setupCanvas(canvasEl);
      var ctx = s.ctx, w = s.w, h = s.h;
      var map = makeMapper(w, h, 0.80);

      drawGridAndRiver(ctx, w, h, map, t);

      /* Span callout 29.00m */
      var yDim = map.toY(-0.1);
      ctx.save();
      ctx.strokeStyle = 'rgba(216, 163, 99, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(map.toX(-14.5), yDim);
      ctx.lineTo(map.toX(14.5), yDim);
      ctx.stroke();
      ctx.fillStyle = '#d8a363';
      ctx.font = '11px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('净跨 29.00 m · 无墩编木拱', map.cx, yDim - 6);
      ctx.restore();

      /* Phase 4 strike bounce offset */
      var strikeProg = clamp01(p - 3.2);
      var settleDrop = strikeProg > 0 ? Math.sin(Math.min(1, strikeProg * 1.4) * Math.PI) * 0.08 + strikeProg * 0.05 : 0;

      /* Temporary scaffolding (appears in phase 1..3.5, disappears in phase 4) */
      var scaffAlpha = clamp01((p - 0.35) * 1.6) * (1 - clamp01((p - 3.55) * 2.2));
      if (scaffAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = scaffAlpha;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(242, 232, 213, 0.45)';
        ctx.lineWidth = 1.5;
        [-9.48, -4.74, 4.74, 9.48].forEach(function (sx) {
          var pyTop = map.toY(Math.abs(sx) < 6 ? 5.6 : 3.9);
          ctx.beginPath();
          ctx.moveTo(map.toX(sx), map.toY(-0.55));
          ctx.lineTo(map.toX(sx), pyTop);
          ctx.stroke();
        });
        ctx.restore();
      }

      /* Phase 0: 牛头 Abutment Logs */
      var headP = easeOutCubic(clamp01(p * 1.5 + 0.35));
      [-14.5, 14.5].forEach(function (ax) {
        var hx = map.toX(ax);
        var hy = map.toY(1.10) - (1 - headP) * 24;
        ctx.save();
        ctx.globalAlpha = headP;
        ctx.fillStyle = '#6f5135';
        ctx.strokeStyle = '#d8a363';
        ctx.lineWidth = 1.6;
        ctx.fillRect(hx - 9, hy - 9, 18, 18);
        ctx.strokeRect(hx - 9, hy - 9, 18, 18);
        ctx.restore();
      });

      /* Phase 1: 三节苗 (3-section arch) */
      var sanP = clamp01((p - 0.55) * 1.15);
      if (sanP > 0.01) {
        ctx.save();
        ctx.translate(0, settleDrop * map.scale);
        drawSegmentInterpolated(ctx, map, SAN, 0, clamp01(sanP * 2.2), 7.5, '#d8a363', 'rgba(216,163,99,0.28)');
        drawSegmentInterpolated(ctx, map, SAN, 2, clamp01(sanP * 2.2), 7.5, '#d8a363', 'rgba(216,163,99,0.28)');
        drawSegmentInterpolated(ctx, map, SAN, 1, clamp01((sanP - 0.42) * 1.9), 7.5, '#e8b678', 'rgba(216,163,99,0.35)');
        ctx.restore();
      }

      /* Phase 2: 五节苗 (5-section arch) */
      var wuP = clamp01((p - 1.55) * 1.15);
      if (wuP > 0.01) {
        ctx.save();
        ctx.translate(0, settleDrop * map.scale);
        drawSegmentInterpolated(ctx, map, WU, 0, clamp01(wuP * 2.4), 6, '#cf5238', 'rgba(207,82,56,0.32)');
        drawSegmentInterpolated(ctx, map, WU, 4, clamp01(wuP * 2.4), 6, '#cf5238', 'rgba(207,82,56,0.32)');
        drawSegmentInterpolated(ctx, map, WU, 1, clamp01((wuP - 0.25) * 2.1), 6, '#cf5238', 'rgba(207,82,56,0.32)');
        drawSegmentInterpolated(ctx, map, WU, 3, clamp01((wuP - 0.25) * 2.1), 6, '#cf5238', 'rgba(207,82,56,0.32)');
        drawSegmentInterpolated(ctx, map, WU, 2, clamp01((wuP - 0.52) * 2.2), 6, '#e26a4f', 'rgba(207,82,56,0.4)');
        ctx.restore();
      }

      /* Phase 3: 锁拱 横串 + 剪刀苗 + Node Lock Rings */
      var lockP = easeOutCubic(clamp01((p - 2.55) * 1.25));
      if (lockP > 0.01) {
        ctx.save();
        ctx.translate(0, settleDrop * map.scale);
        ctx.globalAlpha = lockP;

        /* Scissor braces 剪刀苗 */
        ctx.strokeStyle = '#92b6aa';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(map.toX(-9.48), map.toY(4.03));
        ctx.lineTo(map.toX(-4.74), map.toY(5.90));
        ctx.moveTo(map.toX(9.48), map.toY(4.03));
        ctx.lineTo(map.toX(4.74), map.toY(5.90));
        ctx.stroke();

        NODES.forEach(function (nd) {
          var nx = map.toX(nd[0]), ny = map.toY(nd[1]);
          ctx.fillStyle = '#0d0b09';
          ctx.strokeStyle = '#f2e8d5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(nx, ny, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        ctx.restore();
      }

      /* Phase 4+: Force Stream Particles after scaffold removal */
      if (strikeProg > 0.15) {
        ctx.save();
        ctx.globalAlpha = clamp01((strikeProg - 0.15) * 1.5);
        st.particles.forEach(function (pt) {
          pt.t = (pt.t + pt.speed * 0.016) % 1;
          var xm = pt.dir * pt.t * 14.5;
          var ym = 5.90 - Math.pow(pt.t, 1.4) * 4.80;
          ctx.fillStyle = pt.speed > 0.28 ? '#ffd38b' : '#ff7b5d';
          ctx.beginPath();
          ctx.arc(map.toX(xm), map.toY(ym), 2.3, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      /* Phase 5: 起廊压顶 (20-bay corridor + central double-eave roof) */
      var roofP = easeOutCubic(clamp01((p - 4.15) * 1.3));
      if (roofP > 0.01) {
        ctx.save();
        ctx.globalAlpha = roofP;
        var dropY = (1 - roofP) * -28;
        ctx.translate(0, dropY + settleDrop * map.scale);

        /* Deck plank */
        drawBeamSegment(ctx, map.toX(-17.2), map.toY(6.25), map.toX(17.2), map.toY(6.25), 4.5, '#c89b62', null, roofP);

        /* Corridor columns */
        ctx.strokeStyle = 'rgba(216, 163, 99, 0.72)';
        ctx.lineWidth = 2;
        for (var cxm = -15.5; cxm <= 15.5; cxm += 3.1) {
          ctx.beginPath();
          ctx.moveTo(map.toX(cxm), map.toY(6.25));
          ctx.lineTo(map.toX(cxm), map.toY(8.55));
          ctx.stroke();
        }

        /* Roof slopes + double-eave pavilion center */
        ctx.fillStyle = 'rgba(38, 34, 30, 0.9)';
        ctx.strokeStyle = '#d8a363';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(map.toX(-17.8), map.toY(8.45));
        ctx.lineTo(map.toX(-4.6), map.toY(9.25));
        ctx.lineTo(map.toX(4.6), map.toY(9.25));
        ctx.lineTo(map.toX(17.8), map.toY(8.45));
        ctx.lineTo(map.toX(17.2), map.toY(8.1));
        ctx.lineTo(map.toX(-17.2), map.toY(8.1));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        /* Central Pavilion Upper Tier */
        ctx.beginPath();
        ctx.moveTo(map.toX(-4.8), map.toY(9.35));
        ctx.lineTo(map.toX(-3.2), map.toY(10.8));
        ctx.lineTo(map.toX(3.2), map.toY(10.8));
        ctx.lineTo(map.toX(4.8), map.toY(9.35));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }
    }

    requestAnimationFrame(render);
    return {
      setPhase: function (idx) { st.targetProgress = Math.max(0, Math.min(5, idx)); },
      setProgress: function (v) { st.targetProgress = Math.max(0, Math.min(5, v)); }
    };
  }

  /* ==========================================================================
     2) Chapter 04 Interactive Mechanics & Counterfactual Sandbox
     ========================================================================== */
  function initMechanicsLab(canvasEl, onTelemetry) {
    if (!canvasEl) return { setMode: function () {}, setLoadTons: function () {}, reset: function () {} };

    var st = {
      mode: 'normal', // 'normal' | 'wu' | 'braces' | 'nails'
      loadX: 0,       // meters: -12.5 .. +12.5
      targetLoadX: 0,
      loadTons: 6.0,
      dragging: false,
      inView: true,
      startTime: performance.now(),
      lastTelTime: 0,
      particles: []
    };

    for (var i = 0; i < 46; i++) {
      st.particles.push({ t: Math.random(), dir: i % 2 === 0 ? -1 : 1, speed: 0.25 + Math.random() * 0.16 });
    }

    if ('IntersectionObserver' in global) {
      new IntersectionObserver(function (entries) {
        st.inView = entries[0].isIntersecting;
      }, { threshold: 0.02 }).observe(canvasEl);
    }

    function pointerToLoadX(clientX) {
      var rect = canvasEl.getBoundingClientRect();
      var px = clientX - rect.left;
      var map = makeMapper(rect.width, rect.height, 0.72);
      var xm = map.toM(px);
      return Math.max(-12.5, Math.min(12.5, xm));
    }

    canvasEl.addEventListener('pointerdown', function (e) {
      st.dragging = true;
      canvasEl.setPointerCapture && canvasEl.setPointerCapture(e.pointerId);
      st.targetLoadX = pointerToLoadX(e.clientX);
    });
    canvasEl.addEventListener('pointermove', function (e) {
      if (!st.dragging) return;
      st.targetLoadX = pointerToLoadX(e.clientX);
    });
    var endDrag = function () { st.dragging = false; };
    canvasEl.addEventListener('pointerup', endDrag);
    canvasEl.addEventListener('pointercancel', endDrag);

    function computeMetrics(t) {
      var L = 29.0;
      var f = 4.80; // rise from springing 1.10 to 5.90
      var a = clamp01((st.loadX + 14.5) / L) * L;
      var b = L - a;
      /* Schematic three-hinged arch thrust baseline + dead load 18t */
      var deadH = 42.5;
      var liveFactor = (st.loadTons * 9.81 * a * b) / (L * f); // kN schematic

      var thrustL = deadH + liveFactor * (0.55 + 0.45 * (b / L));
      var thrustR = deadH + liveFactor * (0.55 + 0.45 * (a / L));
      var sagCm = 1.4 + (st.loadTons * 0.22) * (4 * (a / L) * (b / L));
      var statusLabel = '双系互别 · 压顶稳定';
      var statusTone = 'ok';
      var lateralOffset = 0;
      var skewAngle = 0;

      if (st.mode === 'wu') {
        sagCm = 14.8 + st.loadTons * 1.45 * (4 * (a / L) * (b / L));
        thrustL *= 0.68;
        thrustR *= 0.68;
        statusLabel = '机构退化 · 跨中失稳下沉';
        statusTone = 'warn';
      } else if (st.mode === 'braces') {
        lateralOffset = Math.sin(t * 3.1) * (0.35 + st.loadTons * 0.035);
        sagCm += Math.abs(lateralOffset) * 1.8;
        statusLabel = '剪刀苗缺失 · 横向风振侧晃';
        statusTone = 'warn';
      } else if (st.mode === 'nails') {
        skewAngle = (st.loadX >= 0 ? 1 : -1) * (0.018 + st.loadTons * 0.0022);
        sagCm = 5.4 + st.loadTons * 0.65;
        thrustL *= (st.loadX < 0 ? 1.32 : 0.84);
        thrustR *= (st.loadX >= 0 ? 1.32 : 0.84);
        statusLabel = '铁钉应力集中 · 节点劈裂致斜';
        statusTone = 'warn';
      }

      return {
        thrustL: thrustL,
        thrustR: thrustR,
        sagCm: sagCm,
        statusLabel: statusLabel,
        statusTone: statusTone,
        lateralOffset: lateralOffset,
        skewAngle: skewAngle,
        loadPosM: st.loadX,
        loadTons: st.loadTons
      };
    }

    function deformPoint(xm, ym, met) {
      var u = (xm + 14.5) / 29.0;
      var bell = Math.sin(clamp01(u) * Math.PI);
      var distLoad = Math.exp(-Math.pow((xm - st.loadX) / 6.5, 2));
      var sagM = (met.sagCm / 100) * (st.mode === 'wu' ? 7.5 : 3.2) * bell * (0.45 + 0.55 * distLoad);
      var swayX = st.mode === 'braces' ? met.lateralOffset * bell : 0;
      var tiltY = st.mode === 'nails' ? xm * met.skewAngle : 0;
      return [xm + swayX, ym - sagM + tiltY];
    }

    function render(now) {
      requestAnimationFrame(render);
      if (!st.inView) return;

      st.loadX += (st.targetLoadX - st.loadX) * 0.16;
      var t = (now - st.startTime) * 0.001;
      var met = computeMetrics(t);

      if (onTelemetry && now - st.lastTelTime > 65) {
        st.lastTelTime = now;
        onTelemetry(met);
      }

      var s = setupCanvas(canvasEl);
      var ctx = s.ctx, w = s.w, h = s.h;
      var map = makeMapper(w, h, 0.72);

      drawGridAndRiver(ctx, w, h, map, t);

      /* Wind streaks when braces removed */
      if (st.mode === 'braces') {
        ctx.save();
        ctx.strokeStyle = 'rgba(130, 198, 220, 0.34)';
        ctx.lineWidth = 1.4;
        for (var wi = 0; wi < 7; wi++) {
          var wy = map.toY(2.2 + wi * 1.15);
          var wx = ((t * 220 + wi * 170) % (w + 160)) - 120;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + 95, wy + Math.sin(t * 3 + wi) * 4);
          ctx.stroke();
        }
        ctx.restore();
      }

      /* Deck reference line & deformed deck */
      var deckLeft = deformPoint(-16.5, 6.25, met);
      var deckMid = deformPoint(0, 6.25, met);
      var deckRight = deformPoint(16.5, 6.25, met);
      ctx.save();
      ctx.strokeStyle = 'rgba(216, 163, 99, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(map.toX(deckLeft[0]), map.toY(deckLeft[1]));
      ctx.quadraticCurveTo(
        map.toX(deckMid[0]), map.toY(deckMid[1]) - (map.toY(deckLeft[1]) - map.toY(deckMid[1])) * 0.25,
        map.toX(deckRight[0]), map.toY(deckRight[1])
      );
      ctx.stroke();
      ctx.restore();

      /* 三节苗 SAN */
      for (var i = 0; i < SAN.length - 1; i++) {
        var a = deformPoint(SAN[i][0], SAN[i][1], met);
        var b = deformPoint(SAN[i + 1][0], SAN[i + 1][1], met);
        drawBeamSegment(
          ctx, map.toX(a[0]), map.toY(a[1]), map.toX(b[0]), map.toY(b[1]),
          7.5, '#d8a363', st.mode === 'wu' ? 'rgba(255,95,70,0.45)' : 'rgba(216,163,99,0.32)', 1
        );
      }

      /* 五节苗 WU (ghost dashed if mode === 'wu') */
      if (st.mode === 'wu') {
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(207, 82, 56, 0.36)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        WU.forEach(function (pt, idx) {
          var p0 = deformPoint(pt[0], pt[1], met);
          if (idx === 0) ctx.moveTo(map.toX(p0[0]), map.toY(p0[1]));
          else ctx.lineTo(map.toX(p0[0]), map.toY(p0[1]));
        });
        ctx.stroke();
        ctx.restore();
      } else {
        for (var j = 0; j < WU.length - 1; j++) {
          var wa = deformPoint(WU[j][0], WU[j][1], met);
          var wb = deformPoint(WU[j + 1][0], WU[j + 1][1], met);
          drawBeamSegment(
            ctx, map.toX(wa[0]), map.toY(wa[1]), map.toX(wb[0]), map.toY(wb[1]),
            5.8, '#cf5238', 'rgba(207,82,56,0.3)', 1
          );
        }
      }

      /* Scissor braces 剪刀苗 */
      ctx.save();
      if (st.mode === 'braces') {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(146, 182, 170, 0.25)';
      } else {
        ctx.strokeStyle = '#8eb3a7';
      }
      ctx.lineWidth = 2.4;
      [[-9.48, 4.03, -4.74, 5.90], [9.48, 4.03, 4.74, 5.90]].forEach(function (seg) {
        var sA = deformPoint(seg[0], seg[1], met);
        var sB = deformPoint(seg[2], seg[3], met);
        ctx.beginPath();
        ctx.moveTo(map.toX(sA[0]), map.toY(sA[1]));
        ctx.lineTo(map.toX(sB[0]), map.toY(sB[1]));
        ctx.stroke();
      });
      ctx.restore();

      /* Nodes & Nail Stress Concentration Rings */
      NODES.forEach(function (nd, idx) {
        var dp = deformPoint(nd[0], nd[1], met);
        var nx = map.toX(dp[0]), ny = map.toY(dp[1]);
        if (st.mode === 'nails') {
          var pulse = 10 + Math.sin(t * 6 + idx) * 4;
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 84, 64, 0.72)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(nx, ny, pulse, 0, Math.PI * 2);
          ctx.stroke();
          /* Crack starburst lines */
          ctx.beginPath();
          ctx.moveTo(nx - 11, ny - 6); ctx.lineTo(nx + 10, ny + 7);
          ctx.moveTo(nx - 8, ny + 8); ctx.lineTo(nx + 9, ny - 7);
          ctx.stroke();
          /* Metallic nail head */
          ctx.fillStyle = '#c8d0d8';
          ctx.fillRect(nx - 3, ny - 8, 6, 16);
          ctx.restore();
        } else {
          ctx.fillStyle = '#0d0b09';
          ctx.strokeStyle = '#f2e8d5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(nx, ny, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      });

      /* Flowing force particles into banks */
      st.particles.forEach(function (pt) {
        pt.t = (pt.t + pt.speed * 0.016) % 1;
        var xm = pt.dir * pt.t * 14.5;
        var ym = 5.90 - Math.pow(pt.t, 1.4) * 4.80;
        var dp = deformPoint(xm, ym, met);
        ctx.fillStyle = st.mode === 'normal' ? '#ffd38b' : '#ff6b52';
        ctx.beginPath();
        ctx.arc(map.toX(dp[0]), map.toY(dp[1]), 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      /* Draggable Load Carriage on Deck */
      var loadPt = deformPoint(st.loadX, 6.25, met);
      var lx = map.toX(loadPt[0]);
      var ly = map.toY(loadPt[1]);
      var boxW = 34 + st.loadTons * 1.4;
      var boxH = 22 + st.loadTons * 1.2;

      ctx.save();
      ctx.shadowColor = 'rgba(207, 82, 56, 0.65)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#cf5238';
      ctx.strokeStyle = '#f2e8d5';
      ctx.lineWidth = 1.6;
      ctx.fillRect(lx - boxW * 0.5, ly - boxH - 4, boxW, boxH);
      ctx.strokeRect(lx - boxW * 0.5, ly - boxH - 4, boxW, boxH);
      ctx.shadowBlur = 0;

      /* Downward load force arrow */
      ctx.strokeStyle = '#ffd38b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, ly + 2);
      ctx.lineTo(lx, ly + 28);
      ctx.lineTo(lx - 5, ly + 21);
      ctx.moveTo(lx, ly + 28);
      ctx.lineTo(lx + 5, ly + 21);
      ctx.stroke();

      ctx.fillStyle = '#fff5e4';
      ctx.font = '600 11px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(st.loadTons.toFixed(1) + 't', lx, ly - boxH * 0.5);
      ctx.restore();

      /* Bottom Schematic Thrust Vector Arrows at Abutments */
      [-1, 1].forEach(function (side) {
        var val = side < 0 ? met.thrustL : met.thrustR;
        var ax = map.toX(side * 14.5);
        var ay = map.toY(1.10);
        var vecLen = Math.min(72, 24 + val * 0.38);
        ctx.save();
        ctx.strokeStyle = st.mode === 'normal' ? '#d8a363' : '#ff6b52';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + side * vecLen, ay + vecLen * 0.38);
        ctx.stroke();
        ctx.fillStyle = '#f2e8d5';
        ctx.font = '11px ui-monospace, Consolas, monospace';
        ctx.textAlign = side < 0 ? 'right' : 'left';
        ctx.fillText(Math.round(val) + ' kN', ax + side * 6, ay - 14);
        ctx.restore();
      });
    }

    requestAnimationFrame(render);
    return {
      setMode: function (m) { st.mode = m || 'normal'; },
      setLoadTons: function (v) { st.loadTons = Math.max(1, Math.min(12, Number(v) || 6)); },
      reset: function () {
        st.mode = 'normal';
        st.targetLoadX = 0;
        st.loadTons = 6.0;
      }
    };
  }
})(window);
