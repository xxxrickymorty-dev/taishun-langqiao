/*!
 * Beijian Bridge Showcase — Custom GLSL Shaders
 * Includes:
 *   1. Atmospheric Scattering Sky Dome (Rayleigh + Mie + Moving Clouds + Night Stars & Moon)
 *   2. Planar-Reflection Flowing Creek Water Shader (Mirrored reflection + Fresnel + Caustics + Stepping-stone Foam + Specular Glints)
 *   3. Multi-Biome Valley Terrain Shader (Wet pebbles, mossy cliffs, terraced grass, autumn foliage floor)
 *   4. Layered Aerial-Perspective Mountain Range Shader (Song Dynasty Qinglv / Dusk / Night depth haze)
 *   5. Volumetric God-Ray Sunbeam Shader
 *   6. Drifting Creek Valley Mist Shader
 *   7. Luminous Structural Force-Flow Ribbon Shader
 */
(function (global) {
  'use strict';

  /* ==================== 1. Atmospheric Sky Dome ==================== */
  function createSkyMaterial(THREE) {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(-0.62, 0.22, -0.75).normalize() },
        uTopColor: { value: new THREE.Color(0x1e3554) },
        uMidColor: { value: new THREE.Color(0x6e6a7c) },
        uHorizonColor: { value: new THREE.Color(0xf2a86b) },
        uSunColor: { value: new THREE.Color(0xffe0a8) },
        uCloudColor: { value: new THREE.Color(0xffcfa0) },
        uCloudShadow: { value: new THREE.Color(0x52485c) },
        uStarIntensity: { value: 0.0 },
        uMoonMode: { value: 0.0 }
      },
      vertexShader: [
        'varying vec3 vWorldDir;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldDir = normalize(position);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'varying vec3 vWorldDir;',
        'uniform float uTime;',
        'uniform vec3 uSunDir;',
        'uniform vec3 uTopColor;',
        'uniform vec3 uMidColor;',
        'uniform vec3 uHorizonColor;',
        'uniform vec3 uSunColor;',
        'uniform vec3 uCloudColor;',
        'uniform vec3 uCloudShadow;',
        'uniform float uStarIntensity;',
        'uniform float uMoonMode;',

        'float hash(vec2 p) {',
        '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);',
        '}',
        'float noise(vec2 p) {',
        '  vec2 i = floor(p);',
        '  vec2 f = fract(p);',
        '  vec2 u = f * f * (3.0 - 2.0 * f);',
        '  return mix(',
        '    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),',
        '    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),',
        '    u.y',
        '  );',
        '}',
        'float fbm(vec2 p) {',
        '  float v = 0.0, a = 0.5;',
        '  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);',
        '  for (int i = 0; i < 5; i++) {',
        '    v += a * noise(p);',
        '    p = rot * p * 2.05;',
        '    a *= 0.5;',
        '  }',
        '  return v;',
        '}',

        'vec3 toLin(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }',
        'void main() {',
        '  vec3 dir = normalize(vWorldDir);',
        '  float h = clamp(dir.y, 0.0, 1.0);',
        '  vec3 cTop = toLin(uTopColor);',
        '  vec3 cMid = toLin(uMidColor);',
        '  vec3 cHor = toLin(uHorizonColor);',
        '  vec3 cSun = toLin(uSunColor);',
        '  vec3 cCloud = toLin(uCloudColor);',
        '  vec3 cCloudSh = toLin(uCloudShadow);',
        '  // Atmospheric gradient',
        '  vec3 sky = mix(cHor, cMid, pow(smoothstep(0.0, 0.36, h), 0.72));',
        '  sky = mix(sky, cTop, smoothstep(0.24, 0.92, h));',

        '  // Horizon warm atmospheric scatter band',
        '  float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);',
        '  float horizonGlow = pow(1.0 - h, 4.5) * pow(sunAmt, 2.2);',
        '  sky += cSun * horizonGlow * 0.65;',

        '  // Mie scattering halo + crisp sun/moon disc',
        '  float mie = pow(sunAmt, 14.0) * 0.48 + pow(sunAmt, 96.0) * 0.95;',
        '  float disc = smoothstep(0.9985, 0.9996, sunAmt);',
        '  sky += cSun * (mie + disc * (uMoonMode > 0.5 ? 2.6 : 3.8));',

        '  // Procedural volumetric-feel mountain clouds',
        '  if (dir.y > 0.02) {',
        '    vec2 cuv = dir.xz / (dir.y + 0.16) * 0.85 + vec2(uTime * 0.008, -uTime * 0.004);',
        '    float n1 = fbm(cuv * 1.4);',
        '    float n2 = fbm(cuv * 3.1 - vec2(uTime * 0.006, 0.0));',
        '    float cloud = smoothstep(0.46, 0.78, n1 * 0.72 + n2 * 0.28);',
        '    float edgeFade = smoothstep(0.02, 0.20, dir.y) * (1.0 - smoothstep(0.65, 0.98, dir.y) * 0.5);',
        '    float silverLining = pow(sunAmt, 5.0) * 0.75 + 0.25;',
        '    vec3 cCol = mix(cCloudSh, cCloud, clamp(n2 * 0.7 + silverLining * 0.5, 0.0, 1.0));',
        '    sky = mix(sky, cCol, cloud * edgeFade * 0.68);',
        '  }',

        '  // Crisp pinpoint twinkling night stars (circular sub-cell stars)',
        '  if (uStarIntensity > 0.01 && dir.y > 0.06) {',
        '    vec2 sp = dir.xz / (dir.y + 0.35) * 145.0;',
        '    vec2 si = floor(sp);',
        '    vec2 sf = fract(sp) - 0.5;',
        '    float s = hash(si);',
        '    if (s > 0.990) {',
        '      vec2 off = vec2(hash(si + 7.1) - 0.5, hash(si + 19.3) - 0.5) * 0.5;',
        '      float dStar = length(sf - off);',
        '      float pt = smoothstep(0.16, 0.02, dStar);',
        '      float tw = 0.65 + 0.35 * sin(uTime * 2.8 + s * 600.0);',
        '      float bright = pt * tw * uStarIntensity * smoothstep(0.06, 0.35, dir.y);',
        '      sky += vec3(0.88, 0.93, 1.0) * bright * 2.4;',
        '    }',
        '  }',

        '  // Blend smoothly below horizon for clean reflection edge',
        '  if (dir.y < 0.0) {',
        '    sky = mix(cHor * 0.75, cTop * 0.22, clamp(-dir.y * 2.8, 0.0, 1.0));',
        '  }',
        '  gl_FragColor = vec4(sky, 1.0);',
        '}'
      ].join('\n')
    });
  }

  /* ==================== 2. Real-Time Planar Reflection Water Shader ==================== */
  function createWaterMaterial(THREE, reflectionTex) {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uReflTex: { value: reflectionTex },
        uSunDir: { value: new THREE.Vector3(-0.62, 0.22, -0.75).normalize() },
        uSunColor: { value: new THREE.Color(0xffd28a) },
        uDeepColor: { value: new THREE.Color(0x0b2a2d) },
        uShallowColor: { value: new THREE.Color(0x28675f) },
        uFoamColor: { value: new THREE.Color(0xebefe8) },
        uFogColor: { value: new THREE.Color(0xcfa582) },
        uFogDensity: { value: 0.0046 },
        uLanternBoost: { value: 1.0 },
        uReflStrength: { value: 0.86 }
      },
      vertexShader: [
        'varying vec3 vWorldPos;',
        'varying vec4 vClipPos;',
        'uniform float uTime;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  // Gentle subtle physical wave undulation',
        '  wp.y += sin(wp.z * 0.45 - uTime * 1.45 + wp.x * 0.22) * 0.025',
        '        + cos(wp.x * 0.55 + wp.z * 0.32 - uTime * 1.1) * 0.018;',
        '  vWorldPos = wp.xyz;',
        '  vClipPos = projectionMatrix * viewMatrix * wp;',
        '  gl_Position = vClipPos;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'varying vec3 vWorldPos;',
        'varying vec4 vClipPos;',
        'uniform float uTime;',
        'uniform sampler2D uReflTex;',
        'uniform vec3 uSunDir;',
        'uniform vec3 uSunColor;',
        'uniform vec3 uDeepColor;',
        'uniform vec3 uShallowColor;',
        'uniform vec3 uFoamColor;',
        'uniform vec3 uFogColor;',
        'uniform float uFogDensity;',
        'uniform float uLanternBoost;',
        'uniform float uReflStrength;',

        'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'float noise(vec2 p) {',
        '  vec2 i = floor(p), f = fract(p);',
        '  vec2 u = f * f * (3.0 - 2.0 * f);',
        '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),',
        '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
        '}',
        'float fbm(vec2 p) {',
        '  float v = 0.0, a = 0.5;',
        '  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.08; a *= 0.5; }',
        '  return v;',
        '}',

        '// River centerline curve matching environment.js',
        'float riverCenterX(float z) {',
        '  return sin(z * 0.017) * 5.2 * smoothstep(14.0, 75.0, abs(z));',
        '}',
        'float riverHalfWidth(float z) {',
        '  float base = 13.8 + smoothstep(6.0, 32.0, z) * 4.2 + smoothstep(-10.0, -55.0, z) * 2.5;',
        '  return base + sin(z * 0.05) * 1.1;',
        '}',

        'vec3 toLinW(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }',
        'void main() {',
        '  vec3 V = normalize(cameraPosition - vWorldPos);',
        '  float dist = length(cameraPosition - vWorldPos);',
        '  vec3 cDeep = toLinW(uDeepColor);',
        '  vec3 cShal = toLinW(uShallowColor);',
        '  vec3 cSun  = toLinW(uSunColor);',
        '  vec3 cFoam = toLinW(uFoamColor);',
        '  vec3 cFog  = toLinW(uFogColor);',

        '  // Multi-layer flowing creek ripple normal',
        '  vec2 p1 = vWorldPos.xz * 0.38 + vec2(0.0, -uTime * 0.52);',
        '  vec2 p2 = vWorldPos.xz * 0.85 + vec2(uTime * 0.14, -uTime * 0.92);',
        '  vec2 p3 = vWorldPos.xz * 1.95 + vec2(-uTime * 0.18, -uTime * 1.35);',
        '  float h0 = fbm(p1) * 0.52 + noise(p2) * 0.30 + noise(p3) * 0.18;',
        '  float hx = fbm(p1 + vec2(0.12, 0.0)) * 0.52 + noise(p2 + vec2(0.12, 0.0)) * 0.30 + noise(p3 + vec2(0.12, 0.0)) * 0.18;',
        '  float hz = fbm(p1 + vec2(0.0, 0.12)) * 0.52 + noise(p2 + vec2(0.0, 0.12)) * 0.30 + noise(p3 + vec2(0.0, 0.12)) * 0.18;',
        '  vec3 N = normalize(vec3((h0 - hx) * 1.45, 1.0, (h0 - hz) * 1.45));',

        '  // Depth approximation from river banks',
        '  float cx = riverCenterX(vWorldPos.z);',
        '  float hw = riverHalfWidth(vWorldPos.z);',
        '  float bankRatio = abs(vWorldPos.x - cx) / max(hw, 1.0);',
        '  float shallow = smoothstep(0.55, 1.02, bankRatio);',

        '  // Underwater animated caustics in shallow crystal creek',
        '  float c1 = noise(vWorldPos.xz * 1.4 + vec2(uTime * 0.25, -uTime * 0.65));',
        '  float c2 = noise(vWorldPos.xz * 2.1 - vec2(uTime * 0.3, uTime * 0.45));',
        '  float caustic = pow(clamp(1.0 - abs(c1 - c2) * 3.8, 0.0, 1.0), 3.0);',
        '  vec3 waterBody = mix(cDeep, cShal, shallow * 0.78 + h0 * 0.18);',
        '  waterBody += cSun * caustic * (0.10 + shallow * 0.20);',

        '  // Planar reflection UV lookup (flipped X/Y handled by mirrored projection)',
        '  vec2 ndc = (vClipPos.xy / vClipPos.w) * 0.5 + 0.5;',
        '  vec2 reflUV = vec2(ndc.x, 1.0 - ndc.y);',
        '  float distAtten = 1.0 / (1.0 + dist * 0.012);',
        '  reflUV += N.xz * (0.042 * distAtten + 0.012);',
        '  reflUV = clamp(reflUV, vec2(0.004), vec2(0.996));',
        '  vec3 reflColor = texture2D(uReflTex, reflUV).rgb;',

        '  // Schlick Fresnel for realistic mirror-to-emerald transition',
        '  float ndv = max(dot(N, V), 0.0);',
        '  float fresnel = clamp(0.14 + 0.86 * pow(1.0 - ndv, 3.2), 0.0, 0.96);',
        '  vec3 col = mix(waterBody, reflColor, fresnel * uReflStrength);',

        '  // Shimmering sun / moon specular glints on moving ripples',
        '  vec3 L = normalize(uSunDir);',
        '  vec3 H = normalize(L + V);',
        '  float specBroad = pow(max(dot(N, H), 0.0), 36.0) * 0.28;',
        '  float specSharp = pow(max(dot(N, H), 0.0), 240.0) * 2.8;',
        '  col += cSun * (specBroad + specSharp);',

        '  // Soft white creek foam along banks, stone abutments, and Dingbu stepping stones (z ≈ 19.8)',
        '  float bankFoam = smoothstep(0.87, 0.99, bankRatio) * (0.55 + 0.45 * noise(vWorldPos.xz * 2.8 - vec2(0.0, uTime * 1.4)));',
        '  float dingbuBand = exp(-pow((vWorldPos.z - 19.8) * 0.72, 2.0)) * step(abs(vWorldPos.x - cx), 16.5);',
        '  float stoneRipple = abs(sin((vWorldPos.x - cx) * 2.65));',
        '  float wakeNoise = noise(vec2(vWorldPos.x * 2.4, vWorldPos.z * 1.9 - uTime * 2.2));',
        '  float dingbuFoam = dingbuBand * smoothstep(0.55, 0.95, stoneRipple * 0.65 + wakeNoise * 0.6) * 0.52;',
        '  float wakeTail = smoothstep(19.2, 20.5, vWorldPos.z) * exp(-max(0.0, vWorldPos.z - 20.5) * 0.42) * step(abs(vWorldPos.x - cx), 16.2);',
        '  dingbuFoam += wakeTail * smoothstep(0.62, 0.92, wakeNoise) * 0.34;',
        '  float abutL = exp(-pow((vWorldPos.x + 13.6) * 0.85, 2.0) - pow(vWorldPos.z * 0.22, 2.0));',
        '  float abutR = exp(-pow((vWorldPos.x - 13.6) * 0.85, 2.0) - pow(vWorldPos.z * 0.22, 2.0));',
        '  float abutFoam = (abutL + abutR) * (0.4 + 0.6 * noise(vWorldPos.xz * 3.0 - vec2(0.0, uTime * 1.6))) * 0.48;',

        '  float foam = clamp(bankFoam * 0.65 + dingbuFoam + abutFoam, 0.0, 0.85);',
        '  col = mix(col, cFoam, foam);',

        '  // Exponential distance fog matching valley haze',
        '  float fogF = 1.0 - exp(-pow(dist * uFogDensity, 2.0));',
        '  col = mix(col, cFog, clamp(fogF, 0.0, 1.0));',

        '  float alpha = mix(0.95, 0.72, shallow * (1.0 - fresnel));',
        '  gl_FragColor = vec4(col, clamp(alpha + foam * 0.25, 0.72, 0.98));',
        '}'
      ].join('\n')
    });
  }

  /* ==================== 3. Layered Aerial-Perspective Mountain Shader ==================== */
  function createMountainMaterial(THREE, opts) {
    opts = opts || {};
    return new THREE.ShaderMaterial({
      uniforms: {
        uBaseColor: { value: new THREE.Color(opts.baseColor || 0x26413b) },
        uPeakColor: { value: new THREE.Color(opts.peakColor || 0x45695b) },
        uMistColor: { value: new THREE.Color(opts.mistColor || 0xd4a988) },
        uSunDir: { value: new THREE.Vector3(-0.62, 0.22, -0.75).normalize() },
        uSunColor: { value: new THREE.Color(0xffcc88) },
        uMistHeight: { value: opts.mistHeight || 22.0 },
        uHazeAmount: { value: opts.hazeAmount || 0.38 }
      },
      vertexShader: [
        'varying vec3 vWorldPos;',
        'varying vec3 vWorldNormal;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldPos = wp.xyz;',
        '  vWorldNormal = normalize(mat3(modelMatrix) * normal);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'varying vec3 vWorldPos;',
        'varying vec3 vWorldNormal;',
        'uniform vec3 uBaseColor;',
        'uniform vec3 uPeakColor;',
        'uniform vec3 uMistColor;',
        'uniform vec3 uSunDir;',
        'uniform vec3 uSunColor;',
        'uniform float uMistHeight;',
        'uniform float uHazeAmount;',

        'vec3 toLinM(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }',
        'void main() {',
        '  vec3 N = normalize(vWorldNormal);',
        '  vec3 L = normalize(uSunDir);',
        '  vec3 V = normalize(cameraPosition - vWorldPos);',
        '  float ndl = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);',
        '  float elev = smoothstep(0.0, 58.0, vWorldPos.y);',
        '  vec3 col = mix(toLinM(uBaseColor), toLinM(uPeakColor), elev);',
        '  // Painterly ridge lighting & warm rim',
        '  col *= (0.45 + 0.75 * ndl);',
        '  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * max(dot(V, -L), 0.0);',
        '  col += toLinM(uSunColor) * rim * 0.40;',
        '  // Valley mist pooling at base of mountains (Chinese landscape ink wash effect!)',
        '  float valleyMist = 1.0 - smoothstep(-2.0, uMistHeight, vWorldPos.y);',
        '  col = mix(col, toLinM(uMistColor), clamp(valleyMist * 0.85 + uHazeAmount, 0.0, 0.92));',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
  }

  /* ==================== 4. Volumetric God-Ray Sunbeam Shader ==================== */
  function createGodRayMaterial(THREE) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0xffc97e) },
        uOpacity: { value: 0.12 }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'varying vec3 vNormalV;',
        'varying vec3 vViewDir;',
        'void main() {',
        '  vUv = uv;',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  vNormalV = normalize(normalMatrix * normal);',
        '  vViewDir = normalize(-mv.xyz);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'varying vec2 vUv;',
        'varying vec3 vNormalV;',
        'varying vec3 vViewDir;',
        'uniform float uTime;',
        'uniform vec3 uColor;',
        'uniform float uOpacity;',
        'void main() {',
        '  float edgeFade = sin(vUv.x * 3.14159265);',
        '  edgeFade = pow(clamp(edgeFade, 0.0, 1.0), 1.8);',
        '  float lenFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);',
        '  float viewFade = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 0.75);',
        '  float shimmer = 0.75 + 0.25 * sin(vUv.x * 14.0 + uTime * 0.45) * cos(vUv.y * 5.0 - uTime * 0.25);',
        '  float a = edgeFade * lenFade * viewFade * shimmer * uOpacity;',
        '  gl_FragColor = vec4(uColor, a);',
        '}'
      ].join('\n')
    });
  }

  /* ==================== 5. Drifting Valley Mist Sheet Shader ==================== */
  function createMistMaterial(THREE) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0xf0dcc4) },
        uOpacity: { value: 0.22 }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'varying vec2 vUv;',
        'uniform float uTime;',
        'uniform vec3 uColor;',
        'uniform float uOpacity;',
        'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'float noise(vec2 p) {',
        '  vec2 i = floor(p), f = fract(p);',
        '  vec2 u = f * f * (3.0 - 2.0 * f);',
        '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),',
        '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
        '}',
        'void main() {',
        '  vec2 c = vUv * 2.0 - 1.0;',
        '  float radial = smoothstep(1.0, 0.08, length(c));',
        '  float n = noise(vUv * 3.8 + vec2(uTime * 0.055, -uTime * 0.025)) * 0.65',
        '          + noise(vUv * 7.6 - vec2(uTime * 0.035, uTime * 0.04)) * 0.35;',
        '  float a = radial * smoothstep(0.26, 0.82, n) * uOpacity;',
        '  gl_FragColor = vec4(uColor, a);',
        '}'
      ].join('\n')
    });
  }

  /* ==================== 6. Luminous Structural Force-Flow Shader ==================== */
  function createForceFlowMaterial(THREE, colorHex) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(colorHex || 0xffb347) },
        uOpacity: { value: 0.0 }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'varying vec2 vUv;',
        'uniform float uTime;',
        'uniform vec3 uColor;',
        'uniform float uOpacity;',
        'void main() {',
        '  // Symmetric compressive force pulses cascading from crown (0.5) down to abutments (0 & 1)',
        '  float d = abs(vUv.x - 0.5) * 2.0;',
        '  float pulse1 = pow(max(0.0, sin((d * 3.8 - uTime * 1.65) * 3.14159)), 6.0);',
        '  float pulse2 = pow(max(0.0, sin((d * 3.8 - uTime * 1.65 + 0.5) * 3.14159)), 8.0);',
        '  float core = 0.28 + 0.95 * pulse1 + 0.55 * pulse2;',
        '  vec3 col = mix(uColor, vec3(1.0, 0.96, 0.86), pulse1 * 0.65);',
        '  gl_FragColor = vec4(col * 1.45, core * uOpacity);',
        '}'
      ].join('\n')
    });
  }

  global.ShowcaseShaders = {
    createSkyMaterial: createSkyMaterial,
    createWaterMaterial: createWaterMaterial,
    createMountainMaterial: createMountainMaterial,
    createGodRayMaterial: createGodRayMaterial,
    createMistMaterial: createMistMaterial,
    createForceFlowMaterial: createForceFlowMaterial
  };
})(window);
