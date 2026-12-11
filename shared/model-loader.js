/*!
 * shared/model-loader.js — Blender 导出的模型加载器
 *
 * 为什么不用 GLTFLoader：vendor 里只有 three 核心库 + OrbitControls，没有 loader。
 * 所以 Blender 侧用自定义二进制导出（shared/models/<name>.json + .bin）：
 *   JSON：每个网格的名字、材质标签、顶点数、索引数、各数组的字节偏移
 *   BIN ：Float32 位置 / Float32 法线 / Float32 UV / Uint32 索引，依次排列
 * 坐标已在导出时从 Blender 的 Z-up 转成 Three.js 的 Y-up。
 *
 * 用法：
 *   ModelLoader.load(THREE, 'shared/models/', 'dragon', { gold: matA, dark: matB })
 *     .then(function (group) { scene.add(group); });
 */
(function (global) {
  'use strict';

  var cache = {};      // name -> Promise<{group, meshes}>

  /**
   * @param {object} THREE
   * @param {string} baseUrl  结尾带斜杠
   * @param {string} name
   * @param {object} materials  材质标签 -> THREE.Material
   * @returns {Promise<{group: object, meshes: Array}>}
   */
  function load(THREE, baseUrl, name, materials) {
    if (cache[name]) return cache[name];

    var p = Promise.all([
      fetch(baseUrl + name + '.json').then(function (r) {
        if (!r.ok) throw new Error(name + '.json HTTP ' + r.status);
        return r.json();
      }),
      fetch(baseUrl + name + '.bin').then(function (r) {
        if (!r.ok) throw new Error(name + '.bin HTTP ' + r.status);
        return r.arrayBuffer();
      })
    ]).then(function (res) {
      var man = res[0], buf = res[1];
      var group = new THREE.Group();
      group.name = name;
      var meshes = [];
      for (var i = 0; i < man.meshes.length; i++) {
        var m = man.meshes[i];
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, m.pos, m.vcount * 3), 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(buf, m.nor, m.vcount * 3), 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, m.uv, m.vcount * 2), 2));
        geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, m.idx, m.icount), 1));
        geo.computeBoundingSphere();
        geo.computeBoundingBox();

        var mat = (materials && materials[m.material]) || null;
        var mesh = new THREE.Mesh(geo, mat || new THREE.MeshStandardMaterial({ color: 0xd8a848, roughness: 0.34, metalness: 0.78 }));
        mesh.name = m.name;
        mesh.castShadow = true;
        group.add(mesh);
        meshes.push(mesh);
      }
      return { group: group, meshes: meshes };
    });

    cache[name] = p;
    /* 失败不能进缓存：否则第二条路径（比如 ../shared/models/）会直接拿到
     * 同一个 rejected promise，永远加载不上。 */
    p.catch(function () { if (cache[name] === p) delete cache[name]; });
    return p;
  }

  function has(name) { return !!cache[name]; }

  global.ModelLoader = { load: load, has: has };
})(window);
