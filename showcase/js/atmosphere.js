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
      // V20 Cinematic Golden-Hour Backlight (sun behind left-rear valley pass, bridge front in rich shadow!)
      sunDir: [-0.46, 0.19, -0.86],
      sunColor: 0xffb45c,
      sunIntensity: 2.65,
      hemiSky: 0x8ca4be,
      hemiGround: 0x1d1712,
      hemiIntensity: 0.26,
      fillColor: 0x5c7390,
      fillIntensity: 0.13,
      skyTop: 0x2a3c54,
      skyMid: 0xb68a74,
      skyHorizon: 0xffc67c,
      skySun: 0xfff2cc,
      cloudCol: 0xffd49e,
      cloudShad: 0x5c4b58,
      waterDeep: 0x071a1c,
      waterShallow: 0x163832,
      waterFoam: 0xead8c0,
      fogColor: 0xc49a74,
      fogDensity: 0.0014,
      mistColor: 0xf6d8a8,
      mistOpacity: 0.16,
      godRayColor: 0xffca7a,
      godRayOpacity: 0.09,
      lanternPower: 1.55,
      fireflyOpacity: 0.20,
      starIntensity: 0.08,
      moonMode: 0.0,
      bloomStrength: 0.18,
      bloomThreshold: 0.92,
      exposure: 0.98,
      warmth: 0.12,
      env: {
        skyTop: '#24364e', skyMid: '#a87d68', skyHorizon: '#ffc274',
        groundBounce: '#28221a', groundDark: '#0a0d0c',
        sunGlow: '#fff8e2', sunHalo: 'rgba(255,186,102,0.75)', sunU: 0.34, sunV: 0.43
      }
    },
    dawn: {
      label: '烟雨清晨',
      sunDir: [0.68, 0.28, -0.68],
      sunColor: 0xf6dcb4,
      sunIntensity: 1.52,
      hemiSky: 0x9ab8bc,
      hemiGround: 0x26332c,
      hemiIntensity: 0.40,
      fillColor: 0x6c908e,
      fillIntensity: 0.14,
      skyTop: 0x3d6a7a,
      skyMid: 0x7fa3a5,
      skyHorizon: 0xc2d0ca,
      skySun: 0xf5e2be,
      cloudCol: 0xd8dfd9,
      cloudShad: 0x778e92,
      waterDeep: 0x0b2a2c,
      waterShallow: 0x21554e,
      waterFoam: 0xcfdad5,
      fogColor: 0x98afa9,
      fogDensity: 0.0013,
      mistColor: 0xd2dfda,
      mistOpacity: 0.06,
      godRayColor: 0xf5dcb4,
      godRayOpacity: 0.05,
      lanternPower: 0.42,
      fireflyOpacity: 0.0,
      starIntensity: 0.0,
      moonMode: 0.0,
      bloomStrength: 0.12,
      bloomThreshold: 0.96,
      exposure: 0.92,
      warmth: -0.02,
      env: {
        skyTop: '#4a7c8c', skyMid: '#99bdbd', skyHorizon: '#e6e8de',
        groundBounce: '#3b4e44', groundDark: '#141e1c',
        sunGlow: '#fff9e6', sunHalo: 'rgba(255,232,190,0.55)', sunU: 0.72, sunV: 0.36
      }
    },
    noon: {
      label: '盛夏晴午',
      // V21: Radiant visible big midday sun shining in vivid cobalt-azure sky!
      sunDir: [-0.26, 0.42, -0.87],
      sunColor: 0xfaeccb,
      sunIntensity: 2.32,
      hemiSky: 0x74b2dc,
      hemiGround: 0x2a3b22,
      hemiIntensity: 0.48,
      fillColor: 0x6298be,
      fillIntensity: 0.16,
      skyTop: 0x0e529c,
      skyMid: 0x4496d0,
      skyHorizon: 0xb6d6e8,
      skySun: 0xfff8e0,
      cloudCol: 0xe8eff4,
      cloudShad: 0x7c9cb2,
      waterDeep: 0x082e34,
      waterShallow: 0x1c6258,
      waterFoam: 0xdce8e6,
      fogColor: 0xa4c2d2,
      fogDensity: 0.0010,
      mistColor: 0xd4e6e8,
      mistOpacity: 0.02,
      godRayColor: 0xf8e8c4,
      godRayOpacity: 0.05,
      lanternPower: 0.06,
      fireflyOpacity: 0.0,
      starIntensity: 0.0,
      moonMode: 0.0,
      bloomStrength: 0.14,
      bloomThreshold: 0.96,
      exposure: 0.94,
      warmth: 0.04,
      env: {
        skyTop: '#0e56a4', skyMid: '#4ca2de', skyHorizon: '#d6eefc',
        groundBounce: '#3a5430', groundDark: '#101d15',
        sunGlow: '#ffffff', sunHalo: 'rgba(255,248,218,0.75)', sunU: 0.38, sunV: 0.26
      }
    },
    night: {
      label: '廊桥夜灯',
      sunDir: [0.46, 0.42, -0.78],
      sunColor: 0x88aae0,
      sunIntensity: 0.68,
      hemiSky: 0x263b5e,
      hemiGround: 0x14171c,
      hemiIntensity: 0.24,
      fillColor: 0x3b5880,
      fillIntensity: 0.12,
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
      fogDensity: 0.0024,
      mistColor: 0x2a405c,
      mistOpacity: 0.07,
      godRayColor: 0x7ea6dc,
      godRayOpacity: 0.04,
      lanternPower: 1.65,
      fireflyOpacity: 1.0,
      starIntensity: 1.0,
      moonMode: 1.0,
      bloomStrength: 0.28,
      bloomThreshold: 0.88,
      exposure: 1.02,
      warmth: 0.04,
      env: {
        skyTop: '#060c18', skyMid: '#101d32', skyHorizon: '#1c2e48',
        groundBounce: '#181410', groundDark: '#06080a',
        sunGlow: '#dcebff', sunHalo: 'rgba(130,170,225,0.45)', sunU: 0.68, sunV: 0.30
      }
    },
    cosmos: {
      label: '星海浮桥',
      sunDir: [-0.45, 0.55, 0.70],
      sunColor: 0x9ec8ff,
      sunIntensity: 1.35,
      hemiSky: 0x3a4864,
      hemiGround: 0x10141e,
      hemiIntensity: 0.65,
      fillColor: 0x8ea8c8,
      fillIntensity: 0.42,
      skyTop: 0x02030a,
      skyMid: 0x050816,
      skyHorizon: 0x0a0d22,
      skySun: 0xaad8ff,
      cloudCol: 0x222c4a,
      cloudShad: 0x060812,
      waterDeep: 0x02040c,
      waterShallow: 0x060c1e,
      waterFoam: 0x58a8d8,
      fogColor: 0x030510,
      fogDensity: 0.0002,
      mistColor: 0x1a2648,
      mistOpacity: 0.0,
      godRayColor: 0x7ea6dc,
      godRayOpacity: 0.0,
      lanternPower: 1.55,
      fireflyOpacity: 0.0,
      starIntensity: 1.0,
      moonMode: 1.0,
      cosmosMode: 1.0,
      bloomStrength: 0.38,
      bloomThreshold: 0.80,
      exposure: 1.08,
      warmth: -0.02,
      env: {
        skyTop: '#040614', skyMid: '#181236', skyHorizon: '#20365c',
        groundBounce: '#261438', groundDark: '#03040a',
        sunGlow: '#d8f0ff', sunHalo: 'rgba(160,110,255,0.55)', sunU: 0.42, sunV: 0.28
      }
    }
  };

  function buildAtmosphere(THREE, scene, renderer, env, bridge, post) {
    var group = new THREE.Group();
    group.name = 'LivingAtmosphere';

    /* ---------- 1. Primary Sun/Moon Shadow Light + Hemisphere + Rim Fill ---------- */
    var sunLight = new THREE.DirectionalLight(0xffb86c, 2.55);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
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
    // V20: Delicate creek-hugging water-surface mist wisps (y = 0.42..1.05m — NEVER blurs the bridge or mountains!)
    var mistCoords = [
      { x:  -4, y: 0.48, z:  10, sx: 26, sz: 14, spd: 0.32 },
      { x:   7, y: 0.56, z:  16, sx: 24, sz: 13, spd: 0.28 },
      { x:  -9, y: 0.42, z:  26, sx: 28, sz: 14, spd: 0.38 },
      { x:   4, y: 0.62, z:  -8, sx: 26, sz: 15, spd: 0.26 },
      { x:  -2, y: 0.85, z: -24, sx: 32, sz: 16, spd: 0.24 },
      { x:   8, y: 1.05, z:  32, sx: 24, sz: 12, spd: 0.34 }
    ];
    mistCoords.forEach(function (mc, idx) {
      var m = new THREE.Mesh(new THREE.PlaneBufferGeometry(mc.sx, mc.sz), mistMat);
      m.position.set(mc.x, mc.y, mc.z);
      m.rotation.x = -Math.PI * 0.47;
      m.userData = { baseX: mc.x, spd: mc.spd, phase: idx * 1.4 };
      group.add(m);
      mistSheets.push(m);
    });

    /* ---------- 4. Musical Botanical Choreography: 280 3D Curved Maple, Bamboo & Tea Leaves (落叶浮花 · 触水生涟) ---------- */
    var leafCount = 280;
    // Gently arched 3D leaf geometry (not a flat paper square!) so leaves catch sunlight naturally as they tumble
    var leafGeo = new THREE.PlaneBufferGeometry(0.40, 0.46, 2, 2);
    var lPos = leafGeo.attributes.position;
    for (var lvi = 0; lvi < lPos.count; lvi++) {
      var lx0 = lPos.getX(lvi), ly0 = lPos.getY(lvi);
      lPos.setZ(lvi, -0.055 * (lx0 * lx0 * 6.0 + ly0 * ly0 * 4.5));
    }
    leafGeo.computeVertexNormals();

    // Organic tapered botanical leaf sprite (reads gracefully as crimson maple / slender bamboo / spring tea bud)
    var lc = document.createElement('canvas'); lc.width = lc.height = 96;
    var lg = lc.getContext('2d');
    lg.clearRect(0, 0, 96, 96);
    var lGrad = lg.createLinearGradient(48, 8, 48, 88);
    lGrad.addColorStop(0.0, '#ffffff');
    lGrad.addColorStop(0.7, '#e8e2d8');
    lGrad.addColorStop(1.0, '#bfb5a4');
    lg.fillStyle = lGrad;
    lg.beginPath();
    lg.moveTo(48, 8);
    lg.quadraticCurveTo(72, 26, 78, 46);
    lg.quadraticCurveTo(64, 54, 70, 72);
    lg.quadraticCurveTo(54, 68, 48, 84);
    lg.quadraticCurveTo(42, 68, 26, 72);
    lg.quadraticCurveTo(32, 54, 18, 46);
    lg.quadraticCurveTo(24, 26, 48, 8);
    lg.closePath();
    lg.fill();
    // Delicate leaf midrib vein
    lg.strokeStyle = 'rgba(90,72,56,0.35)';
    lg.lineWidth = 2;
    lg.beginPath(); lg.moveTo(48, 16); lg.lineTo(48, 86); lg.stroke();

    var leafSpriteTex = new THREE.CanvasTexture(lc);
    leafSpriteTex.encoding = THREE.sRGBEncoding;
    var leafMat = new THREE.MeshStandardMaterial({
      map: leafSpriteTex,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
      alphaTest: 0.38
    });
    var leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
    leafInst.frustumCulled = false;

    var leafData = [];
    var lDummy = new THREE.Object3D();
    var leafCursor = 160; // Slots 0..159 ambient valley breeze; slots 160..279 dynamic musical wind-flurry pool!
    var lastLeafRippleT = -10;

    for (var i = 0; i < leafCount; i++) {
      var isPool = i >= 160;
      var species = (i % 3 === 0) ? 'tea' : ((i % 3 === 1) ? 'maple' : 'bamboo');
      var col = new THREE.Color();
      if (species === 'maple') {
        col.setHSL(0.015 + Math.random() * 0.055, 0.80, 0.44 + Math.random() * 0.14);
      } else if (species === 'tea') {
        col.setHSL(0.24 + Math.random() * 0.06, 0.62, 0.46 + Math.random() * 0.14);
      } else {
        col.setHSL(0.30 + Math.random() * 0.05, 0.48, 0.36 + Math.random() * 0.12);
      }
      if (leafInst.setColorAt) leafInst.setColorAt(i, col.convertSRGBToLinear());

      leafData.push({
        isPool: isPool,
        active: !isPool,
        floating: false,
        floatAge: 0,
        species: species,
        x: (Math.random() - 0.5) * 62,
        y: isPool ? -99 : (1.5 + Math.random() * 19),
        z: (Math.random() - 0.5) * 52,
        vx: 0.55 + Math.random() * 0.75,
        vy: -0.32 - Math.random() * 0.42,
        vz: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        spin: 1.1 + Math.random() * 2.0,
        scaleX: (species === 'bamboo' ? 0.42 : 0.78) + Math.random() * 0.45,
        scaleY: (species === 'bamboo' ? 1.15 : 0.78) + Math.random() * 0.48
      });
    }
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    group.add(leafInst);

    /* Detach a graceful musical flurry of real 3D leaves from any wind-brushed tree or bridge eave! */
    function spawnBotanicalFlurry(originPos, count, kindHint) {
      if (!originPos || !leafInst.visible) return;
      var n = Math.min(18, count || 10);
      var tmpC = new THREE.Color();
      for (var k = 0; k < n; k++) {
        var idx = leafCursor;
        leafCursor = 160 + ((leafCursor - 160 + 1) % (leafCount - 160));
        var ld = leafData[idx];
        ld.active = true;
        ld.floating = false;
        ld.floatAge = 0;
        ld.x = originPos.x + (Math.random() - 0.5) * 4.5;
        ld.y = originPos.y + (Math.random() - 0.5) * 2.4;
        ld.z = originPos.z + (Math.random() - 0.5) * 4.2;
        // Glide naturally toward the bridge & downstream creek!
        var towardBridge = originPos.x < 0 ? 1.0 : -0.4;
        ld.vx = towardBridge * (1.2 + Math.random() * 1.6) + 0.55;
        ld.vy = -0.35 - Math.random() * 0.52;
        ld.vz = (originPos.z < 10 ? 0.55 : -0.2) + (Math.random() - 0.5) * 0.9;
        ld.phase = Math.random() * Math.PI * 2;
        ld.spin = 1.4 + Math.random() * 2.4;
        if (currentSeason === 'winter') {
          tmpC.setRGB(0.95, 0.97, 1.0);
          ld.scaleX = 0.36 + Math.random() * 0.30; ld.scaleY = ld.scaleX;
        } else if (currentSeason === 'spring') {
          tmpC.setHSL(0.95 + Math.random() * 0.04, 0.64, 0.80 + Math.random() * 0.14);
          ld.scaleX = 0.55 + Math.random() * 0.32; ld.scaleY = ld.scaleX * 1.05;
        } else if (currentSeason === 'summer') {
          tmpC.setHSL(0.29 + Math.random() * 0.05, 0.58, 0.38 + Math.random() * 0.14);
          ld.scaleX = 0.48 + Math.random() * 0.25; ld.scaleY = 1.05 + Math.random() * 0.38;
        } else if (kindHint === 'maple') {
          tmpC.setHSL(0.015 + Math.random() * 0.05, 0.84, 0.46 + Math.random() * 0.12);
          ld.scaleX = 0.85 + Math.random() * 0.45; ld.scaleY = ld.scaleX;
        } else if (kindHint === 'bamboo') {
          tmpC.setHSL(0.28 + Math.random() * 0.06, 0.58, 0.42 + Math.random() * 0.14);
          ld.scaleX = 0.42 + Math.random() * 0.22; ld.scaleY = 1.25 + Math.random() * 0.45;
        } else {
          tmpC.setHSL(0.23 + Math.random() * 0.06, 0.66, 0.48 + Math.random() * 0.14);
          ld.scaleX = 0.68 + Math.random() * 0.38; ld.scaleY = 0.85 + Math.random() * 0.42;
        }
        if (leafInst.setColorAt) {
          leafInst.setColorAt(idx, tmpC.convertSRGBToLinear());
          leafInst.instanceColor.needsUpdate = true;
        }
      }
    }

    /* ---------- 4B. Lightweight GPU Spring Rain Layer (烟雨春丝 · 1 Draw Call, Visible ONLY in Spring!) ---------- */
    var rainCount = 340;
    var rPos = new Float32Array(rainCount * 2 * 3);
    var rSeed = new Float32Array(rainCount * 2 * 3);
    for (var ri = 0; ri < rainCount; ri++) {
      var rx = (Math.random() - 0.5) * 76;
      var ry = Math.random() * 28;
      var rz = -30 + Math.random() * 78;
      var spd = 16.0 + Math.random() * 8.0;
      var ph = Math.random() * 10.0;
      for (var re2 = 0; re2 < 2; re2++) {
        var vi = ri * 2 + re2;
        rPos[vi * 3] = rx; rPos[vi * 3 + 1] = ry; rPos[vi * 3 + 2] = rz;
        rSeed[vi * 3] = re2; rSeed[vi * 3 + 1] = spd; rSeed[vi * 3 + 2] = ph;
      }
    }
    var rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    rainGeo.setAttribute('aSeed', new THREE.BufferAttribute(rSeed, 3));
    var rainMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.0 }
      },
      vertexShader: [
        'attribute vec3 aSeed;',
        'uniform float uTime;',
        'varying float vEnd;',
        'void main() {',
        '  vEnd = aSeed.x;',
        '  float fall = mod(position.y - uTime * aSeed.y + aSeed.z * 7.0, 28.0);',
        '  vec3 p = vec3(position.x + vEnd * 0.14, fall + vEnd * 1.15, position.z + vEnd * 0.06);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'uniform float uOpacity;',
        'varying float vEnd;',
        'void main() {',
        '  float a = (0.25 + 0.75 * (1.0 - vEnd)) * uOpacity;',
        '  if (a < 0.005) discard;',
        '  gl_FragColor = vec4(0.82, 0.90, 0.93, a);',
        '}'
      ].join('\n')
    });
    var rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.frustumCulled = false;
    rainLines.visible = false;
    group.add(rainLines);

    /* Recolor & reshape the 280 existing 3D leaf instances for Spring Petals / Summer Leaves / Autumn Maples / Winter Snowflakes! */
    var currentSeason = 'autumn'; // 'spring' | 'summer' | 'autumn' | 'winter'
    var curSnowVal = 0.0;
    var curAutumnVal = 1.0;
    var curSpringVal = 0.0;
    var lastRainRippleT = -10;

    function applyParticleSeason(season) {
      var tmpC = new THREE.Color();
      if (season === 'winter') {
        leafMat.emissive.setHex(0x88a4c4);
        leafMat.emissiveIntensity = 0.55;
      } else if (season === 'spring') {
        leafMat.emissive.setHex(0x4a242c);
        leafMat.emissiveIntensity = 0.04;
      } else {
        leafMat.emissive.setHex(0x000000);
        leafMat.emissiveIntensity = 0.0;
      }

      for (var i = 0; i < leafCount; i++) {
        var ld = leafData[i];
        if (season === 'spring') {
          if (i % 4 !== 0) {
            tmpC.setHSL(0.95 + Math.random() * 0.04, 0.44, 0.64 + Math.random() * 0.12);
            ld.scaleX = 0.44 + Math.random() * 0.24; ld.scaleY = 0.48 + Math.random() * 0.26;
          } else {
            tmpC.setHSL(0.26 + Math.random() * 0.05, 0.60, 0.50 + Math.random() * 0.12);
            ld.scaleX = 0.56 + Math.random() * 0.28; ld.scaleY = 0.72 + Math.random() * 0.32;
          }
          ld.vy = -0.26 - Math.random() * 0.30;
          ld.active = !ld.isPool;
        } else if (season === 'summer') {
          tmpC.setHSL(0.28 + Math.random() * 0.06, 0.56, 0.36 + Math.random() * 0.14);
          ld.scaleX = 0.42 + Math.random() * 0.24; ld.scaleY = 1.05 + Math.random() * 0.38;
          ld.vy = -0.30 - Math.random() * 0.36;
          ld.active = (!ld.isPool) && (i % 2 === 0);
        } else if (season === 'winter') {
          tmpC.setRGB(0.92 + Math.random() * 0.08, 0.95 + Math.random() * 0.05, 1.0);
          ld.scaleX = 0.34 + Math.random() * 0.32; ld.scaleY = ld.scaleX;
          ld.vy = -0.58 - Math.random() * 0.48;
          ld.floating = false;
          ld.active = true;
          if (ld.y < -5) {
            ld.x = -32 + Math.random() * 64;
            ld.y = 1.5 + Math.random() * 20;
            ld.z = -24 + Math.random() * 52;
          }
        } else {
          if (i % 3 === 0) tmpC.setHSL(0.24 + Math.random() * 0.06, 0.62, 0.46 + Math.random() * 0.14);
          else if (i % 3 === 1) tmpC.setHSL(0.015 + Math.random() * 0.055, 0.80, 0.44 + Math.random() * 0.14);
          else tmpC.setHSL(0.08 + Math.random() * 0.05, 0.72, 0.46 + Math.random() * 0.14);
          ld.scaleX = 0.72 + Math.random() * 0.42; ld.scaleY = 0.78 + Math.random() * 0.42;
          ld.vy = -0.32 - Math.random() * 0.42;
          ld.active = !ld.isPool;
        }
        if (leafInst.setColorAt) leafInst.setColorAt(i, tmpC.convertSRGBToLinear());
      }
      if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    }

    /* ---------- 5. Pure GPU Glowing Dusk & Night Creek Fireflies (溪畔流萤 · Zero CPU Loop) ---------- */
    var ffCount = 240;
    var ffPos = new Float32Array(ffCount * 3);
    var ffSeedAttr = new Float32Array(ffCount * 3); // phase, speed, size
    for (var fi = 0; fi < ffCount; fi++) {
      ffPos[fi * 3]     = (Math.random() - 0.5) * 62;
      ffPos[fi * 3 + 1] = 0.45 + Math.random() * 5.2;
      ffPos[fi * 3 + 2] = -26 + Math.random() * 64;
      ffSeedAttr[fi * 3]     = Math.random() * Math.PI * 2;
      ffSeedAttr[fi * 3 + 1] = 0.45 + Math.random() * 0.95;
      ffSeedAttr[fi * 3 + 2] = 0.65 + Math.random() * 0.9;
    }
    var ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    ffGeo.setAttribute('aSeed', new THREE.BufferAttribute(ffSeedAttr, 3));

    var ffMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.55 },
        uMusicHigh: { value: 0.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      },
      vertexShader: [
        'attribute vec3 aSeed;',
        'uniform float uTime;',
        'uniform float uMusicHigh;',
        'uniform float uPixelRatio;',
        'varying float vTwinkle;',
        'void main() {',
        '  float ph = aSeed.x;',
        '  float sp = aSeed.y;',
        '  vec3 p = position;',
        '  p.x += sin(uTime * sp + ph) * 2.3;',
        '  p.y += sin(uTime * sp * 1.4 + ph * 2.0) * (0.95 + uMusicHigh * 0.6);',
        '  p.z += cos(uTime * sp * 0.8 + ph) * 2.3;',
        '  vTwinkle = 0.45 + 0.55 * sin(uTime * (2.4 + sp) + ph * 3.0) + uMusicHigh * 0.35;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  float dist = max(3.0, -mv.z);',
        '  gl_PointSize = clamp(aSeed.z * (2.2 + uMusicHigh * 0.9) * uPixelRatio * (32.0 / dist), 1.1, 7.5);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'uniform float uOpacity;',
        'varying float vTwinkle;',
        'void main() {',
        '  vec2 c = gl_PointCoord - vec2(0.5);',
        '  float r2 = dot(c, c);',
        '  if (r2 > 0.25) discard;',
        '  float glow = exp(-r2 * 22.0);',
        '  vec3 col = mix(vec3(0.86, 0.58, 0.22), vec3(0.98, 0.84, 0.52), glow);',
        '  gl_FragColor = vec4(col * 0.92, glow * clamp(vTwinkle, 0.0, 1.0) * uOpacity * 0.78);',
        '}'
      ].join('\n')
    });
    var fireflies = new THREE.Points(ffGeo, ffMat);
    fireflies.frustumCulled = false;
    group.add(fireflies);

    /* ---------- 5B. 3D Deep-Space Starfield & Rotating Galactic Stardust Ring (星海浮桥专用) ---------- */
    var cosmosGroup = new THREE.Group();
    cosmosGroup.name = 'DeepSpaceCosmos';
    cosmosGroup.visible = false;

    // 1) 6,000 3D Full-Sphere Parallax Stars (cyan, gold, rose, lavender, sapphire)
    var starCount = 1800;
    var starPos = new Float32Array(starCount * 3);
    var starCol = new Float32Array(starCount * 3);
    var starMeta = new Float32Array(starCount * 2); // size, phase
    var starPalette = [
      new THREE.Color(0xd8e4f6), new THREE.Color(0xf2efe8),
      new THREE.Color(0xaec4e2), new THREE.Color(0xe6dfd0),
      new THREE.Color(0xc2d4ec), new THREE.Color(0xffffff)
    ];
    for (var si = 0; si < starCount; si++) {
      var u = Math.random();
      var v = Math.random();
      var theta = u * Math.PI * 2.0;
      var phi = Math.acos(2.0 * v - 1.0);
      var rad = 72.0 + Math.pow(Math.random(), 0.7) * 290.0;
      starPos[si * 3]     = rad * Math.sin(phi) * Math.cos(theta);
      starPos[si * 3 + 1] = rad * Math.cos(phi);
      starPos[si * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
      var sc = starPalette[si % starPalette.length];
      starCol[si * 3] = sc.r; starCol[si * 3 + 1] = sc.g; starCol[si * 3 + 2] = sc.b;
      starMeta[si * 2] = 0.55 + Math.pow(Math.random(), 4.0) * 1.45;
      starMeta[si * 2 + 1] = Math.random() * Math.PI * 2.0;
    }
    var starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aColor',   new THREE.BufferAttribute(starCol, 3));
    starGeo.setAttribute('aMeta',    new THREE.BufferAttribute(starMeta, 2));
    var starMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      },
      vertexShader: [
        'attribute vec3 aColor;',
        'attribute vec2 aMeta;',
        'uniform float uTime;',
        'uniform float uPixelRatio;',
        'varying vec3 vCol;',
        'varying float vTw;',
        'void main() {',
        '  vCol = aColor;',
        '  vTw = 0.55 + 0.45 * sin(uTime * (1.8 + aMeta.x * 0.4) + aMeta.y * 5.0);',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  gl_PointSize = clamp(aMeta.x * uPixelRatio * (115.0 / max(25.0, -mv.z)), 0.8, 2.8);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'uniform float uOpacity;',
        'varying vec3 vCol;',
        'varying float vTw;',
        'void main() {',
        '  vec2 c = gl_PointCoord - vec2(0.5);',
        '  float r2 = dot(c, c);',
        '  if (r2 > 0.25) discard;',
        '  float g = exp(-r2 * 28.0);',
        '  gl_FragColor = vec4(vCol, g * vTw * uOpacity * 0.72);',
        '}'
      ].join('\n')
    });
    var starPoints = new THREE.Points(starGeo, starMat);
    starPoints.frustumCulled = false;
    cosmosGroup.add(starPoints);

    // 2) 6,500-Particle Tilted Galactic Stardust Halo Ring encircling the floating bridge
    var ringCount = 1; // V22: Removed noisy 6500-dot stardust ring for pure obsidian planetarium clarity!
    var rPos = new Float32Array(ringCount * 3);
    var rCol = new Float32Array(ringCount * 3);
    var rMeta = new Float32Array(ringCount * 2);
    var tmpC = new THREE.Color();
    for (var ri = 0; ri < ringCount; ri++) {
      var ang = Math.random() * Math.PI * 2.0;
      var band = Math.random();
      var rDist = 42.0 + band * 48.0 + (Math.random() - 0.5) * 6.0;
      var ySpread = (Math.random() - 0.5) * (3.5 + band * 8.0);
      rPos[ri * 3]     = Math.cos(ang) * rDist;
      rPos[ri * 3 + 1] = 6.0 + ySpread;
      rPos[ri * 3 + 2] = Math.sin(ang) * rDist;
      // Restrained silver-slate cosmic dust halo (zero color clutter)
      tmpC.setHSL(0.60, 0.14, 0.52 + band * 0.18);
      rCol[ri * 3] = tmpC.r; rCol[ri * 3 + 1] = tmpC.g; rCol[ri * 3 + 2] = tmpC.b;
      rMeta[ri * 2] = 1.8 + Math.random() * 4.2;
      rMeta[ri * 2 + 1] = ang;
    }
    var galGeo = new THREE.BufferGeometry();
    galGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    galGeo.setAttribute('aColor',   new THREE.BufferAttribute(rCol, 3));
    galGeo.setAttribute('aMeta',    new THREE.BufferAttribute(rMeta, 2));
    var galMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uBass: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      },
      vertexShader: [
        'attribute vec3 aColor;',
        'attribute vec2 aMeta;',
        'uniform float uTime;',
        'uniform float uBass;',
        'uniform float uPixelRatio;',
        'varying vec3 vCol;',
        'varying float vAlpha;',
        'void main() {',
        '  vec3 p = position;',
        '  p.y += sin(aMeta.y * 4.0 + uTime * 0.65) * (1.2 + uBass * 2.5);',
        '  vCol = aColor;',
        '  vAlpha = 0.28 + 0.24 * sin(uTime * 1.5 + aMeta.y * 6.0) + uBass * 0.25;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_PointSize = clamp(aMeta.x * (1.0 + uBass * 0.45) * uPixelRatio * (110.0 / max(15.0, -mv.z)), 1.4, 14.0);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'uniform float uOpacity;',
        'varying vec3 vCol;',
        'varying float vAlpha;',
        'void main() {',
        '  vec2 c = gl_PointCoord - vec2(0.5);',
        '  float r2 = dot(c, c);',
        '  if (r2 > 0.25) discard;',
        '  float g = exp(-r2 * 14.0);',
        '  gl_FragColor = vec4(vCol * 0.92, g * vAlpha * uOpacity);',
        '}'
      ].join('\n')
    });
    var galaxyRing = new THREE.Points(galGeo, galMat);
    galaxyRing.visible = false;
    cosmosGroup.add(galaxyRing);

    /* ---------- 5C. High-Craft 360° Orbital Solar System Surrounding the Bridge (GLSL Planetarium CGI) ---------- */
    var GLSL_NOISE_3D = [
      'float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123); }',
      'float noise3(vec3 p) {',
      '  vec3 i = floor(p), f = fract(p);',
      '  f = f * f * (3.0 - 2.0 * f);',
      '  return mix(',
      '    mix(mix(hash3(i), hash3(i+vec3(1,0,0)), f.x), mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), f.x), f.y),',
      '    mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), f.x), mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), f.x), f.y),',
      '    f.z);',
      '}',
      'float fbm3(vec3 p) {',
      '  float v = 0.0, a = 0.5;',
      '  for (int i = 0; i < 5; i++) { v += a * noise3(p); p = p * 2.04 + vec3(1.7, -2.3, 1.1); a *= 0.5; }',
      '  return v;',
      '}'
    ].join('\n');

    var planetCommonVert = [
      'varying vec3 vObjPos;',
      'varying vec3 vWorldPos;',
      'varying vec3 vWorldNormal;',
      'void main() {',
      '  vObjPos = normalize(position);',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vWorldPos = wp.xyz;',
      '  vWorldNormal = normalize(mat3(modelMatrix) * normal);',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}'
    ].join('\n');

    /* Reusable Physically-Inspired 3D Fresnel Atmospheric Scattering Shell */
    function createAtmosphereShellMat(colorHex, power, intensity) {
      return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(colorHex) },
          uPower: { value: power || 3.4 },
          uIntensity: { value: intensity || 1.15 },
          uPulse: { value: 0.0 },
          uColorMix: { value: 0.0 },
          uSunPos: { value: new THREE.Vector3(3.8, 31.4, -43.6) }
        },
        vertexShader: planetCommonVert,
        fragmentShader: [
          'precision highp float;',
          'varying vec3 vWorldPos;',
          'varying vec3 vWorldNormal;',
          'uniform vec3 uColor;',
          'uniform float uPower;',
          'uniform float uIntensity;',
          'uniform float uPulse;',
          'uniform float uColorMix;',
          'uniform vec3 uSunPos;',
          'void main() {',
          '  vec3 N = normalize(vWorldNormal);',
          '  vec3 V = normalize(cameraPosition - vWorldPos);',
          '  vec3 L = normalize(uSunPos - vWorldPos);',
          '  float rim = pow(clamp(1.0 - max(0.0, dot(-N, V)), 0.0, 1.0), uPower);',
          '  float daySide = 0.45 + 0.55 * clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);',
          '  vec3 col = mix(vec3(0.56, 0.62, 0.72), uColor * 1.25, uColorMix);',
          '  float strength = mix(0.14, uIntensity + uPulse * 1.05, uColorMix);',
          '  float a = rim * daySide * strength;',
          '  if (a < 0.004) discard;',
          '  gl_FragColor = vec4(col, clamp(a, 0.0, 0.94));',
          '}'
        ].join('\n')
      });
    }

    /* High-Craft 3D Spherical Procedural Planet Surface Shader (Zero UV Seams, Dynamic Sun Terminator!) */
    function createProceduralPlanetMat(kindIdx, rimColorHex) {
      return new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPulse: { value: 0 },
          uColorMix: { value: 0 },
          uKind: { value: kindIdx },
          uSunPos: { value: new THREE.Vector3(3.8, 31.4, -43.6) },
          uRimColor: { value: new THREE.Color(rimColorHex) }
        },
        vertexShader: planetCommonVert,
        fragmentShader: [
          'precision highp float;',
          'varying vec3 vObjPos;',
          'varying vec3 vWorldPos;',
          'varying vec3 vWorldNormal;',
          'uniform float uTime;',
          'uniform float uPulse;',
          'uniform float uColorMix;',
          'uniform int uKind;',
          'uniform vec3 uSunPos;',
          'uniform vec3 uRimColor;',
          GLSL_NOISE_3D,

          'void main() {',
          '  vec3 p = normalize(vObjPos);',
          '  vec3 N = normalize(vWorldNormal);',
          '  vec3 V = normalize(cameraPosition - vWorldPos);',
          '  vec3 L = normalize(uSunPos - vWorldPos);',
          '  float ndl = dot(N, L);',
          '  float day = smoothstep(-0.18, 0.25, ndl);',
          '  float diff = max(0.0, ndl);',
          '  float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.2);',

          '  vec3 albedo = vec3(0.5);',
          '  float specAmt = 0.0;',
          '  vec3 emissive = vec3(0.0);',
          '  float microBump = 0.0;',

          '  if (uKind == 0) {',
          '    // MERCURY: Multi-scale rocky impact craters & metallic basalt ridges',
          '    float base = fbm3(p * 4.2);',
          '    float cr1 = abs(noise3(p * 11.0) - 0.5) * 2.0;',
          '    float cr2 = abs(noise3(p * 24.0 + 3.1) - 0.5) * 2.0;',
          '    float craterRim = smoothstep(0.18, 0.28, cr1) * (1.0 - smoothstep(0.28, 0.42, cr1));',
          '    albedo = mix(vec3(0.26, 0.24, 0.23), vec3(0.68, 0.63, 0.57), clamp(base * 0.85 + craterRim * 0.45, 0.0, 1.0));',
          '    albedo *= 0.82 + 0.30 * cr2;',
          '    microBump = (craterRim - 0.3) * 0.55;',
          '    specAmt = 0.14;',
          '  } else if (uKind == 1) {',
          '    // VENUS: Domain-warped super-rotating golden sulfuric cloud vortices',
          '    vec3 q = p * 3.2 + vec3(uTime * 0.04, 0.0, -uTime * 0.03);',
          '    float w = fbm3(q);',
          '    float swirl = fbm3(vec3(p.x * 2.4 + w * 2.1, p.y * 5.8 + w * 1.4, p.z * 2.4 - w * 1.8));',
          '    albedo = mix(vec3(0.68, 0.36, 0.14), vec3(0.98, 0.80, 0.46), smoothstep(0.22, 0.78, swirl));',
          '    albedo = mix(albedo, vec3(1.0, 0.94, 0.78), smoothstep(0.72, 0.92, swirl) * 0.55);',
          '    emissive = albedo * 0.12;',
          '  } else if (uKind == 2) {',
          '    // EARTH: Procedural continents, deep specular sapphire ocean, polar ice caps & night city lights!',
          '    float cont = fbm3(p * 2.6 + vec3(1.2, 0.4, -0.8));',
          '    float detail = fbm3(p * 9.5);',
          '    float landMask = smoothstep(0.49, 0.54, cont);',
          '    float polar = smoothstep(0.76, 0.88, abs(p.y) + (detail - 0.5) * 0.14);',
          '    vec3 ocean = mix(vec3(0.02, 0.12, 0.38), vec3(0.05, 0.32, 0.58), smoothstep(0.32, 0.50, cont));',
          '    vec3 land  = mix(vec3(0.11, 0.36, 0.16), vec3(0.56, 0.48, 0.28), smoothstep(0.56, 0.78, cont + detail * 0.2));',
          '    land = mix(land, vec3(0.48, 0.44, 0.40), smoothstep(0.74, 0.88, detail));',
          '    albedo = mix(ocean, land, landMask);',
          '    albedo = mix(albedo, vec3(0.92, 0.96, 1.0), polar);',
          '    specAmt = (1.0 - landMask) * (1.0 - polar) * 0.85;',
          '    microBump = landMask * (detail - 0.5) * 0.4;',
          '    // Glowing golden coastal city lights on the night hemisphere!',
          '    float nightMask = smoothstep(0.12, -0.22, ndl);',
          '    float coast = smoothstep(0.48, 0.55, cont) * (1.0 - smoothstep(0.58, 0.72, cont));',
          '    float cities = smoothstep(0.66, 0.84, noise3(p * 28.0)) * coast * (1.0 - polar);',
          '    emissive = vec3(1.0, 0.72, 0.28) * cities * nightMask * 1.85;',
          '  } else if (uKind == 4) {',
          '    // MARS: Rusty terracotta canyonlands, dark basalt basins & crisp white polar caps',
          '    float t1 = fbm3(p * 3.4 + vec3(-0.7, 0.9, 1.5));',
          '    float t2 = fbm3(p * 12.0);',
          '    float polarM = smoothstep(0.82, 0.91, abs(p.y) + (t2 - 0.5) * 0.10);',
          '    albedo = mix(vec3(0.42, 0.13, 0.07), vec3(0.84, 0.36, 0.18), smoothstep(0.28, 0.74, t1));',
          '    albedo = mix(albedo, vec3(0.92, 0.58, 0.34), smoothstep(0.65, 0.88, t2) * 0.45);',
          '    albedo = mix(albedo, vec3(0.95, 0.92, 0.90), polarM);',
          '    microBump = (t2 - 0.5) * 0.5;',
          '  } else if (uKind == 5) {',
          '    // JUPITER: Animated curl-warped gas bands + swirling Great Red Spot vortex!',
          '    float turb = fbm3(vec3(p.x * 4.5 + uTime * 0.03, p.y * 10.0, p.z * 4.5));',
          '    float lat = p.y * 8.5 + (turb - 0.5) * 1.45;',
          '    float band = 0.5 + 0.5 * sin(lat * 3.14159);',
          '    float band2 = 0.5 + 0.5 * cos(lat * 6.28318 + turb * 2.2);',
          '    vec3 cream = vec3(0.94, 0.86, 0.72);',
          '    vec3 ochre = vec3(0.78, 0.44, 0.22);',
          '    vec3 rust  = vec3(0.56, 0.22, 0.13);',
          '    albedo = mix(ochre, cream, smoothstep(0.25, 0.75, band));',
          '    albedo = mix(albedo, rust, smoothstep(0.55, 0.92, band2) * 0.52);',
          '    // Great Red Spot positioned cleanly on southern tropical belt',
          '    vec3 spotCenter = normalize(vec3(0.65, -0.28, 0.70));',
          '    vec3 dp = p - spotCenter;',
          '    float spotD = length(vec3(dp.x * 1.2, dp.y * 2.6, dp.z * 1.2));',
          '    float spotMask = smoothstep(0.32, 0.06, spotD);',
          '    float spotSwirl = 0.5 + 0.5 * sin(spotD * 26.0 - uTime * 0.9);',
          '    albedo = mix(albedo, mix(vec3(0.76, 0.18, 0.10), vec3(0.96, 0.48, 0.24), spotSwirl), spotMask * 0.92);',
          '  } else if (uKind == 6) {',
          '    // SATURN: Silky golden-champagne banded gas giant',
          '    float wS = fbm3(vec3(p.x * 3.0, p.y * 9.0, p.z * 3.0));',
          '    float bS = 0.5 + 0.5 * sin((p.y * 10.5 + wS * 0.65) * 3.14159);',
          '    albedo = mix(vec3(0.74, 0.58, 0.36), vec3(0.97, 0.89, 0.68), bS);',
          '    albedo = mix(albedo, vec3(0.56, 0.50, 0.44), smoothstep(0.78, 0.96, abs(p.y)) * 0.55);',
          '  } else {',
          '    // NEPTUNE: Deep royal sapphire & turquoise swirling storms + bright methane cirrus streaks',
          '    float wN = fbm3(vec3(p.x * 3.8 - uTime * 0.04, p.y * 7.5, p.z * 3.8));',
          '    float bN = 0.5 + 0.5 * sin((p.y * 7.0 + wN * 1.2) * 3.14159);',
          '    albedo = mix(vec3(0.05, 0.18, 0.66), vec3(0.14, 0.66, 0.92), bN);',
          '    float cirrus = smoothstep(0.72, 0.88, fbm3(vec3(p.x * 3.0, p.y * 18.0, p.z * 3.0 + uTime * 0.05)));',
          '    albedo = mix(albedo, vec3(0.76, 0.97, 1.0), cirrus * 0.72);',
          '    emissive = vec3(0.06, 0.28, 0.55) * 0.22;',
          '  }',

          '  // Dormant state: sculpted colorless dark moonstone / silver silhouette; Active state: vivid true planet colors!',
          '  float lumA = dot(albedo, vec3(0.299, 0.587, 0.114));',
          '  vec3 stoneAlbedo = vec3(lumA) * vec3(0.42, 0.45, 0.50);',
          '  vec3 activeAlbedo = mix(stoneAlbedo, albedo * 1.12, uColorMix);',

          '  vec3 H = normalize(L + V);',
          '  float spec = pow(max(0.0, dot(N, H)), 42.0) * specAmt * day * (0.25 + 0.75 * uColorMix);',
          '  float shadedDiff = clamp(diff + microBump * 0.34, 0.0, 1.0);',
          '  vec3 ambient = activeAlbedo * mix(vec3(0.16, 0.18, 0.22), vec3(0.24, 0.26, 0.34), uColorMix);',
          '  vec3 lit = ambient + activeAlbedo * shadedDiff * mix(0.68, 1.38, uColorMix) + vec3(1.0, 0.95, 0.85) * spec;',

          '  // Restrained silver rim when dormant -> luminous colored atmospheric halo & self-glow when awakened!',
          '  vec3 rimCol = mix(vec3(0.42, 0.47, 0.55), uRimColor * 1.35, uColorMix);',
          '  lit += rimCol * fresnel * mix(0.26, 0.95 + uPulse * 0.75, uColorMix);',
          '  lit += (emissive + activeAlbedo * 0.34 + uRimColor * 0.24) * uColorMix;',
          '  gl_FragColor = vec4(lit, 1.0);',
          '}'
        ].join('\n')
      });
    }

    /* Separate Rotating Translucent 3D Cloud Sphere for Earth */
    var earthCloudMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColorMix: { value: 0 },
        uSunPos: { value: new THREE.Vector3(3.8, 31.4, -43.6) }
      },
      vertexShader: planetCommonVert,
      fragmentShader: [
        'precision highp float;',
        'varying vec3 vObjPos;',
        'varying vec3 vWorldPos;',
        'varying vec3 vWorldNormal;',
        'uniform float uTime;',
        'uniform float uColorMix;',
        'uniform vec3 uSunPos;',
        GLSL_NOISE_3D,
        'void main() {',
        '  vec3 p = normalize(vObjPos);',
        '  float n = fbm3(p * 4.2 + vec3(uTime * 0.02, 0.0, -uTime * 0.015));',
        '  float cloud = smoothstep(0.50, 0.78, n);',
        '  if (cloud < 0.02) discard;',
        '  vec3 N = normalize(vWorldNormal);',
        '  vec3 L = normalize(uSunPos - vWorldPos);',
        '  float lit = 0.20 + 0.88 * max(0.0, dot(N, L));',
        '  float cGain = mix(0.32, 1.10, uColorMix);',
        '  gl_FragColor = vec4(vec3(0.92, 0.96, 1.0) * lit * cGain, cloud * mix(0.36, 0.82, uColorMix));',
        '}'
      ].join('\n')
    });

    /* Custom GLSL Multi-Band Planetary Ring Shader (Saturn Cassini Division + Ice Shimmer + Planet Shadow!) */
    function createPlanetaryRingMat(isIce) {
      return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uPulse: { value: 0 },
          uColorMix: { value: 0 },
          uIsIce: { value: isIce ? 1.0 : 0.0 }
        },
        vertexShader: [
          'varying vec2 vUv;',
          'varying vec3 vLocal;',
          'void main() {',
          '  vUv = uv;',
          '  vLocal = position;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'precision highp float;',
          'varying vec2 vUv;',
          'varying vec3 vLocal;',
          'uniform float uTime;',
          'uniform float uPulse;',
          'uniform float uColorMix;',
          'uniform float uIsIce;',
          'void main() {',
          '  float r = vUv.x;',
          '  float ang = atan(vLocal.y, vLocal.x);',
          '  float shimmer = 0.85 + 0.15 * sin(ang * 18.0 + r * 40.0 - uTime * 1.4);',
          '  if (uIsIce > 0.5) {',
          '    float bands = sin(r * 38.0) * 0.25 + 0.75;',
          '    float fade = smoothstep(0.0, 0.18, r) * smoothstep(1.0, 0.78, r);',
          '    vec3 colActive = mix(vec3(0.22, 0.76, 1.0), vec3(0.76, 0.96, 1.0), bands);',
          '    vec3 col = mix(vec3(0.38, 0.42, 0.48), colActive * 1.25, uColorMix);',
          '    gl_FragColor = vec4(col * (1.0 + uPulse * 0.55), fade * bands * shimmer * mix(0.22, 0.74, uColorMix));',
          '  } else {',
          '    // Saturn C-Ring, dense B-Ring, dark Cassini Division (0.56..0.64), A-Ring & Encke Gap (0.86)',
          '    float cRing = smoothstep(0.02, 0.18, r) * (1.0 - smoothstep(0.18, 0.22, r)) * 0.32;',
          '    float bRing = smoothstep(0.20, 0.24, r) * (1.0 - smoothstep(0.54, 0.57, r)) * (0.84 + 0.14 * sin(r * 95.0));',
          '    float aRing = smoothstep(0.63, 0.66, r) * (1.0 - smoothstep(0.95, 1.0, r)) * (0.64 + 0.12 * sin(r * 120.0));',
          '    float encke = 1.0 - exp(-pow((r - 0.85) * 65.0, 2.0)) * 0.85;',
          '    float alpha = (cRing + bRing + aRing * encke) * shimmer;',
          '    if (alpha < 0.015) discard;',
          '    vec3 colActive = mix(vec3(0.68, 0.54, 0.36), vec3(0.98, 0.88, 0.66), clamp(bRing + 0.25, 0.0, 1.0));',
          '    colActive += vec3(0.18, 0.32, 0.42) * cRing;',
          '    vec3 col = mix(vec3(0.36, 0.39, 0.44), colActive * 1.22, uColorMix);',
          '    gl_FragColor = vec4(col * (1.0 + uPulse * 0.45), clamp(alpha * mix(0.28, 0.92, uColorMix), 0.0, 0.94));',
          '  }',
          '}'
        ].join('\n')
      });
    }

    /* Animated 3D Boiling Solar Plasma Shader for The Sun (Actor 3) */
    var sunPlasmaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorMix: { value: 0 }
      },
      vertexShader: planetCommonVert,
      fragmentShader: [
        'precision highp float;',
        'varying vec3 vObjPos;',
        'varying vec3 vWorldPos;',
        'varying vec3 vWorldNormal;',
        'uniform float uTime;',
        'uniform float uPulse;',
        'uniform float uColorMix;',
        GLSL_NOISE_3D,
        'void main() {',
        '  vec3 p = normalize(vObjPos);',
        '  vec3 N = normalize(vWorldNormal);',
        '  vec3 V = normalize(cameraPosition - vWorldPos);',
        '  float w = fbm3(p * 3.8 + vec3(uTime * 0.14, -uTime * 0.10, uTime * 0.08));',
        '  float gran = fbm3(p * 9.5 + vec3(w * 1.8 - uTime * 0.18));',
        '  float spots = smoothstep(0.28, 0.14, gran);',
        '  float rim = pow(1.0 - max(0.0, dot(N, V)), 2.2);',
        '  vec3 activeCol = mix(vec3(0.92, 0.24, 0.04), vec3(1.0, 0.66, 0.12), smoothstep(0.24, 0.72, gran));',
        '  activeCol = mix(activeCol, vec3(1.0, 0.95, 0.72), smoothstep(0.66, 0.94, gran + uPulse * 0.22));',
        '  activeCol *= (1.0 - spots * 0.55);',
        '  activeCol += vec3(1.0, 0.52, 0.14) * rim * (0.95 + uPulse * 0.75);',
        '  // Dormant Sun: dramatic eclipsed dark obsidian orb with a crisp cool silver corona rim',
        '  vec3 eclipseCol = vec3(0.06, 0.07, 0.09) + vec3(0.12, 0.14, 0.17) * gran + vec3(0.45, 0.50, 0.58) * rim * 0.75;',
        '  vec3 col = mix(eclipseCol, activeCol * (1.18 + uPulse * 0.32), uColorMix);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });

    /* 3D Equatorial Musical Shockwave Ring (expands around any planet when triggered!) */
    var shockVert = [
      'varying vec2 vUv;',
      'void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
    ].join('\n');
    var shockFrag = [
      'precision highp float;',
      'varying vec2 vUv;',
      'uniform float uPulse;',
      'uniform vec3 uColor;',
      'void main() {',
      '  vec2 c = vUv * 2.0 - 1.0;',
      '  float r = length(c);',
      '  if (r > 1.0) discard;',
      '  float prog = 1.0 - clamp(uPulse, 0.0, 1.0);',
      '  float ringR = 0.32 + prog * 0.64;',
      '  float ring1 = exp(-pow((r - ringR) * 24.0, 2.0));',
      '  float ring2 = exp(-pow((r - ringR * 0.78) * 32.0, 2.0)) * 0.55;',
      '  float a = (ring1 + ring2) * uPulse * smoothstep(1.0, 0.80, r);',
      '  if (a < 0.005) discard;',
      '  gl_FragColor = vec4(uColor * 1.25, clamp(a, 0.0, 0.88));',
      '}'
    ].join('\n');

    /* 8 Celestial Bodies on 360° Tilted Elliptical Orbits Encircling the Floating Bridge! */
    var SOLAR_SPECS = [
      { idx: 0, kind: 0, name: '水星', rx: 42, rz: 34, ang0: 158, yOff:  2.5, tx:  0.14, tz:  0.10, orbSpd:  0.036, r: 2.2, spin: 0.42, color: 0xd6c7b2, rim: 0xffe4be },
      { idx: 1, kind: 1, name: '金星', rx: 48, rz: 38, ang0: 208, yOff:  1.0, tx: -0.10, tz:  0.16, orbSpd:  0.028, r: 2.9, spin: 0.25, color: 0xffb848, rim: 0xffd078 },
      { idx: 2, kind: 2, name: '地球', rx: 54, rz: 42, ang0: 122, yOff:  8.5, tx:  0.18, tz: -0.08, orbSpd:  0.022, r: 3.5, spin: 0.48, color: 0x38c4ff, rim: 0x4ad4ff, hasClouds: true, moons: [{ r: 0.78, dist: 5.8, spd: 0.85, col: 0xd0d4dc }] },
      { idx: 3, kind: 3, name: '太阳', rx: 58, rz: 44, ang0:  86, yOff: 15.0, tx:  0.12, tz:  0.04, orbSpd:  0.010, r: 6.2, spin: 0.14, color: 0xff8e24, rim: 0xffa838, isSun: true },
      { idx: 4, kind: 4, name: '火星', rx: 46, rz: 36, ang0:  46, yOff:  6.5, tx: -0.15, tz: -0.12, orbSpd:  0.030, r: 2.7, spin: 0.46, color: 0xff5a36, rim: 0xff8258, moons: [{ r: 0.36, dist: 4.1, spd: 1.3, col: 0xb89c8c }] },
      { idx: 5, kind: 5, name: '木星', rx: 56, rz: 44, ang0:  12, yOff:  3.0, tx:  0.12, tz:  0.14, orbSpd:  0.018, r: 4.9, spin: 0.68, color: 0xf4a862, rim: 0xffce8a, moons: [{ r: 0.58, dist: 7.4, spd: 0.95, col: 0xf4d272 }, { r: 0.48, dist: 9.2, spd: 0.62, col: 0xc8d8e6 }] },
      { idx: 6, kind: 6, name: '土星', rx: 52, rz: 42, ang0: -28, yOff:  4.0, tx: -0.14, tz:  0.12, orbSpd:  0.020, r: 3.8, spin: 0.58, color: 0xffd678, rim: 0xffe4a0, oblate: 0.91, ring: 'saturn', moons: [{ r: 0.62, dist: 9.8, spd: 0.55, col: 0xf0b858 }] },
      { idx: 7, kind: 7, name: '海王星', rx: 60, rz: 46, ang0: -125, yOff: 6.0, tx: 0.16, tz: -0.14, orbSpd: 0.016, r: 3.2, spin: 0.44, color: 0x26d8ff, rim: 0x4ae8ff, ring: 'ice' }
    ];

    function evalOrbitPoint(sp, radAng, outVec) {
      var x0 = Math.cos(radAng) * sp.rx;
      var z0 = -Math.sin(radAng) * sp.rz;
      var y1 = -z0 * Math.sin(sp.tx);
      var z1 =  z0 * Math.cos(sp.tx);
      var x2 = x0 * Math.cos(sp.tz) - y1 * Math.sin(sp.tz);
      var y2 = x0 * Math.sin(sp.tz) + y1 * Math.cos(sp.tz);
      outVec.set(x2, 11.0 + sp.yOff + y2, z1);
      return outVec;
    }

    var solarGroup = new THREE.Group();
    solarGroup.name = 'SolarSystemOrchestra';
    var solarActors = [];
    var sphereHiGeo = new THREE.SphereBufferGeometry(1.0, 56, 40);
    var sphereMedGeo = new THREE.SphereBufferGeometry(1.0, 24, 18);
    var shockPlaneGeo = new THREE.PlaneBufferGeometry(1.0, 1.0);
    var sunPosLive = new THREE.Vector3(3.8, 31.4, -43.6);

    // Real warm solar PointLight casting dramatic golden illumination onto the floating bridge!
    var solarPointLight = new THREE.PointLight(0xffb45c, 2.2, 160, 1.4);
    solarPointLight.position.copy(sunPosLive);
    solarGroup.add(solarPointLight);

    SOLAR_SPECS.forEach(function (sp) {
      // 1) Delicate 360° glowing 3D elliptical orbital track encircling the bridge
      var trackPts = [];
      for (var ti = 0; ti <= 128; ti++) {
        trackPts.push(evalOrbitPoint(sp, (ti / 128) * Math.PI * 2.0, new THREE.Vector3()));
      }
      var trackGeo = new THREE.BufferGeometry().setFromPoints(trackPts);
      var trackMat = new THREE.LineBasicMaterial({
        color: 0x8090a6,
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending
      });
      var trackLine = new THREE.Line(trackGeo, trackMat);
      solarGroup.add(trackLine);

      // 2) Planet Assembly Group
      var pGroup = new THREE.Group();
      var startAng = sp.ang0 * Math.PI / 180.0;
      evalOrbitPoint(sp, startAng, pGroup.position);

      var bodyMat = sp.isSun ? sunPlasmaMat : createProceduralPlanetMat(sp.kind, sp.rim);
      var mesh = new THREE.Mesh(sphereHiGeo, bodyMat);
      var sy = sp.oblate ? sp.r * sp.oblate : sp.r;
      mesh.scale.set(sp.r, sy, sp.r);
      pGroup.add(mesh);

      // 3) Separate Translucent Cloud Layer for Earth
      var cloudMesh = null;
      if (sp.hasClouds) {
        cloudMesh = new THREE.Mesh(sphereHiGeo, earthCloudMat);
        cloudMesh.scale.setScalar(sp.r * 1.022);
        pGroup.add(cloudMesh);
      }

      // 4) True 3D Fresnel Atmospheric Scattering Shell (or Double Volumetric Corona + Solar Flare Arcs for Sun!)
      var atmoMat = createAtmosphereShellMat(sp.rim, sp.isSun ? 2.4 : 3.2, sp.isSun ? 1.45 : 1.05);
      var atmoShell = new THREE.Mesh(sphereMedGeo, atmoMat);
      atmoShell.scale.setScalar(sp.r * (sp.isSun ? 1.28 : 1.11));
      pGroup.add(atmoShell);

      var outerCorMat = null;
      var flareGroup = null;
      var flareMat = null;
      if (sp.isSun) {
        outerCorMat = createAtmosphereShellMat(0xff5218, 3.8, 0.95);
        var outerCorona = new THREE.Mesh(sphereMedGeo, outerCorMat);
        outerCorona.scale.setScalar(sp.r * 1.62);
        pGroup.add(outerCorona);

        // 3D Looping Solar Prominence Arcs erupting only when Sun awakens!
        flareGroup = new THREE.Group();
        flareMat = new THREE.MeshBasicMaterial({
          color: 0xffaa38, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending
        });
        for (var fi = 0; fi < 4; fi++) {
          var fa = (fi / 4) * Math.PI * 2.0;
          var fc = new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.cos(fa) * sp.r * 0.96, -sp.r * 0.25, Math.sin(fa) * sp.r * 0.96),
            new THREE.Vector3(Math.cos(fa + 0.18) * sp.r * 1.38, sp.r * 0.20, Math.sin(fa + 0.18) * sp.r * 1.38),
            new THREE.Vector3(Math.cos(fa + 0.36) * sp.r * 0.96, sp.r * 0.45, Math.sin(fa + 0.36) * sp.r * 0.96)
          ]);
          var fMesh = new THREE.Mesh(new THREE.TubeBufferGeometry(fc, 18, 0.16, 6, false), flareMat);
          fMesh.rotation.z = fi * 0.75;
          flareGroup.add(fMesh);
        }
        pGroup.add(flareGroup);
      }

      // 5) Custom GLSL Multi-Band Planetary Rings (Saturn & Neptune)
      var ringMat = null;
      if (sp.ring) {
        var innerR = sp.ring === 'saturn' ? sp.r * 1.34 : sp.r * 1.38;
        var outerR = sp.ring === 'saturn' ? sp.r * 2.48 : sp.r * 1.92;
        var rGeo = new THREE.RingBufferGeometry(innerR, outerR, 96);
        var rPosA = rGeo.attributes.position;
        var rUvA  = rGeo.attributes.uv;
        for (var vi = 0; vi < rPosA.count; vi++) {
          var rad = Math.hypot(rPosA.getX(vi), rPosA.getY(vi));
          rUvA.setXY(vi, (rad - innerR) / (outerR - innerR), 0.5);
        }
        ringMat = createPlanetaryRingMat(sp.ring === 'ice');
        var ringMesh = new THREE.Mesh(rGeo, ringMat);
        ringMesh.rotation.set(Math.PI * 0.38, 0.18, sp.ring === 'ice' ? -0.42 : 0.26);
        pGroup.add(ringMesh);
      }

      // 6) Orbiting 3D Moons (Earth's Moon, Mars's Phobos, Jupiter's Io & Europa, Saturn's Titan!)
      var moonPivots = [];
      if (sp.moons) {
        sp.moons.forEach(function (mn, mIdx) {
          var piv = new THREE.Group();
          piv.rotation.set(0.24 * (mIdx + 1), mIdx * 2.1, -0.16);
          var mMesh = new THREE.Mesh(
            sphereMedGeo,
            new THREE.MeshStandardMaterial({
              color: 0x6c727e, roughness: 0.85, metalness: 0.06,
              emissive: new THREE.Color(mn.col), emissiveIntensity: 0.0
            })
          );
          mMesh.scale.setScalar(mn.r);
          mMesh.position.set(mn.dist, 0, 0);
          piv.add(mMesh);
          pGroup.add(piv);
          moonPivots.push({ pivot: piv, spd: mn.spd, mat: mMesh.material, activeCol: new THREE.Color(mn.col) });
        });
      }

      // 7) Expanding 3D Equatorial Musical Shockwave Ring
      var shockMat = new THREE.ShaderMaterial({
        uniforms: {
          uPulse: { value: 0.0 },
          uColor: { value: new THREE.Color(sp.rim) }
        },
        vertexShader: shockVert,
        fragmentShader: shockFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
      var shockMesh = new THREE.Mesh(shockPlaneGeo, shockMat);
      shockMesh.rotation.x = Math.PI * 0.44;
      shockMesh.scale.setScalar(sp.r * (sp.isSun ? 4.8 : 4.2));
      pGroup.add(shockMesh);

      solarGroup.add(pGroup);
      solarActors.push({
        idx: sp.idx,
        spec: sp,
        name: sp.name,
        isSun: !!sp.isSun,
        group: pGroup,
        mesh: mesh,
        bodyMat: bodyMat,
        cloudMesh: cloudMesh,
        atmoMat: atmoMat,
        outerCorMat: outerCorMat,
        ringMat: ringMat,
        shockMat: shockMat,
        flareGroup: flareGroup,
        flareMat: flareMat,
        trackMat: trackMat,
        activeColor: new THREE.Color(sp.color),
        moonPivots: moonPivots,
        baseR: sp.r,
        oblate: sp.oblate || 1.0,
        angle: startAng,
        bounce: 0,
        vel: 0,
        pulse: 0,
        colorGlow: 0,
        colorTarget: 0
      });
    });

    cosmosGroup.add(solarGroup);
    group.add(cosmosGroup);

    scene.add(group);

    /* ---------- 6. Pre-bake PMREM IBL Environments for Each Mood ---------- */
    var envMaps = {};
    var currentMood = 'dusk';
    var targetMood = 'dusk';
    var curSunDir = new THREE.Vector3(-0.62, 0.24, -0.74).normalize();
    var tgtSunDir = curSunDir.clone();

    /* ---------- 6B. Seamless 360° AI Panoramic Skybox Loader (textures/sky_*.jpg) ---------- */
    var panoTextures = {};
    var panoReady = {};
    var panoMode = 'full'; // 'full' (Photographic 360° Vista Default) | 'hybrid' (3D Peaks + Skybox) | 'real' (Sixi Valley) | 'off'
    var cosmosBackdrop = 'obsidian'; // 'obsidian' (clean pure space) | 'galaxy' | 'oriental'
    var texLoader = new THREE.TextureLoader();

    var PANO_FILES = {
      dusk:       'textures/sky_dusk.jpg',
      dawn:       'textures/sky_dawn.jpg',
      night:      'textures/sky_night.jpg',
      winter:     'textures/sky_winter.jpg',
      spring:     'textures/sky_spring.jpg',
      realValley: 'textures/sky_real_valley.jpg',
      cosmos:     'textures/sky_cosmos.jpg',
      oriental:   'textures/sky_oriental.jpg'
    };

    var panoLoading = {};
    function ensurePanoLoaded(k) {
      if (!k || !PANO_FILES[k] || panoReady[k] || panoLoading[k]) return;
      panoLoading[k] = true;
      texLoader.load(
        PANO_FILES[k],
        function (tex) {
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.anisotropy = 2;
          panoTextures[k] = tex;
          panoReady[k] = true;
          panoLoading[k] = false;
          syncActivePanoTexture();
        },
        undefined,
        function () {
          panoReady[k] = false;
          panoLoading[k] = false;
        }
      );
    }

    function getPanoKeyForMood(m) {
      if (m === 'cosmos') {
        if (cosmosBackdrop === 'obsidian') return null;
        return cosmosBackdrop === 'oriental' ? 'oriental' : 'cosmos';
      }
      if (currentSeason === 'winter' && m !== 'night') return 'winter';
      if (currentSeason === 'spring' && m !== 'night') return 'spring';
      if (panoMode === 'real') return 'realValley';
      if (m === 'noon') return 'realValley';
      return PANO_FILES[m] ? m : null;
    }

    function syncActivePanoTexture() {
      if (typeof syncActiveBackdrop === 'function') syncActiveBackdrop();
      var pk = getPanoKeyForMood(targetMood);
      if (!pk) return;
      if (panoReady[pk] && panoTextures[pk]) {
        env.skyMat.uniforms.uPanoTex.value = panoTextures[pk];
      } else {
        ensurePanoLoaded(pk);
      }
    }
    ensurePanoLoaded('dusk');

    /* ---------- 6C. Lazy-Loaded 2.5D High-Res Curved Mountain Backdrops (3.3x Sharper than 360° Sphere!) ---------- */
    var backdropCache = {};
    var backdropLoading = {};

    function getBackdropKey(m, s) {
      if (m === 'cosmos') return null;
      if (s === 'winter') {
        // V24: Winter uses TWO dedicated ultra-crisp 360° snow mountain backdrops:
        //   - 清晨 / 正午 -> 'winter' (Snowy_mountain_ranges_in_winter, crisp snow-dusted pine ranges)
        //   - 暮霭 / 夜灯 -> 'winter_dusk' (Snowy_mountain_ridges_at_twilight, twilight glow / moonlit snow peaks!)
        return (m === 'dusk' || m === 'night') ? 'winter_dusk' : 'winter';
      }
      if (m === 'night') return 'night';
      if (s === 'summer') return 'summer';
      if (s === 'spring') return 'spring';
      if (m === 'noon') return 'summer';
      return 'dusk';
    }

    function ensureBackdropLoaded(key) {
      if (!key || backdropCache[key] || backdropLoading[key]) return;
      backdropLoading[key] = true;
      var entry = { farC: null, farA: null, midC: null, midA: null, ready: false };
      var done = 0;
      function onPart() {
        done++;
        if (done === 4) {
          entry.ready = true;
          backdropCache[key] = entry;
          backdropLoading[key] = false;
          syncActiveBackdrop();
        }
      }
      function loadTex(url, cb) {
        texLoader.load(url, function (tex) {
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.wrapS = THREE.MirroredRepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.anisotropy = 4;
          cb(tex);
          onPart();
        }, undefined, function () {
          backdropLoading[key] = false;
        });
      }
      loadTex('textures/backdrop_' + key + '_far.jpg',   function (t) { entry.farC = t; });
      loadTex('textures/backdrop_' + key + '_far_a.jpg', function (t) { entry.farA = t; });
      loadTex('textures/backdrop_' + key + '_mid.jpg',   function (t) { entry.midC = t; });
      loadTex('textures/backdrop_' + key + '_mid_a.jpg', function (t) { entry.midA = t; });
    }

    function syncActiveBackdrop() {
      if (!env.backdrops) return;
      var bk = getBackdropKey(targetMood, currentSeason);
      if (!bk) return;
      var ent = backdropCache[bk];
      if (ent && ent.ready) {
        env.backdrops.farMat.uniforms.tColor.value = ent.farC;
        env.backdrops.farMat.uniforms.tAlpha.value = ent.farA;
        env.backdrops.farMat.uniforms.uReady.value = 1.0;
        env.backdrops.midMat.uniforms.tColor.value = ent.midC;
        env.backdrops.midMat.uniforms.tAlpha.value = ent.midA;
        env.backdrops.midMat.uniforms.uReady.value = 1.0;
      } else {
        ensureBackdropLoaded(bk);
      }
    }
    ensureBackdropLoaded('dusk');

    function setPanoMode(mode) {
      if (mode !== 'hybrid' && mode !== 'real' && mode !== 'off' && mode !== 'full') return;
      panoMode = mode;
      syncActivePanoTexture();
    }

    function setCosmosBackdrop(style) {
      if (style !== 'obsidian' && style !== 'galaxy' && style !== 'oriental') return;
      cosmosBackdrop = style;
      syncActivePanoTexture();
    }

    function setSeason(season) {
      if (season !== 'spring' && season !== 'summer' && season !== 'autumn' && season !== 'winter') return;
      currentSeason = season;
      if (env.ensureSeasonalTextures) env.ensureSeasonalTextures(season);
      if (season === 'spring') ensurePanoLoaded('spring');
      if (env.setFoliageSeason) env.setFoliageSeason(season);
      applyParticleSeason(season);
      syncActivePanoTexture();
      var baseLp = PRESETS[targetMood] ? PRESETS[targetMood].lanternPower : 1.0;
      bridge.state.lanternPower = season === 'winter' ? Math.max(baseLp + 0.42, 0.85) : baseLp;
    }
    if (env.ensureSeasonalTextures) env.ensureSeasonalTextures('autumn');
    setTimeout(function () { try { getEnvMap('cosmos'); ensurePanoLoaded('cosmos'); } catch (e) {} }, 1800);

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
      var isCos = p.cosmosMode ? 1.0 : 0.0;
      if (env.skyMat.uniforms.uCosmosMode) env.skyMat.uniforms.uCosmosMode.value = isCos;
      if (env.waterMat.uniforms.uCosmosMode) env.waterMat.uniforms.uCosmosMode.value = isCos;
      if (env.setCosmosMode) env.setCosmosMode(isCos > 0.5);
      bridge.state.cosmosMode = isCos > 0.5;
      cosmosGroup.visible = isCos > 0.5;
      leafInst.visible = isCos < 0.5;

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
      ffMat.uniforms.uOpacity.value = p.fireflyOpacity;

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
      bridge.state.lanternPower = (currentSeason === 'winter' && name !== 'cosmos')
        ? Math.max(PRESETS[name].lanternPower + 0.42, 0.85)
        : PRESETS[name].lanternPower;
      var isCos = name === 'cosmos';
      bridge.state.cosmosMode = isCos;
      if (env.setCosmosMode) env.setCosmosMode(isCos);
      leafInst.visible = !isCos;
      syncActivePanoTexture();
    }

    function update(time, dt, musicFrame) {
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
      var tgtCosmos = p.cosmosMode ? 1.0 : 0.0;
      if (su.uCosmosMode) su.uCosmosMode.value += (tgtCosmos - su.uCosmosMode.value) * k;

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
      if (wu.uMusicBass) wu.uMusicBass.value = musicFrame ? (musicFrame.bass || 0) : 0;
      if (wu.uMusicMid)  wu.uMusicMid.value  = musicFrame ? (musicFrame.mid  || 0) : 0;
      if (wu.uMusicHigh) wu.uMusicHigh.value = musicFrame ? (musicFrame.high || 0) : 0;
      if (wu.uArtMode && post) wu.uArtMode.value = post.artMode || 0;
      if (wu.uCosmosMode) wu.uCosmosMode.value += (tgtCosmos - wu.uCosmosMode.value) * k;
      // Animate 3D cosmic starfield & galactic halo ring
      var cosAlpha = su.uCosmosMode ? su.uCosmosMode.value : 0.0;
      cosmosGroup.visible = cosAlpha > 0.01;
      if (cosmosGroup.visible) {
        starMat.uniforms.uTime.value = time;
        starMat.uniforms.uOpacity.value = cosAlpha;
        galMat.uniforms.uTime.value = time;
        galMat.uniforms.uOpacity.value = 0.0;
        galMat.uniforms.uBass.value = musicFrame ? (musicFrame.bass || 0) : 0;
        starPoints.rotation.y = time * 0.006;
        galaxyRing.rotation.y = time * 0.025;

        // Animate 360° Orbital Revolution around Bridge + GLSL Shaders + Musical Shockwave Rings!
        var dSec = Math.min(dt || 0.016, 0.05);
        var mf = musicFrame || null;
        var isCustom = !!(mf && mf.playing && mf.mode === 'custom' && mf.segBands8);
        var kOn = bridge.state.musicKinetic !== false;
        var kAmt = bridge.state.kineticAmount !== undefined ? bridge.state.kineticAmount : 1.0;
        var orbBoost = (mf && mf.playing) ? (1.0 + (mf.mid || 0) * 0.9) : 0.55;

        sunPlasmaMat.uniforms.uTime.value = time;
        earthCloudMat.uniforms.uTime.value = time;

        // First update Sun live orbital position so all 7 planets shade accurately toward the Sun!
        var sunActor = solarActors[3];
        if (sunActor) {
          sunActor.angle += sunActor.spec.orbSpd * dSec * orbBoost;
          evalOrbitPoint(sunActor.spec, sunActor.angle, sunPosLive);
          sunPosLive.y += Math.sin(time * 0.7) * 0.5 + sunActor.bounce;
          solarPointLight.position.copy(sunPosLive);
          solarPointLight.intensity = 2.0 + sunActor.pulse * 1.4;
          earthCloudMat.uniforms.uSunPos.value.copy(sunPosLive);
        }

        var dormantTrackCol = cTmp.setHex(0x7c8ea4);
        var activeLitTrackCol = new THREE.Color();
        for (var si2 = 0; si2 < solarActors.length; si2++) {
          var sa = solarActors[si2];
          if (!sa.isSun) sa.angle += sa.spec.orbSpd * dSec * orbBoost;
          evalOrbitPoint(sa.spec, sa.angle, sa.group.position);

          var floatY = Math.sin(time * (0.62 + si2 * 0.09) + si2 * 1.4) * 0.42;
          var targetB = 0.0;
          if (kOn && isCustom) {
            var bv = mf.segBands8[si2] || 0;
            // Only the dominant peak band lights up brightly in custom audio mode!
            var isPeakBand = (mf.activeNodeIndex === si2 && bv > 0.28);
            targetB = isPeakBand ? (bv * 2.8 * kAmt) : (bv * 0.6 * kAmt);
            sa.pulse = Math.max(sa.pulse * Math.exp(-dSec * 2.6), isPeakBand ? bv * 1.2 : 0.0);
            sa.colorTarget = Math.max(sa.colorTarget * Math.exp(-dSec * 2.2), isPeakBand ? 1.0 : 0.0);
          } else {
            sa.pulse *= Math.exp(-dSec * 1.75);
            sa.colorTarget *= Math.exp(-dSec * 1.18);
          }

          // Snappy luminous ignition (0.08s) + graceful fade back to colorless obsidian sculpture (~1.8s)
          var cRate = sa.colorTarget > sa.colorGlow ? Math.min(1, dSec * 22.0) : Math.min(1, dSec * 2.8);
          sa.colorGlow += (sa.colorTarget - sa.colorGlow) * cRate;
          var cm = Math.max(0.0, Math.min(1.0, sa.colorGlow));

          var acc = (targetB - sa.bounce) * 24.0 - sa.vel * 5.6;
          sa.vel += acc * dSec;
          sa.bounce += sa.vel * dSec;
          if (sa.bounce < -0.8) { sa.bounce = -0.8; sa.vel *= -0.2; }
          if (sa.bounce > 4.2)  { sa.bounce = 4.2;  sa.vel *= 0.2; }

          sa.group.position.y += floatY + sa.bounce;
          sa.mesh.rotation.y = time * sa.spec.spin;
          var scScale = 1.0 + sa.pulse * (sa.isSun ? 0.09 : 0.14);
          sa.mesh.scale.set(sa.baseR * scScale, sa.baseR * sa.oblate * scScale, sa.baseR * scScale);

          if (sa.isSun) {
            sunPlasmaMat.uniforms.uPulse.value = sa.pulse;
            sunPlasmaMat.uniforms.uColorMix.value = cm;
            if (sa.outerCorMat) {
              sa.outerCorMat.uniforms.uPulse.value = sa.pulse;
              sa.outerCorMat.uniforms.uColorMix.value = cm;
            }
            if (sa.flareMat) sa.flareMat.opacity = cm * 0.82;
            if (sa.flareGroup) sa.flareGroup.rotation.y = -time * 0.22;
            solarPointLight.intensity = 1.05 + cm * 2.15;
          } else {
            sa.bodyMat.uniforms.uTime.value = time;
            sa.bodyMat.uniforms.uPulse.value = sa.pulse;
            sa.bodyMat.uniforms.uColorMix.value = cm;
            sa.bodyMat.uniforms.uSunPos.value.copy(sunPosLive);
          }
          if (sa.cloudMesh) {
            sa.cloudMesh.rotation.y = time * (sa.spec.spin * 1.32);
            earthCloudMat.uniforms.uColorMix.value = cm;
          }
          sa.atmoMat.uniforms.uPulse.value = sa.pulse;
          sa.atmoMat.uniforms.uColorMix.value = cm;
          sa.atmoMat.uniforms.uSunPos.value.copy(sunPosLive);
          if (sa.ringMat) {
            sa.ringMat.uniforms.uTime.value = time;
            sa.ringMat.uniforms.uPulse.value = sa.pulse;
            sa.ringMat.uniforms.uColorMix.value = cm;
          }
          sa.shockMat.uniforms.uPulse.value = sa.pulse;

          // Orbital track stays whisper-quiet silver when dormant -> lights up in planet's color when active!
          activeLitTrackCol.copy(dormantTrackCol).lerp(sa.activeColor, cm);
          sa.trackMat.color.copy(activeLitTrackCol);
          sa.trackMat.opacity = 0.055 + cm * 0.42;

          for (var mp = 0; mp < sa.moonPivots.length; mp++) {
            var mObj = sa.moonPivots[mp];
            mObj.pivot.rotation.y = time * mObj.spd;
            if (mObj.mat) mObj.mat.emissiveIntensity = cm * 0.65;
          }
        }
      }

      // Sky panorama blend & exposure per mode
      var activePk = getPanoKeyForMood(targetMood);
      var hasPano = !!(activePk && panoReady[activePk] && panoTextures[activePk]);
      var tgtPanoBlend = 0.0;
      var tgtPanoExp = 1.0;
      var activeBk = getBackdropKey(targetMood, currentSeason);
      var hasBackdrop = !!(env.backdrops && activeBk && backdropCache[activeBk] && backdropCache[activeBk].ready);
      var use25D = (targetMood !== 'cosmos') && (panoMode === 'full' || panoMode === 'hybrid') && hasBackdrop;

      if (hasPano && panoMode !== 'off') {
        if (targetMood === 'cosmos') {
          tgtPanoBlend = panoMode === 'full' ? 0.94 : 0.82;
          tgtPanoExp = cosmosBackdrop === 'oriental' ? 0.72 : 1.05;
        } else if (panoMode === 'real') {
          tgtPanoBlend = 0.95;
          tgtPanoExp = targetMood === 'night' ? 0.38 : (targetMood === 'dusk' ? 0.86 : 1.02);
        } else if (use25D) {
          tgtPanoBlend = 0.0;
          tgtPanoExp = 1.0;
        } else {
          tgtPanoBlend = 0.72;
          tgtPanoExp = targetMood === 'night' ? 1.06 : 1.02;
        }
      }
      if (su.uPanoBlend) {
        su.uPanoBlend.value += (tgtPanoBlend - su.uPanoBlend.value) * k;
        su.uPanoExposure.value += (tgtPanoExp - su.uPanoExposure.value) * k;
        su.uPanoYaw.value = targetMood === 'cosmos' ? (time * 0.004) : (Math.PI * 0.5);
      }

      if (env.backdrops) {
        var bGroup = env.backdrops.group;
        var tgtBOp = use25D ? 1.0 : 0.0;
        var fU = env.backdrops.farMat.uniforms;
        var mU = env.backdrops.midMat.uniforms;
        fU.uOpacity.value += (tgtBOp - fU.uOpacity.value) * k;
        mU.uOpacity.value += ((tgtBOp * 0.98) - mU.uOpacity.value) * k;
        bGroup.visible = fU.uOpacity.value > 0.01;

        var bTintHex, bExp, bRim;
        if (activeBk === 'winter') {
          // Preserve pure crisp frosty snow-white & pine-slate tones without yellow cast!
          bTintHex = targetMood === 'noon' ? 0xf6faff : 0xedf4fa;
          bExp     = targetMood === 'noon' ? 1.08 : 0.98;
          bRim     = targetMood === 'noon' ? 0.18 : 0.20;
        } else if (activeBk === 'winter_dusk') {
          if (targetMood === 'night') {
            // Moonlit snowy ridges in Winter Night (冬 + 夜灯): dark indigo-silver snow silhouette!
            bTintHex = 0x6b8eb8;
            bExp     = 0.36;
            bRim     = 0.14;
          } else {
            // Winter Twilight (冬 + 暮霭): preserve subtle warm-apricot & slate-blue snow balance!
            bTintHex = 0xfef4ea;
            bExp     = 1.06;
            bRim     = 0.28;
          }
        } else {
          bTintHex = targetMood === 'night' ? 0xd2e2f8
            : (targetMood === 'dawn' ? 0xffe8d2
            : (targetMood === 'noon' ? 0xf6fbf8 : 0xffdfbe));
          bExp = targetMood === 'night' ? 0.95
            : (targetMood === 'noon' ? 1.18
            : (targetMood === 'dawn' ? 1.04 : 1.02));
          bRim = targetMood === 'dusk' ? 0.42 : (targetMood === 'noon' ? 0.28 : (targetMood === 'dawn' ? 0.32 : 0.14));
        }

        [fU, mU].forEach(function (uObj, idxU) {
          lerpColor(uObj.uTint.value, bTintHex, k);
          lerpColor(uObj.uFogColor.value, p.fogColor, k);
          lerpColor(uObj.uSunColor.value, p.sunColor, k);
          uObj.uSunDir.value.copy(curSunDir);
          uObj.uExposure.value += ((idxU === 0 ? bExp : bExp * 0.92) - uObj.uExposure.value) * k;
          uObj.uRimBoost.value += ((idxU === 0 ? bRim : bRim * 0.65) - uObj.uRimBoost.value) * k;
        });
      }

      var tgtMtnOp = ((use25D && panoMode === 'full') || (hasPano && panoMode === 'real')) && targetMood !== 'cosmos' ? 0.0 : (use25D ? 0.35 : 1.0);
      if (env.mountainGroup) {
        var firstMtnOp = env.mountainMats.length && env.mountainMats[0].uniforms.uOpacity ? env.mountainMats[0].uniforms.uOpacity.value : 1.0;
        env.mountainGroup.visible = (targetMood !== 'cosmos') && (firstMtnOp > 0.015 || tgtMtnOp > 0.015);
      }
      var tgtNightVal = targetMood === 'night' ? 1.0 : (targetMood === 'dusk' ? 0.45 : 0.0);
      for (var mi = 0; mi < env.mountainMats.length; mi++) {
        var mu = env.mountainMats[mi].uniforms;
        mu.uSunDir.value.copy(curSunDir);
        lerpColor(mu.uSunColor.value, p.sunColor, k);
        lerpColor(mu.uMistColor.value, p.fogColor, k);
        if (mu.uTime) mu.uTime.value = time;
        if (mu.uNightFactor) mu.uNightFactor.value += (tgtNightVal - mu.uNightFactor.value) * k;
        if (mu.uOpacity) mu.uOpacity.value += (tgtMtnOp - mu.uOpacity.value) * k;
      }

      // Volumetric God Rays breathe luminously with Zhejiang melody phrases!
      var mMid  = (musicFrame && musicFrame.playing) ? (musicFrame.mid || 0) : 0;
      var mHigh = (musicFrame && musicFrame.playing) ? (musicFrame.high || 0) : 0;
      var mEnergy = (musicFrame && musicFrame.playing) ? (musicFrame.energy || 0) : 0;
      var rayMusicBoost = (targetMood !== 'cosmos' && musicFrame && musicFrame.playing)
        ? (0.018 + mMid * 0.036 + mHigh * 0.032)
        : 0.0;
      godRayMat.uniforms.uTime.value = time;
      lerpColor(godRayMat.uniforms.uColor.value, p.godRayColor, k);
      godRayMat.uniforms.uOpacity.value += ((p.godRayOpacity + rayMusicBoost) - godRayMat.uniforms.uOpacity.value) * Math.min(1, dt * 3.8);
      godRayGroup.visible = godRayMat.uniforms.uOpacity.value > 0.005;

      mistMat.uniforms.uTime.value = time;
      lerpColor(mistMat.uniforms.uColor.value, p.mistColor, k);
      mistMat.uniforms.uOpacity.value += (p.mistOpacity - mistMat.uniforms.uOpacity.value) * k;
      for (var ms = 0; ms < mistSheets.length; ms++) {
        var sheet = mistSheets[ms];
        sheet.position.x = sheet.userData.baseX + Math.sin(time * 0.08 * sheet.userData.spd + sheet.userData.phase) * 7.5;
      }

      // Post-processing parameters (softly restrain night bloom when music flow is active to avoid clipping)
      var musicPlaying = !!(musicFrame && musicFrame.playing);
      var targetBloom = (targetMood === 'night' && musicPlaying) ? Math.min(p.bloomStrength, 0.56) : p.bloomStrength;
      var targetThresh = (targetMood === 'night' && musicPlaying) ? Math.max(p.bloomThreshold, 0.68) : p.bloomThreshold;
      if (post) {
        post.bloomStrength += (targetBloom - post.bloomStrength) * k;
        post.bloomThreshold += (targetThresh - post.bloomThreshold) * k;
        post.exposure += (p.exposure - post.exposure) * k;
        post.warmth += (p.warmth - post.warmth) * k;
      }

      // Animate 280 3D botanical leaves: spiral on musical breeze, touch creek -> trigger REAL water ripple, then float downstream!
      if (leafInst.visible) {
      var gustFactor = 1.0 + mEnergy * 1.45;
      for (var li = 0; li < leafCount; li++) {
        var ld = leafData[li];
        if (!ld.active) {
          lDummy.position.set(0, -99, 0);
          lDummy.scale.setScalar(0.001);
          lDummy.updateMatrix();
          leafInst.setMatrixAt(li, lDummy.matrix);
          continue;
        }

        if (ld.floating) {
          // Gently float downstream along the creek surface!
          ld.floatAge += dt;
          ld.z += (1.15 + Math.sin(time * 0.8 + ld.phase) * 0.25) * dt;
          ld.x += Math.sin(time * 0.6 + ld.phase) * 0.22 * dt;
          ld.y = 0.05 + Math.sin(time * 3.2 + ld.phase) * 0.015;
          var fFade = Math.max(0.001, 1.0 - Math.max(0, (ld.floatAge - 3.0) / 1.5));
          lDummy.position.set(ld.x, ld.y, ld.z);
          lDummy.rotation.set(-Math.PI * 0.5, time * 0.45 + ld.phase, 0);
          lDummy.scale.set(ld.scaleX * fFade, ld.scaleY * fFade, 1.0);
          lDummy.updateMatrix();
          leafInst.setMatrixAt(li, lDummy.matrix);
          if (ld.floatAge > 4.5 || ld.z > 44) {
            ld.floating = false;
            if (ld.isPool) {
              ld.active = false;
            } else {
              ld.x = -32 + Math.random() * 60;
              ld.y = 14 + Math.random() * 10;
              ld.z = -24 + Math.random() * 44;
            }
          }
          continue;
        }

        // Gliding through valley air on musical wind currents
        ld.x += (ld.vx * gustFactor + Math.sin(time * 0.85 + ld.phase) * (0.45 + mMid * 0.7)) * dt;
        ld.y += (ld.vy * (0.85 + 0.3 * Math.sin(time * 1.4 + ld.phase))) * dt;
        ld.z += (ld.vz * gustFactor + Math.cos(time * 0.72 + ld.phase) * 0.38) * dt;

        // Touch creek water surface: leaves & petals ripple and float; winter snowflakes melt gently on touch!
        if (ld.y <= 0.08) {
          var groundH = env.terrainY ? env.terrainY(ld.x, ld.z) : -1.0;
          if (currentSeason !== 'winter' && groundH < -0.05 && Math.abs(ld.x) < 32 && ld.z > -32 && ld.z < 42) {
            ld.floating = true;
            ld.floatAge = 0;
            ld.y = 0.05;
            if (env.addWaterRipple && (time - lastLeafRippleT) > 0.22) {
              lastLeafRippleT = time;
              env.addWaterRipple(ld.x, ld.z, time, 0.38 + mHigh * 0.24);
            }
          } else {
            if (ld.isPool) {
              ld.active = false;
            } else {
              ld.x = -32 + Math.random() * 60;
              ld.y = 14 + Math.random() * 10;
              ld.z = -24 + Math.random() * 44;
            }
          }
        } else if (ld.x > 40 || ld.z > 44) {
          if (ld.isPool) ld.active = false;
          else {
            ld.x = -32 + Math.random() * 58;
            ld.y = 14 + Math.random() * 10;
            ld.z = -24 + Math.random() * 42;
          }
        }

        lDummy.position.set(ld.x, ld.y, ld.z);
        lDummy.rotation.set(
          time * ld.spin + ld.phase,
          time * ld.spin * 0.72 + ld.phase,
          Math.sin(time * 2.2 + ld.phase) * 0.85
        );
        lDummy.scale.set(ld.scaleX, ld.scaleY, 1.0);
        lDummy.updateMatrix();
        leafInst.setMatrixAt(li, lDummy.matrix);
      }
      leafInst.instanceMatrix.needsUpdate = true;
      }

      // Smoothly interpolate Four-Season GPU Shader Uniforms (zero sudden pop!)
      var isCosMood = (targetMood === 'cosmos');
      var tgtSnow   = (!isCosMood && currentSeason === 'winter') ? 1.0 : 0.0;
      var tgtAutumn = (!isCosMood && currentSeason === 'autumn') ? 1.0 : 0.0;
      var tgtSpring = (!isCosMood && currentSeason === 'spring') ? 1.0 : 0.0;
      var sRate = Math.min(1, dt * 2.4);
      curSnowVal   += (tgtSnow   - curSnowVal)   * sRate;
      curAutumnVal += (tgtAutumn - curAutumnVal) * sRate;
      curSpringVal += (tgtSpring - curSpringVal) * sRate;
      if (env.updateSeasonalVisuals) {
        env.updateSeasonalVisuals(curSnowVal, curAutumnVal, curSpringVal);
      }

      // Spring Rain (烟雨春丝 + 细雨落溪涟漪, active ONLY in Spring!)
      var tgtRainOp = (!isCosMood && currentSeason === 'spring') ? (targetMood === 'night' ? 0.16 : 0.20) : 0.0;
      rainMat.uniforms.uTime.value = time;
      rainMat.uniforms.uOpacity.value += (tgtRainOp - rainMat.uniforms.uOpacity.value) * sRate;
      rainLines.visible = rainMat.uniforms.uOpacity.value > 0.01;
      if (rainLines.visible && env.addWaterRipple && (time - lastRainRippleT) > 0.28) {
        lastRainRippleT = time;
        env.addWaterRipple((Math.random() - 0.5) * 26.0, -10.0 + Math.random() * 44.0, time, 0.30);
      }

      // Update GPU fireflies (boosted in Summer twilight/night, tucked away in freezing Winter!)
      var musicHigh = musicFrame ? (musicFrame.high || 0) : 0;
      var seasonFfMul = currentSeason === 'winter' ? 0.0 : (currentSeason === 'spring' ? 0.22 : (currentSeason === 'summer' ? 1.45 : 0.85));
      var summerTwilightBonus = (!isCosMood && currentSeason === 'summer' && targetMood === 'dusk') ? 0.28 : 0.0;
      var targetFfOp = Math.min(1.0, (p.fireflyOpacity + summerTwilightBonus) * seasonFfMul + (musicPlaying && currentSeason !== 'winter' ? musicHigh * 0.22 : 0));
      ffMat.uniforms.uOpacity.value += (targetFfOp - ffMat.uniforms.uOpacity.value) * k;
      ffMat.uniforms.uTime.value = time;
      ffMat.uniforms.uMusicHigh.value = musicHigh;
      fireflies.visible = ffMat.uniforms.uOpacity.value > 0.02;
    }

    applyMoodImmediate('dusk');

    function triggerPlanet(idx, strength) {
      var targetIdx = Math.max(0, Math.min(solarActors.length - 1, idx | 0));
      var sa = solarActors[targetIdx];
      if (!sa) return null;

      // Dim other planets slightly faster so visual focus stays razor-sharp on the active celestial body!
      for (var i = 0; i < solarActors.length; i++) {
        if (i !== targetIdx) {
          solarActors[i].colorTarget *= 0.28;
          solarActors[i].pulse *= 0.52;
        }
      }

      var s = (strength !== undefined ? strength : 1.0) * (bridge.state.kineticAmount !== undefined ? bridge.state.kineticAmount : 1.0);
      sa.vel = Math.max(sa.vel, (sa.isSun ? 5.6 : 7.8) * s);
      sa.pulse = Math.min(1.25, Math.max(sa.pulse, 1.12 * Math.min(1.2, strength || 1.0)));
      sa.colorTarget = 1.0;

      return {
        x: sa.group.position.x,
        y: sa.group.position.y,
        z: sa.group.position.z,
        name: sa.name,
        isSun: sa.isSun,
        colorHex: sa.spec.color
      };
    }

    function getPlanetPos(idx) {
      var sa = solarActors[Math.max(0, Math.min(solarActors.length - 1, idx | 0))];
      if (!sa) return { x: 0, y: 24, z: -36 };
      return { x: sa.group.position.x, y: sa.group.position.y, z: sa.group.position.z };
    }

    function faceSolarHalos() {
      // V5 uses true 3D Fresnel atmosphere shells & 3D equatorial shockwave rings (no flat sprites!)
    }

    return {
      presets: PRESETS,
      setMood: setMood,
      getMood: function () { return targetMood; },
      setSeason: setSeason,
      getSeason: function () { return currentSeason; },
      setPanoMode: setPanoMode,
      getPanoMode: function () { return panoMode; },
      setCosmosBackdrop: setCosmosBackdrop,
      getCosmosBackdrop: function () { return cosmosBackdrop; },
      update: update,
      spawnBotanicalFlurry: spawnBotanicalFlurry,
      triggerPlanet: triggerPlanet,
      getPlanetPos: getPlanetPos,
      faceSolarHalos: faceSolarHalos,
      solarActors: solarActors,
      godRayGroup: godRayGroup,
      mistSheets: mistSheets,
      cosmosGroup: cosmosGroup
    };
  }

  global.ShowcaseAtmosphere = {
    build: buildAtmosphere,
    PRESETS: PRESETS
  };
})(window);
