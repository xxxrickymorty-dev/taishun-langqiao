/*!
 * Beijian Bridge Showcase — Taishun Mountain Creek Environment (泰顺泗溪山水)
 * Features:
 *   - Organic winding mountain creek valley terrain matching exact bridgehead terraces (East y≈7.6, West y≈6.0)
 *   - Iconic Taishun Piano-Key Dingbu Stepping-Stone Bridge (碇步桥 / 琴桥) downstream at z ≈ 19.8
 *   - Procedural multi-branch ancient camphor trees (千年古樟) & fiery autumn red maples (红枫)
 *     with gnarled trunks, crooked boughs, and volumetric painterly leaf clusters (ZERO low-poly cones!)
 *   - Riverside bamboo groves & mossy sculpted creek boulders
 *   - 4 concentric misty Southern Zhejiang mountain ranges with aerial-perspective valley haze
 */
(function (global) {
  'use strict';

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function smoothstep(a, b, x) {
    var t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  /* Deterministic 2D smooth value noise */
  function hash2(x, z) {
    var n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }
  function noise2(x, z) {
    var ix = Math.floor(x), iz = Math.floor(z);
    var fx = x - ix, fz = z - iz;
    var u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    var a = hash2(ix, iz), b = hash2(ix + 1, iz);
    var c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm2(x, z) {
    return noise2(x, z) * 0.55 + noise2(x * 2.07 + 13.1, z * 2.07 - 7.4) * 0.30 + noise2(x * 4.21 - 5.2, z * 4.21 + 19.3) * 0.15;
  }

  /* River geometry curves — MUST match shaders.js water shader exactly! */
  function riverCenterX(z) {
    return Math.sin(z * 0.017) * 5.2 * smoothstep(14.0, 75.0, Math.abs(z));
  }
  function riverHalfWidth(z) {
    var base = 13.8 + smoothstep(6.0, 32.0, z) * 4.2 + smoothstep(-10.0, -55.0, z) * 2.5;
    return base + Math.sin(z * 0.05) * 1.1;
  }

  /* Exact canyon & village terrace elevation function */
  function terrainY(x, z) {
    var cx = riverCenterX(z);
    var hw = riverHalfWidth(z);
    var dx = x - cx;
    var dist = Math.abs(dx);
    var side = dx >= 0 ? 1 : -1;

    // Deep curved riverbed channel
    if (dist < hw - 1.2) {
      var ch = dist / Math.max(1, hw - 1.2);
      return -2.25 + ch * ch * 1.55 + (fbm2(x * 0.12, z * 0.12) - 0.5) * 0.45;
    }

    // Target village terrace height (East higher for 16 steps = 7.50, West lower for 26 steps = 5.90)
    var terraceH = side > 0 ? 7.50 : 5.90;

    // Near the Dingbu stepping stones (z ≈ 19.8), slope the bank gently down toward water so villagers can walk onto the stones!
    var dingbuDip = Math.exp(-Math.pow((z - 19.8) / 9.5, 2));
    var localBankH = terraceH * (1 - dingbuDip * 0.58) + 1.25 * (dingbuDip * 0.58);

    // Smooth rocky riverbank rise from water edge (hw - 1.2) up to terrace edge (hw + 7.5)
    var bankT = smoothstep(hw - 1.2, hw + 7.5, dist);
    var h = -0.70 + (localBankH + 0.70) * bankT;

    // Preserve flat usable plaza right around the bridgehead houses & stairs (|z| < 12, dist in [hw+5, hw+22])
    var plazaMask = smoothstep(16.0, 7.0, Math.abs(z)) * smoothstep(hw + 3.5, hw + 9.0, dist) * smoothstep(42.0, 32.0, Math.abs(x));
    h = h * (1 - plazaMask * 0.75) + terraceH * (plazaMask * 0.75);

    // Rolling wooded hills climbing beyond the village terraces
    var hillStart = smoothstep(hw + 14.0, hw + 78.0, dist);
    var nBig = fbm2(x * 0.022 + 4.1, z * 0.022 - 2.7);
    var nMed = fbm2(x * 0.065 - 11.3, z * 0.065 + 8.9);
    h += hillStart * (18.0 + nBig * 32.0);
    h += (1 - plazaMask) * smoothstep(hw, hw + 10.0, dist) * (nMed - 0.45) * 3.4;

    return h;
  }

  /* ==================== 1. Organic Sculpted Canyon Terrain ==================== */
  function buildTerrain(THREE) {
    var sizeX = 270, sizeZ = 280;
    var segX = 148, segZ = 152;
    var geo = new THREE.PlaneBufferGeometry(sizeX, sizeZ, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    var pos = geo.attributes.position;
    var colors = new Float32Array(pos.count * 3);

    var cBed = new THREE.Color(0x283530);
    var cPebble = new THREE.Color(0x646258);
    var cRock = new THREE.Color(0x585c54);
    var cMoss = new THREE.Color(0x3a5434);
    var cGrass = new THREE.Color(0x4a693b);
    var cAutumn = new THREE.Color(0x7c5934);
    var cPlaza = new THREE.Color(0x7d7668);
    var tmp = new THREE.Color();

    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var z = pos.getZ(i);
      var y = terrainY(x, z);
      pos.setY(i, y);

      var cx = riverCenterX(z);
      var hw = riverHalfWidth(z);
      var dist = Math.abs(x - cx);
      var n = fbm2(x * 0.09, z * 0.09);

      if (y < -0.35) {
        tmp.copy(cBed).lerp(cPebble, smoothstep(-2.1, -0.35, y) * 0.75);
      } else if (y < 1.2) {
        // Wet mossy shore pebbles & rocks
        tmp.copy(cPebble).lerp(cMoss, smoothstep(0.1, 1.2, y) * 0.65);
      } else {
        // Slope estimation for rocky gorge walls vs lush grassy hillsides
        var slopeX = Math.abs(terrainY(x + 0.9, z) - y) / 0.9;
        var slopeZ = Math.abs(terrainY(x, z + 0.9) - y) / 0.9;
        var slope = Math.hypot(slopeX, slopeZ);

        tmp.copy(cGrass).lerp(cMoss, smoothstep(0.35, 0.78, n));
        // Subtle warm autumn fern & fallen leaf carpet near village hills
        var autumnPatch = smoothstep(0.56, 0.84, fbm2(x * 0.055 + 31, z * 0.055 - 17));
        tmp.lerp(cAutumn, autumnPatch * 0.48);

        // Exposed mossy limestone cliff faces on steep banks
        var rockT = smoothstep(0.45, 0.98, slope);
        tmp.lerp(cRock, rockT * 0.85);

        // Stone-paved village plazas at bridgeheads (|z| < 9.5, |x| in 20..36)
        var plaza = smoothstep(11.5, 6.0, Math.abs(z)) * smoothstep(18.5, 22.0, Math.abs(x)) * smoothstep(37.0, 31.0, Math.abs(x));
        tmp.lerp(cPlaza, plaza * 0.78);
      }

      // Subtle micro brightness jitter & sRGB -> Linear conversion for rich HDR shading
      var jitter = 0.90 + 0.20 * hash2(x * 0.7, z * 0.7);
      tmp.multiplyScalar(jitter).convertSRGBToLinear();
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    // Subtle organic terrain micro-grain bump canvas
    var bc = document.createElement('canvas'); bc.width = bc.height = 256;
    var bg = bc.getContext('2d');
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, 256, 256);
    var rng = mulberry32(4421);
    for (var s = 0; s < 3500; s++) {
      var v = Math.floor(80 + rng() * 96);
      bg.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      bg.fillRect(rng() * 256, rng() * 256, 2 + rng() * 3, 2 + rng() * 3);
    }
    var bTex = new THREE.CanvasTexture(bc);
    bTex.wrapS = bTex.wrapT = THREE.RepeatWrapping;
    bTex.repeat.set(28, 28);

    var mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      bumpMap: bTex,
      bumpScale: 0.14,
      roughness: 0.93,
      metalness: 0.02
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.name = 'CanyonTerrain';
    return mesh;
  }

  /* ==================== 2. Iconic Taishun Piano-Key Dingbu Bridge (碇步桥 / 琴桥) ==================== */
  function buildDingbuBridge(THREE, mats) {
    var g = new THREE.Group();
    g.name = 'DingbuSteppingStones';

    var zCenter = 19.8;
    var cx = riverCenterX(zCenter);
    var spanHalf = 16.4;
    var count = 27;
    var spacing = (spanHalf * 2) / (count - 1);
    var rng = mulberry32(2026);

    var highMat = new THREE.MeshStandardMaterial({
      map: mats.stepStone.map,
      bumpMap: mats.stepStone.bumpMap,
      bumpScale: 0.04,
      color: 0xd4cfc4, // Bright pale granite "white piano key"
      roughness: 0.78,
      metalness: 0.05
    });
    var lowMat = new THREE.MeshStandardMaterial({
      map: mats.abutmentStone.map,
      bumpMap: mats.abutmentStone.bumpMap,
      bumpScale: 0.05,
      color: 0x5c635f, // Darker wet basalt "black piano key"
      roughness: 0.65,
      metalness: 0.08
    });

    for (var i = 0; i < count; i++) {
      var sx = cx - spanHalf + i * spacing;
      var jitterZ = (rng() - 0.5) * 0.08;
      var yaw = (rng() - 0.5) * 0.05;

      // High stone tooth (高齿 — upstream side)
      var high = new THREE.Mesh(new THREE.BoxBufferGeometry(0.56, 2.6, 1.18), highMat);
      high.position.set(sx, -0.92, zCenter - 0.34 + jitterZ);
      high.rotation.y = yaw;
      high.castShadow = true;
      high.receiveShadow = true;
      g.add(high);

      // Low stone tooth (低齿 — downstream side, slightly lower so pedestrians pass each other)
      var low = new THREE.Mesh(new THREE.BoxBufferGeometry(0.54, 2.45, 0.96), lowMat);
      low.position.set(sx + 0.08, -1.04, zCenter + 0.56 + jitterZ);
      low.rotation.y = -yaw;
      low.castShadow = true;
      low.receiveShadow = true;
      g.add(low);
    }

    // Small mossy stone landing steps at East and West ends of Dingbu
    [-1, 1].forEach(function (side) {
      for (var k = 0; k < 4; k++) {
        var bx = cx + side * (spanHalf + 0.9 + k * 0.85);
        var by = 0.28 + k * 0.28;
        var st = new THREE.Mesh(new THREE.BoxBufferGeometry(0.95, 1.4, 2.4), mats.stepStone);
        st.position.set(bx, by - 0.65, zCenter + 0.1);
        st.receiveShadow = true;
        st.castShadow = true;
        g.add(st);
      }
    });

    return g;
  }

  /* ==================== 3. Sculpted Mossy River Boulders (溪边青苔巨石与鹅卵石滩) ==================== */
  function buildMossyBoulders(THREE) {
    var rng = mulberry32(91827);
    var group = new THREE.Group();
    group.name = 'RiverBoulders';

    // Build 3 unique organically displaced smooth rock geometries
    var rockGeos = [];
    for (var gi = 0; gi < 3; gi++) {
      var geo = new THREE.IcosahedronBufferGeometry(1.0, 2); // Smooth high-subdivision organic cobble!
      var pos = geo.attributes.position;
      var col = new Float32Array(pos.count * 3);
      var sOff = gi * 17.3;
      var cRock = new THREE.Color(0x63665e);
      var cWet = new THREE.Color(0x3a423d);
      var cMoss = new THREE.Color(0x3e5c32);
      var tmp = new THREE.Color();

      for (var vi = 0; vi < pos.count; vi++) {
        var vx = pos.getX(vi), vy = pos.getY(vi), vz = pos.getZ(vi);
        var disp = 0.76 + 0.36 * fbm2(vx * 1.4 + sOff, vz * 1.4 - vy * 1.1 + sOff);
        // Slightly flatten bottom & round top like water-worn creek stones
        var ry = vy * disp * (vy < 0 ? 0.65 : 0.82);
        pos.setXYZ(vi, vx * disp * 1.18, ry, vz * disp);

        tmp.copy(cRock);
        if (vy < -0.1) tmp.lerp(cWet, smoothstep(-0.1, -0.6, vy) * 0.75);
        if (vy > 0.25) tmp.lerp(cMoss, smoothstep(0.25, 0.82, vy) * 0.72);
        tmp.convertSRGBToLinear();
        col[vi * 3] = tmp.r; col[vi * 3 + 1] = tmp.g; col[vi * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.computeVertexNormals();
      rockGeos.push(geo);
    }

    var rockMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.04
    });

    // Scatter 96 boulders along river shorelines, abutment bases, and shallow shoals
    var counts = [34, 32, 30];
    var instances = rockGeos.map(function (geo, idx) {
      var im = new THREE.InstancedMesh(geo, rockMat, counts[idx]);
      im.castShadow = true;
      im.receiveShadow = true;
      group.add(im);
      return { mesh: im, cur: 0, max: counts[idx] };
    });

    var dummy = new THREE.Object3D();
    for (var i = 0; i < 96; i++) {
      var bucket = instances[i % 3];
      if (bucket.cur >= bucket.max) continue;

      var z = -75 + rng() * 145;
      // Avoid blocking the exact Dingbu walkway center
      if (Math.abs(z - 19.8) < 2.2) z += 4.5;
      var side = rng() < 0.5 ? -1 : 1;
      var cx = riverCenterX(z);
      var hw = riverHalfWidth(z);
      // Place mostly right along the waterline & rocky shoals
      var x = cx + side * (hw - 2.6 + rng() * 5.8);
      var y = terrainY(x, z);
      var sc = 0.45 + Math.pow(rng(), 1.5) * 1.95;

      dummy.position.set(x, y + sc * 0.18, z);
      dummy.rotation.set((rng() - 0.5) * 0.3, rng() * Math.PI * 2, (rng() - 0.5) * 0.3);
      dummy.scale.set(sc * (0.85 + rng() * 0.5), sc * (0.55 + rng() * 0.4), sc * (0.85 + rng() * 0.5));
      dummy.updateMatrix();
      bucket.mesh.setMatrixAt(bucket.cur++, dummy.matrix);
    }
    instances.forEach(function (b) { b.mesh.instanceMatrix.needsUpdate = true; });
    return group;
  }

  /* ==================== 4. Procedural Organic Hero Trees (千年古樟 / 红枫 / 翠竹) ==================== */
  function buildBotanicalForest(THREE) {
    var group = new THREE.Group();
    group.name = 'BotanicalForest';

    var barkTex = global.ShowcaseMaterials.createWoodTextures(THREE, {
      name: 'tree_bark', base: '#4a3b30', dark: '#231a14', light: '#685546', seed: 901
    });
    var barkMat = new THREE.MeshStandardMaterial({
      map: barkTex.map, bumpMap: barkTex.bumpMap, bumpScale: 0.08,
      roughness: 0.94, metalness: 0.0
    });

    var camphorTex = global.ShowcaseMaterials.createLeafClusterTexture(THREE, 'camphor');
    var mapleTex = global.ShowcaseMaterials.createLeafClusterTexture(THREE, 'maple');
    var bambooTex = global.ShowcaseMaterials.createLeafClusterTexture(THREE, 'bamboo');

    function makeFoliageMat(tex, tintHex) {
      return new THREE.MeshStandardMaterial({
        map: tex,
        color: tintHex || 0xffffff,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        roughness: 0.78,
        metalness: 0.02
      });
    }

    var matCamphor = makeFoliageMat(camphorTex, 0xd8e8c8);
    var matMaple = makeFoliageMat(mapleTex, 0xffe4d6);
    var matBamboo = makeFoliageMat(bambooTex, 0xcbe3b4);

    // Crossed 3-plane volumetric foliage cluster geometry (reads lush from EVERY camera angle!)
    function createClusterGeo() {
      var planes = [];
      var angs = [
        [0, 0, 0],
        [0, Math.PI / 3, 0.22],
        [0, -Math.PI / 3, -0.22],
        [Math.PI * 0.36, 0.4, 0]
      ];
      var positions = [], normals = [], uvs = [], indices = [];
      var vOff = 0;
      angs.forEach(function (a) {
        var g = new THREE.PlaneBufferGeometry(1.0, 1.0);
        var m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a[0], a[1], a[2]));
        g.applyMatrix4(m);
        var p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, idx = g.index;
        for (var i = 0; i < p.count; i++) {
          positions.push(p.getX(i), p.getY(i), p.getZ(i));
          // Outward spherical canopy normals so sunlight wraps naturally across foliage clouds!
          var nv = new THREE.Vector3(p.getX(i), p.getY(i) + 0.35, p.getZ(i)).normalize();
          normals.push(nv.x, nv.y, nv.z);
          uvs.push(u.getX(i), u.getY(i));
        }
        for (var j = 0; j < idx.count; j++) indices.push(idx.getX(j) + vOff);
        vOff += p.count;
      });
      var out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      out.setIndex(indices);
      return out;
    }
    var clusterGeo = createClusterGeo();

    // Collect foliage transforms per species for high-performance InstancedMesh!
    var buckets = { camphor: [], maple: [], bamboo: [] };

    /* Procedural gnarled branching hero tree (Ancient Camphor / Red Maple) */
    function addHeroTree(x, z, scale, species, seed, leanX, leanZ) {
      var rng = mulberry32(seed);
      var y0 = terrainY(x, z) - 0.35;
      var treeG = new THREE.Group();
      treeG.position.set(x, y0, z);

      var trunkH = (5.5 + rng() * 2.2) * scale;
      var baseR = (species === 'camphor' ? 0.85 : 0.48) * scale;

      // Flared buttress roots gripping the rocky earth
      if (species === 'camphor') {
        for (var r = 0; r < 5; r++) {
          var ra = (r / 5) * Math.PI * 2 + rng() * 0.5;
          var rootCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.cos(ra) * baseR * 0.4, trunkH * 0.25, Math.sin(ra) * baseR * 0.4),
            new THREE.Vector3(Math.cos(ra) * baseR * 1.4, 0.5 * scale, Math.sin(ra) * baseR * 1.4),
            new THREE.Vector3(Math.cos(ra) * baseR * 2.3, -0.4 * scale, Math.sin(ra) * baseR * 2.3)
          ]);
          var rootMesh = new THREE.Mesh(new THREE.TubeBufferGeometry(rootCurve, 8, baseR * 0.34, 6, false), barkMat);
          treeG.add(rootMesh);
        }
      }

      // Gnarled curving main trunk
      var topPt = new THREE.Vector3((leanX || 0) * trunkH * 0.35, trunkH, (leanZ || 0) * trunkH * 0.35);
      var midPt = new THREE.Vector3(topPt.x * 0.4 + (rng() - 0.5) * 0.8 * scale, trunkH * 0.52, topPt.z * 0.4 + (rng() - 0.5) * 0.8 * scale);
      var trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        midPt,
        topPt
      ]);
      var trunkMesh = new THREE.Mesh(new THREE.TubeBufferGeometry(trunkCurve, 10, baseR * 0.72, 8, false), barkMat);
      trunkMesh.castShadow = true;
      trunkMesh.receiveShadow = true;
      treeG.add(trunkMesh);

      // Spreading primary boughs + lush volumetric leaf clusters
      var boughCount = species === 'camphor' ? 6 : 5;
      for (var bi = 0; bi < boughCount; bi++) {
        var ang = (bi / boughCount) * Math.PI * 2 + rng() * 0.55;
        var reach = (species === 'camphor' ? 4.4 : 3.2) * scale * (0.75 + rng() * 0.45);
        var rise = (2.4 + rng() * 2.6) * scale;
        var startT = 0.68 + rng() * 0.30;
        var pStart = trunkCurve.getPoint(startT);
        var pMid = pStart.clone().add(new THREE.Vector3(
          Math.cos(ang) * reach * 0.55 + (leanX || 0) * 1.2 * scale,
          rise * 0.68,
          Math.sin(ang) * reach * 0.55 + (leanZ || 0) * 1.2 * scale
        ));
        var pEnd = pStart.clone().add(new THREE.Vector3(
          Math.cos(ang) * reach + (leanX || 0) * 2.2 * scale,
          rise,
          Math.sin(ang) * reach + (leanZ || 0) * 2.2 * scale
        ));

        var bCurve = new THREE.CatmullRomCurve3([pStart, pMid, pEnd]);
        var bMesh = new THREE.Mesh(new THREE.TubeBufferGeometry(bCurve, 8, baseR * 0.34, 6, false), barkMat);
        bMesh.castShadow = true;
        treeG.add(bMesh);

        // Foliage cloud billows along outer half of each bough
        var clCount = species === 'camphor' ? 14 : 11;
        for (var ci = 0; ci < clCount; ci++) {
          var ct = 0.42 + rng() * 0.68;
          var bp = ct <= 1.0 ? bCurve.getPoint(ct) : pEnd.clone();
          var spread = (species === 'camphor' ? 2.6 : 2.1) * scale;
          var fx = x + bp.x + (rng() - 0.5) * spread * 1.6;
          var fy = y0 + bp.y + (rng() - 0.35) * spread * 1.1;
          var fz = z + bp.z + (rng() - 0.5) * spread * 1.6;
          var fScale = (species === 'camphor' ? 2.5 : 2.1) * scale * (0.72 + rng() * 0.65);

          // Rich sunlit top vs shadowed underside canopy color tint
          var heightShade = 0.72 + 0.38 * smoothstep(y0 + trunkH * 0.7, y0 + trunkH + rise + 1.5, fy);
          var col = new THREE.Color();
          if (species === 'maple') {
            col.setHSL(0.015 + rng() * 0.055, 0.78 + rng() * 0.16, (0.34 + rng() * 0.18) * heightShade);
          } else {
            col.setHSL(0.26 + rng() * 0.08, 0.42 + rng() * 0.18, (0.28 + rng() * 0.16) * heightShade);
          }

          buckets[species].push({
            pos: new THREE.Vector3(fx, fy, fz),
            rot: new THREE.Euler(rng() * 0.6, rng() * Math.PI * 2, rng() * 0.6),
            scale: fScale,
            color: col
          });
        }
      }

      // Crown apex foliage puffs
      for (var ti = 0; ti < 10; ti++) {
        var ta = rng() * Math.PI * 2;
        var tr = rng() * 2.5 * scale;
        var fx2 = x + topPt.x + Math.cos(ta) * tr;
        var fy2 = y0 + topPt.y + (2.0 + rng() * 2.4) * scale;
        var fz2 = z + topPt.z + Math.sin(ta) * tr;
        var col2 = new THREE.Color();
        if (species === 'maple') {
          col2.setHSL(0.03 + rng() * 0.05, 0.85, 0.44 + rng() * 0.12);
        } else {
          col2.setHSL(0.25 + rng() * 0.07, 0.48, 0.36 + rng() * 0.12);
        }
        buckets[species].push({
          pos: new THREE.Vector3(fx2, fy2, fz2),
          rot: new THREE.Euler(rng() * 0.5, rng() * Math.PI * 2, rng() * 0.5),
          scale: (2.7 + rng() * 1.2) * scale,
          color: col2
        });
      }

      group.add(treeG);
    }

    /* Slender Riverside Bamboo Clump (溪畔翠竹) */
    function addBambooClump(x, z, seed) {
      var rng = mulberry32(seed);
      var y0 = terrainY(x, z) - 0.25;
      var stalkMat = new THREE.MeshStandardMaterial({ color: 0x4c6b36, roughness: 0.58, metalness: 0.04 });
      var stalks = 7;
      for (var i = 0; i < stalks; i++) {
        var ox = (rng() - 0.5) * 1.8, oz = (rng() - 0.5) * 1.8;
        var h = 6.5 + rng() * 4.5;
        var leanA = rng() * Math.PI * 2;
        var leanD = 0.8 + rng() * 1.8;
        var curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x + ox, y0, z + oz),
          new THREE.Vector3(x + ox + Math.cos(leanA) * leanD * 0.4, y0 + h * 0.55, z + oz + Math.sin(leanA) * leanD * 0.4),
          new THREE.Vector3(x + ox + Math.cos(leanA) * leanD, y0 + h, z + oz + Math.sin(leanA) * leanD)
        ]);
        var sm = new THREE.Mesh(new THREE.TubeBufferGeometry(curve, 6, 0.055, 5, false), stalkMat);
        group.add(sm);
        for (var k = 0; k < 4; k++) {
          var pt = curve.getPoint(0.55 + k * 0.14);
          var bc = new THREE.Color().setHSL(0.28 + rng() * 0.05, 0.45, 0.34 + rng() * 0.12);
          buckets.bamboo.push({
            pos: pt.clone().add(new THREE.Vector3((rng() - 0.5) * 0.9, 0.2, (rng() - 0.5) * 0.9)),
            rot: new THREE.Euler(rng() * 0.5, rng() * Math.PI * 2, rng() * 0.5),
            scale: 1.55 + rng() * 0.85,
            color: bc
          });
        }
      }
    }

    /* ----- Curated Hero Trees framing Beijian Bridge (iconic real-world composition!) ----- */
    // Twin Thousand-Year-Old Ancient Camphors (千年古樟) embracing East & West bridgeheads
    addHeroTree( 29.5,  11.8, 1.38, 'camphor', 1001, -0.32, -0.18); // East-South Giant Camphor leaning toward bridge
    addHeroTree(-28.5, -11.5, 1.48, 'camphor', 1002,  0.25,  0.22); // West-North Giant Camphor towering behind bridgehead

    // Iconic Fiery Crimson Autumn Maples (红枫) reflected in the emerald stream!
    addHeroTree(-24.2,  12.6, 1.12, 'maple',   2001,  0.42,  0.12); // West-South Red Maple overhanging river bank
    addHeroTree( 25.8, -11.8, 1.18, 'maple',   2002, -0.28,  0.18); // East-North Red Maple glowing behind east house
    addHeroTree( 33.0,  22.5, 0.96, 'maple',   2003, -0.25, -0.10); // Near east Dingbu bank
    addHeroTree(-31.5, -26.0, 1.05, 'maple',   2004,  0.15,  0.05); // Upstream crimson accent

    // Graceful Riverside Bamboo Groves
    addBambooClump(-20.8,  27.5, 3001);
    addBambooClump( 22.8,  28.0, 3002);
    addBambooClump(-23.5, -20.5, 3003);
    addBambooClump( 23.0, -23.5, 3004);

    // Lush Hillside Woods clothing the valley slopes (preserving clear camera & bridgehead corridors!)
    var rngF = mulberry32(77654);
    for (var fi = 0; fi < 46; fi++) {
      var fz = -92 + rngF() * 165;
      var fSide = rngF() < 0.5 ? -1 : 1;
      var fcx = riverCenterX(fz);
      var fhw = riverHalfWidth(fz);
      var fx = fcx + fSide * (fhw + 12.0 + rngF() * 58.0);
      // Keep bridgehead houses & stairs & main south viewing corridor clear
      if (Math.abs(fz) < 15.5 && Math.abs(fx) < 33.0) continue;
      if (fz > 22 && Math.abs(fx) < 26) continue;

      var sp = rngF() < 0.24 ? 'maple' : 'camphor';
      var sc = 0.72 + rngF() * 0.68;
      addHeroTree(fx, fz, sc, sp, 4000 + fi * 13, 0, 0);
    }

    // Build high-performance InstancedMeshes for all foliage clusters
    var matMap = { camphor: matCamphor, maple: matMaple, bamboo: matBamboo };
    var foliageMeshes = [];
    Object.keys(buckets).forEach(function (sp) {
      var arr = buckets[sp];
      if (!arr.length) return;
      var im = new THREE.InstancedMesh(clusterGeo, matMap[sp], arr.length);
      im.castShadow = true;
      im.receiveShadow = true;
      var dummy = new THREE.Object3D();
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        dummy.position.copy(it.pos);
        dummy.rotation.copy(it.rot);
        dummy.scale.setScalar(it.scale);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (im.setColorAt) im.setColorAt(i, it.color.clone().convertSRGBToLinear());
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      group.add(im);
      foliageMeshes.push(im);
    });

    return { group: group, foliageMeshes: foliageMeshes };
  }

  /* ==================== 5. Layered Misty Zhejiang Mountain Ranges (千里江山群峰) ==================== */
  function buildMountainRanges(THREE) {
    var group = new THREE.Group();
    group.name = 'MountainRanges';
    var mats = [];

    var layers = [
      { radius: 135, width: 320, segs: 96, baseH: 22, amp: 34, seed: 11, mistH: 18, haze: 0.16, baseCol: 0x223c36, peakCol: 0x3b6052 },
      { radius: 205, width: 460, segs: 96, baseH: 36, amp: 52, seed: 29, mistH: 28, haze: 0.34, baseCol: 0x2b484a, peakCol: 0x4b706d },
      { radius: 295, width: 620, segs: 96, baseH: 52, amp: 70, seed: 53, mistH: 40, haze: 0.56, baseCol: 0x3b5862, peakCol: 0x62808a },
      { radius: 390, width: 780, segs: 80, baseH: 72, amp: 88, seed: 79, mistH: 58, haze: 0.74, baseCol: 0x526b78, peakCol: 0x7b92a0 }
    ];

    layers.forEach(function (ly) {
      // Build full 360-degree continuous mountain ring around the valley
      var ringSegs = ly.segs;
      var vertRows = 6;
      var positions = [];
      var indices = [];

      for (var r = 0; r <= vertRows; r++) {
        var vr = r / vertRows; // 0 = base inner skirt, 1 = peak ridge
        var rad = ly.radius + vr * 42.0;
        for (var s = 0; s <= ringSegs; s++) {
          var ang = (s / ringSegs) * Math.PI * 2;
          var wx = Math.cos(ang) * rad;
          var wz = Math.sin(ang) * rad;

          // Keep a natural valley gap along the distant creek course (-z / +z) so the river winds into horizon mist!
          var riverGap = 1.0 - 0.58 * Math.exp(-Math.pow(Math.cos(ang) * 3.8, 2));
          var ridgeN = fbm2(Math.cos(ang) * 2.8 + ly.seed, Math.sin(ang) * 2.8 - ly.seed * 0.7);
          var detailN = fbm2(Math.cos(ang) * 7.5 - ly.seed, Math.sin(ang) * 7.5 + ly.seed);
          var peakH = (ly.baseH + (ridgeN * 0.75 + detailN * 0.25) * ly.amp) * riverGap;

          // Profile curve rising smoothly from valley floor up to sharp-soft mountain ridge
          var y = -4.0 + Math.sin(vr * Math.PI * 0.5) * peakH;
          if (r === vertRows) y = -6.0; // Drop back skirt down cleanly
          positions.push(wx, y, wz);
        }
      }

      var stride = ringSegs + 1;
      for (var r2 = 0; r2 < vertRows; r2++) {
        for (var s2 = 0; s2 < ringSegs; s2++) {
          var a = r2 * stride + s2;
          var b = a + 1;
          var c = a + stride;
          var d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }

      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      var mat = global.ShowcaseShaders.createMountainMaterial(THREE, {
        baseColor: ly.baseCol,
        peakColor: ly.peakCol,
        mistHeight: ly.mistH,
        hazeAmount: ly.haze
      });
      mats.push(mat);

      var mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      group.add(mesh);
    });

    return { group: group, materials: mats };
  }

  /* ==================== 6. Main Environment Builder ==================== */
  function buildEnvironment(THREE, bridgeMats, reflectionTex) {
    var root = new THREE.Group();
    root.name = 'TaishunEnvironment';

    // Sky Dome
    var skyMat = global.ShowcaseShaders.createSkyMaterial(THREE);
    var skyMesh = new THREE.Mesh(new THREE.SphereBufferGeometry(520, 32, 20), skyMat);
    skyMesh.name = 'SkyDome';
    skyMesh.frustumCulled = false;
    root.add(skyMesh);

    // Flowing Creek Water Plane with Real-Time Planar Reflection
    var waterMat = global.ShowcaseShaders.createWaterMaterial(THREE, reflectionTex);
    var waterGeo = new THREE.PlaneBufferGeometry(220, 260, 72, 96);
    waterGeo.rotateX(-Math.PI / 2);
    var waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = 0.0;
    waterMesh.name = 'CreekWater';
    root.add(waterMesh);

    // Canyon Terrain, Dingbu Stepping Stones, Boulders, Ancient Trees, Mountain Ranges
    var terrain = buildTerrain(THREE);
    var dingbu = buildDingbuBridge(THREE, bridgeMats);
    var boulders = buildMossyBoulders(THREE);
    var forest = buildBotanicalForest(THREE);
    var mountains = buildMountainRanges(THREE);

    root.add(terrain);
    root.add(dingbu);
    root.add(boulders);
    root.add(forest.group);
    root.add(mountains.group);

    return {
      group: root,
      skyMesh: skyMesh,
      skyMat: skyMat,
      waterMesh: waterMesh,
      waterMat: waterMat,
      mountainMats: mountains.materials,
      terrainY: terrainY,
      riverCenterX: riverCenterX
    };
  }

  global.ShowcaseEnvironment = {
    build: buildEnvironment,
    terrainY: terrainY,
    riverCenterX: riverCenterX
  };
})(window);
