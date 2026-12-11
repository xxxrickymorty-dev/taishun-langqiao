/*!
 * shared/matte.js — 远景 matte 底板
 *
 * 用一张 180° 的远山照片（shared/tex/mountains.jpg）贴到圆柱上，替掉程序化的远山。
 *
 * 三个设计决定：
 *  1. 顶部天空做成透明渐变 —— 照片里是阴天灰白，和场景自己的天空（暮霭/夜灯）不是一回事。
 *     只留山脊当剪影，天空交给场景。
 *  2. 背面用镜像补 —— 照片只覆盖 180°，绕一圈用三角波映射，镜像接缝落在 +Z（主站机位背后）。
 *  3. 颜色跟着氛围走 —— MeshBasicMaterial + fog:false，由 setTint 按 mood 染色，
 *     否则夜灯场景里会挂着一张白天的山。
 */
(function (global) {
  'use strict';

  /**
   * @param {object} THREE
   * @param {object} [opt] radius(默认 300) height(默认 120) y0(默认 -25)
   *                      skyFrom(默认 0.68) skyTo(默认 0.60) 顶部透明渐变的起止（自上而下 0..1）
   * @returns {Promise<object>} THREE.Mesh
   */
  function create(THREE, opt) {
    opt = opt || {};
    /* 比例是算出来的：照片里山脊跨约 30° 仰角（180° 铺 3328px → 18.6px/°，山占 45% 高），
     * 但 3D 地形自己的远丘已经占了 12°，matte 的山必须高出它才露得出来。
     * 取 R=280 / H=195 / y0=-24：山脚落在 y≈5（被地形盖住），远峰到 y≈93（约 16° 仰角），
     * 代价是水平方向被拉宽约 1.7 倍 —— 远山本来就是长条形的横脊，可以接受。 */
    var R = opt.radius || 280;
    var H = opt.height || 195;
    var y0 = opt.y0 === undefined ? -24 : opt.y0;
    /* 顶部透明渐变：fy 是自上而下的比例。fy <= skyTop 全透明，>= skyBot 全不透明。
     * 照片里天空占顶部约 38%，第一道远山脊从 38–40% 开始，所以取 0.30 / 0.40。
     * （早先把两个界写反了，顶部 60% 全透明，山脊整片落在透明区里，等于没贴。） */
    var skyTop = opt.skyTop === undefined ? 0.30 : opt.skyTop;
    var skyBot = opt.skyBot === undefined ? 0.40 : opt.skyBot;
    var segs = 128;

    var geo = new THREE.BufferGeometry();
    var pos = [], uv = [], idx = [];
    for (var s = 0; s <= segs; s++) {
      var t = s / segs;
      // ang = t*2π + π：t=0.5 时 ang=0 即 -Z（主站机位看的方向），接缝落在 +Z
      var ang = t * Math.PI * 2 + Math.PI;
      var x = Math.sin(ang) * R, z = -Math.cos(ang) * R;
      // 三角波：0→1→0，绕一圈把 180° 的图镜像成 360°
      var tt = t < 0.5 ? t * 2 : (1 - t) * 2;
      pos.push(x, y0, z, x, y0 + H, z);
      uv.push(tt, 0, tt, 1);
    }
    for (var i = 0; i < segs; i++) {
      var a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);

    var mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      fog: false,
      transparent: true,
      depthWrite: false,
      toneMapped: true
    });

    var mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'MatteMountains';
    mesh.frustumCulled = false;
    mesh.renderOrder = -5;

    var paths = ['shared/tex/mountains.jpg', '../shared/tex/mountains.jpg'];
    return new Promise(function (resolve) {
      (function tryNext(i) {
        if (i >= paths.length) { resolve(mesh); return; }
        var img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = function () {
          var c = document.createElement('canvas');
          c.width = img.width; c.height = img.height;
          var g = c.getContext('2d');
          g.drawImage(img, 0, 0);
          // 顶部天空 → 透明渐变
          var id = g.getImageData(0, 0, c.width, c.height);
          var d = id.data;
          for (var y = 0; y < c.height; y++) {
            var fy = y / c.height;                       // 0 = 顶
            var al = fy <= skyTop ? 0 : (fy >= skyBot ? 255 : 255 * (fy - skyTop) / (skyBot - skyTop));
            if (al === 255) continue;
            for (var x = 0; x < c.width; x++) d[(y * c.width + x) * 4 + 3] = al;
          }
          g.putImageData(id, 0, 0);
          var tex = new THREE.CanvasTexture(c);
          tex.encoding = THREE.sRGBEncoding;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.anisotropy = 4;
          mat.map = tex;
          mat.needsUpdate = true;
          resolve(mesh);
        };
        img.onerror = function () { tryNext(i + 1); };
        img.src = paths[i];
      })(0);
    });
  }

  /** 按氛围染色。k 是整体亮度系数（夜灯要压得很暗）。 */
  function setTint(mesh, hex, k) {
    if (!mesh || !mesh.material) return;
    mesh.material.color.setHex(hex);
    if (k !== undefined) mesh.material.color.multiplyScalar(k);
  }

  global.Matte = { create: create, setTint: setTint };
})(window);
