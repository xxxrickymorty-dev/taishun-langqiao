/*!
 * shared/flora.js — 共享植被模块（交叉平面叶簇）
 *
 * 工坊原来用 ConeGeometry 三层锥 + IcosahedronGeometry 团，是一眼游戏引擎默认素材；
 * 大展用 4 片交叉平面 + 叶簇贴图，从任何角度看都是蓬松的树冠。
 * 这里把大展那套抽成共享模块，两边共用。
 *
 * 叶簇贴图：shared/tex/leaf_<variant>.png 存在就用真图（品红抠像），
 * 否则回退到程序化画布。所以贴图一到位，大展和工坊同时升级，不用改代码。
 */
(function (global) {
  'use strict';

  /* 4 片交叉平面 + 朝球面外的法线：阳光会自然包裹整个树冠，而不是每个平面各受各的光 */
  var _geo = null;
  function clusterGeo(THREE) {
    if (_geo) return _geo;
    var angs = [[0, 0, 0], [0, Math.PI / 3, 0.22], [0, -Math.PI / 3, -0.22], [Math.PI * 0.36, 0.4, 0]];
    var positions = [], normals = [], uvs = [], indices = [];
    var vOff = 0;
    angs.forEach(function (a) {
      var g = new THREE.PlaneBufferGeometry(1.0, 1.0);
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a[0], a[1], a[2])));
      var p = g.attributes.position, u = g.attributes.uv, idx = g.index;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        positions.push(x, y, z);
        var nv = new THREE.Vector3(x, y + 0.35, z).normalize();
        normals.push(nv.x, nv.y, nv.z);
        uvs.push(u.getX(i), u.getY(i));
      }
      for (var j = 0; j < idx.count; j++) indices.push(idx.getX(j) + vOff);
      vOff += p.count;
    });
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    out.setIndex(indices);
    _geo = out;
    return out;
  }

  var PALETTE = {
    camphor: ['#3d6b34', '#4f8442', '#2f5a2c'],
    maple:   ['#c8281c', '#e2552a', '#a01a14'],
    bamboo:  ['#5c9440', '#78ad52', '#467a32'],
    pine:    ['#2c5a3c', '#3a6e48', '#22462e']
  };

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* 程序化兜底贴图：叶片随机朝向、随机明暗，边缘留缝让轮廓破碎 */
  function proceduralLeaf(THREE, variant) {
    var S = 256, c = document.createElement('canvas');
    c.width = c.height = S;
    var g = c.getContext('2d');
    var rng = mulberry32(variant === 'maple' ? 55109 : (variant === 'bamboo' ? 88211 : 33401));
    g.clearRect(0, 0, S, S);
    var pal = PALETTE[variant] || PALETTE.camphor;
    var count = variant === 'bamboo' ? 46 : 84;
    for (var i = 0; i < count; i++) {
      var ang = rng() * Math.PI * 2;
      var rad = Math.pow(rng(), 0.58) * (S * 0.38);
      var x = S * 0.5 + Math.cos(ang) * rad, y = S * 0.5 + Math.sin(ang) * rad;
      var lw = variant === 'bamboo' ? 5 + rng() * 4 : 11 + rng() * 14;
      var lh = variant === 'bamboo' ? 28 + rng() * 20 : 18 + rng() * 18;
      var shade = 0.70 + rng() * 0.48;
      g.fillStyle = pal[(rng() * pal.length) | 0];
      g.globalAlpha = 0.96;
      g.save();
      g.translate(x, y);
      g.rotate(rng() * Math.PI * 2);
      g.scale(shade, shade);
      g.beginPath();
      if (variant === 'maple') {
        for (var k = 0; k < 5; k++) {
          var a2 = (k / 5) * Math.PI * 2 - Math.PI / 2;
          g.moveTo(0, 0);
          g.lineTo(Math.cos(a2 - 0.22) * lw * 0.42, Math.sin(a2 - 0.22) * lw * 0.42);
          g.lineTo(Math.cos(a2) * lw * 0.78, Math.sin(a2) * lw * 0.78);
          g.lineTo(Math.cos(a2 + 0.22) * lw * 0.42, Math.sin(a2 + 0.22) * lw * 0.42);
          g.closePath();
        }
      } else {
        g.moveTo(0, -lh * 0.5);
        g.quadraticCurveTo(lw * 0.65, 0, 0, lh * 0.5);
        g.quadraticCurveTo(-lw * 0.65, 0, 0, -lh * 0.5);
      }
      g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  var _tex = {};
  /** paths：按顺序尝试的 URL 列表，例如 ['../shared/tex/leaf_maple.png'] */
  function leafTex(THREE, variant, paths) {
    if (_tex[variant]) return _tex[variant];
    var tex = proceduralLeaf(THREE, variant);
    _tex[variant] = tex;
    if (global.TexLoader && paths && paths.length) {
      (function tryNext(i) {
        if (i >= paths.length) return;
        global.TexLoader.load(THREE, paths[i], { size: 512, key: true }).then(function (real) {
          tex.image = real.image;
          tex.wrapS = real.wrapS; tex.wrapT = real.wrapT;
          tex.repeat.copy(real.repeat);
          tex.encoding = real.encoding;
          tex.anisotropy = real.anisotropy;
          tex.needsUpdate = true;
          tex.userData = { realImage: true, source: paths[i] };
        }).catch(function () { tryNext(i + 1); });
      })(0);
    }
    return tex;
  }

  function foliageMaterial(THREE, tex) {
    return new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0.0,
      vertexColors: false
    });
  }

  /**
   * 造树。
   * @param {object} THREE
   * @param {Array}  plants  [{x,y,z,s,kind}]  kind: 'pine' | 'broad'
   * @param {object} [opt]  texPaths: {pine:[..], broad:[..]}
   * @returns {{group: object, foliage: object, trunks: object}}
   */
  function build(THREE, plants, opt) {
    opt = opt || {};
    var group = new THREE.Group();
    group.name = 'flora';
    var dummy = new THREE.Object3D();
    var col = new THREE.Color();
    var rng = mulberry32(7731);

    var pines = plants.filter(function (p) { return p.kind === 'pine'; });
    var broads = plants.filter(function (p) { return p.kind !== 'pine'; });

    function clustersFor(p) {
      var s = p.s, out = [];
      if (p.kind === 'pine') {
        // 针叶：三层向上收窄
        out.push({ dy: 2.2 * s, r: 2.0 * s, sq: 1.15 });
        out.push({ dy: 3.5 * s, r: 1.5 * s, sq: 1.15 });
        out.push({ dy: 4.6 * s, r: 1.0 * s, sq: 1.25 });
      } else {
        // 阔叶：主冠 + 两个偏冠，轮廓不对称
        out.push({ dx: 0, dy: 2.7 * s, dz: 0, r: 2.1 * s, sq: 0.92 });
        out.push({ dx: 1.05 * s, dy: 3.3 * s, dz: 0.35 * s, r: 1.45 * s, sq: 0.95 });
        out.push({ dx: -0.85 * s, dy: 3.1 * s, dz: -0.55 * s, r: 1.30 * s, sq: 0.95 });
      }
      return out;
    }

    function makeFoliage(list, variant, texPaths) {
      if (!list.length) return null;
      var total = 0;
      list.forEach(function (p) { total += clustersFor(p).length; });
      var tex = leafTex(THREE, variant, texPaths);
      var mesh = new THREE.InstancedMesh(clusterGeo(THREE), foliageMaterial(THREE, tex), total);
      var i = 0;
      list.forEach(function (p) {
        clustersFor(p).forEach(function (c) {
          dummy.position.set(p.x + (c.dx || 0), p.y + c.dy, p.z + (c.dz || 0));
          dummy.rotation.set(0, rng() * Math.PI * 2, 0);
          dummy.scale.set(c.r * 2, c.r * 2 * c.sq, c.r * 2);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          col.setStyle(PALETTE[variant][(rng() * 3) | 0]).multiplyScalar(0.86 + rng() * 0.3);
          mesh.setColorAt(i, col);
          i++;
        });
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      return mesh;
    }

    var pineMesh = makeFoliage(pines, 'pine', opt.texPaths && opt.texPaths.pine);
    if (pineMesh) { pineMesh.name = 'flora-pine'; group.add(pineMesh); }
    var broadMesh = makeFoliage(broads, 'camphor', opt.texPaths && opt.texPaths.broad);
    if (broadMesh) { broadMesh.name = 'flora-broad'; group.add(broadMesh); }

    // 树干
    if (plants.length) {
      var trunkGeo = new THREE.CylinderGeometry(0.11, 0.19, 1, 7, 1);
      var trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a7566, roughness: 0.92, metalness: 0.0 });
      /* 真树皮优先：shared/tex/bark_s.jpg。树干是单位圆柱，UV 0..1 沿高度铺开，
       * repeat (2,3) 让树皮纹理在细树干上不至于被拉成条纹。 */
      if (global.TexLoader) {
        var bp = ['shared/tex/bark_s.jpg', '../shared/tex/bark_s.jpg'];
        (function tryNext(i) {
          if (i >= bp.length) return;
          global.TexLoader.load(THREE, bp[i], { size: 512, key: false, repeat: 1 }).then(function (real) {
            trunkMat.map = real.image ? new THREE.CanvasTexture(real.image) : null;
            if (trunkMat.map) {
              trunkMat.map.wrapS = trunkMat.map.wrapT = THREE.RepeatWrapping;
              trunkMat.map.repeat.set(2, 3);
              trunkMat.map.encoding = THREE.sRGBEncoding;
              trunkMat.color.set(0xffffff);
              trunkMat.needsUpdate = true;
            }
          }).catch(function () { tryNext(i + 1); });
        })(0);
      }
      var trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, plants.length);
      trunkMesh.name = 'flora-trunks';
      plants.forEach(function (p, i) {
        var h = (p.kind === 'pine' ? 2.4 : 2.0) * p.s;
        dummy.position.set(p.x, p.y + h * 0.5, p.z);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.set(p.s, h, p.s);
        dummy.updateMatrix();
        trunkMesh.setMatrixAt(i, dummy.matrix);
      });
      trunkMesh.instanceMatrix.needsUpdate = true;
      trunkMesh.castShadow = true;
      group.add(trunkMesh);
    }

    return { group: group, foliage: [pineMesh, broadMesh].filter(Boolean), trunks: plants.length };
  }

  global.Flora = {
    clusterGeo: clusterGeo,
    leafTex: leafTex,
    build: build,
    PALETTE: PALETTE
  };
})(window);
