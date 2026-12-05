/*!
 * Beijian Bridge Showcase — Main Orchestrator
 * Coordinates:
 *   - WebGLRenderer + Real-Time Planar Reflection Pass (mirrored camera + water clip plane)
 *   - Multi-Pass HDR Bloom, ACES Filmic & Artistic Ink/Blueprint Post-Processor
 *   - 6 Curated Cinematic Camera Flights + Smooth Damped OrbitControls + Gentle Drift
 *   - Architectural Deconstruction (Exploded View, Assembly Choreography, Arch X-Ray, Force Flow)
 *   - 3D Projected Architectural Hotspots + Editorial Detail Cards
 */
(function () {
  'use strict';

  var THREE = window.THREE;
  if (!THREE) {
    document.getElementById('loader').innerHTML = '<div class="loader-title">加载失败</div><div class="loader-sub">未找到 Three.js 引擎</div>';
    return;
  }

  /* ==================== 1. Renderer & Scene Setup ==================== */
  var container = document.getElementById('canvas-wrap');
  var renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  });
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();

  var camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.35, 900);
  camera.position.set(22, 11.2, 54);

  var controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.target.set(-1.5, 10.6, 0);
  controls.minDistance = 4.5;
  controls.maxDistance = 128;
  controls.maxPolarAngle = Math.PI * 0.488; // Never dip underneath water plane
  controls.minPolarAngle = 0.14;
  controls.update();

  /* ==================== 2. Planar Water Reflection Target ==================== */
  var reflScale = 0.5;
  var hasReflHalfFloat = (renderer.capabilities && renderer.capabilities.isWebGL2)
    ? !!renderer.extensions.get('EXT_color_buffer_float')
    : !!renderer.extensions.get('EXT_color_buffer_half_float');
  var reflRT = new THREE.WebGLRenderTarget(
    Math.max(2, Math.floor(window.innerWidth * dpr * reflScale)),
    Math.max(2, Math.floor(window.innerHeight * dpr * reflScale)),
    {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: hasReflHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthBuffer: true,
      stencilBuffer: false
    }
  );
  var reflCamera = camera.clone();
  var waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.08); // Keep everything above water y > -0.08

  /* ==================== 3. Build Multi-Pass HDR Post-Processor ==================== */
  var post = new window.ShowcasePostProcess(
    THREE,
    renderer,
    window.innerWidth * dpr,
    window.innerHeight * dpr
  );

  /* ==================== 4. Build Bridge, Landscape & Living Atmosphere ==================== */
  var mats = window.ShowcaseMaterials.buildBridgePalette(THREE);
  var bridge = window.ShowcaseBridge.build(THREE, mats);
  scene.add(bridge.group);

  var env = window.ShowcaseEnvironment.build(THREE, mats, reflRT.texture);
  scene.add(env.group);

  var atmo = window.ShowcaseAtmosphere.build(THREE, scene, renderer, env, bridge, post);
  var audio = new window.ShowcaseAudio();

  /* ==================== 5. Six Curated Cinematic Camera Presets ==================== */
  var CAMERAS = {
    hero: {
      name: '全桥暮色',
      pos: [21.5, 10.8, 53.5],
      target: [-1.0, 10.4, 0.0],
      fov: 40
    },
    arch: {
      name: '仰观编拱',
      pos: [10.5, 3.2, 16.5],
      target: [0.0, 9.4, -0.5],
      fov: 46
    },
    corridor: {
      name: '穿廊漫步',
      pos: [16.5, 12.6, 0.0],
      target: [-6.0, 12.6, 0.2],
      fov: 48
    },
    pavilion: {
      name: '飞檐重阁',
      pos: [11.8, 17.5, 19.5],
      target: [0.0, 14.8, 0.0],
      fov: 38
    },
    dingbu: {
      name: '碇步溪影',
      pos: [-12.5, 2.3, 30.8],
      target: [1.5, 8.8, 1.5],
      fov: 44
    },
    aerial: {
      name: '俯瞰双溪',
      pos: [40.0, 36.0, 48.0],
      target: [0.0, 8.5, 2.0],
      fov: 42
    }
  };

  var camFlight = {
    active: false,
    startTime: 0,
    duration: 1.55,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
    fromFov: 40,
    toFov: 40
  };

  function flyTo(posArr, targetArr, fov, duration) {
    camFlight.active = true;
    camFlight.startTime = performance.now() * 0.001;
    camFlight.duration = duration || 1.5;
    camFlight.fromPos.copy(camera.position);
    camFlight.toPos.set(posArr[0], posArr[1], posArr[2]);
    camFlight.fromTarget.copy(controls.target);
    camFlight.toTarget.set(targetArr[0], targetArr[1], targetArr[2]);
    camFlight.fromFov = camera.fov;
    camFlight.toFov = fov || 40;
  }

  function selectCameraPreset(key) {
    var preset = CAMERAS[key];
    if (!preset) return;
    flyTo(preset.pos, preset.target, preset.fov, 1.55);
    document.getElementById('cam-caption').textContent = preset.name;
    var btns = document.querySelectorAll('#cam-strip .cam-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-cam') === key);
    }
  }

  /* ==================== 6. Interactive 3D Architectural Hotspots ==================== */
  var HOTSPOTS = [
    {
      id: 'san',
      label: '三节苗主拱',
      tag: '第一编拱系统 · 承跨',
      pos: [-3.5, 10.6, 2.2],
      camPos: [7.5, 4.4, 15.8],
      camTarget: [-2.0, 9.6, 0.0],
      body: '四排三段式粗杉木纵梁自两岸牛头斜撑而起，在拱顶平接成折边主拱，单跨凌空二十九米。廊屋自重下压，节点反而愈压愈紧。',
      stat: '主跨 29.00m · 矢高 4.90m · 矢跨比 1:5.9',
      autoXray: true
    },
    {
      id: 'wu',
      label: '五节苗交织',
      tag: '第二编拱系统 · 别压',
      pos: [7.2, 9.7, 2.7],
      camPos: [13.2, 5.2, 13.5],
      camTarget: [6.8, 9.3, 0.0],
      body: '五排五节苗与三节苗纵横交错穿插：外段骑压斜苗、中段自下托住平苗，配合横串节点木与竖向木销锁死，无需一颗铁钉即可化机构为稳固结构。',
      stat: '3+5 双系交织 · 6 道横串节点木 · 剪刀苗抗风',
      autoXray: true
    },
    {
      id: 'niutou',
      label: '牛头与块石桥台',
      tag: '落岸受力基座',
      pos: [-14.5, 5.9, 3.6],
      camPos: [-6.5, 4.8, 17.5],
      camTarget: [-14.2, 6.2, 0.5],
      body: '两岸深砌干垒块石桥台之上横卧巨型「牛头」枕木，全桥双系编拱之水平推力与竖向荷载皆咬合归并于此，四根将军柱自牛头直通桥面。',
      stat: '拱脚起拱 ±14.50m · 4 根将军柱直落牛头',
      autoXray: false
    },
    {
      id: 'pavilion',
      label: '重檐歇山楼阁',
      tag: '中央四间 · 飞檐重阁',
      pos: [0.0, 17.8, 2.2],
      camPos: [11.2, 17.8, 18.8],
      camTarget: [0.0, 15.0, 0.0],
      body: '正中四间正压三节苗平顶段，起二层重檐歇山楼阁：腰檐反宇飞翘，上檐正脊饰双龙鸱吻与鎏金宝顶，与四角桥头屋构成「一峰四坡」天际线。',
      stat: '通高 18.6m · 桥面距水面 11.22m · 举折飞檐',
      autoXray: false
    },
    {
      id: 'corridor',
      label: '四柱九檩廊屋',
      tag: '20 间 · 84 廊柱 · 神龛',
      pos: [4.8, 12.8, 2.5],
      camPos: [15.0, 12.6, 0.0],
      camTarget: [-3.0, 12.5, 0.4],
      body: '二十开间穿斗式木构廊屋，每榀四柱九檩、柱脚设八角青石磉墩；边廊通设朱漆美人靠坐凳，中设陈靖姑神龛与金字匾额，既避风雨又增压载稳拱。',
      stat: '廊屋净长 47.40m · 21 榀 × 4 柱 = 84 廊柱',
      autoXray: false
    },
    {
      id: 'dingbu',
      label: '碇步琴桥与古樟',
      tag: '泰顺泗溪山水人文',
      pos: [-5.5, 0.8, 19.8],
      camPos: [-13.5, 2.8, 31.0],
      camTarget: [0.5, 7.6, 4.0],
      body: '下游溪面横卧二十七齿高低相间的花岗岩碇步桥，宛如溪上黑白琴键；桥头双株千年古樟与红枫掩映朱廊青瓦，共绘「世界最美廊桥」画卷。',
      stat: '东首石阶 16 级 · 西首石阶 26 级 · 双溪合流',
      autoXray: false
    }
  ];

  var hotspotsLayer = document.getElementById('hotspots-layer');
  var hotspotsEnabled = true;
  var hotspotEls = [];

  HOTSPOTS.forEach(function (hs) {
    var el = document.createElement('div');
    el.className = 'hotspot-pin';
    el.innerHTML = '<span class="hotspot-dot"></span><span class="hotspot-tag">' + hs.label + '</span>';
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      dismissIntro();
      autoDrift = false;
      document.getElementById('drift-btn').classList.remove('active');
      flyTo(hs.camPos, hs.camTarget, 42, 1.45);
      if (hs.autoXray) setXray(true);
      openInfoCard(hs);
    });
    hotspotsLayer.appendChild(el);
    hotspotEls.push({ data: hs, el: el, vec: new THREE.Vector3(hs.pos[0], hs.pos[1], hs.pos[2]) });
  });

  var infoCard = document.getElementById('info-card');
  function openInfoCard(hs) {
    document.getElementById('info-tag').textContent = hs.tag;
    document.getElementById('info-title').textContent = hs.label;
    document.getElementById('info-body').textContent = hs.body;
    document.getElementById('info-stat').textContent = hs.stat;
    infoCard.classList.add('open');
  }
  document.getElementById('info-close').addEventListener('click', function () {
    infoCard.classList.remove('open');
  });

  /* ==================== 7. UI Bindings & Interactive Modes ==================== */
  var introVeil = document.getElementById('intro-veil');
  var introActive = true;
  var autoDrift = false;

  function dismissIntro() {
    if (!introActive) return;
    introActive = false;
    introVeil.classList.add('dismissed');
  }

  document.getElementById('enter-btn').addEventListener('click', dismissIntro);
  document.getElementById('enter-build-btn').addEventListener('click', function () {
    dismissIntro();
    startBuildPlayback(true);
  });

  // Dismiss intro smoothly on pointer interaction with canvas
  renderer.domElement.addEventListener('pointerdown', function () {
    camFlight.active = false;
    if (autoDrift) {
      autoDrift = false;
      document.getElementById('drift-btn').classList.remove('active');
    }
    dismissIntro();
  });

  // Mood preset buttons
  var moodBtns = document.querySelectorAll('#mood-group .pill-btn');
  for (var mi = 0; mi < moodBtns.length; mi++) {
    moodBtns[mi].addEventListener('click', function () {
      var m = this.getAttribute('data-mood');
      atmo.setMood(m);
      for (var j = 0; j < moodBtns.length; j++) {
        moodBtns[j].classList.toggle('active', moodBtns[j] === this);
      }
    });
  }

  // Artistic render mode buttons (实景 / 青绿丹青 / 营造蓝图)
  var artBtns = document.querySelectorAll('#art-group .pill-btn');
  for (var ai = 0; ai < artBtns.length; ai++) {
    artBtns[ai].addEventListener('click', function () {
      post.artMode = parseInt(this.getAttribute('data-art'), 10) || 0;
      for (var j = 0; j < artBtns.length; j++) {
        artBtns[j].classList.toggle('active', artBtns[j] === this);
      }
    });
  }

  // Camera tour buttons
  var camBtns = document.querySelectorAll('#cam-strip .cam-btn');
  for (var ci = 0; ci < camBtns.length; ci++) {
    camBtns[ci].addEventListener('click', function () {
      autoDrift = false;
      document.getElementById('drift-btn').classList.remove('active');
      selectCameraPreset(this.getAttribute('data-cam'));
    });
  }

  // X-Ray & Force-Flow toggles
  var xrayBtn = document.getElementById('xray-btn');
  var forceBtn = document.getElementById('force-btn');
  function setXray(on) {
    bridge.state.xray = on ? 1 : 0;
    xrayBtn.classList.toggle('active', on);
  }
  xrayBtn.addEventListener('click', function () {
    setXray(bridge.state.xray < 0.5);
  });
  forceBtn.addEventListener('click', function () {
    var on = bridge.state.forceFlow < 0.5;
    bridge.state.forceFlow = on ? 1 : 0;
    forceBtn.classList.toggle('active', on);
  });

  // Auto-orbit drift toggle
  var driftBtn = document.getElementById('drift-btn');
  driftBtn.addEventListener('click', function () {
    autoDrift = !autoDrift;
    camFlight.active = false;
    driftBtn.classList.toggle('active', autoDrift);
  });

  // Exploded View Slider (悬浮解构)
  var explodeSlider = document.getElementById('explode-slider');
  var explodeVal = document.getElementById('explode-val');
  explodeSlider.addEventListener('input', function () {
    var v = parseInt(this.value, 10);
    bridge.state.explode = v / 100;
    explodeVal.textContent = v + '%';
  });

  // Assembly Choreography Scrubber & Playback (营造演进)
  var buildSlider = document.getElementById('build-slider');
  var buildVal = document.getElementById('build-val');
  var buildPlayBtn = document.getElementById('build-play-btn');
  var buildStageLabel = document.getElementById('build-stage-label');
  var buildPlaying = false;
  var buildProgress = 1.0;

  var BUILD_STAGES = [
    [0.00, '蓄势待发'],
    [0.10, '干砌块石桥台'],
    [0.20, '横卧两岸牛头'],
    [0.34, '起架三节苗主拱'],
    [0.46, '穿织五节苗副拱'],
    [0.56, '横串木销 · 剪刀锁拱'],
    [0.66, '铺设拱背桥面'],
    [0.78, '立八十四柱九檩廊屋'],
    [0.88, '盖反宇青瓦大顶'],
    [0.95, '起重檐楼阁与四角桥头屋'],
    [0.99, '悬红灯笼 · 全桥落成']
  ];

  function updateBuildUI(p) {
    buildProgress = Math.max(0, Math.min(1, p));
    bridge.state.build = buildProgress;
    var pct = Math.round(buildProgress * 100);
    buildSlider.value = pct;
    buildVal.textContent = pct + '%';
    var stage = BUILD_STAGES[0][1];
    for (var i = 0; i < BUILD_STAGES.length; i++) {
      if (buildProgress >= BUILD_STAGES[i][0]) stage = BUILD_STAGES[i][1];
    }
    buildStageLabel.textContent = stage;
  }

  function startBuildPlayback(fromZero) {
    if (fromZero || buildProgress >= 0.99) updateBuildUI(0.0);
    buildPlaying = true;
    buildPlayBtn.textContent = '❚❚';
  }

  buildPlayBtn.addEventListener('click', function () {
    if (buildPlaying) {
      buildPlaying = false;
      buildPlayBtn.textContent = '▶';
    } else {
      startBuildPlayback(buildProgress >= 0.99);
    }
  });

  buildSlider.addEventListener('input', function () {
    buildPlaying = false;
    buildPlayBtn.textContent = '▶';
    updateBuildUI(parseInt(this.value, 10) / 100);
  });

  // Hotspots, Audio & Clean Cinema UI toggles
  var hsBtn = document.getElementById('hotspot-toggle');
  hsBtn.addEventListener('click', function () {
    hotspotsEnabled = !hotspotsEnabled;
    hsBtn.classList.toggle('active', hotspotsEnabled);
    hotspotsLayer.style.display = hotspotsEnabled ? '' : 'none';
  });

  var audioBtn = document.getElementById('audio-toggle');
  audioBtn.addEventListener('click', function () {
    var on = audio.toggle();
    audioBtn.textContent = on ? '溪声 · 开' : '溪声 · 关';
    audioBtn.classList.toggle('active', on);
  });

  function toggleCleanUI() {
    document.body.classList.toggle('ui-hidden');
  }
  document.getElementById('hide-ui-btn').addEventListener('click', toggleCleanUI);
  document.getElementById('restore-hud').addEventListener('click', toggleCleanUI);

  var galleryOpenBtn = document.getElementById('showcase-gallery-btn');
  if (galleryOpenBtn) {
    galleryOpenBtn.addEventListener('click', function () {
      if (window.JointGallery) {
        dismissIntro();
        window.JointGallery.open(0);
      }
    });
  }

  window.addEventListener('keydown', function (e) {
    if (e.key === 'h' || e.key === 'H') toggleCleanUI();
    if (e.key === 'Escape') infoCard.classList.remove('open');
  });

  /* ==================== 8. URL Query Params for Quick Inspection / Demo ==================== */
  var params = new URLSearchParams(window.location.search);
  if (params.get('mood') && atmo.presets[params.get('mood')]) {
    atmo.setMood(params.get('mood'));
    for (var qm = 0; qm < moodBtns.length; qm++) {
      moodBtns[qm].classList.toggle('active', moodBtns[qm].getAttribute('data-mood') === params.get('mood'));
    }
  }
  if (params.get('art')) {
    var artIdx = parseInt(params.get('art'), 10) || 0;
    post.artMode = artIdx;
    for (var qa = 0; qa < artBtns.length; qa++) {
      artBtns[qa].classList.toggle('active', parseInt(artBtns[qa].getAttribute('data-art'), 10) === artIdx);
    }
  }
  if (params.get('cam') && CAMERAS[params.get('cam')]) {
    var cp = CAMERAS[params.get('cam')];
    camera.position.set(cp.pos[0], cp.pos[1], cp.pos[2]);
    controls.target.set(cp.target[0], cp.target[1], cp.target[2]);
    camera.fov = cp.fov;
    camera.updateProjectionMatrix();
    controls.update();
    document.getElementById('cam-caption').textContent = cp.name;
    for (var qc = 0; qc < camBtns.length; qc++) {
      camBtns[qc].classList.toggle('active', camBtns[qc].getAttribute('data-cam') === params.get('cam'));
    }
  }
  if (params.get('explode')) {
    var exP = Math.max(0, Math.min(100, parseInt(params.get('explode'), 10) || 0));
    explodeSlider.value = exP;
    explodeVal.textContent = exP + '%';
    bridge.state.explode = exP / 100;
  }
  if (params.get('xray') === '1') setXray(true);
  if (params.get('force') === '1') {
    bridge.state.forceFlow = 1;
    forceBtn.classList.add('active');
  }
  if (params.get('intro') === '0' || params.get('clean') === '1') dismissIntro();
  if (params.get('clean') === '1') {
    document.body.classList.add('ui-hidden', 'capture-clean');
    hotspotsEnabled = false;
    hotspotsLayer.style.display = 'none';
  }
  if (params.get('hotspot')) {
    var hsId = params.get('hotspot');
    for (var hi = 0; hi < HOTSPOTS.length; hi++) {
      if (HOTSPOTS[hi].id === hsId) {
        var hsTarget = HOTSPOTS[hi];
        dismissIntro();
        camera.position.set(hsTarget.camPos[0], hsTarget.camPos[1], hsTarget.camPos[2]);
        controls.target.set(hsTarget.camTarget[0], hsTarget.camTarget[1], hsTarget.camTarget[2]);
        camera.fov = 42;
        camera.updateProjectionMatrix();
        controls.update();
        if (hsTarget.autoXray) setXray(true);
        openInfoCard(hsTarget);
        break;
      }
    }
  }

  /* ==================== 9. Resize Handling ==================== */
  window.addEventListener('resize', function () {
    var w = window.innerWidth;
    var h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    post.setSize(w * dpr, h * dpr);
    reflRT.setSize(Math.max(2, Math.floor(w * dpr * reflScale)), Math.max(2, Math.floor(h * dpr * reflScale)));
  });

  /* ==================== 10. Main Render Loop ==================== */
  var clock = new THREE.Clock();
  var projVec = new THREE.Vector3();

  function renderPlanarReflection() {
    // Mirror main camera vertically across water plane y = 0
    reflCamera.position.set(camera.position.x, -camera.position.y, camera.position.z);
    reflCamera.up.set(0, 1, 0);
    reflCamera.lookAt(controls.target.x, -controls.target.y, controls.target.z);
    reflCamera.fov = camera.fov;
    reflCamera.aspect = camera.aspect;
    reflCamera.near = camera.near;
    reflCamera.far = camera.far;
    reflCamera.updateProjectionMatrix();
    reflCamera.updateMatrixWorld(true);

    // Hide water itself & god rays during reflection pass, clip underwater terrain
    var prevWaterVis = env.waterMesh.visible;
    var prevRayVis = atmo.godRayGroup.visible;
    env.waterMesh.visible = false;
    atmo.godRayGroup.visible = false;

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
    env.waterMesh.visible = prevWaterVis;
    atmo.godRayGroup.visible = prevRayVis;
  }

  function updateHotspots() {
    if (!hotspotsEnabled || introActive || document.body.classList.contains('ui-hidden')) {
      for (var k = 0; k < hotspotEls.length; k++) hotspotEls[k].el.style.opacity = '0';
      return;
    }
    var w = window.innerWidth, h = window.innerHeight;
    for (var i = 0; i < hotspotEls.length; i++) {
      var item = hotspotEls[i];
      projVec.copy(item.vec).project(camera);
      var visible = projVec.z > -1 && projVec.z < 1 &&
        projVec.x > -0.94 && projVec.x < 0.94 &&
        projVec.y > -0.82 && projVec.y < 0.84;
      if (!visible) {
        item.el.style.opacity = '0';
        item.el.style.pointerEvents = 'none';
      } else {
        var sx = (projVec.x * 0.5 + 0.5) * w;
        var sy = (-projVec.y * 0.5 + 0.5) * h;
        item.el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-50%)';
        item.el.style.opacity = '1';
        item.el.style.pointerEvents = 'auto';
      }
    }
  }

  function animate() {
    requestAnimationFrame(animate);

    var dt = Math.min(clock.getDelta(), 0.05);
    var elapsed = clock.elapsedTime;

    // Gentle poetic orbit sway while opening hero title is active or auto-drift is enabled
    if (introActive || autoDrift) {
      var angle = dt * (introActive ? 0.055 : 0.095);
      var offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      camera.position.copy(controls.target).add(offset);
    }

    // Smooth camera flight interpolation (cubic ease-in-out)
    if (camFlight.active) {
      var t = (performance.now() * 0.001 - camFlight.startTime) / camFlight.duration;
      if (t >= 1) {
        camera.position.copy(camFlight.toPos);
        controls.target.copy(camFlight.toTarget);
        camera.fov = camFlight.toFov;
        camera.updateProjectionMatrix();
        camFlight.active = false;
      } else {
        var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        camera.position.lerpVectors(camFlight.fromPos, camFlight.toPos, e);
        controls.target.lerpVectors(camFlight.fromTarget, camFlight.toTarget, e);
        camera.fov = camFlight.fromFov + (camFlight.toFov - camFlight.fromFov) * e;
        camera.updateProjectionMatrix();
      }
    }

    // Assembly choreography playback
    if (buildPlaying) {
      var nextP = buildProgress + dt * 0.115;
      if (nextP >= 1.0) {
        updateBuildUI(1.0);
        buildPlaying = false;
        buildPlayBtn.textContent = '▶';
      } else {
        updateBuildUI(nextP);
      }
    }

    controls.update();

    // Update animated bridge strata, lanterns, shaders, sky, mist, leaves, fireflies
    bridge.update(elapsed, dt);
    atmo.update(elapsed, dt);

    // Keep sky dome centered on camera
    env.skyMesh.position.copy(camera.position);

    // Pass 1: Real-time planar water reflection
    renderPlanarReflection();

    // Pass 2: Full HDR Scene + Multi-Pass Bloom + ACES Filmic / Ink / Blueprint Composite
    post.render(scene, camera, elapsed);

    // Update projected 3D hotspot pins
    updateHotspots();
  }

  // Expose debug API for inspection & camera checks
  window.__showcase = {
    scene: scene,
    camera: camera,
    controls: controls,
    bridge: bridge,
    atmo: atmo,
    post: post,
    selectCamera: selectCameraPreset,
    setMood: function (m) { atmo.setMood(m); },
    setArt: function (a) { post.artMode = a; },
    setExplode: function (v) { bridge.state.explode = v; explodeSlider.value = Math.round(v * 100); explodeVal.textContent = Math.round(v * 100) + '%'; },
    setXray: setXray,
    dismissIntro: dismissIntro
  };

  // Dismiss loader cleanly after first frame renders
  animate();
  setTimeout(function () {
    document.getElementById('loader').classList.add('done');
  }, 260);
})();
