/*!
 * Beijian Bridge Showcase — Authentic Real-Scene Procedural PBR Material & IBL Engine (V7)
 * Faithfully calibrated from real Taishun Sixi Beijian Bridge photography:
 *   - Raw weathered silver-ochre natural Chinese fir (原木沧桑杉木) for corridor frame & bridgehead houses
 *   - Weathered vertical cinnabar-oxide wind-rain sheathing planks (风化朱红竖板风雨衣)
 *   - Moss-patinated dark Xiao-Qing-Wa clay roof tiles (青苔小青瓦)
 *   - Painted azure-blue & golden-ochre sculpted ridge frieze (二龙戏珠彩绘正脊)
 *   - Three-bay shrine lime-white wainscot & deep maroon carved latticework (素白护墙 + 深枣红雕花格扇)
 *   - Draped festive crimson silk festoons (廊内喜庆红绸幔)
 *   - Mossy irregular flagstone/cobblestone bridgehead plazas & Southern Zhejiang vernacular lime walls
 */
(function (global) {
  'use strict';

  var CACHE = {};

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function configureTex(tex, THREE, rx, ry, isColor) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx || 1, ry || 1);
    tex.anisotropy = 4;
    if (isColor) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---------- 1. Rich Wood Grain (Weathered Raw Cedar / Oxide-Red Sheathing / Aged Timber) ---------- */
  function createWoodTextures(THREE, opts) {
    opts = opts || {};
    var key = 'wood_' + (opts.name || 'cedar');
    if (CACHE[key]) return CACHE[key];

    var W = 512, H = 512;
    var cCol = makeCanvas(W, H), gCol = cCol.getContext('2d');
    var cBump = makeCanvas(W, H), gBump = cBump.getContext('2d');
    var cRough = makeCanvas(W, H), gRough = cRough.getContext('2d');
    var rng = mulberry32(opts.seed || 104729);

    var base = opts.base || '#9d744c';
    var dark = opts.dark || '#5f3e22';
    var light = opts.light || '#be976d';
    var planks = opts.planks || 0;
    var lacquer = !!opts.lacquer;
    var weathered = !!opts.weathered;

    gCol.fillStyle = base;
    gCol.fillRect(0, 0, W, H);
    gBump.fillStyle = '#808080';
    gBump.fillRect(0, 0, W, H);
    gRough.fillStyle = lacquer ? '#767676' : '#d2d2d2';
    gRough.fillRect(0, 0, W, H);

    // Per-board tonal & weathering variation for vertical timber plank walls & red sheathing
    if (planks > 0) {
      var pw = W / planks;
      for (var p = 0; p < planks; p++) {
        var shade = (rng() - 0.48) * (weathered ? 0.24 : 0.14);
        gCol.fillStyle = shade > 0
          ? 'rgba(245,232,212,' + shade.toFixed(3) + ')'
          : 'rgba(24,16,10,' + (-shade).toFixed(3) + ')';
        gCol.fillRect(p * pw, 0, pw, H);

        // Occasional sun-bleached grey-brown weathered board on exterior red sheathing!
        if (opts.fadeSpots && rng() < 0.36) {
          var fg = gCol.createLinearGradient(p * pw, 0, p * pw, H);
          fg.addColorStop(0, 'rgba(98,86,74,0.34)');
          fg.addColorStop(0.55, 'rgba(112,92,76,0.16)');
          fg.addColorStop(1, 'rgba(54,40,32,0.42)');
          gCol.fillStyle = fg;
          gCol.fillRect(p * pw, 0, pw, H);
        }
      }
    }

    // Long fibrous grain streaks (vertical along Y)
    for (var i = 0; i < 460; i++) {
      var x = rng() * W;
      var w = 0.6 + rng() * 2.3;
      var alpha = (lacquer ? 0.04 : 0.09) + rng() * (lacquer ? 0.08 : 0.18);
      var isDark = rng() < 0.60;
      gCol.strokeStyle = isDark ? dark : light;
      gCol.globalAlpha = alpha;
      gCol.lineWidth = w;
      gCol.beginPath();
      var phase = rng() * Math.PI * 2;
      var freq = 0.012 + rng() * 0.018;
      var amp = 1.4 + rng() * 4.0;
      for (var y = 0; y <= H; y += 16) {
        var xx = x + Math.sin(y * freq + phase) * amp;
        if (y === 0) gCol.moveTo(xx, y); else gCol.lineTo(xx, y);
      }
      gCol.stroke();

      gBump.strokeStyle = isDark ? '#545454' : '#a8a8a8';
      gBump.globalAlpha = alpha * 0.9;
      gBump.lineWidth = w;
      gBump.beginPath();
      for (y = 0; y <= H; y += 16) {
        xx = x + Math.sin(y * freq + phase) * amp;
        if (y === 0) gBump.moveTo(xx, y); else gBump.lineTo(xx, y);
      }
      gBump.stroke();
    }
    gCol.globalAlpha = 1;
    gBump.globalAlpha = 1;

    // Subtle rain-drip & mossy patina streaks near top/bottom of weathered timber
    if (weathered) {
      for (var m = 0; m < 48; m++) {
        var mx = rng() * W, my = rng() * H, mr = 18 + rng() * 62;
        var mg = gCol.createRadialGradient(mx, my, 0, mx, my, mr);
        mg.addColorStop(0, rng() < 0.55 ? 'rgba(30,26,20,0.14)' : 'rgba(210,204,192,0.12)');
        mg.addColorStop(1, 'rgba(0,0,0,0)');
        gCol.fillStyle = mg;
        gCol.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
      }
    }

    // Crisp vertical plank seams
    if (planks > 0) {
      var pw2 = W / planks;
      for (var p2 = 0; p2 < planks; p2++) {
        var sx = Math.round(p2 * pw2);
        gCol.fillStyle = 'rgba(18,12,8,0.62)';
        gCol.fillRect(sx, 0, 2.5, H);
        gBump.fillStyle = '#121212';
        gBump.fillRect(sx, 0, 3, H);
        gRough.fillStyle = '#ffffff';
        gRough.fillRect(sx, 0, 3, H);
      }
    }

    var res = {
      map: configureTex(new THREE.CanvasTexture(cCol), THREE, opts.rx || 1, opts.ry || 1, true),
      bumpMap: configureTex(new THREE.CanvasTexture(cBump), THREE, opts.rx || 1, opts.ry || 1, false),
      roughnessMap: configureTex(new THREE.CanvasTexture(cRough), THREE, opts.rx || 1, opts.ry || 1, false)
    };
    CACHE[key] = res;
    return res;
  }

  /* ---------- 2. Authentic Moss-Patinated Xiao-Qing-Wa (青苔小青瓦) ---------- */
  function createTileTextures(THREE, opts) {
    opts = opts || {};
    var key = 'tile_' + (opts.name || 'main');
    if (CACHE[key]) return CACHE[key];

    var W = 512, H = 512;
    var cCol = makeCanvas(W, H), gCol = cCol.getContext('2d');
    var cBump = makeCanvas(W, H), gBump = cBump.getContext('2d');
    var cRough = makeCanvas(W, H), gRough = cRough.getContext('2d');
    var rng = mulberry32(opts.seed || 99371);

    var cols = 16;
    var rows = 20;
    var cw = W / cols;
    var rh = H / rows;

    gCol.fillStyle = '#2d3236';
    gCol.fillRect(0, 0, W, H);
    gBump.fillStyle = '#707070';
    gBump.fillRect(0, 0, W, H);
    gRough.fillStyle = '#b4b4b4';
    gRough.fillRect(0, 0, W, H);

    for (var c = 0; c < cols; c++) {
      var x0 = c * cw;
      var cylGrad = gCol.createLinearGradient(x0, 0, x0 + cw, 0);
      cylGrad.addColorStop(0.00, '#161a1d');
      cylGrad.addColorStop(0.20, '#3b4045');
      cylGrad.addColorStop(0.45, '#54595d');
      cylGrad.addColorStop(0.72, '#353a3e');
      cylGrad.addColorStop(0.90, '#1e2226');
      cylGrad.addColorStop(1.00, '#121518');
      gCol.fillStyle = cylGrad;
      gCol.fillRect(x0, 0, cw, H);

      var bGrad = gBump.createLinearGradient(x0, 0, x0 + cw, 0);
      bGrad.addColorStop(0.00, '#161616');
      bGrad.addColorStop(0.25, '#a8a8a8');
      bGrad.addColorStop(0.46, '#f4f4f4');
      bGrad.addColorStop(0.72, '#969696');
      bGrad.addColorStop(1.00, '#141414');
      gBump.fillStyle = bGrad;
      gBump.fillRect(x0, 0, cw, H);

      for (var r = 0; r < rows; r++) {
        var y0 = r * rh;
        var tint = (rng() - 0.48) * 32;
        gCol.fillStyle = tint > 0
          ? 'rgba(182,188,180,' + (tint / 200).toFixed(3) + ')'
          : 'rgba(12,14,16,' + (-tint / 135).toFixed(3) + ')';
        gCol.fillRect(x0 + 1, y0, cw - 2, rh);

        // Strong dark overlapping clay tile lip
        gCol.fillStyle = 'rgba(10,12,14,0.68)';
        gCol.fillRect(x0, y0 + rh - 2.6, cw, 2.6);
        gCol.fillStyle = 'rgba(205,210,202,0.18)';
        gCol.fillRect(x0 + 2, y0 + 0.6, cw - 4, 1.2);

        gBump.fillStyle = '#121212';
        gBump.fillRect(x0, y0 + rh - 2.4, cw, 2.4);

        // Authentic Taishun humid mountain green moss & golden-ochre lichen in tile troughs (seen in 17-39-30.jpg!)
        if (rng() < 0.44) {
          var isOchre = rng() < 0.25;
          gCol.fillStyle = isOchre
            ? 'rgba(138,128,74,' + (0.14 + rng() * 0.20).toFixed(3) + ')'
            : 'rgba(66,94,50,' + (0.16 + rng() * 0.26).toFixed(3) + ')';
          gCol.fillRect(x0, y0, 7, rh);
          gCol.fillRect(x0 + cw - 7, y0, 7, rh);
        }

        var rVal = Math.floor(145 + rng() * 80);
        gRough.fillStyle = 'rgb(' + rVal + ',' + rVal + ',' + rVal + ')';
        gRough.fillRect(x0, y0, cw, rh);
      }
    }

    var res = {
      map: configureTex(new THREE.CanvasTexture(cCol), THREE, opts.rx || 4, opts.ry || 2, true),
      bumpMap: configureTex(new THREE.CanvasTexture(cBump), THREE, opts.rx || 4, opts.ry || 2, false),
      roughnessMap: configureTex(new THREE.CanvasTexture(cRough), THREE, opts.rx || 4, opts.ry || 2, false)
    };
    CACHE[key] = res;
    return res;
  }

  /* ---------- 2B. Authentic Painted & Sculpted Ridge Frieze (二龙戏珠彩绘正脊灰塑, matching 17-39-30.jpg!) ---------- */
  function createRidgeFriezeTexture(THREE) {
    if (CACHE.ridgeFrieze) return CACHE.ridgeFrieze;
    var W = 1024, H = 128;
    var c = makeCanvas(W, H), g = c.getContext('2d');

    // Deep azure mineral blue frieze ground
    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e69a8');
    bg.addColorStop(0.5, '#2b82c4');
    bg.addColorStop(1, '#1a568a');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Top & bottom vermilion clay ridge moldings (红泥灰塑脊边)
    g.fillStyle = '#b43424';
    g.fillRect(0, 0, W, 18);
    g.fillRect(0, H - 22, W, 22);
    g.fillStyle = '#e8d8b8';
    g.fillRect(0, 18, W, 4);
    g.fillRect(0, H - 26, W, 4);

    // 5 traditional golden-ochre scroll cartouche panels across the ridge!
    var panels = [
      { x: 18,  w: 176 },
      { x: 214, w: 182 },
      { x: 416, w: 192 },
      { x: 628, w: 182 },
      { x: 830, w: 176 }
    ];
    panels.forEach(function (pn, idx) {
      // Ornate golden-yellow cartouche panel with scalloped corners
      g.fillStyle = '#dfa834';
      g.fillRect(pn.x + 8, 26, pn.w - 16, H - 56);
      g.beginPath();
      g.ellipse(pn.x + 12, H * 0.5, 12, (H - 56) * 0.5, 0, 0, Math.PI * 2);
      g.ellipse(pn.x + pn.w - 12, H * 0.5, 12, (H - 56) * 0.5, 0, 0, Math.PI * 2);
      g.fill();

      // White mineral border outline around cartouche
      g.strokeStyle = '#f2ede0';
      g.lineWidth = 3;
      g.strokeRect(pn.x + 6, 26, pn.w - 12, H - 56);

      // Folk ink-and-color painted bamboo/cloud/mountain vignettes inside each cartouche
      g.strokeStyle = '#2c3c28';
      g.lineWidth = 3;
      for (var s = 0; s < 5; s++) {
        var bx = pn.x + 28 + s * ((pn.w - 56) / 4);
        g.beginPath();
        g.moveTo(bx, H - 34);
        g.quadraticCurveTo(bx + (idx % 2 ? 12 : -10), H * 0.52, bx + (s % 2 ? 18 : -14), 34 + (s % 3) * 8);
        g.stroke();
      }
      // Red/white floral dots
      g.fillStyle = '#c83e2a';
      g.beginPath();
      g.arc(pn.x + pn.w * 0.35, H * 0.48, 6, 0, Math.PI * 2);
      g.arc(pn.x + pn.w * 0.68, H * 0.54, 5, 0, Math.PI * 2);
      g.fill();
    });

    // Subtle weathering patina so it looks 200 years old, not neon!
    var rng = mulberry32(43210);
    for (var i = 0; i < 600; i++) {
      g.fillStyle = rng() < 0.5 ? 'rgba(30,24,18,0.08)' : 'rgba(245,238,220,0.08)';
      g.fillRect(rng() * W, rng() * H, 2 + rng() * 5, 2 + rng() * 4);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    CACHE.ridgeFrieze = tex;
    return tex;
  }

  /* ---------- 3. Dry-Laid Ashlar & Mossy Rubble Granite Masonry ---------- */
  function createStoneTextures(THREE, opts) {
    opts = opts || {};
    var key = 'stone_' + (opts.name || 'granite');
    if (CACHE[key]) return CACHE[key];

    var W = 512, H = 512;
    var cCol = makeCanvas(W, H), gCol = cCol.getContext('2d');
    var cBump = makeCanvas(W, H), gBump = cBump.getContext('2d');
    var cRough = makeCanvas(W, H), gRough = cRough.getContext('2d');
    var rng = mulberry32(opts.seed || 77123);

    gCol.fillStyle = opts.cobble ? '#3a4a2b' : '#4a4c46';
    gCol.fillRect(0, 0, W, H);
    gBump.fillStyle = '#181818';
    gBump.fillRect(0, 0, W, H);
    gRough.fillStyle = '#dcdcdc';
    gRough.fillRect(0, 0, W, H);

    if (opts.cobble) {
      // Irregular mossy flagstone & river cobble plaza paving (matching 17-36-34.jpg!)
      var grid = 9;
      var cell = W / grid;
      for (var gy = 0; gy < grid; gy++) {
        for (var gx = 0; gx < grid; gx++) {
          var cx = (gx + 0.5 + (rng() - 0.5) * 0.25) * cell;
          var cy = (gy + 0.5 + (rng() - 0.5) * 0.25) * cell;
          var rw = cell * (0.38 + rng() * 0.14);
          var rh = cell * (0.36 + rng() * 0.14);
          var baseL = 112 + Math.floor(rng() * 52);
          var warm = Math.floor((rng() - 0.4) * 20);
          gCol.fillStyle = 'rgb(' + (baseL + warm) + ',' + (baseL + 4) + ',' + (baseL - warm * 0.5) + ')';
          gCol.beginPath();
          gCol.ellipse(cx, cy, rw, rh, rng() * Math.PI, 0, Math.PI * 2);
          gCol.fill();

          var bh = 165 + Math.floor(rng() * 65);
          gBump.fillStyle = 'rgb(' + bh + ',' + bh + ',' + bh + ')';
          gBump.beginPath();
          gBump.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
          gBump.fill();
        }
      }
      // Lush moss & clover growing between plaza stones
      for (var gm = 0; gm < 45; gm++) {
        var mx = rng() * W, my = rng() * H, mr = 10 + rng() * 28;
        var mg = gCol.createRadialGradient(mx, my, 1, mx, my, mr);
        mg.addColorStop(0, 'rgba(72,110,44,0.46)');
        mg.addColorStop(1, 'rgba(0,0,0,0)');
        gCol.fillStyle = mg;
        gCol.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
      }
    } else {
      var courses = 8;
      var ch = H / courses;
      for (var row = 0; row < courses; row++) {
        var y = row * ch;
        var x = (row % 2) * -36;
        while (x < W) {
          var bw = 60 + Math.floor(rng() * 72);
          var gap = 3.5;
          var baseL = 106 + Math.floor(rng() * 44);
          var warm = Math.floor((rng() - 0.42) * 18);
          var moss = opts.mossy && rng() < 0.38 ? 16 : 0;
          var r = Math.min(255, Math.max(0, baseL + warm - moss * 0.5));
          var g = Math.min(255, Math.max(0, baseL + moss * 0.45));
          var b = Math.min(255, Math.max(0, baseL - warm * 0.6 - moss * 0.7));

          gCol.fillStyle = 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
          gCol.fillRect(x + gap, y + gap, bw - gap * 2, ch - gap * 2);
          gCol.fillStyle = 'rgba(235,232,220,0.16)';
          gCol.fillRect(x + gap, y + gap, bw - gap * 2, 3);
          gCol.fillStyle = 'rgba(18,20,18,0.30)';
          gCol.fillRect(x + gap, y + ch - gap - 3, bw - gap * 2, 3);

          var bh2 = 155 + Math.floor(rng() * 75);
          gBump.fillStyle = 'rgb(' + bh2 + ',' + bh2 + ',' + bh2 + ')';
          gBump.fillRect(x + gap, y + gap, bw - gap * 2, ch - gap * 2);
          x += bw;
        }
      }
      if (opts.mossy) {
        for (var ms = 0; ms < 30; ms++) {
          var mx2 = rng() * W, my2 = rng() * H, mr2 = 14 + rng() * 38;
          var mg2 = gCol.createRadialGradient(mx2, my2, 2, mx2, my2, mr2);
          mg2.addColorStop(0, 'rgba(56,88,42,0.44)');
          mg2.addColorStop(0.6, 'rgba(42,68,34,0.18)');
          mg2.addColorStop(1, 'rgba(0,0,0,0)');
          gCol.fillStyle = mg2;
          gCol.fillRect(mx2 - mr2, my2 - mr2, mr2 * 2, mr2 * 2);
        }
      }
    }

    for (var s = 0; s < 4800; s++) {
      var sx = rng() * W, sy = rng() * H;
      var bright = rng() < 0.5;
      gCol.fillStyle = bright ? 'rgba(230,226,216,0.11)' : 'rgba(22,24,20,0.15)';
      gCol.fillRect(sx, sy, 1.5, 1.5);
    }

    var res = {
      map: configureTex(new THREE.CanvasTexture(cCol), THREE, opts.rx || 2, opts.ry || 2, true),
      bumpMap: configureTex(new THREE.CanvasTexture(cBump), THREE, opts.rx || 2, opts.ry || 2, false),
      roughnessMap: configureTex(new THREE.CanvasTexture(cRough), THREE, opts.rx || 2, opts.ry || 2, false)
    };
    CACHE[key] = res;
    return res;
  }

  /* ---------- 4. Deep Maroon Carved Shrine Lattice Doors (神龛深枣红雕花格扇, 17-36-12.jpg) ---------- */
  function createShrineLatticeTexture(THREE) {
    if (CACHE.shrineLattice) return CACHE.shrineLattice;
    var W = 256, H = 256;
    var c = makeCanvas(W, H), g = c.getContext('2d');
    var ca = makeCanvas(W, H), ga = ca.getContext('2d');

    // Dark recessed interior shadow behind open fretwork
    g.fillStyle = '#1c0c09';
    g.fillRect(0, 0, W, H);
    ga.fillStyle = '#ffffff';
    ga.fillRect(0, 0, W, H);

    // Rich deep burgundy-maroon carved timber frame & intricate Chinese ice-ray/diamond lattice
    g.fillStyle = '#68241e';
    g.strokeStyle = '#7c2e26';
    g.fillRect(0, 0, W, 18);
    g.fillRect(0, H - 18, W, 18);
    g.fillRect(0, 0, 18, H);
    g.fillRect(W - 18, 0, 18, H);
    g.fillRect(0, H * 0.72, W, 14);

    // Inner intricate fretwork bars
    g.lineWidth = 7;
    for (var x = 44; x < W - 20; x += 42) {
      g.beginPath(); g.moveTo(x, 18); g.lineTo(x, H - 18); g.stroke();
    }
    for (var y = 44; y < H - 20; y += 42) {
      g.beginPath(); g.moveTo(18, y); g.lineTo(W - 18, y); g.stroke();
    }
    // Decorative double-diamond fret motif in lower apron (seen in 17-36-12.jpg!)
    g.strokeStyle = '#c89b62';
    g.lineWidth = 4;
    for (var dx = 48; dx < W - 24; dx += 52) {
      g.beginPath();
      g.moveTo(dx, H * 0.78); g.lineTo(dx + 18, H * 0.86);
      g.lineTo(dx, H * 0.94); g.lineTo(dx - 18, H * 0.86);
      g.closePath(); g.stroke();
    }

    var map = new THREE.CanvasTexture(c);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;
    CACHE.shrineLattice = { map: map };
    return CACHE.shrineLattice;
  }

  /* ---------- 4B. Traditional Translucent Lattice Window (格扇窗 — Bridgehead / Village) ---------- */
  function createLatticeTexture(THREE) {
    if (CACHE.lattice) return CACHE.lattice;
    var W = 256, H = 512;
    var cCol = makeCanvas(W, H), g = cCol.getContext('2d');
    var cEm = makeCanvas(W, H), ge = cEm.getContext('2d');

    g.fillStyle = '#ddd0b6';
    g.fillRect(0, 0, W, H);
    ge.fillStyle = '#ffbe6c';
    ge.fillRect(0, 0, W, H);

    var pGrad = ge.createRadialGradient(W * 0.5, H * 0.45, 10, W * 0.5, H * 0.5, H * 0.55);
    pGrad.addColorStop(0, '#ffd898');
    pGrad.addColorStop(0.7, '#d4863a');
    pGrad.addColorStop(1, '#6e3a14');
    ge.fillStyle = pGrad;
    ge.fillRect(0, 0, W, H);

    function drawBars(ctx, col) {
      ctx.fillStyle = col;
      ctx.strokeStyle = col;
      ctx.fillRect(0, 0, W, 16);
      ctx.fillRect(0, H - 16, W, 16);
      ctx.fillRect(0, 0, 14, H);
      ctx.fillRect(W - 14, 0, 14, H);
      ctx.fillRect(0, H * 0.68, W, H * 0.32);
      ctx.fillRect(0, H * 0.16, W, 10);
      ctx.fillRect(0, H * 0.64, W, 12);
      ctx.lineWidth = 5;
      for (var x = 14; x < W - 14; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, H * 0.68); ctx.stroke();
      }
      for (var y = 16; y < H * 0.68; y += 32) {
        ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(W - 14, y); ctx.stroke();
      }
    }
    drawBars(g, '#5a4432');
    drawBars(ge, '#000000');

    var map = new THREE.CanvasTexture(cCol);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;
    var emMap = new THREE.CanvasTexture(cEm);
    emMap.encoding = THREE.sRGBEncoding;
    emMap.anisotropy = 4;

    CACHE.lattice = { map: map, emissiveMap: emMap };
    return CACHE.lattice;
  }

  /* ---------- 5. Authentic Weathered Mineral-Green & Gold Calligraphic Plaque (氣洽太初 / 威肅就坤, 17-36-12.jpg!) ---------- */
  function createPlaqueTexture(THREE, text, subtitle) {
    var key = 'plaque_v7_' + text;
    if (CACHE[key]) return CACHE[key];

    var W = 512, H = 192;
    var c = makeCanvas(W, H), g = c.getContext('2d');

    // Authentic weathered dark mineral-green lacquer ground (seen clearly on 氣洽太初 & 威肅就坤!)
    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#364d36');
    bg.addColorStop(0.5, '#2b3e2b');
    bg.addColorStop(1, '#243524');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Carved weathered cedar & antique gold outer frame
    g.strokeStyle = '#9e8452';
    g.lineWidth = 10;
    g.strokeRect(8, 8, W - 16, H - 16);
    g.strokeStyle = '#c8a654';
    g.lineWidth = 3;
    g.strokeRect(20, 20, W - 40, H - 40);

    // Antique gold traditional calligraphy
    g.fillStyle = '#e8c468';
    g.shadowColor = 'rgba(18,22,12,0.75)';
    g.shadowBlur = 5;
    g.font = 'bold 80px "KaiTi","STKaiti","Source Han Serif SC","Songti SC",serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, W * 0.5, H * 0.52);

    // Small vermilion seal stamp
    g.shadowBlur = 0;
    g.fillStyle = '#9c2e22';
    g.fillRect(42, H * 0.36, 20, 48);
    g.fillStyle = '#f2e4c8';
    g.font = 'bold 12px serif';
    g.fillText('泗', 52, H * 0.46);
    g.fillText('溪', 52, H * 0.56);

    if (subtitle) {
      g.fillStyle = '#c6a866';
      g.font = '14px "KaiTi","STKaiti",serif';
      g.fillText(subtitle, W - 52, H * 0.52);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    CACHE[key] = tex;
    return tex;
  }

  /* ---------- 6. Organic Foliage Cluster Sprite Card ---------- */
  function createLeafClusterTexture(THREE, variant) {
    var key = 'leaf_' + variant;
    if (CACHE[key]) return CACHE[key];

    var S = 256;
    var c = makeCanvas(S, S), g = c.getContext('2d');
    var rng = mulberry32(variant === 'maple' ? 55109 : (variant === 'bamboo' ? 88211 : 33401));
    g.clearRect(0, 0, S, S);

    var count = variant === 'bamboo' ? 44 : 80;
    for (var i = 0; i < count; i++) {
      var ang = rng() * Math.PI * 2;
      var rad = Math.pow(rng(), 0.58) * (S * 0.38);
      var x = S * 0.5 + Math.cos(ang) * rad;
      var y = S * 0.5 + Math.sin(ang) * rad;
      var rot = rng() * Math.PI * 2;
      var lw = variant === 'bamboo' ? 5 + rng() * 4 : 11 + rng() * 14;
      var lh = variant === 'bamboo' ? 28 + rng() * 20 : 18 + rng() * 18;

      var shade = 0.72 + rng() * 0.45;
      if (variant === 'maple') {
        var r = Math.min(255, (190 + rng() * 65) * shade) | 0;
        var gr = Math.min(255, (38 + rng() * 72) * shade) | 0;
        var b = Math.min(255, (20 + rng() * 26) * shade) | 0;
        g.fillStyle = 'rgba(' + r + ',' + gr + ',' + b + ',0.95)';
      } else if (variant === 'camphor') {
        var r2 = Math.min(255, (56 + rng() * 48) * shade) | 0;
        var gr2 = Math.min(255, (112 + rng() * 58) * shade) | 0;
        var b2 = Math.min(255, (40 + rng() * 32) * shade) | 0;
        g.fillStyle = 'rgba(' + r2 + ',' + gr2 + ',' + b2 + ',0.96)';
      } else {
        var r3 = Math.min(255, (64 + rng() * 42) * shade) | 0;
        var gr3 = Math.min(255, (124 + rng() * 56) * shade) | 0;
        var b3 = Math.min(255, (48 + rng() * 34) * shade) | 0;
        g.fillStyle = 'rgba(' + r3 + ',' + gr3 + ',' + b3 + ',0.95)';
      }

      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.beginPath();
      if (variant === 'maple') {
        g.moveTo(0, -lh * 0.65);
        g.lineTo(lw * 0.25, -lh * 0.18); g.lineTo(lw * 0.75, -lh * 0.28);
        g.lineTo(lw * 0.35, lh * 0.12);  g.lineTo(lw * 0.52, lh * 0.55);
        g.lineTo(0, lh * 0.3);           g.lineTo(-lw * 0.52, lh * 0.55);
        g.lineTo(-lw * 0.35, lh * 0.12); g.lineTo(-lw * 0.75, -lh * 0.28);
        g.lineTo(-lw * 0.25, -lh * 0.18);
        g.closePath();
      } else {
        g.moveTo(0, -lh * 0.5);
        g.quadraticCurveTo(lw * 0.65, 0, 0, lh * 0.5);
        g.quadraticCurveTo(-lw * 0.65, 0, 0, -lh * 0.5);
      }
      g.fill();
      g.restore();
    }

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    CACHE[key] = tex;
    return tex;
  }

  /* ---------- 7. Dynamic Procedural Equirectangular IBL (PMREM) ---------- */
  function createEnvironmentMap(THREE, renderer, preset) {
    var W = 256, H = 128;
    var c = makeCanvas(W, H), g = c.getContext('2d');

    var grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.00, preset.skyTop);
    grad.addColorStop(0.38, preset.skyMid);
    grad.addColorStop(0.50, preset.skyHorizon);
    grad.addColorStop(0.55, preset.groundBounce);
    grad.addColorStop(1.00, preset.groundDark);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    // High-contrast golden-hour sun glare + warm horizon bounce for realistic tile, water & gold IBL!
    var sx = W * (preset.sunU !== undefined ? preset.sunU : 0.34);
    var sy = H * (preset.sunV !== undefined ? preset.sunV : 0.43);
    var sg = g.createRadialGradient(sx, sy, 1, sx, sy, 54);
    sg.addColorStop(0.0, preset.sunGlow);
    sg.addColorStop(0.24, preset.sunHalo);
    sg.addColorStop(0.62, 'rgba(245, 165, 86, 0.22)');
    sg.addColorStop(1.0, 'rgba(0,0,0,0)');
    g.fillStyle = sg;
    g.fillRect(0, 0, W, H);

    var equirect = new THREE.CanvasTexture(c);
    equirect.mapping = THREE.EquirectangularReflectionMapping;
    equirect.encoding = THREE.sRGBEncoding;

    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var envRT = pmrem.fromEquirectangular(equirect);
    equirect.dispose();
    pmrem.dispose();
    return envRT;
  }

  /* ---------- 7B. Real High-Res PBR Texture Loader (Pixel-Aligned Albedo + Normal + Roughness) ---------- */
  function upgradeMaterialWithRealPBR(THREE, mat, opts) {
    if (!mat || !opts || !opts.albedo) return;
    var loader = new THREE.TextureLoader();
    var rx = opts.rx || 1;
    var ry = opts.ry || 1;
    var wrapS = opts.clampS ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    var wrapT = opts.clampT ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;

    function setup(tex, isColor) {
      tex.wrapS = wrapS;
      tex.wrapT = wrapT;
      tex.repeat.set(rx, ry);
      tex.anisotropy = 4;
      if (isColor) tex.encoding = THREE.sRGBEncoding;
      tex.needsUpdate = true;
      return tex;
    }

    loader.load(opts.albedo, function (tex) {
      mat.map = setup(tex, true);
      if (opts.onLoaded) opts.onLoaded(mat);
      mat.needsUpdate = true;
    }, undefined, function () {
      // Graceful fallback to procedural canvas texture
    });

    if (opts.normal) {
      loader.load(opts.normal, function (ntex) {
        mat.bumpMap = null;
        mat.normalMap = setup(ntex, false);
        mat.normalScale = new THREE.Vector2(opts.normalScale || 0.9, opts.normalScale || 0.9);
        mat.needsUpdate = true;
      }, undefined, function () {});
    }

    if (opts.rough) {
      loader.load(opts.rough, function (rtex) {
        mat.roughnessMap = setup(rtex, false);
        mat.needsUpdate = true;
      }, undefined, function () {});
    }
  }

  /* ---------- 7B2. Shared GPU Four-Season Snow Blanket Shader (Zero Extra Geometry, Lazy Snow Texture!) ---------- */
  var SEASON_UNIFORMS = {
    uSnowAmount: { value: 0.0 },
    uSnowTex:    { value: null },
    uSnowReady:  { value: 0.0 }
  };
  var _snowLoading = false;

  function ensureSnowTextureLoaded(THREE) {
    if (SEASON_UNIFORMS.uSnowReady.value > 0.5 || _snowLoading) return;
    _snowLoading = true;
    new THREE.TextureLoader().load('textures/snow_albedo.jpg', function (tex) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 4;
      SEASON_UNIFORMS.uSnowTex.value = tex;
      SEASON_UNIFORMS.uSnowReady.value = 1.0;
    }, undefined, function () {
      _snowLoading = false;
    });
  }

  function applySnowCover(mat, normalThresh, maxStrength, uvScale) {
    if (!mat) return;
    var nTh = normalThresh !== undefined ? normalThresh : 0.48;
    var mStr = maxStrength !== undefined ? maxStrength : 0.92;
    var uSc = uvScale !== undefined ? uvScale : 0.22;
    var prevCompile = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
    var prevKeyFn   = Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ? mat.customProgramCacheKey : null;

    mat.onBeforeCompile = function (shader, renderer) {
      if (prevCompile) prevCompile.call(this, shader, renderer);
      shader.uniforms.uSnowAmount = SEASON_UNIFORMS.uSnowAmount;
      shader.uniforms.uSnowTex    = SEASON_UNIFORMS.uSnowTex;
      shader.uniforms.uSnowReady  = SEASON_UNIFORMS.uSnowReady;
      shader.uniforms.uSnowThresh = { value: nTh };
      shader.uniforms.uSnowStr    = { value: mStr };
      shader.uniforms.uSnowScale  = { value: uSc };

      shader.vertexShader = 'varying vec3 vSnowWPos;\nvarying vec3 vSnowWNrm;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        [
          '#include <worldpos_vertex>',
          '  vec4 _swp = vec4(transformed, 1.0);',
          '  vec3 _swn = objectNormal;',
          '  #ifdef USE_INSTANCING',
          '    _swp = instanceMatrix * _swp;',
          '    _swn = mat3(instanceMatrix) * _swn;',
          '  #endif',
          '  vSnowWPos = (modelMatrix * _swp).xyz;',
          '  vSnowWNrm = normalize(mat3(modelMatrix) * _swn);'
        ].join('\n')
      );

      shader.fragmentShader = [
        'varying vec3 vSnowWPos;',
        'varying vec3 vSnowWNrm;',
        'uniform float uSnowAmount;',
        'uniform sampler2D uSnowTex;',
        'uniform float uSnowReady;',
        'uniform float uSnowThresh;',
        'uniform float uSnowStr;',
        'uniform float uSnowScale;'
      ].join('\n') + '\n' + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        [
          '#include <color_fragment>',
          '  float _snowM = 0.0;',
          '  if (uSnowAmount > 0.005 && vSnowWPos.y > 0.18) {',
          '    float upN = clamp(normalize(vSnowWNrm).y, 0.0, 1.0);',
          '    float drift = sin(vSnowWPos.x * 0.45 + vSnowWPos.z * 0.38) * 0.08 + cos(vSnowWPos.x * 1.15 - vSnowWPos.z * 0.92) * 0.05;',
          '    float sMask = smoothstep(uSnowThresh - 0.14 + drift, uSnowThresh + 0.24 + drift, upN);',
          '    // Keep tile crevices / dark cracks subtly peeking through fresh snow!',
          '    float lumUnder = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));',
          '    float ridgeHold = smoothstep(0.02, 0.18, lumUnder) * 0.28 + 0.72;',
          '    _snowM = clamp(sMask * ridgeHold * uSnowAmount * uSnowStr, 0.0, 0.95);',
          '    vec3 snowCol = vec3(0.82, 0.87, 0.93);',
          '    if (uSnowReady > 0.5) {',
          '      snowCol = pow(texture2D(uSnowTex, vSnowWPos.xz * uSnowScale).rgb, vec3(2.2)) * 1.08;',
          '    }',
          '    diffuseColor.rgb = mix(diffuseColor.rgb, snowCol, _snowM);',
          '  }'
        ].join('\n')
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        [
          '#include <roughnessmap_fragment>',
          '  roughnessFactor = mix(roughnessFactor, 0.82, _snowM);'
        ].join('\n')
      );
    };
    mat.customProgramCacheKey = function () {
      return (prevKeyFn ? prevKeyFn.call(this) + '_' : '') + 'snow_' + nTh + '_' + mStr;
    };
  }

  /* ---------- 7C. Shared Acoustic Creek Caustics & Waterline Wetness Shaders ---------- */
  var CAUSTIC_UNIFORMS = {
    uCausticTime:   { value: 0.0 },
    uCausticEnergy: { value: 0.16 },
    uCausticColor:  { value: null },
    uCausticNodeX:  { value: 0.0 }
  };

  var GLSL_CAUSTICS_FN = [
    'float creekCaustics(vec2 uv, float t) {',
    '  vec2 p = uv * 0.58;',
    '  float a = sin(p.x * 1.7 + t * 1.15 + sin(p.y * 1.4 - t * 0.85));',
    '  float b = cos(p.y * 1.9 - t * 1.05 + cos(p.x * 1.5 + t * 0.92));',
    '  float c = sin((p.x + p.y) * 1.35 + t * 0.78);',
    '  float net1 = 1.0 - abs(a + b) * 0.52;',
    '  float net2 = 1.0 - abs(b - c) * 0.55;',
    '  return pow(clamp(max(net1, net2), 0.0, 1.0), 5.2);',
    '}'
  ].join('\n');

  function applyWaterlineWetness(mat, wetTopY, darkFactor, addPierCaustics) {
    if (!mat) return;
    var topY = wetTopY || 1.45;
    var darkF = darkFactor || 0.46;
    var withCaustics = !!addPierCaustics;
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uWetTopY = { value: topY };
      shader.uniforms.uWetDark = { value: darkF };
      shader.uniforms.uCausticTime   = CAUSTIC_UNIFORMS.uCausticTime;
      shader.uniforms.uCausticEnergy = CAUSTIC_UNIFORMS.uCausticEnergy;
      shader.uniforms.uCausticColor  = CAUSTIC_UNIFORMS.uCausticColor;
      shader.uniforms.uCausticNodeX  = CAUSTIC_UNIFORMS.uCausticNodeX;

      shader.vertexShader = 'varying vec3 vWetWorldPos;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n  vWetWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
      shader.fragmentShader =
        'varying vec3 vWetWorldPos;\nuniform float uWetTopY;\nuniform float uWetDark;\n' +
        'uniform float uCausticTime;\nuniform float uCausticEnergy;\nuniform vec3 uCausticColor;\nuniform float uCausticNodeX;\n' +
        (withCaustics ? GLSL_CAUSTICS_FN + '\n' : '') +
        shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' +
        '  float wetWave = sin(vWetWorldPos.x * 0.45 + vWetWorldPos.z * 0.35) * 0.16 + cos(vWetWorldPos.x * 1.1 - vWetWorldPos.z * 0.8) * 0.08;\n' +
        '  float wetBand = 1.0 - smoothstep(-0.15, uWetTopY + wetWave, vWetWorldPos.y);\n' +
        '  diffuseColor.rgb *= mix(1.0, uWetDark, wetBand);'
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n' +
        '  roughnessFactor = mix(roughnessFactor, 0.30, wetBand * 0.85);'
      );
      if (withCaustics) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n' +
          '  if (uCausticEnergy > 0.01 && vWetWorldPos.y > -0.1 && vWetWorldPos.y < 5.6) {\n' +
          '    float cHeight = smoothstep(0.0, 0.65, vWetWorldPos.y) * (1.0 - smoothstep(1.8, 5.4, vWetWorldPos.y));\n' +
          '    float cPat = creekCaustics(vec2(vWetWorldPos.x + vWetWorldPos.z * 0.7, vWetWorldPos.y * 1.45), uCausticTime);\n' +
          '    totalEmissiveRadiance += uCausticColor * cPat * cHeight * uCausticEnergy * 0.46;\n' +
          '  }'
        );
      }
    };
    mat.customProgramCacheKey = function () { return 'waterline_wet_' + topY + (withCaustics ? '_c' : ''); };
  }

  /* Acoustic Creek Water Caustics Projected Upward onto the 29m Timber Arch Soffit & Woven Ribs! */
  function applyArchWaterCaustics(mat, strength) {
    if (!mat) return;
    var str = strength || 0.75;
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uCausticTime   = CAUSTIC_UNIFORMS.uCausticTime;
      shader.uniforms.uCausticEnergy = CAUSTIC_UNIFORMS.uCausticEnergy;
      shader.uniforms.uCausticColor  = CAUSTIC_UNIFORMS.uCausticColor;
      shader.uniforms.uCausticNodeX  = CAUSTIC_UNIFORMS.uCausticNodeX;
      shader.uniforms.uCausticStr    = { value: str };

      shader.vertexShader = 'varying vec3 vCausWPos;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n  vCausWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
      shader.fragmentShader =
        'varying vec3 vCausWPos;\nuniform float uCausticTime;\nuniform float uCausticEnergy;\n' +
        'uniform vec3 uCausticColor;\nuniform float uCausticNodeX;\nuniform float uCausticStr;\n' +
        GLSL_CAUSTICS_FN + '\n' + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n' +
        '  if (uCausticEnergy > 0.01 && abs(vCausWPos.x) < 15.2 && vCausWPos.y > 4.2 && vCausWPos.y < 11.4) {\n' +
        '    float nodeFocus = 0.65 + 0.75 * exp(-pow((vCausWPos.x - uCausticNodeX) * 0.16, 2.0));\n' +
        '    float pat1 = creekCaustics(vCausWPos.xz * 1.45, uCausticTime);\n' +
        '    float pat2 = creekCaustics(vCausWPos.xz * 2.25 + vec2(3.1, -1.7), uCausticTime * 1.32);\n' +
        '    float caust = (pat1 * 0.68 + pat2 * 0.42) * nodeFocus;\n' +
        '    totalEmissiveRadiance += uCausticColor * caust * uCausticEnergy * uCausticStr;\n' +
        '  }'
      );
    };
    mat.customProgramCacheKey = function () { return 'arch_water_caustics_' + str; };
  }

  /* ---------- 8. Authentic Material Palette for Real Beijian Bridge ---------- */
  function buildBridgePalette(THREE) {
    var tSan = createWoodTextures(THREE, { name: 'san_cedar', base: '#b58d5e', dark: '#6d4b2a', light: '#d6b68a', weathered: true, seed: 101 });
    var tWu  = createWoodTextures(THREE, { name: 'wu_timber', base: '#9b6442', dark: '#54301b', light: '#c28b64', weathered: true, seed: 202 });
    // Authentic silver-ochre weathered raw cedar for interior columns, beams, rafters & bridgehead houses!
    var tRawCedar = createWoodTextures(THREE, { name: 'raw_cedar', base: '#9e8c72', dark: '#5f5140', light: '#c2b298', weathered: true, seed: 311 });
    var tRawWall  = createWoodTextures(THREE, { name: 'raw_wall', base: '#9a876c', dark: '#5b4d3c', light: '#bfb096', planks: 12, weathered: true, rx: 1, ry: 1, seed: 312 });
    // Iconic weathered vertical cinnabar/oxide-red wind-rain plank sheathing (17-34-18.jpg!)
    var tRedSheath = createWoodTextures(THREE, { name: 'red_sheath', base: '#8e3a2b', dark: '#4d1f16', light: '#b35542', planks: 16, weathered: true, fadeSpots: true, rx: 6, ry: 1, seed: 415 });
    var tDark = createWoodTextures(THREE, { name: 'dark_oak', base: '#58493a', dark: '#2c231a', light: '#7d6b57', weathered: true, seed: 303 });
    var tDeck = createWoodTextures(THREE, { name: 'deck_plank', base: '#7f7160', dark: '#463d33', light: '#a39582', planks: 9, weathered: true, rx: 1, ry: 4, seed: 505 });
    // Shrine lime-whitewashed vertical wainscot panels (17-36-12.jpg)
    var tShrineWhite = createWoodTextures(THREE, { name: 'shrine_white', base: '#d8d2c6', dark: '#9e9688', light: '#eeeae0', planks: 10, weathered: true, seed: 618 });
    // Shrine deep burgundy-maroon lacquered timber (17-36-12.jpg)
    var tShrineMaroon = createWoodTextures(THREE, { name: 'shrine_maroon', base: '#6e2520', dark: '#38100d', light: '#8f3932', lacquer: true, weathered: true, seed: 619 });

    var tTile = createTileTextures(THREE, { name: 'roof_tile', rx: 12, ry: 2.2, seed: 707 });
    var tTileSmall = createTileTextures(THREE, { name: 'roof_tile_sm', rx: 4, ry: 1.6, seed: 708 });
    var tRidgeFrieze = createRidgeFriezeTexture(THREE);
    var tStone = createStoneTextures(THREE, { name: 'granite_moss', mossy: true, rx: 2, ry: 1.5, seed: 808 });
    var tStep = createStoneTextures(THREE, { name: 'granite_step', mossy: false, rx: 1.5, ry: 1, seed: 809 });
    var tCobble = createStoneTextures(THREE, { name: 'cobble_plaza', cobble: true, rx: 6, ry: 6, seed: 812 });
    var tLat = createLatticeTexture(THREE);
    var tShrineLat = createShrineLatticeTexture(THREE);

    var palette = {
      // Woven Arch Systems
      archSan: new THREE.MeshStandardMaterial({
        map: tSan.map, bumpMap: tSan.bumpMap, bumpScale: 0.04, roughnessMap: tSan.roughnessMap,
        roughness: 0.82, metalness: 0.03, envMapIntensity: 0.8
      }),
      archWu: new THREE.MeshStandardMaterial({
        map: tWu.map, bumpMap: tWu.bumpMap, bumpScale: 0.045, roughnessMap: tWu.roughnessMap,
        roughness: 0.84, metalness: 0.03, envMapIntensity: 0.8
      }),
      archLock: new THREE.MeshStandardMaterial({
        map: tDark.map, bumpMap: tDark.bumpMap, bumpScale: 0.05, roughnessMap: tDark.roughnessMap,
        roughness: 0.86, metalness: 0.04, envMapIntensity: 0.75
      }),
      pegWood: new THREE.MeshStandardMaterial({
        color: 0xc8a472, roughness: 0.72, metalness: 0.04
      }),
      // Authentic Raw Weathered Cedar & Iconic Red Sheathing
      rawCedar: new THREE.MeshStandardMaterial({
        color: 0xc8beb0,
        map: tRawCedar.map, bumpMap: tRawCedar.bumpMap, bumpScale: 0.04, roughnessMap: tRawCedar.roughnessMap,
        roughness: 0.90, metalness: 0.01, envMapIntensity: 0.36
      }),
      rawWall: new THREE.MeshStandardMaterial({
        color: 0xc2b7a8,
        map: tRawWall.map, bumpMap: tRawWall.bumpMap, bumpScale: 0.045, roughnessMap: tRawWall.roughnessMap,
        roughness: 0.92, metalness: 0.01, envMapIntensity: 0.34
      }),
      redSheathing: new THREE.MeshStandardMaterial({
        map: tRedSheath.map, bumpMap: tRedSheath.bumpMap, bumpScale: 0.045, roughnessMap: tRedSheath.roughnessMap,
        roughness: 0.82, metalness: 0.03, side: THREE.DoubleSide, envMapIntensity: 0.82
      }),
      upperSheathing: new THREE.MeshStandardMaterial({
        map: tDark.map, bumpMap: tDark.bumpMap, bumpScale: 0.05, roughnessMap: tDark.roughnessMap,
        roughness: 0.86, metalness: 0.02, side: THREE.DoubleSide, envMapIntensity: 0.78
      }),
      vermilion: new THREE.MeshStandardMaterial({
        map: tShrineMaroon.map, bumpMap: tShrineMaroon.bumpMap, bumpScale: 0.025, roughnessMap: tShrineMaroon.roughnessMap,
        roughness: 0.62, metalness: 0.05, envMapIntensity: 0.92
      }),
      agedWood: new THREE.MeshStandardMaterial({
        map: tDark.map, bumpMap: tDark.bumpMap, bumpScale: 0.038, roughnessMap: tDark.roughnessMap,
        roughness: 0.84, metalness: 0.03, envMapIntensity: 0.78
      }),
      warmWood: new THREE.MeshStandardMaterial({
        map: tRawCedar.map, bumpMap: tRawCedar.bumpMap, bumpScale: 0.032, roughnessMap: tRawCedar.roughnessMap,
        roughness: 0.82, metalness: 0.03, envMapIntensity: 0.8
      }),
      houseWall: new THREE.MeshStandardMaterial({
        map: tRawWall.map, bumpMap: tRawWall.bumpMap, bumpScale: 0.04, roughnessMap: tRawWall.roughnessMap,
        roughness: 0.88, metalness: 0.02, envMapIntensity: 0.75
      }),
      deckPlank: new THREE.MeshStandardMaterial({
        color: 0xc4b8a8,
        map: tDeck.map, bumpMap: tDeck.bumpMap, bumpScale: 0.045, roughnessMap: tDeck.roughnessMap,
        roughness: 0.90, metalness: 0.01, envMapIntensity: 0.35
      }),
      plasterWhite: new THREE.MeshStandardMaterial({
        color: 0xe6e1d4, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.62
      }),
      // Three-Bay Shrine & Festive Red Silk Festoons
      shrineWhite: new THREE.MeshStandardMaterial({
        color: 0xd0c8bc,
        map: tShrineWhite.map, bumpMap: tShrineWhite.bumpMap, bumpScale: 0.035,
        roughness: 0.92, metalness: 0.01, envMapIntensity: 0.34
      }),
      shrineMaroon: new THREE.MeshStandardMaterial({
        map: tShrineMaroon.map, bumpMap: tShrineMaroon.bumpMap, bumpScale: 0.03,
        roughness: 0.58, metalness: 0.06, envMapIntensity: 0.95
      }),
      shrineLattice: new THREE.MeshStandardMaterial({
        map: tShrineLat.map, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide
      }),
      silkRed: new THREE.MeshStandardMaterial({
        color: 0xcc181e, emissive: new THREE.Color(0x450608), emissiveIntensity: 0.25,
        roughness: 0.56, metalness: 0.04, side: THREE.DoubleSide
      }),
      // Roofs, Painted Ridge Frieze & Sculpted 二龙戏珠 Ornaments!
      roofTile: new THREE.MeshStandardMaterial({
        map: tTile.map, bumpMap: tTile.bumpMap, bumpScale: 0.09, roughnessMap: tTile.roughnessMap,
        roughness: 0.72, metalness: 0.08, side: THREE.DoubleSide, envMapIntensity: 1.05
      }),
      roofTileSmall: new THREE.MeshStandardMaterial({
        map: tTileSmall.map, bumpMap: tTileSmall.bumpMap, bumpScale: 0.08, roughnessMap: tTileSmall.roughnessMap,
        roughness: 0.72, metalness: 0.08, side: THREE.DoubleSide, envMapIntensity: 1.05
      }),
      ridgeTile: new THREE.MeshStandardMaterial({
        color: 0x3a4044, roughness: 0.68, metalness: 0.08, envMapIntensity: 0.95
      }),
      ridgeWhite: new THREE.MeshStandardMaterial({
        color: 0xe6e2d6, roughness: 0.82, metalness: 0.02, envMapIntensity: 0.8
      }),
      ridgeRed: new THREE.MeshStandardMaterial({
        color: 0xba3626, roughness: 0.65, metalness: 0.05, envMapIntensity: 0.88
      }),
      ridgeFrieze: new THREE.MeshStandardMaterial({
        map: tRidgeFrieze, roughness: 0.62, metalness: 0.06, side: THREE.DoubleSide, envMapIntensity: 0.95
      }),
      dragonGold: new THREE.MeshStandardMaterial({
        color: 0xebbc3e, emissive: new THREE.Color(0x523406), emissiveIntensity: 0.16,
        roughness: 0.36, metalness: 0.62, envMapIntensity: 1.35
      }),
      cloudCyan: new THREE.MeshStandardMaterial({
        color: 0x3b7fa8, roughness: 0.60, metalness: 0.05, envMapIntensity: 0.9
      }),
      cloudWhite: new THREE.MeshStandardMaterial({
        color: 0xeaece8, roughness: 0.76, metalness: 0.02, envMapIntensity: 0.85
      }),
      goldTrim: new THREE.MeshStandardMaterial({
        color: 0xdca944, roughness: 0.36, metalness: 0.74, envMapIntensity: 1.35
      }),
      // Masonry & Cobblestone Plazas
      abutmentStone: new THREE.MeshStandardMaterial({
        map: tStone.map, bumpMap: tStone.bumpMap, bumpScale: 0.085, roughnessMap: tStone.roughnessMap,
        roughness: 0.90, metalness: 0.03, envMapIntensity: 0.72
      }),
      stepStone: new THREE.MeshStandardMaterial({
        map: tStep.map, bumpMap: tStep.bumpMap, bumpScale: 0.055, roughnessMap: tStep.roughnessMap,
        roughness: 0.84, metalness: 0.03, envMapIntensity: 0.78
      }),
      cobblePlaza: new THREE.MeshStandardMaterial({
        map: tCobble.map, bumpMap: tCobble.bumpMap, bumpScale: 0.09, roughnessMap: tCobble.roughnessMap,
        roughness: 0.88, metalness: 0.02, envMapIntensity: 0.72
      }),
      // Glowing Windows & Red Lantern Strings
      latticeWindow: new THREE.MeshStandardMaterial({
        map: tLat.map, emissiveMap: tLat.emissiveMap, emissive: new THREE.Color(0xff9c3e),
        emissiveIntensity: 0.55, roughness: 0.68, metalness: 0.02
      }),
      lanternSilk: new THREE.MeshStandardMaterial({
        color: 0xdc2418, emissive: new THREE.Color(0xff4218), emissiveIntensity: 1.45,
        roughness: 0.45, metalness: 0.0
      }),
      lanternCore: new THREE.MeshBasicMaterial({
        color: 0xffd284
      }),
      lanternBrass: new THREE.MeshStandardMaterial({
        color: 0xc29238, roughness: 0.34, metalness: 0.80
      }),
      shrineGlow: new THREE.MeshStandardMaterial({
        color: 0xe8b24c, emissive: new THREE.Color(0xff9d32), emissiveIntensity: 0.95,
        roughness: 0.45, metalness: 0.35
      }),
      ridgeDragonCrest: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        alphaTest: 0.14,
        side: THREE.DoubleSide,
        roughness: 0.46,
        metalness: 0.28,
        emissive: new THREE.Color(0x4a3008),
        emissiveIntensity: 0.14
      }),
      // Arch underside woven timber framework ceiling
      archSoffit: new THREE.MeshStandardMaterial({
        map: tDark.map, bumpMap: tDark.bumpMap, bumpScale: 0.05,
        roughness: 0.88, metalness: 0.02, side: THREE.DoubleSide, envMapIntensity: 0.72
      }),
      // Ancient camphor & maple tree bark (deeply fissured + mossy)
      treeBark: new THREE.MeshStandardMaterial({
        map: tDark.map, bumpMap: tDark.bumpMap, bumpScale: 0.08,
        roughness: 0.94, metalness: 0.0, envMapIntensity: 0.65
      })
    };

    // Upgrade core architectural surfaces asynchronously with user's high-res real PBR scans!
    upgradeMaterialWithRealPBR(THREE, palette.roofTile, {
      albedo: 'textures/tile_albedo.jpg',
      normal: 'textures/tile_normal.jpg',
      rough:  'textures/tile_rough.jpg',
      rx: 10, ry: 2.2, normalScale: 1.15
    });
    upgradeMaterialWithRealPBR(THREE, palette.roofTileSmall, {
      albedo: 'textures/tile_albedo.jpg',
      normal: 'textures/tile_normal.jpg',
      rough:  'textures/tile_rough.jpg',
      rx: 4, ry: 1.6, normalScale: 1.10
    });
    upgradeMaterialWithRealPBR(THREE, palette.ridgeFrieze, {
      albedo: 'textures/ridge_frieze_albedo.jpg',
      normal: 'textures/ridge_frieze_normal.jpg',
      rough:  'textures/ridge_frieze_rough.jpg',
      rx: 1, ry: 1, clampS: true, clampT: true, normalScale: 0.95
    });
    upgradeMaterialWithRealPBR(THREE, palette.redSheathing, {
      albedo: 'textures/red_sheath_albedo.jpg',
      normal: 'textures/red_sheath_normal.jpg',
      rough:  'textures/red_sheath_rough.jpg',
      rx: 5.5, ry: 1.0, normalScale: 0.95
    });
    upgradeMaterialWithRealPBR(THREE, palette.upperSheathing, {
      albedo: 'textures/upper_sheath_albedo.jpg',
      normal: 'textures/upper_sheath_normal.jpg',
      rough:  'textures/upper_sheath_rough.jpg',
      rx: 6.5, ry: 0.55, normalScale: 1.08
    });
    upgradeMaterialWithRealPBR(THREE, palette.rawCedar, {
      albedo: 'textures/raw_cedar_albedo.jpg',
      normal: 'textures/raw_cedar_normal.jpg',
      rough:  'textures/raw_cedar_rough.jpg',
      rx: 1.0, ry: 1.5, normalScale: 0.85
    });
    upgradeMaterialWithRealPBR(THREE, palette.rawWall, {
      albedo: 'textures/raw_cedar_albedo.jpg',
      normal: 'textures/raw_cedar_normal.jpg',
      rough:  'textures/raw_cedar_rough.jpg',
      rx: 1.5, ry: 1.0, normalScale: 0.90
    });
    upgradeMaterialWithRealPBR(THREE, palette.houseWall, {
      albedo: 'textures/raw_cedar_albedo.jpg',
      normal: 'textures/raw_cedar_normal.jpg',
      rough:  'textures/raw_cedar_rough.jpg',
      rx: 1.5, ry: 1.0, normalScale: 0.88
    });

    // V10 Real Seamless PBR Scans (50%-offset seam-eliminated + pixel-aligned Normal & Roughness)
    upgradeMaterialWithRealPBR(THREE, palette.abutmentStone, {
      albedo: 'textures/stone_masonry_albedo.jpg',
      normal: 'textures/stone_masonry_normal.jpg',
      rough:  'textures/stone_masonry_rough.jpg',
      rx: 2.0, ry: 1.6, normalScale: 1.25
    });
    upgradeMaterialWithRealPBR(THREE, palette.stepStone, {
      albedo: 'textures/step_granite_albedo.jpg',
      normal: 'textures/step_granite_normal.jpg',
      rough:  'textures/step_granite_rough.jpg',
      rx: 1.4, ry: 1.0, normalScale: 0.95
    });
    upgradeMaterialWithRealPBR(THREE, palette.deckPlank, {
      albedo: 'textures/deck_plank_albedo.jpg',
      normal: 'textures/deck_plank_normal.jpg',
      rough:  'textures/deck_plank_rough.jpg',
      rx: 1.2, ry: 2.8, normalScale: 1.05
    });
    upgradeMaterialWithRealPBR(THREE, palette.plasterWhite, {
      albedo: 'textures/plaster_wall_albedo.jpg',
      normal: 'textures/plaster_wall_normal.jpg',
      rough:  'textures/plaster_wall_rough.jpg',
      rx: 1.6, ry: 1.2, normalScale: 0.85
    });
    upgradeMaterialWithRealPBR(THREE, palette.archSoffit, {
      albedo: 'textures/arch_soffit_albedo.jpg',
      normal: 'textures/arch_soffit_normal.jpg',
      rough:  'textures/arch_soffit_rough.jpg',
      rx: 4.5, ry: 1.0, normalScale: 1.20
    });
    upgradeMaterialWithRealPBR(THREE, palette.treeBark, {
      albedo: 'textures/camphor_bark_albedo.jpg',
      normal: 'textures/camphor_bark_normal.jpg',
      rough:  'textures/camphor_bark_rough.jpg',
      rx: 1.0, ry: 2.4, normalScale: 1.30
    });

    // Initialize shared acoustic creek caustics uniforms & attach to arch soffit, woven ribs & stone piers!
    if (!CAUSTIC_UNIFORMS.uCausticColor.value) CAUSTIC_UNIFORMS.uCausticColor.value = new THREE.Color(0x9bd6be);
    applyWaterlineWetness(palette.abutmentStone, 1.45, 0.48, false);
    applyWaterlineWetness(palette.stepStone, 0.85, 0.56, false);
    applyArchWaterCaustics(palette.archSoffit, 0.14);
    applyArchWaterCaustics(palette.archSan, 0.10);
    applyArchWaterCaustics(palette.archWu, 0.10);
    palette.causticUniforms = CAUSTIC_UNIFORMS;
    palette.seasonUniforms = SEASON_UNIFORMS;
    palette.ensureSnowLoaded = function () { ensureSnowTextureLoaded(THREE); };
    palette.applySnowCover = function (m, nTh, mStr, uSc) { applySnowCover(m, nTh, mStr, uSc); };

    // Attach crisp world-normal snow blanket to roofs, plazas, stone steps & abutment ledges!
    applySnowCover(palette.roofTile,      0.42, 0.90, 0.24);
    applySnowCover(palette.roofTileSmall, 0.42, 0.90, 0.28);
    applySnowCover(palette.ridgeTile,     0.45, 0.82, 0.30);
    applySnowCover(palette.cobblePlaza,   0.55, 0.90, 0.16);
    applySnowCover(palette.stepStone,     0.62, 0.86, 0.26);
    applySnowCover(palette.abutmentStone, 0.68, 0.84, 0.20);

    // Load transparent Two Dragons Playing with Pearl crest cutout & fire callback when ready
    palette._dragonCrestCallbacks = [];
    palette._dragonCrestReady = false;
    upgradeMaterialWithRealPBR(THREE, palette.ridgeDragonCrest, {
      albedo: 'textures/ridge_dragons.png',
      normal: 'textures/ridge_dragons_normal.jpg',
      rx: 1, ry: 1, clampS: true, clampT: true, normalScale: 1.05,
      onLoaded: function () {
        palette._dragonCrestReady = true;
        palette._dragonCrestCallbacks.forEach(function (fn) { try { fn(); } catch (e) {} });
      }
    });

    return palette;
  }

  global.ShowcaseMaterials = {
    createWoodTextures: createWoodTextures,
    createTileTextures: createTileTextures,
    createRidgeFriezeTexture: createRidgeFriezeTexture,
    createStoneTextures: createStoneTextures,
    createLatticeTexture: createLatticeTexture,
    createShrineLatticeTexture: createShrineLatticeTexture,
    createPlaqueTexture: createPlaqueTexture,
    createLeafClusterTexture: createLeafClusterTexture,
    createEnvironmentMap: createEnvironmentMap,
    buildBridgePalette: buildBridgePalette
  };
})(window);
