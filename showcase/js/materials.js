/*!
 * Beijian Bridge Showcase — Procedural High-Res PBR Material & IBL Engine
 * Zero external textures: generates 512px procedural albedo/bump/roughness maps
 * and a dynamic equirectangular PMREM environment map for realistic reflections.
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
    tex.anisotropy = 8;
    if (isColor) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---------- 1. Rich Wood Grain (Cedar / Aged Timber / Vermilion Lacquer) ---------- */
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

    gCol.fillStyle = base;
    gCol.fillRect(0, 0, W, H);
    gBump.fillStyle = '#808080';
    gBump.fillRect(0, 0, W, H);
    gRough.fillStyle = lacquer ? '#707070' : '#c8c8c8';
    gRough.fillRect(0, 0, W, H);

    // Subtle board variation if planked
    if (planks > 0) {
      var pw = W / planks;
      for (var p = 0; p < planks; p++) {
        var shade = (rng() - 0.5) * 0.14;
        gCol.fillStyle = shade > 0
          ? 'rgba(255,238,210,' + shade.toFixed(3) + ')'
          : 'rgba(20,10,4,' + (-shade).toFixed(3) + ')';
        gCol.fillRect(p * pw, 0, pw, H);
      }
    }

    // Long fibrous grain streaks (vertical along Y so cylinders/columns run lengthwise)
    for (var i = 0; i < 420; i++) {
      var x = rng() * W;
      var w = 0.6 + rng() * 2.4;
      var alpha = (lacquer ? 0.04 : 0.09) + rng() * (lacquer ? 0.08 : 0.16);
      var isDark = rng() < 0.62;
      gCol.strokeStyle = isDark ? dark : light;
      gCol.globalAlpha = alpha;
      gCol.lineWidth = w;
      gCol.beginPath();
      var phase = rng() * Math.PI * 2;
      var freq = 0.012 + rng() * 0.018;
      var amp = 1.5 + rng() * 4.5;
      for (var y = 0; y <= H; y += 16) {
        var xx = x + Math.sin(y * freq + phase) * amp;
        if (y === 0) gCol.moveTo(xx, y); else gCol.lineTo(xx, y);
      }
      gCol.stroke();

      gBump.strokeStyle = isDark ? '#585858' : '#a4a4a4';
      gBump.globalAlpha = alpha * 0.85;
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

    // Wood knots (subtle weathered knots)
    var knotCount = lacquer ? 2 : 5;
    for (var k = 0; k < knotCount; k++) {
      var kx = rng() * W, ky = rng() * H;
      var kr = 5 + rng() * 10;
      var grad = gCol.createRadialGradient(kx, ky, 1, kx, ky, kr);
      grad.addColorStop(0, dark);
      grad.addColorStop(0.55, 'rgba(65,38,18,0.35)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      gCol.fillStyle = grad;
      gCol.save();
      gCol.translate(kx, ky);
      gCol.scale(0.6, 1.8);
      gCol.beginPath(); gCol.arc(0, 0, kr, 0, Math.PI * 2); gCol.fill();
      gCol.restore();
    }

    // Fine aging wear / patina patches
    for (var m = 0; m < 40; m++) {
      var mx = rng() * W, my = rng() * H, mr = 18 + rng() * 55;
      var mg = gCol.createRadialGradient(mx, my, 0, mx, my, mr);
      mg.addColorStop(0, rng() < 0.5 ? 'rgba(22,14,8,0.12)' : 'rgba(235,212,180,0.08)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      gCol.fillStyle = mg;
      gCol.fillRect(mx - mr, my - mr, mr * 2, mr * 2);

      var rg = gRough.createRadialGradient(mx, my, 0, mx, my, mr);
      rg.addColorStop(0, rng() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(60,60,60,0.18)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      gRough.fillStyle = rg;
      gRough.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }

    // Plank seams
    if (planks > 0) {
      var pw2 = W / planks;
      for (var p2 = 0; p2 < planks; p2++) {
        var sx = Math.round(p2 * pw2);
        gCol.fillStyle = 'rgba(18,11,6,0.55)';
        gCol.fillRect(sx, 0, 2.5, H);
        gBump.fillStyle = '#141414';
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

  /* ---------- 2. Traditional Chinese Xiao-Qing-Wa (小青瓦) Corrugated Roof Tiles ---------- */
  function createTileTextures(THREE, opts) {
    opts = opts || {};
    var key = 'tile_' + (opts.name || 'main');
    if (CACHE[key]) return CACHE[key];

    var W = 512, H = 512;
    var cCol = makeCanvas(W, H), gCol = cCol.getContext('2d');
    var cBump = makeCanvas(W, H), gBump = cBump.getContext('2d');
    var cRough = makeCanvas(W, H), gRough = cRough.getContext('2d');
    var rng = mulberry32(opts.seed || 99371);

    var cols = 16; // 16 vertical barrel tile ribs across 512px
    var rows = 20; // 20 overlapping tile courses
    var cw = W / cols;
    var rh = H / rows;

    gCol.fillStyle = '#2d353d';
    gCol.fillRect(0, 0, W, H);
    gBump.fillStyle = '#707070';
    gBump.fillRect(0, 0, W, H);
    gRough.fillStyle = '#a8a8a8';
    gRough.fillRect(0, 0, W, H);

    // Draw individual overlapping curved clay tiles with subtle kiln color variation & lichen patina
    for (var c = 0; c < cols; c++) {
      var x0 = c * cw;
      // Continuous cylindrical rib shading
      var cylGrad = gCol.createLinearGradient(x0, 0, x0 + cw, 0);
      cylGrad.addColorStop(0.00, '#181e24');
      cylGrad.addColorStop(0.18, '#39434d');
      cylGrad.addColorStop(0.42, '#4d5863');
      cylGrad.addColorStop(0.68, '#333c46');
      cylGrad.addColorStop(0.88, '#1f262d');
      cylGrad.addColorStop(1.00, '#14191e');
      gCol.fillStyle = cylGrad;
      gCol.fillRect(x0, 0, cw, H);

      var bGrad = gBump.createLinearGradient(x0, 0, x0 + cw, 0);
      bGrad.addColorStop(0.00, '#1a1a1a');
      bGrad.addColorStop(0.25, '#a8a8a8');
      bGrad.addColorStop(0.45, '#f2f2f2');
      bGrad.addColorStop(0.70, '#999999');
      bGrad.addColorStop(1.00, '#181818');
      gBump.fillStyle = bGrad;
      gBump.fillRect(x0, 0, cw, H);

      for (var r = 0; r < rows; r++) {
        var y0 = r * rh;
        var tint = (rng() - 0.5) * 26;
        gCol.fillStyle = tint > 0
          ? 'rgba(170,185,195,' + (tint / 210).toFixed(3) + ')'
          : 'rgba(10,14,18,' + (-tint / 140).toFixed(3) + ')';
        gCol.fillRect(x0 + 1, y0, cw - 2, rh);

        // Overlapping horizontal lip shadow
        gCol.fillStyle = 'rgba(10,13,16,0.58)';
        gCol.fillRect(x0, y0 + rh - 2.4, cw, 2.4);
        gCol.fillStyle = 'rgba(195,205,212,0.16)';
        gCol.fillRect(x0 + 2, y0 + 0.5, cw - 4, 1.2);

        gBump.fillStyle = '#151515';
        gBump.fillRect(x0, y0 + rh - 2.2, cw, 2.2);

        // Occasional subtle mountain moss / mineral weathering in grooves
        if (rng() < 0.24) {
          gCol.fillStyle = 'rgba(72,92,64,' + (0.08 + rng() * 0.16).toFixed(3) + ')';
          gCol.fillRect(x0, y0, 5, rh);
          gCol.fillRect(x0 + cw - 5, y0, 5, rh);
        }

        // Glaze roughness variation (wet sheen vs weathered clay)
        var rVal = Math.floor(125 + rng() * 85);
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

  /* ---------- 3. Dry-Laid Ashlar Granite Stone Masonry (块石桥台与台基) ---------- */
  function createStoneTextures(THREE, opts) {
    opts = opts || {};
    var key = 'stone_' + (opts.name || 'granite');
    if (CACHE[key]) return CACHE[key];

    var W = 512, H = 512;
    var cCol = makeCanvas(W, H), gCol = cCol.getContext('2d');
    var cBump = makeCanvas(W, H), gBump = cBump.getContext('2d');
    var cRough = makeCanvas(W, H), gRough = cRough.getContext('2d');
    var rng = mulberry32(opts.seed || 77123);

    gCol.fillStyle = '#484a45';
    gCol.fillRect(0, 0, W, H);
    gBump.fillStyle = '#1c1c1c';
    gBump.fillRect(0, 0, W, H);
    gRough.fillStyle = '#d8d8d8';
    gRough.fillRect(0, 0, W, H);

    var courses = 8;
    var ch = H / courses;
    for (var row = 0; row < courses; row++) {
      var y = row * ch;
      var x = (row % 2) * -36;
      while (x < W) {
        var bw = 64 + Math.floor(rng() * 68);
        var gap = 3.5;
        var baseL = 102 + Math.floor(rng() * 44);
        var warm = Math.floor((rng() - 0.45) * 18);
        var moss = opts.mossy && rng() < 0.35 ? 14 : 0;
        var r = Math.min(255, Math.max(0, baseL + warm - moss * 0.5));
        var g = Math.min(255, Math.max(0, baseL + moss * 0.4));
        var b = Math.min(255, Math.max(0, baseL - warm * 0.6 - moss * 0.7));

        // Stone block body
        gCol.fillStyle = 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
        gCol.fillRect(x + gap, y + gap, bw - gap * 2, ch - gap * 2);

        // Chiseled highlight top/left, shadow bottom/right
        gCol.fillStyle = 'rgba(235,232,220,0.16)';
        gCol.fillRect(x + gap, y + gap, bw - gap * 2, 3);
        gCol.fillStyle = 'rgba(18,20,18,0.28)';
        gCol.fillRect(x + gap, y + ch - gap - 3, bw - gap * 2, 3);

        // Bump height per block
        var bh = 155 + Math.floor(rng() * 75);
        gBump.fillStyle = 'rgb(' + bh + ',' + bh + ',' + bh + ')';
        gBump.fillRect(x + gap, y + gap, bw - gap * 2, ch - gap * 2);

        var rv = 175 + Math.floor(rng() * 60);
        gRough.fillStyle = 'rgb(' + rv + ',' + rv + ',' + rv + ')';
        gRough.fillRect(x + gap, y + gap, bw - gap * 2, ch - gap * 2);

        x += bw;
      }
    }

    // Fine granite mineral speckle + damp moss streaks near mortar joints
    for (var s = 0; s < 5500; s++) {
      var sx = rng() * W, sy = rng() * H;
      var bright = rng() < 0.5;
      gCol.fillStyle = bright ? 'rgba(230,226,216,0.12)' : 'rgba(22,24,20,0.16)';
      gCol.fillRect(sx, sy, 1.5, 1.5);
      gBump.fillStyle = bright ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.16)';
      gBump.fillRect(sx, sy, 1.8, 1.8);
    }

    if (opts.mossy) {
      for (var ms = 0; ms < 26; ms++) {
        var mx = rng() * W, my = rng() * H, mr = 14 + rng() * 38;
        var mg = gCol.createRadialGradient(mx, my, 2, mx, my, mr);
        mg.addColorStop(0, 'rgba(54,82,42,0.42)');
        mg.addColorStop(0.6, 'rgba(42,66,34,0.18)');
        mg.addColorStop(1, 'rgba(0,0,0,0)');
        gCol.fillStyle = mg;
        gCol.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
      }
    }

    var res = {
      map: configureTex(new THREE.CanvasTexture(cCol), THREE, opts.rx || 2, opts.ry || 2, true),
      bumpMap: configureTex(new THREE.CanvasTexture(cBump), THREE, opts.rx || 2, opts.ry || 2, false),
      roughnessMap: configureTex(new THREE.CanvasTexture(cRough), THREE, opts.rx || 2, opts.ry || 2, false)
    };
    CACHE[key] = res;
    return res;
  }

  /* ---------- 4. Carved Chinese Lattice Window (格扇窗 — 温暖透光) ---------- */
  function createLatticeTexture(THREE) {
    if (CACHE.lattice) return CACHE.lattice;
    var W = 256, H = 512;
    var cCol = makeCanvas(W, H), g = cCol.getContext('2d');
    var cEm = makeCanvas(W, H), ge = cEm.getContext('2d');

    // Warm translucent Xuan paper backing
    g.fillStyle = '#e7d5b2';
    g.fillRect(0, 0, W, H);
    ge.fillStyle = '#ffbc68';
    ge.fillRect(0, 0, W, H);

    // Subtle warm radial paper gradient
    var pGrad = ge.createRadialGradient(W * 0.5, H * 0.45, 10, W * 0.5, H * 0.5, H * 0.55);
    pGrad.addColorStop(0, '#ffd898');
    pGrad.addColorStop(0.7, '#d8893c');
    pGrad.addColorStop(1, '#7a3f15');
    ge.fillStyle = pGrad;
    ge.fillRect(0, 0, W, H);

    // Dark carved wood lattice mullions (万字纹 / 菱格)
    function drawBars(ctx, col) {
      ctx.fillStyle = col;
      ctx.strokeStyle = col;
      // Outer frame
      ctx.fillRect(0, 0, W, 16);
      ctx.fillRect(0, H - 16, W, 16);
      ctx.fillRect(0, 0, 14, H);
      ctx.fillRect(W - 14, 0, 14, H);
      // Lower solid timber wainscot panel
      ctx.fillRect(0, H * 0.68, W, H * 0.32);
      // Horizontal transom bars
      ctx.fillRect(0, H * 0.16, W, 10);
      ctx.fillRect(0, H * 0.64, W, 12);
      // Fine grid mullions
      ctx.lineWidth = 5;
      var step = 32;
      for (var x = 14; x < W - 14; x += step) {
        ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, H * 0.68); ctx.stroke();
      }
      for (var y = 16; y < H * 0.68; y += step) {
        ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(W - 14, y); ctx.stroke();
      }
      // Diagonal ice-crack diamond motif in center
      ctx.lineWidth = 4;
      for (var yy = H * 0.18; yy < H * 0.62; yy += 64) {
        for (var xx = 30; xx < W - 30; xx += 64) {
          ctx.beginPath();
          ctx.moveTo(xx, yy - 22);
          ctx.lineTo(xx + 22, yy);
          ctx.lineTo(xx, yy + 22);
          ctx.lineTo(xx - 22, yy);
          ctx.closePath();
          ctx.stroke();
        }
      }
    }
    drawBars(g, '#4a2518');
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

  /* ---------- 5. Calligraphic Gold-on-Black Plaque Texture (匾额) ---------- */
  function createPlaqueTexture(THREE, text, subtitle) {
    var key = 'plaque_' + text;
    if (CACHE[key]) return CACHE[key];

    var W = 512, H = 192;
    var c = makeCanvas(W, H), g = c.getContext('2d');

    // Deep lacquer dark ebony background
    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e1612');
    bg.addColorStop(0.5, '#140f0c');
    bg.addColorStop(1, '#1d1410');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Double gilded classical border
    g.strokeStyle = '#d8a64c';
    g.lineWidth = 6;
    g.strokeRect(10, 10, W - 20, H - 20);
    g.strokeStyle = '#9e7028';
    g.lineWidth = 2;
    g.strokeRect(20, 20, W - 40, H - 40);

    // Corner fretwork accents
    var corners = [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]];
    g.fillStyle = '#e5b962';
    corners.forEach(function (pt) {
      g.fillRect(pt[0] - 5, pt[1] - 5, 10, 10);
    });

    // Gold calligraphy text
    g.fillStyle = '#f2ca70';
    g.shadowColor = 'rgba(210,145,45,0.45)';
    g.shadowBlur = 6;
    g.font = 'bold 82px "KaiTi","STKaiti","Source Han Serif SC","Songti SC",serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, W * 0.5, H * 0.52);

    // Small red seal stamp on left
    g.shadowBlur = 0;
    g.fillStyle = '#b42e22';
    g.fillRect(42, H * 0.34, 24, 54);
    g.fillStyle = '#f5e4c8';
    g.font = 'bold 14px serif';
    g.fillText('泰', 54, H * 0.44);
    g.fillText('顺', 54, H * 0.56);

    if (subtitle) {
      g.fillStyle = '#b58d46';
      g.font = '15px "KaiTi","STKaiti",serif';
      g.fillText(subtitle, W - 56, H * 0.52);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    CACHE[key] = tex;
    return tex;
  }

  /* ---------- 6. Organic Foliage Cluster Sprite Card (Tree Leaves) ---------- */
  function createLeafClusterTexture(THREE, variant) {
    var key = 'leaf_' + variant;
    if (CACHE[key]) return CACHE[key];

    var S = 256;
    var c = makeCanvas(S, S), g = c.getContext('2d');
    var rng = mulberry32(variant === 'maple' ? 55109 : (variant === 'bamboo' ? 88211 : 33401));
    g.clearRect(0, 0, S, S);

    var count = variant === 'bamboo' ? 42 : 76;
    for (var i = 0; i < count; i++) {
      var ang = rng() * Math.PI * 2;
      var rad = Math.pow(rng(), 0.58) * (S * 0.38);
      var x = S * 0.5 + Math.cos(ang) * rad;
      var y = S * 0.5 + Math.sin(ang) * rad;
      var rot = rng() * Math.PI * 2;
      var lw = variant === 'bamboo' ? 5 + rng() * 4 : 11 + rng() * 14;
      var lh = variant === 'bamboo' ? 28 + rng() * 20 : 18 + rng() * 18;

      // Rich painterly color variation inside each cluster
      var shade = 0.72 + rng() * 0.45;
      if (variant === 'maple') {
        var r = Math.min(255, (190 + rng() * 65) * shade) | 0;
        var gr = Math.min(255, (38 + rng() * 72) * shade) | 0;
        var b = Math.min(255, (20 + rng() * 26) * shade) | 0;
        g.fillStyle = 'rgba(' + r + ',' + gr + ',' + b + ',0.95)';
      } else if (variant === 'camphor') {
        var r2 = Math.min(255, (52 + rng() * 46) * shade) | 0;
        var gr2 = Math.min(255, (105 + rng() * 58) * shade) | 0;
        var b2 = Math.min(255, (42 + rng() * 34) * shade) | 0;
        g.fillStyle = 'rgba(' + r2 + ',' + gr2 + ',' + b2 + ',0.96)';
      } else {
        var r3 = Math.min(255, (64 + rng() * 42) * shade) | 0;
        var gr3 = Math.min(255, (122 + rng() * 56) * shade) | 0;
        var b3 = Math.min(255, (52 + rng() * 36) * shade) | 0;
        g.fillStyle = 'rgba(' + r3 + ',' + gr3 + ',' + b3 + ',0.95)';
      }

      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.beginPath();
      if (variant === 'maple') {
        // Stylized 5-lobe maple leaf silhouette
        g.moveTo(0, -lh * 0.65);
        g.lineTo(lw * 0.25, -lh * 0.18);
        g.lineTo(lw * 0.75, -lh * 0.28);
        g.lineTo(lw * 0.35, lh * 0.12);
        g.lineTo(lw * 0.52, lh * 0.55);
        g.lineTo(0, lh * 0.3);
        g.lineTo(-lw * 0.52, lh * 0.55);
        g.lineTo(-lw * 0.35, lh * 0.12);
        g.lineTo(-lw * 0.75, -lh * 0.28);
        g.lineTo(-lw * 0.25, -lh * 0.18);
        g.closePath();
      } else {
        // Pointed elliptical camphor / bamboo leaf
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

    // Bright sun / moon specular disc into IBL for crisp glossy highlights
    var sx = W * (preset.sunU !== undefined ? preset.sunU : 0.28);
    var sy = H * (preset.sunV !== undefined ? preset.sunV : 0.38);
    var sg = g.createRadialGradient(sx, sy, 1, sx, sy, 38);
    sg.addColorStop(0.0, preset.sunGlow);
    sg.addColorStop(0.35, preset.sunHalo);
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

  /* ---------- 8. Ready-to-Use Material Palette for Beijian Bridge ---------- */
  function buildBridgePalette(THREE) {
    var tSan = createWoodTextures(THREE, { name: 'san_cedar', base: '#b88b58', dark: '#6d4724', light: '#dcba89', seed: 101 });
    var tWu = createWoodTextures(THREE, { name: 'wu_timber', base: '#9e5d3a', dark: '#542a16', light: '#c9885e', seed: 202 });
    var tDark = createWoodTextures(THREE, { name: 'dark_oak', base: '#4b3628', dark: '#241811', light: '#6f533e', seed: 303 });
    var tVerm = createWoodTextures(THREE, { name: 'vermilion', base: '#8e2c22', dark: '#4d140f', light: '#b54636', lacquer: true, seed: 404 });
    var tDeck = createWoodTextures(THREE, { name: 'deck_plank', base: '#7f6246', dark: '#3f2e1f', light: '#a68767', planks: 8, rx: 1, ry: 4, seed: 505 });
    var tWall = createWoodTextures(THREE, { name: 'house_wall', base: '#6f4830', dark: '#3c2416', light: '#8f6346', planks: 10, rx: 1, ry: 1, seed: 606 });
    var tTile = createTileTextures(THREE, { name: 'roof_tile', rx: 10, ry: 2, seed: 707 });
    var tTileSmall = createTileTextures(THREE, { name: 'roof_tile_sm', rx: 3, ry: 1.4, seed: 708 });
    var tStone = createStoneTextures(THREE, { name: 'granite_moss', mossy: true, rx: 2, ry: 1.5, seed: 808 });
    var tStep = createStoneTextures(THREE, { name: 'granite_step', mossy: false, rx: 1.5, ry: 1, seed: 809 });
    var tLat = createLatticeTexture(THREE);

    return {
      // Woven Arch Systems
      archSan: new THREE.MeshStandardMaterial({
        map: tSan.map, bumpMap: tSan.bumpMap, bumpScale: 0.04, roughnessMap: tSan.roughnessMap,
        roughness: 0.78, metalness: 0.04, envMapIntensity: 0.85
      }),
      archWu: new THREE.MeshStandardMaterial({
        map: tWu.map, bumpMap: tWu.bumpMap, bumpScale: 0.045, roughnessMap: tWu.roughnessMap,
        roughness: 0.80, metalness: 0.04, envMapIntensity: 0.85
      }),
      archLock: new THREE.MeshStandardMaterial({
        map: tDark.map, bumpMap: tDark.bumpMap, bumpScale: 0.05, roughnessMap: tDark.roughnessMap,
        roughness: 0.84, metalness: 0.05, envMapIntensity: 0.8
      }),
      pegWood: new THREE.MeshStandardMaterial({
        color: 0xd4a468, roughness: 0.65, metalness: 0.05
      }),
      // Gallery Architecture
      vermilion: new THREE.MeshStandardMaterial({
        map: tVerm.map, bumpMap: tVerm.bumpMap, bumpScale: 0.02, roughnessMap: tVerm.roughnessMap,
        roughness: 0.48, metalness: 0.08, envMapIntensity: 1.15
      }),
      agedWood: new THREE.MeshStandardMaterial({
        map: tDark.map, bumpMap: tDark.bumpMap, bumpScale: 0.035, roughnessMap: tDark.roughnessMap,
        roughness: 0.78, metalness: 0.04, envMapIntensity: 0.85
      }),
      warmWood: new THREE.MeshStandardMaterial({
        map: tSan.map, bumpMap: tSan.bumpMap, bumpScale: 0.03, roughnessMap: tSan.roughnessMap,
        roughness: 0.72, metalness: 0.04, envMapIntensity: 0.9
      }),
      houseWall: new THREE.MeshStandardMaterial({
        map: tWall.map, bumpMap: tWall.bumpMap, bumpScale: 0.03, roughnessMap: tWall.roughnessMap,
        roughness: 0.82, metalness: 0.03, envMapIntensity: 0.8
      }),
      deckPlank: new THREE.MeshStandardMaterial({
        map: tDeck.map, bumpMap: tDeck.bumpMap, bumpScale: 0.04, roughnessMap: tDeck.roughnessMap,
        roughness: 0.84, metalness: 0.03, envMapIntensity: 0.75
      }),
      plasterWhite: new THREE.MeshStandardMaterial({
        color: 0xe6dfd0, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.65
      }),
      // Roofs & Ornaments
      roofTile: new THREE.MeshStandardMaterial({
        map: tTile.map, bumpMap: tTile.bumpMap, bumpScale: 0.08, roughnessMap: tTile.roughnessMap,
        roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide, envMapIntensity: 1.15
      }),
      roofTileSmall: new THREE.MeshStandardMaterial({
        map: tTileSmall.map, bumpMap: tTileSmall.bumpMap, bumpScale: 0.07, roughnessMap: tTileSmall.roughnessMap,
        roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide, envMapIntensity: 1.15
      }),
      ridgeTile: new THREE.MeshStandardMaterial({
        color: 0x323b42, roughness: 0.56, metalness: 0.14, envMapIntensity: 1.1
      }),
      ridgeWhite: new THREE.MeshStandardMaterial({
        color: 0xd9d2c4, roughness: 0.75, metalness: 0.04, envMapIntensity: 0.85
      }),
      goldTrim: new THREE.MeshStandardMaterial({
        color: 0xd8a848, roughness: 0.34, metalness: 0.78, envMapIntensity: 1.4
      }),
      // Masonry
      abutmentStone: new THREE.MeshStandardMaterial({
        map: tStone.map, bumpMap: tStone.bumpMap, bumpScale: 0.08, roughnessMap: tStone.roughnessMap,
        roughness: 0.88, metalness: 0.04, envMapIntensity: 0.75
      }),
      stepStone: new THREE.MeshStandardMaterial({
        map: tStep.map, bumpMap: tStep.bumpMap, bumpScale: 0.05, roughnessMap: tStep.roughnessMap,
        roughness: 0.82, metalness: 0.04, envMapIntensity: 0.8
      }),
      // Glowing Windows & Lanterns
      latticeWindow: new THREE.MeshStandardMaterial({
        map: tLat.map, emissiveMap: tLat.emissiveMap, emissive: new THREE.Color(0xff9c3e),
        emissiveIntensity: 0.65, roughness: 0.65, metalness: 0.02
      }),
      lanternSilk: new THREE.MeshStandardMaterial({
        color: 0xdc321e, emissive: new THREE.Color(0xff521c), emissiveIntensity: 1.45,
        roughness: 0.45, metalness: 0.0
      }),
      lanternCore: new THREE.MeshBasicMaterial({
        color: 0xffd284
      }),
      lanternBrass: new THREE.MeshStandardMaterial({
        color: 0xc29238, roughness: 0.32, metalness: 0.82
      }),
      shrineGlow: new THREE.MeshStandardMaterial({
        color: 0xe8b24c, emissive: new THREE.Color(0xff9d32), emissiveIntensity: 1.15,
        roughness: 0.42, metalness: 0.45
      })
    };
  }

  global.ShowcaseMaterials = {
    createWoodTextures: createWoodTextures,
    createTileTextures: createTileTextures,
    createStoneTextures: createStoneTextures,
    createLatticeTexture: createLatticeTexture,
    createPlaqueTexture: createPlaqueTexture,
    createLeafClusterTexture: createLeafClusterTexture,
    createEnvironmentMap: createEnvironmentMap,
    buildBridgePalette: buildBridgePalette
  };
})(window);
