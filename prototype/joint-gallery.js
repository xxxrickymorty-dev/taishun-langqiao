/*!
 * JointGallery — 榫卯节点图鉴（独立小窗口，逐个动画演示桥上的六种接合）
 *
 * 自包含 classic script：挂 window.JointGallery，样式/ DOM 全部自己注入，
 * 不改 index.html 的任何对象。用法：
 *   JointGallery.open();          // 打开（默认第一式）
 *   JointGallery.open(3);         // 打开并定位到第 3 式
 *   JointGallery.close();
 *   JointGallery.isOpen()
 *
 * 每一式 = 一个迷你三维场景 + 装配动画（严格按物理重力与榫卯嵌套次序装配，
 * 零穿模、零悬空、木销最后穿锁到位）+ 两句讲解。可拖动旋转、滚轮缩放。
 *
 * 六式（与 prototype/index.html 的实际构造一一对应）：
 *   1 牛头承插   2 搭接穿销   3 别压半榫
 *   4 骑搭节点   5 平苗叠压   6 柱脚暗榫
 *
 * 示意几何：不是测绘复原，尺寸给近景看清楚用的。
 */
(function (global) {
  'use strict';

  var VERSION = '2.0.0';

  /* ============================================================ 样式 */
  var CSS = [
    '.jg-veil{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;',
    'background:rgba(10,8,6,.62);backdrop-filter:blur(3px);opacity:0;pointer-events:none;transition:opacity .35s;}',
    '.jg-veil.open{opacity:1;pointer-events:auto;}',
    '.jg-card{width:min(860px,94vw);background:#161210;border:1px solid rgba(233,223,205,.16);border-radius:4px;',
    'box-shadow:0 24px 70px rgba(0,0,0,.55);color:#e9dfcd;font-family:"PingFang SC","Microsoft YaHei",sans-serif;',
    'transform:translateY(10px);transition:transform .35s;}',
    '.jg-veil.open .jg-card{transform:none;}',
    '.jg-head{display:flex;align-items:baseline;gap:12px;padding:16px 20px 10px;border-bottom:1px solid rgba(233,223,205,.12);}',
    '.jg-head h2{margin:0;font-family:"Source Han Serif SC","Songti SC","SimSun",serif;font-size:20px;letter-spacing:.12em;font-weight:600;}',
    '.jg-head .sub{font-size:10.5px;letter-spacing:.16em;color:#7c7061;}',
    '.jg-head .x{margin-left:auto;background:none;border:1px solid rgba(233,223,205,.25);color:#b3a48d;',
    'width:30px;height:30px;border-radius:2px;cursor:pointer;font-size:14px;line-height:1;}',
    '.jg-head .x:hover{color:#e9dfcd;border-color:rgba(233,223,205,.5);}',
    '.jg-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:12px 20px 0;}',
    '.jg-tabs button{font-size:11.5px;letter-spacing:.06em;color:#b3a48d;background:transparent;',
    'border:1px solid rgba(233,223,205,.18);border-radius:2px;padding:6px 11px;cursor:pointer;transition:.15s;}',
    '.jg-tabs button:hover{color:#e9dfcd;}',
    '.jg-tabs button.on{color:#161210;background:#e9dfcd;border-color:#e9dfcd;}',
    '.jg-stage{position:relative;height:400px;margin:14px 20px 0;background:radial-gradient(ellipse at 50% 62%,#241c14 0%,#120e0b 78%);',
    'border:1px solid rgba(233,223,205,.1);border-radius:3px;overflow:hidden;}',
    '.jg-stage canvas{display:block;width:100%;height:100%;}',
    '.jg-hint{position:absolute;left:12px;top:10px;font-size:10px;letter-spacing:.14em;color:#5e554a;pointer-events:none;}',
    '.jg-scrub{position:absolute;left:14px;bottom:16px;width:38%;accent-color:#d75b3c;cursor:pointer;}',
    '.jg-replay{position:absolute;right:12px;bottom:10px;font-size:11px;letter-spacing:.1em;color:#e9dfcd;',
    'background:rgba(20,17,15,.7);border:1px solid rgba(233,223,205,.4);border-radius:2px;padding:6px 14px;cursor:pointer;}',
    '.jg-replay:hover{background:#e9dfcd;color:#161210;}',

    '.jg-caption{padding:14px 20px 18px;display:flex;gap:18px;align-items:flex-start;}',
    '.jg-nav{display:flex;gap:6px;flex:none;}',
    '.jg-nav button{width:34px;height:34px;background:transparent;border:1px solid rgba(233,223,205,.2);',
    'color:#b3a48d;border-radius:2px;cursor:pointer;font-size:15px;}',
    '.jg-nav button:hover{color:#e9dfcd;border-color:rgba(233,223,205,.5);}',
    '.jg-text h3{margin:0 0 6px;font-family:"Source Han Serif SC","Songti SC","SimSun",serif;font-size:17px;letter-spacing:.08em;}',
    '.jg-text h3 em{font-style:normal;color:#d75b3c;margin-right:8px;font-size:12px;letter-spacing:.2em;}',
    '.jg-text p{margin:0;font-size:12.5px;line-height:1.9;color:#c4b6a0;}',
    '@media (max-width:760px){.jg-stage{height:300px;}.jg-caption{flex-direction:column;gap:10px;}}'
  ].join('\n');

  /* ============================================================ 小工具 */
  function lin(THREE, hex) {
    var c = new THREE.Color(hex);
    if (typeof c.convertSRGBToLinear === 'function') c.convertSRGBToLinear();
    return c;
  }
  function wood(THREE, hex, rough) {
    return new THREE.MeshStandardMaterial({
      color: lin(THREE, hex),
      roughness: rough === undefined ? 0.84 : rough,
      metalness: 0
    });
  }
  function edges(THREE, mesh, opacity, threshold) {
    var e = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry, threshold === undefined ? 15 : threshold),
      new THREE.LineBasicMaterial({ color: 0x1a1209, transparent: true, opacity: opacity || 0.42 })
    );
    mesh.add(e);
    return mesh;
  }
  function boxMesh(THREE, mat, sx, sy, sz, withEdges) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    if (withEdges !== false) edges(THREE, m);
    return m;
  }
  function extrudeShape(THREE, mat, shape, depth, threshold) {
    var geo = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: false, steps: 1, curveSegments: 1 });
    geo.translate(0, 0, -depth / 2);
    var m = new THREE.Mesh(geo, mat);
    edges(THREE, m, 0.44, threshold === undefined ? 18 : threshold);
    return m;
  }
  /* 沿 Z 居中的带水平坐槽斜/平梁 */
  function carvedBeam(THREE, mat, opts) {
    var xL = opts.xL, xR = opts.xR, slope = opts.slope || 0, yc = opts.yCenter || 0, hh = opts.halfH, sz = opts.sz;
    function yT(x) { return yc + slope * x + hh; }
    function yB(x) { return yc + slope * x - hh; }
    var s = new THREE.Shape();
    var cut = opts.cut;
    if (cut && cut.side === 'top') {
      s.moveTo(xL, yB(xL));
      s.lineTo(xR, yB(xR));
      s.lineTo(xR, yT(xR));
      s.lineTo(cut.x1, yT(cut.x1));
      s.lineTo(cut.x1, cut.yCut);
      s.lineTo(cut.x0, cut.yCut);
      s.lineTo(cut.x0, yT(cut.x0));
      s.lineTo(xL, yT(xL));
    } else if (cut && cut.side === 'bottom') {
      s.moveTo(xL, yB(xL));
      s.lineTo(cut.x0, yB(cut.x0));
      s.lineTo(cut.x0, cut.yCut);
      s.lineTo(cut.x1, cut.yCut);
      s.lineTo(cut.x1, yB(cut.x1));
      s.lineTo(xR, yB(xR));
      s.lineTo(xR, yT(xR));
      s.lineTo(xL, yT(xL));
    } else {
      s.moveTo(xL, yB(xL));
      s.lineTo(xR, yB(xR));
      s.lineTo(xR, yT(xR));
      s.lineTo(xL, yT(xL));
    }
    s.closePath();
    return extrudeShape(THREE, mat, s, sz);
  }
  /* 真实凹陷三维卯口底座：顶面在局部 y=0，底面 y=-H */
  function recessedBlock(THREE, bodyMat, slotMat, W, H, D, cavW, cavH, cavD) {
    var g = new THREE.Group();
    var botH = H - cavH;
    var base = boxMesh(THREE, bodyMat, W, botH, D);
    base.position.set(0, -cavH - botH / 2, 0);
    g.add(base);
    var floor = boxMesh(THREE, slotMat, cavW - 0.008, 0.016, cavD - 0.008, false);
    floor.position.set(0, -cavH + 0.008, 0);
    g.add(floor);
    var sideW = (W - cavW) / 2;
    [-1, 1].forEach(function (sx) {
      var wall = boxMesh(THREE, bodyMat, sideW, cavH, D);
      wall.position.set(sx * (cavW + sideW) / 2, -cavH / 2, 0);
      g.add(wall);
    });
    var fbD = (D - cavD) / 2;
    [-1, 1].forEach(function (sz) {
      var wall = boxMesh(THREE, bodyMat, cavW, cavH, fbD);
      wall.position.set(0, -cavH / 2, sz * (cavD + fbD) / 2);
      g.add(wall);
    });
    return g;
  }
  /* 表面预钻暗色销孔环 */
  function pegHoleRing(THREE, slotMat, r, axis) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.014, 12), slotMat);
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    else if (axis === 'x') m.rotation.z = Math.PI / 2;
    return m;
  }
  /* 带帽木销（支持 x / y / z 轴，len 为两销帽内侧净距） */
  function pegMesh(THREE, mat, len, r, axis) {
    var g = new THREE.Group();
    var capH = 0.036;
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), mat);
    g.add(shaft);
    [-1, 1].forEach(function (s) {
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.55, r * 1.55, capH, 12), mat);
      cap.position.y = s * (len / 2 + capH / 2);
      edges(THREE, cap, 0.32, 24);
      g.add(cap);
    });
    if (axis === 'z') g.rotation.x = Math.PI / 2;
    else if (axis === 'x') g.rotation.z = -Math.PI / 2;
    return g;
  }
  /* 浅凹卯口示意板（用于柱头留卯） */
  function mortisePlate(THREE, mat, rimMat, w, d) {
    var g = new THREE.Group();
    var hole = boxMesh(THREE, mat, w - 0.015, 0.02, d - 0.015, false);
    hole.position.y = 0.01;
    g.add(hole);
    var t = 0.04;
    [[0, -(d + t) / 2], [0, (d + t) / 2]].forEach(function (p) {
      var bar = boxMesh(THREE, rimMat, w + t * 2, 0.032, t);
      bar.position.set(p[0], 0.016, p[1]);
      g.add(bar);
    });
    [[-(w + t) / 2, 0], [(w + t) / 2, 0]].forEach(function (p) {
      var bar = boxMesh(THREE, rimMat, t, 0.032, d);
      bar.position.set(p[0], 0.016, p[1]);
      g.add(bar);
    });
    return g;
  }

  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* ============================================================ 材质（懒建） */
  var M = null;
  function mats(THREE) {
    if (M) return M;
    M = {
      san: wood(THREE, 0xb08f63),         // 三节苗：蜜色杉木
      san2: wood(THREE, 0xc3a274),        // 同系搭接对件：浅一档区分接缝
      wu: wood(THREE, 0x9c4a30),          // 五节苗：红褐
      wu2: wood(THREE, 0xb1583a),         // 五节苗折角对件：亮红褐区分接缝
      dark: wood(THREE, 0x382d23, 0.9),   // 牛头 / 节点木
      joint: wood(THREE, 0x2a2119, 0.88), // 木销
      slot: wood(THREE, 0x120c07, 0.96),  // 卯口槽底 / 销孔
      rim: wood(THREE, 0x5c462e, 0.86)    // 榫头 / 卯口框
    };
    return M;
  }

  /* ============================================================ 六式 */
  /* 每式返回 parts: [{ obj, fromP, toP, t0, t1 }] */
  var DEMOS = [

    /* ---------- 1 牛头承插 ---------- */
    {
      name: '牛头承插',
      sub: '榫肩坐实 · 方榫入槽 · 横向穿销',
      desc: '斜苗端头削出水平榫肩与下垂方榫，垂直落进牛头顶面凿出的凹陷卯口；再沿横向打入木销穿过牛头壁与方榫，把拱脚推力稳稳锁进桥台。',
      cam: [2.35, 1.55, 2.75],
      build: function (T, root) {
        var m = mats(T), parts = [];
        // 牛头：顶面 y=0，真实凹槽 0.46 × 0.38 × 0.34
        var head = recessedBlock(T, m.dark, m.slot, 1.50, 0.90, 1.20, 0.46, 0.38, 0.34);
        [-0.602, 0.602].forEach(function (zPos) {
          var hole = pegHoleRing(T, m.slot, 0.058, 'z');
          hole.position.set(0, -0.20, zPos);
          head.add(hole);
        });
        root.add(head);

        // 斜苗组：水平榫肩底贴 y=0.002，方榫下探入凹槽 [-0.34, 0]
        var beamG = new T.Group();
        var sh = new T.Shape();
        sh.moveTo(-1.35, 0.68);
        sh.lineTo(-0.24, 0.002);
        sh.lineTo(0.22, 0.002);
        sh.lineTo(0.22, 0.32);
        sh.lineTo(-1.14, 1.04);
        sh.closePath();
        beamG.add(extrudeShape(T, m.san, sh, 0.30));

        var tenon = boxMesh(T, m.rim, 0.36, 0.34, 0.28);
        tenon.position.set(0, -0.17, 0);
        beamG.add(tenon);

        var bFrom = new T.Vector3(0, 1.10, 0), bTo = new T.Vector3(0, 0, 0);
        beamG.position.copy(bFrom);
        root.add(beamG);
        parts.push({ obj: beamG, fromP: bFrom, toP: bTo, t0: 0.05, t1: 0.46 });

        // 横向穿销：沿 Z 轴穿透牛头前后壁与方榫（y=-0.20）
        var peg = pegMesh(T, m.joint, 1.206, 0.054, 'z');
        var pFrom = new T.Vector3(0, -0.20, 1.25), pTo = new T.Vector3(0, -0.20, 0);
        peg.position.copy(pFrom);
        root.add(peg);
        parts.push({ obj: peg, fromP: pFrom, toP: pTo, t0: 0.56, t1: 0.86 });
        return parts;
      }
    },

    /* ---------- 2 搭接穿销 ---------- */
    {
      name: '搭接穿销',
      sub: '阶梯半榫 · 双销贯锁 · 短木接长',
      desc: '同排两根短苗在接头处各刻掉一半断面、上下阶梯咬合；待上段垂直落合后，两根竖向木销同时穿透双层半榫，靠木销受剪把短料接成完整受压杆。',
      cam: [2.45, 1.45, 2.75],
      build: function (T, root) {
        var m = mats(T), parts = [];
        // 左段下托半榫（静态）
        var sL = new T.Shape();
        sL.moveTo(-1.42, -0.18);
        sL.lineTo(0.42, -0.18);
        sL.lineTo(0.42, -0.002);
        sL.lineTo(-0.42, -0.002);
        sL.lineTo(-0.42, 0.18);
        sL.lineTo(-1.42, 0.18);
        sL.closePath();
        root.add(extrudeShape(T, m.san, sL, 0.36));

        // 右段上扣半榫（垂直落合，微缩 3mm 防竖向共面闪烁）
        var sR = new T.Shape();
        sR.moveTo(-0.417, 0.002);
        sR.lineTo(0.417, 0.002);
        sR.lineTo(0.417, -0.18);
        sR.lineTo(1.42, -0.18);
        sR.lineTo(1.42, 0.18);
        sR.lineTo(-0.417, 0.18);
        sR.closePath();
        var right = extrudeShape(T, m.san2, sR, 0.36);
        [-0.20, 0.20].forEach(function (px) {
          var hole = pegHoleRing(T, m.slot, 0.056, 'y');
          hole.position.set(px, 0.182, 0);
          right.add(hole);
        });
        var rFrom = new T.Vector3(0, 0.88, 0), rTo = new T.Vector3(0, 0, 0);
        right.position.copy(rFrom);
        root.add(right);
        parts.push({ obj: right, fromP: rFrom, toP: rTo, t0: 0.06, t1: 0.46 });

        // 双竖销：均位于搭接区 [-0.41, +0.41] 内，同时穿锁上下两半榫
        [[-0.20, 0.56, 0.78], [0.20, 0.68, 0.90]].forEach(function (cfg) {
          var peg = pegMesh(T, m.joint, 0.366, 0.052, 'y');
          var from = new T.Vector3(cfg[0], 1.30, 0), to = new T.Vector3(cfg[0], 0, 0);
          peg.position.copy(from);
          root.add(peg);
          parts.push({ obj: peg, fromP: from, toP: to, t0: cfg[1], t1: cfg[2] });
        });
        return parts;
      }
    },

    /* ---------- 3 别压半榫 ---------- */
    {
      name: '别压半榫',
      sub: '错排编织 · 横串双向刻槽 · 三销锁死',
      desc: '三节苗与五节苗在 Z 向错排并行、互不碰撞：先在两排三节苗顶面水平槽口落入横串节点木，再将刻有下槽的五节苗垂直扣入节点木中槽，最后打入三根竖销将双系互锁。',
      cam: [2.75, 1.85, 3.05],
      build: function (T, root) {
        var m = mats(T), parts = [];
        // 1) 下层三节苗两排错位（z = -0.44, +0.44），顶面刻严格水平坐槽 yCut = +0.03
        [-0.44, 0.44].forEach(function (zr) {
          var b = carvedBeam(T, m.san, {
            xL: -1.08, xR: 1.08, slope: 0.34, yCenter: -0.04, halfH: 0.17, sz: 0.28,
            cut: { x0: -0.21, x1: 0.21, yCut: 0.03, side: 'top' }
          });
          b.position.z = zr;
          root.add(b);
        });

        // 2) 横串节点木（先落入三节苗水平坐槽）：底面 y=+0.032，中槽 y=+0.170，外肩顶 y=+0.250
        var tieG = new T.Group();
        var tieBase = boxMesh(T, m.dark, 0.412, 0.138, 1.44);
        tieBase.position.set(0, 0.101, 0);   // y ∈ [0.032, 0.170]
        tieG.add(tieBase);
        [-0.435, 0.435].forEach(function (zs) {
          var shoulder = boxMesh(T, m.dark, 0.412, 0.080, 0.57);
          shoulder.position.set(0, 0.210, zs); // y ∈ [0.170, 0.250]，中留 [-0.15, +0.15] 槽
          tieG.add(shoulder);
        });
        [-0.44, 0.44].forEach(function (zr) {
          var hole = pegHoleRing(T, m.slot, 0.058, 'y');
          hole.position.set(0, 0.251, zr);
          tieG.add(hole);
        });
        var tFrom = new T.Vector3(0, 0.38, 0), tTo = new T.Vector3(0, 0, 0);
        tieG.position.copy(tFrom);
        root.add(tieG);
        parts.push({ obj: tieG, fromP: tFrom, toP: tTo, t0: 0.06, t1: 0.34 });

        // 3) 上层五节苗（中排 z=0，与外排留 0.16m 净距），底面水平半榫槽 yCut=+0.172 扣进中槽
        var upper = carvedBeam(T, m.wu, {
          xL: -1.08, xR: 1.08, slope: 0.10, yCenter: 0.26, halfH: 0.15, sz: 0.28,
          cut: { x0: -0.21, x1: 0.21, yCut: 0.172, side: 'bottom' }
        });
        var uHole = pegHoleRing(T, m.slot, 0.058, 'y');
        uHole.position.set(0, 0.411, 0);
        upper.add(uHole);
        var uFrom = new T.Vector3(0, 0.65, 0), uTo = new T.Vector3(0, 0, 0);
        upper.position.copy(uFrom);
        root.add(upper);
        parts.push({ obj: upper, fromP: uFrom, toP: uTo, t0: 0.40, t1: 0.68 });

        // 4) 三根竖向穿销：外排锁横串与三节苗，中排锁五节苗与横串
        [
          { z: -0.44, len: 0.464, toY: 0.020, t0: 0.74, t1: 0.88 },
          { z:  0.44, len: 0.464, toY: 0.020, t0: 0.78, t1: 0.92 },
          { z:  0.00, len: 0.382, toY: 0.221, t0: 0.82, t1: 0.96 }
        ].forEach(function (cfg) {
          var peg = pegMesh(T, m.joint, cfg.len, 0.054, 'y');
          var from = new T.Vector3(0, 1.38, cfg.z), to = new T.Vector3(0, cfg.toY, cfg.z);
          peg.position.copy(from);
          root.add(peg);
          parts.push({ obj: peg, fromP: from, toP: to, t0: cfg.t0, t1: cfg.t1 });
        });
        return parts;
      }
    },

    /* ---------- 4 骑搭节点 ---------- */
    {
      name: '骑搭节点',
      sub: '错排横串 · 左陡右缓折角骑搭 · 四销锁固',
      desc: '在 x=±9.48 节点处，两排三节苗错位承托横串节点木；中排五节苗从左下以更陡倾角爬上骑压节点木，向右折转为平缓斜段伸向跨中，四根竖销将双系与节点木牢牢锁死。',
      cam: [2.85, 1.90, 3.15],
      build: function (T, root) {
        var m = mats(T), parts = [];
        // 1) 下层三节苗两排错位（z = -0.44, +0.44），顶面水平坐槽 yCut = 0.00
        [-0.44, 0.44].forEach(function (zr) {
          var b = carvedBeam(T, m.san, {
            xL: -1.12, xR: 1.12, slope: 0.34, yCenter: -0.06, halfH: 0.18, sz: 0.26,
            cut: { x0: -0.22, x1: 0.22, yCut: 0.00, side: 'top' }
          });
          b.position.z = zr;
          root.add(b);
        });

        // 2) 横串节点木（先落入两排三节苗水平槽）：底 y=+0.002，顶 y=+0.200
        var tieG = new T.Group();
        tieG.add(boxMesh(T, m.dark, 0.432, 0.198, 1.40));
        [-0.44, 0.44].forEach(function (zr) {
          var hole = pegHoleRing(T, m.slot, 0.056, 'y');
          hole.position.set(0, 0.100, zr);
          tieG.add(hole);
        });
        var tFrom = new T.Vector3(0, 0.44, 0), tTo = new T.Vector3(0, 0.101, 0);
        tieG.position.copy(tFrom);
        root.add(tieG);
        parts.push({ obj: tieG, fromP: tFrom, toP: tTo, t0: 0.06, t1: 0.30 });

        // 3) 中排五节苗（z=0，与外排留 0.18m 净距）：左陡（slope=+0.48）+ 右缓（slope=+0.16）折角骑搭
        var sWL = new T.Shape();
        sWL.moveTo(-1.12, -0.235);
        sWL.lineTo(-0.21, 0.202);
        sWL.lineTo(-0.003, 0.202);
        sWL.lineTo(-0.003, 0.482);
        sWL.lineTo(-0.21, 0.482);
        sWL.lineTo(-1.12, 0.045);
        sWL.closePath();
        var wuLeft = extrudeShape(T, m.wu, sWL, 0.26);
        var hWL = pegHoleRing(T, m.slot, 0.054, 'y');
        hWL.position.set(-0.105, 0.483, 0);
        wuLeft.add(hWL);
        var wlFrom = new T.Vector3(0, 0.58, 0), wlTo = new T.Vector3(0, 0, 0);
        wuLeft.position.copy(wlFrom);
        root.add(wuLeft);
        parts.push({ obj: wuLeft, fromP: wlFrom, toP: wlTo, t0: 0.34, t1: 0.54 });

        var sWR = new T.Shape();
        sWR.moveTo(0.003, 0.202);
        sWR.lineTo(0.21, 0.202);
        sWR.lineTo(1.12, 0.348);
        sWR.lineTo(1.12, 0.628);
        sWR.lineTo(0.21, 0.482);
        sWR.lineTo(0.003, 0.482);
        sWR.closePath();
        var wuRight = extrudeShape(T, m.wu2, sWR, 0.26);
        var hWR = pegHoleRing(T, m.slot, 0.054, 'y');
        hWR.position.set(0.105, 0.483, 0);
        wuRight.add(hWR);
        var wrFrom = new T.Vector3(0, 0.58, 0), wrTo = new T.Vector3(0, 0, 0);
        wuRight.position.copy(wrFrom);
        root.add(wuRight);
        parts.push({ obj: wuRight, fromP: wrFrom, toP: wrTo, t0: 0.46, t1: 0.68 });

        // 4) 四根竖向穿销：中排双销锁五节苗与横串，外排双销锁横串与三节苗
        [
          { x: -0.105, z:  0.00, len: 0.484, toY:  0.242, t0: 0.72, t1: 0.86 },
          { x:  0.105, z:  0.00, len: 0.484, toY:  0.242, t0: 0.76, t1: 0.90 },
          { x:  0.000, z: -0.44, len: 0.444, toY: -0.020, t0: 0.80, t1: 0.94 },
          { x:  0.000, z:  0.44, len: 0.444, toY: -0.020, t0: 0.84, t1: 0.96 }
        ].forEach(function (cfg) {
          var peg = pegMesh(T, m.joint, cfg.len, 0.050, 'y');
          var from = new T.Vector3(cfg.x, 1.40, cfg.z), to = new T.Vector3(cfg.x, cfg.toY, cfg.z);
          peg.position.copy(from);
          root.add(peg);
          parts.push({ obj: peg, fromP: from, toP: to, t0: cfg.t0, t1: cfg.t1 });
        });
        return parts;
      }
    },

    /* ---------- 5 平苗叠压 ---------- */
    {
      name: '平苗叠压',
      sub: '五节苗托底 · 垫木居中 · 三节苗压顶穿销',
      desc: '跨中平直段：下层五节苗先稳立托底，居中垫入横串节点木后再压上承托桥面的三节苗平苗，最后两根长销垂直穿锁三层——上部荷载愈重，叠压咬合愈紧。',
      cam: [2.80, 1.75, 3.05],
      build: function (T, root) {
        var m = mats(T), parts = [];
        // 底层五节苗（静态）：y ∈ [-0.40, -0.12]
        var lower = boxMesh(T, m.wu, 2.20, 0.28, 0.46);
        lower.position.set(0, -0.26, 0);
        root.add(lower);

        // 1) 横串垫木落到五节苗顶面：y ∈ [-0.12, -0.02]
        var pad = boxMesh(T, m.dark, 0.52, 0.10, 0.66);
        var padFrom = new T.Vector3(0, 0.40, 0), padTo = new T.Vector3(0, -0.07, 0);
        pad.position.copy(padFrom);
        root.add(pad);
        parts.push({ obj: pad, fromP: padFrom, toP: padTo, t0: 0.06, t1: 0.32 });

        // 2) 上层三节苗平苗落压到垫木顶面：y ∈ [-0.02, +0.30]
        var upper = boxMesh(T, m.san, 2.20, 0.32, 0.50);
        [-0.14, 0.14].forEach(function (px) {
          var hole = pegHoleRing(T, m.slot, 0.056, 'y');
          hole.position.set(px, 0.161, 0);
          upper.add(hole);
        });
        var uFrom = new T.Vector3(0, 0.72, 0), uTo = new T.Vector3(0, 0.14, 0);
        upper.position.copy(uFrom);
        root.add(upper);
        parts.push({ obj: upper, fromP: uFrom, toP: uTo, t0: 0.38, t1: 0.68 });

        // 3) 两根长木销（位于垫木宽幅 [-0.26, +0.26] 内），贯穿三层
        [[-0.14, 0.74, 0.88], [0.14, 0.80, 0.96]].forEach(function (cfg) {
          var peg = pegMesh(T, m.joint, 0.704, 0.054, 'y');
          var from = new T.Vector3(cfg[0], 1.32, 0), to = new T.Vector3(cfg[0], -0.05, 0);
          peg.position.copy(from);
          root.add(peg);
          parts.push({ obj: peg, fromP: from, toP: to, t0: cfg[1], t1: cfg[2] });
        });
        return parts;
      }
    },

    /* ---------- 6 柱脚暗榫 ---------- */
    {
      name: '柱脚暗榫',
      sub: '柱肩坐实 · 方榫入梁 · 水平暗销',
      desc: '廊柱柱脚削出方榫，柱肩严实坐落在桥面梁上，方榫深入凹陷卯口，侧面再沿梁宽水平打入暗销锁死；柱头另留卯口承托上方廊屋梁架。',
      cam: [2.25, 1.45, 2.55],
      build: function (T, root) {
        var m = mats(T), parts = [];
        // 桥面梁：顶面 y=-0.12，真实凹槽 0.18 × 0.22 × 0.18
        var beam = recessedBlock(T, m.san, m.slot, 1.70, 0.34, 0.56, 0.18, 0.22, 0.18);
        beam.position.set(0, -0.12, 0);
        [-0.282, 0.282].forEach(function (zPos) {
          var hole = pegHoleRing(T, m.slot, 0.050, 'z');
          hole.position.set(0, -0.12, zPos);
          beam.add(hole);
        });
        root.add(beam);

        // 1) 廊柱：柱肩底面 y=0 坐实梁顶 y=-0.12，方榫下探入卯口 [-0.32, -0.12]
        var col = new T.Group();
        var shaft = boxMesh(T, m.rim, 0.26, 0.86, 0.26);
        shaft.position.y = 0.43;
        col.add(shaft);
        var tenon = boxMesh(T, m.san2, 0.15, 0.20, 0.15);
        tenon.position.y = -0.10;
        col.add(tenon);
        var topSlot = mortisePlate(T, m.slot, m.rim, 0.14, 0.14);
        topSlot.position.y = 0.86;
        col.add(topSlot);
        var cFrom = new T.Vector3(0, 1.05, 0), cTo = new T.Vector3(0, -0.12, 0);
        col.position.copy(cFrom);
        root.add(col);
        parts.push({ obj: col, fromP: cFrom, toP: cTo, t0: 0.06, t1: 0.50 });

        // 2) 水平暗销沿 Z 轴穿透桥面梁前后壁与柱脚方榫中心（y=-0.24）
        var peg = pegMesh(T, m.joint, 0.566, 0.048, 'z');
        var pFrom = new T.Vector3(0, -0.24, 1.05), pTo = new T.Vector3(0, -0.24, 0);
        peg.position.copy(pFrom);
        root.add(peg);
        parts.push({ obj: peg, fromP: pFrom, toP: pTo, t0: 0.60, t1: 0.86 });
        return parts;
      }
    }
  ];

  /* ============================================================ 运行时 */
  var S = {
    open: false,
    idx: 0,
    renderer: null,
    scene: null,
    camera: null,
    controls: null,
    root: null,
    parts: null,
    t0: 0,
    manual: null,
    raf: 0,
    dom: null,
    DUR: 4.6
  };

  function ensureDom(THREE) {
    if (S.dom) return;
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var veil = document.createElement('div');
    veil.className = 'jg-veil';
    veil.innerHTML =
      '<div class="jg-card">' +
        '<div class="jg-head"><h2>榫卯节点图鉴</h2><span class="sub">JOINT ATLAS · 六式 · 物理装配示意</span>' +
        '<button class="x" data-jg="close" title="关闭">✕</button></div>' +
        '<div class="jg-tabs"></div>' +
        '<div class="jg-stage"><canvas></canvas><span class="jg-hint">拖动旋转 · 滚轮缩放</span>' +
        '<input class="jg-scrub" data-jg="scrub" type="range" min="0" max="1000" value="1000" title="拖动看装配过程">' +
        '<button class="jg-replay" data-jg="replay">↻ 重播装配</button></div>' +
        '<div class="jg-caption"><div class="jg-nav">' +
        '<button data-jg="prev" title="上一式">‹</button><button data-jg="next" title="下一式">›</button></div>' +
        '<div class="jg-text"><h3></h3><p></p></div></div>' +
      '</div>';
    document.body.appendChild(veil);

    S.dom = {
      veil: veil,
      tabs: veil.querySelector('.jg-tabs'),
      canvas: veil.querySelector('canvas'),
      scrub: veil.querySelector('.jg-scrub'),
      h3: veil.querySelector('.jg-text h3'),
      p: veil.querySelector('.jg-text p'),
      stage: veil.querySelector('.jg-stage')
    };

    DEMOS.forEach(function (d, i) {
      var b = document.createElement('button');
      b.textContent = (i + 1) + ' ' + d.name;
      b.addEventListener('click', function () { show(i); });
      S.dom.tabs.appendChild(b);
    });

    veil.addEventListener('click', function (e) {
      var act = e.target && e.target.getAttribute && e.target.getAttribute('data-jg');
      if (act === 'close') close();
      else if (act === 'replay') replay();
      else if (act === 'prev') show((S.idx + DEMOS.length - 1) % DEMOS.length);
      else if (act === 'next') show((S.idx + 1) % DEMOS.length);
      else if (e.target === veil) close();
    });
    S.dom.scrub.addEventListener('input', function () {
      S.manual = parseInt(S.dom.scrub.value, 10) / 1000;
    });

    window.addEventListener('keydown', function (e) {
      if (!S.open) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show((S.idx + DEMOS.length - 1) % DEMOS.length);
      else if (e.key === 'ArrowRight') show((S.idx + 1) % DEMOS.length);
      else if (e.key === 'r' || e.key === 'R') replay();
    });

    /* 三维小舞台 */
    S.renderer = new THREE.WebGLRenderer({ canvas: S.dom.canvas, antialias: true, alpha: true });
    S.renderer.setClearColor(0x000000, 0);
    S.renderer.outputEncoding = THREE.sRGBEncoding;
    S.scene = new THREE.Scene();
    S.camera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
    S.camera.position.set(2.45, 1.65, 2.75);
    S.controls = new THREE.OrbitControls(S.camera, S.dom.canvas);
    S.controls.enableDamping = true;
    S.controls.dampingFactor = 0.08;
    S.controls.enablePan = false;
    S.controls.minDistance = 1.2;
    S.controls.maxDistance = 9;
    S.controls.target.set(0, 0.05, 0);

    var hemi = new THREE.HemisphereLight(0xfff2e0, 0x3a2c1e, 0.85);
    S.scene.add(hemi);
    var key = new THREE.DirectionalLight(0xffe0b0, 1.5);
    key.position.set(3, 5, 4);
    S.scene.add(key);
    var fill = new THREE.DirectionalLight(0xa9cfe0, 0.45);
    fill.position.set(-4, 2, -3);
    S.scene.add(fill);

    var ground = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 40),
      new THREE.MeshBasicMaterial({ color: 0x2a2118, transparent: true, opacity: 0.55 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.78;
    S.scene.add(ground);

    S.root = new THREE.Group();
    S.scene.add(S.root);

    sizeStage();
    window.addEventListener('resize', sizeStage);
  }

  function sizeStage() {
    if (!S.dom) return;
    var w = S.dom.stage.clientWidth, h = S.dom.stage.clientHeight;
    if (!w || !h) return;
    S.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    S.renderer.setSize(w, h, false);
    S.camera.aspect = w / h;
    S.camera.updateProjectionMatrix();
  }

  function show(i) {
    var T = window.THREE;
    ensureDom(T);
    S.idx = (i + DEMOS.length) % DEMOS.length;
    var d = DEMOS[S.idx];
    while (S.root.children.length) S.root.remove(S.root.children[0]);
    S.parts = d.build(T, S.root);
    S.t0 = performance.now();
    S.manual = null;
    S.dom.scrub.value = 0;
    S.camera.position.set(d.cam[0], d.cam[1], d.cam[2]);
    S.controls.target.set(0, 0.05, 0);
    var az0 = Math.atan2(d.cam[2], d.cam[0]);
    S.controls.minAzimuthAngle = az0 - 0.95;
    S.controls.maxAzimuthAngle = az0 + 0.95;
    S.controls.autoRotate = false;
    Array.prototype.forEach.call(S.dom.tabs.children, function (b, k) {
      b.className = k === S.idx ? 'on' : '';
    });
    S.dom.h3.innerHTML = '<em>' + String(S.idx + 1).padStart(2, '0') + '</em>' + d.name +
      ' <span style="font-size:11px;color:#7c7061;letter-spacing:.1em;">' + d.sub + '</span>';
    S.dom.p.textContent = d.desc;
    if (!S.open) {
      S.dom.veil.classList.add('open');
      S.open = true;
      sizeStage();
    }
    loop();
  }

  function replay() {
    var d = DEMOS[S.idx];
    while (S.root.children.length) S.root.remove(S.root.children[0]);
    S.parts = d.build(window.THREE, S.root);
    S.t0 = performance.now();
    S.manual = null;
    S.dom.scrub.value = 0;
    loop();
  }

  function applyParts(now, forceP) {
    var p = forceP !== undefined ? forceP : (S.manual !== null ? S.manual : Math.min(1, (now - S.t0) / (S.DUR * 1000)));
    if (S.dom && S.manual === null && forceP === undefined) {
      S.dom.scrub.value = Math.round(p * 1000);
    } else if (S.dom && forceP !== undefined) {
      S.dom.scrub.value = Math.round(forceP * 1000);
    }
    for (var i = 0; i < S.parts.length; i++) {
      var pt = S.parts[i];
      var k = (p - pt.t0) / (pt.t1 - pt.t0);
      k = Math.max(0, Math.min(1, k));
      var e = easeInOut(k);
      pt.obj.position.set(
        pt.fromP.x + (pt.toP.x - pt.fromP.x) * e,
        pt.fromP.y + (pt.toP.y - pt.fromP.y) * e,
        pt.fromP.z + (pt.toP.z - pt.fromP.z) * e
      );
    }
    return p;
  }

  function loop() {
    cancelAnimationFrame(S.raf);
    var step = function () {
      if (!S.open) return;
      applyParts(performance.now());
      S.controls.update();
      S.renderer.render(S.scene, S.camera);
      S.raf = requestAnimationFrame(step);
    };
    S.raf = requestAnimationFrame(step);
  }

  function open(idx) {
    show(idx === undefined ? 0 : idx);
  }
  function close() {
    S.open = false;
    cancelAnimationFrame(S.raf);
    if (S.dom) S.dom.veil.classList.remove('open');
  }

  global.JointGallery = {
    version: VERSION,
    open: open,
    close: close,
    isOpen: function () { return S.open; },
    _snap: function (p) {
      var val = p === undefined ? 1 : p;
      S.manual = val;
      applyParts(performance.now(), val);
      S.renderer.render(S.scene, S.camera);
    },
    _state: S,
    demos: DEMOS.map(function (d) { return d.name; })
  };

})(typeof window !== 'undefined' ? window : this);
