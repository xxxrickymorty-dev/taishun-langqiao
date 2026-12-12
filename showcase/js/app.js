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
  window.addEventListener('error', function (ev) {
    var ld = document.getElementById('loader');
    if (ld && !ld.classList.contains('done')) {
      var msg = (ev && ev.message) ? ev.message : '脚本初始化异常';
      ld.innerHTML = '<div class="loader-title">场景加载受阻</div><div class="loader-sub">' + msg + ' · 请按 Ctrl+Shift+R 强制刷新</div>';
    }
  });
  if (!THREE || !window.ShowcaseEnvironment || !window.ShowcaseBridge) {
    document.getElementById('loader').innerHTML = '<div class="loader-title">加载失败</div><div class="loader-sub">核心三维模块未就绪，请检查本地服务并按 Ctrl+Shift+R 刷新</div>';
    return;
  }

  /* ==================== 1. Renderer & Scene Setup ==================== */
  var container = document.getElementById('canvas-wrap');
  var renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  });
  var dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();

  var camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.35, 900);
  camera.position.set(18.5, 11.4, 58.0);

  var controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.target.set(0.0, 9.8, 4.0);
  controls.minDistance = 4.5;
  controls.maxDistance = 128;
  controls.maxPolarAngle = Math.PI * 0.488; // Never dip underneath water plane
  controls.minPolarAngle = 0.14;
  controls.update();

  /* ==================== 2. Planar Water Reflection Target ==================== */
  var reflScale = 0.32;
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
  var musicParticles = window.ShowcaseMusicParticles.build(THREE, scene);

  var actorFlashTimers = new Array(8);
  function flashActorBtn(idx) {
    if (!segTestBtns || !segTestBtns[idx]) return;
    var el = segTestBtns[idx];
    el.classList.add('flash');
    clearTimeout(actorFlashTimers[idx]);
    actorFlashTimers[idx] = setTimeout(function () { el.classList.remove('flash'); }, 260);
  }

  /* Dispatch any musical note/key (0..7) to the 8 living scenic actors of the current world! */
  var lastCosmosAwakenTime = -10;
  function dispatchScenicActor(actorIdx, strength, voiceId, ev) {
    var idx = Math.max(0, Math.min(7, actorIdx | 0));
    var isCosmos = atmo.getMood() === 'cosmos';

    if (isCosmos) {
      // In Cosmos mode, keep focus razor-sharp: only ONE celestial body awakens at a time!
      var nowS = clock.elapsedTime;
      if (ev && ev.source === 'canon_voice' && (nowS - lastCosmosAwakenTime) < 0.72) {
        return;
      }
      lastCosmosAwakenTime = nowS;
      flashActorBtn(idx);

      var pPos = atmo.triggerPlanet(idx, strength);
      if (pPos) {
        musicParticles.spawnPlanetaryComet(pPos, voiceId !== undefined ? voiceId : (idx % 4), pPos.colorHex);
      }
      if (idx === 3 || (ev && ev.source === 'canon_bass')) {
        bridge.triggerBridgeBounce(idx === 3 ? strength * 0.9 : strength * 0.55);
      }
      return;
    }

    flashActorBtn(idx);

    // EARTH VALLEY WORLD: Whole Unified Bridge (idx 3) + Dingbu Stones (idx 4) + 6 Wind-Swaying Hero Trees/Bamboo!
    if (idx === 3) {
      bridge.triggerBridgeBounce(strength);
      // Gentle bass acoustic ripple right under the center arch vault!
      env.addWaterRipple((Math.random() - 0.5) * 6.0, (Math.random() - 0.5) * 3.0, clock.elapsedTime, 0.72 * strength);
    } else if (idx === 4) {
      env.triggerDingbuWave(strength, clock.elapsedTime);
    } else {
      var canopyPos = env.triggerFloraActor(idx, strength, 1.0);
      if (canopyPos) {
        if (musicParticles.state.visualStyle === 'particles') {
          musicParticles.spawnTreeWindGust(canopyPos, voiceId !== undefined ? voiceId : (idx % 4));
        } else if (atmo.spawnBotanicalFlurry) {
          var kind = (idx === 0 || idx === 6) ? 'maple' : ((idx === 1 || idx === 7) ? 'bamboo' : 'tea');
          atmo.spawnBotanicalFlurry(canopyPos, 11, kind);
        }
      }
    }
    // Keep the intact bridge gently pulsing in sympathy with Canon ground bass!
    if (ev && ev.source === 'canon_bass' && idx !== 3) {
      bridge.triggerBridgeBounce(strength * 0.52);
    }
  }

  /* ==================== WASD Character Walker & Bridge Folklore Story ==================== */
  var walkHudEl      = document.getElementById('walk-hud');
  var walkModeBtn    = document.getElementById('walk-mode-btn');
  var walkPovBtn     = document.getElementById('walk-pov-btn');
  var walkResetBtn   = document.getElementById('walk-reset-btn');
  var walkExitBtn    = document.getElementById('walk-exit-btn');
  var storyBarEl     = document.getElementById('story-bar');
  var storyActEl     = document.getElementById('story-act');
  var storyTitleEl   = document.getElementById('story-title');
  var storyBodyEl    = document.getElementById('story-body');
  var storyQuoteEl   = document.getElementById('story-quote');
  var storyNextBtn   = document.getElementById('story-next-btn');
  var storyCloseBtn  = document.getElementById('story-close-btn');
  var storyDotEls    = document.querySelectorAll('#story-dots i');
  var savedHotspotsBeforeWalk = false;

  var walker = window.ShowcaseWalker ? window.ShowcaseWalker.build(
    THREE, scene, camera, controls, bridge, env, audio,
    {
      domElement: renderer.domElement,
      onHint: function (msg) { if (typeof showPlayHint === 'function') showPlayHint(msg); },
      onModeChange: function (st) {
        document.body.classList.toggle('walk-active', st.active);
        if (walkModeBtn) walkModeBtn.classList.toggle('active', st.active);
        if (walkHudEl) walkHudEl.classList.toggle('active', st.active);
        if (walkPovBtn) walkPovBtn.textContent = st.firstPerson ? '第一人称' : '第三人称';
        if (st.active) {
          camFlight.active = false;
          autoDrift = false;
          if (driftBtn) driftBtn.classList.remove('active');
          if (strumMode && strumModeBtn) strumModeBtn.click();
          savedHotspotsBeforeWalk = hotspotsEnabled;
          hotspotsEnabled = false;
          hotspotsLayer.style.display = 'none';
          if (hsBtn) { hsBtn.classList.remove('active'); hsBtn.textContent = '考据标点 · 关'; }
        } else if (atmo.getMood() !== 'cosmos') {
          hotspotsEnabled = savedHotspotsBeforeWalk;
          hotspotsLayer.style.display = hotspotsEnabled ? '' : 'none';
          if (hsBtn) { hsBtn.classList.toggle('active', hotspotsEnabled); hsBtn.textContent = hotspotsEnabled ? '考据标点 · 开' : '考据标点 · 关'; }
        }
      },
      onStoryChange: function (ev) {
        if (!storyBarEl) return;
        if (!ev.visible || !ev.data) {
          storyBarEl.classList.remove('open');
          return;
        }
        if (storyActEl)   storyActEl.textContent   = ev.data.act;
        if (storyTitleEl) storyTitleEl.textContent = ev.data.title;
        if (storyBodyEl)  storyBodyEl.textContent  = ev.data.body;
        if (storyQuoteEl) {
          storyQuoteEl.textContent = ev.data.quote || '';
          storyQuoteEl.classList.toggle('show', !!ev.data.quote);
        }
        if (storyNextBtn) {
          storyNextBtn.textContent = (ev.actIndex >= ev.total - 1) ? '收卷 (E)' : '继续 (E)';
        }
        for (var i = 0; i < storyDotEls.length; i++) {
          storyDotEls[i].classList.toggle('cur', i === ev.actIndex);
          storyDotEls[i].classList.toggle('done', i < ev.actIndex);
        }
        storyBarEl.classList.add('open');
      }
    }
  ) : null;

  if (walkModeBtn && walker) {
    walkModeBtn.addEventListener('click', function () {
      this.blur();
      dismissIntro();
      walker.toggle();
    });
  }
  if (walkPovBtn && walker) {
    walkPovBtn.addEventListener('click', function () { walker.setFirstPerson(!walker.isFirstPerson()); });
  }
  if (walkResetBtn && walker) {
    walkResetBtn.addEventListener('click', function () { walker.resetSpawn(); });
  }
  if (walkExitBtn && walker) {
    walkExitBtn.addEventListener('click', function () { walker.setActive(false); });
  }
  if (storyNextBtn && walker) {
    storyNextBtn.addEventListener('click', function () { walker.advanceStory(); });
  }
  if (storyCloseBtn && walker) {
    storyCloseBtn.addEventListener('click', function () { walker.dismissStory(); });
  }

  audio.onNote(function (ev) {
    var stonePos = null;
    if ((ev.source === 'canon_bass' || ev.source === 'canon_voice') && ev.stoneIndex !== undefined) {
      stonePos = env.triggerStoneNote(
        ev.stoneIndex,
        !!ev.isHigh,
        ev.velocity || 0.85,
        clock.elapsedTime,
        ev.voice
      );
    }
    musicParticles.triggerNoteEvent(ev, stonePos);
    if (ev.source === 'canon_bass' && ev.worldPos) {
      env.addWaterRipple(ev.worldPos.x, 0.0, clock.elapsedTime, 0.92);
    }
    if (bridge.state.musicKinetic && ev.nodeIndex !== undefined && (ev.source === 'canon_bass' || ev.source === 'canon_voice')) {
      var str = ev.source === 'canon_bass' ? 1.15 : (0.78 * (ev.velocity || 0.85));
      dispatchScenicActor(ev.nodeIndex, str, ev.voice, ev);
    }
  });

  /* ==================== 5. Six Curated Cinematic Camera Presets ==================== */
  var CAMERAS = {
    hero: {
      name: '全桥暮色',
      pos: [18.5, 11.4, 58.0],
      target: [0.0, 9.8, 4.0],
      fov: 41
    },
    arch: {
      name: '仰观编拱',
      pos: [10.5, 3.2, 16.5],
      target: [0.0, 9.4, -0.5],
      fov: 46
    },
    corridor: {
      name: '穿廊神龛',
      pos: [10.8, 12.60, -0.78],
      target: [-2.8, 12.55, 0.68],
      fov: 50
    },
    pavilion: {
      name: '二龙戏珠',
      pos: [8.8, 19.6, 15.2],
      target: [0.0, 17.5, 0.0],
      fov: 36
    },
    dingbu: {
      name: '斜跨碇步',
      pos: [-14.5, 5.2, 46.5],
      target: [5.5, 7.6, 12.0],
      fov: 44
    },
    aerial: {
      name: '俯瞰三岸',
      pos: [4.0, 34.0, 68.0],
      target: [1.0, 7.0, 14.0],
      fov: 44
    },
    cosmos: {
      name: '星海环绕',
      pos: [12.0, 18.5, 68.0],
      target: [0.0, 12.0, 0.0],
      fov: 46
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
    if (walker && walker.isActive()) walker.setActive(false);
    flyTo(preset.pos, preset.target, preset.fov, 1.55);
    document.getElementById('cam-caption').textContent = preset.name;
    var btns = document.querySelectorAll('#cam-strip .cam-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-cam') === key);
    }
    if (key === 'dingbu') showPlayHint('碇步琴桥 · 直接点击石齿或开启「抚琴划奏」在溪上弹奏 D 大调音阶');
    else if (key === 'arch') showPlayHint('编木如弦 · 点击或划过三节苗与五节苗圆木，聆听木构共鸣与粒子流');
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
      stat: '双系交织编拱 · 6 道横串节点木 · 剪刀苗抗风',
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
      label: '二龙戏珠彩绘正脊',
      tag: '中央高脊重檐 · 灰塑双龙',
      pos: [0.0, 18.2, 1.8],
      camPos: [8.8, 19.6, 15.2],
      camTarget: [0.0, 17.5, 0.0],
      body: '桥心重檐歇山高脊呈优雅反宇弧度：蓝金彩绘灰塑脊身饰红泥脊边，中央祥云托起光芒四射的鎏金旭日火珠，两侧金龙昂首逐珠、四隅红脊翘角龙吻冲天。',
      stat: '灰塑彩绘正脊 · 二龙戏珠 · 举折反宇青苔小青瓦',
      autoXray: false
    },
    {
      id: 'corridor',
      label: '原木廊道与三间神龛',
      tag: '20 间 · 84 柱 · 红绸幔',
      pos: [4.8, 12.8, 2.5],
      camPos: [10.8, 12.60, -0.78],
      camTarget: [-2.8, 12.55, 0.68],
      body: '廊内保留沧桑原木杉构与鼓形青石柱础，梁间遍悬喜庆红绸幔；中段临溪前侧设三开间神龛，素白护墙配深枣红雕花格扇，正前方高悬「氣洽太初」「威肅就坤」绿底金字古匾。',
      stat: '廊屋净长 47.40m · 21 榀 84 柱 · 外覆朱红竖板风雨衣',
      autoXray: false
    },
    {
      id: 'dingbu',
      label: '碇步琴桥与古樟',
      tag: '泰顺泗溪山水人文',
      pos: [7.4, 0.9, 27.2],
      camPos: [-14.5, 5.2, 46.5],
      camTarget: [5.5, 7.6, 12.0],
      body: '双溪合流形成三岸水口：二十七齿高低相间的花岗岩碇步桥自东岸千年古樟半岛斜跨南溪至南岸沙洲，与廊桥呈斜交构图，宛如溪上斜铺的黑白琴键。',
      stat: '东首石阶 16 级 · 西首石阶 26 级 · 双溪合流',
      autoXray: false
    }
  ];

  var hotspotsLayer = document.getElementById('hotspots-layer');
  var hotspotsEnabled = false;
  if (hotspotsLayer) hotspotsLayer.style.display = 'none';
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

  document.getElementById('enter-btn').addEventListener('click', function () {
    dismissIntro();
    if (!audio.enabled) {
      audio.start('caicha');
      syncAudioUI();
    }
  });
  document.getElementById('enter-build-btn').addEventListener('click', function () {
    dismissIntro();
    startBuildPlayback(true);
  });
  var enterWalkBtn = document.getElementById('enter-walk-btn');
  if (enterWalkBtn) {
    enterWalkBtn.addEventListener('click', function () {
      dismissIntro();
      if (!audio.enabled) { audio.start('caicha'); syncAudioUI(); }
      if (walker) walker.setActive(true);
    });
  }

  // Dismiss intro smoothly on pointer interaction with canvas
  renderer.domElement.addEventListener('pointerdown', function () {
    camFlight.active = false;
    if (autoDrift) {
      autoDrift = false;
      document.getElementById('drift-btn').classList.remove('active');
    }
    dismissIntro();
  });

  var EARTH_ACTOR_LABELS = [
    ['1枫', '1 · 西南红枫（随风摇摆）'],
    ['2竹', '2 · 西岸翠竹（随风弯折）'],
    ['3樟', '3 · 西北古樟（枝叶涌动）'],
    ['4桥', '4 · 北涧整桥（整体共鸣）'],
    ['5琴', '5 · 碇步石琴（水波跃石）'],
    ['6樟', '6 · 东南古樟（枝叶涌动）'],
    ['7枫', '7 · 东北红枫（随风摇摆）'],
    ['8竹', '8 · 东岸枫竹（随风摇摆）']
  ];
  var COSMOS_ACTOR_LABELS = [
    ['1水', '1 · 水星（流星彗星）'],
    ['2金', '2 · 金星（流星彗星）'],
    ['3地', '3 · 地球与月球（流星彗星）'],
    ['4日', '4 · 太阳与浮桥（日冕爆发）'],
    ['5火', '5 · 火星（流星彗星）'],
    ['6木', '6 · 木星（流星彗星）'],
    ['7土', '7 · 土星光环（流星彗星）'],
    ['8海', '8 · 海王星（流星彗星）']
  ];

  function refreshActorKeyLabels(isCosmos) {
    var lblEl = document.getElementById('cp-actor-label');
    if (lblEl) {
      lblEl.textContent = isCosmos
        ? '八音星辰试奏（太阳＋七大行星 · 发射彗星）'
        : '八音景物试奏（风拂草木 · 整桥共鸣）';
    }
    var list = isCosmos ? COSMOS_ACTOR_LABELS : EARTH_ACTOR_LABELS;
    var btns = document.querySelectorAll('#seg-test-keys button');
    for (var i = 0; i < btns.length && i < list.length; i++) {
      btns[i].textContent = list[i][0];
      btns[i].title = list[i][1];
    }
  }

  var savedHotspotsPref = false;
  var seasonBarEl = document.getElementById('season-group');
  var seasonBtns = document.querySelectorAll('#season-group .season-btn, #drawer-season-group .seg-btn');
  var SEASON_HINTS = {
    spring: '春 · 烟雨落花 — 山桃花开、春雨绵绵、桃花瓣飘落溪面荡起细雨涟漪',
    summer: '夏 · 浓荫流萤 — 万木苍翠、溪水焦散跃动、夏夜流萤纷飞',
    autumn: '秋 · 红枫染霜 — 漫山红枫彩林与古樟金晖，红叶触水生涟',
    winter: '冬 · 廊桥瑞雪 — 青瓦、石阶与群山覆满新雪，试试搭配「夜灯」观赏雪夜红灯笼'
  };

  function applySeasonUI(s, silent) {
    if (!atmo.setSeason) return;
    atmo.setSeason(s);
    markShadowDirty();
    for (var i = 0; i < seasonBtns.length; i++) {
      seasonBtns[i].classList.toggle('active', seasonBtns[i].getAttribute('data-season') === s);
    }
    if (!silent && SEASON_HINTS[s]) {
      showPlayHint(SEASON_HINTS[s]);
    }
  }

  for (var sbi = 0; sbi < seasonBtns.length; sbi++) {
    seasonBtns[sbi].addEventListener('click', function () {
      var s = this.getAttribute('data-season');
      if (atmo.getMood() === 'cosmos') applyMoodUI('dusk');
      applySeasonUI(s, false);
    });
  }

  function applyMoodUI(m) {
    var prevMood = atmo.getMood();
    atmo.setMood(m);
    markShadowDirty();
    var isCos = m === 'cosmos';
    if (seasonBarEl) seasonBarEl.classList.toggle('cosmos-hidden', isCos);
    controls.maxPolarAngle = isCos ? Math.PI * 0.86 : Math.PI * 0.488;
    for (var j = 0; j < moodBtns.length; j++) {
      moodBtns[j].classList.toggle('active', moodBtns[j].getAttribute('data-mood') === m);
    }
    refreshActorKeyLabels(isCos);
    if (isCos && prevMood !== 'cosmos') {
      savedHotspotsPref = hotspotsEnabled;
      hotspotsEnabled = false;
      hotspotsLayer.style.display = 'none';
      if (hsBtn) { hsBtn.classList.remove('active'); hsBtn.textContent = '考据标点 · 关'; }
      selectCameraPreset('cosmos');
      showPlayHint('星海浮桥 · 黑曜深空单星点亮模式：音符行至何星、何星苏醒绽放本色并划出流星');
    } else if (!isCos && prevMood === 'cosmos') {
      hotspotsEnabled = savedHotspotsPref;
      hotspotsLayer.style.display = hotspotsEnabled ? '' : 'none';
      if (hsBtn) { hsBtn.classList.toggle('active', hotspotsEnabled); hsBtn.textContent = hotspotsEnabled ? '考据标点 · 开' : '考据标点 · 关'; }
    }
  }

  // Mood preset buttons (5 scenes: dusk / dawn / noon / night / cosmos)
  var moodBtns = document.querySelectorAll('#mood-group .pill-btn');
  for (var mi = 0; mi < moodBtns.length; mi++) {
    moodBtns[mi].addEventListener('click', function () {
      applyMoodUI(this.getAttribute('data-mood'));
    });
  }

  // Artistic render mode buttons (实景 / 青绿丹青 / 营造蓝图)
  var artBtns = document.querySelectorAll('#art-group .seg-btn');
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

  /* ==================== Blender Custom Upper Roof GLB Calibration UI ==================== */
  var glbStatusEl = document.getElementById('glb-roof-status');
  var glbToggleBtn = document.getElementById('glb-roof-toggle');
  var glbRotBtn = document.getElementById('glb-roof-rot');
  var glbScaleSlider = document.getElementById('glb-roof-scale');
  var glbScaleVal = document.getElementById('glb-roof-scale-val');
  var glbYSlider = document.getElementById('glb-roof-y');
  var glbYVal = document.getElementById('glb-roof-y-val');
  var glbZSlider = document.getElementById('glb-roof-z');
  var glbZVal = document.getElementById('glb-roof-z-val');

  var glbBhBtn = document.getElementById('glb-bh-toggle');
  var glbNoteEl = document.getElementById('glb-roof-note');
  var _glbSyncedOnce = false;
  var _glbNotifiedErr = false;
  if (bridge.onBlenderRoofStatus) {
    bridge.onBlenderRoofStatus(function (st) {
      var isFull = st.mode === 'full';
      var modeName = isFull ? '整桥 GLB' : '顶层 GLB';
      if (glbStatusEl) {
        if (st.loaded) glbStatusEl.textContent = st.useBlender ? ('已接入' + modeName) : '已切回程序桥';
        else if (st.failed) glbStatusEl.textContent = 'GLB 解析受阻';
        else glbStatusEl.textContent = '载入中…';
      }
      if (glbToggleBtn) {
        glbToggleBtn.classList.toggle('active', !!(st.loaded && st.useBlender));
        glbToggleBtn.textContent = (st.loaded && st.useBlender) ? modeName : '程序桥';
      }
      if (glbBhBtn) {
        glbBhBtn.classList.toggle('active', st.showBridgeheads !== false);
      }
      if (glbNoteEl) {
        if (st.loaded && isFull) {
          glbNoteEl.textContent = '已启用你的 Blender 整桥（' + (st.rawDimsText || '1:1 米制') + '），编拱透视/解构时自动切换程序内部骨架。';
        } else if (st.loaded) {
          glbNoteEl.textContent = '未检测到整桥 GLB，已回退至顶层 GLB（beijian_upper_roof_layer.glb）。';
        } else if (st.failed) {
          glbNoteEl.textContent = '加载失败：' + (st.errorMsg || '请检查文件路径与导出格式');
        }
      }
      if (st.loaded && !_glbSyncedOnce) {
        _glbSyncedOnce = true;
        var scPct = Math.round((st.scaleMul || 1.0) * 100);
        var yCm   = Math.round((st.offsetY || 0) * 100);
        var zCm   = Math.round((st.offsetZ || 0) * 100);
        if (glbScaleSlider) glbScaleSlider.value = scPct;
        if (glbScaleVal) glbScaleVal.textContent = scPct + '%';
        if (glbYSlider) glbYSlider.value = yCm;
        if (glbYVal) glbYVal.textContent = (st.offsetY >= 0 ? '+' : '') + (st.offsetY || 0).toFixed(2) + 'm';
        if (glbZSlider) glbZSlider.value = zCm;
        if (glbZVal) glbZVal.textContent = (st.offsetZ >= 0 ? '+' : '') + (st.offsetZ || 0).toFixed(2) + 'm';
        if (isFull) {
          showPlayHint('已成功加载你的 Blender 整桥模型（' + (st.rawDimsText || '1:1 米制') + '）· 右侧创作台可微调高度/前后');
        }
      }
      if (st.failed && st.errorMsg && !_glbNotifiedErr) {
        _glbNotifiedErr = true;
        showPlayHint('整桥 GLB 加载失败：' + st.errorMsg);
      }
    });
  }
  if (glbBhBtn && bridge.setBlenderRoofAdjust) {
    glbBhBtn.addEventListener('click', function () {
      var cur = bridge.getBlenderRoofState();
      bridge.setBlenderRoofAdjust({ showBridgeheads: !cur.showBridgeheads });
    });
  }
  if (glbToggleBtn && bridge.setBlenderRoofAdjust) {
    glbToggleBtn.addEventListener('click', function () {
      var cur = bridge.getBlenderRoofState();
      if (!cur.loaded) {
        showPlayHint('未检测到 ../blender/beijian_bridge_full_opt.glb，请确认文件位于 blender/ 目录且使用本地服务打开');
        return;
      }
      bridge.setBlenderRoofAdjust({ useBlender: !cur.useBlender });
    });
  }
  if (glbRotBtn && bridge.setBlenderRoofAdjust) {
    glbRotBtn.addEventListener('click', function () {
      var cur = bridge.getBlenderRoofState();
      var nextRot = ((cur.extraRotYDeg || 0) + 90) % 360;
      bridge.setBlenderRoofAdjust({ extraRotYDeg: nextRot });
      showPlayHint('Blender 模型已旋转至 ' + nextRot + '°');
    });
  }
  if (glbScaleSlider && bridge.setBlenderRoofAdjust) {
    glbScaleSlider.addEventListener('input', function () {
      var v = parseInt(this.value, 10);
      if (glbScaleVal) glbScaleVal.textContent = v + '%';
      bridge.setBlenderRoofAdjust({ scaleMul: v / 100 });
    });
  }
  if (glbYSlider && bridge.setBlenderRoofAdjust) {
    glbYSlider.addEventListener('input', function () {
      var m = parseInt(this.value, 10) / 100;
      if (glbYVal) glbYVal.textContent = (m >= 0 ? '+' : '') + m.toFixed(2) + 'm';
      bridge.setBlenderRoofAdjust({ offsetY: m });
    });
  }
  if (glbZSlider && bridge.setBlenderRoofAdjust) {
    glbZSlider.addEventListener('input', function () {
      var m = parseInt(this.value, 10) / 100;
      if (glbZVal) glbZVal.textContent = (m >= 0 ? '+' : '') + m.toFixed(2) + 'm';
      bridge.setBlenderRoofAdjust({ offsetZ: m });
    });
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
    hsBtn.textContent = hotspotsEnabled ? '考据标点 · 开' : '考据标点 · 关';
    hotspotsLayer.style.display = hotspotsEnabled ? '' : 'none';
  });

  var audioBtn = document.getElementById('audio-toggle');
  var kineticBtn = document.getElementById('kinetic-btn');
  var musicFlowBtn = document.getElementById('music-flow-btn');
  var strumModeBtn = document.getElementById('strum-mode-btn');
  var flowIntensitySlider = document.getElementById('flow-intensity-slider');
  var musicStatusEl = document.getElementById('music-status');
  var customModePill = document.getElementById('custom-mode-pill');
  var modePills = document.querySelectorAll('#music-mode-group .track-btn');
  var voiceMeterBars = document.querySelectorAll('#voice-meters i');
  var playHintEl = document.getElementById('play-hint');
  var playHintTimer = null;

  function showPlayHint(msg) {
    if (!playHintEl) return;
    playHintEl.textContent = msg;
    playHintEl.classList.add('show');
    clearTimeout(playHintTimer);
    playHintTimer = setTimeout(function () {
      playHintEl.classList.remove('show');
    }, 4600);
  }

  function syncAudioUI() {
    var labels = { caicha: '采茶舞曲', duiniao: '对鸟', yuzhou: '渔舟唱晚', custom: '本地乐' };
    var modeLabel = labels[audio.mode] || '采茶舞曲';
    audioBtn.textContent = (audio.enabled ? '❚❚ ' : '▶ ') + modeLabel;
    audioBtn.classList.toggle('active', audio.enabled);
    for (var i = 0; i < modePills.length; i++) {
      modePills[i].classList.toggle('active', modePills[i].getAttribute('data-music-mode') === audio.mode);
    }
  }

  audioBtn.addEventListener('click', function () {
    audio.toggle();
    syncAudioUI();
  });

  for (var mpi = 0; mpi < modePills.length; mpi++) {
    modePills[mpi].addEventListener('click', function () {
      var m = this.getAttribute('data-music-mode');
      if (this.disabled) return;
      audio.setMode(m);
      if (!audio.enabled) audio.start(m);
      syncAudioUI();
    });
  }

  if (kineticBtn) {
    kineticBtn.addEventListener('click', function () {
      bridge.state.musicKinetic = !bridge.state.musicKinetic;
      kineticBtn.classList.toggle('active', bridge.state.musicKinetic);
      showPlayHint(bridge.state.musicKinetic ? '万物律动 · 开（廊桥稳立如山，草木随风摇摆、灯火与溪水涟漪应乐共鸣）' : '万物律动 · 关（草木与灯火保持静谧）');
    });
  }

  /* ==================== Unified Right-Side Studio Drawer, Tabs, More Menu & Backdrop Controls ==================== */
  var colorPanel = document.getElementById('studio-drawer');
  var colorPanelToggle = document.getElementById('studio-toggle');
  var colorPanelClose = document.getElementById('studio-close');
  var drawerTabs = document.querySelectorAll('#studio-drawer .d-tab');
  var tabPanes = document.querySelectorAll('#studio-drawer .tab-pane');
  for (var dtI = 0; dtI < drawerTabs.length; dtI++) {
    drawerTabs[dtI].addEventListener('click', function () {
      var target = this.getAttribute('data-tab');
      for (var a = 0; a < drawerTabs.length; a++) {
        drawerTabs[a].classList.toggle('active', drawerTabs[a] === this);
      }
      for (var b = 0; b < tabPanes.length; b++) {
        tabPanes[b].classList.toggle('active', tabPanes[b].id === 'tab-' + target);
      }
    });
  }

  // Top-right "More" popover dropdown
  var moreBtn = document.getElementById('more-menu-btn');
  var moreMenu = document.getElementById('more-menu');
  if (moreBtn && moreMenu) {
    moreBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !moreMenu.classList.contains('open');
      moreMenu.classList.toggle('open', open);
      moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    window.addEventListener('click', function () {
      moreMenu.classList.remove('open');
      moreBtn.setAttribute('aria-expanded', 'false');
    });
    moreMenu.addEventListener('click', function (e) {
      if (e.target.id === 'hotspot-toggle') e.stopPropagation();
    });
  }

  // AI Panorama Skybox Mode & Cosmos Backdrop Switchers
  var panoBtns = document.querySelectorAll('#pano-mode-group .seg-btn');
  for (var pb = 0; pb < panoBtns.length; pb++) {
    panoBtns[pb].addEventListener('click', function () {
      var pm = this.getAttribute('data-pano');
      atmo.setPanoMode(pm);
      for (var j = 0; j < panoBtns.length; j++) panoBtns[j].classList.toggle('active', panoBtns[j] === this);
    });
  }
  var cosmosBgBtns = document.querySelectorAll('#cosmos-bg-group .seg-btn');
  for (var cb = 0; cb < cosmosBgBtns.length; cb++) {
    cosmosBgBtns[cb].addEventListener('click', function () {
      var cbg = this.getAttribute('data-cbg');
      atmo.setCosmosBackdrop(cbg);
      for (var j = 0; j < cosmosBgBtns.length; j++) cosmosBgBtns[j].classList.toggle('active', cosmosBgBtns[j] === this);
    });
  }
  var presetBtns = document.querySelectorAll('#color-presets .cp-preset');
  var colInputs = [
    document.getElementById('col-v0'),
    document.getElementById('col-v1'),
    document.getElementById('col-v2'),
    document.getElementById('col-v3')
  ];
  var spreadSlider = document.getElementById('cp-rainbow-spread');
  var spreadValEl  = document.getElementById('cp-rainbow-spread-val');
  var flowSlider   = document.getElementById('cp-rainbow-flow');
  var flowValEl    = document.getElementById('cp-rainbow-flow-val');
  var satSlider    = document.getElementById('cp-saturation');
  var satValEl     = document.getElementById('cp-saturation-val');
  var bounceSlider = document.getElementById('cp-bounce');
  var bounceValEl  = document.getElementById('cp-bounce-val');
  var segTestBtns  = document.querySelectorAll('#seg-test-keys button');

  function syncColorPanelUI() {
    var st = musicParticles.getColorState();
    for (var i = 0; i < 4; i++) {
      if (colInputs[i]) colInputs[i].value = st.colors[i];
      if (voiceMeterBars && voiceMeterBars[i]) voiceMeterBars[i].style.background = st.colors[i];
    }
    if (spreadSlider) {
      var sp = Math.round(st.rainbowSpread * 100);
      spreadSlider.value = sp;
      if (spreadValEl) spreadValEl.textContent = sp + '%';
    }
    if (flowSlider) {
      var fl = Math.round(st.rainbowFlow * 100);
      flowSlider.value = fl;
      if (flowValEl) flowValEl.textContent = fl + '%';
    }
    if (satSlider) {
      var sa = Math.round(st.saturation * 100);
      satSlider.value = sa;
      if (satValEl) satValEl.textContent = sa + '%';
    }
  }
  syncColorPanelUI();

  function setColorPanelOpen(open) {
    if (!colorPanel) return;
    colorPanel.classList.toggle('open', open);
    if (colorPanelToggle) colorPanelToggle.classList.toggle('active', open);
  }
  if (colorPanelToggle) {
    colorPanelToggle.addEventListener('click', function () {
      setColorPanelOpen(!colorPanel.classList.contains('open'));
    });
  }
  if (colorPanelClose) {
    colorPanelClose.addEventListener('click', function () { setColorPanelOpen(false); });
  }

  for (var pi2 = 0; pi2 < presetBtns.length; pi2++) {
    presetBtns[pi2].addEventListener('click', function () {
      var key = this.getAttribute('data-palette');
      musicParticles.setPalette(key);
      for (var j = 0; j < presetBtns.length; j++) {
        presetBtns[j].classList.toggle('active', presetBtns[j] === this);
      }
      syncColorPanelUI();
    });
  }

  for (var ci3 = 0; ci3 < 4; ci3++) {
    (function (idx) {
      if (!colInputs[idx]) return;
      colInputs[idx].addEventListener('input', function () {
        musicParticles.setVoiceColor(idx, this.value);
        if (voiceMeterBars && voiceMeterBars[idx]) voiceMeterBars[idx].style.background = this.value;
        for (var j = 0; j < presetBtns.length; j++) presetBtns[j].classList.remove('active');
      });
    })(ci3);
  }

  if (spreadSlider) {
    spreadSlider.addEventListener('input', function () {
      var v = parseInt(this.value, 10);
      if (spreadValEl) spreadValEl.textContent = v + '%';
      musicParticles.setColorOptions({ rainbowSpread: v / 100 });
    });
  }
  if (flowSlider) {
    flowSlider.addEventListener('input', function () {
      var v = parseInt(this.value, 10);
      if (flowValEl) flowValEl.textContent = v + '%';
      musicParticles.setColorOptions({ rainbowFlow: v / 100 });
    });
  }
  if (satSlider) {
    satSlider.addEventListener('input', function () {
      var v = parseInt(this.value, 10);
      if (satValEl) satValEl.textContent = v + '%';
      musicParticles.setColorOptions({ saturation: v / 100 });
    });
  }
  if (bounceSlider) {
    bounceSlider.addEventListener('input', function () {
      var v = parseInt(this.value, 10);
      if (bounceValEl) bounceValEl.textContent = v + '%';
      bridge.state.kineticAmount = v / 100;
    });
  }

  function triggerEightKey(idx8) {
    dismissIntro();
    var stoneIdx = Math.min(env.dingbuKeys.length - 1, (idx8 * 3 + 2) * 2);
    var stoneMesh = env.dingbuKeys[stoneIdx];
    if (stoneMesh) {
      env.strikeDingbuMesh(stoneMesh, clock.elapsedTime);
      audio.playDingbuKey(idx8 * 2 + 7, true, { x: stoneMesh.position.x, y: 0.45, z: stoneMesh.position.z });
    }
    dispatchScenicActor(idx8, 1.28, idx8 % 4, null);
  }

  for (var sk = 0; sk < segTestBtns.length; sk++) {
    segTestBtns[sk].addEventListener('click', function () {
      triggerEightKey(parseInt(this.getAttribute('data-seg'), 10) || 0);
    });
  }

  var vstyleBtns = document.querySelectorAll('#visual-style-group .seg-btn');
  var vstyleNote = document.getElementById('vstyle-note');
  var pccWrap = document.getElementById('particle-color-controls');

  function applyVisualStyle(style) {
    var st = (style === 'particles') ? 'particles' : 'natural';
    musicParticles.state.visualStyle = st;
    musicParticles.state.enabled = true;
    bridge.state.naturalVisualMode = (st === 'natural');

    for (var i = 0; i < vstyleBtns.length; i++) {
      vstyleBtns[i].classList.toggle('active', vstyleBtns[i].getAttribute('data-vstyle') === st);
    }
    if (pccWrap) pccWrap.classList.toggle('collapsed', st === 'natural');
    if (vstyleNote) {
      vstyleNote.textContent = (st === 'natural')
        ? '山水四景以水波焦散、3D 落叶微风、体积光柱与万灯波浪呼应乐律；星海模式呈现黑曜单星苏醒与同色流星。'
        : '开启「宋韵浮光」：淡雅云气丝绸与暖金/石青微尘随山风缓缓流转，契合幽深古桥意境。';
    }
    if (musicFlowBtn) {
      musicFlowBtn.textContent = (st === 'natural') ? '自然声景' : '古韵浮光';
      musicFlowBtn.classList.add('active');
    }
  }

  for (var vsi = 0; vsi < vstyleBtns.length; vsi++) {
    vstyleBtns[vsi].addEventListener('click', function () {
      applyVisualStyle(this.getAttribute('data-vstyle'));
    });
  }

  if (musicFlowBtn) {
    musicFlowBtn.addEventListener('click', function () {
      var nextStyle = musicParticles.state.visualStyle === 'natural' ? 'particles' : 'natural';
      applyVisualStyle(nextStyle);
      showPlayHint(nextStyle === 'natural'
        ? '已切换为「自然声景」· 山水水波焦散、落叶触水生涟、体积光柱与万灯波浪'
        : '已切换为「古韵浮光」· 宋画矿彩云气与暖金微尘已开启（右侧创作台可微调）');
    });
  }
  applyVisualStyle('natural');

  var flowIntensityVal = document.getElementById('flow-intensity-val');
  if (flowIntensitySlider) {
    flowIntensitySlider.addEventListener('input', function () {
      var v = parseInt(this.value, 10);
      musicParticles.state.intensity = v / 100;
      if (flowIntensityVal) flowIntensityVal.textContent = v + '%';
    });
  }

  /* Local Desktop Audio File Upload & Full-Window Drag-and-Drop */
  var uploadBtn = document.getElementById('audio-upload-btn');
  var fileInput = document.getElementById('audio-file-input');
  var dropVeil = document.getElementById('audio-drop-veil');

  function handleLocalAudioFile(file) {
    if (!file) return;
    dismissIntro();
    audio.loadLocalFile(file).then(function (name) {
      if (customModePill) customModePill.disabled = false;
      syncAudioUI();
      showPlayHint('已载入本地音频：' + name + ' · 实时三频段粒子流已启动');
    }).catch(function () {
      showPlayHint('音频加载失败，请确认文件为 MP3 / WAV / OGG 格式');
    });
  }

  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      if (this.files && this.files[0]) handleLocalAudioFile(this.files[0]);
      this.value = '';
    });
  }

  var dragDepth = 0;
  window.addEventListener('dragenter', function (e) {
    if (e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.indexOf('Files') >= 0) {
      e.preventDefault();
      dragDepth++;
      if (dropVeil) dropVeil.classList.add('active');
    }
  });
  window.addEventListener('dragover', function (e) {
    if (dragDepth > 0) e.preventDefault();
  });
  window.addEventListener('dragleave', function () {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0 && dropVeil) dropVeil.classList.remove('active');
  });
  window.addEventListener('drop', function (e) {
    e.preventDefault();
    dragDepth = 0;
    if (dropVeil) dropVeil.classList.remove('active');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleLocalAudioFile(e.dataTransfer.files[0]);
    }
  });

  /* ==================== Interactive Instruments: Dingbu Piano & Arch Timber Strumming ==================== */
  var strumMode = false;
  var raycaster = new THREE.Raycaster();
  var pointerNdc = new THREE.Vector2();
  var pointerDownXY = { x: 0, y: 0 };
  var lastStrumMesh = null;
  var lastStrumTime = 0;
  var planetClickMeshes = (atmo.solarActors || []).map(function (sa) {
    sa.mesh.userData.planetActorIdx = sa.idx;
    return sa.mesh;
  });
  var interactTargets = env.dingbuKeys.concat(bridge.archInteractMeshes || []).concat(planetClickMeshes);

  if (strumModeBtn) {
    strumModeBtn.addEventListener('click', function () {
      strumMode = !strumMode;
      strumModeBtn.classList.toggle('active', strumMode);
      document.body.classList.toggle('strum-cursor', strumMode);
      controls.enabled = !strumMode;
      if (strumMode) {
        showPlayHint('抚琴划奏已开启 · 按住鼠标划过溪面碇步石或编木拱肋即可连续演奏（再次点击恢复视角旋转）');
      }
    });
  }

  function pickAndPlayAt(clientX, clientY, isDragSweep) {
    var rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    var hits = raycaster.intersectObjects(interactTargets, false);
    if (!hits.length) {
      if (isDragSweep) lastStrumMesh = null;
      return false;
    }
    var hit = hits[0];
    var obj = hit.object;
    var nowSec = performance.now() * 0.001;
    if (isDragSweep && obj === lastStrumMesh && (nowSec - lastStrumTime) < 0.24) return true;
    lastStrumMesh = obj;
    lastStrumTime = nowSec;

    if (obj.userData && obj.userData.planetActorIdx !== undefined && atmo.getMood() === 'cosmos') {
      var pIdx = obj.userData.planetActorIdx;
      triggerEightKey(pIdx);
      return true;
    }
    if (obj.userData && obj.userData.dingbuKey) {
      var dk = obj.userData.dingbuKey;
      env.strikeDingbuMesh(obj, clock.elapsedTime);
      audio.playDingbuKey(dk.index, dk.isHigh, { x: obj.position.x, y: 0.45, z: obj.position.z });
      dispatchScenicActor(Math.min(7, Math.floor((dk.index / 27) * 8)), dk.isHigh ? 1.1 : 0.9, dk.isHigh ? 3 : 1, null);
      return true;
    }
    if (obj.userData && obj.userData.archTimber) {
      var at = obj.userData.archTimber;
      audio.playArchTimber(at.system, at.ribIdx, at.xNorm, { x: hit.point.x, y: hit.point.y, z: hit.point.z });
      env.addWaterRipple(hit.point.x, hit.point.z, clock.elapsedTime, 0.65);
      bridge.triggerBridgeBounce(1.15);
      return true;
    }
    return false;
  }

  var isStrumPointerDown = false;
  renderer.domElement.addEventListener('pointerdown', function (e) {
    pointerDownXY.x = e.clientX;
    pointerDownXY.y = e.clientY;
    if (strumMode || e.altKey) {
      isStrumPointerDown = true;
      pickAndPlayAt(e.clientX, e.clientY, false);
    }
  });
  renderer.domElement.addEventListener('pointermove', function (e) {
    if (isStrumPointerDown && (strumMode || e.altKey)) {
      pickAndPlayAt(e.clientX, e.clientY, true);
    }
  });
  window.addEventListener('pointerup', function (e) {
    if (isStrumPointerDown) {
      isStrumPointerDown = false;
      lastStrumMesh = null;
      return;
    }
    // Clean single click (not orbiting) also plays any clicked Dingbu stone or arch timber!
    var dist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
    if (dist < 5 && e.target === renderer.domElement) {
      pickAndPlayAt(e.clientX, e.clientY, false);
    }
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
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'h' || e.key === 'H') toggleCleanUI();
    if (e.key === 'Escape') {
      infoCard.classList.remove('open');
      if (moreMenu) moreMenu.classList.remove('open');
      if (strumMode && strumModeBtn) strumModeBtn.click();
    }
    if (e.code === 'Space') {
      e.preventDefault();
      dismissIntro();
      audio.toggle();
      syncAudioUI();
    }
    if (e.key === 'm' || e.key === 'M') {
      if (musicFlowBtn) musicFlowBtn.click();
    }
    if (e.key === 'k' || e.key === 'K') {
      if (kineticBtn) kineticBtn.click();
    }
    if (e.key === 'v' || e.key === 'V') {
      if (walker) { dismissIntro(); walker.toggle(); }
    }
    if (e.key === 'c' || e.key === 'C') {
      if (colorPanel) setColorPanelOpen(!colorPanel.classList.contains('open'));
    }
    // Keys 1..8 independently bounce the 8 bridge segments + play Dingbu water-harp!
    if (e.key >= '1' && e.key <= '8') {
      triggerEightKey(parseInt(e.key, 10) - 1);
    }
  });

  /* ==================== 8. URL Query Params for Quick Inspection / Demo ==================== */
  var params = new URLSearchParams(window.location.search);
  if (params.get('mood') && atmo.presets[params.get('mood')]) {
    applyMoodUI(params.get('mood'));
  }
  if (params.get('season')) {
    applySeasonUI(params.get('season'), true);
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
  if (params.get('intro') === '0' || params.get('clean') === '1' || params.get('walk') === '1') dismissIntro();
  if (params.get('walk') === '1' && walker) {
    setTimeout(function () { walker.setActive(true); }, 280);
  }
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
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    post.setSize(w * dpr, h * dpr);
    reflRT.setSize(Math.max(2, Math.floor(w * dpr * reflScale)), Math.max(2, Math.floor(h * dpr * reflScale)));
    musicParticles.setPixelRatio(dpr);
  });

  /* ==================== 10. Main Render Loop ==================== */
  var clock = new THREE.Clock();
  var projVec = new THREE.Vector3();
  var _driftOffset = new THREE.Vector3();
  var _yAxis = new THREE.Vector3(0, 1, 0);

  var _lastReflMs = 0;
  function renderPlanarReflection() {
    if (camera.position.y < 0.08 || (atmo && atmo.getMood && atmo.getMood() === 'cosmos')) return;
    var _rNow = performance.now();
    if (_rNow - _lastReflMs < 120) return;
    _lastReflMs = _rNow;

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

    // Cull water, god rays, tiny interior pegs, distant mountains, background hillside trees & village during reflection!
    var prevWaterVis = env.waterMesh.visible;
    var prevRayVis = atmo.godRayGroup.visible;
    var prevMtnVis = env.mountainGroup ? env.mountainGroup.visible : false;
    var prevBgTreeVis = env.bgTreesGroup ? env.bgTreesGroup.visible : false;
    var prevVillVis = env.villageGroup ? env.villageGroup.visible : false;
    env.waterMesh.visible = false;
    atmo.godRayGroup.visible = false;
    if (env.mountainGroup) env.mountainGroup.visible = false;
    if (env.bgTreesGroup)  env.bgTreesGroup.visible  = false;
    if (env.villageGroup)  env.villageGroup.visible  = false;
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
    if (env.mountainGroup) env.mountainGroup.visible = prevMtnVis;
    if (env.bgTreesGroup)  env.bgTreesGroup.visible  = prevBgTreeVis;
    if (env.villageGroup)  env.villageGroup.visible  = prevVillVis;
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

  var _lastRenderMs = 0;
  var _shadowDirtyFrames = 3;
  function markShadowDirty() { _shadowDirtyFrames = 2; }
  setTimeout(markShadowDirty, 1600);
  setTimeout(markShadowDirty, 3500);
  function animate() {
    requestAnimationFrame(animate);
    if (document.hidden) return;
    var _nowMs = performance.now();
    if (_nowMs - _lastRenderMs < 15.8) return;
    _lastRenderMs = _nowMs;
    if (_shadowDirtyFrames > 0) { renderer.shadowMap.needsUpdate = true; _shadowDirtyFrames--; }

    var dt = Math.min(clock.getDelta(), 0.05);
    var elapsed = clock.elapsedTime;

    // Gentle poetic orbit sway (zero per-frame Vector3 allocation)
    if ((introActive || autoDrift) && !(walker && walker.isActive())) {
      var angle = dt * (introActive ? 0.055 : 0.095);
      _driftOffset.copy(camera.position).sub(controls.target);
      _driftOffset.applyAxisAngle(_yAxis, angle);
      camera.position.copy(controls.target).add(_driftOffset);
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

    if (walker && walker.isActive()) {
      walker.update(elapsed, dt);
    } else {
      controls.update();
    }

    // Sample smoothed real-time audio frame & drive all architectural visual layers
    var musicFrame = audio.getFrame(dt);
    var windFrontX = musicParticles.getWindFrontX(elapsed);
    bridge.update(elapsed, dt, musicFrame);
    atmo.update(elapsed, dt, musicFrame);
    atmo.faceSolarHalos(camera);
    env.updateDingbu(dt, musicFrame, elapsed, bridge.state.musicKinetic);
    env.updateFlora(dt, elapsed, musicFrame, windFrontX, bridge.state.musicKinetic, function (actorIdx, canopyPos) {
      if (musicParticles.state.visualStyle === 'particles') {
        musicParticles.spawnTreeWindGust(canopyPos, actorIdx % 4);
      } else if (atmo.spawnBotanicalFlurry) {
        var kHint = (actorIdx === 0 || actorIdx === 6) ? 'maple' : ((actorIdx === 1 || actorIdx === 7) ? 'bamboo' : 'tea');
        atmo.spawnBotanicalFlurry(canopyPos, 10, kHint);
      }
      flashActorBtn(actorIdx);
    });
    musicParticles.update(elapsed, dt, musicFrame, post.artMode, atmo.getMood(), bridge.segLifts);

    // Update subtle 4-voice level bars & musical status ticker
    if (voiceMeterBars && voiceMeterBars.length === 4) {
      for (var vm = 0; vm < 4; vm++) {
        var hPx = 3 + Math.round(musicFrame.voiceLevels[vm] * 15);
        voiceMeterBars[vm].style.height = hPx + 'px';
      }
    }
    if (musicStatusEl && musicFrame.playing) {
      var nodeMeta = window.ShowcaseAudio.ARCH_NODES[musicFrame.activeNodeIndex];
      var actNames = ['乐章壹 · 筑基', '乐章贰 · 追逐', '乐章叁 · 交织', '乐章肆 · 华彩'];
      if (musicFrame.mode !== 'custom') {
        musicStatusEl.textContent = musicFrame.trackName + ' · 锚点：' + (nodeMeta ? nodeMeta.label : '');
      } else {
        musicStatusEl.textContent = '正在演奏：' + musicFrame.trackName + ' · 点击碇步石或编木拱可叠奏';
      }
    }

    // Keep sky dome centered on camera
    env.skyMesh.position.copy(camera.position);

    // Pass 1: Real-time planar water reflection
    renderPlanarReflection();

    // Pass 2: Full HDR Scene + Multi-Pass Bloom + ACES / Clean Ink-Wash Particle Overlay
    post.render(scene, camera, elapsed, musicParticles.group);

    // Update projected 3D hotspot pins
    updateHotspots();
  }

  // Expose debug API for inspection & camera checks
  window.__showcase = {
    renderer: renderer,
    scene: scene,
    camera: camera,
    controls: controls,
    bridge: bridge,
    atmo: atmo,
    post: post,
    audio: audio,
    musicParticles: musicParticles,
    walker: walker,
    selectCamera: selectCameraPreset,
    setMood: applyMoodUI,
    setSeason: function (s) { applySeasonUI(s, false); },
    setPalette: function (k) { musicParticles.setPalette(k); syncColorPanelUI(); },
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
