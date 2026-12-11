/*!
 * showcase/js/hero.js — 「虹飞百尺」沉浸式主站
 *
 * 全屏无界面。滚动即时间：滚动进度驱动摄影机与桥体状态（storyT），
 * 环境动画（水、萤火、粒子、风）走真实时钟，所以停下滚动时画面依然是活的。
 *
 * 复用大展的全部渲染模块（HDR bloom / ACES / 三种艺术模式 / 平面反射 / 8.5 万粒子），
 * 另开 SSAO 做接触阴影。
 */
(function () {
  'use strict';

  var THREE = window.THREE;
  var qs = new URLSearchParams(location.search);
  var captureMode = qs.get('capture') === '1';

  /* ==================== 1. 渲染器 ==================== */
  var container = document.getElementById('stage');
  var renderer = new THREE.WebGLRenderer({
    antialias: false,               // 后处理链自带多重采样路径，关掉 MSAA 省一次
    powerPreference: 'high-performance',
    preserveDrawingBuffer: captureMode
  });
  var dpr = captureMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.35, 900);

  var reflScale = 0.5;
  var hasHalfFloat = (renderer.capabilities && renderer.capabilities.isWebGL2)
    ? !!renderer.extensions.get('EXT_color_buffer_float')
    : !!renderer.extensions.get('EXT_color_buffer_half_float');
  var reflRT = new THREE.WebGLRenderTarget(
    Math.max(2, Math.floor(window.innerWidth * dpr * reflScale)),
    Math.max(2, Math.floor(window.innerHeight * dpr * reflScale)),
    {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: hasHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthBuffer: true, stencilBuffer: false
    }
  );
  var reflCamera = camera.clone();
  var waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.08);

  var post = new window.ShowcasePostProcess(THREE, renderer, window.innerWidth * dpr, window.innerHeight * dpr);
  if (qs.get('ssao') !== '0' && post.enableSSAO) {
    post.enableSSAO(camera);
    post.ssaoRadius = 1.25;
    post.ssaoIntensity = 1.15;
  }

  var mats = window.ShowcaseMaterials.buildBridgePalette(THREE);
  var bridge = window.ShowcaseBridge.build(THREE, mats);
  scene.add(bridge.group);
  var env = window.ShowcaseEnvironment.build(THREE, mats, reflRT.texture);
  scene.add(env.group);
  var atmo = window.ShowcaseAtmosphere.build(THREE, scene, renderer, env, bridge, post);
  var musicParticles = window.ShowcaseMusicParticles.build(THREE, scene);
  /* 非遗题材用矿物色，不用霓虹。原来的默认 aurora 饱和度 1.28、彩虹展开 0.42，
   * 在拱架特写里会变成廉价霓虹感。 */
  if (musicParticles.setPalette) musicParticles.setPalette('heritage');
  if (musicParticles.setColorOptions) {
    musicParticles.setColorOptions({ saturation: 0.88, rainbowSpread: 0.10, rainbowFlow: 0.08 });
  }
  /* 粒子是配角：压到不抢主体、不压标题的程度 */
  if (musicParticles.state) musicParticles.state.intensity = 0.55;

  /* ==================== 2. 章节镜头表 ====================
   * 每个 beat 占 1 个故事单位。t0/t1 是该 beat 的起止。
   * build/xray/force/explode/art 是该 beat 内的状态关键帧。 */
  var SHOTS = [
    { // 序 · 双溪卧波：空谷，桥尚未存在
      p0: [-15.5, 2.5, 34.0], p1: [17.5, 10.2, 48.5],
      l0: [1.5, 9.0, 0.0], l1: [-0.5, 10.6, 0.0],
      fov0: 44, fov1: 40, mood: 'dusk', art: 0,
      build: [0, 0], xray: [0, 0], force: [0, 0], explode: [0, 0]
    },
    { // 壹 · 编木成拱：0 → 100% 营造
      p0: [27.0, 15.2, 47.0], p1: [-20.0, 13.8, 46.5],
      l0: [0.0, 10.0, 0.0], l1: [0.0, 10.6, 0.0],
      fov0: 40, fov1: 40, mood: 'dawn', art: 0,
      build: [0, 1], xray: [0, 0], force: [0, 0], explode: [0, 0],
      moodLate: 'noon'
    },
    { // 贰 · 压木成虹：X-Ray + 力流
      p0: [12.0, 3.3, 18.0], p1: [-10.0, 4.5, 17.5],
      l0: [0.0, 9.6, 0.0], l1: [0.0, 9.6, 0.0],
      fov0: 46, fov1: 46, mood: 'noon', art: 0,
      build: [1, 1], xray: [1, 1], force: [1, 1], explode: [0, 0]
    },
    { // 叁 · 层叠：悬浮解构，中段切营造蓝图
      p0: [-19.0, 15.5, 48.0], p1: [20.0, 18.0, 50.0],
      l0: [0.0, 12.2, 0.0], l1: [0.0, 13.0, 0.0],
      fov0: 43, fov1: 42, mood: 'noon', art: 0,
      build: [1, 1], xray: [0, 0], force: [0, 0], explode: [0, 0.58],
      artWindow: [0.34, 0.78], artIn: 2
    },
    { // 肆 · 飞檐重阁
      p0: [14.0, 17.8, 19.2], p1: [-11.5, 16.6, 18.5],
      l0: [0.0, 14.8, 0.0], l1: [0.0, 14.6, 0.0],
      fov0: 38, fov1: 38, mood: 'dusk', art: 0,
      build: [1, 1], xray: [0, 0], force: [0, 0], explode: [0.58, 0]
    },
    { // 伍 · 穿廊听溪
      p0: [16.5, 12.6, 0.0], p1: [-5.5, 12.65, -0.05],
      l0: [-10.0, 12.5, 0.2], l1: [-22.0, 12.4, 0.15],
      fov0: 48, fov1: 48, mood: 'dusk', art: 0,
      build: [1, 1], xray: [0, 0], force: [0, 0], explode: [0, 0]
    },
    { // 陆 · 廊桥夜灯
      p0: [-14.5, 2.9, 30.5], p1: [20.5, 9.8, 46.0],
      l0: [1.0, 8.8, 0.5], l1: [0.0, 10.2, 0.0],
      fov0: 43, fov1: 40, mood: 'night', art: 0,
      build: [1, 1], xray: [0, 0], force: [0, 0], explode: [0, 0]
    },
    { // 尾 · 丹青：航拍拉远，后半段化青绿丹青
      p0: [21.5, 12.5, 48.0], p1: [35.0, 27.5, 68.0],
      l0: [0.0, 10.2, 0.0], l1: [0.0, 9.2, 1.0],
      fov0: 40, fov1: 41, mood: 'dawn', art: 0,
      build: [1, 1], xray: [0, 0], force: [0, 0], explode: [0, 0],
      artWindow: [0.42, 1.0], artIn: 1
    }
  ];
  var TOTAL = SHOTS.length;

  /* ==================== 3. 数学工具 ==================== */
  function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
  function smoothstep(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function easeInOut(t) { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpVec3(a, b, t, out) { out.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)); return out; }

  /* ==================== 4. 滚动 → 故事时间 ==================== */
  var beats = Array.prototype.slice.call(document.querySelectorAll('#track .beat'));
  var copies = Array.prototype.slice.call(document.querySelectorAll('.beat-copy'));
  var railFill = document.getElementById('rail-fill');
  var cue = document.getElementById('cue');
  var track = document.getElementById('track');

  function scrollToStory() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var vh = window.innerHeight;
    for (var i = 0; i < beats.length; i++) {
      var top = beats[i].offsetTop, h = beats[i].offsetHeight;
      // 每个 beat 的「有效区间」= 它滚过视口顶到下一 beat 接管
      if (y < top + h || i === beats.length - 1) {
        var local = (y - top) / Math.max(1, h);
        return Math.max(0, Math.min(TOTAL, i + clamp01(local)));
      }
    }
    return TOTAL;
  }

  var storyTarget = 0, storyT = 0;
  function readScroll() { storyTarget = scrollToStory(); }

  /* ==================== 5. 时间线求值 ==================== */
  var curTarget = new THREE.Vector3();
  var lastMood = '';
  var activeMood = 'dusk';

  function evaluate(s) {
    var i = Math.min(TOTAL - 1, Math.max(0, Math.floor(s)));
    var shot = SHOTS[i];
    var local = clamp01(s - i);
    var e = easeInOut(local);

    lerpVec3(shot.p0, shot.p1, e, camera.position);
    lerpVec3(shot.l0, shot.l1, e, curTarget);
    camera.fov = lerp(shot.fov0, shot.fov1, e);
    camera.lookAt(curTarget);
    camera.updateProjectionMatrix();

    var mood = shot.mood;
    if (shot.moodLate && local > 0.55) mood = shot.moodLate;
    activeMood = mood;
    if (mood !== lastMood) {
      lastMood = mood; atmo.setMood(mood);
      if (window.__matteTint) window.__matteTint(mood);
    }

    bridge.state.build = lerp(shot.build[0], shot.build[1], smoothstep(0.06, 0.92, local));
    bridge.state.xray = lerp(shot.xray[0], shot.xray[1], smoothstep(0.05, 0.2, local));
    bridge.state.forceFlow = lerp(shot.force[0], shot.force[1], smoothstep(0.05, 0.2, local));

    // 悬浮解构：上去再下来
    var ex = shot.explode;
    if (ex[0] === ex[1]) {
      bridge.state.explode = ex[0];
    } else if (ex[1] > ex[0]) {
      bridge.state.explode = lerp(ex[0], ex[1], smoothstep(0.08, 0.5, local)) * (1 - smoothstep(0.8, 0.98, local));
    } else {
      bridge.state.explode = lerp(ex[0], ex[1], smoothstep(0.05, 0.4, local));
    }

    var art = shot.art;
    if (shot.artWindow && local >= shot.artWindow[0] && local <= shot.artWindow[1]) art = shot.artIn;
    post.artMode = art;

    // 文字层
    // 文字层：相邻两段不允许同时可见（都绝对定位在同一处，叠了就是一团乱）
    for (var k = 0; k < copies.length; k++) {
      var c = copies[k];
      var d = s - k;
      var op = 0, ty = 0;
      var isLast = (k === copies.length - 1);
      if (d > 0 && d < 1) {
        op = smoothstep(0.03, 0.20, d) * (isLast ? 1 : (1 - smoothstep(0.76, 0.95, d)));
        ty = (1 - smoothstep(0.03, 0.24, d)) * 30 - (isLast ? 0 : smoothstep(0.76, 0.95, d) * 22);
      } else if (k === 0 && d <= 0) {
        op = 1; ty = 0;                      // 开场标题一进来就在
      } else if (isLast && d >= 1) {
        op = 1; ty = 0;                      // 结尾标题淡入后一直停住，入口链接要能点
      }
      c.style.opacity = op.toFixed(3);
      c.style.transform = 'translate3d(0,' + ty.toFixed(1) + 'px,0)';
    }

    if (railFill) railFill.style.height = (clamp01(s / TOTAL) * 100).toFixed(1) + '%';
    if (cue) cue.style.opacity = s > 0.35 ? '0' : '1';
  }

  /* ==================== 6. 平面水面反射 ==================== */
  function renderReflection() {
    reflCamera.position.set(camera.position.x, -camera.position.y, camera.position.z);
    reflCamera.up.set(0, 1, 0);
    reflCamera.lookAt(curTarget.x, -curTarget.y, curTarget.z);
    reflCamera.fov = camera.fov;
    reflCamera.aspect = camera.aspect;
    reflCamera.near = camera.near;
    reflCamera.far = camera.far;
    reflCamera.updateProjectionMatrix();
    reflCamera.updateMatrixWorld(true);

    var prevWater = env.waterMesh.visible;
    var prevRay = atmo.godRayGroup.visible;
    env.waterMesh.visible = false;
    atmo.godRayGroup.visible = false;
    var cull = bridge.reflectionCullObjs || [];
    for (var i = 0; i < cull.length; i++) cull[i].visible = false;

    var prevTone = renderer.toneMapping, prevEnc = renderer.outputEncoding;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputEncoding = THREE.LinearEncoding;
    renderer.clippingPlanes = [waterClipPlane];
    renderer.setRenderTarget(reflRT);
    renderer.clear();
    renderer.render(scene, reflCamera);
    renderer.setRenderTarget(null);
    renderer.clippingPlanes = [];

    renderer.toneMapping = prevTone;
    renderer.outputEncoding = prevEnc;
    for (var j = 0; j < cull.length; j++) cull[j].visible = true;
    env.waterMesh.visible = prevWater;
    atmo.godRayGroup.visible = prevRay;
  }

  /* ==================== 7. 环境音乐帧（走真实时钟） ==================== */
  var nodes = window.ShowcaseMusicParticles.ARCH_NODES;
  function synthFrame(t) {
    var beat = t * (68.0 / 60.0);
    var bIdx = Math.floor(beat / 2.0) % 8;
    var bPulse = Math.pow(Math.max(0, 1.0 - (beat % 2.0) / 2.0), 2.2);
    var cArr = [0, 0, 0, 0, 0, 0, 0, 0];
    cArr[bIdx] = bPulse;
    var impArr = [0, 0, 0, 0, 0, 0, 0, 0];
    if (bPulse > 0.88) impArr[bIdx] = 0.5;
    return {
      playing: true, mode: 'canon',
      bass: 0.25 + bPulse * 0.72,
      mid: 0.28 + 0.36 * Math.abs(Math.sin(beat * 1.57)),
      high: 0.22 + 0.45 * Math.abs(Math.sin(beat * 3.14)),
      energy: 0.35 + bPulse * 0.45,
      climax: 0.20,
      activeNodeIndex: bIdx,
      activeNodeX: nodes[bIdx][0],
      voiceLevels: [0.45 + bPulse * 0.55, 0.7, 0.75, 0.82],
      chordEnergy: cArr,
      segImpulses: impArr
    };
  }

  /* ==================== 8. 主循环 ==================== */
  var lastTime = -1;
  var startEpoch = performance.now();

  function frame() {
    requestAnimationFrame(frame);

    var now = performance.now();
    var t = (now - startEpoch) * 0.001;
    var dt = lastTime < 0 ? 0.016 : Math.min(0.1, Math.max(0.001, t - lastTime));
    lastTime = t;

    // 滚动进度做阻尼，滚轮一下不会让镜头跳变
    var k = 1 - Math.exp(-dt * 9.0);
    storyT += (storyTarget - storyT) * k;
    evaluate(storyT);

    var mf = synthFrame(t);
    bridge.update(t, dt, mf);
    atmo.update(t, dt, mf);
    atmo.faceSolarHalos(camera);
    env.updateDingbu(dt, mf, t, true);
    env.updateFlora(dt, t, mf, musicParticles.getWindFrontX(t), true);
    musicParticles.update(t, dt, mf, post.artMode, activeMood, bridge.segLifts);

    env.skyMesh.position.copy(camera.position);
    renderReflection();
    post.render(scene, camera, t);
  }

  /* ==================== 9. 事件 ==================== */
  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', function () {
    var w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    post.setSize(w * dpr, h * dpr);
    reflRT.setSize(Math.max(2, Math.floor(w * dpr * reflScale)), Math.max(2, Math.floor(h * dpr * reflScale)));
    readScroll();
  });

  /* 确定性渲染接口：?capture=1 下用 __hero.renderAt(s) 逐帧出图 */
  window.__hero = {
    duration: TOTAL,
    shots: SHOTS,
    renderAt: function (s, t) {
      storyT = storyTarget = s;
      evaluate(s);
      var tt = (t === undefined) ? s : t;
      var mf = synthFrame(tt);
      /* 抓帧时状态必须先收敛：bridge 的 build 和 atmosphere 的氛围都是按 dt 插值的，
       * 只跑一帧等于停在过渡中途。空转若干步把插值推到位（不渲染，很便宜）。 */
      for (var i = 0; i < 36; i++) {
        bridge.update(tt, 0.1, mf);
        atmo.update(tt, 0.1, mf);
      }
      bridge.update(tt, 0.033, mf);
      atmo.update(tt, 0.033, mf);
      atmo.faceSolarHalos(camera);
      env.updateDingbu(0.033, mf, tt, true);
      env.updateFlora(0.033, tt, mf, musicParticles.getWindFrontX(tt), true);
      musicParticles.update(tt, 0.033, mf, post.artMode, activeMood, bridge.segLifts);
      env.skyMesh.position.copy(camera.position);
      renderReflection();
      post.render(scene, camera, tt);
    },
    get post() { return post; },
    get camera() { return camera; },
    get bridge() { return bridge; },
    get atmo() { return atmo; },
    get scene() { return scene; }
  };

  readScroll();
  storyT = storyTarget;
  evaluate(storyT);

  if (!captureMode) {
    frame();
    setTimeout(function () {
      var l = document.getElementById('loader');
      if (l) l.classList.add('done');
    }, 320);
  } else {
    document.getElementById('loader').classList.add('done');
    window.__hero.renderAt(0, 0);
  }
})();
