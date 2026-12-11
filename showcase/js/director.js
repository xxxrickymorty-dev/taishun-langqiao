/*!
 * Beijian Bridge 60-Second Cinematic Director Engine (director.js)
 * Deterministic frame-by-frame timeline controller for 1920x1080 30fps film rendering
 * AND live browser cinema playback.
 */
(function () {
  'use strict';

  var THREE = window.THREE;
  var params = new URLSearchParams(window.location.search);
  var captureMode = params.get('capture') === '1';
  if (captureMode) document.body.classList.add('capture-mode');

  /* ==================== 1. WebGL Setup (1920x1080 HDR) ==================== */
  var container = document.getElementById('canvas-wrap');
  var renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  });
  var dpr = captureMode ? 1 : Math.min(window.devicePixelRatio || 1, 2);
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

  // Planar water reflection render target
  var reflScale = captureMode ? 0.65 : 0.5;
  var hasHalfFloat = (renderer.capabilities && renderer.capabilities.isWebGL2)
    ? !!renderer.extensions.get('EXT_color_buffer_float')
    : !!renderer.extensions.get('EXT_color_buffer_half_float');
  var reflRT = new THREE.WebGLRenderTarget(
    Math.max(2, Math.floor(window.innerWidth * dpr * reflScale)),
    Math.max(2, Math.floor(window.innerHeight * dpr * reflScale)),
    {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: hasHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthBuffer: true,
      stencilBuffer: false
    }
  );
  var reflCamera = camera.clone();
  var waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.08);

  var post = new window.ShowcasePostProcess(THREE, renderer, window.innerWidth * dpr, window.innerHeight * dpr);
  var mats = window.ShowcaseMaterials.buildBridgePalette(THREE);
  var bridge = window.ShowcaseBridge.build(THREE, mats);
  scene.add(bridge.group);

  var env = window.ShowcaseEnvironment.build(THREE, mats, reflRT.texture);
  scene.add(env.group);

  var atmo = window.ShowcaseAtmosphere.build(THREE, scene, renderer, env, bridge, post);
  var musicParticles = window.ShowcaseMusicParticles.build(THREE, scene);
  var audio = (!captureMode && window.ShowcaseAudio) ? new window.ShowcaseAudio() : null;
  if (audio) {
    audio.onNote(function (ev) {
      var tNow = lastTime > 0 ? lastTime : 0;
      var sPos = null;
      if ((ev.source === 'canon_bass' || ev.source === 'canon_voice') && ev.stoneIndex !== undefined) {
        sPos = env.triggerStoneNote(ev.stoneIndex, !!ev.isHigh, ev.velocity || 0.85, tNow, ev.voice);
      }
      musicParticles.triggerNoteEvent(ev, sPos);
      if (ev.source === 'canon_bass' && ev.worldPos) env.addWaterRipple(ev.worldPos.x, 0.0, tNow, 0.85);
    });
  }

  /* ==================== 2. Math & Interpolation Helpers ==================== */
  function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
  function smoothstep(a, b, x) {
    var t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  function easeInOutCubic(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpVec3(a, b, t, out) {
    out.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
    return out;
  }

  /* ==================== 3. 60-Second Six-Act Director Timeline ==================== */
  var TOTAL_DUR = 60.0;

  // Subtitles & timed beats (can be overridden by exact voiceover timings via __director.setSubtitles)
  var SUBTITLES = [
    { start: 1.2,  end: 9.2,  text: '浙南泰顺，双溪合流之处，一座跨越三百余载风雨的木拱廊桥凌空卧波' },
    { start: 10.0, end: 20.6, text: '全长 51.87 米 · 净跨 29 米 · 零铁钉 · 短木互咬凌空成虹' },
    { start: 21.8, end: 33.4, text: '三节苗承跨 · 五节苗别压 · 廊屋自重下压令节点愈压愈紧' },
    { start: 34.4, end: 44.4, text: '反宇飞檐 · 重檐歇山楼阁 · 四角桥头屋构筑一峰四坡天际线' },
    { start: 45.2, end: 52.6, text: '暮色四合 · 廊下红灯映波 · 千年古樟与碇步琴桥相伴至今' },
    { start: 53.2, end: 59.2, text: '以短木跨长川，化匠心为永恒 · 泰顺北涧桥' }
  ];

  // Camera shot list covering [0s .. 60s] with crisp, purposeful documentary cinema framing
  var SHOTS = [
    {
      // Act 1 (0.0 - 9.4s): Low emerald creek & Dingbu stepping stones rising to grand establishing sunset frame
      t0: 0.0, t1: 9.4,
      p0: [-15.5, 2.5, 34.0], p1: [17.5, 10.2, 48.5],
      l0: [1.5, 9.0, 0.0],    l1: [-0.5, 10.6, 0.0],
      fov0: 44, fov1: 40,
      mood: 'dusk', chapter: '序 · 双溪卧波'
    },
    {
      // Act 2 (9.4 - 21.2s): 0% -> 100% Choreographic Bridge Assembly in Misty Dawn -> Bright Jade Noon
      t0: 9.4, t1: 21.2,
      p0: [27.0, 15.2, 47.0], p1: [-20.0, 13.8, 46.5],
      l0: [0.0, 10.0, 0.0],   l1: [0.0, 10.6, 0.0],
      fov0: 40, fov1: 40,
      mood: 'dawn', chapter: '壹 · 编木营造'
    },
    {
      // Act 3A (21.2 - 26.2s): Dramatic low under-arch swoop revealing X-Ray + Luminous Force-Flow!
      t0: 21.2, t1: 26.2,
      p0: [12.0, 3.3, 18.0],  p1: [-10.0, 4.5, 17.5],
      l0: [0.0, 9.6, 0.0],    l1: [0.0, 9.6, 0.0],
      fov0: 46, fov1: 46,
      mood: 'noon', chapter: '贰 · 编拱力流'
    },
    {
      // Act 3B (26.2 - 34.0s): Rising 3/4 view for Exploded Architectural Strata + Blueprint flash!
      t0: 26.2, t1: 34.0,
      p0: [-19.0, 15.5, 48.0], p1: [20.0, 18.0, 50.0],
      l0: [0.0, 12.2, 0.0],    l1: [0.0, 13.0, 0.0],
      fov0: 43, fov1: 42,
      mood: 'noon', chapter: '贰 · 悬浮解构'
    },
    {
      // Act 4A (34.0 - 39.2s): Hero close-up sweeping around Flying Eaves Double-Eave Pavilion & Chiwen
      t0: 34.0, t1: 39.2,
      p0: [14.0, 17.8, 19.2], p1: [-11.5, 16.6, 18.5],
      l0: [0.0, 14.8, 0.0],   l1: [0.0, 14.6, 0.0],
      fov0: 38, fov1: 38,
      mood: 'dusk', chapter: '叁 · 飞檐重阁'
    },
    {
      // Act 4B (39.2 - 44.8s): Smooth intimate glide down the lantern-lit interior corridor gallery
      t0: 39.2, t1: 44.8,
      p0: [16.5, 12.6, 0.0],  p1: [-5.5, 12.65, -0.05],
      l0: [-10.0, 12.5, 0.2], l1: [-22.0, 12.4, 0.15],
      fov0: 48, fov1: 48,
      mood: 'dusk', chapter: '叁 · 穿廊听溪'
    },
    {
      // Act 5 (44.8 - 53.0s): Moonlit Lantern Night — glowing red lanterns reflected across creek + fireflies
      t0: 44.8, t1: 53.0,
      p0: [-14.5, 2.9, 30.5], p1: [20.5, 9.8, 46.0],
      l0: [1.0, 8.8, 0.5],    l1: [0.0, 10.2, 0.0],
      fov0: 43, fov1: 40,
      mood: 'night', chapter: '肆 · 廊桥夜灯'
    },
    {
      // Act 6 (53.0 - 60.0s): Majestic Aerial Pullback transforming into Song Dynasty Qinglv Ink-Wash!
      t0: 53.0, t1: 60.0,
      p0: [21.5, 12.5, 48.0], p1: [35.0, 27.5, 68.0],
      l0: [0.0, 10.2, 0.0],   l1: [0.0, 9.2, 1.0],
      fov0: 40, fov1: 41,
      mood: 'dawn', chapter: '尾 · 丹青永恒'
    }
  ];

  /* DOM refs */
  var elTopBrand = document.getElementById('top-brand');
  var elTopChapter = document.getElementById('top-chapter');
  var elSubtitle = document.getElementById('subtitle');
  var elTitleCard = document.getElementById('title-card');
  var elTcKicker = document.getElementById('tc-kicker');
  var elTcMain = document.getElementById('tc-main');
  var elTcSeal = document.getElementById('tc-seal');
  var elTcSub = document.getElementById('tc-sub');
  var elCallout = document.getElementById('callout');
  var elCoKicker = document.getElementById('co-kicker');
  var elCoTitle = document.getElementById('co-title');
  var elCoStats = document.getElementById('co-stats');
  var elFade = document.getElementById('fade-veil');
  var elLiveTime = document.getElementById('live-time');

  var curTarget = new THREE.Vector3();
  var lastTime = -1;
  var lastMood = '';
  var activeMood = 'dusk';

  function renderPlanarReflection() {
    reflCamera.position.set(camera.position.x, -camera.position.y, camera.position.z);
    reflCamera.up.set(0, 1, 0);
    reflCamera.lookAt(curTarget.x, -curTarget.y, curTarget.z);
    reflCamera.fov = camera.fov;
    reflCamera.aspect = camera.aspect;
    reflCamera.near = camera.near;
    reflCamera.far = camera.far;
    reflCamera.updateProjectionMatrix();
    reflCamera.updateMatrixWorld(true);

    var prevWaterVis = env.waterMesh.visible;
    var prevRayVis = atmo.godRayGroup.visible;
    env.waterMesh.visible = false;
    atmo.godRayGroup.visible = false;
    var cullList = bridge.reflectionCullObjs || [];
    for (var ci = 0; ci < cullList.length; ci++) cullList[ci].visible = false;

    var prevTone = renderer.toneMapping;
    var prevEnc = renderer.outputEncoding;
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
    for (var ci2 = 0; ci2 < cullList.length; ci2++) cullList[ci2].visible = true;
    env.waterMesh.visible = prevWaterVis;
    atmo.godRayGroup.visible = prevRayVis;
  }

  function evaluateTimeline(t) {
    t = Math.max(0, Math.min(TOTAL_DUR, t));

    // Find active camera shot
    var shot = SHOTS[SHOTS.length - 1];
    for (var i = 0; i < SHOTS.length; i++) {
      if (t >= SHOTS[i].t0 && t <= SHOTS[i].t1) { shot = SHOTS[i]; break; }
    }
    var localT = easeInOutCubic((t - shot.t0) / Math.max(0.001, shot.t1 - shot.t0));
    lerpVec3(shot.p0, shot.p1, localT, camera.position);
    lerpVec3(shot.l0, shot.l1, localT, curTarget);
    camera.fov = lerp(shot.fov0, shot.fov1, localT);
    camera.lookAt(curTarget);
    camera.updateProjectionMatrix();

    // Dynamic Mood progression (cached to avoid redundant per-frame env updates)
    var mood = shot.mood;
    if (t >= 15.5 && t < 21.2) mood = 'noon';
    if (t >= 53.0 && t < 55.2) mood = 'dusk';
    activeMood = mood;
    if (mood !== lastMood) {
      lastMood = mood;
      atmo.setMood(mood);
    }

    // Bridge Construction Choreography (Act 2: 9.6s -> 20.4s)
    if (t >= 9.4 && t < 21.2) {
      bridge.state.build = smoothstep(9.6, 20.4, t);
    } else {
      bridge.state.build = 1.0;
    }

    // Arch X-Ray & Luminous Force-Flow (Act 3: 21.6s -> 33.4s)
    if (t >= 21.4 && t < 33.6) {
      bridge.state.xray = (t < 26.8) ? 1.0 : 0.0;
      bridge.state.forceFlow = 1.0;
    } else {
      bridge.state.xray = 0.0;
      bridge.state.forceFlow = 0.0;
    }

    // Exploded Architectural Strata (Act 3B: 26.6s -> 33.5s)
    if (t >= 26.4 && t < 33.6) {
      var up = smoothstep(26.5, 29.2, t);
      var down = 1.0 - smoothstep(31.5, 33.5, t);
      bridge.state.explode = Math.min(up, down) * 0.58;
    } else {
      bridge.state.explode = 0.0;
    }

    // Artistic Shader Modes: Blueprint during exploded climax (29.5 - 32.1s), Ink-Wash during poetic finale (55.2 - 60.0s)
    if (t >= 29.5 && t < 32.1) {
      post.artMode = 2; // 营造蓝图
    } else if (t >= 55.2) {
      post.artMode = 1; // 青绿丹青
    } else {
      post.artMode = 0; // 写实光影
    }

    // Top bar brand & chapter labels
    var barAlpha = smoothstep(4.2, 5.2, t) * (1.0 - smoothstep(56.0, 57.2, t));
    elTopBrand.style.opacity = barAlpha.toFixed(3);
    elTopChapter.style.opacity = barAlpha.toFixed(3);
    elTopChapter.textContent = shot.chapter;

    // Opening Title Card (0.8s - 5.2s) & Closing Title Card (55.6s - 59.6s)
    if (t < 6.0) {
      var openOp = smoothstep(0.6, 1.8, t) * (1.0 - smoothstep(4.2, 5.3, t));
      elTitleCard.style.opacity = openOp.toFixed(3);
      elTcKicker.textContent = 'TAISHUN · SIXI · 3D ARCHITECTURAL CINEMA';
      elTcMain.textContent = '北涧桥';
      elTcSeal.textContent = '虹飞百尺';
      elTcSub.textContent = '清康熙十三年 · 无钉无铆 · 编木为虹';
    } else if (t >= 55.2) {
      var closeOp = smoothstep(55.6, 56.8, t) * (1.0 - smoothstep(59.0, 59.8, t));
      elTitleCard.style.opacity = closeOp.toFixed(3);
      elTcKicker.textContent = '以短木跨长川 · 化匠心为永恒';
      elTcMain.textContent = '北涧桥';
      elTcSeal.textContent = '东方奇迹';
      elTcSub.textContent = '浙江泰顺 · 泗溪编木拱廊桥';
    } else {
      elTitleCard.style.opacity = '0';
    }

    // Editorial Architectural Callout Cards for technical acts
    var coOp = 0;
    if (t >= 10.4 && t < 20.4) {
      coOp = smoothstep(10.4, 11.2, t) * (1.0 - smoothstep(19.6, 20.4, t));
      elCoKicker.textContent = '01 · 营造演进';
      var bPct = Math.round(bridge.state.build * 100);
      elCoTitle.textContent = bPct < 35 ? '干砌桥台 · 起架三节苗'
        : (bPct < 60 ? '穿织五节苗 · 木销锁拱'
        : (bPct < 85 ? '八十四柱九檩穿斗廊屋' : '反宇飞檐 · 重檐楼阁落成'));
      elCoStats.innerHTML = '<span><b>51.87</b>米全长</span><span><b>29.0</b>米净跨</span><span><b>0</b>颗铁钉</span>';
    } else if (t >= 22.0 && t < 33.4) {
      coOp = smoothstep(22.0, 22.8, t) * (1.0 - smoothstep(32.6, 33.4, t));
      elCoKicker.textContent = t >= 29.5 && t < 32.1 ? '02 · 营造蓝图' : '02 · 编拱解构';
      elCoTitle.textContent = t < 26.8 ? '三节苗 × 五节苗交织力流' : '建筑层级悬浮解构';
      elCoStats.innerHTML = '<span><b>3+5</b>排双系编拱</span><span><b>6</b>道横串木销</span><span><b>84</b>廊柱承压</span>';
    } else if (t >= 34.8 && t < 44.0) {
      coOp = smoothstep(34.8, 35.6, t) * (1.0 - smoothstep(43.2, 44.0, t));
      elCoKicker.textContent = '03 · 廊屋美学';
      elCoTitle.textContent = t < 39.2 ? '重檐歇山 · 一峰四坡' : '二十开间 · 穿廊神龛';
      elCoStats.innerHTML = '<span><b>11.22</b>米距水</span><span><b>16/26</b>级石阶</span><span><b>4</b>幢桥头屋</span>';
    } else if (t >= 45.6 && t < 52.4) {
      coOp = smoothstep(45.6, 46.4, t) * (1.0 - smoothstep(51.6, 52.4, t));
      elCoKicker.textContent = '04 · 泗溪人文';
      elCoTitle.textContent = '红灯映波 · 碇步琴桥';
      elCoStats.innerHTML = '<span><b>27</b>齿琴桥</span><span><b>千年</b>古樟红枫</span>';
    }
    elCallout.style.opacity = coOp.toFixed(3);

    // Synchronized Subtitle text
    var subText = '';
    var subOp = 0;
    for (var s = 0; s < SUBTITLES.length; s++) {
      var item = SUBTITLES[s];
      if (t >= item.start - 0.15 && t <= item.end + 0.25) {
        subText = item.text;
        subOp = smoothstep(item.start - 0.15, item.start + 0.25, t) *
                (1.0 - smoothstep(item.end - 0.2, item.end + 0.25, t));
        break;
      }
    }
    elSubtitle.textContent = subText;
    elSubtitle.style.opacity = subOp.toFixed(3);

    // Cinema fades at start, major hard-cut seams, and closing fade-out
    var fadeIn = 1.0 - smoothstep(0.0, 0.85, t);
    var fadeOut = smoothstep(59.1, 60.0, t);
    // Gentle 0.35s cross-dip at major act cuts for theatrical pacing
    var cutDips = [9.4, 21.2, 34.0, 39.2, 44.8, 53.0];
    var cutDip = 0;
    for (var c = 0; c < cutDips.length; c++) {
      var d = Math.abs(t - cutDips[c]);
      if (d < 0.28) cutDip = Math.max(cutDip, (1.0 - d / 0.28) * 0.72);
    }
    elFade.style.opacity = Math.max(fadeIn, fadeOut, cutDip).toFixed(3);

    if (elLiveTime) {
      elLiveTime.textContent = t.toFixed(1).padStart(4, '0') + 's / 60.0s';
    }
  }

  function renderFrameAt(t) {
    var dt = (lastTime < 0 || t < lastTime) ? 0.033 : Math.min(0.1, Math.max(0.001, t - lastTime));
    lastTime = t;

    evaluateTimeline(t);

    var mf = (audio && audio.enabled) ? audio.getFrame(dt) : null;
    // Build deterministic musical frame when capturing offline or before live audio is enabled
    var frameForScene = mf;
    if (captureMode || !mf) {
      var beat = t * (68.0 / 60.0);
      var bIdx = Math.floor(beat / 2.0) % 8;
      var bPulse = Math.pow(Math.max(0, 1.0 - (beat % 2.0) / 2.0), 2.2);
      var cArr = [0, 0, 0, 0, 0, 0, 0, 0];
      cArr[bIdx] = bPulse;
      var impArr = [0, 0, 0, 0, 0, 0, 0, 0];
      if (bPulse > 0.88) impArr[bIdx] = 1.05;
      var nodes = window.ShowcaseMusicParticles.ARCH_NODES;
      frameForScene = {
        playing: t > 0.6 && t < 58.5,
        mode: 'canon',
        bass: 0.25 + bPulse * 0.72,
        mid: 0.28 + 0.36 * Math.abs(Math.sin(beat * 1.57)),
        high: 0.22 + 0.45 * Math.abs(Math.sin(beat * 3.14)),
        energy: 0.35 + bPulse * 0.45,
        climax: (t >= 44.8 && t <= 53.5) ? 0.92 : (t >= 21.2 && t < 34.0 ? 0.58 : 0.20),
        activeNodeIndex: bIdx,
        activeNodeX: nodes[bIdx][0],
        voiceLevels: [0.45 + bPulse * 0.55, t > 4 ? 0.7 : 0.15, t > 12 ? 0.75 : 0.1, t > 21 ? 0.82 : 0.08],
        chordEnergy: cArr,
        segImpulses: impArr
      };
    }

    if (captureMode && t === 0) {
      for (var w = 0; w < 24; w++) {
        bridge.update(t, 0.05, frameForScene);
        atmo.update(t, 0.05, frameForScene);
      }
    } else {
      bridge.update(t, dt, frameForScene);
      atmo.update(t, dt, frameForScene);
      atmo.faceSolarHalos(camera);
      env.updateDingbu(dt, frameForScene, t, true);
      env.updateFlora(dt, t, frameForScene, musicParticles.getWindFrontX(t), true);
    }
    if (captureMode || !mf) {
      musicParticles.updateDeterministic(t, post.artMode, activeMood, bridge.segLifts);
    } else {
      musicParticles.update(t, dt, mf, post.artMode, activeMood, bridge.segLifts);
    }

    env.skyMesh.position.copy(camera.position);
    renderPlanarReflection();
    post.render(scene, camera, t, musicParticles.group);
  }

  /* Expose deterministic API for Playwright Frame Capture */
  window.__director = {
    duration: TOTAL_DUR,
    renderFrame: renderFrameAt,
    setSubtitles: function (subs) {
      if (Array.isArray(subs) && subs.length) SUBTITLES = subs;
    }
  };

  /* Handle Resize */
  window.addEventListener('resize', function () {
    var w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    post.setSize(w * dpr, h * dpr);
    reflRT.setSize(Math.max(2, Math.floor(w * dpr * reflScale)), Math.max(2, Math.floor(h * dpr * reflScale)));
  });

  /* Live playback loop when opened directly in browser */
  if (!captureMode) {
    var startEpoch = performance.now();
    var liveMusicBtn = document.getElementById('live-music-btn');
    if (liveMusicBtn && audio) {
      liveMusicBtn.addEventListener('click', function () {
        var on = audio.toggle();
        liveMusicBtn.textContent = on ? '浙南配乐 · 开' : '浙南配乐 · 关';
      });
    }
    document.getElementById('live-replay').addEventListener('click', function () {
      startEpoch = performance.now();
      lastTime = -1;
      if (audio && audio.enabled) audio.restartCanon();
    });
    function liveLoop() {
      requestAnimationFrame(liveLoop);
      var elapsed = ((performance.now() - startEpoch) * 0.001) % TOTAL_DUR;
      renderFrameAt(elapsed);
    }
    liveLoop();
  } else {
    // Render initial frame 0 cleanly so page is immediately ready
    renderFrameAt(0.0);
  }
})();
