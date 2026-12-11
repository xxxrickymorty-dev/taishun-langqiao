/*!
 * Beijian Bridge Showcase — Authentic Real-Scene 3D Architectural Model (V7 · 泰顺泗溪北涧桥实景复刻)
 * Faithfully modeled from real photography of Taishun Sixi Beijian Bridge:
 *   - Iconic weathered cinnabar-red vertical wind-rain sheathing skirt cladding the 29m woven arch flanks
 *     (turns ghostly translucent in X-Ray mode to reveal the precision 3+5 woven arch, clamp beams & pegs inside!)
 *   - Authentic sweeping concave raised central double-eave roof (高脊重檐歇山顶) crowned with
 *     sculpted 3D 「二龙戏珠」 (Two Golden Dragons + Flaming Sun-Pearl + Auspicious Clouds + Painted Azure-Gold Ridge Frieze)
 *   - Raw weathered natural cedar corridor (84 columns on sculpted drum stone plinths, 9 purlins, exposed rafters)
 *   - Authentic 3-bay central shrine (lime-white wainscot + maroon carved lattice + tilted green-gold plaques 氣洽太初 / 威肅就坤)
 *   - Iconic draped crimson silk festoons & column ties running down the corridor interior
 *   - Weathered raw-timber bridgehead houses with open wooden verandas & swaying vertical 4-lantern strings
 *   - Zero floating parts (x=±16.59 piers seated on main abutment coping; hillside stairs cleanly hidden in Cosmos mode)
 */
