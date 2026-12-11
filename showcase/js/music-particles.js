/*!
 * Beijian Bridge Showcase — V3 Multicolor Spectral GPU Particle & Silk Ribbon Engine
 * Pure Three.js r128, Desktop GPU Cinema Grade:
 *   - 6 Curated Multicolor Palettes + Real-Time 4-Voice Color Pickers + Rainbow Prism Controls
 *   - Saturation-Protected Additive Shaders (rich jewel-toned colors, NEVER washed-out white!)
 *   - Layer 1 (6 Draw Calls): 3 Primary Calligraphic Silk Ribbons + 3 Companion Prism Filaments
 *   - Layer 2 (1 Draw Call) : 85,000 Velocity-Stretched Anisotropic Rainbow Streaks synced to 8 bridge segments
 *   - Layer 3 (16 Draw Calls): 8-Segment Leaping Spectral Shockwave Halos + Vertical Stardust Curtains
 *   - Layer 4 (1 Draw Call) : 6,000 Multicolor Comet-Trail Water-Harp Arcs leaping from the 27 Dingbu stones
 * Reflects in real time inside both the mountain creek AND the Cosmic Star-Mirror Pool!
 */
(function (global) {
  'use strict';

  var ARCH_NODES = [
    [-14.50,  5.88, 0.0],
    [ -9.48,  8.86, 0.0],
    [ -6.73,  9.90, 0.0],
    [ -4.74, 10.68, 0.0],
    [  4.74, 10.68, 0.0],
    [  6.73,  9.90, 0.0],
    [  9.48,  8.86, 0.0],
    [ 14.50,  5.88, 0.0]
  ];

  /* 6 Classical Serene Chinese Mineral & Ink-Gold Palettes (古典幽深惬意 · 彻底告别霓虹五彩!) */
  var COLOR_PRESETS = {
    song_gold: {
      name: '宋韵描金',
      colors: ['#c9a461', '#b48248', '#6f968a', '#ded2bc'],
      rainbowSpread: 0.05,
      rainbowFlow: 0.03,
      saturation: 0.82
    },
    pine_ink: {
      name: '松烟石青',
      colors: ['#4b756c', '#638b96', '#b39a68', '#98b4a8'],
      rainbowSpread: 0.06,
      rainbowFlow: 0.03,
      saturation: 0.78
    },
    lantern_warm: {
      name: '廊桥灯火',
      colors: ['#d48d46', '#a84434', '#c9a66b', '#e8d0a2'],
      rainbowSpread: 0.04,
      rainbowFlow: 0.02,
      saturation: 0.84
    },
    moon_mist: {
      name: '寒潭月影',
      colors: ['#9ab2c6', '#b4cbc5', '#58728a', '#e0d6c2'],
      rainbowSpread: 0.04,
      rainbowFlow: 0.02,
      saturation: 0.72
    },
    peach_rain: {
      name: '烟雨桃花',
      colors: ['#d69ca8', '#82a38f', '#e6d2d6', '#c6a678'],
      rainbowSpread: 0.05,
      rainbowFlow: 0.03,
      saturation: 0.76
    },
    autumn_maple: {
      name: '红枫霜叶',
      colors: ['#b54830', '#c7863e', '#886042', '#dfc084'],
      rainbowSpread: 0.05,
      rainbowFlow: 0.03,
      saturation: 0.86
    }
  };

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Reusable GLSL HSV / Spectral Color Engine (prevents whiteout, gives silky multi-color gradients!) */
  var GLSL_COLOR_HELPERS = [
    'vec3 rgb2hsv(vec3 c) {',
    '  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);',
    '  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));',
    '  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));',
    '  float d = q.x - min(q.w, q.y);',
    '  float e = 1.0e-10;',
    '  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);',
    '}',
    'vec3 hsv2rgb(vec3 c) {',
    '  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);',
    '  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);',
    '  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);',
    '}',
    'vec3 spectrumHue(float h) {',
    '  return hsv2rgb(vec3(fract(h), 0.96, 1.0));',
    '}',
    'vec3 applyColorGrade(vec3 baseCol, float spatialT, float phaseSeed, float tSec, float spread, float flow, float satBoost) {',
    '  vec3 hsv = rgb2hsv(max(baseCol, vec3(0.001)));',
    '  float hueShift = (spatialT * 0.85 + phaseSeed * 0.22) * spread + tSec * flow * 0.14;',
    '  hsv.x = fract(hsv.x + hueShift);',
    '  hsv.y = clamp(hsv.y * satBoost, 0.06, 0.92);',
    '  // Blend smoothly into pure 360° rainbow when rainbowSpread is cranked high!',
    '  vec3 graded = hsv2rgb(hsv);',
    '  vec3 fullPrism = spectrumHue(spatialT + tSec * flow * 0.18 + phaseSeed * 0.15);',
    '  return mix(graded, fullPrism, smoothstep(0.55, 1.0, spread) * 0.72);',
    '}'
  ].join('\n');

  function buildMusicParticles(THREE, scene) {
    var group = new THREE.Group();
    group.name = 'CanonMusicParticlesV3';

    var def = COLOR_PRESETS.song_gold;
    var sharedUniforms = {
      uTime:          { value: 0 },
      uPixelRatio:    { value: Math.min(window.devicePixelRatio || 1, 2) },
      uOpacity:       { value: 0.0 },
      uIntensity:     { value: 0.98 },
      uBass:          { value: 0.0 },
      uMid:           { value: 0.0 },
      uHigh:          { value: 0.0 },
      uClimax:        { value: 0.0 },
      uVoiceLevels:   { value: new THREE.Vector4(0.3, 0.3, 0.3, 0.3) },
      uActiveNodeX:   { value: -14.5 },
      uSegLifts:      { value: [0, 0, 0, 0, 0, 0, 0, 0] },
      uArtMode:       { value: 0 },
      uNightFactor:   { value: 0.35 },
      uCosmosFactor:  { value: 0.0 },
      // Live customizable 4-voice colors + spectral controls!
      uCol0:          { value: new THREE.Color(def.colors[0]) },
      uCol1:          { value: new THREE.Color(def.colors[1]) },
      uCol2:          { value: new THREE.Color(def.colors[2]) },
      uCol3:          { value: new THREE.Color(def.colors[3]) },
      uRainbowSpread: { value: def.rainbowSpread },
      uRainbowFlow:   { value: def.rainbowFlow },
      uSaturation:    { value: def.saturation }
    };

    /* ============================================================================
     * LAYER 1: 6 Volumetric Multicolor Calligraphic Silk Ribbons
     * ============================================================================ */
    var ribbonGeo = new THREE.PlaneBufferGeometry(1.0, 1.0, 220, 2);

    var ribbonVert = [
      'uniform float uTime;',
      'uniform float uBass;',
      'uniform float uMid;',
      'uniform float uHigh;',
      'uniform float uClimax;',
      'uniform vec4 uVoiceLevels;',
      'uniform int uRibbonVoice;',
      'uniform float uRibbonWidth;',
      'uniform float uRibbonOffset;',

      'varying vec2 vUv;',
      'varying float vEnergy;',
      'varying float vEdgeFade;',

      'float sanArchY(float x) {',
      '  float ax = abs(x);',
      '  if (ax <= 4.74) return 10.90;',
      '  return mix(10.90, 6.12, clamp((ax - 4.74) / 9.76, 0.0, 1.0));',
      '}',
      'float wuArchY(float x) {',
      '  float ax = abs(x);',
      '  if (ax <= 4.74) return 10.46;',
      '  if (ax <= 9.48) return mix(10.46, 9.16, (ax - 4.74) / 4.74);',
      '  return mix(9.16, 5.66, clamp((ax - 9.48) / 5.02, 0.0, 1.0));',
      '}',

      'vec3 evalRibbonCenter(float u, float t) {',
      '  float off = uRibbonOffset;',
      '  if (uRibbonVoice == 1) {',
      '    float s = u * 2.0 - 1.0;',
      '    float bx = s * 28.5;',
      '    float env = exp(-pow(bx / 16.5, 2.0));',
      '    float by = mix(1.9, sanArchY(clamp(bx, -14.5, 14.5)) - 0.35, env);',
      '    by += sin(u * 12.566 - t * 2.1 + off) * (0.78 + uVoiceLevels.y * 1.55 + uClimax * 0.65);',
      '    by += sin(u * 3.14159) * uClimax * 2.4;',
      '    float bz = sin(u * 6.28318 - t * 0.65 + off) * (4.5 + uClimax * 3.2) + cos(u * 9.42 + t * 0.4) * 1.15;',
      '    return vec3(bx, max(0.35, by), bz);',
      '  } else if (uRibbonVoice == 2) {',
      '    float s = (1.0 - u) * 2.0 - 1.0;',
      '    float bx = s * 27.5;',
      '    float env = exp(-pow(bx / 16.0, 2.0));',
      '    float by = mix(1.6, wuArchY(clamp(bx, -14.5, 14.5)) - 0.55, env);',
      '    by += cos(u * 15.708 - t * 2.4 + off) * (0.75 + uVoiceLevels.z * 1.65 + uClimax * 0.72);',
      '    float bz = -sin(u * 6.28318 - t * 0.72 + off) * (4.9 + uClimax * 3.6) - cos(u * 9.42 - t * 0.45) * 1.05;',
      '    return vec3(bx, max(0.35, by), bz);',
      '  } else {',
      '    float bz = mix(22.5, -26.0, u);',
      '    float underArch = exp(-pow(bz / 9.0, 2.0));',
      '    float spiralA = u * 11.0 - t * 1.15 + off;',
      '    float rad = mix(6.6, 3.1, underArch) * (0.74 + uClimax * 0.55);',
      '    float bx = sin(spiralA) * rad + sin(bz * 0.05) * 2.0;',
      '    float by = mix(1.1, 6.8 + uClimax * 8.6, underArch) + cos(spiralA) * (1.2 + uVoiceLevels.w * 2.3);',
      '    by += exp(-pow(bz / 5.5, 2.0)) * (2.6 + uHigh * 3.2 + uClimax * 4.5);',
      '    return vec3(bx, max(0.32, by), bz);',
      '  }',
      '}',

      'void main() {',
      '  vUv = uv;',
      '  float u = uv.x;',
      '  float v = uv.y * 2.0 - 1.0;',
      '  vEnergy = (uRibbonVoice == 1) ? uVoiceLevels.y : ((uRibbonVoice == 2) ? uVoiceLevels.z : uVoiceLevels.w);',
      '  vEdgeFade = smoothstep(0.0, 0.14, u) * smoothstep(1.0, 0.86, u);',

      '  vec3 p0 = evalRibbonCenter(u, uTime);',
      '  vec3 pPrev = evalRibbonCenter(max(0.0, u - 0.006), uTime);',
      '  vec3 pNext = evalRibbonCenter(min(1.0, u + 0.006), uTime);',
      '  vec3 tang = normalize(pNext - pPrev + vec3(0.0001));',

      '  float twist = u * 9.42 - uTime * 0.9 + uRibbonOffset;',
      '  vec3 upRef = normalize(vec3(sin(twist) * 0.45, cos(twist), sin(twist) * 0.45) + vec3(0.0, 0.65, 0.0));',
      '  vec3 binorm = normalize(cross(tang, upRef));',

      '  float wProfile = sin(u * 3.14159265);',
      '  float width = uRibbonWidth * (0.42 + wProfile * 0.78) * (0.74 + vEnergy * 0.85 + uClimax * 0.42);',
      '  vec3 wp = p0 + binorm * (v * width);',
      '  wp.y = max(0.22, wp.y);',
      '  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);',
      '}'
    ].join('\n');

    var ribbonFrag = [
      'precision highp float;',
      'uniform float uTime;',
      'uniform float uOpacity;',
      'uniform float uIntensity;',
      'uniform vec3 uCol0;',
      'uniform vec3 uCol1;',
      'uniform vec3 uCol2;',
      'uniform vec3 uCol3;',
      'uniform int uRibbonVoice;',
      'uniform float uRibbonOffset;',
      'uniform float uFlowSpeed;',
      'uniform float uRainbowSpread;',
      'uniform float uRainbowFlow;',
      'uniform float uSaturation;',
      'uniform int uArtMode;',
      'uniform float uNightFactor;',
      'uniform float uCosmosFactor;',

      'varying vec2 vUv;',
      'varying float vEnergy;',
      'varying float vEdgeFade;',
      GLSL_COLOR_HELPERS,

      'void main() {',
      '  float across = abs(vUv.y * 2.0 - 1.0);',
      '  float body = pow(max(0.0, 1.0 - across), 1.75);',
      '  float edgeLine = exp(-pow((across - 0.76) * 12.0, 2.0)) * 0.62;',
      '  float silkStrands = 0.72 + 0.28 * sin(vUv.y * 38.0 + sin(vUv.x * 24.0 - uTime * 2.2) * 2.0);',

      '  float flow1 = fract(vUv.x * 2.4 - uTime * uFlowSpeed);',
      '  float comet1 = pow(smoothstep(0.0, 0.85, flow1), 4.0) * smoothstep(1.0, 0.90, flow1);',
      '  float flow2 = fract(vUv.x * 1.5 - uTime * (uFlowSpeed * 0.72) + 0.47);',
      '  float comet2 = pow(smoothstep(0.0, 0.82, flow2), 3.0) * smoothstep(1.0, 0.88, flow2);',

      '  vec3 baseA = (uRibbonVoice == 1) ? uCol1 : ((uRibbonVoice == 2) ? uCol2 : uCol3);',
      '  vec3 baseB = (uRibbonVoice == 1) ? uCol0 : ((uRibbonVoice == 2) ? uCol3 : uCol1);',
      '  vec3 rawCol = mix(baseA, baseB, clamp(comet1 * 0.55 + across * 0.35, 0.0, 1.0));',
      '  vec3 col = applyColorGrade(rawCol, vUv.x, uRibbonOffset * 0.25, uTime, uRainbowSpread, uRainbowFlow, uSaturation);',

      '  float inkMode = (uArtMode == 1) ? 1.0 : 0.0;',
      '  if (uArtMode == 1) {',
      '    // Crisp mineral jade & antique gold silk stroke for Qinglv Ink-Wash (never muddy grey!)',
      '    col = mix(vec3(0.14, 0.62, 0.52), vec3(0.95, 0.76, 0.30), clamp(comet1 * 0.8 + 0.25, 0.0, 1.0));',
      '  } else if (uArtMode == 2) {',
      '    col = mix(col, vec3(0.28, 0.82, 1.0), 0.28);',
      '  }',

      '  // Restrained classical ink-gold mist luminosity (translucent gossamer, never neon!)',
      '  float hdrCap = mix(mix(0.64, 0.56, uNightFactor), 0.78, uCosmosFactor);',
      '  float pulse = 0.24 + comet1 * 0.65 + comet2 * 0.38;',
      '  float cosmosCalm = mix(1.0, 0.20, uCosmosFactor);',
      '  float alpha = (body * silkStrands * 0.24 + edgeLine * 0.16) * pulse * vEdgeFade * uOpacity * uIntensity * cosmosCalm * mix(1.0, 0.62, inkMode) * (0.30 + vEnergy * 0.48);',
      '  if (alpha < 0.004) discard;',
      '  gl_FragColor = vec4(col * hdrCap * (0.82 + comet1 * 0.24), clamp(alpha, 0.0, 0.42));',
      '}'
    ].join('\n');

    // V17: 3 gossamer, slow-gliding incense & valley-mist silk wisps (serene & painterly)
    var ribbonConfigs = [
      { voice: 1, width: 0.82, offset: 0.00, speed: 0.095 },
      { voice: 2, width: 0.70, offset: 1.85, speed: 0.082 },
      { voice: 3, width: 0.48, offset: 3.60, speed: 0.115 }
    ];

    var ribbonMeshes = [];
    ribbonConfigs.forEach(function (rc) {
      var mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime:          sharedUniforms.uTime,
          uBass:          sharedUniforms.uBass,
          uMid:           sharedUniforms.uMid,
          uHigh:          sharedUniforms.uHigh,
          uClimax:        sharedUniforms.uClimax,
          uVoiceLevels:   sharedUniforms.uVoiceLevels,
          uOpacity:       sharedUniforms.uOpacity,
          uIntensity:     sharedUniforms.uIntensity,
          uCol0:          sharedUniforms.uCol0,
          uCol1:          sharedUniforms.uCol1,
          uCol2:          sharedUniforms.uCol2,
          uCol3:          sharedUniforms.uCol3,
          uRainbowSpread: sharedUniforms.uRainbowSpread,
          uRainbowFlow:   sharedUniforms.uRainbowFlow,
          uSaturation:    sharedUniforms.uSaturation,
          uArtMode:       sharedUniforms.uArtMode,
          uNightFactor:   sharedUniforms.uNightFactor,
          uCosmosFactor:  sharedUniforms.uCosmosFactor,
          uRibbonVoice:   { value: rc.voice },
          uRibbonWidth:   { value: rc.width },
          uRibbonOffset:  { value: rc.offset },
          uFlowSpeed:     { value: rc.speed }
        },
        vertexShader: ribbonVert,
        fragmentShader: ribbonFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
      var mesh = new THREE.Mesh(ribbonGeo, mat);
      mesh.frustumCulled = false;
      group.add(mesh);
      ribbonMeshes.push(mesh);
    });

    /* ============================================================================
     * LAYER 2: Lazily-Allocated 48,000 Velocity-Stretched Multicolor Streaks
     * (ZERO RAM/VRAM allocated in default Natural Soundscape mode until user enables Particles!)
     * ============================================================================ */
    var MAIN_COUNT = 16000;
    var mainGeo = new THREE.BufferGeometry();
    var mainParticlesBuilt = false;
    function ensureMainParticlesBuilt() {
      if (mainParticlesBuilt) return;
      mainParticlesBuilt = true;
      var rng = mulberry32(202612);
      var positions = new Float32Array(MAIN_COUNT * 3);
      var aParam = new Float32Array(MAIN_COUNT * 4);
      var aExtra = new Float32Array(MAIN_COUNT * 4);
      for (var i = 0; i < MAIN_COUNT; i++) {
        var role;
        if (i < 3800) role = 0.0;
        else if (i < 7800) role = 1.0;
        else if (i < 11800) role = 2.0;
        else role = 3.0;

        positions[i * 3]     = (rng() - 0.5) * 58.0;
        positions[i * 3 + 1] = rng() * 24.0;
        positions[i * 3 + 2] = (rng() - 0.5) * 50.0;

        aParam[i * 4]     = rng();
        aParam[i * 4 + 1] = role;
        aParam[i * 4 + 2] = rng() * 2.0 - 1.0;
        aParam[i * 4 + 3] = rng() * Math.PI * 2.0;

        var gRand = ((rng() + rng() + rng()) / 3.0) * 2.0 - 1.0;
        aExtra[i * 4]     = gRand;
        aExtra[i * 4 + 1] = 0.55 + Math.pow(rng(), 1.8) * 1.75;
        aExtra[i * 4 + 2] = rng() * 2.0 - 1.0;
        aExtra[i * 4 + 3] = 0.75 + rng() * 0.55;
      }
      mainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      mainGeo.setAttribute('aParam',   new THREE.BufferAttribute(aParam, 4));
      mainGeo.setAttribute('aExtra',   new THREE.BufferAttribute(aExtra, 4));
    }

    var mainMat = new THREE.ShaderMaterial({
      uniforms: sharedUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: [
        'attribute vec4 aParam;',
        'attribute vec4 aExtra;',
        'uniform float uTime;',
        'uniform float uPixelRatio;',
        'uniform float uOpacity;',
        'uniform float uIntensity;',
        'uniform float uBass;',
        'uniform float uMid;',
        'uniform float uHigh;',
        'uniform float uClimax;',
        'uniform vec4 uVoiceLevels;',
        'uniform float uActiveNodeX;',
        'uniform float uSegLifts[8];',
        'uniform vec3 uCol0;',
        'uniform vec3 uCol1;',
        'uniform vec3 uCol2;',
        'uniform vec3 uCol3;',
        'uniform float uRainbowSpread;',
        'uniform float uRainbowFlow;',
        'uniform float uSaturation;',
        'uniform int uArtMode;',
        'uniform float uNightFactor;',
        'uniform float uCosmosFactor;',

        'varying vec3 vColor;',
        'varying float vAlpha;',
        'varying vec2 vDir2D;',
        'varying float vStretch;',
        GLSL_COLOR_HELPERS,

        'float getSegLift(float x) {',
        '  if (x < -16.59) return uSegLifts[0];',
        '  if (x < -11.85) return uSegLifts[1];',
        '  if (x <  -7.11) return uSegLifts[2];',
        '  if (x <   0.00) return uSegLifts[3];',
        '  if (x <   7.11) return uSegLifts[4];',
        '  if (x <  11.85) return uSegLifts[5];',
        '  if (x <  16.59) return uSegLifts[6];',
        '  return uSegLifts[7];',
        '}',
        'float deckY(float x) {',
        '  float r = x / 23.70;',
        '  return 11.22 - 1.10 * r * r;',
        '}',
        'float sanArchY(float x) {',
        '  float ax = abs(x);',
        '  if (ax <= 4.74) return 10.90;',
        '  return mix(10.90, 6.12, clamp((ax - 4.74) / 9.76, 0.0, 1.0));',
        '}',
        'float wuArchY(float x) {',
        '  float ax = abs(x);',
        '  if (ax <= 4.74) return 10.46;',
        '  if (ax <= 9.48) return mix(10.46, 9.16, (ax - 4.74) / 4.74);',
        '  return mix(9.16, 5.66, clamp((ax - 9.48) / 5.02, 0.0, 1.0));',
        '}',

        'vec3 curlSwirl(vec3 p, float t) {',
        '  return vec3(',
        '    sin(p.y * 0.34 + t * 0.95) * cos(p.z * 0.25 - t * 0.65),',
        '    cos(p.x * 0.20 - t * 0.75) * sin(p.z * 0.30 + t * 0.85),',
        '    sin(p.x * 0.24 + t * 0.70) * cos(p.y * 0.32 - t * 0.80)',
        '  );',
        '}',

        'vec3 evalParticlePos(float u, float role, float spread, float phase, float lane, float hBias) {',
        '  vec3 wp = vec3(0.0);',
        '  if (role < 0.5) {',
        '    // ROLE 0: Architectural Contour Dust hugging the 8 independent leaping bridge segments!',
        '    float bx = mix(-25.8, 25.8, u);',
        '    float segL = getSegLift(bx);',
        '    if (hBias > 0.20) {',
        '      float pavMask = exp(-pow(bx / 5.2, 2.0));',
        '      float ry = deckY(bx) + mix(2.95, 4.85, abs(lane)) + pavMask * (2.6 + uHigh * 1.4);',
        '      float rz = sign(spread) * mix(3.45, 0.25, abs(lane));',
        '      wp = vec3(bx, ry + segL * 1.28 + sin(uTime * 1.8 + phase) * 0.25, rz);',
        '    } else {',
        '      float ax = mix(-14.6, 14.6, u);',
        '      float aSegL = getSegLift(ax);',
        '      float ay = mix(wuArchY(ax), sanArchY(ax), 0.5);',
        '      float az = lane * (3.2 + aSegL * 0.55);',
        '      wp = vec3(ax, ay + aSegL * 1.15 + spread * 0.65, az);',
        '    }',
        '    wp += curlSwirl(wp * 0.42, uTime) * (0.20 + segL * 0.55 + uClimax * 0.9);',
        '  } else if (role < 1.5) {',
        '    float s = u * 2.0 - 1.0;',
        '    float bx = s * 28.5;',
        '    float env = exp(-pow(bx / 16.5, 2.0));',
        '    float by = mix(1.9, sanArchY(clamp(bx, -14.5, 14.5)) - 0.35, env);',
        '    by += sin(u * 12.566 - uTime * 2.1) * (0.78 + uVoiceLevels.y * 1.55 + uClimax * 0.65);',
        '    by += sin(u * 3.14159) * uClimax * 2.4 + getSegLift(bx) * 0.45;',
        '    float bz = sin(u * 6.28318 - uTime * 0.65) * (4.5 + uClimax * 3.2);',
        '    float orbR = (0.38 + abs(lane) * (1.85 + uClimax * 2.0));',
        '    float orbA = u * 22.0 + phase + uTime * 1.2;',
        '    wp = vec3(bx, by + sin(orbA) * orbR * 0.72, bz + cos(orbA) * orbR);',
        '    wp += curlSwirl(wp * 0.36, uTime) * (0.26 + uMid * 0.72 + uClimax * 1.25);',
        '  } else if (role < 2.5) {',
        '    float s = (1.0 - u) * 2.0 - 1.0;',
        '    float bx = s * 27.5;',
        '    float env = exp(-pow(bx / 16.0, 2.0));',
        '    float by = mix(1.6, wuArchY(clamp(bx, -14.5, 14.5)) - 0.55, env);',
        '    by += cos(u * 15.708 - uTime * 2.4) * (0.75 + uVoiceLevels.z * 1.65 + uClimax * 0.72) + getSegLift(bx) * 0.45;',
        '    float bz = -sin(u * 6.28318 - uTime * 0.72) * (4.9 + uClimax * 3.6);',
        '    float orbR = (0.38 + abs(lane) * (1.85 + uClimax * 2.0));',
        '    float orbA = -u * 24.0 + phase - uTime * 1.35;',
        '    wp = vec3(bx, by + sin(orbA) * orbR * 0.72, bz + cos(orbA) * orbR);',
        '    wp += curlSwirl(wp * 0.36, uTime + 4.0) * (0.26 + uMid * 0.72 + uClimax * 1.25);',
        '  } else {',
        '    float bz = mix(23.5, -28.0, u);',
        '    float underArch = exp(-pow(bz / 9.2, 2.0));',
        '    float helixA = u * 13.5 - uTime * 1.2 + phase * 0.6;',
        '    float rad = mix(7.8, 3.3, underArch) * (0.36 + abs(lane) * 0.96) * (1.0 + uClimax * 0.75);',
        '    float bx = sin(helixA) * rad + sin(bz * 0.05) * 2.2;',
        '    float by = mix(0.85, 6.8 + uClimax * 9.8, underArch) + cos(helixA) * (1.35 + uHigh * 2.9);',
        '    by += exp(-pow(bz / 6.0, 2.0)) * max(0.0, hBias) * (2.6 + uClimax * 7.8);',
        '    wp = vec3(bx, by, bz);',
        '    wp += curlSwirl(wp * 0.32, uTime * 1.1) * (0.30 + uHigh * 0.85 + uClimax * 1.5);',
        '  }',
        '  // In cosmos mode particles can even swirl gracefully slightly below y=0 around the floating bridge!',
        '  float minY = mix(0.18, -3.8, uCosmosFactor);',
        '  wp.y = max(minY, wp.y);',
        '  return wp;',
        '}',

        'void main() {',
        '  float u0     = aParam.x;',
        '  float role   = aParam.y;',
        '  float spread = aParam.z;',
        '  float phase  = aParam.w;',
        '  float lane   = aExtra.x;',
        '  float szRand = aExtra.y;',
        '  float hBias  = aExtra.z;',
        '  float spdVar = aExtra.w;',

        '  float baseSpd = role < 0.5 ? 0.015 : 0.064;',
        '  float speed = (baseSpd + uMid * 0.036 + uClimax * 0.052) * spdVar;',
        '  float u = fract(u0 + uTime * speed);',
        '  float edgeFade = role < 0.5 ? (0.85 + 0.15 * sin(u * 3.14159)) : (smoothstep(0.0, 0.10, u) * smoothstep(1.0, 0.88, u));',

        '  vec3 wp = evalParticlePos(u, role, spread, phase, lane, hBias);',
        '  vec3 wpNext = evalParticlePos(fract(u + 0.010), role, spread, phase, lane, hBias);',

        '  vec4 clipNow  = projectionMatrix * viewMatrix * vec4(wp, 1.0);',
        '  vec4 clipNext = projectionMatrix * viewMatrix * vec4(wpNext, 1.0);',
        '  vec2 ndcNow  = clipNow.xy / max(0.001, clipNow.w);',
        '  vec2 ndcNext = clipNext.xy / max(0.001, clipNext.w);',
        '  vec2 vel2D = ndcNext - ndcNow;',
        '  float velLen = length(vel2D);',
        '  vDir2D = velLen > 0.0002 ? (vel2D / velLen) : vec2(1.0, 0.0);',
        '  // Gentle soft teardrop/bokeh mote (zero aggressive EDM laser streaks!)',
        '  vStretch = 1.0 + clamp(velLen * 6.0, 0.0, 0.42);',

        '  float segL = getSegLift(wp.x);',
        '  float vEnergy = role < 0.5 ? max(uVoiceLevels.x, segL * 0.85) : (role < 1.5 ? uVoiceLevels.y : (role < 2.5 ? uVoiceLevels.z : uVoiceLevels.w));',

        '  // Vibrant 4-voice + spatial rainbow spectral color (zero white desaturation!)',
        '  vec3 baseCol = role < 0.5 ? uCol0 : (role < 1.5 ? uCol1 : (role < 2.5 ? uCol2 : uCol3));',
        '  float spatialT = clamp((wp.x + 26.0) / 52.0, 0.0, 1.0);',
        '  vec3 col = applyColorGrade(baseCol, spatialT, fract(phase * 0.15915), uTime, uRainbowSpread, uRainbowFlow, uSaturation);',

        '  float inkModeP = (uArtMode == 1) ? 1.0 : 0.0;',
        '  if (uArtMode == 1) {',
        '    col = mix(vec3(0.16, 0.64, 0.54), vec3(0.96, 0.78, 0.32), clamp(role / 3.0, 0.0, 1.0));',
        '  } else if (uArtMode == 2) {',
        '    col = mix(col, vec3(0.32, 0.82, 1.0), 0.28);',
        '  }',

        '  // Keep HDR chroma deeply saturated so overlapping particles stay jewel-toned instead of white!',
        '  float hdrCap = mix(mix(0.76, 0.68, uNightFactor), 0.92, uCosmosFactor);',
        '  vColor = col * hdrCap * (0.72 + vEnergy * 0.36);',
        '  // Slow breathing firefly-dust twinkle',
        '  float sparkle = 0.48 + 0.52 * sin(uTime * 1.9 + phase * 2.4);',
        '  float alphaBoost = mix(0.72, 0.28, uCosmosFactor);',
        '  float archTrim = (role < 0.5) ? mix(0.45, 0.20, inkModeP) : mix(0.62, 0.28, inkModeP);',
        '  vAlpha = edgeFade * uOpacity * uIntensity * alphaBoost * archTrim * (0.15 + vEnergy * 0.28) * sparkle;',

        '  vec4 mvPos = viewMatrix * vec4(wp, 1.0);',
        '  float dist = max(2.5, -mvPos.z);',
        '  float basePt = (role < 0.5 ? 2.1 : 2.8) * szRand * mix(1.0, 0.65, uCosmosFactor) * (0.80 + vEnergy * 0.38);',
        '  gl_PointSize = clamp(basePt * uPixelRatio * (34.0 / dist), 1.4, 11.5);',
        '  gl_Position = clipNow;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'varying vec3 vColor;',
        'varying float vAlpha;',
        'varying vec2 vDir2D;',
        'varying float vStretch;',
        'void main() {',
        '  vec2 p = gl_PointCoord - vec2(0.5);',
        '  p.y = -p.y;',
        '  vec2 d = normalize(vDir2D);',
        '  vec2 n = vec2(-d.y, d.x);',
        '  float along = dot(p, d);',
        '  float perp  = dot(p, n) * vStretch;',
        '  float r2 = along * along + perp * perp;',
        '  if (r2 > 0.25) discard;',
        '  float core = exp(-r2 * 22.0);',
        '  float tail = exp(-r2 * 7.2) * 0.50;',
        '  float a = (core + tail) * vAlpha;',
        '  if (a < 0.004) discard;',
        '  // Keep core richly colored (no white flash blowout!)',
        '  gl_FragColor = vec4(vColor * (0.88 + core * 0.35), clamp(a, 0.0, 0.72));',
        '}'
      ].join('\n')
    });

    var mainPoints = new THREE.Points(mainGeo, mainMat);
    mainPoints.frustumCulled = false;
    mainPoints.visible = false;
    group.add(mainPoints);

    /* ============================================================================
     * LAYER 3: 8-Segment Leaping Spectral Shockwave Halos + Vertical Stardust Curtains
     * ============================================================================ */
    var ringsGroup = new THREE.Group();
    ringsGroup.name = 'ArchResonanceHalos';

    var ringGeo = new THREE.PlaneBufferGeometry(15.0, 15.0);
    var ringMeshes = [];
    var ringMats = [];
    var curtainGeo = new THREE.PlaneBufferGeometry(2.0, 1.0);
    var curtainMeshes = [];
    var curtainMats = [];

    var ringFrag = [
      'precision highp float;',
      'varying vec2 vUv;',
      'uniform float uTime;',
      'uniform float uPulse;',
      'uniform float uOpacity;',
      'uniform float uNodeFrac;',
      'uniform vec3 uCol0;',
      'uniform vec3 uCol1;',
      'uniform vec3 uCol2;',
      'uniform vec3 uCol3;',
      'uniform float uRainbowSpread;',
      'uniform float uRainbowFlow;',
      'uniform float uSaturation;',
      'uniform int uArtMode;',
      'uniform float uNightFactor;',
      'uniform float uCosmosFactor;',
      GLSL_COLOR_HELPERS,
      'void main() {',
      '  vec2 c = vUv * 2.0 - 1.0;',
      '  float r = length(c);',
      '  if (r > 1.0) discard;',
      '  float prog = 1.0 - clamp(uPulse, 0.0, 1.0);',
      '  float rad1 = 0.16 + prog * 0.78;',
      '  float rad2 = 0.08 + prog * 0.54;',
      '  float ring1 = exp(-pow((r - rad1) * 26.0, 2.0));',
      '  float ring2 = exp(-pow((r - rad2) * 32.0, 2.0)) * 0.65;',
      '  float ang = atan(c.y, c.x);',
      '  float dash = 0.78 + 0.22 * sin(ang * 16.0 + uTime * 2.4);',
      '  float coreGlow = exp(-r * r * 14.0) * 0.35;',
      '  float fade = uPulse * smoothstep(1.0, 0.75, r);',
      '  // Each of the 8 stations gets its own luminous spectral color across the 8-note bridge!',
      '  vec3 baseC = mix(mix(uCol0, uCol1, smoothstep(0.0, 0.35, uNodeFrac)), mix(uCol2, uCol3, smoothstep(0.65, 1.0, uNodeFrac)), smoothstep(0.3, 0.7, uNodeFrac));',
      '  vec3 col = applyColorGrade(baseC, uNodeFrac + ang * 0.04, uNodeFrac, uTime, uRainbowSpread, uRainbowFlow, uSaturation);',
      '  if (uArtMode == 2) col = mix(col, vec3(0.35, 0.85, 1.0), 0.35);',
      '  float cap = mix(mix(0.95, 0.80, uNightFactor), 1.12, uCosmosFactor);',
      '  float a = (ring1 * dash * 0.55 + ring2 * 0.45) * fade * uOpacity * mix(0.32, 0.12, uCosmosFactor);',
      '  if (a < 0.004) discard;',
      '  gl_FragColor = vec4(col * cap * (0.95 + ring1 * 0.35), clamp(a, 0.0, 0.82));',
      '}'
    ].join('\n');

    var curtainFrag = [
      'precision highp float;',
      'varying vec2 vUv;',
      'uniform float uTime;',
      'uniform float uPulse;',
      'uniform float uOpacity;',
      'uniform float uNodeFrac;',
      'uniform vec3 uCol0;',
      'uniform vec3 uCol1;',
      'uniform vec3 uCol2;',
      'uniform vec3 uCol3;',
      'uniform float uRainbowSpread;',
      'uniform float uRainbowFlow;',
      'uniform float uSaturation;',
      'uniform float uNightFactor;',
      'uniform float uCosmosFactor;',
      GLSL_COLOR_HELPERS,
      'void main() {',
      '  float edgeX = sin(vUv.x * 3.14159265);',
      '  float strands = pow(0.5 + 0.5 * sin(vUv.x * 36.0 + sin(vUv.y * 8.0 + uTime * 3.0)), 2.5);',
      '  float rain = 0.55 + 0.45 * sin(vUv.y * 22.0 + uTime * 6.5);',
      '  float fadeY = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.78, vUv.y);',
      '  vec3 baseC = mix(mix(uCol0, uCol1, smoothstep(0.0, 0.35, uNodeFrac)), mix(uCol2, uCol3, smoothstep(0.65, 1.0, uNodeFrac)), smoothstep(0.3, 0.7, uNodeFrac));',
      '  vec3 col = applyColorGrade(baseC, uNodeFrac + vUv.y * 0.2, uNodeFrac, uTime, max(0.35, uRainbowSpread), uRainbowFlow, uSaturation);',
      '  float cap = mix(mix(0.88, 0.76, uNightFactor), 1.05, uCosmosFactor);',
      '  float a = 0.0; // V17: Removed sci-fi vertical light curtains for classical serenity',
      '  if (a < 0.003) discard;',
      '  gl_FragColor = vec4(col * cap, clamp(a, 0.0, 0.62));',
      '}'
    ].join('\n');

    var simpleVert = [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n');

    ARCH_NODES.forEach(function (nd, idx) {
      var nFrac = idx / 7.0;
      var rMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime:          sharedUniforms.uTime,
          uOpacity:       sharedUniforms.uOpacity,
          uCol0:          sharedUniforms.uCol0,
          uCol1:          sharedUniforms.uCol1,
          uCol2:          sharedUniforms.uCol2,
          uCol3:          sharedUniforms.uCol3,
          uRainbowSpread: sharedUniforms.uRainbowSpread,
          uRainbowFlow:   sharedUniforms.uRainbowFlow,
          uSaturation:    sharedUniforms.uSaturation,
          uArtMode:       sharedUniforms.uArtMode,
          uNightFactor:   sharedUniforms.uNightFactor,
          uCosmosFactor:  sharedUniforms.uCosmosFactor,
          uNodeFrac:      { value: nFrac },
          uPulse:         { value: 0.0 }
        },
        vertexShader: simpleVert,
        fragmentShader: ringFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
      var rMesh = new THREE.Mesh(ringGeo, rMat);
      rMesh.position.set(nd[0], nd[1], nd[2]);
      rMesh.userData.baseY = nd[1];
      rMesh.rotation.y = Math.PI * 0.5;
      rMesh.frustumCulled = false;
      ringsGroup.add(rMesh);
      ringMeshes.push(rMesh);
      ringMats.push(rMat);

      var cMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime:          sharedUniforms.uTime,
          uOpacity:       sharedUniforms.uOpacity,
          uCol0:          sharedUniforms.uCol0,
          uCol1:          sharedUniforms.uCol1,
          uCol2:          sharedUniforms.uCol2,
          uCol3:          sharedUniforms.uCol3,
          uRainbowSpread: sharedUniforms.uRainbowSpread,
          uRainbowFlow:   sharedUniforms.uRainbowFlow,
          uSaturation:    sharedUniforms.uSaturation,
          uNightFactor:   sharedUniforms.uNightFactor,
          uCosmosFactor:  sharedUniforms.uCosmosFactor,
          uNodeFrac:      { value: nFrac },
          uPulse:         { value: 0.0 }
        },
        vertexShader: simpleVert,
        fragmentShader: curtainFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
      var cMesh = new THREE.Mesh(curtainGeo, cMat);
      var hSpan = Math.max(1.0, nd[1] - 0.08);
      cMesh.scale.set(1.0, hSpan, 1.0);
      cMesh.position.set(nd[0], 0.08 + hSpan * 0.5, nd[2]);
      cMesh.userData.baseSpan = hSpan;
      cMesh.frustumCulled = false;
      ringsGroup.add(cMesh);
      curtainMeshes.push(cMesh);
      curtainMats.push(cMat);
    });
    group.add(ringsGroup);

    /* ============================================================================
     * LAYER 4: 6,000 Multicolor Comet-Trail Water-Harp Arcs
     * ============================================================================ */
    var BURST_COUNT = 2400;
    var bPos   = new Float32Array(BURST_COUNT * 3);
    var bStart = new Float32Array(BURST_COUNT * 3);
    var bCtrl  = new Float32Array(BURST_COUNT * 3);
    var bEnd   = new Float32Array(BURST_COUNT * 3);
    // bMeta: x = birthTime, y = duration, z = size, w = voiceId (0..3) + frac hue
    var bMeta  = new Float32Array(BURST_COUNT * 4);
    var bColor = new Float32Array(BURST_COUNT * 3);
    for (var bi = 0; bi < BURST_COUNT; bi++) {
      bMeta[bi * 4] = -999.0;
      bMeta[bi * 4 + 1] = 1.0;
      bColor[bi * 3] = -1.0;
    }

    var burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position',   new THREE.BufferAttribute(bPos, 3));
    burstGeo.setAttribute('aStart',     new THREE.BufferAttribute(bStart, 3));
    burstGeo.setAttribute('aCtrl',      new THREE.BufferAttribute(bCtrl, 3));
    burstGeo.setAttribute('aEnd',       new THREE.BufferAttribute(bEnd, 3));
    burstGeo.setAttribute('aMeta',      new THREE.BufferAttribute(bMeta, 4));
    burstGeo.setAttribute('aCustomCol', new THREE.BufferAttribute(bColor, 3));

    var burstMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime:          sharedUniforms.uTime,
        uPixelRatio:    sharedUniforms.uPixelRatio,
        uCol0:          sharedUniforms.uCol0,
        uCol1:          sharedUniforms.uCol1,
        uCol2:          sharedUniforms.uCol2,
        uCol3:          sharedUniforms.uCol3,
        uRainbowSpread: sharedUniforms.uRainbowSpread,
        uRainbowFlow:   sharedUniforms.uRainbowFlow,
        uSaturation:    sharedUniforms.uSaturation,
        uNightFactor:   sharedUniforms.uNightFactor,
        uCosmosFactor:  sharedUniforms.uCosmosFactor
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: [
        'attribute vec3 aStart;',
        'attribute vec3 aCtrl;',
        'attribute vec3 aEnd;',
        'attribute vec4 aMeta;',
        'attribute vec3 aCustomCol;',
        'uniform float uTime;',
        'uniform float uPixelRatio;',
        'uniform vec3 uCol0;',
        'uniform vec3 uCol1;',
        'uniform vec3 uCol2;',
        'uniform vec3 uCol3;',
        'uniform float uRainbowSpread;',
        'uniform float uRainbowFlow;',
        'uniform float uSaturation;',
        'uniform float uNightFactor;',
        'uniform float uCosmosFactor;',
        'varying vec3 vColor;',
        'varying float vAlpha;',
        'varying vec2 vDir2D;',
        GLSL_COLOR_HELPERS,
        'void main() {',
        '  float age = uTime - aMeta.x;',
        '  float dur = max(0.1, aMeta.y);',
        '  float t = age / dur;',
        '  if (t < 0.0 || t > 1.0) {',
        '    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);',
        '    gl_PointSize = 0.0;',
        '    vAlpha = 0.0;',
        '    vDir2D = vec2(1.0, 0.0);',
        '    return;',
        '  }',
        '  float et = 1.0 - pow(1.0 - t, 1.85);',
        '  float omt = 1.0 - et;',
        '  vec3 p = omt * omt * aStart + 2.0 * omt * et * aCtrl + et * et * aEnd;',
        '  vec3 tang = 2.0 * omt * (aCtrl - aStart) + 2.0 * et * (aEnd - aCtrl);',
        '  p.y = max(0.15, p.y);',

        '  vec4 c0 = projectionMatrix * viewMatrix * vec4(p, 1.0);',
        '  vec4 c1 = projectionMatrix * viewMatrix * vec4(p + normalize(tang + vec3(0.001)) * 0.45, 1.0);',
        '  vec2 d2 = (c1.xy / max(0.001, c1.w)) - (c0.xy / max(0.001, c0.w));',
        '  vDir2D = length(d2) > 0.0002 ? normalize(d2) : vec2(0.0, 1.0);',

        '  vec3 col;',
        '  if (aCustomCol.r >= 0.0) {',
        '    // Pure planet-matched comet color with crisp white-hot head',
        '    col = mix(aCustomCol, vec3(1.0, 0.97, 0.92), smoothstep(0.16, 0.0, t) * 0.42);',
        '  } else {',
        '    float vId = floor(aMeta.w);',
        '    float hueSeed = fract(aMeta.w);',
        '    vec3 baseC = vId < 0.5 ? uCol0 : (vId < 1.5 ? uCol1 : (vId < 2.5 ? uCol2 : uCol3));',
        '    col = applyColorGrade(baseC, clamp((p.x + 20.0) / 40.0, 0.0, 1.0), hueSeed + t * 0.35, uTime, max(0.28, uRainbowSpread), uRainbowFlow, uSaturation);',
        '  }',
        '  float cap = mix(mix(1.05, 0.88, uNightFactor), 1.18, uCosmosFactor);',
        '  vColor = col * cap;',
        '  vAlpha = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.38, t) * 0.82;',
        '  vec4 mv = viewMatrix * vec4(p, 1.0);',
        '  float dist = max(2.5, -mv.z);',
        '  gl_PointSize = clamp(aMeta.z * (1.0 - t * 0.35) * uPixelRatio * (52.0 / dist), 2.2, 30.0);',
        '  gl_Position = c0;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'varying vec3 vColor;',
        'varying float vAlpha;',
        'varying vec2 vDir2D;',
        'void main() {',
        '  vec2 p = gl_PointCoord - vec2(0.5);',
        '  p.y = -p.y;',
        '  vec2 d = normalize(vDir2D);',
        '  vec2 n = vec2(-d.y, d.x);',
        '  float along = dot(p, d);',
        '  float perp  = dot(p, n) * 3.8;',
        '  float r2 = along * along + perp * perp;',
        '  if (r2 > 0.25) discard;',
        '  float g = exp(-r2 * 18.0);',
        '  float a = g * vAlpha;',
        '  if (a < 0.005) discard;',
        '  gl_FragColor = vec4(vColor * (0.90 + g * 0.32), clamp(a, 0.0, 0.78));',
        '}'
      ].join('\n')
    });

    var burstPoints = new THREE.Points(burstGeo, burstMat);
    burstPoints.frustumCulled = false;
    group.add(burstPoints);

    /* ============================================================================
     * LAYER 5 (COSMOS): 110 Blazing Long-Tailed Shooting Meteors Streaking Across Space!
     * ============================================================================ */
    var METEOR_COUNT = 12;
    var mPos  = new Float32Array(METEOR_COUNT * 2 * 3); // dummy positions
    var mOrig = new Float32Array(METEOR_COUNT * 2 * 3); // origin xyz
    var mVel  = new Float32Array(METEOR_COUNT * 2 * 3); // velocity xyz
    var mMeta = new Float32Array(METEOR_COUNT * 2 * 4); // x=endFlag(0=head,1=tail), y=period, z=phase, w=hueSeed

    var mRng = mulberry32(88421);
    for (var mi = 0; mi < METEOR_COUNT; mi++) {
      // Spread meteors across upper & flanking 360° cosmos hemisphere
      var ox = (mRng() - 0.5) * 180.0;
      var oy = 18.0 + mRng() * 68.0;
      var oz = -95.0 + mRng() * 140.0;
      if (Math.abs(oz) < 22 && Math.abs(ox) < 35) oz -= 42.0;

      // Sweeping diagonal shooting-star velocity vector
      var spd = 28.0 + mRng() * 44.0;
      var dirX = (mRng() < 0.72 ? 1.0 : -1.0) * (0.55 + mRng() * 0.65);
      var dirY = -(0.28 + mRng() * 0.45);
      var dirZ = (mRng() - 0.5) * 0.45;
      var dl = Math.hypot(dirX, dirY, dirZ) || 1.0;
      var vx = (dirX / dl) * spd;
      var vy = (dirY / dl) * spd;
      var vz = (dirZ / dl) * spd;

      var period = 7.5 + mRng() * 11.5;
      var phase  = mRng() * period;
      var hueSeed = mRng();

      for (var end = 0; end < 2; end++) {
        var vi = (mi * 2 + end);
        mOrig[vi * 3] = ox; mOrig[vi * 3 + 1] = oy; mOrig[vi * 3 + 2] = oz;
        mVel[vi * 3]  = vx; mVel[vi * 3 + 1]  = vy; mVel[vi * 3 + 2]  = vz;
        mMeta[vi * 4] = end; // 0 = bright head, 1 = long tapering tail
        mMeta[vi * 4 + 1] = period;
        mMeta[vi * 4 + 2] = phase;
        mMeta[vi * 4 + 3] = hueSeed;
      }
    }

    var meteorGeo = new THREE.BufferGeometry();
    meteorGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    meteorGeo.setAttribute('aOrig',    new THREE.BufferAttribute(mOrig, 3));
    meteorGeo.setAttribute('aVel',     new THREE.BufferAttribute(mVel, 3));
    meteorGeo.setAttribute('aMeta',    new THREE.BufferAttribute(mMeta, 4));

    var meteorMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime:          sharedUniforms.uTime,
        uCosmosFactor:  sharedUniforms.uCosmosFactor,
        uOpacity:       sharedUniforms.uOpacity,
        uIntensity:     sharedUniforms.uIntensity,
        uMid:           sharedUniforms.uMid,
        uHigh:          sharedUniforms.uHigh,
        uCol0:          sharedUniforms.uCol0,
        uCol1:          sharedUniforms.uCol1,
        uCol2:          sharedUniforms.uCol2,
        uCol3:          sharedUniforms.uCol3,
        uRainbowSpread: sharedUniforms.uRainbowSpread,
        uRainbowFlow:   sharedUniforms.uRainbowFlow,
        uSaturation:    sharedUniforms.uSaturation
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: [
        'attribute vec3 aOrig;',
        'attribute vec3 aVel;',
        'attribute vec4 aMeta;',
        'uniform float uTime;',
        'uniform float uMid;',
        'uniform float uHigh;',
        'uniform vec3 uCol0;',
        'uniform vec3 uCol1;',
        'uniform vec3 uCol2;',
        'uniform vec3 uCol3;',
        'uniform float uRainbowSpread;',
        'uniform float uRainbowFlow;',
        'uniform float uSaturation;',
        'varying vec3 vColor;',
        'varying float vEnd;',
        'varying float vLife;',
        GLSL_COLOR_HELPERS,
        'void main() {',
        '  float endFlag = aMeta.x;',
        '  float period  = aMeta.y;',
        '  float phase   = aMeta.z;',
        '  float hSeed   = aMeta.w;',
        '  float cyc = mod(uTime * (0.95 + uMid * 0.35) + phase, period);',
        '  float activeDur = 1.45;',
        '  float t = cyc / activeDur;',
        '  vEnd = endFlag;',
        '  if (t > 1.0) {',
        '    vLife = 0.0;',
        '    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);',
        '    return;',
        '  }',
        '  vLife = sin(t * 3.14159265);',
        '  float tailLag = 0.24 + uHigh * 0.16;',
        '  float tSample = max(0.0, cyc - endFlag * tailLag);',
        '  vec3 wp = aOrig + aVel * tSample;',
        '  // Sleek silver-white pinpoint meteors so the awakened planet & its comet hold 100% of the chromatic spotlight!',
        '  vColor = mix(vec3(0.72, 0.80, 0.94), vec3(0.98, 0.96, 0.92), hSeed);',
        '  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'uniform float uCosmosFactor;',
        'uniform float uOpacity;',
        'uniform float uIntensity;',
        'varying vec3 vColor;',
        'varying float vEnd;',
        'varying float vLife;',
        'void main() {',
        '  float tailFade = pow(max(0.0, 1.0 - vEnd), 1.8);',
        '  float a = tailFade * vLife * uCosmosFactor * max(0.45, uOpacity) * uIntensity * 0.52;',
        '  if (a < 0.004) discard;',
        '  vec3 col = mix(vColor, vec3(1.0, 0.97, 0.90), pow(max(0.0, 1.0 - vEnd), 6.0) * 0.45);',
        '  gl_FragColor = vec4(col * 1.15, clamp(a, 0.0, 0.92));',
        '}'
      ].join('\n')
    });

    var meteorLines = new THREE.LineSegments(meteorGeo, meteorMat);
    meteorLines.frustumCulled = false;
    meteorLines.visible = false;
    group.add(meteorLines);

    scene.add(group);

    /* ==================== Staggered Comet-Arc Spawner ==================== */
    var burstCursor = 0;
    var curTime = 0;

    function spawnCometArc(startPos, endPos, opts) {
      opts = opts || {};
      var count = Math.min(opts.count || 16, 18);
      var arcLift = opts.arcLift !== undefined ? opts.arcLift : 4.2;
      var dur = opts.duration || 1.75;
      var voiceId = opts.voiceId !== undefined ? opts.voiceId : 0;
      var jitter = opts.jitter !== undefined ? opts.jitter : 0.45;
      var hueSeed = Math.random() * 0.92;
      var customRgb = null;
      if (opts.colorHex !== undefined && opts.colorHex !== null) {
        var tmpCol = new THREE.Color(opts.colorHex);
        customRgb = [tmpCol.r, tmpCol.g, tmpCol.b];
      }

      var mx = (startPos.x + endPos.x) * 0.5 + (Math.random() - 0.5) * 2.2;
      var my = Math.max(startPos.y, endPos.y) + arcLift + Math.random() * 1.6;
      var mz = (startPos.z + endPos.z) * 0.5;

      for (var k = 0; k < count; k++) {
        var idx = burstCursor;
        burstCursor = (burstCursor + 1) % BURST_COUNT;
        var frac = k / count;
        var j = jitter * (0.12 + frac * 1.4);

        bStart[idx * 3]     = startPos.x + (Math.random() - 0.5) * j * 0.4;
        bStart[idx * 3 + 1] = startPos.y + Math.random() * 0.25;
        bStart[idx * 3 + 2] = startPos.z + (Math.random() - 0.5) * j * 0.4;

        bCtrl[idx * 3]      = mx + (Math.random() - 0.5) * j * 1.8;
        bCtrl[idx * 3 + 1]  = my + (Math.random() - 0.5) * j * 1.4;
        bCtrl[idx * 3 + 2]  = mz + (Math.random() - 0.5) * j * 1.4;

        bEnd[idx * 3]       = endPos.x + (Math.random() - 0.5) * j * 2.6;
        bEnd[idx * 3 + 1]   = endPos.y + (Math.random() - 0.5) * j * 2.0;
        bEnd[idx * 3 + 2]   = endPos.z + (Math.random() - 0.5) * j * 2.6;

        bMeta[idx * 4]      = curTime + frac * 0.24;
        bMeta[idx * 4 + 1]  = dur * (0.92 + frac * 0.25);
        bMeta[idx * 4 + 2]  = (k < 2 ? 3.6 : (2.2 - frac * 0.9)) + Math.random() * 0.6;
        bMeta[idx * 4 + 3]  = voiceId + hueSeed;
        if (customRgb) {
          bColor[idx * 3]     = customRgb[0];
          bColor[idx * 3 + 1] = customRgb[1];
          bColor[idx * 3 + 2] = customRgb[2];
        } else {
          bColor[idx * 3]     = -1.0;
          bColor[idx * 3 + 1] = -1.0;
          bColor[idx * 3 + 2] = -1.0;
        }
      }

      burstGeo.attributes.aStart.needsUpdate     = true;
      burstGeo.attributes.aCtrl.needsUpdate      = true;
      burstGeo.attributes.aEnd.needsUpdate       = true;
      burstGeo.attributes.aMeta.needsUpdate      = true;
      burstGeo.attributes.aCustomCol.needsUpdate = true;
    }

    function triggerNoteEvent(ev, stoneWorldPos) {
      if (!ev || !state.enabled) return;
      // In Dual-World 'natural' mode, Earth scenes use pure water ripples, caustics & 3D falling leaves (zero neon bursts!)
      if (state.visualStyle === 'natural' && sharedUniforms.uCosmosFactor.value < 0.5) return;

      if (ev.source === 'dingbu' && ev.worldPos) {
        var tx = Math.max(-12.5, Math.min(12.5, ev.worldPos.x * 0.72));
        spawnCometArc(
          { x: ev.worldPos.x, y: 0.65, z: ev.worldPos.z },
          { x: tx, y: 9.8, z: -4.5 },
          { count: 44, arcLift: 4.5, duration: 1.95, voiceId: ev.isHigh ? 3 : 1, jitter: 0.42 }
        );
      } else if (ev.source === 'arch' && ev.worldPos) {
        spawnCometArc(
          ev.worldPos,
          { x: ev.worldPos.x * 0.35, y: 15.8, z: (Math.random() - 0.5) * 4.0 },
          { count: 38, arcLift: 2.6, duration: 1.75, voiceId: ev.system === 'wu' ? 2 : 1, jitter: 0.65 }
        );
      } else if (ev.source === 'canon_bass') {
        if (sharedUniforms.uCosmosFactor.value > 0.5) return; // Cosmos uses planet-matched comets instead!
        var startP = stoneWorldPos || { x: (ev.nodeX || 0) * 0.85, y: 0.55, z: 19.8 };
        var endP = ev.worldPos || { x: ev.nodeX || 0, y: 9.5, z: 0 };
        spawnCometArc(startP, endP, {
          count: 42, arcLift: 4.2, duration: 1.85, voiceId: 0, jitter: 0.38
        });
      } else if (ev.source === 'canon_voice' && stoneWorldPos) {
        if (sharedUniforms.uCosmosFactor.value > 0.5) return;
        var vId = ev.voice === 2 ? 2 : (ev.voice === 3 ? 3 : 1);
        var archX = Math.max(-13.5, Math.min(13.5, stoneWorldPos.x * 0.78));
        var archY = ev.voice === 3 ? 16.4 : 9.6;
        spawnCometArc(
          stoneWorldPos,
          { x: archX, y: archY, z: ev.voice === 3 ? -3.5 : (ev.voice === 2 ? -2.2 : 1.8) },
          { count: 28, arcLift: ev.voice === 3 ? 5.2 : 3.4, duration: 1.65, voiceId: vId, jitter: 0.32 }
        );
      }
    }

    /* Earth Scene: Swirling luminous wind-leaf gust lifted off a swaying hero tree/bamboo! */
    function spawnTreeWindGust(treeCanopyPos, voiceId) {
      if (!treeCanopyPos || !state.enabled) return;
      if (state.visualStyle === 'natural') return;
      var targetX = treeCanopyPos.x < 0 ? (treeCanopyPos.x + 24.0) : (treeCanopyPos.x + 14.0);
      var targetY = Math.max(4.5, treeCanopyPos.y - 2.0 + Math.random() * 4.5);
      var targetZ = treeCanopyPos.z * 0.35 + (Math.random() - 0.5) * 6.0;
      spawnCometArc(
        treeCanopyPos,
        { x: targetX, y: targetY, z: targetZ },
        {
          count: 34,
          arcLift: 2.8 + Math.random() * 2.2,
          duration: 2.05,
          voiceId: voiceId !== undefined ? voiceId : 1,
          jitter: 0.78
        }
      );
    }

    /* Cosmos Scene: Blazing 360° Shooting Comet curving gracefully from any orbiting Planet past the bridge! */
    function spawnPlanetaryComet(planetPos, voiceId, colorHex) {
      if (!planetPos || !state.enabled) return;
      // Aim a sleek, planet-matched comet gracefully across the bridge toward opposite space
      var destX = -planetPos.x * 0.85 + (Math.random() - 0.5) * 18.0;
      var destY = 6.0 + Math.random() * 14.0;
      var destZ = -planetPos.z * 0.85 + (Math.random() - 0.5) * 14.0;
      spawnCometArc(
        planetPos,
        { x: destX, y: destY, z: destZ },
        {
          count: 56,
          arcLift: 5.0 + Math.random() * 3.8,
          duration: 1.95,
          voiceId: voiceId !== undefined ? voiceId : 2,
          colorHex: colorHex !== undefined ? colorHex : planetPos.colorHex,
          jitter: 0.22
        }
      );
    }

    /* ==================== Live Color Control Panel API ==================== */
    var activePreset = 'song_gold';

    function setPalette(presetKey) {
      var p = COLOR_PRESETS[presetKey];
      if (!p) return null;
      activePreset = presetKey;
      sharedUniforms.uCol0.value.set(p.colors[0]);
      sharedUniforms.uCol1.value.set(p.colors[1]);
      sharedUniforms.uCol2.value.set(p.colors[2]);
      sharedUniforms.uCol3.value.set(p.colors[3]);
      sharedUniforms.uRainbowSpread.value = p.rainbowSpread;
      sharedUniforms.uRainbowFlow.value = p.rainbowFlow;
      sharedUniforms.uSaturation.value = p.saturation;
      return p;
    }

    function setVoiceColor(voiceIdx, hexString) {
      if (voiceIdx === 0) sharedUniforms.uCol0.value.set(hexString);
      else if (voiceIdx === 1) sharedUniforms.uCol1.value.set(hexString);
      else if (voiceIdx === 2) sharedUniforms.uCol2.value.set(hexString);
      else if (voiceIdx === 3) sharedUniforms.uCol3.value.set(hexString);
    }

    function setColorOptions(opts) {
      if (!opts) return;
      if (opts.rainbowSpread !== undefined) sharedUniforms.uRainbowSpread.value = opts.rainbowSpread;
      if (opts.rainbowFlow   !== undefined) sharedUniforms.uRainbowFlow.value   = opts.rainbowFlow;
      if (opts.saturation    !== undefined) sharedUniforms.uSaturation.value    = opts.saturation;
    }

    function getColorState() {
      return {
        preset: activePreset,
        colors: [
          '#' + sharedUniforms.uCol0.value.getHexString(),
          '#' + sharedUniforms.uCol1.value.getHexString(),
          '#' + sharedUniforms.uCol2.value.getHexString(),
          '#' + sharedUniforms.uCol3.value.getHexString()
        ],
        rainbowSpread: sharedUniforms.uRainbowSpread.value,
        rainbowFlow: sharedUniforms.uRainbowFlow.value,
        saturation: sharedUniforms.uSaturation.value
      };
    }

    /* ==================== State & Per-Frame Update ==================== */
    var state = {
      enabled: true,
      visualStyle: 'natural', // 'natural' (Option 5 Dual-World Default) | 'particles' (Optional 85K Silk Ribbons)
      intensity: 0.92,
      idleVisibility: 0.0
    };
    var currentOpacity = 0.0;

    function update(time, dt, musicFrame, artMode, moodName, segLifts) {
      curTime = time;
      var d = Math.min(dt || 0.016, 0.05);
      sharedUniforms.uTime.value = time;

      var mf = musicFrame || null;
      var playing = !!(mf && mf.playing);
      var isCos = moodName === 'cosmos';
      var allowEarthFlow = state.visualStyle === 'particles';
      var targetOp = !state.enabled ? 0.0
        : (isCos ? (playing ? 1.0 : 0.36) : (allowEarthFlow && playing ? 1.0 : 0.0));
      currentOpacity += (targetOp - currentOpacity) * Math.min(1, d * 3.8);

      sharedUniforms.uOpacity.value = currentOpacity;
      sharedUniforms.uIntensity.value = state.intensity;
      sharedUniforms.uArtMode.value = artMode || 0;

      var targetNight = (moodName === 'night' || moodName === 'cosmos') ? 1.0 : (moodName === 'dusk' ? 0.45 : 0.0);
      var targetCosmos = moodName === 'cosmos' ? 1.0 : 0.0;
      sharedUniforms.uNightFactor.value  += (targetNight  - sharedUniforms.uNightFactor.value)  * Math.min(1, d * 3.0);
      sharedUniforms.uCosmosFactor.value += (targetCosmos - sharedUniforms.uCosmosFactor.value) * Math.min(1, d * 3.0);

      // Sync 8 independent segment lifts from bridge.js so halos, curtains & contour dust leap with the bridge!
      if (segLifts) {
        var uLifts = sharedUniforms.uSegLifts.value;
        for (var sl = 0; sl < 8; sl++) {
          var lv = segLifts[sl] || 0;
          uLifts[sl] = lv;
          if (ringMeshes[sl]) ringMeshes[sl].position.y = ringMeshes[sl].userData.baseY + lv;
          if (curtainMeshes[sl]) {
            var span = curtainMeshes[sl].userData.baseSpan + lv;
            curtainMeshes[sl].scale.y = span;
            curtainMeshes[sl].position.y = 0.08 + span * 0.5;
          }
        }
      }

      if (mf) {
        sharedUniforms.uBass.value = mf.bass;
        sharedUniforms.uMid.value  = mf.mid;
        sharedUniforms.uHigh.value = mf.high;
        sharedUniforms.uClimax.value = mf.climax;
        sharedUniforms.uActiveNodeX.value = mf.activeNodeX;
        sharedUniforms.uVoiceLevels.value.set(
          Math.max(0.22, mf.voiceLevels[0]),
          Math.max(0.22, mf.voiceLevels[1]),
          Math.max(0.22, mf.voiceLevels[2]),
          Math.max(0.22, mf.voiceLevels[3])
        );
        if (mf.chordEnergy) {
          for (var c = 0; c < 8; c++) {
            var ce = mf.chordEnergy[c] || 0;
            var segBoost = segLifts ? Math.min(1.0, (segLifts[c] || 0) * 0.7) : 0;
            var pVal = Math.max(ce, segBoost);
            ringMats[c].uniforms.uPulse.value = pVal;
            curtainMats[c].uniforms.uPulse.value = pVal;
          }
        }
      } else {
        sharedUniforms.uBass.value = 0.14;
        sharedUniforms.uMid.value  = 0.14;
        sharedUniforms.uHigh.value = 0.12;
        sharedUniforms.uClimax.value = 0.0;
        for (var c2 = 0; c2 < 8; c2++) {
          ringMats[c2].uniforms.uPulse.value *= Math.exp(-d * 3.0);
          curtainMats[c2].uniforms.uPulse.value *= Math.exp(-d * 3.0);
        }
      }

      var vis = currentOpacity > 0.005;
      var showBodyFlow = vis && (allowEarthFlow || !isCos);
      // In Cosmos 'natural' mode, keep deep space ultra-clean: ONLY awakened planetary comets (burstPoints) & sleek silver meteors!
      var showNaturalCosmosOnly = (state.visualStyle === 'natural' && isCos);
      var needMain = vis && !showNaturalCosmosOnly && allowEarthFlow;
      if (needMain) ensureMainParticlesBuilt();
      mainPoints.visible  = needMain;
      ringsGroup.visible  = vis && !showNaturalCosmosOnly && allowEarthFlow;
      for (var r = 0; r < ribbonMeshes.length; r++) {
        ribbonMeshes[r].visible = vis && !showNaturalCosmosOnly && allowEarthFlow;
      }
      burstPoints.visible = state.enabled && (isCos || allowEarthFlow);
      meteorLines.visible = state.enabled && sharedUniforms.uCosmosFactor.value > 0.02;
    }

    /* Traveling luminous wind-front X position [-36..+38] sweeping through trees West -> East */
    function getWindFrontX(time) {
      var u = ((time * 0.16) % 1.0 + 1.0) % 1.0;
      return -36.0 + u * 74.0;
    }

    function updateDeterministic(t, artMode, moodName, segLifts) {
      curTime = t;
      sharedUniforms.uTime.value = t;

      var bpm = 68;
      var beat = t * (bpm / 60.0);
      var bassCycle = Math.floor(beat / 2.0) % 8;
      var bassBeat = 1.0 - (beat % 2.0) / 2.0;
      var bassPulse = Math.pow(Math.max(0, bassBeat), 2.2);

      var actFade = t < 2.0 ? t / 2.0 : (t > 56.5 ? Math.max(0, (60.0 - t) / 3.5) : 1.0);
      var climax = (t >= 44.8 && t <= 53.5) ? 0.95 : (t >= 21.2 && t < 34.0 ? 0.60 : 0.22);

      sharedUniforms.uOpacity.value = 0.96 * actFade;
      sharedUniforms.uIntensity.value = 0.98;
      sharedUniforms.uArtMode.value = artMode || 0;
      sharedUniforms.uNightFactor.value = (moodName === 'night' || moodName === 'cosmos') ? 1.0 : (moodName === 'dusk' ? 0.45 : 0.0);
      sharedUniforms.uCosmosFactor.value = moodName === 'cosmos' ? 1.0 : 0.0;

      if (segLifts) {
        var uLifts = sharedUniforms.uSegLifts.value;
        for (var sl = 0; sl < 8; sl++) {
          var lv = segLifts[sl] || 0;
          uLifts[sl] = lv;
          if (ringMeshes[sl]) ringMeshes[sl].position.y = ringMeshes[sl].userData.baseY + lv;
          if (curtainMeshes[sl]) {
            var span = curtainMeshes[sl].userData.baseSpan + lv;
            curtainMeshes[sl].scale.y = span;
            curtainMeshes[sl].position.y = 0.08 + span * 0.5;
          }
        }
      }

      sharedUniforms.uBass.value = 0.28 + bassPulse * 0.72;
      sharedUniforms.uMid.value  = 0.30 + 0.38 * Math.abs(Math.sin(beat * 1.57));
      sharedUniforms.uHigh.value = 0.25 + climax * 0.68 * Math.abs(Math.sin(beat * 3.14));
      sharedUniforms.uClimax.value = climax;
      sharedUniforms.uActiveNodeX.value = ARCH_NODES[bassCycle][0];

      var v1 = t > 4.0 ? 0.72 : 0.18;
      var v2 = t > 12.0 ? 0.78 : 0.10;
      var v3 = t > 21.0 ? 0.86 : 0.06;
      sharedUniforms.uVoiceLevels.value.set(0.48 + bassPulse * 0.52, v1, v2, v3);

      for (var c = 0; c < 8; c++) {
        var cp = (c === bassCycle) ? bassPulse : Math.max(0, 0.25 - Math.abs(c - bassCycle) * 0.12);
        ringMats[c].uniforms.uPulse.value = cp;
        curtainMats[c].uniforms.uPulse.value = cp;
      }

      var allowDir = state.visualStyle === 'particles';
      var vis = sharedUniforms.uOpacity.value > 0.005 && allowDir;
      if (vis) ensureMainParticlesBuilt();
      mainPoints.visible = vis;
      ringsGroup.visible = vis;
      burstPoints.visible = allowDir || moodName === 'cosmos';
      meteorLines.visible = sharedUniforms.uCosmosFactor.value > 0.02;
      for (var r = 0; r < ribbonMeshes.length; r++) ribbonMeshes[r].visible = vis;
    }

    function setPixelRatio(dpr) {
      sharedUniforms.uPixelRatio.value = dpr;
    }

    return {
      group: group,
      state: state,
      presets: COLOR_PRESETS,
      setPalette: setPalette,
      setVoiceColor: setVoiceColor,
      setColorOptions: setColorOptions,
      getColorState: getColorState,
      update: update,
      updateDeterministic: updateDeterministic,
      triggerNoteEvent: triggerNoteEvent,
      spawnCometArc: spawnCometArc,
      spawnTreeWindGust: spawnTreeWindGust,
      spawnPlanetaryComet: spawnPlanetaryComet,
      getWindFrontX: getWindFrontX,
      setPixelRatio: setPixelRatio
    };
  }

  global.ShowcaseMusicParticles = {
    build: buildMusicParticles,
    ARCH_NODES: ARCH_NODES,
    COLOR_PRESETS: COLOR_PRESETS
  };
})(window);
