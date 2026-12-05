/*!
 * prototype/workshop-fx.js — Atmospheric Lighting Moods, Camera Flights,
 * 3D Mortise Target Guides, Snap Shockwave/Sawdust VFX & Live HUD Blueprint Sync
 * Zero external dependencies; local Three.js r128.
 */
(function (global) {
  'use strict';

  var api = {
    init: init,
    setMood: setMood,
    flyCam: flyCam,
    onSnap: onSnap,
    syncBlueprint: syncBlueprint,
    update: update
  };
  global.WorkshopFX = api;

  var ctx = null;
  var lanternLights = [];
  var fireflies = null;
  var fireflyData = [];
  var guideGroup = null;
  var targetRing = null;
  var tetherLine = null;
  var shockwaves = [];
  var sparks = [];
  var flashTimer = null;
  var currentMood = 'dusk';

  function sparkTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,244,218,1)');
    grd.addColorStop(0.4, 'rgba(226,177,110,0.8)');
    grd.addColorStop(1, 'rgba(226,177,110,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    var tex = new global.THREE.CanvasTexture(c);
    tex.encoding = global.THREE.sRGBEncoding;
    return tex;
  }

  function init(options) {
    ctx = options || {};
    var T = ctx.THREE;
    if (!T || !ctx.scene) return;

    /* 1) Warm Arch & Corridor Lantern Lights */
    [
      [-7.2, 4.9, 2.8],
      [7.2, 4.9, 2.8],
      [0, 3.8, 0],
      [0, 8.6, 2.8]
    ].forEach(function (pos) {
      var p = new T.PointLight(0xffb469, 0.0, 26, 1.8);
      p.position.set(pos[0], pos[1], pos[2]);
      ctx.scene.add(p);
      lanternLights.push(p);
    });

    /* 2) Ambient Floating Valley Motes / Fireflies */
    var count = 160;
    var pos = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      var bx = (Math.random() - 0.5) * 68;
      var by = -3.8 + Math.random() * 14.5;
      var bz = (Math.random() - 0.5) * 28;
      pos[i * 3] = bx;
      pos[i * 3 + 1] = by;
      pos[i * 3 + 2] = bz;
      fireflyData.push({ bx: bx, by: by, bz: bz, ph: Math.random() * 6.28, spd: 0.4 + Math.random() * 0.6 });
    }
    var fGeo = new T.BufferGeometry();
    fGeo.setAttribute('position', new T.BufferAttribute(pos, 3));
    var fMat = new T.PointsMaterial({
      color: 0xffd78c,
      size: 0.24,
      map: sparkTexture(),
      transparent: true,
      opacity: 0.55,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    fireflies = new T.Points(fGeo, fMat);
    ctx.scene.add(fireflies);

    /* 3) 3D Mortise Target Ring + Trajectory Tether Guide */
    guideGroup = new T.Group();
    guideGroup.visible = false;
    var ringGeo = new T.RingGeometry(0.68, 0.88, 28);
    var ringMat = new T.MeshBasicMaterial({
      color: 0xff6b47,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    targetRing = new T.Mesh(ringGeo, ringMat);
    guideGroup.add(targetRing);

    var lineGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 1, 0)]);
    var lineMat = new T.LineDashedMaterial({
      color: 0xe2b16e,
      dashSize: 0.55,
      gapSize: 0.35,
      transparent: true,
      opacity: 0.72
    });
    tetherLine = new T.Line(lineGeo, lineMat);
    guideGroup.add(tetherLine);
    ctx.bridge.add(guideGroup);

    /* 4) Header Mood & Camera Pill Bindings */
    document.querySelectorAll('[data-mood]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setMood(btn.getAttribute('data-mood'));
      });
    });
    document.querySelectorAll('[data-cam]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        flyCam(btn.getAttribute('data-cam'));
      });
    });
  }

  function setMood(mood) {
    if (!ctx || !ctx.scene) return;
    currentMood = mood || 'dusk';
    var T = ctx.THREE;

    document.querySelectorAll('[data-mood]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-mood') === currentMood);
    });

    var MOODS = {
      dusk: {
        bg: 0x261d19,
        fog: 0x3b2c25,
        fogDensity: 0.0062,
        exposure: 1.06,
        sunColor: 0xffb36c,
        sunInt: 1.55,
        sunPos: [38, 16, 22],
        hemiSky: 0xd9a88e,
        hemiGnd: 0x2b211a,
        hemiInt: 0.48,
        waterDeep: 0x10282e,
        waterShallow: 0x455a56,
        waterCrest: 0xffcc96,
        hallInt: 4.5,
        lanternInt: 3.4,
        fireflyOp: 0.62
      },
      dawn: {
        bg: 0xb9d2d2,
        fog: 0xdfeae2,
        fogDensity: 0.0050,
        exposure: 1.08,
        sunColor: 0xffd9a4,
        sunInt: 1.32,
        sunPos: [34, 36, 24],
        hemiSky: 0xd9edf5,
        hemiGnd: 0x57724a,
        hemiInt: 0.56,
        waterDeep: 0x0d4043,
        waterShallow: 0x39756c,
        waterCrest: 0xd2ead8,
        hallInt: 3.2,
        lanternInt: 0.35,
        fireflyOp: 0.22
      },
      night: {
        bg: 0x090d14,
        fog: 0x0e141f,
        fogDensity: 0.0076,
        exposure: 1.02,
        sunColor: 0x87a9d6,
        sunInt: 0.62,
        sunPos: [-28, 34, 24],
        hemiSky: 0x2b3e5e,
        hemiGnd: 0x0e1218,
        hemiInt: 0.36,
        waterDeep: 0x051018,
        waterShallow: 0x163140,
        waterCrest: 0x8fb8d6,
        hallInt: 6.2,
        lanternInt: 5.5,
        fireflyOp: 0.85
      }
    };

    var cfg = MOODS[currentMood] || MOODS.dusk;
    ctx.scene.background = new T.Color(cfg.bg);
    if (ctx.scene.fog) {
      ctx.scene.fog.color.setHex(cfg.fog);
      ctx.scene.fog.density = cfg.fogDensity;
    }
    if (ctx.renderer) ctx.renderer.toneMappingExposure = cfg.exposure;

    if (ctx.env && ctx.env.lights) {
      var l = ctx.env.lights;
      if (l.sun) {
        l.sun.color.setHex(cfg.sunColor);
        l.sun.intensity = cfg.sunInt;
        l.sun.position.set(cfg.sunPos[0], cfg.sunPos[1], cfg.sunPos[2]);
      }
      if (l.hemi) {
        l.hemi.color.setHex(cfg.hemiSky);
        l.hemi.groundColor.setHex(cfg.hemiGnd);
        l.hemi.intensity = cfg.hemiInt;
      }
    }

    if (ctx.env && ctx.env.group) {
      ctx.env.group.traverse(function (o) {
        if (o.name === 'env-sky' && o.material) {
          o.material.color.setHex(currentMood === 'night' ? 0x2a3548 : currentMood === 'dusk' ? 0xc29078 : 0xffffff);
        }
        if (o.name === 'env-river' && o.material && o.material.uniforms) {
          o.material.uniforms.uDeep.value.setHex(cfg.waterDeep).convertSRGBToLinear();
          o.material.uniforms.uShallow.value.setHex(cfg.waterShallow).convertSRGBToLinear();
          o.material.uniforms.uCrest.value.setHex(cfg.waterCrest).convertSRGBToLinear();
        }
      });
    }

    if (ctx.hallLights) {
      ctx.hallLights.forEach(function (h, idx) {
        h.intensity = idx === 0 ? cfg.hallInt * 1.45 : cfg.hallInt;
      });
    }
    lanternLights.forEach(function (ll) { ll.intensity = cfg.lanternInt; });
    if (fireflies && fireflies.material) fireflies.material.opacity = cfg.fireflyOp;
    if (ctx.updateShadows) ctx.updateShadows();
  }

  function flyCam(preset) {
    if (!ctx || !ctx.camera || !ctx.controls) return;
    document.querySelectorAll('[data-cam]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-cam') === preset);
    });

    if (preset === 'orbit') {
      ctx.controls.autoRotate = !ctx.controls.autoRotate;
      ctx.controls.autoRotateSpeed = 0.45;
      return;
    }

    ctx.controls.autoRotate = false;
    var dest = { pos: [20, 16.5, 84], target: [2, 5.2, 0] };
    if (preset === 'home' && ctx.getHomeCam) {
      dest = ctx.getHomeCam();
    } else if (preset === 'belly') {
      dest = { pos: [0, -0.4, 24], target: [0, 4.9, 0] };
    } else if (preset === 'side') {
      dest = { pos: [0, 7.2, 70], target: [0, 4.6, 0] };
    }

    ctx.tweenVec(ctx.camera.position, { x: dest.pos[0], y: dest.pos[1], z: dest.pos[2] }, 0.72, ctx.easeInOut);
    ctx.tweenNum(ctx.controls.target, 'x', dest.target[0], 0.72, ctx.easeInOut);
    ctx.tweenNum(ctx.controls.target, 'y', dest.target[1], 0.72, ctx.easeInOut);
    ctx.tweenNum(ctx.controls.target, 'z', dest.target[2], 0.72, ctx.easeInOut);
  }

  function onSnap(worldPos, label) {
    if (!ctx || !ctx.scene) return;
    var T = ctx.THREE;
    var p = worldPos ? worldPos.clone() : new T.Vector3(0, 5.8, 0);

    /* Expanding golden shockwave ring */
    var swMat = new T.MeshBasicMaterial({
      color: 0xffd57a,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });
    var sw = new T.Mesh(new T.RingGeometry(0.45, 0.72, 28), swMat);
    sw.position.copy(p);
    sw.lookAt(ctx.camera.position);
    ctx.scene.add(sw);
    shockwaves.push({ mesh: sw, age: 0, dur: 0.65 });

    /* Radial sawdust & gold embers */
    var count = 36;
    var pos = new Float32Array(count * 3);
    var vels = [];
    for (var i = 0; i < count; i++) {
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
      vels.push(new T.Vector3(
        (Math.random() - 0.5) * 4.2,
        1.0 + Math.random() * 3.4,
        (Math.random() - 0.5) * 4.2
      ));
    }
    var spGeo = new T.BufferGeometry();
    spGeo.setAttribute('position', new T.BufferAttribute(pos, 3));
    var spMat = new T.PointsMaterial({
      color: 0xffd78c,
      size: 0.22,
      map: sparkTexture(),
      transparent: true,
      opacity: 1,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    var pts = new T.Points(spGeo, spMat);
    ctx.scene.add(pts);
    sparks.push({ pts: pts, vels: vels, age: 0, dur: 0.75 });

    /* Flash HUD seal tag */
    var el = document.getElementById('snap-flash');
    if (el && label) {
      el.textContent = label;
      el.classList.add('show');
      clearTimeout(flashTimer);
      flashTimer = setTimeout(function () { el.classList.remove('show'); }, 950);
    }
  }

  function syncBlueprint(stepIdx, steps, cfMode, sanRatio, wuRatio) {
    var svg = document.getElementById('hud-blueprint');
    if (svg && steps && steps.length) {
      var mapDone = {};
      var activeKey = null;
      for (var i = 0; i < steps.length; i++) {
        var st = steps[i];
        var key = st.kind === 'beam'
          ? (st.system ? st.system + '-' + st.index : (st.blockTarget && st.blockTarget.x < 0 ? 'head-l' : 'head-r'))
          : st.id;
        if (i < stepIdx) mapDone[key] = true;
        else if (i === stepIdx) activeKey = key;
      }

      svg.querySelectorAll('.bp-part').forEach(function (node) {
        var k = node.getAttribute('data-bp');
        node.classList.remove('bp-idle', 'bp-done', 'bp-active', 'bp-warn');
        if (cfMode === 'wu' && k.indexOf('wu-') === 0) {
          node.classList.add('bp-warn');
        } else if (cfMode === 'braces' && k === 'braces') {
          node.classList.add('bp-warn');
        } else if (cfMode === 'nails' && (k.indexOf('san-') === 0 || k.indexOf('wu-') === 0)) {
          node.classList.add('bp-warn');
        } else if (mapDone[k] || (stepIdx >= steps.length)) {
          node.classList.add('bp-done');
        } else if (k === activeKey) {
          node.classList.add('bp-active');
        } else {
          node.classList.add('bp-idle');
        }
      });
    }

    var arcPath = document.getElementById('telArcPath');
    if (arcPath) {
      var loadAvg = Math.max(0.05, Math.min(1, ((sanRatio || 0) + (wuRatio || 0)) * 0.5));
      var totalLen = 148;
      arcPath.style.strokeDasharray = String(totalLen);
      arcPath.style.strokeDashoffset = (totalLen * (1 - loadAvg)).toFixed(1);
      arcPath.style.stroke = cfMode ? '#ff6a4a' : '#e2b16e';
    }
  }

  function update(dt, t, active) {
    if (!ctx) return;

    /* Ambient floating river motes */
    if (fireflies) {
      var arr = fireflies.geometry.attributes.position.array;
      for (var i = 0; i < fireflyData.length; i++) {
        var d = fireflyData[i];
        arr[i * 3] = d.bx + Math.sin(t * 0.35 * d.spd + d.ph) * 0.85;
        arr[i * 3 + 1] = d.by + Math.cos(t * 0.48 * d.spd + d.ph) * 0.55;
      }
      fireflies.geometry.attributes.position.needsUpdate = true;
    }

    /* Active 3D Mortise Target Ring + Trajectory Line */
    var tipEl = document.getElementById('tip');
    if (guideGroup && active && active.mesh && active.targetPos) {
      guideGroup.visible = true;
      targetRing.position.copy(active.targetPos);
      targetRing.lookAt(ctx.camera.position);
      var s = active.near ? 0.72 + Math.sin(t * 9) * 0.06 : 1.0 + Math.sin(t * 4) * 0.14;
      targetRing.scale.set(s, s, s);
      targetRing.material.color.setHex(active.near ? 0xffd57a : 0xff6b47);

      var posAttr = tetherLine.geometry.attributes.position;
      posAttr.setXYZ(0, active.mesh.position.x, active.mesh.position.y, active.mesh.position.z);
      posAttr.setXYZ(1, active.targetPos.x, active.targetPos.y, active.targetPos.z);
      posAttr.needsUpdate = true;
      tetherLine.computeLineDistances();
      tetherLine.material.color.setHex(active.near ? 0xffd57a : 0xe2b16e);

      if (tipEl) tipEl.classList.toggle('is-near', !!active.near);
    } else if (guideGroup) {
      guideGroup.visible = false;
      if (tipEl) tipEl.classList.remove('is-near');
    }

    /* Snap shockwaves & sparks */
    for (var si = shockwaves.length - 1; si >= 0; si--) {
      var w = shockwaves[si];
      w.age += dt;
      var k = w.age / w.dur;
      if (k >= 1) {
        ctx.scene.remove(w.mesh);
        w.mesh.geometry.dispose();
        w.mesh.material.dispose();
        shockwaves.splice(si, 1);
      } else {
        var sc = 1 + k * 4.2;
        w.mesh.scale.set(sc, sc, sc);
        w.mesh.material.opacity = (1 - k) * 0.85;
      }
    }
    for (var pi = sparks.length - 1; pi >= 0; pi--) {
      var sp = sparks[pi];
      sp.age += dt;
      var pk = sp.age / sp.dur;
      if (pk >= 1) {
        ctx.scene.remove(sp.pts);
        sp.pts.geometry.dispose();
        sp.pts.material.dispose();
        sparks.splice(pi, 1);
      } else {
        var sa = sp.pts.geometry.attributes.position.array;
        for (var j = 0; j < sp.vels.length; j++) {
          sp.vels[j].y -= 6.5 * dt;
          sa[j * 3] += sp.vels[j].x * dt;
          sa[j * 3 + 1] += sp.vels[j].y * dt;
          sa[j * 3 + 2] += sp.vels[j].z * dt;
        }
        sp.pts.geometry.attributes.position.needsUpdate = true;
        sp.pts.material.opacity = 1 - pk;
      }
    }
  }
})(window);
