/*!
 * Beijian Bridge Showcase — Multi-Pass HDR Bloom, ACES Filmic & Artistic Filter Post-Processor
 * Pure Three.js r128 FBO pipeline (zero external EffectComposer scripts):
 *   Pass 1: Scene rendered to HDR/linear offscreen render target
 *   Pass 2: Bright-pass extraction for specular glints, sunset halo, red lanterns, fireflies
 *   Pass 3-6: Multi-radius separable Gaussian Bloom (tight glow + wide cinema halation)
 *   Pass 7: Composite with ACES Filmic Tone Mapping, cinematic vignette, grain,
 *           AND real-time artistic render modes:
 *             0 = 写实光影 (Cinematic Realism)
 *             1 = 青绿丹青 (Song Dynasty Ink-Wash & Mineral Painting with Sobel ink contours)
 *             2 = 营造蓝图 (Architectural Gold-on-Prussian Blueprint)
 */
(function (global) {
  'use strict';

  function PostProcessor(THREE, renderer, width, height) {
    this.THREE = THREE;
    this.renderer = renderer;
    this.enabled = true;
    this.artMode = 0; // 0 realistic, 1 ink-wash, 2 blueprint
    this.bloomStrength = 0.48;
    this.bloomThreshold = 0.78;
    this.exposure = 1.08;
    this.warmth = 0.06;

    var isWebGL2 = renderer.capabilities && renderer.capabilities.isWebGL2;
    var hasHalfFloat = isWebGL2
      ? !!renderer.extensions.get('EXT_color_buffer_float')
      : !!renderer.extensions.get('EXT_color_buffer_half_float');
    var rtType = hasHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;
    var rtOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: rtType,
      depthBuffer: true,
      stencilBuffer: false
    };
    var bloomOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: rtType,
      depthBuffer: false,
      stencilBuffer: false
    };

    var w = Math.max(2, Math.floor(width));
    var h = Math.max(2, Math.floor(height));
    var bw = Math.max(2, Math.floor(w / 4));
    var bh = Math.max(2, Math.floor(h / 4));
    this._w = w; this._h = h;
    this._bw = bw; this._bh = bh;

    this.sceneRT = new THREE.WebGLRenderTarget(w, h, rtOpts);
    this.partRT  = null; // Lazily allocated ONLY when Qinglv Ink-Wash + Particles are active!
    this.depthOnlyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true });
    this._tmpClearCol = new THREE.Color();
    this.bloomA = new THREE.WebGLRenderTarget(bw, bh, bloomOpts);
    this.bloomB = new THREE.WebGLRenderTarget(bw, bh, bloomOpts);

    this.quadScene = new THREE.Scene();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var quadGeo = new THREE.PlaneBufferGeometry(2, 2);

    var baseVert = [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = vec4(position.xy, 0.0, 1.0);',
      '}'
    ].join('\n');

    this.brightMat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        tDiffuse: { value: null },
        uThreshold: { value: this.bloomThreshold }
      },
      vertexShader: baseVert,
      fragmentShader: [
        'precision highp float;',
        'varying vec2 vUv;',
        'uniform sampler2D tDiffuse;',
        'uniform float uThreshold;',
        'void main() {',
        '  vec3 c = texture2D(tDiffuse, vUv).rgb;',
        '  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));',
        '  float soft = smoothstep(uThreshold * 0.78, uThreshold * 1.55, lum);',
        '  // Chroma-preserving soft knee prevents colorful additive particles from washing out to white!',
        '  float maxC = max(max(c.r, c.g), c.b);',
        '  vec3 chroma = maxC > 0.001 ? (c / maxC) : c;',
        '  float knee = maxC / (1.0 + maxC * 0.55);',
        '  vec3 compressed = chroma * knee;',
        '  gl_FragColor = vec4(compressed * soft, 1.0);',
        '}'
      ].join('\n')
    });

    this.blurMat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        tDiffuse: { value: null },
        uDir: { value: new THREE.Vector2(1 / bw, 0) }
      },
      vertexShader: baseVert,
      fragmentShader: [
        'precision highp float;',
        'varying vec2 vUv;',
        'uniform sampler2D tDiffuse;',
        'uniform vec2 uDir;',
        'void main() {',
        '  vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;',
        '  sum += texture2D(tDiffuse, vUv + uDir * 1.384615).rgb * 0.316216;',
        '  sum += texture2D(tDiffuse, vUv - uDir * 1.384615).rgb * 0.316216;',
        '  sum += texture2D(tDiffuse, vUv + uDir * 3.230769).rgb * 0.070270;',
        '  sum += texture2D(tDiffuse, vUv - uDir * 3.230769).rgb * 0.070270;',
        '  gl_FragColor = vec4(sum, 1.0);',
        '}'
      ].join('\n')
    });

    this.compositeMat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tBloom: { value: this.bloomA.texture },
        tParticles: { value: null },
        uHasPartOverlay: { value: 0.0 },
        uResolution: { value: new THREE.Vector2(w, h) },
        uBloomStrength: { value: this.bloomStrength },
        uExposure: { value: this.exposure },
        uWarmth: { value: this.warmth },
        uArtMode: { value: 0 },
        uTime: { value: 0 }
      },
      vertexShader: baseVert,
      fragmentShader: [
        'precision highp float;',
        'varying vec2 vUv;',
        'uniform sampler2D tScene;',
        'uniform sampler2D tBloom;',
        'uniform sampler2D tParticles;',
        'uniform float uHasPartOverlay;',
        'uniform vec2 uResolution;',
        'uniform float uBloomStrength;',
        'uniform float uExposure;',
        'uniform float uWarmth;',
        'uniform int uArtMode;',
        'uniform float uTime;',

        'vec3 acesFilm(vec3 x) {',
        '  const float a = 2.51;',
        '  const float b = 0.03;',
        '  const float c = 2.43;',
        '  const float d = 0.59;',
        '  const float e = 0.14;',
        '  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);',
        '}',

        'float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }',

        'float sobelEdge(vec2 uv, vec2 px) {',
        '  float tl = lum(texture2D(tScene, uv + px * vec2(-1.0,  1.0)).rgb);',
        '  float t  = lum(texture2D(tScene, uv + px * vec2( 0.0,  1.0)).rgb);',
        '  float tr = lum(texture2D(tScene, uv + px * vec2( 1.0,  1.0)).rgb);',
        '  float l  = lum(texture2D(tScene, uv + px * vec2(-1.0,  0.0)).rgb);',
        '  float r  = lum(texture2D(tScene, uv + px * vec2( 1.0,  0.0)).rgb);',
        '  float bl = lum(texture2D(tScene, uv + px * vec2(-1.0, -1.0)).rgb);',
        '  float b  = lum(texture2D(tScene, uv + px * vec2( 0.0, -1.0)).rgb);',
        '  float br = lum(texture2D(tScene, uv + px * vec2( 1.0, -1.0)).rgb);',
        '  float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;',
        '  float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;',
        '  return sqrt(gx * gx + gy * gy);',
        '}',

        'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',

        'vec3 sampleFXAA(vec2 uv, vec2 px) {',
        '  vec3 rgbM  = texture2D(tScene, uv).rgb;',
        '  vec3 rgbNW = texture2D(tScene, uv + px * vec2(-1.0, -1.0)).rgb;',
        '  vec3 rgbNE = texture2D(tScene, uv + px * vec2( 1.0, -1.0)).rgb;',
        '  vec3 rgbSW = texture2D(tScene, uv + px * vec2(-1.0,  1.0)).rgb;',
        '  vec3 rgbSE = texture2D(tScene, uv + px * vec2( 1.0,  1.0)).rgb;',
        '  float lM = lum(rgbM), lNW = lum(rgbNW), lNE = lum(rgbNE), lSW = lum(rgbSW), lSE = lum(rgbSE);',
        '  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));',
        '  float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));',
        '  float lRange = lMax - lMin;',
        '  if (lRange < max(0.045, lMax * 0.12)) return rgbM;',
        '  vec2 dir;',
        '  dir.x = -((lNW + lNE) - (lSW + lSE));',
        '  dir.y =  ((lNW + lSW) - (lNE + lSE));',
        '  float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);',
        '  float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);',
        '  dir = clamp(dir * rcpDirMin, vec2(-6.0), vec2(6.0)) * px;',
        '  vec3 rgbA = 0.5 * (texture2D(tScene, uv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tScene, uv + dir * (2.0 / 3.0 - 0.5)).rgb);',
        '  vec3 rgbB = rgbA * 0.5 + 0.25 * (texture2D(tScene, uv + dir * -0.5).rgb + texture2D(tScene, uv + dir * 0.5).rgb);',
        '  float lB = lum(rgbB);',
        '  return (lB < lMin || lB > lMax) ? rgbA : rgbB;',
        '}',

        'void main() {',
        '  vec2 px = 1.0 / uResolution;',
        '  vec3 sceneCol = (uArtMode == 0) ? sampleFXAA(vUv, px) : texture2D(tScene, vUv).rgb;',
        '  if (uArtMode == 0) {',
        '    vec3 cN = texture2D(tScene, vUv + vec2(0.0,  px.y)).rgb;',
        '    vec3 cS = texture2D(tScene, vUv + vec2(0.0, -px.y)).rgb;',
        '    vec3 cE = texture2D(tScene, vUv + vec2( px.x, 0.0)).rgb;',
        '    vec3 cW = texture2D(tScene, vUv + vec2(-px.x, 0.0)).rgb;',
        '    vec3 mn = min(sceneCol, min(min(cN, cS), min(cE, cW)));',
        '    vec3 mx = max(sceneCol, max(max(cN, cS), max(cE, cW)));',
        '    vec3 blur4 = (cN + cS + cE + cW) * 0.25;',
        '    vec3 sharp = sceneCol + (sceneCol - blur4) * 0.28;',
        '    sceneCol = clamp(sharp, mn * 0.92, mx * 1.04);',
        '  }',
        '  vec3 bloomCol = texture2D(tBloom, vUv).rgb;',

        '  vec3 hdr = max(sceneCol, vec3(0.0)) + bloomCol * uBloomStrength;',
        '  hdr *= uExposure;',
        '  // Soft filmic highlight shoulder (retains cloud/water/stone detail, zero hard white blowout!)',
        '  hdr = hdr / (vec3(1.0) + max(vec3(0.0), hdr - vec3(1.05)) * 0.28);',
        '  hdr.r *= 1.0 + uWarmth * 0.42;',
        '  hdr.b *= 1.0 - uWarmth * 0.22;',

        '  vec3 col = acesFilm(hdr);',
        '  col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);',
        '  float cLum = lum(col);',
        '  col = clamp(mix(vec3(cLum), col, 1.08), 0.0, 1.0);',

        '  if (uArtMode == 1) {',
        '    // 青绿丹青 — Song Dynasty Mineral Green-Gold & Ink Wash Painting',
        '    float edge = sobelEdge(vUv, px * 1.15);',
        '    float l = lum(col);',
        '    // Soft Xuan rice-paper texture',
        '    float paper = 0.94 + 0.06 * hash(floor(vUv * uResolution * 0.5));',
        '    vec3 xuanPaper = vec3(0.92, 0.88, 0.78) * paper;',
        '    // Mineral pigment harmonization (preserve crimson & jade greens, soften midtones)',
        '    vec3 mineral = mix(vec3(l) * vec3(0.86, 0.91, 0.87), col * vec3(0.95, 1.04, 0.92), 0.72);',
        '    // Lift highlights into warm silk scroll paper',
        '    mineral = mix(mineral, xuanPaper, smoothstep(0.62, 0.98, l) * 0.58);',
        '    // Sumi ink brushwork contours (cleanly traces architecture & hills ONLY, never particles!)',
        '    float ink = smoothstep(0.08, 0.34, edge);',
        '    col = mix(mineral, vec3(0.10, 0.12, 0.11), ink * 0.72);',
        '    if (uHasPartOverlay > 0.5) {',
        '      vec4 pSample = texture2D(tParticles, vUv);',
        '      float pA = clamp(pSample.a, 0.0, 0.85);',
        '      vec3 pC = clamp(pSample.rgb, 0.0, 1.0);',
        '      // Soft luminous gold-jade glaze over Xuan paper without turning muddy grey!',
        '      vec3 screened = 1.0 - (1.0 - col) * (1.0 - pC * pA * 0.85);',
        '      col = mix(col, screened, clamp(pA * 1.15, 0.0, 0.88));',
        '    }',
        '  } else if (uArtMode == 2) {',
        '    // 营造蓝图 — Architectural Gold & Cyan Technical Drafting Blueprint',
        '    float edge = sobelEdge(vUv, px * 1.1);',
        '    float l = lum(col);',
        '    vec3 prussian = mix(vec3(0.035, 0.075, 0.135), vec3(0.08, 0.17, 0.26), pow(l, 0.85));',
        '    // Subtle architectural drafting grid',
        '    vec2 gp = abs(fract(vUv * vec2(48.0, 27.0)) - 0.5);',
        '    float grid = (1.0 - smoothstep(0.47, 0.5, max(gp.x, gp.y))) * 0.05;',
        '    float line = smoothstep(0.045, 0.22, edge);',
        '    vec3 goldLine = mix(vec3(0.42, 0.78, 0.92), vec3(0.98, 0.80, 0.44), smoothstep(0.12, 0.38, edge));',
        '    col = prussian + vec3(0.25, 0.48, 0.65) * grid + goldLine * line * 1.15 + bloomCol * vec3(0.95, 0.72, 0.36) * 0.35;',
        '  }',

        '  // Gamma encode to sRGB',
        '  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));',

        '  // Subtle cinematic vignette',
        '  vec2 vc = vUv * 2.0 - 1.0;',
        '  float vig = 1.0 - dot(vc * vec2(0.72, 0.82), vc * vec2(0.72, 0.82)) * 0.28;',
        '  col *= clamp(vig, 0.68, 1.0);',

        '  // Ultra-fine film grain for organic texture (clean for video compression)',
        '  float grain = (hash(vUv * uResolution + fract(uTime) * 100.0) - 0.5) * 0.007;',
        '  col += grain;',

        '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
        '}'
      ].join('\n')
    });

    this.quad = new THREE.Mesh(quadGeo, this.compositeMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  PostProcessor.prototype._ensurePartRT = function () {
    if (!this.partRT) {
      this.partRT = new this.THREE.WebGLRenderTarget(this._w || 2, this._h || 2, {
        minFilter: this.THREE.LinearFilter, magFilter: this.THREE.LinearFilter,
        format: this.THREE.RGBAFormat, type: this.THREE.UnsignedByteType,
        depthBuffer: true, stencilBuffer: false
      });
    }
    return this.partRT;
  };

  PostProcessor.prototype.setSize = function (width, height) {
    var w = Math.max(2, Math.floor(width));
    var h = Math.max(2, Math.floor(height));
    var bw = Math.max(2, Math.floor(w / 4));
    var bh = Math.max(2, Math.floor(h / 4));
    this._w = w; this._h = h;
    this._bw = bw; this._bh = bh;
    this.sceneRT.setSize(w, h);
    if (this.partRT) this.partRT.setSize(w, h);
    this.bloomA.setSize(bw, bh);
    this.bloomB.setSize(bw, bh);
    this.compositeMat.uniforms.uResolution.value.set(w, h);
  };

  PostProcessor.prototype.render = function (scene, camera, time, particleOverlay) {
    var r = this.renderer;
    var prevEncoding = r.outputEncoding;
    var prevTone = r.toneMapping;
    var separateParticles = !!(this.artMode === 1 && particleOverlay && particleOverlay.visible);

    // 1. Render linear HDR scene to offscreen target (hide particles during Ink-Wash pass so Sobel never outlines them!)
    if (separateParticles) particleOverlay.visible = false;
    r.toneMapping = this.THREE.NoToneMapping;
    r.outputEncoding = this.THREE.LinearEncoding;
    r.setRenderTarget(this.sceneRT);
    r.clear();
    r.render(scene, camera);

    // 1B. Depth-exact isolated particle pass for Qinglv Ink-Wash mode (zero Sobel muddy grey edges!)
    if (separateParticles) {
      this._ensurePartRT();
      var prevAutoClear = r.autoClear;
      var prevClearAlpha = r.getClearAlpha();
      r.getClearColor(this._tmpClearCol);
      var prevBg = scene.background;
      scene.background = null;

      r.setRenderTarget(this.partRT);
      r.setClearColor(0x000000, 0.0);
      r.clear(true, true, false);

      // Populate exact 3D depth buffer of bridge/terrain/trees without writing color
      var prevOverride = scene.overrideMaterial;
      scene.overrideMaterial = this.depthOnlyMat;
      r.render(scene, camera);
      scene.overrideMaterial = prevOverride;

      // Render ONLY the music particles against that exact 3D depth buffer
      var visCache = [];
      for (var ci = 0; ci < scene.children.length; ci++) {
        var ch = scene.children[ci];
        visCache.push(ch.visible);
        ch.visible = (ch === particleOverlay);
      }
      r.autoClear = false;
      r.render(scene, camera);

      // Restore scene visibility & renderer state cleanly
      for (var ci2 = 0; ci2 < scene.children.length; ci2++) {
        scene.children[ci2].visible = visCache[ci2];
      }
      particleOverlay.visible = true;
      scene.background = prevBg;
      r.autoClear = prevAutoClear;
      r.setClearColor(this._tmpClearCol, prevClearAlpha);
    }

    // 2. Extract bright highlights for bloom
    this.brightMat.uniforms.tDiffuse.value = this.sceneRT.texture;
    this.brightMat.uniforms.uThreshold.value = this.bloomThreshold;
    this.quad.material = this.brightMat;
    r.setRenderTarget(this.bloomA);
    r.render(this.quadScene, this.quadCam);

    // 3. Two-pass separable Gaussian blur (tight + wide glow)
    var bw = this._bw || this.bloomA.width;
    var bh = this._bh || this.bloomA.height;
    this.quad.material = this.blurMat;

    // Pass A (radius 1.0)
    this.blurMat.uniforms.tDiffuse.value = this.bloomA.texture;
    this.blurMat.uniforms.uDir.value.set(1.2 / bw, 0);
    r.setRenderTarget(this.bloomB);
    r.render(this.quadScene, this.quadCam);

    this.blurMat.uniforms.tDiffuse.value = this.bloomB.texture;
    this.blurMat.uniforms.uDir.value.set(0, 1.2 / bh);
    r.setRenderTarget(this.bloomA);
    r.render(this.quadScene, this.quadCam);

    // Pass B (radius 2.4 for dreamy cinema glow)
    this.blurMat.uniforms.tDiffuse.value = this.bloomA.texture;
    this.blurMat.uniforms.uDir.value.set(2.4 / bw, 0);
    r.setRenderTarget(this.bloomB);
    r.render(this.quadScene, this.quadCam);

    this.blurMat.uniforms.tDiffuse.value = this.bloomB.texture;
    this.blurMat.uniforms.uDir.value.set(0, 2.4 / bh);
    r.setRenderTarget(this.bloomA);
    r.render(this.quadScene, this.quadCam);

    // 4. Final composite to screen
    this.compositeMat.uniforms.tScene.value = this.sceneRT.texture;
    this.compositeMat.uniforms.tBloom.value = this.bloomA.texture;
    this.compositeMat.uniforms.uBloomStrength.value = this.bloomStrength;
    this.compositeMat.uniforms.uExposure.value = this.exposure;
    this.compositeMat.uniforms.uWarmth.value = this.warmth;
    this.compositeMat.uniforms.tParticles.value = (separateParticles && this.partRT) ? this.partRT.texture : null;
    this.compositeMat.uniforms.uHasPartOverlay.value = separateParticles ? 1.0 : 0.0;
    this.compositeMat.uniforms.uArtMode.value = this.artMode;
    this.compositeMat.uniforms.uTime.value = time;

    this.quad.material = this.compositeMat;
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCam);

    r.toneMapping = prevTone;
    r.outputEncoding = prevEncoding;
  };

  global.ShowcasePostProcess = PostProcessor;
})(window);
