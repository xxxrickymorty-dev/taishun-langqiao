/*!
 * shared/tex-loader.js — 外部贴图加载 + 品红抠像
 *
 * 生成的图常常没有真 alpha（模型只会画实色背景）。约定：
 *   背景用纯品红 #FF00FF —— 自然界没有这个颜色，抠得干净。
 *   若图片本身带透明通道，则原样使用，不做抠像。
 *
 * 用法：
 *   TexLoader.load(THREE, 'shared/tex/leaf_maple.png', { size: 1024, key: true, repeat: 1 })
 *     .then(function (tex) { material.map = tex; material.needsUpdate = true; })
 *     .catch(function () { /* 图不存在，用程序化贴图兜底 *\/ });
 */
(function (global) {
  'use strict';

  /** 品红抠像：品红度 m = min(r,b) - g。纯品红 m=255，纯绿 m≈-255。
   *  阈值必须留出红叶的空间：红枫 (220,50,60) 的 m 只有 10，
   *  早先用 -20..60 的斜坡会把整片红叶判成半透明（实测只剩 6% 不透明）。
   *  现取 m<=25 不透明、25..70 线性淡出、>70 全透明。 */
  function keyMagenta(data) {
    for (var i = 0; i < data.length; i += 4) {
      var r = data[i], g = data[i + 1], b = data[i + 2];
      var m = Math.min(r, b) - g;
      if (m >= 70) {
        data[i + 3] = 0;
      } else if (m > 25) {
        data[i + 3] = Math.round(255 * (70 - m) / 45);
        var k = m - 25;
        data[i] = Math.max(0, Math.round(r - k * 0.6));
        data[i + 2] = Math.max(0, Math.round(b - k * 0.6));
      }
    }
  }

  function hasRealAlpha(data) {
    for (var i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
    return false;
  }

  /**
   * @param {object} THREE
   * @param {string} url
   * @param {object} [opt] size(默认 1024) key(默认 true) repeat(默认 1) srgb(默认 true)
   * @returns {Promise<object>} THREE.Texture
   */
  function load(THREE, url, opt) {
    opt = opt || {};
    var size = opt.size || 1024;
    var wantKey = opt.key !== false;
    var repeat = opt.repeat === undefined ? 1 : opt.repeat;

    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          var c = document.createElement('canvas');
          c.width = c.height = size;
          var g = c.getContext('2d');
          g.clearRect(0, 0, size, size);
          g.drawImage(img, 0, 0, size, size);

          var imgData = g.getImageData(0, 0, size, size);
          var keyed = false;
          if (wantKey && !hasRealAlpha(imgData.data)) {
            keyMagenta(imgData.data);
            keyed = true;
          }
          g.putImageData(imgData, 0, 0);

          var tex = new THREE.CanvasTexture(c);
          tex.wrapS = tex.wrapT = (repeat === 1) ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
          tex.repeat.set(repeat, repeat);
          if (opt.srgb !== false) tex.encoding = THREE.sRGBEncoding;
          tex.anisotropy = 4;
          tex.needsUpdate = true;
          tex.userData = { keyed: keyed, source: url };
          resolve(tex);
        } catch (e) { reject(e); }
      };
      img.onerror = function () { reject(new Error('贴图加载失败：' + url)); };
      img.src = url;
    });
  }

  /** 目录里有没有这张图（HEAD 探测，失败静默） */
  function exists(url) {
    return fetch(url, { method: 'HEAD' }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }

  global.TexLoader = { load: load, exists: exists, keyMagenta: keyMagenta };
})(window);
