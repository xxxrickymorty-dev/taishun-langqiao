/*!
 * Beijian Bridge Showcase — Zero-Coupling 1:1 WebXR Module (Meta Quest & IWE)
 * Drop-in support for:
 *   - renderer.xr.enabled = true + local-floor 1:1 metric scale (1 unit = 1 meter)
 *   - Selective rAF pause: ONLY pauses app.js's `animate` loop during XR so
 *     Meta Immersive Web Emulator (IWE) & browser rAF loops never freeze!
 *   - Direct stereo renderer.render(scene, camera) bypassing 2D post-processing
 *   - Parent rig hierarchy (vrRig yaw/pos -> vrPitch pitch -> camera)
 *   - Smooth left-stick / WASD locomotion following deckY(x) + 30deg snap-turn
 *   - 5 curated 1:1 viewpoints cycled via trigger (selectstart) or Spacebar
 */
(function (global) {
  'use strict';

  var origRAF = global.requestAnimationFrame ? global.requestAnimationFrame.bind(global) : null;
  var savedDesktopTick = null;
  var vrActive = false;

  // CRITICAL FIX: Only intercept app.js's desktop loop (`function animate()`).
  // Never block other rAF callbacks — Meta IWE polyfill relies on window.requestAnimationFrame
  // to drive headset pose, controller gizmos, keyboard/mouse emulation, and XRSession frames!
  if (origRAF) {
    global.requestAnimationFrame = function (cb) {
      if (cb && cb.name === 'animate') {
        savedDesktopTick = cb;
        if (vrActive) return 0;
      }
      return origRAF(cb);
    };
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function injectStyles() {
    if (document.getElementById('webxr-inline-style')) return;
    var st = document.createElement('style');
    st.id = 'webxr-inline-style';
    st.textContent =
      '.vr-entry-btn.vr-ready{background:rgba(201,65,50,0.24);color:#fff2ec;border-color:rgba(232,92,74,0.62);}' +
      '.vr-entry-btn.vr-ready:hover{background:rgba(201,65,50,0.42);}' +
      'body.vr-presenting .hud-shell,body.vr-presenting #intro-veil,body.vr-presenting #hotspots-layer,' +
      'body.vr-presenting .cinema-edge-top,body.vr-presenting .cinema-edge-bottom{opacity:0!important;pointer-events:none!important;}' +
      '.vr-guide-backdrop{position:fixed;inset:0;z-index:9999;background:rgba(10,14,18,0.74);backdrop-filter:blur(8px);' +
      'display:none;align-items:center;justify-content:center;padding:20px;}' +
      '.vr-guide-backdrop.open{display:flex;}' +
      '.vr-guide-card{width:min(520px,100%);background:#171c22;color:#f3ede2;border:1px solid rgba(255,255,255,0.14);' +
      'border-radius:14px;padding:24px 26px;box-shadow:0 24px 64px rgba(0,0,0,0.5);}' +
      '.vr-guide-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;}' +
      '.vr-guide-kicker{font-size:11px;letter-spacing:0.14em;color:#e87a64;}' +
      '.vr-guide-close{background:none;border:none;color:rgba(255,255,255,0.7);font-size:20px;cursor:pointer;}' +
      '.vr-guide-card h3{margin:0 0 14px;font-size:18px;font-weight:500;}' +
      '.vr-guide-steps{margin:0;padding-left:18px;font-size:13.5px;line-height:1.75;color:rgba(243,237,226,0.86);}' +
      '.vr-guide-steps li+li{margin-top:8px;}' +
      '.vr-guide-foot{margin-top:18px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.1);display:flex;' +
      'justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;}' +
      '.vr-guide-status{font-size:12px;color:rgba(243,237,226,0.65);}' +
      '.vr-guide-ok{padding:7px 18px;border-radius:999px;border:1px solid rgba(232,122,100,0.55);' +
      'background:rgba(201,65,50,0.28);color:#fff2ec;cursor:pointer;font-size:13px;}';
    document.head.appendChild(st);
  }

  function ensureButton() {
    var existing = document.getElementById('vr-enter-btn');
    if (existing) return existing;
    var actions = document.querySelector('.top-actions');
    if (!actions) return null;
    var btn = document.createElement('button');
    btn.id = 'vr-enter-btn';
    btn.type = 'button';
    btn.className = 'icon-btn vr-entry-btn';
    btn.textContent = 'VR 漫游';
    btn.title = '进入 1:1 WebXR 立体漫游（支持 Quest / Immersive Web Emulator）';
    var hideBtn = document.getElementById('hide-ui-btn');
    if (hideBtn && hideBtn.parentNode === actions) {
      actions.insertBefore(btn, hideBtn);
    } else {
      actions.appendChild(btn);
    }
    return btn;
  }

  function showGuideModal() {
    var existing = document.getElementById('vr-guide-modal');
    if (existing) { existing.classList.add('open'); return; }
    var modal = document.createElement('div');
    modal.id = 'vr-guide-modal';
    modal.className = 'vr-guide-backdrop open';
    modal.innerHTML =
      '<div class="vr-guide-card" role="dialog" aria-modal="true" aria-labelledby="vr-guide-title">' +
        '<div class="vr-guide-head">' +
          '<span class="vr-guide-kicker">WEBXR · 1:1 实景漫游</span>' +
          '<button class="vr-guide-close" type="button" aria-label="关闭">×</button>' +
        '</div>' +
        '<h3 id="vr-guide-title">如何零成本开启 VR 调试与头显体验</h3>' +
        '<ol class="vr-guide-steps">' +
          '<li><b>桌面模拟（免买设备）：</b>在 Chrome 安装 Meta 官方扩展 <b>Immersive Web Emulator (IWE)</b>，点击浏览器右上角插件图标激活后刷新本页，顶部「进入 VR · 1:1」按钮即会自动亮起。</li>' +
          '<li><b>操控方式：</b>在 IWE 中直接按住画面拖拽转动头显视角，WASD（左摇杆）沿 1:1 桥面漫步，方向键左右（右摇杆）30° 分段转向，按 Q（扳机）或空格在 5 处机位间瞬移。</li>' +
          '<li><b>真机直连：</b>合并 PR 部署至 GitHub Pages（HTTPS）后，用 Quest 头显打开同一网址点击「进入 VR」即可站在 1:1 北涧桥内。</li>' +
        '</ol>' +
        '<div class="vr-guide-foot">' +
          '<span class="vr-guide-status">' + (global.isSecureContext ? '当前环境：HTTPS 安全上下文 ✓' : '提示：当前非 HTTPS，真机 WebXR 需部署到 HTTPS 或 localhost') + '</span>' +
          '<button class="vr-guide-ok" type="button">知道了</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    var closeFn = function () { modal.classList.remove('open'); };
    modal.querySelector('.vr-guide-close').addEventListener('click', closeFn);
    modal.querySelector('.vr-guide-ok').addEventListener('click', closeFn);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeFn(); });
  }

  function attachToShowcase(ctx) {
    var THREE = global.THREE;
    var renderer = ctx.renderer;
    var scene = ctx.scene;
    var camera = ctx.camera;
    var controls = ctx.controls;
    var bridge = ctx.bridge;
    var atmo = ctx.atmo;
    var audio = ctx.audio;
    var musicParticles = ctx.musicParticles;
    var walker = ctx.walker;

    injectStyles();
    var buttonEl = ensureButton();

    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local-floor');

    var vrRig = new THREE.Group();
    vrRig.name = 'WebXRRig';
    var vrPitch = new THREE.Group();
    vrPitch.name = 'WebXRPitch';
    vrRig.add(vrPitch);
    scene.add(vrRig);

    var VIEWPOINTS = [
      { name: '桥中穿廊', x: -10.5, z: 0.0,  yaw: -Math.PI * 0.5, onBridge: true },
      { name: '跨中神龛', x: 0.0,   z: 0.0,  yaw: 0.0,            onBridge: true },
      { name: '西岸石阶', x: -28.6, z: 0.0,  y: 8.68, yaw: -Math.PI * 0.5, onBridge: false },
      { name: '溪畔碇步', x: 8.2,   z: 24.5, y: 0.52, yaw: 0.28,           onBridge: false },
      { name: '拱腹仰望', x: 0.0,   z: 10.8, y: 1.55, yaw: 0.0,            onBridge: false }
    ];

    var state = {
      supported: false,
      currentSession: null,
      vpIndex: 0,
      savedCamPos: new THREE.Vector3(),
      savedCamQuat: new THREE.Quaternion(),
      savedTarget: new THREE.Vector3(),
      snapCooldown: 0,
      lastTime: 0,
      elapsed: 0,
      keys: {},
      yaw: 0,
      pitch: 0,
      dragging: false,
      lastPointerX: 0,
      lastPointerY: 0
    };

    var _fwd = new THREE.Vector3();
    var _right = new THREE.Vector3();
    var _xrQuat = new THREE.Quaternion();
    var _worldUp = new THREE.Vector3(0, 1, 0);

    function applyRigRotation() {
      vrRig.rotation.set(0, state.yaw, 0);
      vrPitch.rotation.set(state.pitch, 0, 0);
      vrRig.updateMatrixWorld(true);
    }

    function getSurfaceY(x, z, fallbackY) {
      if (bridge && typeof bridge.deckY === 'function' && Math.abs(x) <= 24.4 && Math.abs(z) <= 2.2) {
        var lift = (bridge.getLift && bridge.getLift()) || 0;
        return bridge.deckY(clamp(x, -23.7, 23.7)) + lift;
      }
      if (bridge && typeof bridge.deckY === 'function' && x > 24.4 && x <= 28.2 && Math.abs(z) <= 2.2) {
        var te = (x - 24.4) / (28.2 - 24.4);
        return bridge.deckY(23.7) * (1 - te) + 9.21 * te;
      }
      if (bridge && typeof bridge.deckY === 'function' && x < -24.4 && x >= -29.6 && Math.abs(z) <= 2.2) {
        var tw = (-24.4 - x) / (29.6 - 24.4);
        return bridge.deckY(-23.7) * (1 - tw) + 8.41 * tw;
      }
      return fallbackY;
    }

    function teleportTo(idx) {
      state.vpIndex = ((idx % VIEWPOINTS.length) + VIEWPOINTS.length) % VIEWPOINTS.length;
      var vp = VIEWPOINTS[state.vpIndex];
      var y = vp.onBridge ? getSurfaceY(vp.x, vp.z, 10.5) : vp.y;
      vrRig.position.set(vp.x, y, vp.z);
      state.yaw = vp.yaw;
      state.pitch = 0;
      applyRigRotation();
    }

    function updateButtonLabel() {
      if (!buttonEl) return;
      if (vrActive) {
        buttonEl.textContent = '退出 VR';
        buttonEl.classList.add('active');
        return;
      }
      if (state.supported) {
        buttonEl.textContent = '进入 VR · 1:1';
        buttonEl.classList.add('vr-ready');
      } else {
        buttonEl.textContent = 'VR 漫游';
        buttonEl.classList.remove('vr-ready');
      }
    }

    // Fallback mouse-drag look when not using IWE's own viewport gizmo
    var domEl = renderer.domElement;
    var LOOK_SENS = 0.0032;

    domEl.addEventListener('pointerdown', function (e) {
      if (!vrActive || e.target !== domEl) return;
      state.dragging = true;
      state.lastPointerX = e.clientX;
      state.lastPointerY = e.clientY;
    });
    global.addEventListener('pointermove', function (e) {
      if (!vrActive || !state.dragging) return;
      var dx = e.clientX - state.lastPointerX;
      var dy = e.clientY - state.lastPointerY;
      state.lastPointerX = e.clientX;
      state.lastPointerY = e.clientY;
      if (dx === 0 && dy === 0) return;
      state.yaw -= dx * LOOK_SENS;
      state.pitch = clamp(state.pitch - dy * LOOK_SENS, -1.35, 1.35);
      applyRigRotation();
    }, { passive: true });
    global.addEventListener('pointerup', function () { state.dragging = false; });
    global.addEventListener('pointercancel', function () { state.dragging = false; });

    function xrTick(timeMs) {
      if (!vrActive) return;
      var dt = state.lastTime ? Math.min((timeMs - state.lastTime) * 0.001, 0.05) : 0.016;
      state.lastTime = timeMs;
      state.elapsed += dt;
      if (state.snapCooldown > 0) state.snapCooldown = Math.max(0, state.snapCooldown - dt);

      // Thumbstick (Quest / IWE controllers) & keyboard locomotion
      var moveX = 0, moveZ = 0, turnAxis = 0;
      var session = renderer.xr.getSession();
      if (session && session.inputSources) {
        for (var i = 0; i < session.inputSources.length; i++) {
          var src = session.inputSources[i];
          var gp = src && src.gamepad;
          if (!gp || !gp.axes || gp.axes.length < 2) continue;
          var ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0];
          var ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1];
          if (Math.abs(ax) < 0.16) ax = 0;
          if (Math.abs(ay) < 0.16) ay = 0;
          if (src.handedness === 'right') {
            if (Math.abs(ax) > 0.55) turnAxis = ax;
          } else {
            moveX += ax;
            moveZ += ay;
          }
        }
      }
      if (state.keys.KeyW || state.keys.ArrowUp) moveZ -= 1;
      if (state.keys.KeyS || state.keys.ArrowDown) moveZ += 1;
      if (state.keys.KeyA || state.keys.ArrowLeft) moveX -= 1;
      if (state.keys.KeyD || state.keys.ArrowRight) moveX += 1;

      if (turnAxis !== 0 && state.snapCooldown <= 0) {
        state.yaw += (turnAxis > 0 ? -1 : 1) * (Math.PI / 6);
        applyRigRotation();
        state.snapCooldown = 0.28;
      }

      if (moveX !== 0 || moveZ !== 0) {
        var xrCam = renderer.xr.getCamera(camera);
        xrCam.getWorldQuaternion(_xrQuat);
        _fwd.set(0, 0, -1).applyQuaternion(_xrQuat);
        _fwd.y = 0;
        if (_fwd.lengthSq() > 1e-5) _fwd.normalize();
        else _fwd.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)).normalize();
        _right.crossVectors(_fwd, _worldUp).normalize();

        var speed = 3.2 * dt;
        var nextX = clamp(vrRig.position.x + (_right.x * moveX - _fwd.x * moveZ) * speed, -42, 42);
        var nextZ = clamp(vrRig.position.z + (_right.z * moveX - _fwd.z * moveZ) * speed, -42, 46);
        vrRig.position.x = nextX;
        vrRig.position.z = nextZ;
        vrRig.position.y = getSurfaceY(nextX, nextZ, vrRig.position.y);
      }

      var musicFrame = audio ? audio.getFrame(dt) : null;
      if (bridge && bridge.update) bridge.update(state.elapsed, dt, musicFrame);
      if (atmo && atmo.update) atmo.update(state.elapsed, dt, musicFrame);
      if (musicParticles && musicParticles.group && musicParticles.group.parent !== scene) {
        scene.add(musicParticles.group);
      }
      var skyDome = scene.getObjectByName('SkyDome');
      if (skyDome) skyDome.position.copy(vrRig.position);

      renderer.render(scene, camera);
    }

    function onSessionStarted(session) {
      state.currentSession = session;
      vrActive = true;
      state.lastTime = 0;
      state.dragging = false;
      session.addEventListener('end', onSessionEnded);
      session.addEventListener('selectstart', function () { teleportTo(state.vpIndex + 1); });

      if (typeof ctx.dismissIntro === 'function') ctx.dismissIntro();
      if (walker && walker.isActive && walker.isActive()) walker.toggle();

      state.savedCamPos.copy(camera.position);
      state.savedCamQuat.copy(camera.quaternion);
      if (controls) {
        state.savedTarget.copy(controls.target);
        controls.enabled = false;
      }

      // Ensure clean direct-render state after 2D post-processor
      renderer.autoClear = true;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;

      vrPitch.add(camera);
      camera.position.set(0, 0, 0);
      camera.quaternion.identity();
      teleportTo(0);

      document.body.classList.add('vr-presenting');
      updateButtonLabel();

      var setRes = renderer.xr.setSession(session);
      if (setRes && typeof setRes.then === 'function') {
        setRes.then(function () {
          if (vrActive) renderer.setAnimationLoop(xrTick);
        });
      } else {
        renderer.setAnimationLoop(xrTick);
      }
    }

    function onSessionEnded() {
      if (state.currentSession) {
        state.currentSession.removeEventListener('end', onSessionEnded);
        state.currentSession = null;
      }
      vrActive = false;
      state.dragging = false;
      renderer.setAnimationLoop(null);

      scene.add(camera);
      vrPitch.rotation.set(0, 0, 0);
      vrRig.rotation.set(0, 0, 0);
      camera.position.copy(state.savedCamPos);
      camera.quaternion.copy(state.savedCamQuat);
      if (controls) {
        controls.target.copy(state.savedTarget);
        controls.enabled = true;
        controls.update();
      }

      document.body.classList.remove('vr-presenting');
      updateButtonLabel();
      if (origRAF && savedDesktopTick) origRAF(savedDesktopTick);
    }

    if (buttonEl) {
      buttonEl.addEventListener('click', function () {
        if (state.currentSession) { state.currentSession.end(); return; }
        if (!state.supported || !navigator.xr) { showGuideModal(); return; }
        navigator.xr.requestSession('immersive-vr', {
          optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking']
        }).then(onSessionStarted).catch(showGuideModal);
      });
    }

    global.addEventListener('keydown', function (e) {
      if (!vrActive) return;
      state.keys[e.code] = true;
      if (e.code === 'Space') { e.preventDefault(); teleportTo(state.vpIndex + 1); }
      else if (e.code === 'KeyQ') { state.yaw += Math.PI / 6; applyRigRotation(); }
      else if (e.code === 'KeyE') { state.yaw -= Math.PI / 6; applyRigRotation(); }
    });
    global.addEventListener('keyup', function (e) { state.keys[e.code] = false; });

    if (navigator.xr && typeof navigator.xr.isSessionSupported === 'function') {
      navigator.xr.isSessionSupported('immersive-vr').then(function (ok) {
        state.supported = !!ok;
        updateButtonLabel();
      }).catch(function () {
        state.supported = false;
        updateButtonLabel();
      });
    } else {
      updateButtonLabel();
    }

    ctx.webxr = {
      isPresenting: function () { return vrActive; },
      teleportTo: teleportTo,
      rig: vrRig
    };
  }

  function boot() {
    if (global.__showcase && global.__showcase.renderer) {
      attachToShowcase(global.__showcase);
      return;
    }
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (global.__showcase && global.__showcase.renderer) {
        clearInterval(timer);
        attachToShowcase(global.__showcase);
      } else if (tries > 120) {
        clearInterval(timer);
      }
    }, 50);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);