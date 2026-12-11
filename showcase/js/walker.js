/*!
 * Beijian Bridge Showcase — WASD Character Exploration & Bridge Folklore Story Engine (V11)
 * Features:
 *   - Stylized Song/Qing Traveler Avatar with articulated walking gait & corridor lantern
 *   - Smooth WASD / Arrow movement + Shift brisk-walk + Mouse-drag camera look + F (1st/3rd person)
 *   - Exact multi-surface height & collision solver:
 *       West/East Cobblestone Plazas <-> Broad Stone Stairs <-> Arched 51.87m Bridge Deck
 *       <-> Natural Riverbanks <-> Diagonal 27-Stone Dingbu Water-Harp (steps play musical notes!)
 *   - Spatial Folklore Story Trigger ("名知州，做知州，回道士，为民生，建廊桥"):
 *       ONLY unfolds when the character walks onto & across Beijian Bridge!
 *   - Subtle 3D Ink-Gold Taoist Chess Phantom scene on the bridge that dissolves upon story finale.
 */
(function (global) {
  'use strict';

  /* Authentic 4-Act Folklore Story: 泰顺北涧桥 · 知州建桥传奇 */
  var BRIDGE_STORY = [
    {
      act: '壹 · 桥头逢弈',
      title: '双溪旧便桥，二道士对弈',
      body: '古时此处原有一座窄小便桥。两名云游道士路过，见两岸青山对峙、泗水洄澜，遂摆开棋盘，在桥上一边赏景、一边对弈。',
      quote: ''
    },
    {
      act: '贰 · 婆孙求道',
      title: '老妪牵稚子，两度请让道',
      body: '不多时，一位老婆婆牵着名叫「知州」的年幼孙子走来。见桥路被堵，老婆婆两度恭敬相请：「麻烦二位道长让个道，让我和知州过桥！」',
      quote: ''
    },
    {
      act: '叁 · 道士戏言',
      title: '闻童名大笑，戏语嘲婆孙',
      body: '二道士听闻小童竟叫「知州」大笑不止，不情愿地起身让道，随口取笑。老婆婆既羞且怒，只得低头牵着小知州匆匆过桥离去。',
      quote: '「八十婆婆不知羞，小小孩童叫知州。此孩若有知州做，北涧桥上水漂流。」'
    },
    {
      act: '肆 · 为民建虹',
      title: '名知州做知州，康熙十三年建廊桥',
      body: '多年后，孩童果真考中知州；上任当年冬日泗溪突发百年大水，旧便桥被冲毁。清康熙十三年（1674年），知州为民请命，于北涧之上重建宏伟廊桥，灰瓦红身、飞檐如虹，流传至今。',
      quote: ''
    }
  ];

  var DINGBU_P0 = { x: 16.2, z: 15.2 };
  var DINGBU_P1 = { x: -1.4, z: 39.2 };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  /* ==================== 1. Build Stylized Song/Qing Traveler Avatar ==================== */
  function buildTravelerAvatar(THREE) {
    var root = new THREE.Group();
    root.name = 'TravelerAvatar';

    var matRobe   = new THREE.MeshStandardMaterial({ color: 0x2e4a52, roughness: 0.78, metalness: 0.04 });
    var matInner  = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.85, metalness: 0.02 });
    var matSash   = new THREE.MeshStandardMaterial({ color: 0xb83728, roughness: 0.62, metalness: 0.05 });
    var matSkin   = new THREE.MeshStandardMaterial({ color: 0xebd0b4, roughness: 0.72, metalness: 0.02 });
    var matHair   = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.80, metalness: 0.06 });
    var matBoot   = new THREE.MeshStandardMaterial({ color: 0x2a221c, roughness: 0.88, metalness: 0.03 });
    var matLantern= new THREE.MeshStandardMaterial({
      color: 0xf4c062, emissive: new THREE.Color(0xff9a38), emissiveIntensity: 1.4, roughness: 0.4
    });

    // Soft contact shadow ring beneath feet
    var shCanvas = document.createElement('canvas'); shCanvas.width = shCanvas.height = 64;
    var sg = shCanvas.getContext('2d');
    var gr = sg.createRadialGradient(32, 32, 4, 32, 32, 30);
    gr.addColorStop(0, 'rgba(8,10,12,0.55)');
    gr.addColorStop(0.6, 'rgba(8,10,12,0.22)');
    gr.addColorStop(1, 'rgba(8,10,12,0)');
    sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64);
    var shadowDisc = new THREE.Mesh(
      new THREE.PlaneBufferGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCanvas), transparent: true, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI * 0.5;
    shadowDisc.position.y = 0.03;
    root.add(shadowDisc);

    // Body rig container (bobs gently with stride)
    var rig = new THREE.Group();
    root.add(rig);

    // Legs (hip pivots at y = 0.76)
    function makeLeg(xOff) {
      var piv = new THREE.Group();
      piv.position.set(xOff, 0.76, 0);
      var leg = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.075, 0.065, 0.64, 8), matInner);
      leg.position.y = -0.32;
      leg.castShadow = true;
      piv.add(leg);
      var boot = new THREE.Mesh(new THREE.BoxBufferGeometry(0.11, 0.12, 0.22), matBoot);
      boot.position.set(0, -0.68, 0.04);
      boot.castShadow = true;
      piv.add(boot);
      return piv;
    }
    var legL = makeLeg(-0.11);
    var legR = makeLeg( 0.11);
    rig.add(legL, legR);

    // Flowing lower scholar robe skirt
    var skirt = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.18, 0.27, 0.66, 12, 1, false), matRobe);
    skirt.position.y = 0.56;
    skirt.castShadow = true;
    rig.add(skirt);

    // Upper torso & crossed collar lapel
    var torso = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.19, 0.175, 0.52, 12), matRobe);
    torso.position.y = 1.12;
    torso.castShadow = true;
    rig.add(torso);

    var collar = new THREE.Mesh(new THREE.TorusBufferGeometry(0.13, 0.032, 6, 14), matInner);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.37;
    rig.add(collar);

    // Cinnabar waist sash
    var sash = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.188, 0.192, 0.11, 12), matSash);
    sash.position.y = 0.90;
    rig.add(sash);

    // Arms (shoulder pivots at y = 1.32)
    function makeArm(xOff, holdsLantern) {
      var piv = new THREE.Group();
      piv.position.set(xOff, 1.32, 0);
      var sleeve = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.068, 0.095, 0.48, 8), matRobe);
      sleeve.position.y = -0.24;
      sleeve.castShadow = true;
      piv.add(sleeve);
      var hand = new THREE.Mesh(new THREE.SphereBufferGeometry(0.052, 8, 8), matSkin);
      hand.position.y = -0.50;
      piv.add(hand);

      if (holdsLantern) {
        // Warm delicate bamboo pole + miniature traveler lantern (illuminates corridor gently!)
        var stick = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.012, 0.012, 0.42, 5), matBoot);
        stick.rotation.x = Math.PI * 0.42;
        stick.position.set(0, -0.48, 0.18);
        piv.add(stick);
        var lan = new THREE.Mesh(new THREE.SphereBufferGeometry(0.09, 10, 8), matLantern);
        lan.scale.set(1.0, 1.18, 1.0);
        lan.position.set(0, -0.56, 0.36);
        piv.add(lan);
        var pLight = new THREE.PointLight(0xffa44c, 0.36, 5.5, 2.0);
        pLight.position.set(0, -0.56, 0.36);
        piv.add(pLight);
        piv.userData.lanternLight = pLight;
      }
      return piv;
    }
    var armL = makeArm(-0.24, false);
    var armR = makeArm( 0.24, true);
    rig.add(armL, armR);

    // Head, scholar topknot & bamboo hat rim
    var headG = new THREE.Group();
    headG.position.y = 1.54;
    var head = new THREE.Mesh(new THREE.SphereBufferGeometry(0.145, 14, 12), matSkin);
    head.castShadow = true;
    headG.add(head);

    var hairCap = new THREE.Mesh(new THREE.SphereBufferGeometry(0.152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), matHair);
    hairCap.position.y = 0.015;
    headG.add(hairCap);

    var bun = new THREE.Mesh(new THREE.SphereBufferGeometry(0.058, 10, 8), matHair);
    bun.position.set(0, 0.175, -0.02);
    headG.add(bun);

    var pin = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.008, 0.008, 0.22, 5), matInner);
    pin.rotation.z = Math.PI * 0.5;
    pin.position.set(0, 0.175, -0.02);
    headG.add(pin);
    rig.add(headG);

    return {
      root: root,
      rig: rig,
      legL: legL,
      legR: legR,
      armL: armL,
      armR: armR,
      headG: headG,
      lanternLight: armR.userData.lanternLight
    };
  }

  /* ==================== 2. 3D Ink-Gold Taoist Chess Phantom Scene on Bridge ==================== */
  function buildStoryChessScene(THREE, bridge) {
    var g = new THREE.Group();
    g.name = 'TaoistChessPhantom';
    var baseX = -5.2;
    var baseY = bridge.deckY(baseX);
    g.position.set(baseX, baseY, -0.82);

    var ghostMat = new THREE.MeshStandardMaterial({
      color: 0xe8d5a8,
      emissive: new THREE.Color(0xd8a355),
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.42,
      roughness: 0.6
    });
    var boardMat = new THREE.MeshStandardMaterial({
      color: 0x8e6840, emissive: new THREE.Color(0x523414), emissiveIntensity: 0.35,
      transparent: true, opacity: 0.72, roughness: 0.7
    });

    // Low rustic wooden Go/chess table
    var tableTop = new THREE.Mesh(new THREE.BoxBufferGeometry(0.76, 0.06, 0.76), boardMat);
    tableTop.position.y = 0.44;
    g.add(tableTop);
    [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].forEach(function (c) {
      var l = new THREE.Mesh(new THREE.BoxBufferGeometry(0.06, 0.44, 0.06), boardMat);
      l.position.set(c[0], 0.22, c[1]);
      g.add(l);
    });

    // Scattered black & white Go stones on the board
    var stGeo = new THREE.CylinderBufferGeometry(0.028, 0.028, 0.018, 8);
    var mBlk = new THREE.MeshBasicMaterial({ color: 0x1c1a18, transparent: true, opacity: 0.75 });
    var mWht = new THREE.MeshBasicMaterial({ color: 0xf4eee0, transparent: true, opacity: 0.85 });
    [[-0.18, -0.14, 0], [-0.05, 0.10, 1], [0.12, -0.06, 0], [0.20, 0.14, 1], [0.02, -0.20, 1], [-0.14, 0.18, 0]].forEach(function (pt) {
      var st = new THREE.Mesh(stGeo, pt[2] ? mWht : mBlk);
      st.position.set(pt[0], 0.48, pt[1]);
      g.add(st);
    });

    // Two seated translucent Taoist scholar silhouettes facing each other across the Go board
    [-0.74, 0.74].forEach(function (dx) {
      var tao = new THREE.Group();
      tao.position.set(dx, 0, 0);
      var body = new THREE.Mesh(new THREE.ConeBufferGeometry(0.28, 0.92, 10), ghostMat);
      body.position.y = 0.46;
      tao.add(body);
      var hd = new THREE.Mesh(new THREE.SphereBufferGeometry(0.13, 10, 8), ghostMat);
      hd.position.y = 1.02;
      tao.add(hd);
      var bun = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.055, 0.065, 0.11, 8), ghostMat);
      bun.position.y = 1.18;
      tao.add(bun);
      g.add(tao);
    });

    // Subtle warm golden floor halo marking the story site
    var haloMat = new THREE.MeshBasicMaterial({
      color: 0xe6b462, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false
    });
    var halo = new THREE.Mesh(new THREE.RingBufferGeometry(0.75, 1.08, 32), haloMat);
    halo.rotation.x = -Math.PI * 0.5;
    halo.position.y = 0.04;
    g.add(halo);

    g.visible = false;
    return { group: g, baseY: baseY, halo: halo, ghostMat: ghostMat, boardMat: boardMat, haloMat: haloMat };
  }

  /* ==================== 3. Main Walker Controller ==================== */
  function buildWalker(THREE, scene, camera, controls, bridge, env, audio, opts) {
    opts = opts || {};
    var onStoryChange = opts.onStoryChange || function () {};
    var onModeChange  = opts.onModeChange  || function () {};
    var onHint        = opts.onHint        || function () {};

    var avatar = buildTravelerAvatar(THREE);
    avatar.root.visible = false;
    scene.add(avatar.root);

    var chessScene = buildStoryChessScene(THREE, bridge);
    scene.add(chessScene.group);

    /* State */
    var active = false;
    var firstPerson = false;
    var pos = new THREE.Vector3(-29.8, 8.41, 0.0); // Spawn on West Plaza facing Beijian Bridge!
    var yaw = Math.PI * 0.5;                       // +X (East toward the bridge entrance)
    var camYaw = Math.PI * 0.5;
    var camPitch = 0.18;
    var camDist = 5.2;
    var stridePhase = 0;
    var lastStepHalf = 0;
    var isOnBridge = false;
    var currentSurface = 'stone';

    // Story trigger state (strictly activated ONLY when character walks onto the bridge!)
    var story = {
      active: false,
      completed: false,
      dismissed: false,
      actIndex: -1,
      entryX: 0,
      maxProgress: 0
    };

    var keys = { w: false, a: false, s: false, d: false, shift: false };
    var isDragging = false;
    var lastDragX = 0, lastDragY = 0;
    var stoneCooldown = {};

    /* ---------- Exact Multi-Surface Height & Collision Solver ---------- */
    function distToDingbu(x, z) {
      var vx = DINGBU_P1.x - DINGBU_P0.x, vz = DINGBU_P1.z - DINGBU_P0.z;
      var len2 = vx * vx + vz * vz;
      var t = clamp(((x - DINGBU_P0.x) * vx + (z - DINGBU_P0.z) * vz) / len2, 0, 1);
      var px = DINGBU_P0.x + vx * t, pz = DINGBU_P0.z + vz * t;
      return { dist: Math.hypot(x - px, z - pz), t: t };
    }

    /* Solid Architectural & Botanical Colliders (Character Capsule Radius = 0.36m — ZERO Clipping!) */
    var PLAYER_R = 0.36;

    // Rotated OBB solid buildings: 4 corner Bridgehead Houses + 6 Sixi Village Houses
    var SOLID_BUILDINGS = [
      // 4 Bridgehead Houses (tightly padded against exterior verandas & West stilt balcony)
      { cx:  21.4, cz:  5.55, hw: 3.85, hd: 2.95, ry: 0 },
      { cx:  21.4, cz: -5.55, hw: 3.85, hd: 2.95, ry: 0 },
      { cx: -21.2, cz:  5.45, hw: 3.85, hd: 3.25, ry: 0 },
      { cx: -21.2, cz: -5.45, hw: 3.85, hd: 2.95, ry: 0 },
      // 6 Village Houses (exact coordinates & yaw matching environment.js!)
      { cx: -42.5, cz:  -8.5, hw: 6.1,  hd: 3.2,  ry:  0.08 },
      { cx: -36.5, cz: -22.5, hw: 5.0,  hd: 2.9,  ry: -0.18 },
      { cx: -45.0, cz:   7.5, hw: 5.3,  hd: 3.0,  ry:  0.14 },
      { cx:  42.5, cz: -10.5, hw: 5.8,  hd: 3.3,  ry: -0.12 },
      { cx:  37.5, cz: -24.5, hw: 4.8,  hd: 2.8,  ry:  0.15 },
      { cx:  44.5, cz:   9.5, hw: 5.3,  hd: 3.0,  ry: -0.18 }
    ];

    // Solid circular tree trunks & bamboo groves
    var SOLID_TREES = [
      { x:  20.4, z:  15.6, r: 1.55 }, // SE Ancient Camphor
      { x: -28.5, z: -11.5, r: 1.40 }, // NW Ancient Camphor
      { x: -27.2, z:  11.8, r: 0.85 }, // SW Red Maple
      { x:  27.5, z: -11.8, r: 0.85 }, // NE Red Maple
      { x:  33.5, z:  17.5, r: 0.80 }, // East Maple
      { x: -31.5, z: -26.0, r: 0.85 }, // Far NW Maple
      { x: -28.5, z:  14.8, r: 1.45 }, // West Bamboo
      { x:  21.5, z:  45.5, r: 1.45 }, // South Bamboo
      { x: -23.5, z: -20.5, r: 1.35 },
      { x:  23.0, z: -23.5, r: 1.35 }
    ];

    function hitsSolidBuilding(x, z, pad) {
      var r = pad !== undefined ? pad : PLAYER_R;
      for (var i = 0; i < SOLID_BUILDINGS.length; i++) {
        var b = SOLID_BUILDINGS[i];
        var dx = x - b.cx, dz = z - b.cz;
        var lx = dx, lz = dz;
        if (b.ry) {
          var c = Math.cos(-b.ry), s = Math.sin(-b.ry);
          lx = dx * c - dz * s;
          lz = dx * s + dz * c;
        }
        if (Math.abs(lx) < (b.hw + r) && Math.abs(lz) < (b.hd + r)) return true;
      }
      return false;
    }

    function hitsSolidTree(x, z, pad) {
      var r = pad !== undefined ? pad : PLAYER_R;
      for (var i = 0; i < SOLID_TREES.length; i++) {
        var tr = SOLID_TREES[i];
        if (Math.hypot(x - tr.x, z - tr.z) < (tr.r + r)) return true;
      }
      return false;
    }

    /* Exact Bridge Interior Clear-Walkway Bounds (respects benches at ±1.81, columns at ±2.18, front shrine at +1.18 & Taoist chess table!) */
    function isInsideBridgeWalkway(x, z, pad) {
      var r = pad !== undefined ? pad : PLAYER_R;
      if (Math.abs(x) > 25.45) return false;
      // Clear inner walkway stops strictly before wooden benches (z = ±1.81 -> clear center <= 1.81 - r)
      var maxZ = 1.80 - r;
      var minZ = -(1.80 - r);
      // Central 3-bay shrine protrudes inward on the +z side (|x| <= 5.45, shrine face at z = +1.18)
      if (Math.abs(x) <= 5.45 + r) {
        maxZ = Math.min(maxZ, 1.18 - r);
      }
      if (z < minZ || z > maxZ) return false;
      // Taoist Chess Phantom table obstacle on the bridge (x = -5.2, z = -0.82, radius 0.72)
      if (Math.hypot(x - (-5.2), z - (-0.82)) < (0.72 + r)) return false;
      return true;
    }

    function sampleWalkable(x, z, curY) {
      var lift = bridge.getLift ? bridge.getLift() : 0;
      var isCosmos = !!(bridge.state && bridge.state.cosmosMode);

      // 1. Main Bridge Corridor Deck (strictly within benches, columns, shrine & chess table!)
      if (Math.abs(x) <= 25.45 && (curY > 7.2 || isCosmos)) {
        if (isInsideBridgeWalkway(x, z, PLAYER_R)) {
          return { ok: true, y: bridge.deckY(clamp(x, -23.7, 23.7)) + lift, surface: 'wood', onBridge: Math.abs(x) <= 24.4 };
        }
        // Inside bridge X span at bridge height, hitting parapet/bench/shrine wall -> SOLID BLOCK!
        if (Math.abs(z) <= 3.6 || isCosmos) return { ok: false };
      }
      if (isCosmos) {
        return { ok: false };
      }

      // 2. East Entrance Stairs (x in [25.45, 28.0], clear between stone cheek walls |z| <= 1.62)
      if (x > 25.45 && x <= 28.00 && Math.abs(z) <= 1.62) {
        var te = (x - 25.45) / (28.00 - 25.45);
        var ye = (bridge.deckY(23.7) + lift) * (1 - te) + 9.21 * te;
        return { ok: true, y: ye, surface: 'stone', onBridge: false };
      }

      // 3. West Entrance Stairs (x in [-29.6, -25.45], clear between stone cheek walls |z| <= 1.62)
      if (x < -25.45 && x >= -29.60 && Math.abs(z) <= 1.62) {
        var tw = (-25.45 - x) / (29.60 - 25.45);
        var yw = (bridge.deckY(-23.7) + lift) * (1 - tw) + 8.41 * tw;
        return { ok: true, y: yw, surface: 'stone', onBridge: false };
      }

      // Solid exterior obstacles: buildings & tree trunks
      if (hitsSolidBuilding(x, z, PLAYER_R) || hitsSolidTree(x, z, PLAYER_R)) return { ok: false };

      // 4. West & East Cobblestone Plazas (prevent stepping off riverfront cliff drop!)
      if (x >= -46.0 && x <= -18.6 && Math.abs(z) <= 8.8) {
        if (Math.abs(8.41 - curY) > 0.95) return { ok: false };
        return { ok: true, y: 8.41, surface: 'stone', onBridge: false };
      }
      if (x >= 18.6 && x <= 46.2 && Math.abs(z) <= 9.2) {
        if (Math.abs(9.21 - curY) > 0.95) return { ok: false };
        return { ok: true, y: 9.21, surface: 'stone', onBridge: false };
      }

      // 5. Diagonal Dingbu Stepping-Stone Bridge (step across the creek!)
      var db = distToDingbu(x, z);
      if (db.dist < 1.55 && curY < 2.4) {
        var stoneIdx = clamp(Math.floor(db.t * 27), 0, 26);
        return { ok: true, y: 0.44, surface: 'dingbu', onBridge: false, stoneIdx: stoneIdx };
      }

      // 6. Natural 3-Bank Slopes & Foreground Garden Path (stay out of deep water & vertical retaining cliffs!)
      if (Math.abs(x) > 54 || z < -36 || z > 58) return { ok: false };
      var ty = env.terrainY ? env.terrainY(x, z) : 0;
      if (ty < 0.25) return { ok: false };
      if (Math.abs(ty - curY) > 0.72) return { ok: false };
      return { ok: true, y: ty, surface: 'grass', onBridge: false };
    }

    /* ---------- Subtle Procedural Wood/Stone Footstep Sound ---------- */
    function playFootstep(surface) {
      if (!audio || !audio.ctx || audio.ctx.state !== 'running') return;
      var ctx = audio.ctx;
      var t = ctx.currentTime + 0.005;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      if (surface === 'wood') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(118 + Math.random() * 24, t);
        osc.frequency.exponentialRampToValueAtTime(52, t + 0.065);
        g.gain.setValueAtTime(0.055, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260 + Math.random() * 50, t);
        osc.frequency.exponentialRampToValueAtTime(95, t + 0.045);
        g.gain.setValueAtTime(0.032, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.052);
      }
      osc.connect(g);
      g.connect(audio.sfxBus || ctx.destination);
      osc.start(t);
      osc.stop(t + 0.085);
    }

    /* ---------- Bridge Folklore Story Progression ---------- */
    function showStoryAct(idx) {
      if (idx < 0 || idx >= BRIDGE_STORY.length) return;
      if (story.actIndex === idx && story.active) return;
      story.actIndex = idx;
      story.active = true;
      story.dismissed = false;
      if (idx === BRIDGE_STORY.length - 1) story.completed = true;
      onStoryChange({
        visible: true,
        actIndex: idx,
        total: BRIDGE_STORY.length,
        data: BRIDGE_STORY[idx]
      });
    }

    function hideStory(markDismissed) {
      story.active = false;
      if (markDismissed) story.dismissed = true;
      onStoryChange({ visible: false, actIndex: story.actIndex, total: BRIDGE_STORY.length, data: null });
    }

    function advanceStory() {
      if (!story.active) return false;
      if (story.actIndex < BRIDGE_STORY.length - 1) {
        showStoryAct(story.actIndex + 1);
      } else {
        hideStory(true);
      }
      return true;
    }

    function updateBridgeStoryTrigger() {
      if (!active) return;
      if (isOnBridge && Math.abs(pos.x) <= 22.0) {
        if (story.actIndex < 0 && !story.dismissed) {
          story.entryX = pos.x;
          story.maxProgress = 0;
          showStoryAct(0);
          return;
        }
        if (story.dismissed) return;

        // Compute normalized traversal progress [0..1] from whichever end the traveler entered!
        var dir = story.entryX <= 0 ? 1 : -1;
        var distCovered = (pos.x - story.entryX) * dir;
        var normProg = clamp(distCovered / 34.0, 0, 1);
        story.maxProgress = Math.max(story.maxProgress, normProg);

        var targetAct = 0;
        if (story.maxProgress >= 0.78) targetAct = 3;
        else if (story.maxProgress >= 0.46) targetAct = 2;
        else if (story.maxProgress >= 0.18) targetAct = 1;

        if (targetAct > story.actIndex) {
          showStoryAct(targetAct);
        }
      } else if (!isOnBridge && Math.abs(pos.x) > 26.5) {
        // Traveler walked off the bridge -> hide story bar & allow fresh replay next time they cross!
        if (story.active) hideStory(false);
        if (story.completed || story.dismissed) {
          story.actIndex = -1;
          story.dismissed = false;
          story.completed = false;
          story.maxProgress = 0;
        }
      }
    }

    /* ---------- Spawn / Mode Toggle ---------- */
    function snapCameraImmediate() {
      var effDist = isOnBridge ? Math.min(camDist, 4.1) : camDist;
      var effPitch = isOnBridge ? clamp(camPitch, -0.05, 0.22) : camPitch;
      if (firstPerson) {
        camera.position.set(pos.x, pos.y + 1.58, pos.z);
        controls.target.set(
          pos.x + Math.sin(camYaw) * Math.cos(camPitch) * 8.0,
          pos.y + 1.55 - Math.sin(camPitch) * 6.0,
          pos.z + Math.cos(camYaw) * Math.cos(camPitch) * 8.0
        );
      } else {
        var horiz = Math.cos(effPitch) * effDist;
        camera.position.set(
          pos.x - Math.sin(camYaw) * horiz,
          pos.y + 1.48 + Math.sin(effPitch) * effDist,
          pos.z - Math.cos(camYaw) * horiz
        );
        controls.target.set(pos.x + Math.sin(camYaw) * 2.4, pos.y + 1.42, pos.z + Math.cos(camYaw) * 2.4);
      }
      camera.fov = 48;
      camera.updateProjectionMatrix();
      camera.lookAt(controls.target);
    }

    function spawnAtBridgeEntrance() {
      var isCosmos = !!(bridge.state && bridge.state.cosmosMode);
      var lift = bridge.getLift ? bridge.getLift() : 0;
      if (isCosmos) {
        pos.set(-22.5, bridge.deckY(-22.5) + lift, 0.0);
      } else {
        pos.set(-28.6, 8.68, 0.0); // Right at the West stone stairs facing straight into the corridor!
      }
      yaw = Math.PI * 0.5;
      camYaw = Math.PI * 0.5;
      camPitch = 0.14;
      isOnBridge = isCosmos;
      story.actIndex = -1;
      story.dismissed = false;
      story.completed = false;
      story.maxProgress = 0;
      hideStory(false);
      avatar.root.position.copy(pos);
      avatar.root.rotation.y = yaw;
      snapCameraImmediate();
    }

    function setActive(on) {
      var next = !!on;
      if (active === next) return active;
      active = next;
      avatar.root.visible = active && !firstPerson;
      chessScene.group.visible = active;
      controls.enabled = !active;

      if (active) {
        spawnAtBridgeEntrance();
        onHint('已进入漫步游览 · 按 W/A/S/D 踏阶走上北涧桥，亲历「知州建桥」传说');
      } else {
        hideStory(false);
        keys.w = keys.a = keys.s = keys.d = keys.shift = false;
      }
      onModeChange({ active: active, firstPerson: firstPerson });
      return active;
    }

    function setFirstPerson(fp) {
      firstPerson = !!fp;
      avatar.root.visible = active && !firstPerson;
      onModeChange({ active: active, firstPerson: firstPerson });
    }

    /* ---------- Input Listeners (Desktop WASD + Mouse Drag Look + E Story Advance) ---------- */
    var domEl = opts.domElement || window;

    window.addEventListener('keydown', function (e) {
      if (!active) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      var k = (e.key || '').toLowerCase();
      var c = e.code || '';
      if (c === 'KeyW' || k === 'w' || c === 'ArrowUp'    || e.key === 'ArrowUp')    { keys.w = true; e.preventDefault(); }
      if (c === 'KeyS' || k === 's' || c === 'ArrowDown'  || e.key === 'ArrowDown')  { keys.s = true; e.preventDefault(); }
      if (c === 'KeyA' || k === 'a' || c === 'ArrowLeft'  || e.key === 'ArrowLeft')  { keys.a = true; e.preventDefault(); }
      if (c === 'KeyD' || k === 'd' || c === 'ArrowRight' || e.key === 'ArrowRight') { keys.d = true; e.preventDefault(); }
      if (c === 'ShiftLeft' || c === 'ShiftRight' || e.key === 'Shift') keys.shift = true;
      if (c === 'KeyF' || k === 'f') setFirstPerson(!firstPerson);
      if (c === 'KeyE' || k === 'e' || c === 'Enter' || e.key === 'Enter') {
        if (story.active) { e.preventDefault(); advanceStory(); }
      }
      if (c === 'Escape' || e.key === 'Escape') {
        setActive(false);
      }
    });

    window.addEventListener('keyup', function (e) {
      var k = (e.key || '').toLowerCase();
      var c = e.code || '';
      if (c === 'KeyW' || k === 'w' || c === 'ArrowUp'    || e.key === 'ArrowUp')    keys.w = false;
      if (c === 'KeyS' || k === 's' || c === 'ArrowDown'  || e.key === 'ArrowDown')  keys.s = false;
      if (c === 'KeyA' || k === 'a' || c === 'ArrowLeft'  || e.key === 'ArrowLeft')  keys.a = false;
      if (c === 'KeyD' || k === 'd' || c === 'ArrowRight' || e.key === 'ArrowRight') keys.d = false;
      if (c === 'ShiftLeft' || c === 'ShiftRight' || e.key === 'Shift') keys.shift = false;
    });

    window.addEventListener('blur', function () {
      keys.w = keys.a = keys.s = keys.d = keys.shift = false;
      isDragging = false;
    });

    domEl.addEventListener('pointerdown', function (e) {
      if (!active) return;
      isDragging = true;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
    });
    window.addEventListener('pointermove', function (e) {
      if (!active || !isDragging) return;
      var dx = e.clientX - lastDragX;
      var dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      camYaw -= dx * 0.0052;
      camPitch = clamp(camPitch + dy * 0.0042, -0.35, 0.72);
    });
    window.addEventListener('pointerup', function () { isDragging = false; });

    domEl.addEventListener('wheel', function (e) {
      if (!active) return;
      camDist = clamp(camDist + e.deltaY * 0.005, 1.4, 11.5);
    }, { passive: true });

    /* ---------- Per-Frame Walking Physics, Gait Animation & Follow Camera ---------- */
    var camPosTarget = new THREE.Vector3();
    var camLookTarget = new THREE.Vector3();

    function update(time, dt) {
      if (!active) return;
      var d = Math.min(dt || 0.016, 0.05);

      // Compute camera-relative movement vector on XZ plane
      var fwdX = Math.sin(camYaw);
      var fwdZ = Math.cos(camYaw);
      var rightX = -fwdZ;
      var rightZ =  fwdX;

      var moveX = 0, moveZ = 0;
      if (keys.w) { moveX += fwdX; moveZ += fwdZ; }
      if (keys.s) { moveX -= fwdX; moveZ -= fwdZ; }
      if (keys.d) { moveX += rightX; moveZ += rightZ; }
      if (keys.a) { moveX -= rightX; moveZ -= rightZ; }

      var moving = Math.hypot(moveX, moveZ) > 0.01;
      var speed = keys.shift ? 6.8 : 4.1;

      if (moving) {
        var ml = Math.hypot(moveX, moveZ);
        moveX /= ml; moveZ /= ml;

        var nx = pos.x + moveX * speed * d;
        var nz = pos.z + moveZ * speed * d;

        // Try full move, then slide along X or Z axis smoothly against guardrails/walls
        var sFull = sampleWalkable(nx, nz, pos.y);
        if (sFull.ok) {
          pos.x = nx; pos.z = nz;
          pos.y += (sFull.y - pos.y) * Math.min(1, d * 14.0);
          isOnBridge = !!sFull.onBridge;
          currentSurface = sFull.surface;
          handleDingbuStep(sFull, time);
        } else {
          var sX = sampleWalkable(nx, pos.z, pos.y);
          var sZ = sampleWalkable(pos.x, nz, pos.y);
          if (sX.ok) {
            pos.x = nx; pos.y += (sX.y - pos.y) * Math.min(1, d * 14.0);
            isOnBridge = !!sX.onBridge; currentSurface = sX.surface;
          } else if (sZ.ok) {
            pos.z = nz; pos.y += (sZ.y - pos.y) * Math.min(1, d * 14.0);
            isOnBridge = !!sZ.onBridge; currentSurface = sZ.surface;
          }
        }

        // Smoothly rotate character toward walking direction
        var desiredYaw = Math.atan2(moveX, moveZ);
        var diff = desiredYaw - yaw;
        while (diff >  Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        yaw += diff * Math.min(1, d * 12.0);

        // Stride gait cycle & footsteps
        stridePhase += d * (keys.shift ? 13.5 : 9.0);
        var stepHalf = Math.floor(stridePhase / Math.PI);
        if (stepHalf !== lastStepHalf) {
          lastStepHalf = stepHalf;
          playFootstep(currentSurface);
        }
      } else {
        // Keep height synced to gentle bridge musical breathing even while standing still!
        var sIdle = sampleWalkable(pos.x, pos.z, pos.y);
        if (sIdle.ok) {
          pos.y += (sIdle.y - pos.y) * Math.min(1, d * 12.0);
          isOnBridge = !!sIdle.onBridge;
        }
      }

      // Apply articulated gait animation to avatar
      var swing = moving ? Math.sin(stridePhase) * (keys.shift ? 0.58 : 0.42) : 0;
      var bob   = moving ? Math.abs(Math.sin(stridePhase)) * 0.065 : Math.sin(time * 2.1) * 0.014;
      avatar.legL.rotation.x =  swing;
      avatar.legR.rotation.x = -swing;
      avatar.armL.rotation.x = -swing * 0.72;
      avatar.armR.rotation.x =  swing * 0.32 - 0.25; // right hand holds lantern gently forward
      avatar.rig.position.y  = bob;
      avatar.root.position.copy(pos);
      avatar.root.rotation.y = yaw;

      // Subtle golden glow on chess phantom on the bridge (fades out once Act 4 concludes!)
      if (chessScene.group.visible) {
        var lift = bridge.getLift ? bridge.getLift() : 0;
        chessScene.group.position.y = chessScene.baseY + lift;
        var tgtAlpha = story.completed ? 0.06 : 0.44;
        chessScene.ghostMat.opacity += (tgtAlpha - chessScene.ghostMat.opacity) * Math.min(1, d * 2.0);
        chessScene.haloMat.opacity  = (story.completed ? 0.04 : 0.22) * (0.75 + 0.25 * Math.sin(time * 2.4));
        chessScene.halo.rotation.z  = time * 0.35;
      }

      // Check spatial folklore story progression!
      updateBridgeStoryTrigger();

      // Update 1st-person or 3rd-person smooth follow camera
      if (firstPerson) {
        camPosTarget.set(pos.x, pos.y + 1.58 + bob * 0.6, pos.z);
        camLookTarget.set(
          pos.x + Math.sin(camYaw) * Math.cos(camPitch) * 8.0,
          pos.y + 1.55 - Math.sin(camPitch) * 6.0,
          pos.z + Math.cos(camYaw) * Math.cos(camPitch) * 8.0
        );
      } else {
        // Real Third-Person Camera Wall-Collision Ray-March (ZERO clipping through corridor walls, benches, shrine or ground!)
        var inCorridorZone = isOnBridge || (Math.abs(pos.x) <= 26.0 && pos.y > 7.2);
        var maxD = inCorridorZone ? Math.min(camDist, 3.6) : camDist;
        var effPitch = inCorridorZone ? clamp(camPitch, -0.08, 0.22) : camPitch;

        var pivotX = pos.x, pivotY = pos.y + 1.46, pivotZ = pos.z;
        var rayX = -Math.sin(camYaw) * Math.cos(effPitch);
        var rayY =  Math.sin(effPitch);
        var rayZ = -Math.cos(camYaw) * Math.cos(effPitch);

        // Ray-march 14 steps from player shoulder to desired chase distance; stop cleanly before any wall/building/ground!
        var safeD = 0.62;
        var steps = 14;
        for (var rs = 1; rs <= steps; rs++) {
          var td = maxD * (rs / steps);
          var cx = pivotX + rayX * td;
          var cy = pivotY + rayY * td;
          var cz = pivotZ + rayZ * td;
          var blocked = false;

          if (inCorridorZone && Math.abs(cx) <= 25.4) {
            var wallLimZ = 1.66;
            var shrineLimZ = (Math.abs(cx) <= 5.5) ? 1.02 : wallLimZ;
            var ceilY = bridge.deckY(clamp(cx, -23.7, 23.7)) + 2.22;
            var flrY  = bridge.deckY(clamp(cx, -23.7, 23.7)) + 0.55;
            if (cz < -wallLimZ || cz > shrineLimZ || cy > ceilY || cy < flrY) blocked = true;
          } else {
            if (hitsSolidBuilding(cx, cz, 0.45)) blocked = true;
            if (!bridge.state.cosmosMode && env.terrainY) {
              var gH = env.terrainY(cx, cz);
              if (cy < Math.max(0.55, gH + 0.55)) blocked = true;
            }
          }

          if (blocked) break;
          safeD = td;
        }

        camPosTarget.set(
          pivotX + rayX * safeD,
          pivotY + rayY * safeD,
          pivotZ + rayZ * safeD
        );
        camLookTarget.set(
          pos.x + Math.sin(camYaw) * 2.2,
          pos.y + 1.42,
          pos.z + Math.cos(camYaw) * 2.2
        );
      }

      camera.position.lerp(camPosTarget, Math.min(1, d * 11.0));
      controls.target.lerp(camLookTarget, Math.min(1, d * 13.0));
      camera.lookAt(controls.target);
    }

    function handleDingbuStep(sample, time) {
      if (sample.surface !== 'dingbu' || sample.stoneIdx === undefined) return;
      var sIdx = sample.stoneIdx;
      if (stoneCooldown[sIdx] && (time - stoneCooldown[sIdx]) < 0.75) return;
      stoneCooldown[sIdx] = time;
      if (env.highStones && env.highStones[sIdx]) {
        var mesh = env.highStones[sIdx];
        env.strikeDingbuMesh(mesh, time);
        if (audio && audio.playDingbuKey) {
          audio.playDingbuKey(sIdx, true, { x: mesh.position.x, y: 0.45, z: mesh.position.z });
        }
      }
    }

    return {
      isActive: function () { return active; },
      isFirstPerson: function () { return firstPerson; },
      setActive: setActive,
      toggle: function () { return setActive(!active); },
      setFirstPerson: setFirstPerson,
      resetSpawn: spawnAtBridgeEntrance,
      advanceStory: advanceStory,
      dismissStory: function () { hideStory(true); },
      update: update,
      STORY: BRIDGE_STORY
    };
  }

  global.ShowcaseWalker = {
    build: buildWalker,
    STORY: BRIDGE_STORY
  };
})(window);
