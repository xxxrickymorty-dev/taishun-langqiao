/*!
 * shared/sky-hdr.js — Blender 烘焙的等距柱状 HDR 天空加载器
 *
 * 贴图由 Blender Cycles 的多重散射天空模型渲染（见 shared/sky/*.json 的元数据），
 * 存为 1024x512 的 RGB 半浮点裸数据（float16，小端，无文件头）。
 * 这里把它包成 THREE.DataTexture 并交给 PMREMGenerator 预滤波成 IBL 环境贴图。
 *
 * 为什么不用 RGBELoader：three r128 的 vendor 只有核心库，没有 loader。
 * 半浮点裸数据不需要解析，直接当 Uint16Array 读即可。
 *
 * 零外链、零依赖。两种用法：
 *   SkyHDR.load(THREE, renderer, baseUrl, name).then(function (env) { scene.environment = env.texture; });
 *   SkyHDR.get(name)  // 已加载则返回 { texture, meta }，否则 null
 */
(function (global) {
  'use strict';

  var W = 1024, H = 512, CH = 3;
  var cache = {};      // name -> { texture, meta }
  var pending = {};    // name -> Promise

  function toRGBAHalf(src) {
    var n = W * H;
    var dst = new Uint16Array(n * 4);
    var one = global.THREE.DataUtils.toHalfFloat(1.0);
    for (var i = 0, j = 0; i < n; i++, j += CH) {
      var o = i * 4;
      dst[o] = src[j]; dst[o + 1] = src[j + 1]; dst[o + 2] = src[j + 2]; dst[o + 3] = one;
    }
    return dst;
  }

  /**
   * @param {object} THREE     three.js 命名空间
   * @param {object} renderer  WebGLRenderer（PMREM 需要）
   * @param {string} baseUrl   贴图目录，结尾带斜杠，例如 '../shared/sky/'
   * @param {string} name      dusk | dawn | noon | night | cosmos
   * @returns {Promise<{texture: object, meta: object}>}
   */
  function load(THREE, renderer, baseUrl, name) {
    if (cache[name]) return Promise.resolve(cache[name]);
    if (pending[name]) return pending[name];

    var p = Promise.all([
      fetch(baseUrl + 'sky_' + name + '.bin').then(function (r) {
        if (!r.ok) throw new Error('sky_' + name + '.bin HTTP ' + r.status);
        return r.arrayBuffer();
      }),
      fetch(baseUrl + 'sky_' + name + '.json').then(function (r) { return r.json(); })
    ]).then(function (res) {
      var src = new Uint16Array(res[0]);
      if (src.length !== W * H * CH) {
        throw new Error('sky_' + name + ' 尺寸不符：' + src.length + ' != ' + (W * H * CH));
      }
      var tex = new THREE.DataTexture(toRGBAHalf(src), W, H, THREE.RGBAFormat, THREE.HalfFloatType);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.generateMipmaps = false;
      tex.flipY = false;          // Blender 像素数组第 0 行 = 天底，正好对应 v=0
      tex.needsUpdate = true;

      var pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      var rt = pmrem.fromEquirectangular(tex);
      tex.dispose();
      pmrem.dispose();

      var entry = { texture: rt.texture, renderTarget: rt, meta: res[1] };
      cache[name] = entry;
      delete pending[name];
      return entry;
    });

    pending[name] = p;
    return p;
  }

  function get(name) { return cache[name] || null; }

  global.SkyHDR = { load: load, get: get, WIDTH: W, HEIGHT: H };
})(window);
