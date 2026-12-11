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

  /* ==================== Y-Shaped 3-Bank River Confluence SDF (双溪合流三岸 · Matches shaders.js!) ==================== */
  function distSeg2(x, z, ax, az, bx, bz) {
    var vx = bx - ax, vz = bz - az;
    var wx = x - ax, wz = z - az;
    var len2 = vx * vx + vz * vz;
    var t = len2 > 0.0001 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / len2)) : 0;
    return Math.hypot(x - (ax + t * vx), z - (az + t * vz));
  }
  function smin(a, b, k) {
    var h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k));
    return b * (1 - h) + a * h - k * h * (1 - h);
  }
  function riverSDF(x, z) {
    // Branch 1: North main creek passing under Beijian Bridge (x ∈ [-13.4, +13.4])
    var d1 = distSeg2(x, z, 0.0, -140.0, 0.0, 20.0);
    var w1 = 13.4 + 2.0 * smoothstep(8.0, 22.0, z) + 2.4 * smoothstep(-15.0, -70.0, z);
    var s1 = d1 - w1;
    // Branch 2: East tributary entering from ESE (crossed diagonally by Dingbu!)
    var d2 = distSeg2(x, z, 3.0, 25.5, 120.0, 44.0);
    var w2 = 10.6 + 1.8 * smoothstep(10.0, 60.0, x);
    var s2 = d2 - w2;
    // Branch 3: West outflow leaving toward WSW (forming Bank 1 on NW & Bank 3 on South!)
    var d3 = distSeg2(x, z, -2.0, 22.0, -120.0, 42.0);
    var w3 = 12.0 + 2.4 * smoothstep(-15.0, -70.0, x);
    var s3 = d3 - w3;
    return smin(smin(s1, s2, 5.5), s3, 5.5);
  }
  function riverCenterX() { return 0.0; }

  /* Exact 3-Bank Confluence & Bridgehead-Aligned Terrace Elevation Function */
  function terrainY(x, z) {
    var sdf = riverSDF(x, z);

    // Submerged riverbed channel
    if (sdf < 0.0) {
      var depth = Math.min(1.0, -sdf / 10.0);
      return -0.35 - 1.95 * Math.pow(depth, 0.85) + (fbm2(x * 0.12, z * 0.12) - 0.5) * 0.35;
    }

    // Bank 3 (South Foreground Bank) lies south of the East/West tributary centerline
    var branchZ = 24.5 + (19.0 / 120.0) * Math.abs(x);
    var southMask = smoothstep(branchZ + 2.0, branchZ + 12.0, z);

    // Exact height-aligned bridgehead terraces:
    //   Bank 1 (West): y = 8.35m (aligns directly to West bridgehead house floor 9.40m & 11 entrance steps!)
    //   Bank 2 (East): y = 9.15m (aligns directly to East bridgehead house floor 10.05m & 6 entrance steps!)
    var ewBlend = smoothstep(-4.0, 4.0, x);
    var bank12H = 8.35 * (1 - ewBlend) + 9.15 * ewBlend;

    // Gentle slope down at the East Camphor & Dingbu north landing promontory (16.2, 15.2)
    var dCamph = Math.hypot((x - 16.2) / 10.5, (z - 15.5) / 8.8);
    var camphDip = Math.exp(-dCamph * dCamph);
    bank12H = bank12H * (1 - camphDip * 0.78) + 1.45 * (camphDip * 0.78);

    // Bank 3 (South Foreground Shore): sandy pebble beach rising gently to grassy garden park & foreground hills
    var southH = 1.65 + smoothstep(42.0, 78.0, z) * 4.8;
    var targetH = bank12H * (1 - southMask) + southH * southMask;

    // Steep rocky bank right beside the bridge abutments (|z| < 15), gentle beach on South 3rd bank
    var riseDist = 4.6 * (1 - southMask) + 11.2 * southMask;
    var bankT = smoothstep(0.0, riseDist, sdf);
    var h = -0.35 + (targetH + 0.35) * bankT;

    // Flat cobblestone plazas locked to exact West (8.35m) & East (9.15m) bridgehead elevations!
    var plazaW = smoothstep(13.5, 8.0, Math.abs(z)) * smoothstep(-17.2, -20.0, x) * smoothstep(-54.0, -44.0, x);
    var plazaE = smoothstep(13.5, 8.0, Math.abs(z)) * smoothstep( 17.2,  20.0, x) * smoothstep( 54.0,  44.0, x);
    h = h * (1 - plazaW * 0.94) + 8.35 * (plazaW * 0.94);
    h = h * (1 - plazaE * 0.94) + 9.15 * (plazaE * 0.94);

    // Gentle low wooded valley foothills beyond village terraces (never looming as smooth bald domes behind bridge!)
    var hillR = Math.hypot(x * 0.82, (z + 6.0) * 0.88);
    var hillStart = smoothstep(54.0, 124.0, hillR) * (1 - smoothstep(14.0, 36.0, z) * smoothstep(36.0, 8.0, Math.abs(x)));
    var nBig = fbm2(x * 0.026 + 4.1, z * 0.026 - 2.7);
    var nMed = fbm2(x * 0.072 - 11.3, z * 0.072 + 8.9);
    h += hillStart * (2.4 + nBig * 5.2);
    h += (1 - Math.max(plazaW, plazaE)) * smoothstep(2.5, 14.0, sdf) * (nMed - 0.48) * 1.8;

    return h;
  }

  /* ==================== 1. Organic Sculpted Canyon Terrain ==================== */
  function buildTerrain(THREE) {
    var sizeX = 270, sizeZ = 280;
    var segX = 112, segZ = 116;
    var geo = new THREE.PlaneBufferGeometry(sizeX, sizeZ, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    var pos = geo.attributes.position;
    var colors = new Float32Array(pos.count * 3);

    // V20: Deepened damp river cobbles, dark shaded moss & slate banks
    var cBed = new THREE.Color(0x16211e);
    var cPebble = new THREE.Color(0x3a3b35);
    var cRock = new THREE.Color(0x3c403a);
    var cMoss = new THREE.Color(0x23361f);
    var cGrass = new THREE.Color(0x2d4325);
    var cAutumn = new THREE.Color(0x553b22);
    var cPlaza = new THREE.Color(0x4e4a42);
    var tmp = new THREE.Color();

    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var z = pos.getZ(i);
      var y = terrainY(x, z);
      pos.setY(i, y);

      var rSdf = riverSDF(x, z);
      var n = fbm2(x * 0.09, z * 0.09);
      var isSouthSand = smoothstep(28.0, 40.0, z) * smoothstep(14.0, 2.0, rSdf) * smoothstep(10.0, -14.0, x);

      if (y < -0.30) {
        tmp.copy(cBed).lerp(cPebble, smoothstep(-2.1, -0.30, y) * 0.78);
      } else if (y < 1.35 || isSouthSand > 0.35) {
        // Authentic sandy-ochre foreground pebble spit on Bank 3 (matching 17-05-55_2.jpg!)
        var cSand = new THREE.Color(0x4a453a);
        tmp.copy(cPebble).lerp(cSand, isSouthSand * 0.65).lerp(cMoss, (1 - isSouthSand * 0.5) * smoothstep(0.1, 1.35, y) * 0.68);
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
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.22
    });

    // Inject world-space lush subtropical forest & bamboo canopy scan strictly onto green hillsides (keeps riverbed, sandbar & plazas crisp!)
    var _fLoader = new THREE.TextureLoader();
    var _terrainUniforms = {
      uForestMap:   { value: null },
      uForestReady: { value: 0.0 },
      uAutumnMap:   { value: null },
      uAutumnReady: { value: 0.0 },
      uAutumnMix:   { value: 1.0 },
      uSpringTint:  { value: 0.0 },
      uSnowAmount:  { value: 0.0 },
      uSnowMap:     { value: null },
      uSnowReady:   { value: 0.0 }
    };
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uForestMap   = _terrainUniforms.uForestMap;
      shader.uniforms.uForestReady = _terrainUniforms.uForestReady;
      shader.uniforms.uAutumnMap   = _terrainUniforms.uAutumnMap;
      shader.uniforms.uAutumnReady = _terrainUniforms.uAutumnReady;
      shader.uniforms.uAutumnMix   = _terrainUniforms.uAutumnMix;
      shader.uniforms.uSpringTint  = _terrainUniforms.uSpringTint;
      shader.uniforms.uSnowAmount  = _terrainUniforms.uSnowAmount;
      shader.uniforms.uSnowMap     = _terrainUniforms.uSnowMap;
      shader.uniforms.uSnowReady   = _terrainUniforms.uSnowReady;

      shader.vertexShader = 'varying vec3 vTerWPos;\nvarying vec3 vTerWNrm;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        [
          '#include <worldpos_vertex>',
          '  vTerWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          '  vTerWNrm = normalize(mat3(modelMatrix) * objectNormal);'
        ].join('\n')
      );
      shader.fragmentShader = [
        'varying vec3 vTerWPos;',
        'varying vec3 vTerWNrm;',
        'uniform sampler2D uForestMap;',
        'uniform float uForestReady;',
        'uniform sampler2D uAutumnMap;',
        'uniform float uAutumnReady;',
        'uniform float uAutumnMix;',
        'uniform float uSpringTint;',
        'uniform float uSnowAmount;',
        'uniform sampler2D uSnowMap;',
        'uniform float uSnowReady;'
      ].join('\n') + '\n' + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        [
          '#include <color_fragment>',
          '  if (uForestReady > 0.5) {',
          '    float elevM = smoothstep(1.6, 4.4, vTerWPos.y);',
          '    float notPlaza = 1.0 - (smoothstep(12.5, 9.0, abs(vTerWPos.z)) * smoothstep(16.5, 19.5, abs(vTerWPos.x)) * smoothstep(49.0, 44.0, abs(vTerWPos.x)));',
          '    float forestMask = clamp(elevM * notPlaza, 0.0, 1.0);',
          '    if (forestMask > 0.01) {',
          '      vec3 f1 = pow(texture2D(uForestMap, vTerWPos.xz * 0.048).rgb, vec3(2.2));',
          '      vec3 f2 = pow(texture2D(uForestMap, vTerWPos.xz * 0.019 + vec2(0.41, 0.73)).rgb, vec3(2.2));',
          '      vec3 fCol = mix(f1, f2, 0.45);',
          '      if (uAutumnReady > 0.5 && uAutumnMix > 0.01) {',
          '        vec3 a1 = pow(texture2D(uAutumnMap, vTerWPos.xz * 0.048).rgb, vec3(2.2));',
          '        vec3 a2 = pow(texture2D(uAutumnMap, vTerWPos.xz * 0.019 + vec2(0.41, 0.73)).rgb, vec3(2.2));',
          '        fCol = mix(fCol, mix(a1, a2, 0.45) * 1.10, uAutumnMix);',
          '      }',
          '      fCol *= mix(vec3(0.76), vec3(0.78, 0.88, 0.72), uSpringTint);',
          '      diffuseColor.rgb = mix(diffuseColor.rgb, mix(fCol, diffuseColor.rgb * fCol * 3.8, 0.28), forestMask * 0.85);',
          '    }',
          '  }',
          '  // Winter snow cover on all dry banks, sandbars & hillsides (stays clear of submerged riverbed!)',
          '  if (uSnowAmount > 0.01 && vTerWPos.y > 0.22) {',
          '    float upT = clamp(normalize(vTerWNrm).y, 0.0, 1.0);',
          '    float shoreFade = smoothstep(0.22, 1.35, vTerWPos.y);',
          '    float drift = sin(vTerWPos.x * 0.22 + vTerWPos.z * 0.19) * 0.10 + cos(vTerWPos.x * 0.65 - vTerWPos.z * 0.55) * 0.06;',
          '    float sMask = shoreFade * smoothstep(0.42 + drift, 0.80 + drift, upT) * uSnowAmount;',
          '    vec3 sCol = vec3(0.80, 0.86, 0.92);',
          '    if (uSnowReady > 0.5) sCol = pow(texture2D(uSnowMap, vTerWPos.xz * 0.085).rgb, vec3(2.2)) * 1.04;',
          '    diffuseColor.rgb = mix(diffuseColor.rgb, sCol, clamp(sMask * 0.94, 0.0, 0.94));',
          '  }'
        ].join('\n')
      );
    };
    _fLoader.load('textures/forest_canopy_albedo.jpg', function (tex) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 4;
      _terrainUniforms.uForestMap.value = tex;
      _terrainUniforms.uForestReady.value = 1.0;
    });
    _fLoader.load('textures/forest_canopy_normal.jpg', function (ntex) {
      ntex.wrapS = ntex.wrapT = THREE.RepeatWrapping;
      ntex.repeat.set(16, 16);
      mat.bumpMap = null;
      mat.normalMap = ntex;
      mat.normalScale = new THREE.Vector2(0.85, 0.85);
      mat.needsUpdate = true;
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.name = 'CanyonTerrain';
    mesh.userData.terrainUniforms = _terrainUniforms;
    return mesh;
  }

  /* ==================== 2. Authentic Non-Parallel Diagonal Dingbu Stepping-Stone Bridge (17-05-55_2.jpg!) ==================== */
  /* Connects Bank 2 (East Camphor Promontory P0) diagonally across the eastern tributary to Bank 3 (South Foreground Shore P1)! */
  var DINGBU_P0 = { x: 16.2, z: 15.2 };
  var DINGBU_P1 = { x: -1.4, z: 39.2 };

  function buildDingbuBridge(THREE, mats) {
    var g = new THREE.Group();
    g.name = 'DingbuSteppingStones';
    var interactiveKeys = [];

    var dx = DINGBU_P1.x - DINGBU_P0.x;
    var dz = DINGBU_P1.z - DINGBU_P0.z;
    var totalLen = Math.hypot(dx, dz);
    var dirX = dx / totalLen, dirZ = dz / totalLen;
    // Perpendicular vector across width of stepping-stone path
    var perpX = -dirZ, perpZ = dirX;
    // Align stone boxes with the diagonal crossing direction!
    var pathYaw = -Math.atan2(dz, dx);

    var count = 27;
    var rng = mulberry32(2026);

    var highMat = mats.stepStone.clone();
    highMat.color.setHex(0xe2ddd2);
    highMat.roughness = 0.76;
    var lowMat = mats.stepStone.clone();
    lowMat.color.setHex(0x6c736f);
    lowMat.roughness = 0.64;
    // Sync high-res granite texture into cloned Dingbu stone materials once loaded
    var _dbLoader = new THREE.TextureLoader();
    _dbLoader.load('textures/step_granite_albedo.jpg', function (tex) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.encoding = THREE.sRGBEncoding;
      for (var k = 0; k < interactiveKeys.length; k++) {
        interactiveKeys[k].material.map = tex;
        interactiveKeys[k].material.needsUpdate = true;
      }
    });
    _dbLoader.load('textures/step_granite_normal.jpg', function (ntex) {
      ntex.wrapS = ntex.wrapT = THREE.RepeatWrapping;
      for (var k2 = 0; k2 < interactiveKeys.length; k2++) {
        interactiveKeys[k2].material.bumpMap = null;
        interactiveKeys[k2].material.normalMap = ntex;
        interactiveKeys[k2].material.normalScale = new THREE.Vector2(0.95, 0.95);
        interactiveKeys[k2].material.needsUpdate = true;
      }
    });

    var highGeo = new THREE.BoxBufferGeometry(0.56, 3.1, 1.18);
    var lowGeo  = new THREE.BoxBufferGeometry(0.54, 2.95, 0.96);
    var highStones = [];
    var lowStones = [];

    for (var i = 0; i < count; i++) {
      var t = (i + 0.5) / count;
      var cx = DINGBU_P0.x + dx * t;
      var cz = DINGBU_P0.z + dz * t;
      var jitter = (rng() - 0.5) * 0.06;
      var yawJit = (rng() - 0.5) * 0.04;

      var hMat = highMat.clone();
      hMat.emissive = new THREE.Color(0xe6b462);
      hMat.emissiveIntensity = 0.0;

      // High stone tooth (upstream/west-facing side of diagonal crossing)
      var high = new THREE.Mesh(highGeo, hMat);
      high.position.set(cx + perpX * (-0.36 + jitter), -1.17, cz + perpZ * (-0.36 + jitter));
      high.rotation.y = pathYaw + yawJit;
      high.castShadow = true; high.receiveShadow = true;
      high.userData.dingbuKey = {
        index: i, isHigh: true, baseY: -1.17,
        press: 0, lift: 0, liftVel: 0, glow: 0, cloned: true
      };
      g.add(high);
      interactiveKeys.push(high);
      highStones.push(high);

      var lMat = lowMat.clone();
      lMat.emissive = new THREE.Color(0xd96b38);
      lMat.emissiveIntensity = 0.0;

      // Low stone tooth (downstream/east-facing side of diagonal crossing)
      var low = new THREE.Mesh(lowGeo, lMat);
      low.position.set(cx + perpX * (0.54 + jitter) + dirX * 0.08, -1.29, cz + perpZ * (0.54 + jitter) + dirZ * 0.08);
      low.rotation.y = pathYaw - yawJit;
      low.castShadow = true; low.receiveShadow = true;
      low.userData.dingbuKey = {
        index: i, isHigh: false, baseY: -1.29,
        press: 0, lift: 0, liftVel: 0, glow: 0, cloned: true
      };
      g.add(low);
      interactiveKeys.push(low);
      lowStones.push(low);
    }

    // Solid mossy granite landing steps anchoring BOTH ends cleanly into Bank 2 (Camphor) & Bank 3 (South Shore)!
    [
      { x: DINGBU_P0.x, z: DINGBU_P0.z, sign: -1 },
      { x: DINGBU_P1.x, z: DINGBU_P1.z, sign:  1 }
    ].forEach(function (end) {
      for (var k = 0; k < 5; k++) {
        var bx = end.x + end.sign * dirX * (0.65 + k * 0.78);
        var bz = end.z + end.sign * dirZ * (0.65 + k * 0.78);
        var by = 0.24 + k * 0.26;
        var st = new THREE.Mesh(new THREE.BoxBufferGeometry(0.92, 1.6, 2.5), mats.stepStone);
        st.position.set(bx, by - 0.72, bz);
        st.rotation.y = pathYaw;
        st.receiveShadow = true; st.castShadow = true;
        g.add(st);
      }
    });

    g.userData.interactiveKeys = interactiveKeys;
    g.userData.highStones = highStones;
    g.userData.lowStones = lowStones;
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

      // Sample organic positions right along all 3 banks of the Y-confluence!
      var x = 0, z = 0, tries = 0;
      do {
        x = -56 + rng() * 112;
        z = -58 + rng() * 118;
        tries++;
      } while (tries < 25 && (Math.abs(riverSDF(x, z)) > 2.8 || (Math.abs(z) < 15.0 && Math.abs(x) < 19.0) || distSeg2(x, z, DINGBU_P0.x, DINGBU_P0.z, DINGBU_P1.x, DINGBU_P1.z) < 3.0));
      var y = terrainY(x, z);
      if (y > 2.8 || (Math.abs(z) < 15.0 && Math.abs(x) < 19.0)) continue;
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
  function buildBotanicalForest(THREE, bridgeMats) {
    var group = new THREE.Group();
    group.name = 'BotanicalForest';
    var bgTreesGroup = new THREE.Group();
    bgTreesGroup.name = 'BgHillsideTrees';
    group.add(bgTreesGroup);

    var barkMat = (bridgeMats && bridgeMats.treeBark) ? bridgeMats.treeBark : new THREE.MeshStandardMaterial({
      map: global.ShowcaseMaterials.createWoodTextures(THREE, {
        name: 'tree_bark', base: '#4a3b30', dark: '#231a14', light: '#685546', seed: 901
      }).map,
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
    // 8-slot actor registry (flora owns slots 0,1,2,5,6,7; slot 3=Bridge, slot 4=Dingbu)
    var floraActors = {};

    function ensureFloraActor(actorIdx, name, x, y0, z, canopyH, bendScale) {
      if (!floraActors[actorIdx]) {
        floraActors[actorIdx] = {
          actorIdx: actorIdx,
          name: name,
          x: x,
          y0: y0,
          z: z,
          canopyPos: { x: x, y: y0 + canopyH, z: z },
          canopyH: Math.max(4.0, canopyH),
          bendScale: bendScale || 1.0,
          pivots: [],
          clusters: [],
          gustGoalZ: 0, gustGoalX: 0,
          gustSmoothZ: 0, gustSmoothX: 0,
          swayZ: 0, velZ: 0,
          swayX: 0, velX: 0,
          glow: 0,
          gustCooldown: 0
        };
      }
      return floraActors[actorIdx];
    }

    /* Procedural gnarled branching hero tree (Ancient Camphor / Red Maple; supports lighter isBg mode!) */
    function addHeroTree(x, z, scale, species, seed, leanX, leanZ, actorIdx, actorName, isBg) {
      var rng = mulberry32(seed);
      var y0 = terrainY(x, z) - 0.35;
      var treeG = new THREE.Group();
      treeG.position.set(x, y0, z);

      var trunkH = (5.5 + rng() * 2.2) * scale;
      var baseR = (species === 'camphor' ? 0.85 : 0.48) * scale;
      var actor = (actorIdx !== undefined && actorIdx !== null)
        ? ensureFloraActor(actorIdx, actorName || species, x, y0, z, trunkH + 2.6 * scale, species === 'maple' ? 1.25 : 0.92)
        : null;
      if (actor) actor.pivots.push({ group: treeG, pos: new THREE.Vector3(x, y0, z) });

      // Flared buttress roots gripping the rocky earth (hero camphors only)
      if (species === 'camphor' && !isBg) {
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
      var trunkMesh = new THREE.Mesh(new THREE.TubeBufferGeometry(trunkCurve, isBg ? 6 : 10, baseR * 0.72, isBg ? 6 : 8, false), barkMat);
      trunkMesh.castShadow = !isBg;
      trunkMesh.receiveShadow = !isBg;
      treeG.add(trunkMesh);

      // Spreading primary boughs + lush volumetric leaf clusters
      var boughCount = isBg ? 3 : (species === 'camphor' ? 6 : 5);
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
        var bMesh = new THREE.Mesh(new THREE.TubeBufferGeometry(bCurve, isBg ? 5 : 8, baseR * 0.34, isBg ? 5 : 6, false), barkMat);
        bMesh.castShadow = !isBg;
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

          var cIdxB = buckets[species].length;
          var cRotB = new THREE.Euler(rng() * 0.6, rng() * Math.PI * 2, rng() * 0.6);
          buckets[species].push({
            pos: new THREE.Vector3(fx, fy, fz),
            rot: cRotB,
            scale: fScale,
            color: col
          });
          if (actor) {
            actor.clusters.push({
              species: species, instIdx: cIdxB,
              pivotPos: new THREE.Vector3(x, y0, z),
              localPos: new THREE.Vector3(fx - x, fy - y0, fz - z),
              baseRot: cRotB.clone(), scale: fScale, baseColor: col.clone(),
              flutterPhase: rng() * Math.PI * 2.0, flutterSpeed: 0.9 + rng() * 0.9
            });
          }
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
        var cIdxT = buckets[species].length;
        var cRotT = new THREE.Euler(rng() * 0.5, rng() * Math.PI * 2, rng() * 0.5);
        var cScT = (2.7 + rng() * 1.2) * scale;
        buckets[species].push({
          pos: new THREE.Vector3(fx2, fy2, fz2),
          rot: cRotT,
          scale: cScT,
          color: col2
        });
        if (actor) {
          actor.clusters.push({
            species: species, instIdx: cIdxT,
            pivotPos: new THREE.Vector3(x, y0, z),
            localPos: new THREE.Vector3(fx2 - x, fy2 - y0, fz2 - z),
            baseRot: cRotT.clone(), scale: cScT, baseColor: col2.clone(),
            flutterPhase: rng() * Math.PI * 2.0, flutterSpeed: 1.0 + rng() * 0.9
          });
        }
      }

      (isBg ? bgTreesGroup : group).add(treeG);
    }

    /* Slender Riverside Bamboo Clump (溪畔翠竹 — bends deeply in wind!) */
    function addBambooClump(x, z, seed, actorIdx, actorName) {
      var rng = mulberry32(seed);
      var y0 = terrainY(x, z) - 0.25;
      var bambooG = new THREE.Group();
      bambooG.position.set(x, y0, z);
      group.add(bambooG);

      var actor = (actorIdx !== undefined && actorIdx !== null)
        ? ensureFloraActor(actorIdx, actorName || '翠竹', x, y0, z, 7.6, 1.55)
        : null;
      if (actor) actor.pivots.push({ group: bambooG, pos: new THREE.Vector3(x, y0, z) });

      var stalkMat = new THREE.MeshStandardMaterial({ color: 0x4c6b36, roughness: 0.58, metalness: 0.04 });
      var stalks = 8;
      for (var i = 0; i < stalks; i++) {
        var ox = (rng() - 0.5) * 1.9, oz = (rng() - 0.5) * 1.9;
        var h = 6.8 + rng() * 4.5;
        var leanA = rng() * Math.PI * 2;
        var leanD = 0.8 + rng() * 1.8;
        var curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(ox, 0, oz),
          new THREE.Vector3(ox + Math.cos(leanA) * leanD * 0.4, h * 0.55, oz + Math.sin(leanA) * leanD * 0.4),
          new THREE.Vector3(ox + Math.cos(leanA) * leanD, h, oz + Math.sin(leanA) * leanD)
        ]);
        var sm = new THREE.Mesh(new THREE.TubeBufferGeometry(curve, 6, 0.055, 5, false), stalkMat);
        bambooG.add(sm);
        for (var k = 0; k < 4; k++) {
          var pt = curve.getPoint(0.55 + k * 0.14);
          var lx = pt.x + (rng() - 0.5) * 0.9;
          var ly = pt.y + 0.2;
          var lz = pt.z + (rng() - 0.5) * 0.9;
          var bc = new THREE.Color().setHSL(0.28 + rng() * 0.05, 0.45, 0.34 + rng() * 0.12);
          var cIdx = buckets.bamboo.length;
          var cRot = new THREE.Euler(rng() * 0.5, rng() * Math.PI * 2, rng() * 0.5);
          var cSc = 1.55 + rng() * 0.85;
          buckets.bamboo.push({
            pos: new THREE.Vector3(x + lx, y0 + ly, z + lz),
            rot: cRot,
            scale: cSc,
            color: bc
          });
          if (actor) {
            actor.clusters.push({
              species: 'bamboo', instIdx: cIdx,
              pivotPos: new THREE.Vector3(x, y0, z),
              localPos: new THREE.Vector3(lx, ly, lz),
              baseRot: cRot.clone(), scale: cSc, baseColor: bc.clone(),
              flutterPhase: rng() * Math.PI * 2.0, flutterSpeed: 1.15 + rng() * 0.95
            });
          }
        }
      }
    }

    /* ----- Curated Hero Trees framing Beijian Bridge (iconic real-world composition!) ----- */
    // Twin Thousand-Year-Old Ancient Camphors (SE giant rooted right on the East confluence promontory beside Dingbu!)
    addHeroTree( 20.4,  15.6, 1.62, 'camphor', 1001, -0.48,  0.16, 5, '东南古樟');
    addHeroTree(-28.5, -11.5, 1.48, 'camphor', 1002,  0.25,  0.22, 2, '西北古樟');

    // Iconic Fiery Crimson Autumn Maples (seated solidly on Bank 1 & Bank 2!)
    addHeroTree(-27.2,  11.8, 1.12, 'maple',   2001,  0.34,  0.10, 0, '西南红枫');
    addHeroTree( 27.5, -11.8, 1.18, 'maple',   2002, -0.28,  0.18, 6, '东北红枫');
    addHeroTree( 33.5,  17.5, 0.96, 'maple',   2003, -0.25, -0.10, 7, '东岸枫竹');
    addHeroTree(-31.5, -26.0, 1.05, 'maple',   2004,  0.15,  0.05);

    // Graceful Riverside Bamboo Groves on Bank 1 (West) & Bank 3 (South Foreground!)
    addBambooClump(-28.5,  14.8, 3001, 1, '西岸翠竹');
    addBambooClump( 21.5,  45.5, 3002, 7, '东岸枫竹');
    addBambooClump(-23.5, -20.5, 3003);
    addBambooClump( 23.0, -23.5, 3004);
    // Upstream riverside bamboo & lush trees framing the rear (-Z) vista!
    addBambooClump(-19.5, -34.0, 3005);
    addBambooClump( 20.5, -36.5, 3006);
    addHeroTree(-26.5, -34.0, 1.18, 'camphor', 2005,  0.22,  0.08, null, null, true);
    addHeroTree( 26.8, -32.0, 1.24, 'camphor', 2006, -0.24,  0.10, null, null, true);

    // Lush Hillside Woods clothing the valley slopes (preserving clear camera & bridgehead corridors!)
    var rngF = mulberry32(77654);
    for (var fi = 0; fi < 22; fi++) {
      var fz = -92 + rngF() * 165;
      var fSide = rngF() < 0.5 ? -1 : 1;
      var fx = fSide * (24.0 + rngF() * 58.0);
      if (riverSDF(fx, fz) < 6.0) continue;
      // Keep bridgehead houses, cobblestone plazas, village houses & main south corridor clear
      if (Math.abs(fz) < 18.0 && Math.abs(fx) < 48.0) continue;
      if (Math.abs(fz) < 32.0 && Math.abs(fx) > 32.0 && Math.abs(fx) < 52.0) continue;
      if (fz > 22 && Math.abs(fx) < 26) continue;

      var sp = rngF() < 0.24 ? 'maple' : 'camphor';
      var sc = 0.72 + rngF() * 0.68;
      addHeroTree(fx, fz, sc, sp, 4000 + fi * 13, 0, 0, null, null, true);
    }

    // Build high-performance InstancedMeshes for all foliage clusters
    var matMap = { camphor: matCamphor, maple: matMaple, bamboo: matBamboo };
    var foliageMeshes = [];
    var speciesInst = {};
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
      speciesInst[sp] = im;
    });

    /* Instant Zero-VRAM 4-Season Crown Recoloring (Spring Blossoms / Summer Emerald / Autumn Crimson / Winter Snow-Dusted) */
    function applyFoliageSeason(season) {
      var tmpC = new THREE.Color();
      Object.keys(buckets).forEach(function (sp) {
        var arr = buckets[sp];
        var im = speciesInst[sp];
        if (!arr || !arr.length || !im || !im.setColorAt) return;
        for (var i = 0; i < arr.length; i++) {
          var it = arr[i];
          var r1 = hash2(it.pos.x * 1.37 + i * 0.13, it.pos.z * 1.91);
          var r2 = hash2(it.pos.y * 2.13, it.pos.x * 0.77 + i * 0.29);
          if (season === 'spring') {
            if (sp === 'maple') {
              // Soft poetic mountain peach blossoms (rich blush & deep rose without chalky white blowout!)
              if (r1 < 0.74) tmpC.setHSL(0.95 + r2 * 0.04, 0.54 + r1 * 0.18, 0.58 + r2 * 0.13);
              else tmpC.setHSL(0.28 + r2 * 0.05, 0.52, 0.34 + r1 * 0.10);
            } else if (sp === 'camphor') {
              tmpC.setHSL(0.27 + r1 * 0.06, 0.54 + r2 * 0.12, 0.26 + r2 * 0.13);
            } else {
              tmpC.setHSL(0.29 + r1 * 0.05, 0.50, 0.30 + r2 * 0.12);
            }
          } else if (season === 'summer') {
            if (sp === 'maple') {
              // Deep lush summer green maple canopy
              tmpC.setHSL(0.29 + r1 * 0.06, 0.52 + r2 * 0.14, 0.26 + r2 * 0.14);
            } else if (sp === 'camphor') {
              tmpC.setHSL(0.31 + r1 * 0.06, 0.50 + r2 * 0.14, 0.22 + r2 * 0.14);
            } else {
              tmpC.setHSL(0.30 + r1 * 0.05, 0.56, 0.30 + r2 * 0.12);
            }
          } else if (season === 'winter') {
            // Frosty pine-slate foliage with snow-white dusted crown tops!
            var snowTop = (r1 > 0.44) ? (0.48 + r2 * 0.46) : (0.14 + r2 * 0.18);
            if (sp === 'maple') {
              tmpC.setHSL(0.05 + r2 * 0.05, 0.20, 0.38).lerp(new THREE.Color(0xdfe8f2), Math.min(0.92, snowTop + 0.18));
            } else {
              tmpC.setHSL(0.36 + r2 * 0.06, 0.24, 0.22 + r1 * 0.08).lerp(new THREE.Color(0xe6eef6), snowTop);
            }
          } else {
            // Classic Autumn: fiery crimson maples & warm golden-olive camphors!
            tmpC.copy(it.color);
          }
          it.activeColor = tmpC.clone();
          im.setColorAt(i, tmpC.clone().convertSRGBToLinear());
        }
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      });
      // Sync hero wind-swaying actors' baseColor so wind glow uses the active seasonal palette!
      Object.keys(floraActors).forEach(function (ak) {
        var act = floraActors[ak];
        for (var c = 0; c < act.clusters.length; c++) {
          var cl = act.clusters[c];
          var bIt = buckets[cl.species] && buckets[cl.species][cl.instIdx];
          if (bIt && bIt.activeColor) cl.baseColor.copy(bIt.activeColor);
        }
      });
    }

    return { group: group, bgTreesGroup: bgTreesGroup, foliageMeshes: foliageMeshes, speciesInst: speciesInst, floraActors: floraActors, applyFoliageSeason: applyFoliageSeason };
  }

  /* ==================== 5. Song-Dynasty Ink-Jade Layered Mountain Silhouettes (宋画叠嶂远山) ==================== */
  function buildMountainRanges(THREE) {
    var group = new THREE.Group();
    group.name = 'MountainRanges';
    var mats = [];

    // Pushed further back with deep serene ink-pine / celadon-jade atmospheric gradation (zero smooth clay blobs!)
    var layers = [
      { radius: 175, segs: 128, baseH: 14, amp: 32, seed: 11, mistH: 11, haze: 0.08, baseCol: 0x152822, peakCol: 0x26433a },
      { radius: 245, segs: 120, baseH: 24, amp: 46, seed: 29, mistH: 18, haze: 0.22, baseCol: 0x1b3233, peakCol: 0x315050 },
      { radius: 335, segs: 112, baseH: 38, amp: 62, seed: 53, mistH: 28, haze: 0.40, baseCol: 0x263d45, peakCol: 0x415c66 },
      { radius: 430, segs: 96,  baseH: 52, amp: 76, seed: 79, mistH: 40, haze: 0.58, baseCol: 0x364c58, peakCol: 0x566e7b }
    ];

    layers.forEach(function (ly) {
      var ringSegs = ly.segs;
      var vertRows = 10;
      var positions = [];
      var indices = [];

      for (var r = 0; r <= vertRows; r++) {
        var vr = r / vertRows;
        // Steep classical mountain profile peaking cleanly at vr = 0.72 then dropping off cleanly behind
        var rad = ly.radius + vr * 48.0;
        var profile = vr < 0.78 ? Math.pow(Math.sin((vr / 0.78) * Math.PI * 0.5), 1.35) : Math.max(0.0, 1.0 - (vr - 0.78) / 0.22);
        for (var s = 0; s <= ringSegs; s++) {
          var ang = (s / ringSegs) * Math.PI * 2;
          var ca = Math.cos(ang), sa = Math.sin(ang);
          var wx = ca * rad;
          var wz = sa * rad;

          // Wide dramatic creek valley vista opening directly behind the bridge (-z) so distant peaks step back in layers!
          var riverGap = 1.0 - 0.62 * Math.exp(-Math.pow(ca * 3.1, 2));
          // Sharp ridged-multifractal Southern Zhejiang peak silhouettes (crisp crags, zero smooth round hills!)
          var r1 = 1.0 - Math.abs(fbm2(ca * 3.4 + ly.seed, sa * 3.4 - ly.seed * 0.7) * 2.0 - 1.0);
          var r2 = 1.0 - Math.abs(fbm2(ca * 8.2 - ly.seed, sa * 8.2 + ly.seed * 1.1) * 2.0 - 1.0);
          var r3 = 1.0 - Math.abs(noise2(ca * 21.0 + ly.seed * 1.7, sa * 21.0 - ly.seed) * 2.0 - 1.0);
          var cragPeak = Math.pow(r1, 1.55) * 0.56 + Math.pow(r2, 1.75) * 0.32 + Math.pow(r3, 1.5) * 0.12;
          var slopeRib = (noise2(ca * 14.0 + vr * 4.5 + ly.seed, sa * 14.0 - vr * 3.2) - 0.5) * 5.2 * profile;
          var peakH = (ly.baseH * 0.65 + cragPeak * ly.amp) * riverGap;

          var y = -4.5 + profile * peakH + slopeRib;
          if (r === vertRows) y = -6.0;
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

  /* ==================== 5B. Authentic Sixi River Embankments, Cobblestone Plazas & Vernacular Village (17-05-55.jpg & 17-36-34.jpg!) ==================== */
  function buildSixiVillageAndPlazas(THREE, mats) {
    var group = new THREE.Group();
    group.name = 'SixiVillageAndPlazas';

    // 1) Height-Aligned Mossy Cobblestone Bridgehead Plazas (Exact match to West 8.35m & East 9.15m terraces!)
    var plazaMat = mats.cobblePlaza || mats.stepStone;
    var westPlaza = new THREE.Mesh(new THREE.BoxBufferGeometry(28.0, 0.42, 18.5), plazaMat);
    westPlaza.position.set(-32.2, 8.20, 0.0); // Top flush at y = 8.41m!
    westPlaza.receiveShadow = true;
    group.add(westPlaza);

    var eastPlaza = new THREE.Mesh(new THREE.BoxBufferGeometry(28.0, 0.42, 19.5), plazaMat);
    eastPlaza.position.set(32.5, 9.00, 0.0); // Top flush at y = 9.21m!
    eastPlaza.receiveShadow = true;
    group.add(eastPlaza);

    // 2) Authentic Curved Dry-Laid Mossy Stone Embankment Walls hugging all 3 banks (17-05-55_2.jpg & 17-03-23.jpg!)
    var embSpecs = [
      // Bank 1 (West): Low curved riverfront retaining wall below West bridgehead & village
      { x: -25.5, y: 2.0, z: 10.6, w: 16.0, h: 4.8, d: 3.4, ry:  0.14 },
      { x: -39.0, y: 1.8, z: 14.2, w: 18.0, h: 4.4, d: 3.4, ry:  0.22 },
      // Bank 2 (East Camphor Peninsula): Stepped stone retaining wall edging the eastern tributary
      { x:  25.5, y: 2.6, z: 12.2, w: 14.0, h: 5.8, d: 3.6, ry: -0.18 },
      { x:  36.5, y: 1.5, z: 19.8, w: 22.0, h: 3.8, d: 3.2, ry: -0.16 },
      // Bank 3 (South Foreground): Low stone revetment edging the foreground garden bank
      { x:  14.0, y: 0.7, z: 42.5, w: 24.0, h: 2.2, d: 2.8, ry: -0.18 }
    ];
    embSpecs.forEach(function (em) {
      var wall = new THREE.Mesh(new THREE.BoxBufferGeometry(em.w, em.h, em.d), mats.abutmentStone);
      wall.position.set(em.x, em.y, em.z);
      wall.rotation.y = em.ry;
      wall.castShadow = true; wall.receiveShadow = true;
      group.add(wall);
      var cap = new THREE.Mesh(new THREE.BoxBufferGeometry(em.w + 0.25, 0.22, em.d + 0.25), mats.stepStone);
      cap.position.set(em.x, em.y + em.h * 0.5 + 0.08, em.z);
      cap.rotation.y = em.ry;
      cap.receiveShadow = true;
      group.add(cap);
    });

    // 2B) Authentic Foreground Stone-Flagged Garden Path with Wooden Stakes & Red-Leafed Shrubs (Bank 3, 17-03-23.jpg!)
    var pathGroup = new THREE.Group();
    var shrubMatA = new THREE.MeshStandardMaterial({ color: 0x2b4024, roughness: 0.92, metalness: 0.0 });
    var shrubMatB = new THREE.MeshStandardMaterial({ color: 0x3b532c, roughness: 0.92, metalness: 0.0 });
    var shrubGeo  = new THREE.IcosahedronBufferGeometry(0.46, 1);
    var stakeGeo  = new THREE.CylinderBufferGeometry(0.055, 0.065, 0.52, 6);
    var pathPts = [
      new THREE.Vector3(-2.0, 1.55, 42.0),
      new THREE.Vector3( 5.5, 2.05, 44.5),
      new THREE.Vector3(14.5, 2.45, 46.8),
      new THREE.Vector3(24.0, 2.85, 48.2)
    ];
    var pathCurve = new THREE.CatmullRomCurve3(pathPts);
    for (var pi = 0; pi <= 24; pi++) {
      var pt = pathCurve.getPoint(pi / 24);
      var tan = pathCurve.getTangent(pi / 24);
      var pYaw = -Math.atan2(tan.z, tan.x);
      var slab = new THREE.Mesh(new THREE.BoxBufferGeometry(1.35, 0.16, 2.35), plazaMat);
      slab.position.set(pt.x, terrainY(pt.x, pt.z) + 0.04, pt.z);
      slab.rotation.y = pYaw;
      slab.receiveShadow = true;
      pathGroup.add(slab);

      // Rustic wooden border stakes flanking the garden path (17-03-23.jpg!)
      [-1.32, 1.32].forEach(function (sideOff) {
        var nx = -tan.z * sideOff, nz = tan.x * sideOff;
        var stMesh = new THREE.Mesh(stakeGeo, mats.agedWood);
        stMesh.position.set(pt.x + nx, terrainY(pt.x + nx, pt.z + nz) + 0.20, pt.z + nz);
        pathGroup.add(stMesh);
      });

      // Natural low-profile mossy creekside fern & boxwood clusters along Bank 3 (zero bright pink blobs!)
      if (pi % 4 === 1) {
        var bx = pt.x + tan.z * 2.1, bz = pt.z - tan.x * 2.1;
        var by = terrainY(bx, bz);
        var clus = new THREE.Group();
        clus.position.set(bx, by + 0.14, bz);
        var offsets = [[0, 0.08, 0, 1.35, 0.58, 1.25], [-0.42, 0.02, 0.25, 0.95, 0.50, 0.92], [0.40, 0.0, -0.22, 1.05, 0.48, 0.95]];
        for (var oi = 0; oi < offsets.length; oi++) {
          var of = offsets[oi];
          var sm = new THREE.Mesh(shrubGeo, oi === 1 ? shrubMatB : shrubMatA);
          sm.position.set(of[0], of[1], of[2]);
          sm.scale.set(of[3], of[4], of[5]);
          sm.rotation.y = pi * 1.1 + oi * 1.9;
          clus.add(sm);
        }
        pathGroup.add(clus);
      }
    }
    group.add(pathGroup);

    // 3) Traditional Southern Zhejiang White-Wall & Grey-Tile Vernacular Village Houses (白墙黛瓦古村落, 17-05-55.jpg!)
    var wallWhiteMat = mats.plasterWhite;
    var wallWoodMat  = mats.rawWall || mats.houseWall;
    var roofTileMat  = mats.roofTileSmall;
    var ridgeWhiteM  = mats.ridgeWhite;

    function addVillageHouse(x, z, w, h, d, rotY, isTimberUpper) {
      var y0 = terrainY(x, z) - 0.5;
      var hg = new THREE.Group();
      hg.position.set(x, y0, z);
      hg.rotation.y = rotY || 0;

      // Solid stone plinth
      var plinth = new THREE.Mesh(new THREE.BoxBufferGeometry(w + 0.4, 2.2, d + 0.4), mats.abutmentStone);
      plinth.position.y = 0.6;
      plinth.receiveShadow = true;
      hg.add(plinth);

      // Main whitewashed lime-plaster body (or lower stone/white + upper raw timber loft)
      var body = new THREE.Mesh(new THREE.BoxBufferGeometry(w, h, d), isTimberUpper ? wallWhiteMat : wallWhiteMat);
      body.position.y = 1.6 + h * 0.5;
      body.castShadow = true; body.receiveShadow = true;
      hg.add(body);

      if (isTimberUpper) {
        var upper = new THREE.Mesh(new THREE.BoxBufferGeometry(w + 0.12, h * 0.46, d + 0.12), wallWoodMat);
        upper.position.y = 1.6 + h * 0.77;
        hg.add(upper);
      }

      // Traditional recessed dark-frame lattice windows (warm dusk glow)
      var winN = Math.max(2, Math.floor(w / 2.8));
      for (var wi = 0; wi < winN; wi++) {
        var wx = -w * 0.34 + (winN > 1 ? (wi / (winN - 1)) * w * 0.68 : 0);
        var win1 = new THREE.Mesh(new THREE.BoxBufferGeometry(0.95, 1.10, 0.12), mats.latticeWindow);
        win1.position.set(wx, 1.6 + h * 0.62, d * 0.5 + 0.04);
        hg.add(win1);
        var win2 = win1.clone();
        win2.position.z = -d * 0.5 - 0.04;
        hg.add(win2);
      }

      // Pitched Southern Zhejiang grey clay-tile double-slope roof + white plaster ridge
      var roofPeak = 1.6 + h + d * 0.36;
      var eaveY = 1.6 + h - 0.12;
      var slopeLen = Math.hypot(d * 0.58, roofPeak - eaveY);
      var slopeAng = Math.atan2(roofPeak - eaveY, d * 0.58);
      [-1, 1].forEach(function (sz) {
        var sl = new THREE.Mesh(new THREE.BoxBufferGeometry(w + 1.1, 0.16, slopeLen), roofTileMat);
        sl.position.set(0, (roofPeak + eaveY) * 0.5, sz * (d * 0.29));
        sl.rotation.x = sz * slopeAng;
        sl.castShadow = true; sl.receiveShadow = true;
        hg.add(sl);
      });
      var ridge = new THREE.Mesh(new THREE.BoxBufferGeometry(w + 1.15, 0.24, 0.24), ridgeWhiteM);
      ridge.position.y = roofPeak + 0.06;
      hg.add(ridge);

      // Triangular white gable ends
      [-1, 1].forEach(function (ex) {
        var shape = new THREE.Shape();
        shape.moveTo(-d * 0.5, 0);
        shape.lineTo( d * 0.5, 0);
        shape.lineTo(0, roofPeak - eaveY);
        shape.closePath();
        var gGeo = new THREE.ExtrudeBufferGeometry(shape, { depth: 0.18, bevelEnabled: false });
        gGeo.rotateY(Math.PI / 2);
        var gab = new THREE.Mesh(gGeo, wallWhiteMat);
        gab.position.set(ex * (w * 0.5 - 0.09), eaveY, 0);
        hg.add(gab);
      });

      group.add(hg);
    }

    // Curated village clusters seated flush on aligned West (8.35m) & East (9.15m) terraces (17-05-55_2.jpg!)
    addVillageHouse(-42.5,  -8.5, 12.0, 4.6, 6.2,  0.08, true);
    addVillageHouse(-36.5, -22.5,  9.8, 4.2, 5.6, -0.18, false);
    addVillageHouse(-45.0,   7.5, 10.5, 4.4, 5.8,  0.14, true);
    addVillageHouse( 42.5, -10.5, 11.5, 4.8, 6.4, -0.12, true);
    addVillageHouse( 37.5, -24.5,  9.4, 4.2, 5.5,  0.15, false);
    addVillageHouse( 44.5,   9.5, 10.4, 4.4, 5.8, -0.18, true);

    return group;
  }


  /* ==================== 5B. Dual-Layer 2.5D High-Res Curved Mountain Backdrops (Parallax Vista!) ==================== */
  function buildCurvedMountainBackdrops(THREE) {
    var group = new THREE.Group();
    group.name = 'CurvedMountainBackdrops';

    // FULL 360° Seamless Dual-Layer High-Res Mountain Surround (eliminates ALL blank gaps behind & beside bridge!)
    var farGeo = new THREE.CylinderBufferGeometry(176, 176, 102, 72, 1, true);
    var farMat = global.ShowcaseShaders.createBackdropCurtainMaterial(THREE, { fogMix: 0.20, rimBoost: 0.36 });
    var farMesh = new THREE.Mesh(farGeo, farMat);
    farMesh.position.set(0, 35.0, 0);
    farMesh.rotation.y = Math.PI * 0.5;
    farMesh.renderOrder = -8;
    farMesh.frustumCulled = false;
    group.add(farMesh);

    var midGeo = new THREE.CylinderBufferGeometry(122, 122, 68, 64, 1, true);
    var midMat = global.ShowcaseShaders.createBackdropCurtainMaterial(THREE, { fogMix: 0.10, rimBoost: 0.24 });
    var midMesh = new THREE.Mesh(midGeo, midMat);
    midMesh.position.set(0, 22.5, 0);
    midMesh.rotation.y = Math.PI * 0.5;
    midMesh.renderOrder = -5;
    midMesh.frustumCulled = false;
    group.add(midMesh);

    return { group: group, farMesh: farMesh, midMesh: midMesh, farMat: farMat, midMat: midMat };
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
    var waterGeo = new THREE.PlaneBufferGeometry(220, 260, 48, 64);
    waterGeo.rotateX(-Math.PI / 2);
    var waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = 0.0;
    waterMesh.name = 'CreekWater';
    root.add(waterMesh);

    // Canyon Terrain, Dingbu Stepping Stones, Boulders, Ancient Trees, Mountain Ranges
    var terrain = buildTerrain(THREE);
    var dingbu = buildDingbuBridge(THREE, bridgeMats);
    var boulders = buildMossyBoulders(THREE);
    var forest = buildBotanicalForest(THREE, bridgeMats);
    var mountains = buildMountainRanges(THREE);
    new THREE.TextureLoader().load('textures/forest_canopy_albedo.jpg', function (ftex) {
      ftex.wrapS = ftex.wrapT = THREE.RepeatWrapping;
      ftex.anisotropy = 4;
      for (var mi = 0; mi < mountains.materials.length; mi++) {
        var mu = mountains.materials[mi].uniforms;
        if (mu && mu.uForestTex) {
          mu.uForestTex.value = ftex;
          mu.uHasForestTex.value = 1.0;
        }
      }
    });
    var village = buildSixiVillageAndPlazas(THREE, bridgeMats);
    var backdrops = buildCurvedMountainBackdrops(THREE);

    var earthGroup = new THREE.Group();
    earthGroup.name = 'EarthValleyGroup';
    earthGroup.add(terrain);
    earthGroup.add(boulders);
    earthGroup.add(village);

    // Traditional Taishun Covered Wooden Creek Boat (溪上画舫, inspired by real Beijian upstream vista!)
    var boatGroup = new THREE.Group();
    boatGroup.name = 'CreekWoodenBoat';
    boatGroup.position.set(1.8, 0.04, -20.5);
    boatGroup.rotation.y = 0.24;
    var hullGeo = new THREE.BoxBufferGeometry(1.75, 0.44, 5.2);
    var hullMesh = new THREE.Mesh(hullGeo, bridgeMats.agedWood);
    hullMesh.position.y = 0.14;
    hullMesh.castShadow = true;
    boatGroup.add(hullMesh);
    [-1, 1].forEach(function (endS) {
      var prow = new THREE.Mesh(new THREE.ConeBufferGeometry(0.95, 1.45, 4), bridgeMats.agedWood);
      prow.rotation.x = endS * Math.PI * 0.5;
      prow.rotation.y = Math.PI * 0.25;
      prow.scale.set(0.92, 1.0, 0.36);
      prow.position.set(0, 0.22, endS * 3.15);
      boatGroup.add(prow);
    });
    var trim = new THREE.Mesh(new THREE.BoxBufferGeometry(1.86, 0.12, 4.9), bridgeMats.vermilion);
    trim.position.y = 0.36;
    boatGroup.add(trim);
    [[-0.78, -1.2], [0.78, -1.2], [-0.78, 1.2], [0.78, 1.2]].forEach(function (cp) {
      var post = new THREE.Mesh(new THREE.CylinderBufferGeometry(0.04, 0.045, 1.05, 6), bridgeMats.vermilion);
      post.position.set(cp[0], 0.88, cp[1]);
      boatGroup.add(post);
    });
    var canopy = new THREE.Mesh(
      new THREE.CylinderBufferGeometry(1.02, 1.02, 3.15, 12, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
      bridgeMats.roofTileSmall
    );
    canopy.rotation.x = Math.PI * 0.5;
    canopy.scale.set(1.0, 1.0, 0.56);
    canopy.position.set(0, 1.05, 0);
    canopy.castShadow = true;
    boatGroup.add(canopy);
    var bLantern = new THREE.Mesh(new THREE.SphereBufferGeometry(0.11, 8, 6), bridgeMats.lanternSilk);
    bLantern.position.set(0, 1.22, 1.52);
    boatGroup.add(bLantern);
    earthGroup.add(boatGroup);

    earthGroup.add(forest.group);
    earthGroup.add(mountains.group);
    earthGroup.add(backdrops.group);
    root.add(earthGroup);
    root.add(dingbu);

    var dingbuKeys = dingbu.userData.interactiveKeys || [];
    var highStones = dingbu.userData.highStones || [];
    var lowStones  = dingbu.userData.lowStones || [];
    var rippleCursor = 0;

    function addWaterRipple(x, z, time, strength) {
      var arr = waterMat.uniforms.uRipples && waterMat.uniforms.uRipples.value;
      if (!arr) return;
      arr[rippleCursor].set(x, z, time, strength !== undefined ? strength : 1.0);
      rippleCursor = (rippleCursor + 1) % arr.length;
    }

    function getDingbuStonePos(index, isHigh) {
      var arr = isHigh ? highStones : lowStones;
      if (!arr.length) return { x: 0, y: 0.45, z: 19.8 };
      var idx = Math.max(0, Math.min(arr.length - 1, index | 0));
      var m = arr[idx];
      return { x: m.position.x, y: 0.48 + (m.userData.dingbuKey.lift || 0), z: m.position.z };
    }

    /* Triggered by user click/strum (downward key press + bright glow + ripple) */
    function strikeDingbuMesh(mesh, time) {
      if (!mesh || !mesh.userData || !mesh.userData.dingbuKey) return;
      var dk = mesh.userData.dingbuKey;
      dk.press = 1.0;
      dk.liftVel += 4.2; // lively rebound after press!
      dk.glow = 1.25;
      mesh.material.emissive.setHex(dk.isHigh ? 0xf2c268 : 0x6ec2a4);
      addWaterRipple(mesh.position.x, mesh.position.z, time, dk.isHigh ? 1.15 : 0.92);
    }

    /* Triggered automatically by Canon notes / 8-chord bass / director choreography */
    function triggerStoneNote(index, isHigh, velocity, time, voiceId) {
      var arr = isHigh ? highStones : lowStones;
      if (!arr.length) return null;
      var idx = Math.max(0, Math.min(arr.length - 1, index | 0));
      var m = arr[idx];
      var dk = m.userData.dingbuKey;
      var v = velocity !== undefined ? velocity : 0.85;

      // Elastic upward water-organ impulse + warm architectural emissive color by voice!
      dk.liftVel = Math.max(dk.liftVel, (isHigh ? 5.6 : 4.8) * v);
      dk.glow = Math.min(1.5, Math.max(dk.glow, 1.15 * v));

      if (voiceId === 0) m.material.emissive.setHex(0xd88836);       // Bass: antique brass
      else if (voiceId === 1) m.material.emissive.setHex(0xf2c268);  // Voice 1: warm cedar gold
      else if (voiceId === 2) m.material.emissive.setHex(0xe05836);  // Voice 2: cinnabar ember
      else m.material.emissive.setHex(0x98d8c2);                     // Voice 3: Song jade-ivory

      // Ripple the creek right around the rising stone
      addWaterRipple(m.position.x, m.position.z, time, 0.88 * v);

      // Gentle sympathetic neighbor lift so the 27 stones feel like a fluid wave!
      if (idx > 0) {
        arr[idx - 1].userData.dingbuKey.liftVel += 1.6 * v;
        arr[idx - 1].userData.dingbuKey.glow = Math.max(arr[idx - 1].userData.dingbuKey.glow, 0.42 * v);
      }
      if (idx < arr.length - 1) {
        arr[idx + 1].userData.dingbuKey.liftVel += 1.6 * v;
        arr[idx + 1].userData.dingbuKey.glow = Math.max(arr[idx + 1].userData.dingbuKey.glow, 0.42 * v);
      }

      return { x: m.position.x, y: 0.55 + Math.max(0, dk.lift), z: m.position.z };
    }

    function updateDingbu(dt, musicFrame, time, kineticEnabled) {
      var d = Math.min(dt || 0.016, 0.05);
      var glowDecay = Math.exp(-d * 3.2);
      var pressDecay = Math.exp(-d * 8.5);
      var kinetic = kineticEnabled !== false;
      var mf = musicFrame || null;
      var isCustom = !!(kinetic && mf && mf.playing && mf.mode === 'custom' && mf.bins27);
      var isLiveCanon = !!(kinetic && mf && mf.playing && mf.mode === 'canon');
      var tSec = time || 0;

      for (var i = 0; i < dingbuKeys.length; i++) {
        var m = dingbuKeys[i];
        var dk = m.userData.dingbuKey;

        // Spring-damper physical bounce (crisp architectural rise & water settling)
        var targetLift = 0.0;
        if (isCustom) {
          var binVal = mf.bins27[dk.index] || 0;
          targetLift = dk.isHigh ? (binVal * 1.15) : (binVal * 0.72);
          dk.glow = Math.max(dk.glow * glowDecay, binVal * 1.35);
        } else if (isLiveCanon) {
          // Subtle continuous harmonic tide across all 27 stones beneath individual note leaps
          var stoneNorm = (dk.index / 26.0) * 2.0 - 1.0;
          var activeNorm = (mf.activeNodeX || 0) / 14.5;
          var waveDist = Math.abs(stoneNorm - activeNorm);
          var tide = Math.exp(-waveDist * waveDist * 4.5) * (0.14 + mf.bass * 0.34);
          var ripple = Math.sin(dk.index * 0.42 - tSec * 2.6) * 0.06 * (0.4 + mf.energy);
          targetLift = Math.max(0, tide + ripple);
          dk.glow = Math.max(dk.glow * glowDecay, tide * 1.1);
        } else {
          dk.glow *= glowDecay;
        }

        // Critically-damped spring integration
        var stiffness = 48.0;
        var damping = 9.2;
        var force = (targetLift - dk.lift) * stiffness - dk.liftVel * damping;
        dk.liftVel += force * d;
        dk.lift += dk.liftVel * d;
        if (dk.lift < -0.22) { dk.lift = -0.22; dk.liftVel *= -0.2; }
        if (dk.lift > 1.35) { dk.lift = 1.35; dk.liftVel *= 0.2; }

        dk.press *= pressDecay;

        var yOffset = (kinetic ? dk.lift : 0) - dk.press * 0.16;
        m.position.y = dk.baseY + yOffset;
        if (dk.cloned) {
          m.material.emissiveIntensity = dk.glow * 1.35;
        }
      }
    }

    function setCosmosMode(on) {
      earthGroup.visible = !on;
    }

    /* ==================== Wind-Driven Hero Tree & Bamboo Sway Physics ==================== */
    var floraActors = forest.floraActors || {};
    var speciesInst = forest.speciesInst || {};
    var floraKeys = Object.keys(floraActors);
    var _fDummy = new THREE.Object3D();
    var _fQuat  = new THREE.Quaternion();
    var _fEuler = new THREE.Euler();
    var _fVec   = new THREE.Vector3();
    var _fCol   = new THREE.Color();
    var _glowWarm = new THREE.Color(0xffe094);

    function triggerFloraActor(actorIdx, strength, windDir) {
      var a = floraActors[actorIdx];
      if (!a) return null;
      var s = Math.min(1.25, strength !== undefined ? strength : 0.85) * a.bendScale;
      var dir = windDir !== undefined ? windDir : 1.0;
      // Soft breeze gust goal (never slams velocity abruptly -> zero mechanical jerk!)
      a.gustGoalZ = Math.max(-0.22, Math.min(0.22, a.gustGoalZ - dir * 0.095 * s));
      a.gustGoalX = Math.max(-0.14, Math.min(0.14, a.gustGoalX + (Math.random() - 0.5) * 0.06 * s));
      a.glow = Math.min(0.85, Math.max(a.glow, 0.72 * Math.min(1.1, strength || 1.0)));
      return a.canopyPos;
    }

    function getFloraPos(actorIdx) {
      var a = floraActors[actorIdx];
      return a ? a.canopyPos : null;
    }

    function triggerDingbuWave(strength, time) {
      var amp = strength !== undefined ? strength : 1.0;
      for (var i = 0; i < highStones.length; i++) {
        var frac = Math.sin((i / Math.max(1, highStones.length - 1)) * Math.PI);
        var dkH = highStones[i].userData.dingbuKey;
        dkH.liftVel = Math.max(dkH.liftVel, (2.6 + frac * 3.8) * amp);
        dkH.glow = Math.max(dkH.glow, (0.45 + frac * 0.75) * amp);
        if (lowStones[i]) {
          var dkL = lowStones[i].userData.dingbuKey;
          dkL.liftVel = Math.max(dkL.liftVel, (2.0 + frac * 2.8) * amp);
          dkL.glow = Math.max(dkL.glow, (0.35 + frac * 0.65) * amp);
        }
      }
      addWaterRipple( 7.4, 27.2, time, 1.1 * amp);
      addWaterRipple(12.2, 20.6, time, 0.85 * amp);
      addWaterRipple( 2.6, 33.8, time, 0.85 * amp);
    }

    /* Silky, critically-damped organic mountain-breeze physics with height-weighted crown flex & per-cluster leaf flutter */
    function updateFlora(dt, time, musicFrame, windFrontX, kineticEnabled, onWindBrushTree) {
      if (boatGroup) {
        boatGroup.position.y = 0.04 + Math.sin(time * 1.35) * 0.035;
        boatGroup.rotation.z = Math.sin(time * 1.15) * 0.028;
        boatGroup.rotation.x = Math.cos(time * 0.92) * 0.016;
      }
      if (!earthGroup.visible) return;
      var d = Math.min(dt || 0.016, 0.05);
      var mf = musicFrame || null;
      var playing = !!(mf && mf.playing);
      var energy = playing ? (0.35 + (mf.energy || 0) * 0.85) : 0.22;
      var dirtySpecies = {};

      for (var k = 0; k < floraKeys.length; k++) {
        var a = floraActors[floraKeys[k]];
        a.gustCooldown = Math.max(0, a.gustCooldown - d);

        // Gently relax impulse gust goals like real wind dying down
        a.gustGoalZ *= Math.exp(-d * 1.35);
        a.gustGoalX *= Math.exp(-d * 1.45);

        // 1. Passing luminous wind-particle front smoothly sweeps through the canopy
        var windPush = 0.0;
        if (kineticEnabled !== false && windFrontX !== undefined && playing) {
          var dx = a.x - windFrontX;
          var distAbs = Math.abs(dx);
          if (distAbs < 12.0) {
            var gustEnv = Math.exp(-(dx * dx) / 48.0);
            windPush = -gustEnv * (0.095 + (mf.mid || 0) * 0.085) * a.bendScale;
            if (distAbs < 3.4 && a.gustCooldown <= 0) {
              a.gustCooldown = 2.4;
              a.gustGoalZ = Math.max(-0.20, a.gustGoalZ - 0.065 * a.bendScale);
              a.glow = Math.max(a.glow, 0.58);
              if (onWindBrushTree) onWindBrushTree(a.actorIdx, a.canopyPos);
            }
          }
        }

        // 2. Custom MP3 8-band gentle wind lean
        var eqPush = 0.0;
        if (kineticEnabled !== false && playing && mf.mode === 'custom' && mf.segBands8) {
          var bandV = mf.segBands8[a.actorIdx] || 0;
          eqPush = -bandV * 0.12 * a.bendScale;
          a.glow = Math.max(a.glow, bandV * 0.72);
        }

        // 3. Two-stage viscous wind filtering (eliminates ALL sharp mechanical snaps!)
        var rawTargetZ = (kineticEnabled !== false ? (windPush + eqPush + a.gustGoalZ) : 0.0);
        var rawTargetX = (kineticEnabled !== false ? a.gustGoalX : 0.0);
        var filterRate = Math.min(1, d * 2.4);
        a.gustSmoothZ += (rawTargetZ - a.gustSmoothZ) * filterRate;
        a.gustSmoothX += (rawTargetX - a.gustSmoothX) * filterRate;

        // Multi-harmonic slow valley breeze (golden-ratio frequencies so it never looks repetitive!)
        var b1 = Math.sin(time * (0.58 + a.actorIdx * 0.07) + a.x * 0.08);
        var b2 = Math.sin(time * (0.94 + a.actorIdx * 0.09) + a.z * 0.11) * 0.45;
        var breezeZ = (b1 + b2) * 0.024 * energy * a.bendScale;
        var breezeX = Math.cos(time * (0.51 + a.actorIdx * 0.06) + a.z * 0.09) * 0.018 * energy * a.bendScale;

        var goalZ = a.gustSmoothZ + breezeZ;
        var goalX = a.gustSmoothX + breezeX;

        // Soft critically-damped organic spring (slow, heavy, deeply-rooted wood!)
        var stiff = a.bendScale > 1.3 ? 6.8 : 4.8; // bamboo slightly more supple than ancient camphor
        var damp  = a.bendScale > 1.3 ? 4.6 : 4.2;
        a.velZ += ((goalZ - a.swayZ) * stiff - a.velZ * damp) * d;
        a.velX += ((goalX - a.swayX) * stiff - a.velX * damp) * d;
        a.swayZ += a.velZ * d;
        a.swayX += a.velX * d;
        a.swayZ = Math.max(-0.22, Math.min(0.22, a.swayZ));
        a.swayX = Math.max(-0.15, Math.min(0.15, a.swayX));
        a.glow *= Math.exp(-d * 1.8);

        // Rooted heavy trunk barely tilts (32% of crown sway) -> completely natural & grounded!
        var trunkZ = a.swayZ * 0.34;
        var trunkX = a.swayX * 0.34;
        for (var p = 0; p < a.pivots.length; p++) {
          var pg = a.pivots[p].group;
          pg.rotation.z = trunkZ;
          pg.rotation.x = trunkX;
        }

        // Height-weighted quadratic crown bending + independent silky per-cluster leaf flutter!
        var invH = 1.0 / a.canopyH;
        var windIntensity = Math.min(1.0, Math.abs(a.swayZ) * 6.0 + 0.25);

        for (var ci = 0; ci < a.clusters.length; ci++) {
          var cl = a.clusters[ci];
          var im = speciesInst[cl.species];
          if (!im) continue;

          var hNorm = Math.max(0.0, Math.min(1.35, cl.localPos.y * invH));
          var flexPow = Math.pow(hNorm, 1.55); // upper branches flex smoothly while lower boughs stay calm!

          var ph = cl.flutterPhase || 0;
          var sp = cl.flutterSpeed || 1.0;
          var rustleX = Math.sin(time * (1.35 * sp) + ph) * 0.14 * flexPow * windIntensity;
          var rustleY = Math.cos(time * (1.85 * sp) + ph * 1.4) * 0.08 * flexPow * windIntensity;
          var rustleZ = Math.sin(time * (1.10 * sp) + ph * 0.7) * 0.11 * flexPow * windIntensity;

          // Parabolic horizontal drift of upper foliage tips in wind direction
          var bendDispX = -a.swayZ * cl.localPos.y * (0.34 + 0.92 * flexPow) + rustleX;
          var bendDispZ =  a.swayX * cl.localPos.y * (0.34 + 0.85 * flexPow) + rustleZ;
          var bendDispY = -Math.abs(a.swayZ) * cl.localPos.y * 0.12 * flexPow + rustleY;

          _fDummy.position.set(
            cl.pivotPos.x + cl.localPos.x + bendDispX,
            cl.pivotPos.y + cl.localPos.y + bendDispY,
            cl.pivotPos.z + cl.localPos.z + bendDispZ
          );
          _fDummy.rotation.set(
            cl.baseRot.x + a.swayX * (0.45 + flexPow * 0.55) + rustleZ * 0.35,
            cl.baseRot.y + rustleX * 0.25,
            cl.baseRot.z + a.swayZ * (0.45 + flexPow * 0.65) + rustleY * 0.45
          );
          _fDummy.scale.setScalar(cl.scale * (1.0 + a.glow * 0.04));
          _fDummy.updateMatrix();
          im.setMatrixAt(cl.instIdx, _fDummy.matrix);
          if (im.setColorAt) {
            _fCol.copy(cl.baseColor).lerp(_glowWarm, a.glow * 0.30).convertSRGBToLinear();
            im.setColorAt(cl.instIdx, _fCol);
          }
          dirtySpecies[cl.species] = im;
        }
      }

      var dirtyKeys = Object.keys(dirtySpecies);
      for (var dk2 = 0; dk2 < dirtyKeys.length; dk2++) {
        var mesh = dirtySpecies[dirtyKeys[dk2]];
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }

    return {
      group: root,
      earthGroup: earthGroup,
      mountainGroup: mountains.group,
      backdrops: backdrops,
      villageGroup: village,
      bgTreesGroup: forest.bgTreesGroup,
      setCosmosMode: setCosmosMode,
      floraActors: floraActors,
      triggerFloraActor: triggerFloraActor,
      getFloraPos: getFloraPos,
      triggerDingbuWave: triggerDingbuWave,
      updateFlora: updateFlora,
      skyMesh: skyMesh,
      skyMat: skyMat,
      waterMesh: waterMesh,
      waterMat: waterMat,
      mountainMats: mountains.materials,
      dingbuKeys: dingbuKeys,
      highStones: highStones,
      lowStones: lowStones,
      getDingbuStonePos: getDingbuStonePos,
      strikeDingbuMesh: strikeDingbuMesh,
      triggerStoneNote: triggerStoneNote,
      addWaterRipple: addWaterRipple,
      updateDingbu: updateDingbu,
      terrainY: terrainY,
      riverCenterX: riverCenterX,
      terrainUniforms: terrain.userData.terrainUniforms,
      setFoliageSeason: forest.applyFoliageSeason,
      ensureSeasonalTextures: function (season) {
        var tu = terrain.userData.terrainUniforms;
        if (season === 'autumn' && tu && tu.uAutumnReady.value < 0.5 && !tu._autLoading) {
          tu._autLoading = true;
          new THREE.TextureLoader().load('textures/forest_autumn_albedo.jpg', function (atex) {
            atex.wrapS = atex.wrapT = THREE.RepeatWrapping;
            atex.anisotropy = 4;
            tu.uAutumnMap.value = atex;
            tu.uAutumnReady.value = 1.0;
            for (var mi = 0; mi < mountains.materials.length; mi++) {
              var mu = mountains.materials[mi].uniforms;
              if (mu && mu.uAutumnTex) {
                mu.uAutumnTex.value = atex;
                mu.uHasAutumnTex.value = 1.0;
              }
            }
          });
        }
        if (season === 'winter' && tu && tu.uSnowReady.value < 0.5 && !tu._snowLoading) {
          tu._snowLoading = true;
          if (bridgeMats && bridgeMats.ensureSnowLoaded) bridgeMats.ensureSnowLoaded();
          new THREE.TextureLoader().load('textures/snow_albedo.jpg', function (stex) {
            stex.wrapS = stex.wrapT = THREE.RepeatWrapping;
            stex.anisotropy = 4;
            tu.uSnowMap.value = stex;
            tu.uSnowReady.value = 1.0;
            for (var mi2 = 0; mi2 < mountains.materials.length; mi2++) {
              var mu2 = mountains.materials[mi2].uniforms;
              if (mu2 && mu2.uSnowTex) {
                mu2.uSnowTex.value = stex;
                mu2.uHasSnowTex.value = 1.0;
              }
            }
          });
        }
      },
      updateSeasonalVisuals: function (snowAmt, autumnMix, springTint) {
        var tu = terrain.userData.terrainUniforms;
        if (tu) {
          tu.uSnowAmount.value = snowAmt;
          tu.uAutumnMix.value  = autumnMix;
          tu.uSpringTint.value = springTint;
        }
        for (var mi = 0; mi < mountains.materials.length; mi++) {
          var mu = mountains.materials[mi].uniforms;
          if (mu && mu.uSnowAmount) {
            mu.uSnowAmount.value = snowAmt;
            mu.uAutumnMix.value  = autumnMix;
            mu.uSpringTint.value = springTint;
          }
        }
        if (bridgeMats && bridgeMats.seasonUniforms) {
          bridgeMats.seasonUniforms.uSnowAmount.value = snowAmt;
        }
        if (waterMat && waterMat.uniforms && waterMat.uniforms.uWinterFactor) {
          waterMat.uniforms.uWinterFactor.value = snowAmt;
        }
      }
    };
  }

  global.ShowcaseEnvironment = {
    build: buildEnvironment,
    terrainY: terrainY,
    riverCenterX: riverCenterX
  };
})(window);
