/*!
 * Beijian Bridge Showcase — Living Atmosphere & 4 Cinematic Time-of-Day Moods
 * Includes:
 *   - 4 curated lighting presets with smooth real-time cross-fading:
 *       dusk  (暮霭金晖) — Hero golden sunset + god rays + warm glowing lanterns
 *       dawn  (烟雨清晨) — Song Dynasty misty Qinglv morning + drifting river fog
 *       noon  (青绿正午) — Crisp radiant mountain noon showing full timber & tile clarity
 *       night (廊桥夜灯) — Moonlit indigo valley + glowing silk lanterns + fireflies
 *   - Volumetric Sunbeam God-Ray Shafts slicing through the gorge & under the arch
 *   - Drifting River Valley Mist Sheets
 *   - GPU-instanced Fluttering Crimson Autumn Maple Leaves
 *   - Luminous Dusk & Night Creek Fireflies
 */
(function (global) {
  'use strict';

  var PRESETS = {
    dusk: {
      label: '暮霭金晖',
      sunDir: [-0.62, 0.24, -0.74],
      sunColor: 0xffb86c,
      sunIntensity: 2.55,
      hemiSky: 0x8ea4c2,
      hemiGround: 0x3b2d22,
      hemiIntensity: 0.72,
      fillColor: 0x62809e,
      fillIntensity: 0.45,
      skyTop: 0x1a2e4c,
      skyMid: 0x7a687c,
      skyHorizon: 0xf4a264,
      skySun: 0xffdf9e,
      cloudCol: 0xffcca0,
      cloudShad: 0x4b4258,
      waterDeep: 0x0b282b,
      waterShallow: 0x265d54,
      waterFoam: 0xf0dfcc,
      fogColor: 0xc99c7c,
      fogDensity: 0.0044,
      mistColor: 0xefd3b6,
      mistOpacity: 0.20,
      godRayColor: 0xffc67c,
      godRayOpacity: 0.14,
      lanternPower: 1.05,
      fireflyOpacity: 0.55,
      starIntensity: 0.12,
      moonMode: 0.0,
      bloomStrength: 0.52,
      bloomThreshold: 0.76,
      exposure: 1.06,
      warmth: 0.10,
      env: {
        skyTop: '#1a2e4c', skyMid: '#7a687c', skyHorizon: '#f4a264',
        groundBounce: '#42362a', groundDark: '#121514',
        sunGlow: '#fff4d4', sunHalo: 'rgba(255,175,95,0.65)', sunU: 0.26, sunV: 0.39
      }
    },
    dawn: {
      label: '烟雨清晨',
      sunDir: [0.68, 0.28, -0.68],
      sunColor: 0xffe4bc,
      sunIntensity: 2.05,
      hemiSky: 0xb7d4d8,
      hemiGround: 0x3b4a42,
      hemiIntensity: 0.92,
      fillColor: 0x82aaa8,
      fillIntensity: 0.55,
      skyTop: 0x4a7c8c,
      skyMid: 0x99bdbd,
      skyHorizon: 0xe6e8de,
      skySun: 0xfff0cc,
      cloudCol: 0xf6f2e8,
      cloudShad: 0x8da4a6,
      waterDeep: 0x103a3c,
      waterShallow: 0x35786e,
      waterFoam: 0xeaf2ee,
      fogColor: 0xc8dad4,
      fogDensity: 0.0060,
      mistColor: 0xeaf2ee,
      mistOpacity: 0.34,
      godRayColor: 0xffe8c2,
      godRayOpacity: 0.11,
      lanternPower: 0.38,
      fireflyOpacity: 0.0,
      starIntensity: 0.0,
      moonMode: 0.0,
      bloomStrength: 0.38,
      bloomThreshold: 0.84,
      exposure: 1.04,
      warmth: -0.02,
      env: {
        skyTop: '#4a7c8c', skyMid: '#99bdbd', skyHorizon: '#e6e8de',
        groundBounce: '#3b4e44', groundDark: '#141e1c',
        sunGlow: '#fff9e6', sunHalo: 'rgba(255,232,190,0.55)', sunU: 0.72, sunV: 0.36
      }
    },
    noon: {
      label: '青绿正午',
      sunDir: [-0.36, 0.80, 0.48],
      sunColor: 0xfff4e0,
      sunIntensity: 2.75,
      hemiSky: 0x9ad0eb,
      hemiGround: 0x4b5c3e,
      hemiIntensity: 0.96,
      fillColor: 0x84b6d4,
      fillIntensity: 0.52,
      skyTop: 0x2d74a8,
      skyMid: 0x7cb6d4,
      skyHorizon: 0xdbe9ea,
      skySun: 0xfff8e8,
      cloudCol: 0xffffff,
      cloudShad: 0x9ab3c2,
      waterDeep: 0x0d4548,
      waterShallow: 0x2f8778,
      waterFoam: 0xf4faf8,
      fogColor: 0xc9dfe0,
      fogDensity: 0.0032,
      mistColor: 0xe6f2f0,
      mistOpacity: 0.08,
      godRayColor: 0xfff4d8,
      godRayOpacity: 0.03,
      lanternPower: 0.08,
      fireflyOpacity: 0.0,
      starIntensity: 0.0,
      moonMode: 0.0,
      bloomStrength: 0.28,
      bloomThreshold: 0.90,
      exposure: 1.02,
      warmth: 0.0,
      env: {
        skyTop: '#2d74a8', skyMid: '#7cb6d4', skyHorizon: '#dbe9ea',
        groundBounce: '#45593c', groundDark: '#142018',
        sunGlow: '#ffffff', sunHalo: 'rgba(255,248,225,0.55)', sunU: 0.35, sunV: 0.16
      }
    },
    night: {
      label: '廊桥夜灯',
      sunDir: [0.46, 0.42, -0.78],
      sunColor: 0x88aae0,
      sunIntensity: 0.68,
      hemiSky: 0x263b5e,
      hemiGround: 0x14171c,
      hemiIntensity: 0.42,
      fillColor: 0x3b5880,
      fillIntensity: 0.28,
      skyTop: 0x060c18,
      skyMid: 0x101d32,
      skyHorizon: 0x1c2e48,
      skySun: 0xd8e8ff,
      cloudCol: 0x3b4e6c,
      cloudShad: 0x0d1524,
      waterDeep: 0x040d14,
      waterShallow: 0x0c1e26,
      waterFoam: 0x5c7288,
      fogColor: 0x121e30,
      fogDensity: 0.0048,
      mistColor: 0x2a405c,
      mistOpacity: 0.16,
      godRayColor: 0x7ea6dc,
      godRayOpacity: 0.06,
      lanternPower: 1.65,
      fireflyOpacity: 1.0,
      starIntensity: 1.0,
      moonMode: 1.0,
      bloomStrength: 0.72,
      bloomThreshold: 0.56,
      exposure: 1.12,
      warmth: 0.04,
      env: {
        skyTop: '#060c18', skyMid: '#101d32', skyHorizon: '#1c2e48',
        groundBounce: '#181410', groundDark: '#06080a',
        sunGlow: '#dcebff', sunHalo: 'rgba(130,170,225,0.45)', sunU: 0.68, sunV: 0.30
      }
    }
  };

  function buildAtmosphere(THREE, scene, renderer, env, bridge, post) {
    var group = new THREE.Group();
    group.name = 'LivingAtmosphere';

    /* ---------- 1. Primary Sun/Moon Shadow Light + Hemisphere + Rim Fill ---------- */
    var sunLight = new THREE.DirectionalLight(0xffb86c, 2.55);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 175;
    var d = 44;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.00055;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);
    scene.add(sunLight.target);
    sunLight.target.position.set(0, 8, 0);

    var hemiLight = new THREE.HemisphereLight(0x8ea4c2, 0x3b2d22, 0.72);
    scene.add(hemiLight);

    var fillLight = new THREE.DirectionalLight(0x62809e, 0.45);
    fillLight.position.set(35, 18, 45);
    scene.add(fillLight);

    scene.fog = new THREE.FogExp2(0xc99c7c, 0.0044);

    /* ---------- 2. Volumetric Sunbeams (丁达尔体积光束) ---------- */
    var godRayMat = global.ShowcaseShaders.createGodRayMaterial(THREE);
    var godRayGroup = new THREE.Group();
    var shaftSpecs = [
      { pos: [-14, 18, -14], w: 12, h: 42, rz: -0.58, ry: 0.35 },
      { pos: [  0, 15,  -8], w: 15, h: 44, rz: -0.60, ry: 0.25 },
      { pos: [ 12, 19, -16], w: 13, h: 42, rz: -0.55, ry: 0.42 },
      { pos: [ -5,  7,   4], w: 10, h: 24, rz: -0.64, ry: 0.15 } // Golden beam slicing right under the timber arch!
    ];
    shaftSpecs.forEach(function (sp) {
      var plane = new THREE.Mesh(new THREE.PlaneBufferGeometry(sp.w, sp.h), godRayMat);
      plane.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
      plane.rotation.set(0.12, sp.ry, sp.rz);
      godRayGroup.add(plane);
    });
    group.add(godRayGroup);

    /* ---------- 3. Drifting River Valley Mist Sheets (溪谷云雾) ---------- */
    var mistMat = global.ShowcaseShaders.createMistMaterial(THREE);
    var mistSheets = [];
    var mistCoords = [
      { x: -12, y: 2.2, z: -36, sx: 46, sz: 22, spd: 0.42 },
      { x:  10, y: 3.4, z: -64, sx: 68, sz: 30, spd: 0.28 },
      { x:   0, y: 1.4, z:  -6, sx: 36, sz: 16, spd: 0.35 },
      { x:  -6, y: 1.6, z:  28, sx: 42, sz: 18, spd: 0.46 },
      { x:  18, y: 6.2, z: -28, sx: 54, sz: 24, spd: 0.22 }
    ];
    mistCoords.forEach(function (mc, idx) {
      var m = new THREE.Mesh(new THREE.PlaneBufferGeometry(mc.sx, mc.sz), mistMat);
      m.position.set(mc.x, mc.y, mc.z);
      m.rotation.x = -Math.PI * 0.42;
      m.userData = { baseX: mc.x, spd: mc.spd, phase: idx * 1.4 };
      group.add(m);
      mistSheets.push(m);
    });

    /* ---------- 4. GPU-Instanced Fluttering Crimson Autumn Maple Leaves (飘落红枫叶) ---------- */
    var leafCount = 130;
    var leafGeo = new THREE.PlaneBufferGeometry(0.42, 0.42);
    // Crisp 5-lobe maple leaf alpha sprite
    var lc = document.createElement('canvas'); lc.width = lc.height = 64;
    var lg = lc.getContext('2d');
    lg.clearRect(0, 0, 64, 64);
    lg.fillStyle = '#ffffff';
    lg.beginPath();
    lg.moveTo(32, 6);
    lg.lineTo(39, 24); lg.lineTo(56, 20); lg.lineTo(43, 34);
    lg.lineTo(50, 52); lg.lineTo(32, 42); lg.lineTo(14, 52);
    lg.lineTo(21, 34); lg.lineTo(8, 20); lg.lineTo(25, 24);
    lg.closePath();
    lg.fill();
    var leafSpriteTex = new THREE.CanvasTexture(lc);
    var leafMat = new THREE.MeshBasicMaterial({
      map: leafSpriteTex,
      color: 0xffffff,
      side: THREE.DoubleSide,
      alphaTest: 0.35,
      transparent: true,
      opacity: 0.94
    });
    var leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
    leafInst.frustumCulled = false;

    var leafData = [];
    var lDummy = new THREE.Object3D();
    for (var i = 0; i < leafCount; i++) {
      var col = new THREE.Color().setHSL(0.015 + Math.random() * 0.065, 0.85, 0.48 + Math.random() * 0.16);
      if (leafInst.setColorAt) leafInst.setColorAt(i, col);
      leafData.push({
        x: (Math.random() - 0.5) * 68,
        y: 1.5 + Math.random() * 20,
        z: (Math.random() - 0.5) * 58,
        vx: 0.35 + Math.random() * 0.55,
        vy: -0.35 - Math.random() * 0.45,
        vz: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        spin: 1.2 + Math.random() * 2.2,
        scale: 0.65 + Math.random() * 0.85
      });
    }
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    group.add(leafInst);

    /* ---------- 5. Glowing Dusk & Night Creek Fireflies (溪畔流萤) ---------- */
    var ffCount = 110;
    var ffPos = new Float32Array(ffCount * 3);
    var ffSeeds = [];
    for (var fi = 0; fi < ffCount; fi++) {
      var fx = (Math.random() - 0.5) * 56;
      var fy = 0.8 + Math.random() * 12.5;
      var fz = -24 + Math.random() * 62;
      ffPos[fi * 3] = fx; ffPos[fi * 3 + 1] = fy; ffPos[fi * 3 + 2] = fz;
      ffSeeds.push({ bx: fx, by: fy, bz: fz, ph: Math.random() * Math.PI * 2, sp: 0.5 + Math.random() * 0.9 });
    }
    var ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));

    // Soft glowing radial particle sprite
    var fc = document.createElement('canvas'); fc.width = fc.height = 64;
    var fg = fc.getContext('2d');
    var fgr = fg.createRadialGradient(32, 32, 0, 32, 32, 32);
    fgr.addColorStop(0, 'rgba(255,248,196,1)');
    fgr.addColorStop(0.28, 'rgba(255,196,86,0.85)');
    fgr.addColorStop(0.65, 'rgba(255,140,42,0.22)');
    fgr.addColorStop(1, 'rgba(0,0,0,0)');
    fg.fillStyle = fgr; fg.fillRect(0, 0, 64, 64);
    var ffTex = new THREE.CanvasTexture(fc);

    var ffMat = new THREE.PointsMaterial({
      map: ffTex,
      color: 0xffe08c,
      size: 0.72,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var fireflies = new THREE.Points(ffGeo, ffMat);
    fireflies.frustumCulled = false;
    group.add(fireflies);

    scene.add(group);

    /* ---------- 6. Pre-bake PMREM IBL Environments for Each Mood ---------- */
    var envMaps = {};
    var currentMood = 'dusk';
    var targetMood = 'dusk';
    var curSunDir = new THREE.Vector3(-0.62, 0.24, -0.74).normalize();
    var tgtSunDir = curSunDir.clone();

    function getEnvMap(name) {
      if (!envMaps[name]) {
        envMaps[name] = global.ShowcaseMaterials.createEnvironmentMap(THREE, renderer, PRESETS[name].env);
      }
      return envMaps[name].texture;
    }

    // Helper for smooth color & scalar interpolation
    var cTmp = new THREE.Color();
    function lerpColor(col, hex, t) {
      cTmp.setHex(hex);
      col.lerp(cTmp, t);
    }

    function applyMoodImmediate(name) {
      var p = PRESETS[name] || PRESETS.dusk;
      currentMood = targetMood = name;
      curSunDir.set(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize();
      tgtSunDir.copy(curSunDir);

      sunLight.position.copy(curSunDir).multiplyScalar(82);
      sunLight.color.setHex(p.sunColor);
      sunLight.intensity = p.sunIntensity;
      hemiLight.color.setHex(p.hemiSky);
      hemiLight.groundColor.setHex(p.hemiGround);
      hemiLight.intensity = p.hemiIntensity;
      fillLight.color.setHex(p.fillColor);
      fillLight.intensity = p.fillIntensity;

      scene.fog.color.setHex(p.fogColor);
      scene.fog.density = p.fogDensity;
      scene.environment = getEnvMap(name);

      // Update Sky, Water & Mountain Uniforms
      env.skyMat.uniforms.uSunDir.value.copy(curSunDir);
      env.skyMat.uniforms.uTopColor.value.setHex(p.skyTop);
      env.skyMat.uniforms.uMidColor.value.setHex(p.skyMid);
      env.skyMat.uniforms.uHorizonColor.value.setHex(p.skyHorizon);
      env.skyMat.uniforms.uSunColor.value.setHex(p.skySun);
      env.skyMat.uniforms.uCloudColor.value.setHex(p.cloudCol);
      env.skyMat.uniforms.uCloudShadow.value.setHex(p.cloudShad);
      env.skyMat.uniforms.uStarIntensity.value = p.starIntensity;
      env.skyMat.uniforms.uMoonMode.value = p.moonMode;

      env.waterMat.uniforms.uSunDir.value.copy(curSunDir);
      env.waterMat.uniforms.uSunColor.value.setHex(p.sunColor);
      env.waterMat.uniforms.uDeepColor.value.setHex(p.waterDeep);
      env.waterMat.uniforms.uShallowColor.value.setHex(p.waterShallow);
      env.waterMat.uniforms.uFoamColor.value.setHex(p.waterFoam);
      env.waterMat.uniforms.uFogColor.value.setHex(p.fogColor);
      env.waterMat.uniforms.uFogDensity.value = p.fogDensity;

      env.mountainMats.forEach(function (mm) {
        mm.uniforms.uSunDir.value.copy(curSunDir);
        mm.uniforms.uSunColor.value.setHex(p.sunColor);
        mm.uniforms.uMistColor.value.setHex(p.fogColor);
      });

      mistMat.uniforms.uColor.value.setHex(p.mistColor);
      mistMat.uniforms.uOpacity.value = p.mistOpacity;
      godRayMat.uniforms.uColor.value.setHex(p.godRayColor);
      godRayMat.uniforms.uOpacity.value = p.godRayOpacity;

      bridge.state.lanternPower = p.lanternPower;
      ffMat.opacity = p.fireflyOpacity;

      if (post) {
        post.bloomStrength = p.bloomStrength;
        post.bloomThreshold = p.bloomThreshold;
        post.exposure = p.exposure;
        post.warmth = p.warmth;
      }
    }

    function setMood(name) {
      if (!PRESETS[name]) return;
      targetMood = name;
      scene.environment = getEnvMap(name);
      bridge.state.lanternPower = PRESETS[name].lanternPower;
    }

    function update(time, dt) {
      var p = PRESETS[targetMood];
      var k = Math.min(1, dt * 2.6);

      // Smoothly transition sun, sky, water, fog, god rays & post-processing
      tgtSunDir.set(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize();
      curSunDir.lerp(tgtSunDir, k).normalize();
      sunLight.position.copy(curSunDir).multiplyScalar(82);

      lerpColor(sunLight.color, p.sunColor, k);
      sunLight.intensity += (p.sunIntensity - sunLight.intensity) * k;
      lerpColor(hemiLight.color, p.hemiSky, k);
      lerpColor(hemiLight.groundColor, p.hemiGround, k);
      hemiLight.intensity += (p.hemiIntensity - hemiLight.intensity) * k;
      lerpColor(fillLight.color, p.fillColor, k);
      fillLight.intensity += (p.fillIntensity - fillLight.intensity) * k;

      lerpColor(scene.fog.color, p.fogColor, k);
      scene.fog.density += (p.fogDensity - scene.fog.density) * k;

      // Sky uniforms
      var su = env.skyMat.uniforms;
      su.uTime.value = time;
      su.uSunDir.value.copy(curSunDir);
      lerpColor(su.uTopColor.value, p.skyTop, k);
      lerpColor(su.uMidColor.value, p.skyMid, k);
      lerpColor(su.uHorizonColor.value, p.skyHorizon, k);
      lerpColor(su.uSunColor.value, p.skySun, k);
      lerpColor(su.uCloudColor.value, p.cloudCol, k);
      lerpColor(su.uCloudShadow.value, p.cloudShad, k);
      su.uStarIntensity.value += (p.starIntensity - su.uStarIntensity.value) * k;
      su.uMoonMode.value += (p.moonMode - su.uMoonMode.value) * k;

      // Water uniforms
      var wu = env.waterMat.uniforms;
      wu.uTime.value = time;
      wu.uSunDir.value.copy(curSunDir);
      lerpColor(wu.uSunColor.value, p.sunColor, k);
      lerpColor(wu.uDeepColor.value, p.waterDeep, k);
      lerpColor(wu.uShallowColor.value, p.waterShallow, k);
      lerpColor(wu.uFoamColor.value, p.waterFoam, k);
      lerpColor(wu.uFogColor.value, p.fogColor, k);
      wu.uFogDensity.value += (p.fogDensity - wu.uFogDensity.value) * k;

      // Mountain aerial perspective
      for (var mi = 0; mi < env.mountainMats.length; mi++) {
        var mu = env.mountainMats[mi].uniforms;
        mu.uSunDir.value.copy(curSunDir);
        lerpColor(mu.uSunColor.value, p.sunColor, k);
        lerpColor(mu.uMistColor.value, p.fogColor, k);
      }

      // God rays & valley mist
      godRayMat.uniforms.uTime.value = time;
      lerpColor(godRayMat.uniforms.uColor.value, p.godRayColor, k);
      godRayMat.uniforms.uOpacity.value += (p.godRayOpacity - godRayMat.uniforms.uOpacity.value) * k;
      godRayGroup.visible = godRayMat.uniforms.uOpacity.value > 0.005;

      mistMat.uniforms.uTime.value = time;
      lerpColor(mistMat.uniforms.uColor.value, p.mistColor, k);
      mistMat.uniforms.uOpacity.value += (p.mistOpacity - mistMat.uniforms.uOpacity.value) * k;
      for (var ms = 0; ms < mistSheets.length; ms++) {
        var sheet = mistSheets[ms];
        sheet.position.x = sheet.userData.baseX + Math.sin(time * 0.08 * sheet.userData.spd + sheet.userData.phase) * 7.5;
      }

      // Post-processing parameters
      if (post) {
        post.bloomStrength += (p.bloomStrength - post.bloomStrength) * k;
        post.bloomThreshold += (p.bloomThreshold - post.bloomThreshold) * k;
        post.exposure += (p.exposure - post.exposure) * k;
        post.warmth += (p.warmth - post.warmth) * k;
      }

      // Animate fluttering autumn crimson maple leaves
      for (var li = 0; li < leafCount; li++) {
        var ld = leafData[li];
        ld.x += (ld.vx + Math.sin(time * 0.7 + ld.phase) * 0.35) * dt;
        ld.y += ld.vy * dt;
        ld.z += (ld.vz + Math.cos(time * 0.6 + ld.phase) * 0.3) * dt;
        if (ld.y < 0.2 || ld.x > 38 || ld.z > 38) {
          ld.x = -34 + Math.random() * 64;
          ld.y = 14 + Math.random() * 11;
          ld.z = -28 + Math.random() * 52;
        }
        lDummy.position.set(ld.x, ld.y, ld.z);
        lDummy.rotation.set(
          time * ld.spin + ld.phase,
          time * ld.spin * 0.7 + ld.phase,
          Math.sin(time * 2.1 + ld.phase) * 0.8
        );
        lDummy.scale.setScalar(ld.scale);
        lDummy.updateMatrix();
        leafInst.setMatrixAt(li, lDummy.matrix);
      }
      leafInst.instanceMatrix.needsUpdate = true;

      // Animate glowing creek fireflies
      ffMat.opacity += (p.fireflyOpacity - ffMat.opacity) * k;
      fireflies.visible = ffMat.opacity > 0.02;
      if (fireflies.visible) {
        var arr = ffGeo.attributes.position.array;
        for (var j = 0; j < ffCount; j++) {
          var s = ffSeeds[j];
          arr[j * 3]     = s.bx + Math.sin(time * s.sp + s.ph) * 2.2;
          arr[j * 3 + 1] = s.by + Math.sin(time * s.sp * 1.4 + s.ph * 2.0) * 0.9;
          arr[j * 3 + 2] = s.bz + Math.cos(time * s.sp * 0.8 + s.ph) * 2.2;
        }
        ffGeo.attributes.position.needsUpdate = true;
      }
    }

    applyMoodImmediate('dusk');

    return {
      presets: PRESETS,
      setMood: setMood,
      getMood: function () { return targetMood; },
      update: update,
      godRayGroup: godRayGroup,
      mistSheets: mistSheets
    };
  }

  global.ShowcaseAtmosphere = {
    build: buildAtmosphere,
    PRESETS: PRESETS
  };
})(window);
