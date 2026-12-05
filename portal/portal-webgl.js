/*!
 * portal-webgl.js — Full-Bleed Real-Time 3D Woven-Timber Arch Shader Sculpture
 * Zero external assets; built strictly on local Three.js r128.
 */
(function (global) {
  'use strict';

  var api = {
    init: init,
    setMode: setMode,
    setExplode: setExplode,
    setScrollProgress: setScrollProgress,
    setPaused: setPaused
  };
  global.PortalWebGL = api;

  var state = {
    canvas: null,
    renderer: null,
    scene: null,
    camera: null,
    bridgeRoot: null,
    parts: [],
    beamUniforms: null,
    waterUniforms: null,
    flowUniforms: null,
    modeTargets: { ink: 0, blue: 0, stress: 0 },
    modeCurrent: { ink: 0, blue: 0, stress: 0 },
    explodeTarget: 0,
    explodeCurrent: 0,
    scrollTarget: 0,
    scrollCurrent: 0,
    pointer: { x: 0, y: 0, tx: 0, ty: 0 },
    inView: true,
    paused: false,
    fallback2D: false,
    rafId: 0,
    clockStart: performance.now()
  };

  /* Exact COORDS matching prototype/joints.js */
  var SAN = [
    [-14.5, 1.10],
    [-4.74, 5.90],
    [4.74, 5.90],
    [14.5, 1.10]
  ];
  var WU = [
    [-14.5, 1.10],
    [-9.48, 4.03],
    [-4.74, 5.54],
    [4.74, 5.54],
    [9.48, 4.03],
    [14.5, 1.10]
  ];
  var RIBS_SAN = [-2.2, 0, 2.2];
  var RIBS_WU = [-2.85, -1.42, 1.42, 2.85];

  var BEAM_VS = [
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'varying vec2 vUv;',
    'attribute float aPhase;',
    'varying float vPhase;',
    'void main() {',
    '  vUv = uv;',
    '  vPhase = aPhase;',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  vNormalW = normalize(mat3(modelMatrix) * normal);',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var BEAM_FS = [
    'uniform float uTime;',
    'uniform float uInk;',
    'uniform float uBlue;',
    'uniform float uStress;',
    'uniform vec3 uBaseColor;',
    'uniform vec3 uPointerW;',
    'uniform float uSystemKind;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'varying vec2 vUv;',
    'varying float vPhase;',

    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',

    'void main() {',
    '  vec3 N = normalize(vNormalW);',
    '  vec3 V = normalize(cameraPosition - vWorldPos);',
    '  vec3 L = normalize(vec3(0.55, 0.85, 0.42));',
    '  float ndl = max(dot(N, L), 0.0);',
    '  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.4);',

    /* Procedural wood grain + warm rim light */
    '  float grain = sin(vUv.x * 54.0 + sin(vUv.y * 16.0) * 2.5) * 0.07;',
    '  vec3 realCol = uBaseColor * (0.36 + 0.72 * ndl + grain);',
    '  realCol += vec3(0.95, 0.72, 0.42) * fres * 0.42;',

    /* Pointer interactive lantern highlight */
    '  float pDist = length(vWorldPos.xy - uPointerW.xy);',
    '  float glow = exp(-pDist * 0.22);',
    '  realCol += vec3(0.95, 0.72, 0.38) * glow * 0.28;',

    /* Ink wash shader */
    '  vec3 paperCol = vec3(0.92, 0.89, 0.82);',
    '  vec3 inkStroke = mix(paperCol * (0.32 + 0.5 * ndl), vec3(0.08, 0.06, 0.05), smoothstep(0.28, 0.75, fres));',
    '  if (uSystemKind > 0.5 && uSystemKind < 1.5) inkStroke = mix(inkStroke, vec3(0.76, 0.26, 0.19), 0.42 * (1.0 - fres));',

    /* Blueprint wireframe contour shader */
    '  float wire = max(step(0.91, fract(vUv.x * 12.0)), step(0.88, fract(vUv.y * 4.0)));',
    '  vec3 bpBase = mix(vec3(0.06, 0.14, 0.21), vec3(0.32, 0.72, 0.88), fres * 0.85 + wire * 0.55);',
    '  bpBase += vec3(0.92, 0.72, 0.36) * wire * 0.22;',

    /* Stress wave shader: traveling compression pulse from crown to banks */
    '  float crownDist = abs(vWorldPos.x) / 14.5;',
    '  float wave = 0.5 + 0.5 * sin(crownDist * 14.0 - uTime * 3.4 + vPhase * 2.0);',
    '  float heat = smoothstep(0.35, 0.98, wave);',
    '  vec3 stressCol = mix(vec3(0.14, 0.10, 0.08), mix(vec3(0.92, 0.62, 0.22), vec3(0.95, 0.28, 0.18), heat), 0.38 + 0.62 * heat);',
    '  stressCol += fres * vec3(0.98, 0.76, 0.42) * 0.45;',

    '  vec3 col = realCol;',
    '  col = mix(col, inkStroke, uInk);',
    '  col = mix(col, bpBase, uBlue);',
    '  col = mix(col, stressCol, uStress);',

    '  gl_FragColor = vec4(col, 0.96);',
    '}'
  ].join('\n');

  var WATER_VS = [
    'varying vec2 vUv;',
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vUv = uv;',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var WATER_FS = [
    'uniform float uTime;',
    'uniform float uInk;',
    'uniform float uBlue;',
    'uniform vec2 uMouseUv;',
    'varying vec2 vUv;',
    'varying vec3 vWorldPos;',

    'void main() {',
    '  float dMouse = length((vUv - uMouseUv) * vec2(2.2, 1.0));',
    '  float ripple = sin(dMouse * 38.0 - uTime * 3.8) * exp(-dMouse * 4.5);',
    '  float waveA = sin(vWorldPos.x * 0.65 + uTime * 1.1) * cos(vWorldPos.z * 0.9 - uTime * 0.8);',
    '  float waveB = sin(vWorldPos.x * 1.4 - uTime * 1.6 + vWorldPos.z * 0.5);',
    '  float crest = smoothstep(0.45, 0.95, waveA * 0.5 + waveB * 0.35 + ripple * 0.7);',

    '  vec3 baseDark = vec3(0.035, 0.030, 0.026);',
    '  vec3 sheen = mix(vec3(0.24, 0.17, 0.11), vec3(0.84, 0.62, 0.38), crest);',
    '  float centerBand = exp(-abs(vWorldPos.z) * 0.18) * exp(-abs(vWorldPos.x) * 0.055);',
    '  vec3 col = mix(baseDark, sheen, crest * (0.28 + 0.55 * centerBand));',

    '  vec3 bpWater = mix(vec3(0.04, 0.09, 0.13), vec3(0.28, 0.62, 0.78), crest * 0.45);',
    '  vec3 inkWater = mix(vec3(0.09, 0.08, 0.07), vec3(0.46, 0.42, 0.36), crest * 0.3);',
    '  col = mix(col, inkWater, uInk);',
    '  col = mix(col, bpWater, uBlue);',

    '  float edgeFade = smoothstep(32.0, 8.0, length(vWorldPos.xz));',
    '  gl_FragColor = vec4(col, edgeFade * 0.72);',
    '}'
  ].join('\n');

  var FLOW_VS = [
    'attribute float aSize;',
    'attribute float aKind;',
    'varying float vKind;',
    'uniform float uTime;',
    'void main() {',
    '  vKind = aKind;',
    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  gl_PointSize = aSize * (220.0 / max(1.0, -mv.z));',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var FLOW_FS = [
    'varying float vKind;',
    'uniform float uBlue;',
    'uniform float uStress;',
    'void main() {',
    '  float d = length(gl_PointCoord - vec2(0.5));',
    '  if (d > 0.5) discard;',
    '  float alpha = pow(1.0 - d * 2.0, 1.8);',
    '  vec3 gold = vec3(0.95, 0.74, 0.40);',
    '  vec3 cinn = vec3(0.90, 0.34, 0.24);',
    '  vec3 cyan = vec3(0.42, 0.85, 0.98);',
    '  vec3 c = vKind < 0.5 ? gold : cinn;',
    '  c = mix(c, cyan, uBlue * 0.85);',
    '  c = mix(c, vec3(1.0, 0.45, 0.26), uStress * 0.45);',
    '  gl_FragColor = vec4(c, alpha * 0.86);',
    '}'
  ].join('\n');

  function makeBeamMat(THREE, hex, systemKind) {
    var col = new THREE.Color(hex);
    return new THREE.ShaderMaterial({
      vertexShader: BEAM_VS,
      fragmentShader: BEAM_FS,
      transparent: true,
      uniforms: {
        uTime: state.beamUniforms.uTime,
        uInk: state.beamUniforms.uInk,
        uBlue: state.beamUniforms.uBlue,
        uStress: state.beamUniforms.uStress,
        uPointerW: state.beamUniforms.uPointerW,
        uBaseColor: { value: col },
        uSystemKind: { value: systemKind }
      }
    });
  }

  function addSegment(THREE, parent, p0, p1, z, radius, mat, system, explodeVec) {
    var a = new THREE.Vector3(p0[0], p0[1], z);
    var b = new THREE.Vector3(p1[0], p1[1], z);
    var dir = new THREE.Vector3().subVectors(b, a);
    var len = dir.length();
    var geo = new THREE.CylinderGeometry(radius, radius, len, 10, 1);
    var phases = new Float32Array(geo.attributes.position.count);
    var phaseVal = Math.abs(p0[0] + p1[0]) * 0.1;
    for (var i = 0; i < phases.length; i++) phases[i] = phaseVal;
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    var mesh = new THREE.Mesh(geo, mat);
    var mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    mesh.position.copy(mid);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(mesh);

    state.parts.push({
      mesh: mesh,
      restPos: mid.clone(),
      explodeDir: explodeVec.clone(),
      system: system
    });
  }

  function buildBridge(THREE) {
    var root = new THREE.Group();
    root.position.set(1.8, -0.5, 0);

    var matSan = makeBeamMat(THREE, 0xd8a363, 0.0);
    var matWu = makeBeamMat(THREE, 0xcf5238, 1.0);
    var matTie = makeBeamMat(THREE, 0x9b7952, 2.0);
    var matHead = makeBeamMat(THREE, 0x5c4734, 2.0);

    /* Abutment 牛头 beams */
    [-14.6, 14.6].forEach(function (ax, idx) {
      var geo = new THREE.BoxGeometry(1.5, 1.25, 7.1);
      var phases = new Float32Array(geo.attributes.position.count);
      geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
      var m = new THREE.Mesh(geo, matHead);
      var pos = new THREE.Vector3(ax, 0.72, 0);
      m.position.copy(pos);
      root.add(m);
      state.parts.push({
        mesh: m,
        restPos: pos,
        explodeDir: new THREE.Vector3(idx === 0 ? -2.2 : 2.2, -0.8, 0),
        system: 'head'
      });
    });

    /* System 1: 三节苗 (3 ribs, 3 segments) */
    RIBS_SAN.forEach(function (z) {
      for (var i = 0; i < SAN.length - 1; i++) {
        addSegment(
          THREE, root, SAN[i], SAN[i + 1], z, 0.24, matSan, 'san',
          new THREE.Vector3((SAN[i][0] + SAN[i + 1][0]) * 0.08, 1.85, z * 0.75)
        );
      }
    });

    /* System 2: 五节苗 (4 ribs, 5 segments) */
    RIBS_WU.forEach(function (z) {
      for (var i = 0; i < WU.length - 1; i++) {
        addSegment(
          THREE, root, WU[i], WU[i + 1], z, 0.19, matWu, 'wu',
          new THREE.Vector3((WU[i][0] + WU[i + 1][0]) * 0.06, -1.35, z * 0.95)
        );
      }
    });

    /* Transverse Cross-ties 横串 at nodes */
    [
      [-9.48, 4.03], [-4.74, 5.72], [4.74, 5.72], [9.48, 4.03]
    ].forEach(function (pt) {
      var geo = new THREE.CylinderGeometry(0.16, 0.16, 6.7, 10);
      geo.rotateX(Math.PI * 0.5);
      var phases = new Float32Array(geo.attributes.position.count);
      geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
      var tie = new THREE.Mesh(geo, matTie);
      var pos = new THREE.Vector3(pt[0], pt[1], 0);
      tie.position.copy(pos);
      root.add(tie);
      state.parts.push({
        mesh: tie,
        restPos: pos,
        explodeDir: new THREE.Vector3(pt[0] * 0.08, 0.65, 0),
        system: 'tie'
      });
    });

    /* Subtle wireframe ghost of the 20-bay corridor & double-eave roof */
    var pavGroup = new THREE.Group();
    var lineMat = new THREE.LineBasicMaterial({
      color: 0xd8a363,
      transparent: true,
      opacity: 0.22
    });
    var pts = [];
    // Deck rails & roof ridge
    pts.push(new THREE.Vector3(-18.2, 6.25, -2.9), new THREE.Vector3(18.2, 6.25, -2.9));
    pts.push(new THREE.Vector3(-18.2, 6.25, 2.9), new THREE.Vector3(18.2, 6.25, 2.9));
    pts.push(new THREE.Vector3(-18.2, 9.1, 0), new THREE.Vector3(-4.2, 9.1, 0));
    pts.push(new THREE.Vector3(4.2, 9.1, 0), new THREE.Vector3(18.2, 9.1, 0));
    // Central double-eave pavilion outline
    pts.push(new THREE.Vector3(-4.6, 9.6, 0), new THREE.Vector3(4.6, 9.6, 0));
    pts.push(new THREE.Vector3(-3.4, 11.1, 0), new THREE.Vector3(3.4, 11.1, 0));
    pts.push(new THREE.Vector3(-4.6, 9.6, 0), new THREE.Vector3(-3.4, 11.1, 0));
    pts.push(new THREE.Vector3(4.6, 9.6, 0), new THREE.Vector3(3.4, 11.1, 0));
    for (var col = -16; col <= 16; col += 4) {
      pts.push(new THREE.Vector3(col, 6.25, -2.9), new THREE.Vector3(col, 8.75, -2.9));
      pts.push(new THREE.Vector3(col, 6.25, 2.9), new THREE.Vector3(col, 8.75, 2.9));
      pts.push(new THREE.Vector3(col, 8.75, -2.9), new THREE.Vector3(col, 9.1, 0));
      pts.push(new THREE.Vector3(col, 8.75, 2.9), new THREE.Vector3(col, 9.1, 0));
    }
    var wireGeo = new THREE.BufferGeometry().setFromPoints(pts);
    pavGroup.add(new THREE.LineSegments(wireGeo, lineMat));
    var pavRest = new THREE.Vector3(0, 0, 0);
    root.add(pavGroup);
    state.parts.push({
      mesh: pavGroup,
      restPos: pavRest,
      explodeDir: new THREE.Vector3(0, 4.4, 0),
      system: 'pavilion'
    });

    state.bridgeRoot = root;
    state.scene.add(root);
  }

  function samplePolyline(poly, t) {
    var n = poly.length - 1;
    var scaled = Math.max(0, Math.min(0.9999, t)) * n;
    var idx = Math.floor(scaled);
    var u = scaled - idx;
    return [
      poly[idx][0] + (poly[idx + 1][0] - poly[idx][0]) * u,
      poly[idx][1] + (poly[idx + 1][1] - poly[idx][1]) * u
    ];
  }

  function buildParticles(THREE) {
    var flowCount = 340;
    var emberCount = 140;
    var total = flowCount + emberCount;
    var positions = new Float32Array(total * 3);
    var sizes = new Float32Array(total);
    var kinds = new Float32Array(total);
    var meta = [];

    for (var i = 0; i < total; i++) {
      if (i < flowCount) {
        var isWu = i % 2 === 1;
        var ribList = isWu ? RIBS_WU : RIBS_SAN;
        var z = ribList[i % ribList.length];
        var side = i % 4 < 2 ? -1 : 1; // from crown (0.5) toward left (0) or right (1)
        meta.push({
          type: 'flow',
          isWu: isWu,
          z: z,
          t: Math.random(),
          speed: (0.09 + Math.random() * 0.08) * side
        });
        sizes[i] = isWu ? 2.1 : 2.6;
        kinds[i] = isWu ? 1.0 : 0.0;
      } else {
        var x = (Math.random() - 0.5) * 34;
        var y = -1.5 + Math.random() * 12;
        var zz = (Math.random() - 0.5) * 14;
        meta.push({ type: 'ember', baseX: x, baseY: y, baseZ: zz, phase: Math.random() * 6.28 });
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = zz;
        sizes[i] = 1.6 + Math.random() * 1.4;
        kinds[i] = 0.0;
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));

    var mat = new THREE.ShaderMaterial({
      vertexShader: FLOW_VS,
      fragmentShader: FLOW_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: state.flowUniforms
    });

    var pts = new THREE.Points(geo, mat);
    state.bridgeRoot.add(pts);
    state.flowPoints = { geo: geo, meta: meta };
  }

  function updateParticles(dt, elapsed) {
    if (!state.flowPoints) return;
    var posAttr = state.flowPoints.geo.attributes.position;
    var arr = posAttr.array;
    var meta = state.flowPoints.meta;
    var exp = state.explodeCurrent;

    for (var i = 0; i < meta.length; i++) {
      var m = meta[i];
      if (m.type === 'flow') {
        m.t += m.speed * dt;
        if (m.t < 0.01) m.t = 0.5;
        if (m.t > 0.99) m.t = 0.5;
        var poly = m.isWu ? WU : SAN;
        var p = samplePolyline(poly, m.t);
        var dy = m.isWu ? -1.35 * exp : 1.85 * exp;
        var dz = m.isWu ? m.z * (1 + 0.95 * exp) : m.z * (1 + 0.75 * exp);
        arr[i * 3] = p[0];
        arr[i * 3 + 1] = p[1] + dy;
        arr[i * 3 + 2] = dz;
      } else {
        arr[i * 3] = m.baseX + Math.sin(elapsed * 0.35 + m.phase) * 0.6;
        arr[i * 3 + 1] = m.baseY + Math.cos(elapsed * 0.45 + m.phase) * 0.4;
        arr[i * 3 + 2] = m.baseZ;
      }
    }
    posAttr.needsUpdate = true;
  }

  function init2DFallback(canvas) {
    state.fallback2D = true;
    var ctx = canvas.getContext('2d');
    function draw2D() {
      if (state.inView && !state.paused && ctx) {
        var dpr = Math.min(global.devicePixelRatio || 1, 2);
        var w = canvas.clientWidth || 1280;
        var h = canvas.clientHeight || 720;
        if (canvas.width !== Math.floor(w * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        var t = (performance.now() - state.clockStart) * 0.001;
        var cx = w * 0.62;
        var cy = h * 0.64;
        var scale = Math.min(w, h) * 0.025;
        ctx.strokeStyle = 'rgba(216,163,99,0.75)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        SAN.forEach(function (p, i) {
          var x = cx + p[0] * scale;
          var y = cy - p[1] * scale + Math.sin(t + i) * 3;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        ctx.strokeStyle = 'rgba(207,82,56,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        WU.forEach(function (p, i) {
          var x = cx + p[0] * scale;
          var y = cy - p[1] * scale + Math.cos(t + i) * 3;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }
      state.rafId = requestAnimationFrame(draw2D);
    }
    state.rafId = requestAnimationFrame(draw2D);
  }

  function init(canvasEl) {
    if (!canvasEl) return;
    state.canvas = canvasEl;

    var THREE = global.THREE;
    if (!THREE) { init2DFallback(canvasEl); return; }

    try {
      var renderer = new THREE.WebGLRenderer({
        canvas: canvasEl,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);

      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(40, 1.6, 0.1, 140);
      camera.position.set(11.5, 8.8, 25.5);
      camera.lookAt(1.8, 3.6, 0);

      state.renderer = renderer;
      state.scene = scene;
      state.camera = camera;

      state.beamUniforms = {
        uTime: { value: 0 },
        uInk: { value: 0 },
        uBlue: { value: 0 },
        uStress: { value: 0 },
        uPointerW: { value: new THREE.Vector3(0, 4, 0) }
      };
      state.waterUniforms = {
        uTime: { value: 0 },
        uInk: { value: 0 },
        uBlue: { value: 0 },
        uMouseUv: { value: new THREE.Vector2(0.5, 0.5) }
      };
      state.flowUniforms = {
        uTime: { value: 0 },
        uBlue: { value: 0 },
        uStress: { value: 0 }
      };

      buildBridge(THREE);
      buildParticles(THREE);

      /* Water & Mist Plane */
      var waterGeo = new THREE.PlaneGeometry(66, 36, 1, 1);
      waterGeo.rotateX(-Math.PI * 0.5);
      var waterMat = new THREE.ShaderMaterial({
        vertexShader: WATER_VS,
        fragmentShader: WATER_FS,
        transparent: true,
        depthWrite: false,
        uniforms: state.waterUniforms
      });
      var water = new THREE.Mesh(waterGeo, waterMat);
      water.position.set(1.8, -1.65, 0);
      scene.add(water);

      function resize() {
        var w = canvasEl.clientWidth || global.innerWidth;
        var h = canvasEl.clientHeight || global.innerHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();
      }
      resize();
      global.addEventListener('resize', resize);

      global.addEventListener('pointermove', function (e) {
        var nx = (e.clientX / Math.max(1, global.innerWidth)) * 2 - 1;
        var ny = (e.clientY / Math.max(1, global.innerHeight)) * 2 - 1;
        state.pointer.tx = nx;
        state.pointer.ty = ny;
        state.waterUniforms.uMouseUv.value.set(
          Math.max(0, Math.min(1, e.clientX / Math.max(1, global.innerWidth))),
          Math.max(0, Math.min(1, 1 - e.clientY / Math.max(1, global.innerHeight)))
        );
      });

      if ('IntersectionObserver' in global) {
        var io = new IntersectionObserver(function (entries) {
          state.inView = entries[0].isIntersecting;
        }, { threshold: 0.02 });
        io.observe(canvasEl);
      }

      var lastT = performance.now();
      function animate(now) {
        state.rafId = requestAnimationFrame(animate);
        var dt = Math.min(0.05, (now - lastT) * 0.001);
        lastT = now;

        if (!state.inView || state.paused) return;

        var elapsed = (now - state.clockStart) * 0.001;
        state.pointer.x += (state.pointer.tx - state.pointer.x) * 0.06;
        state.pointer.y += (state.pointer.ty - state.pointer.y) * 0.06;

        state.explodeCurrent += (state.explodeTarget - state.explodeCurrent) * 0.1;
        state.scrollCurrent += (state.scrollTarget - state.scrollCurrent) * 0.1;

        ['ink', 'blue', 'stress'].forEach(function (k) {
          state.modeCurrent[k] += (state.modeTargets[k] - state.modeCurrent[k]) * 0.09;
        });

        state.beamUniforms.uTime.value = elapsed;
        state.beamUniforms.uInk.value = state.modeCurrent.ink;
        state.beamUniforms.uBlue.value = state.modeCurrent.blue;
        state.beamUniforms.uStress.value = state.modeCurrent.stress;
        state.beamUniforms.uPointerW.value.set(state.pointer.x * 14, 4 - state.pointer.y * 5, 0);

        state.waterUniforms.uTime.value = elapsed;
        state.waterUniforms.uInk.value = state.modeCurrent.ink;
        state.waterUniforms.uBlue.value = state.modeCurrent.blue;

        state.flowUniforms.uTime.value = elapsed;
        state.flowUniforms.uBlue.value = state.modeCurrent.blue;
        state.flowUniforms.uStress.value = state.modeCurrent.stress;

        /* Apply explode displacement */
        var exp = state.explodeCurrent;
        for (var i = 0; i < state.parts.length; i++) {
          var p = state.parts[i];
          p.mesh.position.set(
            p.restPos.x + p.explodeDir.x * exp,
            p.restPos.y + p.explodeDir.y * exp,
            p.restPos.z + p.explodeDir.z * exp
          );
        }

        /* Cinematic slow camera orbit + pointer parallax + scroll drift */
        var camAngle = Math.sin(elapsed * 0.18) * 0.14 + state.pointer.x * 0.18 + state.scrollCurrent * 0.32;
        var radius = 27.5 - state.scrollCurrent * 3.5;
        var baseCamX = Math.sin(camAngle + 0.38) * radius;
        var baseCamZ = Math.cos(camAngle + 0.38) * radius;
        camera.position.set(
          baseCamX,
          8.6 - state.pointer.y * 1.6 + Math.sin(elapsed * 0.25) * 0.35,
          baseCamZ
        );
        camera.lookAt(1.6, 3.6 - state.scrollCurrent * 1.4, 0);

        updateParticles(dt, elapsed);
        renderer.render(scene, camera);
      }

      state.rafId = requestAnimationFrame(animate);
    } catch (err) {
      init2DFallback(canvasEl);
    }
  }

  function setMode(mode) {
    state.modeTargets.ink = mode === 'ink' ? 1 : 0;
    state.modeTargets.blue = mode === 'blueprint' ? 1 : 0;
    state.modeTargets.stress = mode === 'stress' ? 1 : 0;
  }

  function setExplode(v) {
    state.explodeTarget = Math.max(0, Math.min(1, Number(v) || 0));
  }

  function setScrollProgress(v) {
    state.scrollTarget = Math.max(0, Math.min(1, Number(v) || 0));
  }

  function setPaused(p) {
    state.paused = !!p;
  }
})(window);