(function (global) {
  'use strict';

  var BAY = 2.37;
  var FRAMES = 21;
  var HALF_CORRIDOR = 23.70;
  var HALF_ROOF = 26.10;
  var ARCH_SPRING_X = 14.50;
  var WATER_Y = 0.0;

  function deckY(x) {
    var r = x / HALF_CORRIDOR;
    return 11.22 - 1.10 * r * r;
  }

  function wuSoffitY(x) {
    var ax = Math.abs(x);
    if (ax <= 4.74) return 10.30;
    if (ax <= 9.48) return 10.30 + (9.00 - 10.30) * ((ax - 4.74) / (9.48 - 4.74));
    var t = Math.min(1.0, (ax - 9.48) / (ARCH_SPRING_X - 9.48));
    return 9.00 + (5.52 - 9.00) * t;
  }

  function smoothstep(a, b, x) {
    var t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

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
  function createChineseRoofSlope(THREE, opts) {
    var halfX = opts.halfX;
    var ridgeX = opts.ridgeX !== undefined ? opts.ridgeX : halfX;
    var halfZ = opts.halfZ;
    var ridgeY = opts.ridgeY;
    var eaveY = opts.eaveY;
    var sag = opts.sag || 0.34;
    var cornerLift = opts.cornerLift || 0.55;
    var eaveFlare = opts.eaveFlare || 0.22;
    var ridgeBow = opts.ridgeBow || 0.0; // Authentic concave upward sweep at ends of central roof ridge!
    var segX = opts.segX || 32;
    var segZ = opts.segZ || 12;
    var camberFn = opts.camberFn || function () { return 0; };
    var tileMat = opts.mat;

    var group = new THREE.Group();

    function evalRoofPoint(u, v, sideSign) {
      var au = Math.abs(u);
      var curHalfX = ridgeX + (halfX - ridgeX) * Math.pow(v, 0.85);
      var cornerT = smoothstep(0.58, 1.0, au) * smoothstep(0.40, 1.0, v);
      var x = u * (curHalfX + cornerT * eaveFlare * 0.95);
      var z = sideSign * (v * halfZ + cornerT * eaveFlare * 0.65);

      var bowLift = ridgeBow * Math.pow(au, 2.2) * (1.0 - v * 0.25);
      var baseSlope = ridgeY * (1 - v) + eaveY * v;
      var concave = -Math.sin(v * Math.PI) * sag;
      var eaveKick = Math.pow(v, 3.4) * (cornerLift * 0.22);
      var flyCorner = Math.pow(smoothstep(0.54, 1.0, au), 2.0) * Math.pow(v, 1.55) * cornerLift;
      var y = baseSlope + concave + eaveKick + flyCorner + bowLift + camberFn(x);

      return new THREE.Vector3(x, y, z);
    }

    var hipMat = opts.hipMat || opts.ridgeMat;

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
          uvs.push((u * 0.5 + 0.5) * (halfX / 2.4), v * (halfZ / 2.1));
        }
      }

      var stride = segX + 1;
      for (var iz2 = 0; iz2 < segZ; iz2++) {
        for (var ix2 = 0; ix2 < segX; ix2++) {
          var a = iz2 * stride + ix2;
          var b = a + 1;
          var c = a + stride;
          var d = c + 1;
          if (sideSign > 0) indices.push(a, c, b, b, c, d);
          else indices.push(a, b, c, b, d, c);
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

      if (opts.soffitMat) {
        var soffit = new THREE.Mesh(geo, opts.soffitMat);
        soffit.position.y = -0.10;
        soffit.receiveShadow = true;
        group.add(soffit);
      }

      var eavePts = [];
      for (var ei = 0; ei <= segX; ei++) {
        var eu = (ei / segX) * 2 - 1;
        var ep = evalRoofPoint(eu, 1.0, sideSign);
        ep.y -= 0.04;
        eavePts.push(ep);
      }
      var eaveTrim = new THREE.Mesh(
        new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(eavePts), segX, 0.065, 6, false),
        opts.eaveTrimMat || opts.ridgeMat
      );
      eaveTrim.castShadow = true;
      group.add(eaveTrim);

      [-1, 1].forEach(function (endSign) {
        var hipPts = [];
        for (var hi = 0; hi <= 12; hi++) {
          var hv = hi / 12;
          var hp = evalRoofPoint(endSign, hv, sideSign);
          hp.y += 0.10;
          hipPts.push(hp);
        }
        var hipMesh = new THREE.Mesh(
          new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(hipPts), 14, opts.hipRadius || 0.085, 7, false),
          hipMat
        );
        hipMesh.castShadow = true;
        group.add(hipMesh);

        // Sweeping upturned horn or ornate golden corner dragon-tail finial (翘角龙吻, 17-39-30.jpg!)
        var tip = hipPts[hipPts.length - 1];
        var prev = hipPts[hipPts.length - 2];
        var tDir = new THREE.Vector3().subVectors(tip, prev).normalize();
        if (opts.cornerFinialGold && opts.goldMat) {
          var fPts = [
            tip.clone(),
            tip.clone().add(new THREE.Vector3(tDir.x * 0.25, 0.24, tDir.z * 0.25)),
            tip.clone().add(new THREE.Vector3(tDir.x * 0.36, 0.62, tDir.z * 0.32)),
            tip.clone().add(new THREE.Vector3(tDir.x * 0.24, 0.96, tDir.z * 0.22))
          ];
          var finial = new THREE.Mesh(
            new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(fPts), 10, 0.075, 6, false),
            opts.goldMat
          );
          group.add(finial);
          if (opts.cloudMat) {
            var cBase = new THREE.Mesh(new THREE.SphereBufferGeometry(0.16, 8, 8), opts.cloudMat);
            cBase.scale.set(1.3, 0.7, 1.0);
            cBase.position.copy(tip).add(new THREE.Vector3(0, 0.08, 0));
            group.add(cBase);
          }
        } else {
          var hornEnd = tip.clone().add(new THREE.Vector3(tDir.x * 0.30, 0.26, tDir.z * 0.30));
          group.add(createTimberSegment(THREE, tip, hornEnd, 0.055, hipMat, 6));
        }
      });
    });

    // Main Central Ridge (正脊) — supports optional `ridgeGapHalfX` so main roof ridge stops cleanly at raised pavilion!
    function buildRidgeSpan(xStart, xEnd, segs) {
      var pts = [];
      for (var ri = 0; ri <= segs; ri++) {
        var rx = xStart + (xEnd - xStart) * (ri / segs);
        var ru = ridgeX > 0.001 ? (rx / ridgeX) : 0;
        var ry = ridgeY + ridgeBow * Math.pow(Math.abs(ru), 2.2) + camberFn(rx) + 0.14;
        pts.push(new THREE.Vector3(rx, ry, 0));
      }
      var rc = new THREE.CatmullRomCurve3(pts);
      var rb = new THREE.Mesh(
        new THREE.TubeBufferGeometry(rc, segs, opts.ridgeRadius || 0.14, 8, false),
        opts.ridgeMat
      );
      rb.castShadow = true;
      group.add(rb);
      if (opts.whiteMat) {
        var wPts = pts.map(function (p) { return new THREE.Vector3(p.x, p.y + 0.08, p.z); });
        group.add(new THREE.Mesh(
          new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(wPts), segs, (opts.ridgeRadius || 0.14) * 0.65, 6, false),
          opts.whiteMat
        ));
      }
      return pts;
    }

    var leftEndPt, rightEndPt;
    if (opts.ridgeGapHalfX && opts.ridgeGapHalfX > 0.5 && opts.ridgeGapHalfX < ridgeX - 0.5) {
      var pL = buildRidgeSpan(-ridgeX, -opts.ridgeGapHalfX, Math.max(8, Math.floor(segX * 0.42)));
      var pR = buildRidgeSpan(opts.ridgeGapHalfX, ridgeX, Math.max(8, Math.floor(segX * 0.42)));
      leftEndPt = pL[0];
      rightEndPt = pR[pR.length - 1];
    } else {
      var pAll = buildRidgeSpan(-ridgeX, ridgeX, segX);
      leftEndPt = pAll[0];
      rightEndPt = pAll[pAll.length - 1];
    }

    if (opts.chiwen) {
      [-1, 1].forEach(function (endSign) {
        var endPt = endSign < 0 ? leftEndPt : rightEndPt;
        var cw = buildChiwenOrnament(THREE, opts.ridgeMat, opts.goldMat, opts.chiwenScale || 1.0);
        cw.position.set(endPt.x - endSign * 0.18, endPt.y + 0.06, 0);
        if (endSign < 0) cw.rotation.y = Math.PI;
        group.add(cw);
      });
    }

    if (opts.xieshanGable) {
      // Authentic Southern Zhejiang Xieshan (歇山顶) Side Gable:
      // Compact recessed gable triangle tucked strictly inside the upper hip zone + vermilion bargeboards (博风板) + tiled side apron!
      [-1, 1].forEach(function (endSign) {
        var gx = endSign * (ridgeX - 0.18);
        var pRidge = evalRoofPoint(endSign, 0.0, 1);
        var pMidP  = evalRoofPoint(endSign, 0.46, 1);
        var pMidN  = evalRoofPoint(endSign, 0.46, -1);
        var pEaveP = evalRoofPoint(endSign, 1.0, 1);
        var pEaveN = evalRoofPoint(endSign, 1.0, -1);

        var gyBase = pMidP.y - 0.04;
        var gyTop  = pRidge.y + 0.06;
        var gHalfZ = Math.abs(pMidP.z) * 0.94;

        var shape = new THREE.Shape();
        shape.moveTo(-gHalfZ, 0);
        shape.lineTo(gHalfZ, 0);
        shape.lineTo(0, Math.max(0.25, gyTop - gyBase));
        shape.closePath();
        var gGeo = new THREE.ExtrudeBufferGeometry(shape, { depth: 0.12, bevelEnabled: false });
        gGeo.rotateY(Math.PI / 2);
        var gable = new THREE.Mesh(gGeo, opts.gableMat || tileMat);
        gable.position.set(gx - 0.06, gyBase, 0);
        gable.castShadow = true;
        group.add(gable);

        // Vermilion bargeboard trim (博风板) framing the two upper gable slopes
        var trimMat = opts.hipMat || opts.ridgeMat;
        var apex = new THREE.Vector3(gx + endSign * 0.06, gyTop + 0.04, 0);
        group.add(createTimberSegment(THREE, apex, new THREE.Vector3(gx + endSign * 0.06, gyBase,  gHalfZ), 0.075, trimMat, 6));
        group.add(createTimberSegment(THREE, apex, new THREE.Vector3(gx + endSign * 0.06, gyBase, -gHalfZ), 0.075, trimMat, 6));

        // Tiled side-eave apron (歇山侧翼小檐) bridging cleanly from gable base out to the side hip corners
        var apronPos = [
          gx,             pMidN.y,  pMidN.z,
          gx,             pMidP.y,  pMidP.z,
          pEaveN.x,       pEaveN.y, pEaveN.z,
          pEaveP.x,       pEaveP.y, pEaveP.z
        ];
        var apronUvs = [0, 0, 1.4, 0, 0, 0.85, 1.4, 0.85];
        var apronIdx = endSign > 0 ? [0, 1, 2, 1, 3, 2] : [0, 2, 1, 1, 2, 3];
        var aGeo = new THREE.BufferGeometry();
        aGeo.setAttribute('position', new THREE.Float32BufferAttribute(apronPos, 3));
        aGeo.setAttribute('uv', new THREE.Float32BufferAttribute(apronUvs, 2));
        aGeo.setIndex(apronIdx);
        aGeo.computeVertexNormals();
        var apronMesh = new THREE.Mesh(aGeo, tileMat);
        apronMesh.castShadow = true;
        apronMesh.receiveShadow = true;
        group.add(apronMesh);
      });
    } else if (opts.gableMat) {
      [-1, 1].forEach(function (endSign) {
        var gx = endSign * ridgeX;
        var gyBase = eaveY + camberFn(gx);
        var gyTop = ridgeY + ridgeBow + camberFn(gx);
        var shape = new THREE.Shape();
        shape.moveTo(-halfZ * 0.72, 0);
        shape.lineTo(halfZ * 0.72, 0);
        shape.lineTo(0, (gyTop - gyBase) * 0.90);
        shape.closePath();
        var gGeo = new THREE.ExtrudeBufferGeometry(shape, { depth: 0.14, bevelEnabled: false });
        gGeo.rotateY(Math.PI / 2);
        var gable = new THREE.Mesh(gGeo, opts.gableMat);
        gable.position.set(gx - 0.07, gyBase + 0.18, 0);
        gable.castShadow = true;
        group.add(gable);
      });
    }

    // V23: Removed straight low-poly tile-rib sticks (which stabbed 35cm out through curved eaves);
    // real 1024px Xiao-Qing-Wa PBR albedo+normal maps now render crisp curved barrel tiles cleanly!

    // Recessed Under-Soffit Timber Rafters (3 curve-hugging segments tucked strictly UNDER the roof & inside eave trim!)
    if (opts.rafterMat) {
      var rafCount = Math.max(8, Math.floor((halfX * 2) / 0.58));
      var rafGeo = new THREE.BoxBufferGeometry(0.056, 0.056, 1.0);
      var rafInst = new THREE.InstancedMesh(rafGeo, opts.rafterMat, (rafCount + 1) * 6);
      var rd = new THREE.Object3D();
      var zAxis = new THREE.Vector3(0, 0, 1);
      var rIdx = 0;
      [-1, 1].forEach(function (sideSign) {
        for (var j = 0; j <= rafCount; j++) {
          var u = (j / rafCount) * 2 - 1;
          // Stop cleanly at v=0.89 (tucked well inside the eave fascia, ZERO sticks protruding past eaves!)
          var p0 = evalRoofPoint(u, 0.08, sideSign);
          var p1 = evalRoofPoint(u, 0.35, sideSign);
          var p2 = evalRoofPoint(u, 0.62, sideSign);
          var p3 = evalRoofPoint(u, 0.89, sideSign);
          p0.y -= 0.22; p1.y -= 0.22; p2.y -= 0.22; p3.y -= 0.21;

          var segs = [[p0, p1], [p1, p2], [p2, p3]];
          for (var si = 0; si < 3; si++) {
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

  /* ==================== Authentic Sculpted 3D 「二龙戏珠」 Ornate Central Ridge (17-39-30.jpg!) ==================== */
  function buildSculptedGoldenDragon(THREE, mats, mirrorX) {
    var g = new THREE.Group();

    // Sinuous 3D S-curved dragon torso facing +X (inward toward the center sun-pearl), tail high at -X!
    var spinePts = [
      new THREE.Vector3(-1.85, 1.48, 0.00), // Swept tail plume tip
      new THREE.Vector3(-1.35, 1.12, 0.04),
      new THREE.Vector3(-1.12, 0.42, -0.03),
      new THREE.Vector3(-0.62, 0.28, 0.02),
      new THREE.Vector3(-0.18, 0.82, -0.02), // Arching mid-back crest
      new THREE.Vector3( 0.34, 0.42, 0.03),
      new THREE.Vector3( 0.80, 0.22, 0.00), // Lower belly dipping onto cloud pedestal
      new THREE.Vector3( 1.24, 0.58, 0.00),
      new THREE.Vector3( 1.50, 0.94, 0.00)  // Proud upright neck to roaring head
    ];
    var spineCurve = new THREE.CatmullRomCurve3(spinePts);

    // Tapered sculptural dragon body built from overlapping spherical/cylindrical segments along the spine
    var segs = 34;
    for (var i = 0; i < segs; i++) {
      var t0 = i / segs;
      var t1 = (i + 1) / segs;
      var p0 = spineCurve.getPoint(t0);
      var p1 = spineCurve.getPoint(t1);
      // Tail thin -> muscular waist -> proud chest -> slender neck
      var r = 0.045 + Math.sin(Math.pow(t0, 0.72) * Math.PI) * 0.115;
      if (t0 > 0.85) r = 0.095;
      var segMesh = createTimberSegment(THREE, p0, p1, r, mats.dragonGold, 8);
      g.add(segMesh);

      // Serrated golden dorsal spine fins along the upper back
      if (i > 3 && i < segs - 3 && i % 2 === 0) {
        var fin = new THREE.Mesh(new THREE.ConeBufferGeometry(0.038, 0.16, 4), mats.dragonGold);
        fin.position.copy(p0).add(new THREE.Vector3(0, r + 0.06, 0));
        fin.rotation.z = 0.32;
        g.add(fin);
      }
    }

    // Fanned 5-ray golden tail plume (凤尾龙鬃, seen clearly at left/right ends of 17-39-30.jpg!)
    var tailTip = spinePts[0];
    for (var tf = -2; tf <= 2; tf++) {
      var plume = new THREE.Mesh(new THREE.ConeBufferGeometry(0.028, 0.42 + (2 - Math.abs(tf)) * 0.08, 5), mats.dragonGold);
      plume.position.copy(tailTip).add(new THREE.Vector3(-0.14 + tf * 0.04, 0.16 + Math.abs(tf) * 0.03, 0));
      plume.rotation.z = 0.62 + tf * 0.24;
      g.add(plume);
    }

    // Roaring Dragon Head facing the center pearl (+X)
    var headPos = spinePts[spinePts.length - 1];
    var headG = new THREE.Group();
    headG.position.copy(headPos);
    var skull = new THREE.Mesh(new THREE.BoxBufferGeometry(0.38, 0.20, 0.22), mats.dragonGold);
    skull.position.set(0.14, 0.04, 0);
    headG.add(skull);
    // Open lower jaw roaring toward the pearl
    var jaw = new THREE.Mesh(new THREE.BoxBufferGeometry(0.28, 0.08, 0.16), mats.ridgeRed);
    jaw.position.set(0.18, -0.09, 0);
    jaw.rotation.z = -0.32;
    headG.add(jaw);
    // Swept-back golden antlers / horns + flowing mane
    [-1, 1].forEach(function (sz) {
      var horn = new THREE.Mesh(new THREE.ConeBufferGeometry(0.025, 0.36, 5), mats.dragonGold);
      horn.position.set(-0.08, 0.22, sz * 0.07);
      horn.rotation.z = 0.72;
      horn.rotation.x = sz * 0.18;
      headG.add(horn);

      var whisker = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.012, 0.008, 0.32, 4), mats.dragonGold);
      whisker.position.set(0.28, -0.02, sz * 0.12);
      whisker.rotation.z = -0.85;
      headG.add(whisker);
    });
    g.add(headG);

    // 4 Muscular Claws gripping blue cloud pedestals
    var legPts = [[-0.78, 0.30], [0.76, 0.24]];
    legPts.forEach(function (lp) {
      [-1, 1].forEach(function (sz) {
        var leg = createTimberSegment(
          THREE,
          new THREE.Vector3(lp[0], lp[1], sz * 0.08),
          new THREE.Vector3(lp[0] + 0.14, -0.02, sz * 0.14),
          0.048,
          mats.dragonGold,
          6
        );
        g.add(leg);
      });
      // Sculpted azure-blue & white cloud pedestal under dragon feet (青云托足)
      var cld1 = new THREE.Mesh(new THREE.SphereBufferGeometry(0.22, 10, 8), mats.cloudCyan);
      cld1.scale.set(1.5, 0.65, 1.0);
      cld1.position.set(lp[0] + 0.08, 0.04, 0);
      g.add(cld1);
      var cld2 = new THREE.Mesh(new THREE.SphereBufferGeometry(0.15, 8, 8), mats.cloudWhite);
      cld2.scale.set(1.3, 0.55, 0.9);
      cld2.position.set(lp[0] - 0.14, 0.02, 0.05);
      g.add(cld2);
    });

    if (mirrorX) g.scale.x = -1;
    return g;
  }

  function buildFlamingSunPearl(THREE, mats) {
    var g = new THREE.Group();
    // Swirling sculpted white & azure cloud throne (祥云托日, 17-39-30.jpg center!)
    var cloudSpecs = [
      [ 0.00, 0.12, 0, 0.34, mats.cloudWhite],
      [-0.42, 0.08, 0, 0.26, mats.cloudCyan],
      [ 0.42, 0.08, 0, 0.26, mats.cloudCyan],
      [-0.76, 0.02, 0, 0.20, mats.cloudWhite],
      [ 0.76, 0.02, 0, 0.20, mats.cloudWhite],
      [-0.22, 0.32, 0, 0.22, mats.cloudWhite],
      [ 0.22, 0.32, 0, 0.22, mats.cloudWhite]
    ];
    cloudSpecs.forEach(function (cs) {
      var sp = new THREE.Mesh(new THREE.SphereBufferGeometry(cs[3], 10, 8), cs[4]);
      sp.scale.set(1.35, 0.68, 0.85);
      sp.position.set(cs[0], cs[1], cs[2]);
      g.add(sp);
    });

    // Golden hollow sun-ring / flaming pearl orb
    var ring = new THREE.Mesh(new THREE.TorusBufferGeometry(0.32, 0.075, 10, 24), mats.dragonGold);
    ring.position.set(0, 0.62, 0);
    g.add(ring);
    var core = new THREE.Mesh(new THREE.SphereBufferGeometry(0.18, 12, 10), mats.shrineGlow);
    core.position.set(0, 0.62, 0);
    g.add(core);

    // 15 Radiating sculpted golden sunbeam flame spikes!
    for (var i = 0; i < 15; i++) {
      var ang = -Math.PI * 0.10 + (i / 14) * Math.PI * 1.20;
      var len = (i % 2 === 0) ? 0.56 : 0.38;
      var ray = new THREE.Mesh(new THREE.ConeBufferGeometry(0.048, len, 5), mats.dragonGold);
      var dist = 0.38 + len * 0.45;
      ray.position.set(Math.cos(ang) * dist, 0.62 + Math.sin(ang) * dist, 0);
      ray.rotation.z = ang - Math.PI * 0.5;
      g.add(ray);
    }
    return g;
  }

  function buildOrnateCentralRidge(THREE, mats, ridgeX, baseY, ridgeBow) {
    var g = new THREE.Group();
    var segs = 36;
    var wallH = 0.72;
    var wallHalfZ = 0.14;

    function ridgeCurveY(u) {
      return baseY + ridgeBow * Math.pow(Math.abs(u), 2.2);
    }

    // Concave bowed painted frieze wall (azure-blue & gold scroll panels + vermilion top/bottom borders)
    [-1, 1].forEach(function (sideSign) {
      var pos = [], uvs = [], idx = [];
      for (var i = 0; i <= segs; i++) {
        var u = (i / segs) * 2 - 1;
        var x = u * ridgeX;
        var y0 = ridgeCurveY(u);
        var y1 = y0 + wallH;
        var z = sideSign * wallHalfZ;
        pos.push(x, y0, z, x, y1, z);
        uvs.push(i / segs, 0, i / segs, 1);
      }
      for (var j = 0; j < segs; j++) {
        var a = j * 2, b = a + 1, c = a + 2, d = a + 3;
        if (sideSign > 0) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      var wall = new THREE.Mesh(geo, mats.ridgeFrieze);
      wall.castShadow = true;
      g.add(wall);
    });

    // Top & bottom continuous vermilion clay cap moldings
    [0.02, wallH + 0.04].forEach(function (yOff) {
      var pts = [];
      for (var i = 0; i <= segs; i++) {
        var u = (i / segs) * 2 - 1;
        pts.push(new THREE.Vector3(u * ridgeX, ridgeCurveY(u) + yOff, 0));
      }
      g.add(new THREE.Mesh(
        new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(pts), segs, 0.13, 8, false),
        mats.ridgeRed
      ));
    });

    // Procedural 3D fallback dragons (automatically swapped for crisp high-res photo-relief crest once loaded!)
    var procDragons = new THREE.Group();
    var pearl = buildFlamingSunPearl(THREE, mats);
    pearl.position.set(0, ridgeCurveY(0) + wallH + 0.02, 0);
    procDragons.add(pearl);

    var dLeft = buildSculptedGoldenDragon(THREE, mats, false);
    var uL = -4.9 / ridgeX;
    dLeft.position.set(-4.9, ridgeCurveY(uL) + wallH + 0.06, 0);
    dLeft.rotation.z = -0.10;
    procDragons.add(dLeft);

    var dRight = buildSculptedGoldenDragon(THREE, mats, true);
    var uR = 4.9 / ridgeX;
    dRight.position.set(4.9, ridgeCurveY(uR) + wallH + 0.06, 0);
    dRight.rotation.z = 0.10;
    procDragons.add(dRight);
    g.add(procDragons);

    // High-res Photo-Sculpted Double-Layer Curved Crest (textures/ridge_dragons.png, exact 4.76:1 aspect!)
    if (mats.ridgeDragonCrest) {
      var crestW = ridgeX * 2.16; // spans end-to-end including upturned red dragon-tail finials!
      var crestH = crestW / 4.76;
      var crestGroup = new THREE.Group();
      crestGroup.visible = !!mats._dragonCrestReady;

      // Two closely spaced normal-mapped curved relief layers (z = ±0.07) give tangible 3D thickness!
      [-0.07, 0.07].forEach(function (zOff) {
        var cGeo = new THREE.PlaneBufferGeometry(crestW, crestH, 28, 2);
        var posA = cGeo.attributes.position;
        for (var vi = 0; vi < posA.count; vi++) {
          var vx = posA.getX(vi);
          var vy = posA.getY(vi);
          // Match the subtle upward concave bow of the raised central roof cleanly
          var uNorm = Math.min(1.0, Math.abs(vx) / (crestW * 0.5));
          var bow = ridgeBow * 0.28 * Math.pow(uNorm, 2.2);
          posA.setY(vi, vy + bow);
        }
        cGeo.computeVertexNormals();
        var cMesh = new THREE.Mesh(cGeo, mats.ridgeDragonCrest);
        cMesh.position.set(0, baseY + crestH * 0.5 - 0.14, zOff);
        cMesh.castShadow = true;
        crestGroup.add(cMesh);
      });
      g.add(crestGroup);

      var activateCrest = function () {
        crestGroup.visible = true;
        procDragons.visible = false;
      };
      if (mats._dragonCrestReady) activateCrest();
      else if (mats._dragonCrestCallbacks) mats._dragonCrestCallbacks.push(activateCrest);
    }

    return g;
  }

  /* Sculpted Chiwen Dragon Finial (鸱吻 — for main wing ends & bridgehead houses) */
  function buildChiwenOrnament(THREE, tileMat, goldMat, scale) {
    var g = new THREE.Group();
    var pts = [
      new THREE.Vector3(0.0, 0.0, 0),
      new THREE.Vector3(0.10, 0.24, 0),
      new THREE.Vector3(0.22, 0.52, 0),
      new THREE.Vector3(0.06, 0.72, 0),
      new THREE.Vector3(-0.14, 0.62, 0)
    ];
    g.add(new THREE.Mesh(new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.10, 7, false), tileMat));
    var jaw = new THREE.Mesh(new THREE.BoxBufferGeometry(0.32, 0.24, 0.22), tileMat);
    jaw.position.set(0.08, 0.12, 0);
    g.add(jaw);
    if (goldMat) {
      var crest = new THREE.Mesh(new THREE.SphereBufferGeometry(0.075, 8, 8), goldMat);
      crest.position.set(0.18, 0.56, 0);
      g.add(crest);
    }
    g.scale.setScalar(scale || 1.0);
    return g;
  }

  /* Authentic Vertical Red Lantern String (红灯笼串, 4 stacked lanterns as seen on bridgehead eaves in 17-36-34.jpg!) */
  function createLanternString(THREE, mats, count, scale) {
    var g = new THREE.Group();
    var n = count || 4;
    var s = scale || 0.82;
    var totalH = n * 0.42 + 0.35;

    var cord = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.012, 0.012, totalH, 5), mats.agedWood);
    cord.position.y = -totalH * 0.5;
    g.add(cord);

    for (var i = 0; i < n; i++) {
      var ly = -0.34 - i * 0.40;
      var body = new THREE.Mesh(new THREE.SphereBufferGeometry(0.17, 10, 8), mats.lanternSilk);
      body.scale.set(1.05, 0.86, 1.05);
      body.position.y = ly;
      g.add(body);

      var capT = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.07, 0.09, 0.035, 6), mats.lanternBrass);
      capT.position.y = ly + 0.15;
      g.add(capT);
      var capB = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.09, 0.07, 0.035, 6), mats.lanternBrass);
      capB.position.y = ly - 0.15;
      g.add(capB);
    }

    var tassel = new THREE.Mesh(new THREE.ConeBufferGeometry(0.035, 0.28, 6), mats.goldTrim);
    tassel.position.y = -0.34 - (n - 1) * 0.40 - 0.30;
    tassel.rotation.x = Math.PI;
    g.add(tassel);

    g.scale.setScalar(s);
    return g;
  }

  /* Exact polygonal arch underside profile enclosing ALL 3+5 arch ribs cleanly (zero timber sticking out!) */
  function fullArchSoffitY(x) {
    var ax = Math.abs(x);
    if (ax <= 4.74) return 10.08;
    if (ax <= 9.48) return 10.08 + (8.72 - 10.08) * ((ax - 4.74) / (9.48 - 4.74));
    if (ax <= 14.65) return 8.72 + (5.34 - 8.72) * ((ax - 9.48) / (14.65 - 9.48));
    return 5.34; // Over stone abutments: drops straight down flush onto stone coping!
  }

  /* Authentic 100% Full-Coverage Exterior Cinnabar-Red Wind-Rain Arch Sheathing + Planked Arch Soffit (17-03-23.jpg & 17-34-18_2.jpg!) */
  function buildArchRedSheathing(THREE, lowerMat, upperMat, soffitMat) {
    var g = new THREE.Group();
    g.name = 'ArchRedSheathing';
    var xMin = -17.6, xMax = 17.6;
    var halfZ = 3.16;
    var topMat = upperMat || lowerMat;

    var xs = [
      -17.6, -16.2, -14.65, -13.0, -11.2, -9.48, -7.8, -6.2, -4.74, -2.4, 0.0,
       2.4, 4.74, 6.2, 7.8, 9.48, 11.2, 13.0, 14.65, 16.2, 17.6
    ];

    function makeBandMesh(sideSign, zVal, getBotY, getTopY, matUse, uvScaleY) {
      var pos = [], uvs = [], idx = [];
      for (var i = 0; i < xs.length; i++) {
        var x = xs[i];
        var u = (x - xMin) / (xMax - xMin);
        var yb = getBotY(x);
        var yt = Math.max(yb + 0.01, getTopY(x));
        pos.push(x, yb, zVal, x, yt, zVal);
        uvs.push(u * 2.8, 0, u * 2.8, (yt - yb) / uvScaleY);
      }
      for (var j = 0; j < xs.length - 1; j++) {
        var a = j * 2, b = a + 1, c = a + 2, d = a + 3;
        if (sideSign > 0) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      var m = new THREE.Mesh(geo, matUse);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }

    // Authentic Beijian Bridge two-tier exterior color split (17-34-18_2.jpg!):
    //   Upper horizontal corridor skirt (deckY - 1.32 -> deckY + 0.96): dark weathered grey-brown planks with peeling red paint
    //   Lower diagonal arch-flank spandrel (fullArchSoffitY -> deckY - 1.32): richer weathered cinnabar-red planks!
    function splitY(x) {
      return Math.max(fullArchSoffitY(x), deckY(x) - 1.32);
    }

    [-1, 1].forEach(function (sideSign) {
      var z = sideSign * halfZ;
      g.add(makeBandMesh(sideSign, z, splitY, function (x) { return deckY(x) + 0.96; }, topMat, 2.3));
      g.add(makeBandMesh(sideSign, z, fullArchSoffitY, splitY, lowerMat, 4.4));
      var mat = topMat;

      // Crisp upper sill trim & lower arch lip molding along the full span
      var topPts = [], botPts = [];
      for (var k = 0; k < xs.length; k++) {
        var xk = xs[k];
        topPts.push(new THREE.Vector3(xk, deckY(xk) + 0.97, z + sideSign * 0.04));
        botPts.push(new THREE.Vector3(xk, fullArchSoffitY(xk), z + sideSign * 0.04));
      }
      g.add(new THREE.Mesh(new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(topPts), 32, 0.058, 5, false), mat));
      g.add(new THREE.Mesh(new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(botPts), 32, 0.070, 5, false), soffitMat || mat));
    });

    // Curved dark timber planked arch-soffit ceiling (拱腹暗色木护板顶, matching 17-03-23.jpg!)
    var sofXs = [-14.65, -12.0, -9.48, -7.1, -4.74, 0.0, 4.74, 7.1, 9.48, 12.0, 14.65];
    var sPos = [], sUvs = [], sIdx = [];
    for (var si = 0; si < sofXs.length; si++) {
      var sx = sofXs[si];
      var sy = fullArchSoffitY(sx);
      var su = (sx + 14.65) / 29.30;
      sPos.push(sx, sy, -halfZ, sx, sy, halfZ);
      sUvs.push(su * 6.0, 0, su * 6.0, 1.0);
    }
    for (var sj = 0; sj < sofXs.length - 1; sj++) {
      var sa = sj * 2, sb = sa + 1, sc = sa + 2, sd = sa + 3;
      // Downward-facing underside visible from the creek & banks!
      sIdx.push(sa, sb, sc, sb, sd, sc);
    }
    var sofGeo = new THREE.BufferGeometry();
    sofGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
    sofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUvs, 2));
    sofGeo.setIndex(sIdx);
    sofGeo.computeVertexNormals();
    var sofMesh = new THREE.Mesh(sofGeo, soffitMat || mat);
    sofMesh.name = 'ArchSoffitCeiling';
    sofMesh.receiveShadow = true;
    g.add(sofMesh);

    return g;
  }

  /* ==================== Main Bridge Builder ==================== */
  function buildBeijianBridge(THREE, mats) {
    var root = new THREE.Group();
    root.name = 'BeijianBridgeRoot';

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

    var stAbut       = makeStratum('abutment',    [0, -1.6, 0], 0.00, 0.12, 'arch');
    var stNiutou     = makeStratum('niutou',      [0, -0.6, 0], 0.10, 0.20, 'arch');
    var stSan        = makeStratum('arch_san',    [0,  0.3, 0], 0.18, 0.34, 'arch');
    var stWu         = makeStratum('arch_wu',     [0, -0.45,0], 0.30, 0.46, 'arch');
    var stLock       = makeStratum('arch_lock',   [0,  0.9, 0], 0.44, 0.55, 'arch');
    var stSheathing  = makeStratum('sheathing',   [0,  1.6, 0], 0.52, 0.62, 'outer');
    var stDeck       = makeStratum('deck',        [0,  2.8, 0], 0.56, 0.68, 'outer');
    var stFrame      = makeStratum('corridor',    [0,  5.6, 0], 0.66, 0.79, 'outer');
    var stRoof       = makeStratum('roof',        [0,  9.2, 0], 0.77, 0.89, 'outer');
    var stPavilion   = makeStratum('pavilion',    [0, 12.6, 0], 0.85, 0.94, 'outer');
    var stBridgehead = makeStratum('bridgeheads', [0,  4.2, 0], 0.87, 0.97, 'outer');
    var stLanterns   = makeStratum('lanterns',    [0,  7.6, 0], 0.94, 1.00, 'lantern');

    /* ---------- 1. Massive Stepped Granite Abutments & Piers ---------- */
    [-1, 1].forEach(function (side) {
      stAbut.group.add(createBox(THREE, 4.6, 8.85, 7.8, mats.abutmentStone, side * 15.6, 1.025, 0));
      stAbut.group.add(createBox(THREE, 5.4, 3.6,  8.6, mats.abutmentStone, side * 16.0, -1.2, 0));
      stAbut.group.add(createBox(THREE, 4.9, 0.36, 8.1, mats.stepStone,     side * 15.6, 5.45, 0));
      stAbut.group.add(createBox(THREE, 7.4, 9.8,  6.2, mats.abutmentStone, side * 21.4, 3.70, 0));
      [-1, 1].forEach(function (sz) {
        var wing = createBox(THREE, 3.8, 7.6, 1.4, mats.abutmentStone, side * 17.6, 1.8, sz * 4.4);
        wing.rotation.y = side * sz * 0.28;
        stAbut.group.add(wing);
      });
    });

    /* ---------- 2. Heavy Cross-Beams / Niutou (牛头枕木 — Stations 0 & 7 of 8 Anchors) ---------- */
    var archAnchors = new Array(8);
    [-1, 1].forEach(function (side) {
      var anchorIdx = side < 0 ? 0 : 7;
      var anchorG = new THREE.Group();
      var anchorMat = mats.archLock.clone();
      anchorMat.emissive = new THREE.Color(0xe6aa48);
      anchorMat.emissiveIntensity = 0.0;

      anchorG.add(createBox(THREE, 1.12, 0.82, 7.5, anchorMat, side * ARCH_SPRING_X, 5.88, 0));
      for (var iz = -3; iz <= 3; iz++) {
        anchorG.add(createBox(THREE, 0.28, 0.32, 0.34, mats.agedWood, side * (ARCH_SPRING_X - 0.48), 5.95, iz * 0.92));
      }
      stNiutou.group.add(anchorG);
      archAnchors[anchorIdx] = { group: anchorG, mat: anchorMat, x: side * ARCH_SPRING_X, baseY: 0 };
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

      var sL = createTimberSegment(THREE, pL0, pL1, 0.175, mats.archSan, 10);
      sL.userData.archTimber = { system: 'san', ribIdx: idx, xNorm: -0.65 };
      var sM = createTimberSegment(THREE, pL1, pR1, 0.185, mats.archSan, 10);
      sM.userData.archTimber = { system: 'san', ribIdx: idx, xNorm: 0.0 };
      var sR = createTimberSegment(THREE, pR1, pR0, 0.175, mats.archSan, 10);
      sR.userData.archTimber = { system: 'san', ribIdx: idx, xNorm: 0.65 };
      stSan.group.add(sL, sM, sR);
    });

    /* ---------- 4. System 2: 五节苗 (5 Interleaved Woven Arch Ribs) ---------- */
    var wuZCrown = [-2.60, -1.30, 0.0, 1.30, 2.60];
    var wuZSpring = [-3.05, -1.52, 0.0, 1.52, 3.05];
    var wuOuterX = 9.48;
    var wuOuterY = 9.16;
    var wuInnerX = 4.74;
    var wuInnerY = 10.46;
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
        var wSeg = createTimberSegment(THREE, pts[s], pts[s + 1], 0.162, mats.archWu, 10);
        wSeg.userData.archTimber = { system: 'wu', ribIdx: idx, xNorm: (s / 4.0) * 2.0 - 1.0 };
        stWu.group.add(wSeg);
      }
    });

    /* ---------- 5. Clamp Beams, Wooden Pegs, X-Bracing, General Columns & Solidly-Grounded Piers ---------- */
    var clampNodes = [
      { x: -9.48, y: 8.86, len: 6.4 },
      { x: -6.73, y: 9.90, len: 5.9 },
      { x: -4.74, y: 10.68, len: 5.7 },
      { x:  4.74, y: 10.68, len: 5.7 },
      { x:  6.73, y: 9.90, len: 5.9 },
      { x:  9.48, y: 8.86, len: 6.4 }
    ];
    clampNodes.forEach(function (cn, cIdxNode) {
      var anchorIdx = cIdxNode + 1;
      var anchorG = new THREE.Group();
      var anchorMat = mats.archLock.clone();
      anchorMat.emissive = new THREE.Color(cIdxNode % 2 === 0 ? 0xe8b254 : 0xdc5a38);
      anchorMat.emissiveIntensity = 0.0;

      anchorG.add(createBox(THREE, 0.34, 0.28, cn.len, anchorMat, cn.x, cn.y, 0));
      anchorG.add(createBox(THREE, 0.26, 0.22, cn.len * 0.96, anchorMat, cn.x, cn.y - 0.36, 0));

      var pegGroup = new THREE.Group();
      pegGroup.userData.skipReflection = true;
      for (var pz = -2.4; pz <= 2.41; pz += 0.8) {
        var peg = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.036, 0.032, 0.82, 6), mats.pegWood);
        peg.position.set(cn.x, cn.y - 0.12, pz);
        pegGroup.add(peg);
        var cap = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.062, 0.055, 0.06, 6), mats.pegWood);
        cap.position.set(cn.x, cn.y + 0.29, pz);
        pegGroup.add(cap);
      }
      anchorG.add(pegGroup);
      stLock.group.add(anchorG);
      archAnchors[anchorIdx] = { group: anchorG, mat: anchorMat, x: cn.x, baseY: 0 };
    });

    [-1, 1].forEach(function (side) {
      stLock.group.add(createTimberSegment(THREE, new THREE.Vector3(side * 14.1, 6.25, -2.5), new THREE.Vector3(side * 9.6, 8.75, 2.5), 0.105, mats.archLock, 8));
      stLock.group.add(createTimberSegment(THREE, new THREE.Vector3(side * 14.1, 6.25,  2.5), new THREE.Vector3(side * 9.6, 8.75,-2.5), 0.105, mats.archLock, 8));
      stLock.group.add(createTimberSegment(THREE, new THREE.Vector3(side * 9.3,  8.92, -2.2), new THREE.Vector3(side * 4.9, 10.55, 2.2), 0.10, mats.archLock, 8));
      stLock.group.add(createTimberSegment(THREE, new THREE.Vector3(side * 9.3,  8.92,  2.2), new THREE.Vector3(side * 4.9, 10.55,-2.2), 0.10, mats.archLock, 8));

      // 4 General Columns (将军柱) in raw cedar
      var gx = side * 14.22;
      var dy = deckY(gx);
      [-1.95, 1.95].forEach(function (gz) {
        var h = dy - 5.95;
        var col = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.18, 0.20, h, 12), mats.rawCedar);
        col.position.set(gx, 5.95 + h * 0.5, gz);
        col.castShadow = true; col.receiveShadow = true;
        stLock.group.add(col);
      });
      stLock.group.add(createBox(THREE, 0.22, 0.26, 4.4, mats.agedWood, gx, 8.4, 0));
      stLock.group.add(createBox(THREE, 0.24, 0.28, 4.8, mats.agedWood, gx, dy - 0.35, 0));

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
            stLock.group.add(createBox(THREE, 0.18, sh, 0.18, mats.agedWood, sx, sp.yBot + sh * 0.5, sz));
          });
          stLock.group.add(createBox(THREE, 0.22, 0.22, 4.9, mats.agedWood, sx, sTop - 0.12, 0));
        }
      });

      // Fixed outer bay piers: x = ±16.59 anchored cleanly onto main pier coping (y = 5.50), zero floating!
      [16.59, 18.96, 21.33, 23.70].forEach(function (bx) {
        var sx = side * bx;
        var sTop = deckY(sx) - 0.16;
        var sBot = (bx < 17.5) ? 5.50 : 8.45;
        var sh = sTop - sBot;
        [-2.25, 0, 2.25].forEach(function (sz) {
          stLock.group.add(createBox(THREE, 0.22, sh, 0.22, mats.agedWood, sx, sBot + sh * 0.5, sz));
        });
        if (bx < 17.5) {
          stLock.group.add(createBox(THREE, 0.26, 0.24, 4.9, mats.agedWood, sx, 5.62, 0));
        }
      });
    });

    /* ---------- 5B. Iconic Exterior Weathered Cinnabar-Red Wind-Rain Arch Sheathing (17-34-18.jpg!) ---------- */
    stSheathing.group.add(buildArchRedSheathing(THREE, mats.redSheathing, mats.upperSheathing, mats.archSoffit || mats.agedWood));

    /* ---------- 6. Arched Bridge Deck & Weathered Timber Planking ---------- */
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
      beam.castShadow = true; beam.receiveShadow = true;
      stDeck.group.add(beam);
    });

    for (var b = 0; b < 20; b++) {
      var x0 = -HALF_CORRIDOR + b * BAY;
      var x1 = x0 + BAY;
      var xm = (x0 + x1) * 0.5;
      var y0 = deckY(x0), y1 = deckY(x1), ym = deckY(xm);
      var slopeAng = Math.atan2(y1 - y0, BAY);

      var slab = new THREE.Mesh(new THREE.BoxBufferGeometry(BAY + 0.03, 0.16, 5.56), mats.deckPlank);
      slab.position.set(xm, ym - 0.08, 0);
      slab.rotation.z = slopeAng;
      slab.castShadow = true; slab.receiveShadow = true;
      stDeck.group.add(slab);

      var joist = new THREE.Mesh(new THREE.BoxBufferGeometry(0.18, 0.20, 5.96), mats.agedWood);
      joist.position.set(x0, y0 - 0.24, 0);
      joist.castShadow = true;
      stDeck.group.add(joist);
    }

    [-1, 1].forEach(function (side) {
      var lx = side * 24.65;
      var ly = deckY(side * 23.70);
      stDeck.group.add(createBox(THREE, 2.0, 0.22, 5.8, mats.stepStone, lx, ly - 0.11, 0));
    });

    /* ---------- 7. Authentic Raw-Cedar 20-Bay Corridor, Drum Stone Plinths, 3-Bay Shrine & Red Silk Festoons ---------- */
    // V23: Mathematically cleared purlin heights (every purlin sits >= 20cm cleanly BELOW the curved tile surface!)
    var purlinZs = [0, -0.675, 0.675, -1.35, 1.35, -2.025, 2.025, -2.70, 2.70];
    var purlinHs = [4.44, 3.87, 3.87, 3.38, 3.38, 3.02, 3.02, 2.74, 2.74];

    // Sculpted Drum-Shaped Granite Plinths (鼓形青石柱础, 17-37-09.jpg!)
    var drumProfile = [
      new THREE.Vector2(0.01, 0.00),
      new THREE.Vector2(0.24, 0.00),
      new THREE.Vector2(0.27, 0.09),
      new THREE.Vector2(0.26, 0.18),
      new THREE.Vector2(0.19, 0.25),
      new THREE.Vector2(0.01, 0.25)
    ];
    var plinthGeo = new THREE.LatheBufferGeometry(drumProfile, 14);
    var colGeo = new THREE.CylinderBufferGeometry(0.122, 0.138, 1.0, 10);

    var colInst = new THREE.InstancedMesh(colGeo, mats.rawCedar, FRAMES * 4);
    var plinthInst = new THREE.InstancedMesh(plinthGeo, mats.stepStone, FRAMES * 4);
    colInst.castShadow = true; colInst.receiveShadow = true;
    plinthInst.receiveShadow = true;

    var cDummy = new THREE.Object3D();
    var cIdx = 0;
    var silkSwags = [];
    var colMeta = [];

    for (var f = 0; f < FRAMES; f++) {
      var fx = -HALF_CORRIDOR + f * BAY;
      var fy = deckY(fx);
      var isCentralRaised = (f >= 7 && f <= 13);
      var chordSlot = Math.min(7, Math.floor((f / FRAMES) * 8));

      // V23: Inner columns stop cleanly at y = 3.36m directly under the z=±1.35 purlins (ZERO columns poking through mainRoof!)
      var colSpecs = [
        { z: -2.45, h: 2.66 },
        { z:  2.45, h: 2.66 },
        { z: -1.35, h: 3.36 },
        { z:  1.35, h: 3.36 }
      ];
      colSpecs.forEach(function (cs) {
        cDummy.position.set(fx, fy, cs.z);
        cDummy.scale.set(1, 1, 1);
        cDummy.rotation.set(0, 0, 0);
        cDummy.updateMatrix();
        plinthInst.setMatrixAt(cIdx, cDummy.matrix);

        var colH = cs.h - 0.22;
        var baseY = fy + 0.22 + colH * 0.5;
        cDummy.position.set(fx, baseY, cs.z);
        cDummy.scale.set(1, colH, 1);
        cDummy.updateMatrix();
        colInst.setMatrixAt(cIdx, cDummy.matrix);
        colMeta.push({ x: fx, baseY: baseY, z: cs.z, h: colH, chordSlot: chordSlot, frameIdx: f });
        cIdx++;
      });

      // V23: Flush-fitted Chuan-Fang Tie Beams, Collar Beams & Guazhu King Posts (all >= 27cm cleanly below roof tiles!)
      stFrame.group.add(createBox(THREE, 0.15, 0.20, 5.04, mats.rawCedar, fx, fy + 2.56, 0));
      stFrame.group.add(createBox(THREE, 0.14, 0.18, 2.74, mats.rawCedar, fx, fy + 3.16, 0));

      [-2.025, 2.025].forEach(function (gz) {
        stFrame.group.add(createBox(THREE, 0.11, 0.34, 0.11, mats.rawCedar, fx, fy + 2.84, gz, true));
      });
      [-0.675, 0.675].forEach(function (gz) {
        stFrame.group.add(createBox(THREE, 0.11, 0.60, 0.11, mats.rawCedar, fx, fy + 3.55, gz, true));
      });
      stFrame.group.add(createBox(THREE, 0.13, 1.16, 0.13, mats.rawCedar, fx, fy + 3.84, 0, true));

      // Iconic Festive Draped Crimson Silk Festoons (廊内红绸幔, 17-36-12.jpg & 17-04-15.jpg!)
      if (f >= 3 && f <= 17 && f % 2 === 1) {
        var swagPts = [
          new THREE.Vector3(fx, fy + 2.52, -1.35),
          new THREE.Vector3(fx, fy + 2.18, -0.68),
          new THREE.Vector3(fx, fy + 2.06,  0.00),
          new THREE.Vector3(fx, fy + 2.18,  0.68),
          new THREE.Vector3(fx, fy + 2.52,  1.35)
        ];
        var swag = new THREE.Mesh(
          new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(swagPts), 16, 0.052, 6, false),
          mats.silkRed
        );
        swag.userData.skipReflection = true;
        swag.userData.baseY = 0;
        swag.userData.phase = f * 0.75;
        stFrame.group.add(swag);
        silkSwags.push(swag);

        // Vertical crimson silk ribbons knotted on central corridor columns
        if (f >= 6 && f <= 14) {
          [-1.35, 1.35].forEach(function (rz) {
            var drop = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.036, 0.048, 1.48, 6), mats.silkRed);
            drop.position.set(fx, fy + 1.76, rz * 0.94);
            drop.userData.skipReflection = true;
            stFrame.group.add(drop);
          });
        }
      }
    }
    colInst.instanceMatrix.needsUpdate = true;
    plinthInst.instanceMatrix.needsUpdate = true;
    stFrame.group.add(colInst);
    stFrame.group.add(plinthInst);

    // 9 Continuous Raw-Cedar Purlins (九檩)
    purlinZs.forEach(function (pz, pi) {
      var ph = purlinHs[pi];
      var pts = [];
      for (var i = 0; i <= 20; i++) {
        var x = -HALF_CORRIDOR + 0.12 + ((HALF_CORRIDOR * 2 - 0.24) * i) / 20;
        pts.push(new THREE.Vector3(x, deckY(x) + ph, pz));
      }
      stFrame.group.add(new THREE.Mesh(
        new THREE.TubeBufferGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.072, 6, false),
        mats.agedWood
      ));
    });

    // Corridor Eave Lintels, Natural Timber Wainscot Half-Walls, Side Benches & Central Shrine Outer Wall (17-34-18.jpg!)
    [-1, 1].forEach(function (sz) {
      for (var bay = 0; bay < 20; bay++) {
        var x0 = -HALF_CORRIDOR + bay * BAY;
        var x1 = x0 + BAY;
        var xm = (x0 + x1) * 0.5;
        var ym = deckY(xm);
        var ang = Math.atan2(deckY(x1) - deckY(x0), BAY);

        // Weathered natural cedar upper eave lintel (17-34-18.jpg!)
        var frieze = createBox(THREE, BAY + 0.02, 0.26, 0.14, mats.rawCedar, xm, ym + 2.52, sz * 2.48);
        frieze.rotation.z = ang;
        stFrame.group.add(frieze);

        // Interior weathered raw-cedar wainscot half-wall (17-36-12.jpg!)
        var wainscot = createBox(THREE, BAY + 0.02, 0.96, 0.09, mats.rawWall, xm, ym + 0.44, sz * 2.54);
        wainscot.rotation.z = ang;
        stFrame.group.add(wainscot);

        var rail = createBox(THREE, BAY + 0.04, 0.09, 0.18, mats.rawCedar, xm, ym + 0.94, sz * 2.48);
        rail.rotation.z = ang;
        stFrame.group.add(rail);

        // Real Beijian Bridge (17-34-18_2.jpg): solid weathered timber boards enclose the 3 central bays on the FRONT (+z) side behind the shrine!
        var isShrineBay = (bay >= 8 && bay <= 11);
        if (sz > 0 && isShrineBay) {
          var backEncl = createBox(THREE, BAY + 0.03, 1.56, 0.10, mats.rawWall, xm, ym + 1.72, sz * 2.56);
          backEncl.rotation.z = ang;
          stFrame.group.add(backEncl);
        }

        // Rustic weathered cedar sitting bench along the open viewing bays (17-04-15.jpg!)
        if (!(sz > 0 && isShrineBay) && bay >= 2 && bay <= 17) {
          var seat = createBox(THREE, BAY - 0.10, 0.08, 0.42, mats.rawCedar, xm, ym + 0.46, sz * 2.02, true);
          seat.rotation.z = ang;
          stFrame.group.add(seat);
        }
      }
    });

    /* ---------- Authentic 3-Bay Central Shrine on FRONT (+z) Side Facing Inward (-z) into Corridor! ---------- */
    var shrineG = new THREE.Group();
    shrineG.userData.skipReflection = true;
    shrineG.position.set(0, deckY(0), 1.78);   // Front (+z) downstream side (matches 17-34-18_2.jpg & 17-36-12_2.jpg!)
    shrineG.rotation.y = Math.PI;              // Faces inward (-z) toward the central corridor walkway!

    var shrineW = BAY * 3.0; // Spans 3 full bays (7.11m, exact match to 17-36-12.jpg & 17-35-52.jpg!)
    // Lower aged lime-white vertical wainscot wall (素白护墙裙板)
    shrineG.add(createBox(THREE, shrineW, 1.12, 0.16, mats.shrineWhite, 0, 0.56, 0.42));
    // Upper deep burgundy-maroon carved timber frame & 3 recessed altar bays with carved lattice doors!
    shrineG.add(createBox(THREE, shrineW, 0.16, 0.24, mats.shrineMaroon, 0, 1.18, 0.42)); // altar sill ledge
    shrineG.add(createBox(THREE, shrineW, 0.18, 0.22, mats.shrineMaroon, 0, 2.38, 0.42)); // upper lintel
    shrineG.add(createBox(THREE, shrineW, 2.35, 0.12, mats.agedWood,     0, 1.20, -0.45)); // dark back wall

    // 4 burgundy-maroon shrine front columns dividing the 3 bays
    [-shrineW * 0.5, -BAY * 0.5, BAY * 0.5, shrineW * 0.5].forEach(function (sx) {
      var scol = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.135, 0.145, 2.52, 10), mats.shrineMaroon);
      scol.position.set(sx, 1.26, 0.44);
      shrineG.add(scol);
    });

    // 3 Recessed Altar Bays with Maroon Lattice Side Panels & Warm Sanctum Glow
    [-BAY, 0, BAY].forEach(function (bx) {
      // Flanking carved lattice shutters
      [-0.78, 0.78].forEach(function (ox) {
        shrineG.add(createBox(THREE, 0.58, 1.12, 0.06, mats.shrineLattice, bx + ox, 1.78, 0.42, true));
      });
      // Warm interior offering shelf & incense burner
      shrineG.add(createBox(THREE, 1.4, 0.85, 0.10, mats.shrineGlow, bx, 1.68, -0.32, true));
      var censer = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.11, 0.09, 0.14, 8), mats.goldTrim);
      censer.position.set(bx, 1.32, 0.24);
      shrineG.add(censer);
    });

    // Authentic Weathered Mineral-Green & Gold Tilted Plaques directly above the 3 shrine bays (17-36-12.jpg & 17-35-52.jpg!)
    var shrinePlaques = [
      { x:  BAY, w: 1.72, h: 0.62, text: '氣洽太初', sub: '泗溪' },
      { x:  0.0, w: 1.88, h: 0.66, text: '北 澗 橋', sub: '康熙甲寅' },
      { x: -BAY, w: 1.72, h: 0.62, text: '威肅就坤', sub: '泰顺' }
    ];
    shrinePlaques.forEach(function (pd) {
      var pTex = global.ShowcaseMaterials.createPlaqueTexture(THREE, pd.text, pd.sub);
      var pMat = new THREE.MeshStandardMaterial({
        map: pTex, roughness: 0.52, metalness: 0.18,
        emissive: new THREE.Color(0x1a2410), emissiveIntensity: 0.05
      });
      var board = new THREE.Mesh(new THREE.BoxBufferGeometry(pd.w, pd.h, 0.08), [
        mats.agedWood, mats.agedWood, mats.agedWood, mats.agedWood, pMat, mats.agedWood
      ]);
      board.position.set(pd.x, 2.74, 0.58);
      board.rotation.x = 0.24; // Tilted downward cleanly toward pedestrians, exact match to photos!
      shrineG.add(board);
    });
    stFrame.group.add(shrineG);

    // Forward-facing Overhead Corridor Beam Plaques spanning the main walkway (visible ahead when entering from either side!)
    var corridorPlaques = [
      { x:  11.85, text: '虹飞百尺', sub: '泗溪' },
      { x: -11.85, text: '双溪锁翠', sub: '泰顺' }
    ];
    corridorPlaques.forEach(function (cp) {
      var cpTex = global.ShowcaseMaterials.createPlaqueTexture(THREE, cp.text, cp.sub);
      var cpMat = new THREE.MeshStandardMaterial({
        map: cpTex, roughness: 0.50, metalness: 0.18,
        emissive: new THREE.Color(0x1a2410), emissiveIntensity: 0.05
      });
      var board = new THREE.Mesh(new THREE.BoxBufferGeometry(0.08, 0.58, 1.82), [
        cpMat, cpMat, mats.agedWood, mats.agedWood, mats.agedWood, mats.agedWood
      ]);
      board.position.set(cp.x, deckY(cp.x) + 2.42, 0.0);
      board.userData.skipReflection = true;
      stFrame.group.add(board);
    });

    /* ---------- 8. Sweeping Arched Main Corridor Roof (主廊屋青苔小青瓦大顶 + 白色正脊) ---------- */
    var mainRoof = createChineseRoofSlope(THREE, {
      halfX: HALF_ROOF,
      ridgeX: HALF_ROOF - 0.85,
      halfZ: 3.42,
      ridgeY: 4.72,
      eaveY: 2.82,
      sag: 0.34,
      cornerLift: 0.72,
      eaveFlare: 0.34,
      segX: 46,
      segZ: 12,
      camberFn: deckY,
      mat: mats.roofTile,
      soffitMat: mats.rawCedar,
      ridgeMat: mats.ridgeTile,
      whiteMat: mats.ridgeWhite,
      goldMat: mats.dragonGold,
      gableMat: mats.rawWall,
      rafterMat: mats.agedWood,
      addTileRibs: true,
      ribSpacing: 0.62,
      ridgeGapHalfX: 5.45,
      ridgeRadius: 0.15,
      hipRadius: 0.085,
      chiwen: true,
      chiwenScale: 1.05
    });
    stRoof.group.add(mainRoof);

    /* ---------- 9. Authentic Raised Central Double-Eave Roof, Weathered-Red Clerestory & 「二龙戏珠」 ---------- */
    var pavBaseY = deckY(0); // 11.22
    var raisedHalfX = 8.45;
    var raisedRidgeX = 7.45;
    var raisedRidgeY = pavBaseY + 6.32;
    var raisedRidgeBow = 0.62;

    // Helper matching exact mainRoof curved tile height so clerestory bottom hugs the lower roof with ZERO poke-through!
    function evalMainRoofSurfaceY(x, z) {
      var v = Math.min(1.0, Math.abs(z) / 3.42);
      var baseSlope = 4.72 * (1.0 - v) + 2.82 * v;
      var concave = -Math.sin(v * Math.PI) * 0.34;
      var eaveKick = Math.pow(v, 3.4) * (0.72 * 0.22);
      return deckY(x) + baseSlope + concave + eaveKick;
    }

    // Authentic Vertical Weathered-Red Plank Clerestory Pedestal (重檐腰墙 / 平座板壁, exact match to real Beijian photo!)
    // Bottom edge hugs the exact curved main roof slope; top tucks strictly inside the upper roof underside!
    (function buildDoubleEaveClerestory() {
      var clG = new THREE.Group();
      clG.name = 'DoubleEaveClerestory';
      var clHX = 5.55;
      var clHZ = 1.66;
      var clTopY = pavBaseY + 4.84; // 16.06m — tucked cleanly inside BOTH Blender GLB & procedural upper roof!
      var plankMat = mats.redSheathing || mats.upperSheathing;

      // 1) Front (+z) & Back (-z) vertical plank walls following mainRoof camber along X
      [-1, 1].forEach(function (sz) {
        var zVal = sz * clHZ;
        var segs = 14;
        var pos = [], uvs = [], idx = [];
        for (var i = 0; i <= segs; i++) {
          var t = i / segs;
          var x = -clHX + t * (clHX * 2);
          var yBot = evalMainRoofSurfaceY(x, zVal) - 0.08;
          pos.push(x, yBot, zVal, x, clTopY, zVal);
          uvs.push(t * 2.2, 0, t * 2.2, (clTopY - yBot) / 2.6);
        }
        for (var j = 0; j < segs; j++) {
          var a = j * 2, b = a + 1, c = a + 2, d = a + 3;
          if (sz > 0) idx.push(a, c, b, b, c, d);
          else idx.push(a, b, c, b, d, c);
        }
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        var wall = new THREE.Mesh(geo, plankMat);
        wall.castShadow = true;
        wall.receiveShadow = true;
        clG.add(wall);

        // Dark weathered timber upper frieze beam (上檐额枋) & carved under-eave bracket blocks (斗栱短木)
        clG.add(createBox(THREE, clHX * 2 + 0.14, 0.16, 0.14, mats.agedWood, 0, clTopY - 0.16, zVal + sz * 0.05));
        for (var bi = -5; bi <= 5; bi++) {
          clG.add(createBox(THREE, 0.14, 0.22, 0.24, mats.agedWood, bi * 1.02, clTopY - 0.28, zVal + sz * 0.08, true));
        }
      });

      // 2) Left (-x) & Right (+x) saddle-cut end walls hugging mainRoof's Z slope (ZERO overhang or pierce!)
      [-1, 1].forEach(function (sx) {
        var xVal = sx * clHX;
        var segsZ = 10;
        var pos = [], uvs = [], idx = [];
        for (var i = 0; i <= segsZ; i++) {
          var t = i / segsZ;
          var z = -clHZ + t * (clHZ * 2);
          var yBot = evalMainRoofSurfaceY(xVal, z) - 0.08;
          pos.push(xVal, yBot, z, xVal, clTopY, z);
          uvs.push(t * 0.8, 0, t * 0.8, (clTopY - yBot) / 2.6);
        }
        for (var j = 0; j < segsZ; j++) {
          var a = j * 2, b = a + 1, c = a + 2, d = a + 3;
          if (sx > 0) idx.push(a, b, c, b, d, c);
          else idx.push(a, c, b, b, c, d);
        }
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        var endW = new THREE.Mesh(geo, plankMat);
        endW.castShadow = true;
        endW.receiveShadow = true;
        clG.add(endW);
      });

      stPavilion.group.add(clG);
    })();

    // Sweeping Concave Raised Double-Eave Xieshan Roof (recessed Xieshan gables + clean soffit, ZERO poking sticks!)
    var raisedRoof = createChineseRoofSlope(THREE, {
      halfX: raisedHalfX,
      ridgeX: raisedRidgeX,
      halfZ: 3.55,
      ridgeY: raisedRidgeY,
      eaveY: pavBaseY + 4.38,
      sag: 0.36,
      cornerLift: 0.92,
      eaveFlare: 0.42,
      ridgeBow: raisedRidgeBow,
      segX: 28,
      segZ: 10,
      mat: mats.roofTileSmall,
      soffitMat: mats.agedWood,
      ridgeMat: mats.ridgeTile,
      hipMat: mats.ridgeRed,
      goldMat: mats.dragonGold,
      cloudMat: mats.cloudWhite,
      cornerFinialGold: true,
      xieshanGable: true,
      gableMat: mats.agedWood,
      rafterMat: null,
      ridgeRadius: 0.12,
      hipRadius: 0.11,
      chiwen: false
    });
    // Wrap procedural raised roof & ridge so Blender GLB (../blender/beijian_upper_roof_layer.glb) can cleanly replace them once loaded!
    var procUpperRoofGroup = new THREE.Group();
    procUpperRoofGroup.name = 'ProceduralUpperRoofFallback';
    procUpperRoofGroup.add(raisedRoof);

    var ornateRidge = buildOrnateCentralRidge(THREE, mats, raisedRidgeX, raisedRidgeY + 0.10, raisedRidgeBow);
    procUpperRoofGroup.add(ornateRidge);
    stPavilion.group.add(procUpperRoofGroup);

    /* ---------- 9B. Blender Custom 3D Bridge Auto-Loader (Full Bridge Primary + Upper Roof Fallback!) ---------- */
    var glbFullHolder = new THREE.Group();
    glbFullHolder.name = 'BlenderFullBridgeHolder';
    glbFullHolder.visible = false;
    root.add(glbFullHolder);

    var glbRoofHolder = new THREE.Group();
    glbRoofHolder.name = 'BlenderUpperRoofHolder';
    glbRoofHolder.visible = false;
    stPavilion.group.add(glbRoofHolder);

    // Strata replaced when the full Blender bridge (../blender/beijian_bridge_full_opt.glb) is active
    var FULL_GLB_REPLACED_STRATA = {
      abutment: true, niutou: true, arch_san: true, arch_wu: true, arch_lock: true,
      sheathing: true, deck: true, corridor: true, roof: true, pavilion: true
    };

    var blenderRoofState = {
      fullUrl: '../blender/beijian_bridge_full_opt.glb',
      roofUrl: '../blender/beijian_upper_roof_layer.glb',
      url: '../blender/beijian_bridge_full_opt.glb',
      mode: 'none',       // 'full' | 'roof' | 'none'
      loaded: false,
      failed: false,
      errorMsg: '',
      useBlender: true,
      nativeMetric: true, // True when full GLB is already in 1:1 meters with Y=0 water level!
      baseScale: 1.0,
      baseRotY: 0.0,
      targetSpanX: 52.20,
      targetSeatY: pavBaseY + 4.24,
      scaleMul: 1.0,
      offsetY: 0.0,
      offsetZ: 0.0,
      extraRotYDeg: 0,
      showBridgeheads: true,
      rawDimsText: '',
      modelRoot: null,
      statusListeners: []
    };

    function harmonizeBlenderMaterials(model, snowThresh) {
      var seenMats = [];
      model.traverse(function (node) {
        if (node.isMesh) {
          node.castShadow = true;
          node.receiveShadow = true;
          var mArr = Array.isArray(node.material) ? node.material : [node.material];
          for (var mi = 0; mi < mArr.length; mi++) {
            var mm = mArr[mi];
            if (!mm || seenMats.indexOf(mm) !== -1) continue;
            seenMats.push(mm);
            if (mm.isMeshStandardMaterial) {
              // Anti-overexposure: restrain IBL sky glare & plastic sheen on Blender stone/wood/tiles!
              mm.envMapIntensity = 0.42;
              if (!mm.roughnessMap && mm.roughness < 0.42) mm.roughness = 0.54;
              if (mm.roughnessMap && mm.roughness < 0.72) mm.roughness = 0.85;
              if (mm.metalness > 0.65 && !mm.metalnessMap) mm.metalness = 0.25;
              if (mm.emissiveIntensity !== undefined && mm.emissiveIntensity > 0.6) {
                mm.emissiveIntensity = 0.45;
              }
              if (!mm.transparent && mats.applySnowCover) {
                mats.applySnowCover(mm, snowThresh || 0.48, 0.85, 0.22);
              }
              mm.needsUpdate = true;
            }
          }
        }
      });
    }

    function applyBlenderRoofTransform() {
      if (!blenderRoofState.loaded || !blenderRoofState.modelRoot) return;
      var st = blenderRoofState;
      var m = st.modelRoot;
      var effScale = st.baseScale * st.scaleMul;
      var totalRotY = st.baseRotY + (st.extraRotYDeg * Math.PI / 180.0);

      m.position.set(0, 0, 0);
      m.rotation.set(0, totalRotY, 0);
      m.scale.setScalar(effScale);
      m.updateMatrixWorld(true);

      var box = new THREE.Box3().setFromObject(m);
      var ctr = new THREE.Vector3();
      box.getCenter(ctr);

      if (st.mode === 'full') {
        if (st.nativeMetric) {
          // 1:1 metric full bridge built with water at Y=0: preserve exact waterline Y=0, center X/Z gently!
          var shiftX = Math.abs(ctr.x) > 0.35 ? -ctr.x : 0.0;
          var shiftZ = Math.abs(ctr.z) > 0.35 ? -ctr.z : 0.0;
          m.position.set(shiftX, st.offsetY, shiftZ + st.offsetZ);
        } else {
          // Non-metric export fallback: center X/Z and seat abutment bottoms cleanly below water at y = -2.2m
          m.position.set(-ctr.x, (-2.2 - box.min.y) + st.offsetY, -ctr.z + st.offsetZ);
        }
        m.updateMatrixWorld(true);
        glbRoofHolder.visible = false;
      } else if (st.mode === 'roof') {
        m.position.set(
          -ctr.x,
          (st.targetSeatY - box.min.y) + st.offsetY,
          -ctr.z + st.offsetZ
        );
        m.updateMatrixWorld(true);
        glbFullHolder.visible = false;
        glbRoofHolder.visible = !!st.useBlender;
        procUpperRoofGroup.visible = !st.useBlender;
      }
    }

    function notifyBlenderRoofStatus() {
      var snap = {
        mode: blenderRoofState.mode,
        loaded: blenderRoofState.loaded,
        failed: blenderRoofState.failed,
        errorMsg: blenderRoofState.errorMsg,
        useBlender: blenderRoofState.useBlender,
        scaleMul: blenderRoofState.scaleMul,
        offsetY: blenderRoofState.offsetY,
        offsetZ: blenderRoofState.offsetZ,
        extraRotYDeg: blenderRoofState.extraRotYDeg,
        showBridgeheads: blenderRoofState.showBridgeheads,
        rawDimsText: blenderRoofState.rawDimsText,
        url: blenderRoofState.url
      };
      for (var i = 0; i < blenderRoofState.statusListeners.length; i++) {
        try { blenderRoofState.statusListeners[i](snap); } catch (e) {}
      }
    }

    function loadUpperRoofFallback() {
      blenderRoofState.url = blenderRoofState.roofUrl;
      blenderRoofState.targetSpanX = 17.80;
      blenderRoofState.scaleMul = 0.83;
      blenderRoofState.offsetY = -0.04;
      blenderRoofState.offsetZ = -0.05;
      global.ShowcaseGLBLoader.load(
        THREE,
        blenderRoofState.roofUrl,
        function (result) {
          var model = result.scene;
          model.name = 'BeijianBlenderUpperRoof';
          model.updateMatrixWorld(true);
          var rawBox = new THREE.Box3().setFromObject(model);
          var rawSize = new THREE.Vector3();
          rawBox.getSize(rawSize);
          if (rawSize.z > rawSize.x * 1.12) blenderRoofState.baseRotY = Math.PI * 0.5;
          var longestHoriz = Math.max(0.001, rawSize.x, rawSize.z);
          blenderRoofState.baseScale = blenderRoofState.targetSpanX / longestHoriz;
          harmonizeBlenderMaterials(model, 0.46);
          glbRoofHolder.add(model);
          blenderRoofState.mode = 'roof';
          blenderRoofState.modelRoot = model;
          blenderRoofState.loaded = true;
          blenderRoofState.failed = false;
          applyBlenderRoofTransform();
          notifyBlenderRoofStatus();
        },
        function (err) {
          blenderRoofState.mode = 'none';
          blenderRoofState.loaded = false;
          blenderRoofState.failed = true;
          blenderRoofState.errorMsg = (err && err.message) ? err.message : '加载失败';
          glbFullHolder.visible = false;
          glbRoofHolder.visible = false;
          procUpperRoofGroup.visible = true;
          notifyBlenderRoofStatus();
        }
      );
    }

    if (global.ShowcaseGLBLoader && typeof global.ShowcaseGLBLoader.load === 'function') {
      global.ShowcaseGLBLoader.load(
        THREE,
        blenderRoofState.fullUrl,
        function (result) {
          var model = result.scene;
          model.name = 'BeijianBlenderFullBridge';
          model.updateMatrixWorld(true);
          var rawBox = new THREE.Box3().setFromObject(model);
          var rawSize = new THREE.Vector3();
          rawBox.getSize(rawSize);

          // Auto-align bridge main span along X-axis if exported along Z
          if (rawSize.z > rawSize.x * 1.15) {
            blenderRoofState.baseRotY = Math.PI * 0.5;
          }
          var longestHoriz = Math.max(0.001, rawSize.x, rawSize.z);
          // Detect 1:1 metric scale (~40..66m total length) with water around Y=0!
          if (longestHoriz >= 38.0 && longestHoriz <= 66.0 && rawBox.min.y < 1.2 && rawBox.max.y > 10.0) {
            blenderRoofState.nativeMetric = true;
            blenderRoofState.baseScale = 1.0;
          } else {
            blenderRoofState.nativeMetric = false;
            blenderRoofState.baseScale = 52.20 / longestHoriz;
          }

          harmonizeBlenderMaterials(model, 0.50);
          glbFullHolder.add(model);
          blenderRoofState.mode = 'full';
          blenderRoofState.modelRoot = model;
          blenderRoofState.loaded = true;
          blenderRoofState.failed = false;
          blenderRoofState.errorMsg = '';
          blenderRoofState.scaleMul = 1.0;
          blenderRoofState.offsetY = 0.0;
          blenderRoofState.offsetZ = 0.0;
          var dimX = (rawSize.z > rawSize.x * 1.15 ? rawSize.z : rawSize.x) * blenderRoofState.baseScale;
          var dimZ = (rawSize.z > rawSize.x * 1.15 ? rawSize.x : rawSize.z) * blenderRoofState.baseScale;
          var dimY = rawSize.y * blenderRoofState.baseScale;
          blenderRoofState.rawDimsText = dimX.toFixed(1) + '×' + dimY.toFixed(1) + '×' + dimZ.toFixed(1) + 'm';
          console.info('[BeijianGLB] Full Blender bridge loaded!', blenderRoofState.rawDimsText, 'minY=', rawBox.min.y.toFixed(2), 'maxY=', rawBox.max.y.toFixed(2), result.stats);
          applyBlenderRoofTransform();
          notifyBlenderRoofStatus();
        },
        function (err) {
          var msg = (err && err.message) ? err.message : '未知解析错误';
          console.error('[BeijianGLB] Failed to load full bridge:', blenderRoofState.fullUrl, err);
          if (err && err.httpStatus === 404) {
            // Only silently fall back to upper-roof GLB when full bridge file truly does not exist!
            loadUpperRoofFallback();
          } else {
            // File EXISTS (HTTP 200) but failed to parse/decode -> surface exact error visibly!
            blenderRoofState.mode = 'none';
            blenderRoofState.loaded = false;
            blenderRoofState.failed = true;
            blenderRoofState.errorMsg = msg;
            glbFullHolder.visible = false;
            glbRoofHolder.visible = false;
            procUpperRoofGroup.visible = true;
            notifyBlenderRoofStatus();
          }
        }
      );
    }

    /* ---------- 10. Authentic Ground-Aligned Bridgehead Houses (Matches Real East/West Terrace Heights 9.15m / 8.35m!) ---------- */
    // East bank plaza sits at y = 9.15m (house floor 10.05m -> realistic 0.90m low mossy stone footing, 17-36-34_2.jpg!)
    // West bank plaza sits at y = 8.35m (house floor 9.40m -> realistic 1.05m low stone footing + riverfront stilt balcony, 17-03-23.jpg!)
    var bhConfigs = [
      { sx:  1, sz:  1, name: 'SE', floorY: 10.05, plazaY: 9.15, xPos: 21.4, zPos: 5.55 },
      { sx:  1, sz: -1, name: 'NE', floorY: 10.05, plazaY: 9.15, xPos: 21.4, zPos: -5.55 },
      { sx: -1, sz:  1, name: 'SW', floorY:  9.40, plazaY: 8.35, xPos: -21.2, zPos: 5.45, hasStiltBalcony: true },
      { sx: -1, sz: -1, name: 'NW', floorY:  9.40, plazaY: 8.35, xPos: -21.2, zPos: -5.45 }
    ];
    var lanterns = [];
    var cosmosBaseExts = [];

    bhConfigs.forEach(function (cfg, bhIdx) {
      var bhFloorY = cfg.floorY;
      var bh = new THREE.Group();
      bh.position.set(cfg.xPos, bhFloorY, cfg.zPos);

      // Realistic low mossy dry-laid rubble stone footing embedded cleanly 1.8m into the aligned terrace plaza!
      var lowFootingH = (bhFloorY - cfg.plazaY) + 1.8;
      bh.add(createBox(THREE, 7.2, lowFootingH, 5.4, mats.abutmentStone, 0, -lowFootingH * 0.5, 0));
      bh.add(createBox(THREE, 7.45, 0.20, 5.65, mats.stepStone, 0, -0.09, 0));

      // Deep masonry foundation extension ONLY shown in Cosmos space mode (when terrain is hidden!)
      var extH = cfg.plazaY + 0.6;
      var extMesh = createBox(THREE, 7.0, extH, 5.2, mats.abutmentStone, 0, -(bhFloorY - cfg.plazaY) - extH * 0.5 - 1.2, 0);
      extMesh.visible = false;
      bh.add(extMesh);
      cosmosBaseExts.push(extMesh);

      // Authentic West bank river-facing cantilevered timber balcony (吊脚楼挑廊, seen on left of 17-03-23.jpg!)
      if (cfg.hasStiltBalcony) {
        var balY = -0.35;
        bh.add(createBox(THREE, 3.6, 0.16, 1.8, mats.rawCedar, -1.6, balY, 3.35));
        bh.add(createBox(THREE, 3.6, 0.92, 0.10, mats.rawWall, -1.6, balY + 0.52, 4.20, true));
        [-3.2, -1.6, 0.0].forEach(function (stx) {
          var stilt = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.09, 0.10, 3.4, 7), mats.agedWood);
          stilt.position.set(stx, balY - 1.7, 4.10);
          bh.add(stilt);
        });
      }

      // Ground floor weathered raw-timber house core (recessed back to leave generous open front veranda!)
      bh.add(createBox(THREE, 6.2, 2.55, 3.2, mats.rawWall, 0, 1.28, -cfg.sz * 0.72));
      bh.add(createBox(THREE, 1.6, 1.95, 0.14, mats.latticeWindow, 0, 1.15, cfg.sz * 0.90, true));

      // Open Front Veranda (敞廊木栏杆, exact match to 17-36-34.jpg!)
      var porchZ = cfg.sz * 2.38;
      var porchXs = [-3.1, -1.55, 0, 1.55, 3.1];
      porchXs.forEach(function (px, pIdx) {
        var col = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.10, 0.115, 2.55, 8), mats.rawCedar);
        col.position.set(px, 1.28, porchZ);
        col.castShadow = true;
        bh.add(col);
        // Low stone plinth under each veranda post
        bh.add(createBox(THREE, 0.28, 0.18, 0.28, mats.stepStone, px, 0.09, porchZ));

        // Vertical wooden porch balustrade pickets between posts
        if (pIdx < porchXs.length - 1) {
          var midX = (px + porchXs[pIdx + 1]) * 0.5;
          bh.add(createBox(THREE, 1.56, 0.08, 0.12, mats.rawCedar, midX, 0.96, porchZ, true));
          bh.add(createBox(THREE, 1.56, 0.08, 0.10, mats.rawCedar, midX, 0.18, porchZ, true));
          for (var bk = -0.52; bk <= 0.54; bk += 0.26) {
            bh.add(createBox(THREE, 0.06, 0.78, 0.06, mats.rawCedar, midX + bk, 0.57, porchZ, true));
          }
        }
      });
      // Porch eave lintel & lower lean-to tiled porch roof (披檐瓦顶, 17-36-34.jpg!)
      bh.add(createBox(THREE, 6.5, 0.18, 0.16, mats.rawCedar, 0, 2.48, porchZ));
      var porchRoof = createBox(THREE, 7.1, 0.14, 2.2, mats.roofTileSmall, 0, 2.86, cfg.sz * 1.75);
      porchRoof.rotation.x = cfg.sz * 0.28;
      bh.add(porchRoof);

      // 2nd-story raw-cedar weathered timber loft & gable walls (17-36-34.jpg!)
      bh.add(createBox(THREE, 6.6, 0.20, 4.1, mats.rawCedar, 0, 2.66, -cfg.sz * 0.35));
      bh.add(createBox(THREE, 6.3, 2.05, 3.8, mats.rawWall,  0, 3.74, -cfg.sz * 0.35));
      [-1.75, 1.75].forEach(function (wx) {
        bh.add(createBox(THREE, 1.15, 1.15, 0.12, mats.latticeWindow, wx, 3.78, -cfg.sz * 0.35 + cfg.sz * 1.92, true));
      });

      // Sweeping Main Tile Roof on Bridgehead House
      var bhRoof = createChineseRoofSlope(THREE, {
        halfX: 4.15,
        ridgeX: 3.40,
        halfZ: 2.95,
        ridgeY: 6.55,
        eaveY: 4.78,
        sag: 0.24,
        cornerLift: 0.48,
        eaveFlare: 0.22,
        segX: 16,
        segZ: 8,
        mat: mats.roofTileSmall,
        soffitMat: mats.rawCedar,
        ridgeMat: mats.ridgeTile,
        whiteMat: mats.ridgeWhite,
        goldMat: mats.dragonGold,
        gableMat: mats.rawWall,
        rafterMat: mats.agedWood,
        addTileRibs: true,
        ribSpacing: 0.50,
        ridgeRadius: 0.12,
        hipRadius: 0.07,
        chiwen: true,
        chiwenScale: 0.72
      });
      bhRoof.position.z = -cfg.sz * 0.35;
      bh.add(bhRoof);
      stBridgehead.group.add(bh);

      // Authentic Vertical 4-Lantern Strings hanging from each Bridgehead Veranda Eave (17-36-34.jpg!)
      [-2.35, -0.78, 0.78, 2.35].forEach(function (lx, li) {
        var ls = createLanternString(THREE, mats, 4, 0.76);
        ls.position.set(cfg.xPos + lx, bhFloorY + 2.52, cfg.zPos + cfg.sz * 2.56);
        ls.userData.phase = bhIdx * 1.3 + li * 0.85;
        stLanterns.group.add(ls);
        lanterns.push(ls);
      });
    });

    /* ---------- East (16 steps) & West (26 steps) Carved Granite Stairways (Auto-Hidden in Cosmos) ---------- */
    var stairGroups = [];
    function buildStairway(side, stepCount, startX) {
      var riser = 0.16;
      var tread = 0.34;
      var width = 3.6;
      var topY = deckY(side * 23.70) - 0.08;
      var sg = new THREE.Group();
      sg.name = side > 0 ? 'EastStairway' : 'WestStairway';
      for (var i = 0; i < stepCount; i++) {
        var sx = startX + side * (i * tread + tread * 0.5);
        var sy = topY - i * riser;
        var h = riser + 2.0;
        sg.add(createBox(THREE, tread + 0.04, h, width, mats.stepStone, sx, sy - h * 0.5, 0));
      }
      var totalRun = stepCount * tread;
      var totalDrop = stepCount * riser;
      var slopeLen = Math.hypot(totalRun, totalDrop);
      var slopeAng = Math.atan2(-totalDrop, totalRun);
      [-1, 1].forEach(function (sz) {
        var cheek = createBox(THREE, slopeLen + 0.4, 0.58, 0.38, mats.abutmentStone,
          startX + side * totalRun * 0.5, topY - totalDrop * 0.5 + 0.16, sz * (width * 0.5 + 0.20));
        cheek.rotation.z = side * slopeAng;
        sg.add(cheek);
      });
      stBridgehead.group.add(sg);
      stairGroups.push(sg);
    }
    // East plaza is y = 9.15m (bridge end deck is 10.12m -> 6 wide broad stone steps flush to plaza!)
    // West plaza is y = 8.35m (bridge end deck is 10.12m -> 11 wide broad stone steps flush to plaza!)
    buildStairway( 1,  6,  25.45);
    buildStairway(-1, 11, -25.45);

    /* ---------- 11. Corridor Eave Lanterns & Warm Golden Interior Point Lights ---------- */
    [-16.59, -9.48, -2.37, 2.37, 9.48, 16.59].forEach(function (lx, i) {
      [-2.92, 2.92].forEach(function (lz, j) {
        var ls = createLanternString(THREE, mats, 2, 0.82);
        ls.position.set(lx, deckY(lx) + 2.80, lz);
        ls.userData.phase = i * 1.15 + j * 2.1;
        stLanterns.group.add(ls);
        lanterns.push(ls);
      });
    });

    var bridgeLights = [];
    var lightDefs = [
      { pos: [  0.0, 13.4, -0.2], color: 0xff943c, dist: 15, baseInt: 0.68, interior: true },
      { pos: [-11.5, 12.9,  0.0], color: 0xff8c36, dist: 14, baseInt: 0.48, interior: true },
      { pos: [ 11.5, 12.9,  0.0], color: 0xff8c36, dist: 14, baseInt: 0.48, interior: true },
      { pos: [  0.0,  9.0,  0.0], color: 0xff9d48, dist: 22, baseInt: 0.72, interior: false },
      { pos: [  0.0, 17.6,  2.2], color: 0xffb858, dist: 16, baseInt: 0.45, interior: false },
      { pos: [-20.8, 11.4,  6.2], color: 0xff9234, dist: 14, baseInt: 1.15, interior: false },
      { pos: [ 21.0, 12.1,  6.2], color: 0xff9234, dist: 14, baseInt: 1.15, interior: false }
    ];
    lightDefs.forEach(function (ld) {
      var pl = new THREE.PointLight(ld.color, ld.baseInt, ld.dist, 2.0);
      pl.userData.interior = !!ld.interior;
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

      [-1.95, -0.65, 0.65, 1.95].forEach(function (zc, idx) {
        var zs = sanZSpring[idx];
        var curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-ARCH_SPRING_X, sanSpringY + 0.08, zs),
          new THREE.Vector3(-sanNodeX, sanCrownY + 0.08, zc),
          new THREE.Vector3(0, sanCrownY + 0.12, zc),
          new THREE.Vector3(sanNodeX, sanCrownY + 0.08, zc),
          new THREE.Vector3(ARCH_SPRING_X, sanSpringY + 0.08, zs)
        ]);
        forceGroup.add(new THREE.Mesh(new THREE.TubeBufferGeometry(curve, 64, 0.22, 8, false), matFlowSan));
      });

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
        forceGroup.add(new THREE.Mesh(new THREE.TubeBufferGeometry(curve, 72, 0.20, 8, false), matFlowWu));
      });
    }

    /* ---------- Collect Outer Materials for Smooth X-Ray Ghosting (Includes Red Arch Sheathing!) ---------- */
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

    /* ---------- Interactive State & Whole-Bridge Cohesive Musical Physics ---------- */
    var state = {
      explode: 0,
      build: 1,
      xray: 0,
      forceFlow: 0,
      lanternPower: 1.0,
      musicKinetic: true,
      kineticAmount: 1.0,
      cosmosMode: false,
      naturalVisualMode: true
    };
    var current = { explode: 0, build: 1, xray: 0, forceFlow: 0, lanternPower: 1.0, kineticBlend: 0 };
    var bridgeLift = 0.0;
    var bridgeVel  = 0.0;
    var bridgeSegLifts = new Float32Array(8);

    function triggerBridgeBounce() {
      // V17: Bridge stays permanently grounded & monumental (zero vertical jumping!)
      bridgeLift = 0.0;
      bridgeVel = 0.0;
    }

    var reflectionCullObjs = [];
    root.traverse(function (o) {
      if (o.userData && o.userData.skipReflection) reflectionCullObjs.push(o);
    });
    var archInteractMeshes = archSanMeshes.concat(archWuMeshes);

    function update(time, dt, musicFrame) {
      var d = Math.min(dt || 0.016, 0.05);
      var lerpRate = Math.min(1, d * 6.5);
      current.explode += (state.explode - current.explode) * lerpRate;
      current.build += (state.build - current.build) * Math.min(1, d * 8.5);
      current.xray += (state.xray - current.xray) * lerpRate;
      current.forceFlow += (state.forceFlow - current.forceFlow) * lerpRate;
      current.lanternPower += (state.lanternPower - current.lanternPower) * Math.min(1, d * 3.5);

      var ex = current.explode;
      var exEase = ex * ex * (3 - 2 * ex);

      var mf = musicFrame || null;
      var kTarget = (state.musicKinetic && mf && mf.playing) ? state.kineticAmount : 0.0;
      current.kineticBlend += (kTarget - current.kineticBlend) * Math.min(1, d * 4.5);
      var kb = current.kineticBlend;
      var mBass = mf ? (mf.bass || 0) : 0;
      var mMid  = mf ? (mf.mid || 0) : 0;
      var mHigh = mf ? (mf.high || 0) : 0;
      var mClimax = mf ? (mf.climax || 0) : 0;
      var vLvls = (mf && mf.voiceLevels) ? mf.voiceLevels : [0, 0, 0, 0];
      var chordE = (mf && mf.chordEnergy) ? mf.chordEnergy : null;
      var activeNodeX = mf ? (mf.activeNodeX || 0) : 0;

      // V17: Ancient heritage timber bridge remains rock-solid grounded (zero vertical bounce or wobble!)
      bridgeLift = 0.0;
      bridgeVel = 0.0;

      // Show Full Blender Bridge in normal assembled view; auto-reveal procedural multi-layer arch during X-Ray / Explode / Build!
      var fullGlbActive = !!(
        blenderRoofState.mode === 'full' &&
        blenderRoofState.loaded &&
        blenderRoofState.useBlender &&
        current.xray < 0.03 &&
        current.explode < 0.02 &&
        current.build > 0.98
      );
      glbFullHolder.visible = fullGlbActive;

      for (var sgIdx = 0; sgIdx < stairGroups.length; sgIdx++) {
        stairGroups[sgIdx].visible = !state.cosmosMode && !fullGlbActive;
      }
      for (var cbIdx = 0; cbIdx < cosmosBaseExts.length; cbIdx++) {
        cosmosBaseExts[cbIdx].visible = !!state.cosmosMode;
      }

      root.position.y = bridgeLift;
      for (var sl = 0; sl < 8; sl++) bridgeSegLifts[sl] = bridgeLift;

      for (var i = 0; i < strata.length; i++) {
        var st = strata[i];
        if (fullGlbActive && FULL_GLB_REPLACED_STRATA[st.name]) {
          st.group.visible = false;
          continue;
        }
        if (fullGlbActive && st.name === 'bridgeheads' && !blenderRoofState.showBridgeheads) {
          st.group.visible = false;
          continue;
        }
        var prog = smoothstep(st.buildStart, st.buildEnd, current.build);
        st.group.visible = prog > 0.002;
        if (!st.group.visible) continue;

        var dropOffset = (1 - prog) * (st.name === 'abutment' ? -4.5 : 5.5);
        st.group.position.set(
          st.explodeVec.x * exEase,
          st.explodeVec.y * exEase + dropOffset,
          st.explodeVec.z * exEase
        );
        st.group.rotation.z = 0;
        var sc = 0.85 + 0.15 * prog;
        st.group.scale.set(sc, sc, sc);
      }

      for (var ai = 0; ai < 8; ai++) {
        var an = archAnchors[ai];
        if (!an) continue;
        var ce = (chordE && kb > 0.002) ? chordE[ai] : 0.0;
        an.group.position.y = 0;
        an.mat.emissiveIntensity = ce * 1.25 * kb;
      }

      // V17: Keep 84 timber corridor columns rock-solid (musical response lives in lanterns, silk, water & breeze)

      // Smooth X-Ray Ghosting (makes exterior red sheathing & roof translucent so 3+5 woven arch glows inside!)
      var xr = current.xray;
      if (xr > 0.01) {
        var targetOp = 1.0 - xr * 0.90;
        for (var m = 0; m < outerMaterials.length; m++) {
          var mat = outerMaterials[m];
          mat.transparent = true;
          mat.opacity = targetOp;
          mat.depthWrite = targetOp > 0.75;
        }
        mats.archSan.emissive.setHex(0xd99232);
        mats.archSan.emissiveIntensity = xr * 0.48;
        mats.archWu.emissive.setHex(0xc83e22);
        mats.archWu.emissiveIntensity = xr * 0.52;
      } else {
        for (var m2 = 0; m2 < outerMaterials.length; m2++) {
          var mat2 = outerMaterials[m2];
          if (mat2.transparent !== mat2.userData.origTransparent || mat2.opacity !== mat2.userData.origOpacity) {
            mat2.transparent = mat2.userData.origTransparent;
            mat2.opacity = mat2.userData.origOpacity;
            mat2.depthWrite = mat2.userData.origDepthWrite;
          }
        }
        if (kb > 0.002) {
          mats.archSan.emissive.setHex(0xd99232);
          mats.archSan.emissiveIntensity = (vLvls[1] * 0.45 + mBass * 0.20) * kb;
          mats.archWu.emissive.setHex(0xc83e22);
          mats.archWu.emissiveIntensity = (vLvls[2] * 0.50 + mBass * 0.16) * kb;
        } else {
          mats.archSan.emissiveIntensity = 0;
          mats.archWu.emissiveIntensity = 0;
        }
      }

      var musicBass = mf ? (mf.bass || 0) : 0;
      // Keep glowing force-flow tubes off during normal Natural Audio mode (only appear on explicit X-Ray / ForceFlow!)
      var musicForceBoost = (!state.naturalVisualMode && mf && mf.playing) ? musicBass * 0.24 : 0;
      var ff = Math.max(current.forceFlow, current.xray * 0.85, musicForceBoost) * smoothstep(0.45, 0.56, current.build);
      forceGroup.visible = ff > 0.01;
      for (var fi = 0; fi < forceMats.length; fi++) {
        forceMats[fi].uniforms.uTime.value = time;
        forceMats[fi].uniforms.uOpacity.value = ff;
        if (forceMats[fi].uniforms.uBassEnergy) {
          forceMats[fi].uniforms.uBassEnergy.value = musicBass;
          forceMats[fi].uniforms.uActiveNodeX.value = mf ? (mf.activeNodeX || 0) : 0;
        }
      }

      // Drive Acoustic Creek Water Caustics dancing upward onto the 29m Arch Soffit & Stone Piers!
      if (mats.causticUniforms) {
        var cu = mats.causticUniforms;
        cu.uCausticTime.value = time * (0.95 + mMid * 0.55);
        var targetCaust = state.cosmosMode ? 0.0 : (0.14 + (mf && mf.playing ? (musicBass * 0.52 + mMid * 0.42 + mHigh * 0.25) : 0.06));
        cu.uCausticEnergy.value += (targetCaust - cu.uCausticEnergy.value) * Math.min(1, d * 5.0);
        cu.uCausticNodeX.value += (activeNodeX - cu.uCausticNodeX.value) * Math.min(1, d * 4.5);
        // Subtle warm-amber/jade shift matching dusk/night vs daylight creek reflections
        if (cu.uCausticColor.value) {
          var targetHex = current.lanternPower > 1.1 ? 0xdca862 : (current.lanternPower > 0.5 ? 0xb4cfa2 : 0x8cd2ba);
          cu.uCausticColor.value.lerp(new THREE.Color(targetHex), Math.min(1, d * 2.5));
        }
      }

      var lp = current.lanternPower;
      mats.lanternSilk.emissiveIntensity = 0.38 + lp * 2.30 + (kb > 0.002 ? (mBass * 0.85 + mMid * 0.55) * kb : 0);
      mats.latticeWindow.emissiveIntensity = 0.14 + lp * 1.75;
      mats.shrineGlow.emissiveIntensity = 0.25 + lp * 1.15 + (kb > 0.002 ? vLvls[3] * 0.82 * kb : 0);
      mats.dragonGold.emissiveIntensity = 0.14 + (kb > 0.002 ? (vLvls[3] * 0.48 + mHigh * 0.38) * kb : 0);

      for (var li = 0; li < lanterns.length; li++) {
        var lan = lanterns[li];
        var ph = lan.userData.phase;
        var lWave = kb > 0.002 ? Math.exp(-Math.pow((lan.position.x - activeNodeX) * 0.14, 2)) * (0.40 + mBass) : 0;
        var swayBoost = 1.0 + (mMid * 1.45 + lWave * 1.65) * kb;
        lan.rotation.z = Math.sin(time * (1.35 + mMid * 0.9) + ph) * 0.052 * swayBoost;
        lan.rotation.x = Math.cos(time * 1.05 + ph * 1.3) * 0.032 * swayBoost;
      }

      // Gentle musical mountain breeze billowing through the corridor crimson silk festoons
      for (var si = 0; si < silkSwags.length; si++) {
        var sw = silkSwags[si];
        var sph = sw.userData.phase;
        sw.position.y = Math.sin(time * (1.4 + mMid * 1.1) + sph) * (0.018 + mMid * 0.045 * kb);
        sw.rotation.x = Math.sin(time * (1.65 + mHigh * 0.9) + sph) * (0.02 + mMid * 0.06 * kb);
      }

      // Traveling Warm Lantern Light Wave sweeping cleanly across the 51.87m corridor & arch underside!
      var playingNow = !!(mf && mf.playing);
      for (var pi = 0; pi < bridgeLights.length; pi++) {
        var pl = bridgeLights[pi];
        var flick = 0.95 + 0.05 * Math.sin(time * 3.8 + pi * 2.3) + 0.02 * Math.cos(time * 7.1 + pi);
        var spatialWave = playingNow
          ? Math.exp(-Math.pow((pl.position.x - activeNodeX) * 0.11, 2)) * (0.16 + musicBass * 0.24 + mMid * 0.14)
          : 0.0;
        var effLp = pl.userData.interior ? Math.min(lp, 1.15) : lp;
        pl.intensity = pl.userData.baseInt * effLp * flick * (1.0 + spatialWave);
      }
    }

    return {
      group: root,
      deckY: deckY,
      state: state,
      strata: strata,
      lanterns: lanterns,
      lights: bridgeLights,
      archInteractMeshes: archInteractMeshes,
      reflectionCullObjs: reflectionCullObjs,
      segLifts: bridgeSegLifts,
      getLift: function () { return bridgeLift; },
      triggerBridgeBounce: triggerBridgeBounce,
      onBlenderRoofStatus: function (fn) {
        if (typeof fn === 'function') {
          blenderRoofState.statusListeners.push(fn);
          if (blenderRoofState.loaded || blenderRoofState.failed) notifyBlenderRoofStatus();
        }
      },
      setBlenderRoofAdjust: function (opts) {
        if (!opts) return;
        if (opts.scaleMul !== undefined) blenderRoofState.scaleMul = opts.scaleMul;
        if (opts.offsetY !== undefined)  blenderRoofState.offsetY  = opts.offsetY;
        if (opts.offsetZ !== undefined)  blenderRoofState.offsetZ  = opts.offsetZ;
        if (opts.extraRotYDeg !== undefined) blenderRoofState.extraRotYDeg = opts.extraRotYDeg;
        if (opts.useBlender !== undefined) blenderRoofState.useBlender = !!opts.useBlender;
        if (opts.showBridgeheads !== undefined) blenderRoofState.showBridgeheads = !!opts.showBridgeheads;
        if (blenderRoofState.loaded) {
          applyBlenderRoofTransform();
        } else {
          glbRoofHolder.visible = false;
          procUpperRoofGroup.visible = true;
        }
        notifyBlenderRoofStatus();
      },
      getBlenderRoofState: function () {
        return {
          mode: blenderRoofState.mode,
          loaded: blenderRoofState.loaded,
          useBlender: blenderRoofState.useBlender,
          scaleMul: blenderRoofState.scaleMul,
          offsetY: blenderRoofState.offsetY,
          offsetZ: blenderRoofState.offsetZ,
          extraRotYDeg: blenderRoofState.extraRotYDeg,
          showBridgeheads: blenderRoofState.showBridgeheads
        };
      },
      update: update
    };
  }

  global.ShowcaseBridge = {
    build: buildBeijianBridge,
    deckY: deckY
  };
})(window);
