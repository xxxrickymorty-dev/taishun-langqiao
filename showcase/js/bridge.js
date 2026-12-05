/*!
 * Beijian Bridge Showcase — Precision 3D Architectural Model (泰顺泗溪 · 北涧桥)
 * Coordinate reference: WATER_Y = 0.0
 *   Net arch span: 29.00m (x = ±14.50), rise 4.90m (y = 6.00 -> 10.90)
 *   Total length: 51.87m (20 bays × 2.37m = 47.40m + overhanging eaves)
 *   Deck crown height above water: 11.22m (exact measured historical value)
 *   Corridor: 21 frames × 4 columns = 84 columns + 4 General Columns = 88 columns, 9 purlins
 *   Includes: Exploded-View Strata, 0-100% Construction Choreography, Arch X-Ray, Luminous Force-Flow,
 *             True Curved Upturned Chinese Roofs (反宇飞檐), Sculpted Chiwen, Double-Eave Pavilion,
 *             4 Corner Bridgehead Houses, 16/26 Stone Steps, Interior Shrine & Swaying Silk Lanterns.
 */
(function (global) {
  'use strict';

  var BAY = 2.37;
  var FRAMES = 21;
  var HALF_CORRIDOR = 23.70; // 10 * 2.37
  var HALF_ROOF = 25.935;    // 51.87 / 2
  var ARCH_SPRING_X = 14.50;
  var WATER_Y = 0.0;

  function deckY(x) {
    var r = x / HALF_CORRIDOR;
    return 11.22 - 1.10 * r * r;
  }

  function smoothstep(a, b, x) {
    var t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  /* Create cylinder / squared beam connecting two 3D points A -> B */
  function createTimberSegment(THREE, pA, pB, radius, mat, radialSegs) {
    var dir = new THREE.Vector3().subVectors(pB, pA);
    var len = dir.length();
    var geo = new THREE.CylinderBufferGeometry(radius * 0.96, radius, len, radialSegs || 10, 1);
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function createBox(THREE, w, h, d, mat, x, y, z, noCast) {
    var mesh = new THREE.Mesh(new THREE.BoxBufferGeometry(w, h, d), mat);
    mesh.position.set(x || 0, y || 0, z || 0);
    mesh.castShadow = !noCast;
    mesh.receiveShadow = true;
    return mesh;
  }

  /* ==================== True Curved Chinese Roof Builder (举折反宇飞檐) ==================== */
  /*
   * Builds a sweeping curved two-slope or hip-and-gable Chinese roof surface with:
   *  - Concave Ju-Zhe (举折) slope curve
   *  - Sweeping upturned flying corners (翼角起翘)
   *  - Optional longitudinal camber function (for the 51.87m main bridge roof)
   *  - Physical 3D barrel tile ribs (瓦垄) & eave drip fascia
   */
  function createChineseRoofSlope(THREE, opts) {
    var halfX = opts.halfX;
    var ridgeX = opts.ridgeX !== undefined ? opts.ridgeX : halfX; // < halfX produces Xieshan hip sweep
    var halfZ = opts.halfZ;
    var ridgeY = opts.ridgeY;
    var eaveY = opts.eaveY;
    var sag = opts.sag || 0.34;
    var cornerLift = opts.cornerLift || 0.55;
    var eaveFlare = opts.eaveFlare || 0.22;
    var segX = opts.segX || 32;
    var segZ = opts.segZ || 12;
    var camberFn = opts.camberFn || function () { return 0; };
    var tileMat = opts.mat;

    var group = new THREE.Group();

    function evalRoofPoint(u, v, sideSign) {
      // u in [-1, 1] along length (X), v in [0, 1] from ridge (0) to eave (1)
      var au = Math.abs(u);
      // Xieshan hip taper: ridge is slightly narrower than eave
      var curHalfX = ridgeX + (halfX - ridgeX) * Math.pow(v, 0.85);
      // Slight sweeping outward corner flare near eave tips
      var cornerT = smoothstep(0.62, 1.0, au) * smoothstep(0.45, 1.0, v);
      var x = u * (curHalfX + cornerT * eaveFlare * 0.9);
      var z = sideSign * (v * halfZ + cornerT * eaveFlare * 0.65);

      // Ju-Zhe concave curved descent from ridge to eave + upturned eave kick + sweeping corner lift
      var baseSlope = ridgeY * (1 - v) + eaveY * v;
      var concave = -Math.sin(v * Math.PI) * sag;
      var eaveKick = Math.pow(v, 3.6) * (cornerLift * 0.22);
      var flyCorner = Math.pow(smoothstep(0.58, 1.0, au), 2.1) * Math.pow(v, 1.65) * cornerLift;
      var y = baseSlope + concave + eaveKick + flyCorner + camberFn(x);

      return new THREE.Vector3(x, y, z);
    }

    [-1, 1].forEach(function (sideSign) {
      var positions = [];
      var uvs = [];
      var indices = [];

      for (var iz = 0; iz <= segZ; iz++) {
        var v = iz / segZ;
        for (var ix = 0; ix <= segX; ix++) {
          var u = (ix / segX) * 2 - 1;
          var p = evalRoofPoint(u, v, sideSign);
          positions.push(p.x, p.y, p.z);
          uvs.push((u * 0.5 + 0.5) * (halfX / 2.6), v * (halfZ / 2.2));
        }
      }

      var stride = segX + 1;
      for (var iz2 = 0; iz2 < segZ; iz2++) {
        for (var ix2 = 0; ix2 < segX; ix2++) {
          var a = iz2 * stride + ix2;
          var b = a + 1;
          var c = a + stride;
          var d = c + 1;
          if (sideSign > 0) {
            indices.push(a, c, b, b, c, d);
          } else {
            indices.push(a, b, c, b, d, c);
          }
        }
      }

      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      var mesh = new THREE.Mesh(geo, tileMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      // Subtle dark soffit underside plane offset down slightly so roof has thickness!
      if (opts.soffitMat) {
        var soffit = new THREE.Mesh(geo, opts.soffitMat);
        soffit.position.y = -0.10;
        soffit.receiveShadow = true;
        group.add(soffit);
      }

      // Curved eave edge fascia / drip tile trim (瓦当封檐)
      var eavePts = [];
      for (var ei = 0; ei <= segX; ei++) {
        var eu = (ei / segX) * 2 - 1;
        var ep = evalRoofPoint(eu, 1.0, sideSign);
        ep.y -= 0.04;
        eavePts.push(ep);
      }
      var eaveCurve = new THREE.CatmullRomCurve3(eavePts);
      var eaveTrim = new THREE.Mesh(
        new THREE.TubeBufferGeometry(eaveCurve, segX, 0.065, 6, false),
        opts.eaveTrimMat || opts.ridgeMat
      );
      eaveTrim.castShadow = true;
      group.add(eaveTrim);

      // Sweeping diagonal hip/gable ridges (垂脊 / 戗脊) at both ends u = ±1
      [-1, 1].forEach(function (endSign) {
        var hipPts = [];
        for (var hi = 0; hi <= 10; hi++) {
          var hv = hi / 10;
          var hp = evalRoofPoint(endSign, hv, sideSign);
          hp.y += 0.09;
          hipPts.push(hp);
        }
        var hipCurve = new THREE.CatmullRomCurve3(hipPts);
        var hipMesh = new THREE.Mesh(
          new THREE.TubeBufferGeometry(hipCurve, 12, opts.hipRadius || 0.075, 6, false),
          opts.ridgeMat
        );
        hipMesh.castShadow = true;
        group.add(hipMesh);

        // Upturned flying horn finial at every corner tip (翼角翘头)
        var tip = hipPts[hipPts.length - 1];
        var prev = hipPts[hipPts.length - 2];
        var tDir = new THREE.Vector3().subVectors(tip, prev).normalize();
        var hornEnd = tip.clone().add(new THREE.Vector3(tDir.x * 0.28, 0.24, tDir.z * 0.28));
        var horn = createTimberSegment(THREE, tip, hornEnd, 0.055, opts.ridgeMat, 6);
        group.add(horn);
      });
    });

    // Main Central Ridge (正脊) + White plaster band + Sculpted Chiwen Dragon Finials (鸱吻)
    var ridgePts = [];
    for (var ri = 0; ri <= segX; ri++) {
      var ru = (ri / segX) * 2 - 1;
      var rx = ru * ridgeX;
      var ry = ridgeY + camberFn(rx) + 0.14;
      ridgePts.push(new THREE.Vector3(rx, ry, 0));
    }
    var ridgeCurve = new THREE.CatmullRomCurve3(ridgePts);
    var ridgeBase = new THREE.Mesh(
      new THREE.TubeBufferGeometry(ridgeCurve, segX, opts.ridgeRadius || 0.14, 8, false),
      opts.ridgeMat
    );
    ridgeBase.castShadow = true;
    group.add(ridgeBase);

    if (opts.whiteMat) {
      var whitePts = ridgePts.map(function (p) { return new THREE.Vector3(p.x, p.y + 0.08, p.z); });
      var whiteBand = new THREE.Mesh(
        new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(whitePts), segX, (opts.ridgeRadius || 0.14) * 0.65, 6, false),
        opts.whiteMat
      );
      group.add(whiteBand);
    }

    // Sculpted Chiwen dragon finials (鸱吻) at both ridge ends
    if (opts.chiwen !== false) {
      [-1, 1].forEach(function (endSign) {
        var endPt = ridgePts[endSign < 0 ? 0 : ridgePts.length - 1];
        var cw = buildChiwenOrnament(THREE, opts.ridgeMat, opts.goldMat, opts.chiwenScale || 1.0);
        cw.position.set(endPt.x - endSign * 0.18, endPt.y + 0.06, 0);
        if (endSign < 0) cw.rotation.y = Math.PI;
        group.add(cw);
      });
    }

    // Gable triangular fill walls (山花封板 + 悬鱼装饰) if requested
    if (opts.gableMat) {
      [-1, 1].forEach(function (endSign) {
        var gx = endSign * ridgeX;
        var gyBase = eaveY + camberFn(gx);
        var gyTop = ridgeY + camberFn(gx);
        var shape = new THREE.Shape();
        shape.moveTo(-halfZ * 0.86, 0);
        shape.lineTo(halfZ * 0.86, 0);
        shape.lineTo(0, (gyTop - gyBase) * 0.96);
        shape.closePath();
        var gGeo = new THREE.ExtrudeBufferGeometry(shape, { depth: 0.14, bevelEnabled: false });
        gGeo.rotateY(Math.PI / 2);
        var gable = new THREE.Mesh(gGeo, opts.gableMat);
        gable.position.set(gx - 0.07, gyBase + 0.05, 0);
        gable.castShadow = true;
        group.add(gable);
      });
    }

    // Physical 3D Barrel Tile Ribs (Instanced for silky 60fps performance!)
    if (opts.addTileRibs) {
      var ribSpacing = opts.ribSpacing || 0.56;
      var ribCountX = Math.max(6, Math.floor((halfX * 2) / ribSpacing));
      var ribGeo = new THREE.CylinderBufferGeometry(0.032, 0.038, 1.0, 5);
      var totalRibs = (ribCountX + 1) * 2;
      var inst = new THREE.InstancedMesh(ribGeo, opts.ridgeMat, totalRibs);
      inst.castShadow = false;
      inst.receiveShadow = true;
      var dummy = new THREE.Object3D();
      var upV = new THREE.Vector3(0, 1, 0);
      var idx = 0;
      [-1, 1].forEach(function (sideSign) {
        for (var i = 0; i <= ribCountX; i++) {
          var u = (i / ribCountX) * 2 - 1;
          var pTop = evalRoofPoint(u, 0.04, sideSign);
          var pBot = evalRoofPoint(u, 0.99, sideSign);
          var pMid = evalRoofPoint(u, 0.52, sideSign);
          pTop.y += 0.03; pBot.y += 0.03;
          var seg = new THREE.Vector3().subVectors(pBot, pTop);
          var len = seg.length();
          dummy.position.copy(pMid);
          dummy.position.y += 0.035;
          dummy.quaternion.setFromUnitVectors(upV, seg.normalize());
          dummy.scale.set(1, len, 1);
          dummy.updateMatrix();
          inst.setMatrixAt(idx++, dummy.matrix);
        }
      });
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }

    // Exposed Wooden Eave Rafters (椽子) tucked cleanly beneath the concave curved soffit
    if (opts.rafterMat) {
      var rafCount = Math.max(8, Math.floor((halfX * 2) / 0.62));
      var rafGeo = new THREE.BoxBufferGeometry(0.072, 0.08, 1.0);
      var rafInst = new THREE.InstancedMesh(rafGeo, opts.rafterMat, (rafCount + 1) * 4);
      var rd = new THREE.Object3D();
      var zAxis = new THREE.Vector3(0, 0, 1);
      var rIdx = 0;
      [-1, 1].forEach(function (sideSign) {
        for (var j = 0; j <= rafCount; j++) {
          var u = (j / rafCount) * 2 - 1;
          // Two articulated rafter segments following the concave Ju-Zhe roof curve underneath soffit!
          var p0 = evalRoofPoint(u, 0.05, sideSign);
          var pm = evalRoofPoint(u, 0.52, sideSign);
          var p1 = evalRoofPoint(u, 0.99, sideSign);
          p0.y -= 0.19; pm.y -= 0.19; p1.y -= 0.16;

          var segs = [[p0, pm], [pm, p1]];
          for (var si = 0; si < 2; si++) {
            var a = segs[si][0], b = segs[si][1];
            var vDir = new THREE.Vector3().subVectors(b, a);
            var vLen = vDir.length();
            rd.position.copy(a).add(b).multiplyScalar(0.5);
            rd.quaternion.setFromUnitVectors(zAxis, vDir.normalize());
            rd.scale.set(1, 1, vLen);
            rd.updateMatrix();
            rafInst.setMatrixAt(rIdx++, rd.matrix);
          }
        }
      });
      rafInst.instanceMatrix.needsUpdate = true;
      group.add(rafInst);
    }

    return group;
  }

  /* Sculpted Chiwen Dragon Finial (鸱吻) */
  function buildChiwenOrnament(THREE, tileMat, goldMat, scale) {
    var g = new THREE.Group();
    // Sweeping dragon tail curl
    var pts = [
      new THREE.Vector3(0.0, 0.0, 0),
      new THREE.Vector3(0.10, 0.24, 0),
      new THREE.Vector3(0.22, 0.52, 0),
      new THREE.Vector3(0.06, 0.72, 0),
      new THREE.Vector3(-0.14, 0.62, 0)
    ];
    var curve = new THREE.CatmullRomCurve3(pts);
    var body = new THREE.Mesh(new THREE.TubeBufferGeometry(curve, 14, 0.10, 7, false), tileMat);
    g.add(body);
    // Dragon jaw gripping ridge
    var jaw = new THREE.Mesh(new THREE.BoxBufferGeometry(0.32, 0.24, 0.22), tileMat);
    jaw.position.set(0.08, 0.12, 0);
    g.add(jaw);
    // Small gilded dorsal crest bead
    if (goldMat) {
      var crest = new THREE.Mesh(new THREE.SphereBufferGeometry(0.075, 8, 8), goldMat);
      crest.position.set(0.18, 0.56, 0);
      g.add(crest);
    }
    g.scale.setScalar(scale || 1.0);
    return g;
  }

  /* Sculpted Hanging Red Silk Palace Lantern (红宫灯) */
  function createLantern(THREE, mats, scale) {
    var g = new THREE.Group();
    var s = scale || 1.0;

    // Suspension cord
    var cord = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.012, 0.012, 0.42, 5), mats.agedWood);
    cord.position.y = -0.21;
    g.add(cord);

    // Top brass crown cap
    var topCap = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.11, 0.15, 0.08, 8), mats.lanternBrass);
    topCap.position.y = -0.44;
    g.add(topCap);

    // Glowing ribbed red silk lantern body
    var body = new THREE.Mesh(new THREE.SphereBufferGeometry(0.24, 12, 10), mats.lanternSilk);
    body.scale.set(1.0, 1.18, 1.0);
    body.position.y = -0.70;
    g.add(body);

    // Inner bright core highlight
    var core = new THREE.Mesh(new THREE.SphereBufferGeometry(0.12, 8, 8), mats.lanternCore);
    core.position.y = -0.70;
    g.add(core);

    // Bottom brass ring + golden silk tassel
    var botCap = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.13, 0.09, 0.07, 8), mats.lanternBrass);
    botCap.position.y = -0.96;
    g.add(botCap);

    var tassel = new THREE.Mesh(new THREE.ConeBufferGeometry(0.045, 0.34, 6), mats.goldTrim);
    tassel.position.y = -1.16;
    tassel.rotation.x = Math.PI;
    g.add(tassel);

    g.scale.setScalar(s);
    return g;
  }

  /* ==================== Main Bridge Builder ==================== */
  function buildBeijianBridge(THREE, mats) {
    var root = new THREE.Group();
    root.name = 'BeijianBridgeRoot';

    // Organized strata for Exploded-View Deconstruction & Assembly Choreography
    var strata = [];
    function makeStratum(name, explodeVec, buildStart, buildEnd, xrayCategory) {
      var g = new THREE.Group();
      g.name = 'stratum_' + name;
      root.add(g);
      var entry = {
        name: name,
        group: g,
        explodeVec: new THREE.Vector3(explodeVec[0], explodeVec[1], explodeVec[2]),
        buildStart: buildStart,
        buildEnd: buildEnd,
        xrayCategory: xrayCategory || 'outer',
        meshes: []
      };
      strata.push(entry);
      return entry;
    }

    var stAbut = makeStratum('abutment', [0, -1.6, 0], 0.00, 0.12, 'arch');
    var stNiutou = makeStratum('niutou', [0, -0.6, 0], 0.10, 0.20, 'arch');
    var stSan = makeStratum('arch_san', [0, 0.3, 0], 0.18, 0.34, 'arch');
    var stWu = makeStratum('arch_wu', [0, -0.45, 0], 0.30, 0.46, 'arch');
    var stLock = makeStratum('arch_lock', [0, 0.9, 0], 0.44, 0.56, 'arch');
    var stDeck = makeStratum('deck', [0, 2.8, 0], 0.54, 0.66, 'outer');
    var stFrame = makeStratum('corridor', [0, 5.6, 0], 0.64, 0.78, 'outer');
    var stRoof = makeStratum('roof', [0, 9.2, 0], 0.76, 0.88, 'outer');
    var stPavilion = makeStratum('pavilion', [0, 13.0, 0], 0.84, 0.94, 'outer');
    var stBridgehead = makeStratum('bridgeheads', [0, 4.2, 0], 0.86, 0.97, 'outer');
    var stLanterns = makeStratum('lanterns', [0, 7.6, 0], 0.94, 1.00, 'lantern');

    /* ---------- 1. Massive Stepped Granite Abutments & Piers ---------- */
    [-1, 1].forEach(function (side) {
      // Main stepped abutment pier beneath Niutou (deeply anchored to riverbed y = -3.4)
      var pier = createBox(THREE, 4.6, 8.85, 7.8, mats.abutmentStone, side * 15.6, 1.025, 0);
      stAbut.group.add(pier);

      // Sloped lower water-cut buttress footing
      var foot = createBox(THREE, 5.4, 3.6, 8.6, mats.abutmentStone, side * 16.0, -1.2, 0);
      stAbut.group.add(foot);

      // Carved granite top coping ledge right under Niutou
      var cope = createBox(THREE, 4.9, 0.36, 8.1, mats.stepStone, side * 15.6, 5.45, 0);
      stAbut.group.add(cope);

      // Outer retaining stone embankment wall under bays f0..f3 / f17..f20 (zero floating!)
      var bankWall = createBox(THREE, 7.4, 9.4, 6.2, mats.abutmentStone, side * 21.4, 3.9, 0);
      stAbut.group.add(bankWall);

      // Wing walls flaring gracefully into creek cliffs
      [-1, 1].forEach(function (sz) {
        var wing = createBox(THREE, 3.8, 7.6, 1.4, mats.abutmentStone, side * 17.6, 1.8, sz * 4.4);
        wing.rotation.y = side * sz * 0.28;
        stAbut.group.add(wing);
      });
    });

    /* ---------- 2. Heavy Cross-Beams / Niutou (牛头枕木) ---------- */
    [-1, 1].forEach(function (side) {
      var niu = createBox(THREE, 1.12, 0.82, 7.5, mats.archLock, side * ARCH_SPRING_X, 5.88, 0);
      stNiutou.group.add(niu);

      // Decorative mortise socket blocks & end chamfer caps
      for (var iz = -3; iz <= 3; iz++) {
        var pocket = createBox(THREE, 0.28, 0.32, 0.34, mats.agedWood, side * (ARCH_SPRING_X - 0.48), 5.95, iz * 0.92);
        stNiutou.group.add(pocket);
      }
    });

    /* ---------- 3. System 1: 三节苗 (4 Interleaved Cedar Arch Ribs) ---------- */
    var sanZCrown = [-1.95, -0.65, 0.65, 1.95];
    var sanZSpring = [-2.35, -0.78, 0.78, 2.35];
    var sanNodeX = 4.74;
    var sanCrownY = 10.90;
    var sanSpringY = 6.12;

    sanZCrown.forEach(function (zc, idx) {
      var zs = sanZSpring[idx];
      var pL0 = new THREE.Vector3(-ARCH_SPRING_X, sanSpringY, zs);
      var pL1 = new THREE.Vector3(-sanNodeX, sanCrownY, zc);
      var pR1 = new THREE.Vector3(sanNodeX, sanCrownY, zc);
      var pR0 = new THREE.Vector3(ARCH_SPRING_X, sanSpringY, zs);

      stSan.group.add(createTimberSegment(THREE, pL0, pL1, 0.175, mats.archSan, 10));
      stSan.group.add(createTimberSegment(THREE, pL1, pR1, 0.185, mats.archSan, 10));
      stSan.group.add(createTimberSegment(THREE, pR1, pR0, 0.175, mats.archSan, 10));
    });

    /* ---------- 4. System 2: 五节苗 (5 Interleaved Woven Arch Ribs) ---------- */
    var wuZCrown = [-2.60, -1.30, 0.0, 1.30, 2.60];
    var wuZSpring = [-3.05, -1.52, 0.0, 1.52, 3.05];
    var wuOuterX = 9.48;
    var wuOuterY = 9.16;  // Rides OVER 三节苗 diagonal (which is at y=8.57 at x=±9.48)
    var wuInnerX = 4.74;
    var wuInnerY = 10.46; // Supports 三节苗 flat beam from UNDERNEATH (10.90 - 0.44)
    var wuSpringY = 5.66;

    wuZCrown.forEach(function (zc, idx) {
      var zs = wuZSpring[idx];
      var zm = (zc + zs) * 0.5;
      var pts = [
        new THREE.Vector3(-ARCH_SPRING_X, wuSpringY, zs),
        new THREE.Vector3(-wuOuterX, wuOuterY, zm),
        new THREE.Vector3(-wuInnerX, wuInnerY, zc),
        new THREE.Vector3(wuInnerX, wuInnerY, zc),
        new THREE.Vector3(wuOuterX, wuOuterY, zm),
        new THREE.Vector3(ARCH_SPRING_X, wuSpringY, zs)
      ];
      for (var s = 0; s < pts.length - 1; s++) {
        stWu.group.add(createTimberSegment(THREE, pts[s], pts[s + 1], 0.162, mats.archWu, 10));
      }
    });

    /* ---------- 5. Clamp Beams (横串), Wooden Pegs (木销), X-Bracing (剪刀苗), General Columns ---------- */
    // 6 Transverse Clamp Beams (节点木) at the exact weaving intersections
    var clampNodes = [
      { x: -9.48, y: 8.86, len: 6.4 },
      { x: -6.73, y: 9.90, len: 5.9 },
      { x: -4.74, y: 10.68, len: 5.7 },
      { x:  4.74, y: 10.68, len: 5.7 },
      { x:  6.73, y: 9.90, len: 5.9 },
      { x:  9.48, y: 8.86, len: 6.4 }
    ];
    clampNodes.forEach(function (cn) {
      var beam = createBox(THREE, 0.34, 0.28, cn.len, mats.archLock, cn.x, cn.y, 0);
      stLock.group.add(beam);
      // Lower sister clamp beam sandwiching the woven crossing
      var subBeam = createBox(THREE, 0.26, 0.22, cn.len * 0.96, mats.archLock, cn.x, cn.y - 0.36, 0);
      stLock.group.add(subBeam);

      // Vertical wooden locking pegs (木销) with cap heads along every node
      for (var pz = -2.4; pz <= 2.41; pz += 0.8) {
        var peg = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.036, 0.032, 0.82, 6), mats.pegWood);
        peg.position.set(cn.x, cn.y - 0.12, pz);
        stLock.group.add(peg);
        var cap = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.062, 0.055, 0.06, 6), mats.pegWood);
        cap.position.set(cn.x, cn.y + 0.29, pz);
        stLock.group.add(cap);
      }
    });

    // Diagonal Scissors X-Bracing (剪刀苗) inside the arch flanks
    [-1, 1].forEach(function (side) {
      // Lower flank X-brace
      stLock.group.add(createTimberSegment(THREE,
        new THREE.Vector3(side * 14.1, 6.25, -2.5),
        new THREE.Vector3(side * 9.6, 8.75, 2.5), 0.105, mats.archLock, 8));
      stLock.group.add(createTimberSegment(THREE,
        new THREE.Vector3(side * 14.1, 6.25, 2.5),
        new THREE.Vector3(side * 9.6, 8.75, -2.5), 0.105, mats.archLock, 8));
      // Upper flank X-brace
      stLock.group.add(createTimberSegment(THREE,
        new THREE.Vector3(side * 9.3, 8.92, -2.2),
        new THREE.Vector3(side * 4.9, 10.55, 2.2), 0.10, mats.archLock, 8));
      stLock.group.add(createTimberSegment(THREE,
        new THREE.Vector3(side * 9.3, 8.92, 2.2),
        new THREE.Vector3(side * 4.9, 10.55, -2.2), 0.10, mats.archLock, 8));
    });

    // 4 General Columns (将军柱) rising from Niutou at x = ±14.22 to deck + Under-deck Support Struts (排柱)
    [-1, 1].forEach(function (side) {
      var gx = side * 14.22;
      var dy = deckY(gx);
      [-1.95, 1.95].forEach(function (gz) {
        var h = dy - 5.95;
        var col = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.18, 0.20, h, 12), mats.vermilion);
        col.position.set(gx, 5.95 + h * 0.5, gz);
        col.castShadow = true; col.receiveShadow = true;
        stLock.group.add(col);
      });
      // Tie beams bracing the General Columns
      stLock.group.add(createBox(THREE, 0.22, 0.26, 4.4, mats.agedWood, gx, 8.4, 0));
      stLock.group.add(createBox(THREE, 0.24, 0.28, 4.8, mats.agedWood, gx, dy - 0.35, 0));

      // Under-deck sleeper struts at x = ±11.85 and ±9.48 and ±7.11 transferring load onto arch
      [
        { x: 11.85, yBot: 7.45 },
        { x: 9.48,  yBot: 9.05 },
        { x: 7.11,  yBot: 9.82 }
      ].forEach(function (sp) {
        var sx = side * sp.x;
        var sTop = deckY(sx) - 0.18;
        var sh = sTop - sp.yBot;
        if (sh > 0.25) {
          [-1.95, -0.65, 0.65, 1.95].forEach(function (sz) {
            var post = createBox(THREE, 0.18, sh, 0.18, mats.agedWood, sx, sp.yBot + sh * 0.5, sz);
            stLock.group.add(post);
          });
          stLock.group.add(createBox(THREE, 0.22, 0.22, 4.9, mats.agedWood, sx, sTop - 0.12, 0));
        }
      });

      // Outer bay vertical piers under x = ±16.59, ±18.96, ±21.33, ±23.70 down onto bank retaining wall
      [16.59, 18.96, 21.33, 23.70].forEach(function (bx) {
        var sx = side * bx;
        var sTop = deckY(sx) - 0.16;
        var sBot = 8.45;
        var sh = sTop - sBot;
        [-2.25, 0, 2.25].forEach(function (sz) {
          stLock.group.add(createBox(THREE, 0.22, sh, 0.22, mats.agedWood, sx, sBot + sh * 0.5, sz));
        });
      });
    });

    /* ---------- 6. Arched Bridge Deck & Timber Planking (拱背桥面) ---------- */
    // Longitudinal curved deck stringers (6 continuous arched beams)
    [-2.50, -1.55, -0.55, 0.55, 1.55, 2.50].forEach(function (sz) {
      var pts = [];
      for (var i = 0; i <= 24; i++) {
        var x = -24.8 + (49.6 * i) / 24;
        pts.push(new THREE.Vector3(x, deckY(x) - 0.22, sz));
      }
      var beam = new THREE.Mesh(
        new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.12, 6, false),
        mats.agedWood
      );
      beam.castShadow = true;
      beam.receiveShadow = true;
      stDeck.group.add(beam);
    });

    // 20 Bays of arched bridge decking planks + protruding cantilevered deck joists
    for (var b = 0; b < 20; b++) {
      var x0 = -HALF_CORRIDOR + b * BAY;
      var x1 = x0 + BAY;
      var xm = (x0 + x1) * 0.5;
      var y0 = deckY(x0), y1 = deckY(x1), ym = deckY(xm);
      var slopeAng = Math.atan2(y1 - y0, BAY);

      var slab = new THREE.Mesh(new THREE.BoxBufferGeometry(BAY + 0.03, 0.16, 5.56), mats.deckPlank);
      slab.position.set(xm, ym - 0.08, 0);
      slab.rotation.z = slopeAng;
      slab.castShadow = true;
      slab.receiveShadow = true;
      stDeck.group.add(slab);

      // Transverse floor joists protruding slightly under outer wind-rain board
      var joist = new THREE.Mesh(new THREE.BoxBufferGeometry(0.18, 0.20, 5.96), mats.agedWood);
      joist.position.set(x0, y0 - 0.24, 0);
      joist.castShadow = true;
      stDeck.group.add(joist);
    }

    // End bridgehead wooden landing decks (x = ±23.70..±25.60)
    [-1, 1].forEach(function (side) {
      var lx = side * 24.65;
      var ly = deckY(side * 23.70);
      stDeck.group.add(createBox(THREE, 2.0, 0.22, 5.8, mats.stepStone, lx, ly - 0.11, 0));
    });

    /* ---------- 7. 20-Bay Corridor Timber Frame (84 Columns, 9 Purlins, Benches, Shrine, Plaques) ---------- */
    // Build 21 structural bents (四柱九檩穿斗式构架)
    var purlinZs = [0, -0.675, 0.675, -1.35, 1.35, -2.025, 2.025, -2.70, 2.70];
    var purlinHs = [4.55, 4.16, 4.16, 3.76, 3.76, 3.30, 3.30, 2.78, 2.78];

    // Instanced columns & plinths for super crisp performance!
    var colGeo = new THREE.CylinderBufferGeometry(0.115, 0.128, 1.0, 10);
    var plinthGeo = new THREE.CylinderBufferGeometry(0.17, 0.21, 0.16, 8);
    var colInst = new THREE.InstancedMesh(colGeo, mats.vermilion, FRAMES * 4);
    var plinthInst = new THREE.InstancedMesh(plinthGeo, mats.stepStone, FRAMES * 4);
    colInst.castShadow = true; colInst.receiveShadow = true;
    plinthInst.receiveShadow = true;

    var cDummy = new THREE.Object3D();
    var cIdx = 0;

    for (var f = 0; f < FRAMES; f++) {
      var fx = -HALF_CORRIDOR + f * BAY;
      var fy = deckY(fx);
      var isCentralPavilion = (f >= 8 && f <= 12);

      // 4 Columns: 2 Outer Eave Columns (±2.45) + 2 Inner Gold Columns (±1.35)
      var colSpecs = [
        { z: -2.45, h: 2.66 },
        { z:  2.45, h: 2.66 },
        { z: -1.35, h: isCentralPavilion ? 4.95 : 3.78 },
        { z:  1.35, h: isCentralPavilion ? 4.95 : 3.78 }
      ];
      colSpecs.forEach(function (cs) {
        // Granite octagonal plinth base
        cDummy.position.set(fx, fy + 0.08, cs.z);
        cDummy.scale.set(1, 1, 1);
        cDummy.rotation.set(0, 0, 0);
        cDummy.updateMatrix();
        plinthInst.setMatrixAt(cIdx, cDummy.matrix);

        // Vermilion timber column
        cDummy.position.set(fx, fy + 0.14 + (cs.h - 0.14) * 0.5, cs.z);
        cDummy.scale.set(1, cs.h - 0.14, 1);
        cDummy.updateMatrix();
        colInst.setMatrixAt(cIdx, cDummy.matrix);
        cIdx++;
      });

      // Chuan-Fang Tie Beams (穿枋) & Upper Collar Beams (三架梁)
      stFrame.group.add(createBox(THREE, 0.15, 0.22, 5.42, mats.agedWood, fx, fy + 2.58, 0));
      stFrame.group.add(createBox(THREE, 0.14, 0.20, 2.86, mats.agedWood, fx, fy + 3.45, 0));

      // King posts (瓜柱 & 脊瓜柱)
      [-2.025, 2.025].forEach(function (gz) {
        stFrame.group.add(createBox(THREE, 0.12, 0.72, 0.12, mats.agedWood, fx, fy + 2.94, gz, true));
      });
      [-0.675, 0.675].forEach(function (gz) {
        stFrame.group.add(createBox(THREE, 0.12, 0.74, 0.12, mats.agedWood, fx, fy + 3.82, gz, true));
      });
      stFrame.group.add(createBox(THREE, 0.14, 1.05, 0.14, mats.agedWood, fx, fy + 4.02, 0, true));

      // Carved decorative Queti brackets (雀替) at outer eave columns
      if (f % 2 === 0) {
        [-1, 1].forEach(function (sz) {
          var q = createBox(THREE, 0.56, 0.24, 0.10, mats.goldTrim, fx, fy + 2.38, sz * 2.45, true);
          stFrame.group.add(q);
        });
      }
    }
    colInst.instanceMatrix.needsUpdate = true;
    plinthInst.instanceMatrix.needsUpdate = true;
    stFrame.group.add(colInst);
    stFrame.group.add(plinthInst);

    // 9 Continuous Arched Purlins (九檩) + Eave Longitudinal Lintels (檐枋)
    purlinZs.forEach(function (pz, pi) {
      var ph = purlinHs[pi];
      var pts = [];
      for (var i = 0; i <= 20; i++) {
        var x = -HALF_CORRIDOR - 0.8 + ((HALF_CORRIDOR * 2 + 1.6) * i) / 20;
        pts.push(new THREE.Vector3(x, deckY(x) + ph, pz));
      }
      var purlin = new THREE.Mesh(
        new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.085, 6, false),
        mats.agedWood
      );
      stFrame.group.add(purlin);
    });

    // Continuous Longitudinal Eave Fascia Beams, Vermilion Wind-Rain Siding (风雨板), Balustrades & Meirenkao Benches
    [-1, 1].forEach(function (sz) {
      for (var bay = 0; bay < 20; bay++) {
        var x0 = -HALF_CORRIDOR + bay * BAY;
        var x1 = x0 + BAY;
        var xm = (x0 + x1) * 0.5;
        var ym = deckY(xm);
        var ang = Math.atan2(deckY(x1) - deckY(x0), BAY);

        // Upper vermilion eave frieze panel (挂落/檐枋)
        var frieze = createBox(THREE, BAY + 0.02, 0.34, 0.12, mats.vermilion, xm, ym + 2.46, sz * 2.48);
        frieze.rotation.z = ang;
        stFrame.group.add(frieze);

        // Lower exterior vermilion Wind-Rain Clapboard (风雨板 — leaves generous open viewing gallery!)
        var rainBoard = createBox(THREE, BAY + 0.02, 0.96, 0.09, mats.vermilion, xm, ym + 0.42, sz * 2.58);
        rainBoard.rotation.z = ang;
        stFrame.group.add(rainBoard);

        // Dark wooden handrail cap & middle rail
        var rail = createBox(THREE, BAY + 0.04, 0.09, 0.18, mats.agedWood, xm, ym + 0.94, sz * 2.50);
        rail.rotation.z = ang;
        stFrame.group.add(rail);

        // Interior Meirenkao Wooden Bench Seat & Slanted Backrest (美人靠长凳) on side aisles (skip central shrine bay)
        var skipShrine = (sz > 0 && bay >= 9 && bay <= 10);
        if (!skipShrine && bay >= 2 && bay <= 17) {
          var seat = createBox(THREE, BAY - 0.14, 0.08, 0.44, mats.warmWood, xm, ym + 0.48, sz * 1.92, true);
          seat.rotation.z = ang;
          stFrame.group.add(seat);

          var back = createBox(THREE, BAY - 0.14, 0.42, 0.06, mats.vermilion, xm, ym + 0.78, sz * 2.24, true);
          back.rotation.z = ang;
          back.rotation.x = sz * -0.18;
          stFrame.group.add(back);
        }

        // Decorative carved window muntin bars on end bays (bays 0-1 and 18-19)
        if (bay <= 1 || bay >= 18) {
          var winPanel = createBox(THREE, BAY - 0.24, 1.38, 0.06, mats.latticeWindow, xm, ym + 1.62, sz * 2.54, true);
          winPanel.rotation.z = ang;
          stFrame.group.add(winPanel);
        }
      }
    });

    // Ornate Central Shrine (陈靖姑神龛) at x = 0, z = +1.55 facing -z
    var shrineG = new THREE.Group();
    shrineG.position.set(0, deckY(0), 1.56);
    shrineG.add(createBox(THREE, 2.20, 0.16, 0.72, mats.stepStone, 0, 0.08, 0));
    shrineG.add(createBox(THREE, 2.00, 0.88, 0.62, mats.vermilion, 0, 0.60, 0));
    shrineG.add(createBox(THREE, 1.80, 1.35, 0.50, mats.agedWood, 0, 1.65, 0.04));
    // Glowing golden inner sanctum niche
    shrineG.add(createBox(THREE, 1.32, 1.04, 0.14, mats.shrineGlow, 0, 1.64, -0.16, true));
    // Miniature upturned shrine roof
    shrineG.add(createChineseRoofSlope(THREE, {
      halfX: 1.28, ridgeX: 1.05, halfZ: 0.56, ridgeY: 2.72, eaveY: 2.34,
      sag: 0.08, cornerLift: 0.18, segX: 8, segZ: 4,
      mat: mats.roofTileSmall, ridgeMat: mats.goldTrim, chiwen: false
    }));
    // Incense offering table & bronze burner in front of shrine
    shrineG.add(createBox(THREE, 0.96, 0.76, 0.44, mats.vermilion, 0, 0.38, -0.68));
    var censer = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.14, 0.11, 0.18, 10), mats.goldTrim);
    censer.position.set(0, 0.85, -0.68);
    shrineG.add(censer);
    stFrame.group.add(shrineG);

    // Three Gold-on-Black Calligraphic Plaques (匾额)
    var plaqueDefs = [
      { x: 0,      w: 2.15, h: 0.68, text: '北 涧 桥', sub: '康熙甲寅' },
      { x: 14.22,  w: 1.85, h: 0.60, text: '虹飞百尺', sub: '泗溪' },
      { x: -14.22, w: 1.85, h: 0.60, text: '双溪锁翠', sub: '泰顺' }
    ];
    plaqueDefs.forEach(function (pd) {
      var pTex = global.ShowcaseMaterials.createPlaqueTexture(THREE, pd.text, pd.sub);
      var pMat = new THREE.MeshStandardMaterial({
        map: pTex, roughness: 0.42, metalness: 0.25,
        emissive: new THREE.Color(0x3a2408), emissiveIntensity: 0.35
      });
      var py = deckY(pd.x) + 2.30;
      var board = new THREE.Mesh(new THREE.BoxBufferGeometry(0.08, pd.h, pd.w), [
        pMat, pMat, mats.goldTrim, mats.goldTrim, mats.goldTrim, mats.goldTrim
      ]);
      board.position.set(pd.x, py, 0);
      stFrame.group.add(board);
    });

    /* ---------- 8. Sweeping Arched Main Corridor Roof (主廊屋反宇青瓦大顶) ---------- */
    var mainRoof = createChineseRoofSlope(THREE, {
      halfX: HALF_ROOF,
      ridgeX: HALF_ROOF - 0.85,
      halfZ: 3.38,
      ridgeY: 4.80,
      eaveY: 2.86,
      sag: 0.36,
      cornerLift: 0.68,
      eaveFlare: 0.32,
      segX: 44,
      segZ: 12,
      camberFn: deckY,
      mat: mats.roofTile,
      soffitMat: mats.agedWood,
      ridgeMat: mats.ridgeTile,
      whiteMat: mats.ridgeWhite,
      goldMat: mats.goldTrim,
      gableMat: mats.plasterWhite,
      rafterMat: mats.warmWood,
      addTileRibs: true,
      ribSpacing: 0.64,
      ridgeRadius: 0.16,
      hipRadius: 0.085,
      chiwenScale: 1.15
    });
    stRoof.group.add(mainRoof);

    /* ---------- 9. Central Double-Eave Pavilion (中央重檐歇山楼阁) ---------- */
    var pavBaseY = deckY(0); // 11.22
    // Lower waist eave skirt (腰檐) emerging cleanly above the main roof
    var pavWaistRoof = createChineseRoofSlope(THREE, {
      halfX: 5.75,
      ridgeX: 4.80,
      halfZ: 3.65,
      ridgeY: pavBaseY + 5.15,
      eaveY: pavBaseY + 3.85,
      sag: 0.24,
      cornerLift: 0.58,
      eaveFlare: 0.28,
      segX: 20,
      segZ: 8,
      mat: mats.roofTileSmall,
      soffitMat: mats.agedWood,
      ridgeMat: mats.ridgeTile,
      rafterMat: mats.warmWood,
      chiwen: false,
      ridgeRadius: 0.08,
      hipRadius: 0.075
    });
    stPavilion.group.add(pavWaistRoof);

    // Pavilion 2nd-story glowing lattice walls & Pingzuo balcony balustrades (平座栏杆与格扇窗)
    var pavBody = createBox(THREE, 8.6, 1.38, 4.15, mats.latticeWindow, 0, pavBaseY + 5.05, 0);
    stPavilion.group.add(pavBody);
    // Corner & rhythmic vermilion pavilion posts
    [-4.32, -2.16, 0, 2.16, 4.32].forEach(function (px) {
      [-2.10, 2.10].forEach(function (pz) {
        var pp = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.11, 0.12, 1.55, 8), mats.vermilion);
        pp.position.set(px, pavBaseY + 5.10, pz);
        stPavilion.group.add(pp);
      });
    });
    // Carved vermilion balcony rail around the waist eave
    [-2.42, 2.42].forEach(function (pz) {
      stPavilion.group.add(createBox(THREE, 9.25, 0.42, 0.09, mats.vermilion, 0, pavBaseY + 4.55, pz, true));
    });
    [-4.62, 4.62].forEach(function (px) {
      stPavilion.group.add(createBox(THREE, 0.09, 0.42, 4.88, mats.vermilion, px, pavBaseY + 4.55, 0, true));
    });

    // Upper Double-Eave Hip-and-Gable Pavilion Roof (上檐重檐歇山顶 — highest peak at y ≈ 18.6)
    var pavUpperRoof = createChineseRoofSlope(THREE, {
      halfX: 5.55,
      ridgeX: 3.95,
      halfZ: 3.35,
      ridgeY: pavBaseY + 7.45,
      eaveY: pavBaseY + 5.65,
      sag: 0.30,
      cornerLift: 0.72,
      eaveFlare: 0.36,
      segX: 20,
      segZ: 10,
      mat: mats.roofTileSmall,
      soffitMat: mats.agedWood,
      ridgeMat: mats.ridgeTile,
      whiteMat: mats.ridgeWhite,
      goldMat: mats.goldTrim,
      gableMat: mats.plasterWhite,
      rafterMat: mats.warmWood,
      addTileRibs: true,
      ribSpacing: 0.46,
      ridgeRadius: 0.15,
      hipRadius: 0.08,
      chiwenScale: 1.05
    });
    stPavilion.group.add(pavUpperRoof);

    // Central Gilded Lotus Finial Spire (宝顶) atop the pavilion ridge
    var spireG = new THREE.Group();
    spireG.position.set(0, pavBaseY + 7.62, 0);
    spireG.add(new THREE.Mesh(new THREE.CylinderBufferGeometry(0.14, 0.24, 0.22, 10), mats.ridgeTile));
    var gourd1 = new THREE.Mesh(new THREE.SphereBufferGeometry(0.16, 10, 10), mats.goldTrim);
    gourd1.position.y = 0.22;
    spireG.add(gourd1);
    var gourd2 = new THREE.Mesh(new THREE.ConeBufferGeometry(0.10, 0.38, 10), mats.goldTrim);
    gourd2.position.y = 0.50;
    spireG.add(gourd2);
    stPavilion.group.add(spireG);

    /* ---------- 10. Four 2-Story Corner Bridgehead Houses (四角桥头屋 — 一峰四坡) ---------- */
    var bhFloorY = deckY(20.6) - 0.10; // ~10.29
    var bhConfigs = [
      { sx:  1, sz:  1, name: 'SE' },
      { sx:  1, sz: -1, name: 'NE' },
      { sx: -1, sz:  1, name: 'SW' },
      { sx: -1, sz: -1, name: 'NW' }
    ];
    bhConfigs.forEach(function (cfg) {
      var bh = new THREE.Group();
      bh.position.set(cfg.sx * 20.6, bhFloorY, cfg.sz * 5.25);

      // Deep mossy granite masonry plinth reaching all the way down to y = 2.0 (embedded solidly into terrain!)
      var baseH = bhFloorY - 2.0;
      bh.add(createBox(THREE, 6.8, baseH, 4.9, mats.abutmentStone, 0, -baseH * 0.5, 0));
      bh.add(createBox(THREE, 7.05, 0.24, 5.15, mats.stepStone, 0, -0.10, 0));

      // Ground floor timber columns & warm sheltered porch walls
      [-2.95, 0, 2.95].forEach(function (cx) {
        [-2.05, 2.05].forEach(function (cz) {
          var p = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.11, 0.12, 2.55, 8), mats.vermilion);
          p.position.set(cx, 1.28, cz);
          p.castShadow = true;
          bh.add(p);
        });
      });
      // Ground floor recessed timber core
      bh.add(createBox(THREE, 5.7, 2.50, 3.85, mats.houseWall, 0, 1.25, 0));
      // Ground floor doorway / glowing window facing stream/village
      bh.add(createBox(THREE, 1.6, 1.95, 0.14, mats.latticeWindow, 0, 1.15, cfg.sz * 1.94, true));

      // 2nd-story cantilevered floor cornice + timber-framed walls with warm lattice windows
      bh.add(createBox(THREE, 6.55, 0.22, 4.72, mats.agedWood, 0, 2.60, 0));
      bh.add(createBox(THREE, 6.25, 2.20, 4.35, mats.houseWall, 0, 3.80, 0));

      // Rhythmic glowing lattice windows along front & back of 2nd story
      [-1.85, 0, 1.85].forEach(function (wx) {
        bh.add(createBox(THREE, 1.28, 1.38, 0.12, mats.latticeWindow, wx, 3.88, 2.18, true));
        bh.add(createBox(THREE, 1.28, 1.38, 0.12, mats.latticeWindow, wx, 3.88, -2.18, true));
      });
      // End gable glowing windows
      [-3.14, 3.14].forEach(function (wx) {
        bh.add(createBox(THREE, 0.12, 1.25, 1.65, mats.latticeWindow, wx, 3.88, 0, true));
      });

      // Sweeping Curved Upturned Tile Roof (ridge y = 10.29 + 6.95 = 17.24 — lower than central pavilion 18.67, higher than main corridor 16.02!)
      var bhRoof = createChineseRoofSlope(THREE, {
        halfX: 4.10,
        ridgeX: 3.15,
        halfZ: 3.08,
        ridgeY: 6.95,
        eaveY: 5.05,
        sag: 0.26,
        cornerLift: 0.56,
        eaveFlare: 0.26,
        segX: 16,
        segZ: 8,
        mat: mats.roofTileSmall,
        soffitMat: mats.agedWood,
        ridgeMat: mats.ridgeTile,
        whiteMat: mats.ridgeWhite,
        goldMat: mats.goldTrim,
        gableMat: mats.plasterWhite,
        rafterMat: mats.warmWood,
        addTileRibs: true,
        ribSpacing: 0.50,
        ridgeRadius: 0.12,
        hipRadius: 0.07,
        chiwenScale: 0.80
      });
      bh.add(bhRoof);
      stBridgehead.group.add(bh);
    });

    /* ---------- East (16 steps) & West (26 steps) Carved Granite Stairways ---------- */
    function buildStairway(side, stepCount, startX) {
      var riser = 0.16;
      var tread = 0.34;
      var width = 3.2;
      var topY = deckY(side * 23.70) - 0.08;
      var sg = new THREE.Group();
      for (var i = 0; i < stepCount; i++) {
        var sx = startX + side * (i * tread + tread * 0.5);
        var sy = topY - i * riser;
        var h = riser + 1.8; // solid stone base into slope
        var step = createBox(THREE, tread + 0.04, h, width, mats.stepStone, sx, sy - h * 0.5, 0);
        sg.add(step);
      }
      // Stone cheek walls (垂带石) flanking both sides of steps
      var totalRun = stepCount * tread;
      var totalDrop = stepCount * riser;
      var slopeLen = Math.hypot(totalRun, totalDrop);
      var slopeAng = Math.atan2(-totalDrop, totalRun);
      [-1, 1].forEach(function (sz) {
        var cheek = createBox(THREE, slopeLen + 0.4, 0.55, 0.34, mats.abutmentStone,
          startX + side * totalRun * 0.5, topY - totalDrop * 0.5 + 0.15, sz * (width * 0.5 + 0.18));
        cheek.rotation.z = side * slopeAng;
        sg.add(cheek);
      });
      stBridgehead.group.add(sg);
    }
    buildStairway( 1, 16,  25.55); // East bank: 16 steps down to y ≈ 7.5
    buildStairway(-1, 26, -25.55); // West bank: 26 steps down to y ≈ 5.9

    /* ---------- 11. Hanging Swaying Red Silk Lanterns & Warm Golden Point Lights ---------- */
    var lanterns = [];
    // Exterior eave lanterns along south (+z) and north (-z) facades
    var eaveLanternXs = [-18.96, -11.85, -4.74, 4.74, 11.85, 18.96];
    eaveLanternXs.forEach(function (lx, i) {
      [-2.96, 2.96].forEach(function (lz, j) {
        var lan = createLantern(THREE, mats, 0.92);
        lan.position.set(lx, deckY(lx) + 2.86, lz);
        lan.userData.phase = i * 1.15 + j * 2.1;
        stLanterns.group.add(lan);
        lanterns.push(lan);
      });
    });

    // Central Interior Corridor Lanterns hung at mid-bay intervals so all 3 calligraphy plaques remain unobstructed!
    [-20.15, -10.66, -3.55, 3.55, 10.66, 20.15].forEach(function (lx, i) {
      var lan = createLantern(THREE, mats, 0.84);
      lan.position.set(lx, deckY(lx) + 3.02, 0);
      lan.userData.phase = i * 0.85 + 0.4;
      stLanterns.group.add(lan);
      lanterns.push(lan);
    });

    // Pavilion Upper Corner Lanterns
    [-4.9, 4.9].forEach(function (lx, i) {
      [-3.15, 3.15].forEach(function (lz, j) {
        var lan = createLantern(THREE, mats, 0.78);
        lan.position.set(lx, pavBaseY + 5.75, lz);
        lan.userData.phase = i * 1.7 + j * 0.9;
        stLanterns.group.add(lan);
        lanterns.push(lan);
      });
    });

    // Warm Golden Point Lights illuminating the corridor, pavilion, and woven arch underside!
    var bridgeLights = [];
    var lightDefs = [
      { pos: [  0.0, 13.5, 0.0], color: 0xff8d36, dist: 24, baseInt: 2.8 },
      { pos: [-11.5, 13.0, 0.0], color: 0xff822e, dist: 20, baseInt: 2.0 },
      { pos: [ 11.5, 13.0, 0.0], color: 0xff822e, dist: 20, baseInt: 2.0 },
      { pos: [  0.0,  9.2, 0.0], color: 0xff9a44, dist: 26, baseInt: 1.6 }, // Warm bounce highlighting woven arch underside
      { pos: [  0.0, 16.3, 0.0], color: 0xff9438, dist: 18, baseInt: 1.8 }  // Pavilion glow
    ];
    lightDefs.forEach(function (ld) {
      var pl = new THREE.PointLight(ld.color, ld.baseInt, ld.dist, 1.6);
      pl.position.set(ld.pos[0], ld.pos[1], ld.pos[2]);
      pl.userData.baseInt = ld.baseInt;
      stLanterns.group.add(pl);
      bridgeLights.push(pl);
    });

    /* ---------- 12. Luminous 3D Structural Force-Flow Ribbons (力流光脉) ---------- */
    var forceGroup = new THREE.Group();
    forceGroup.name = 'ForceFlowGroup';
    root.add(forceGroup);
    var forceMats = [];

    if (global.ShowcaseShaders && global.ShowcaseShaders.createForceFlowMaterial) {
      var matFlowSan = global.ShowcaseShaders.createForceFlowMaterial(THREE, 0xffc65c);
      var matFlowWu = global.ShowcaseShaders.createForceFlowMaterial(THREE, 0xff5a36);
      forceMats.push(matFlowSan, matFlowWu);

      // Force ribbons along 三节苗
      [-1.95, -0.65, 0.65, 1.95].forEach(function (zc, idx) {
        var zs = sanZSpring[idx];
        var curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-ARCH_SPRING_X, sanSpringY + 0.08, zs),
          new THREE.Vector3(-sanNodeX, sanCrownY + 0.08, zc),
          new THREE.Vector3(0, sanCrownY + 0.12, zc),
          new THREE.Vector3(sanNodeX, sanCrownY + 0.08, zc),
          new THREE.Vector3(ARCH_SPRING_X, sanSpringY + 0.08, zs)
        ]);
        var tube = new THREE.Mesh(new THREE.TubeBufferGeometry(curve, 64, 0.22, 8, false), matFlowSan);
        forceGroup.add(tube);
      });

      // Force ribbons along 五节苗
      [-2.60, 0.0, 2.60].forEach(function (zc) {
        var zs = zc * 1.17;
        var zm = (zc + zs) * 0.5;
        var curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-ARCH_SPRING_X, wuSpringY + 0.04, zs),
          new THREE.Vector3(-wuOuterX, wuOuterY + 0.06, zm),
          new THREE.Vector3(-wuInnerX, wuInnerY + 0.04, zc),
          new THREE.Vector3(wuInnerX, wuInnerY + 0.04, zc),
          new THREE.Vector3(wuOuterX, wuOuterY + 0.06, zm),
          new THREE.Vector3(ARCH_SPRING_X, wuSpringY + 0.04, zs)
        ]);
        var tube = new THREE.Mesh(new THREE.TubeBufferGeometry(curve, 72, 0.20, 8, false), matFlowWu);
        forceGroup.add(tube);
      });
    }

    /* ---------- Collect Outer Materials for Smooth X-Ray Ghosting ---------- */
    var outerMatSet = new Set();
    var archSanMeshes = [];
    var archWuMeshes = [];
    strata.forEach(function (st) {
      st.group.traverse(function (obj) {
        if (obj.isMesh && obj.material) {
          if (st.xrayCategory === 'outer') {
            var arr = Array.isArray(obj.material) ? obj.material : [obj.material];
            arr.forEach(function (m) { outerMatSet.add(m); });
          } else if (st.name === 'arch_san') {
            archSanMeshes.push(obj);
          } else if (st.name === 'arch_wu') {
            archWuMeshes.push(obj);
          }
        }
      });
    });
    var outerMaterials = Array.from(outerMatSet);
    outerMaterials.forEach(function (m) {
      m.userData.origOpacity = m.opacity !== undefined ? m.opacity : 1.0;
      m.userData.origTransparent = !!m.transparent;
      m.userData.origDepthWrite = m.depthWrite !== undefined ? m.depthWrite : true;
    });

    /* ---------- Interactive State Update (Exploded View, Assembly, X-Ray, Lantern Sway) ---------- */
    var state = {
      explode: 0,       // 0..1
      build: 1,         // 0..1
      xray: 0,          // 0..1
      forceFlow: 0,     // 0..1
      lanternPower: 1.0 // driven by time-of-day mood
    };
    var current = { explode: 0, build: 1, xray: 0, forceFlow: 0, lanternPower: 1.0 };

    function update(time, dt) {
      var lerpRate = Math.min(1, dt * 6.5);
      current.explode += (state.explode - current.explode) * lerpRate;
      current.build += (state.build - current.build) * Math.min(1, dt * 8.5);
      current.xray += (state.xray - current.xray) * lerpRate;
      current.forceFlow += (state.forceFlow - current.forceFlow) * lerpRate;
      current.lanternPower += (state.lanternPower - current.lanternPower) * Math.min(1, dt * 3.5);

      // Update each architectural stratum position & scale for Exploded View + Assembly Choreography
      var ex = current.explode;
      var exEase = ex * ex * (3 - 2 * ex);

      for (var i = 0; i < strata.length; i++) {
        var st = strata[i];
        var prog = smoothstep(st.buildStart, st.buildEnd, current.build);
        st.group.visible = prog > 0.002;
        if (!st.group.visible) continue;

        // Smooth glide-in drop during assembly + vertical/lateral lift during explosion
        var dropOffset = (1 - prog) * (st.name === 'abutment' ? -4.5 : 5.5);
        st.group.position.set(
          st.explodeVec.x * exEase,
          st.explodeVec.y * exEase + dropOffset,
          st.explodeVec.z * exEase
        );
        var sc = 0.85 + 0.15 * prog;
        st.group.scale.set(sc, sc, sc);
      }

      // Smooth X-Ray Ghosting of Corridor/Roof/Bridgeheads to reveal the Woven Timber Arch
      var xr = current.xray;
      if (xr > 0.01) {
        var targetOp = 1.0 - xr * 0.89; // down to 0.11 ghostly translucent
        for (var m = 0; m < outerMaterials.length; m++) {
          var mat = outerMaterials[m];
          mat.transparent = true;
          mat.opacity = targetOp;
          mat.depthWrite = targetOp > 0.75;
        }
        // Highlight 三节苗 (Warm Gold glow) & 五节苗 (Cinnabar Vermilion glow) during X-ray
        mats.archSan.emissive.setHex(0xd99232);
        mats.archSan.emissiveIntensity = xr * 0.45;
        mats.archWu.emissive.setHex(0xc83e22);
        mats.archWu.emissiveIntensity = xr * 0.48;
      } else {
        for (var m2 = 0; m2 < outerMaterials.length; m2++) {
          var mat2 = outerMaterials[m2];
          if (mat2.transparent !== mat2.userData.origTransparent || mat2.opacity !== mat2.userData.origOpacity) {
            mat2.transparent = mat2.userData.origTransparent;
            mat2.opacity = mat2.userData.origOpacity;
            mat2.depthWrite = mat2.userData.origDepthWrite;
          }
        }
        mats.archSan.emissiveIntensity = 0;
        mats.archWu.emissiveIntensity = 0;
      }

      // Force-flow glowing shader ribbons
      var ff = Math.max(current.forceFlow, current.xray * 0.85) * smoothstep(0.45, 0.56, current.build);
      forceGroup.visible = ff > 0.01;
      for (var fi = 0; fi < forceMats.length; fi++) {
        forceMats[fi].uniforms.uTime.value = time;
        forceMats[fi].uniforms.uOpacity.value = ff;
      }

      // Gentle breeze sway on all hanging silk lanterns + warm candle flicker
      var lp = current.lanternPower;
      mats.lanternSilk.emissiveIntensity = 0.22 + lp * 1.95;
      mats.latticeWindow.emissiveIntensity = 0.06 + lp * 1.15;
      mats.shrineGlow.emissiveIntensity = 0.25 + lp * 1.35;

      for (var li = 0; li < lanterns.length; li++) {
        var lan = lanterns[li];
        var ph = lan.userData.phase;
        lan.rotation.z = Math.sin(time * 1.35 + ph) * 0.055;
        lan.rotation.x = Math.cos(time * 1.05 + ph * 1.3) * 0.035;
      }
      for (var pi = 0; pi < bridgeLights.length; pi++) {
        var pl = bridgeLights[pi];
        var flick = 0.94 + 0.06 * Math.sin(time * 4.2 + pi * 2.3) + 0.03 * Math.cos(time * 7.8 + pi);
        pl.intensity = pl.userData.baseInt * lp * flick;
      }
    }

    return {
      group: root,
      deckY: deckY,
      state: state,
      strata: strata,
      lanterns: lanterns,
      lights: bridgeLights,
      update: update
    };
  }

  global.ShowcaseBridge = {
    build: buildBeijianBridge,
    deckY: deckY
  };
})(window);
