/*!
 * BridgeConfig — 北涧桥共享几何常量与静态合批工具（Three.js r128 / 零外部依赖）
 *
 * 挂 window.BridgeConfig：
 *   - DIMS / SAN / WU / ROWS / SEC_SAN / SEC_WU：全桥实测尺寸单一数据源
 *   - deckY(x) / camberAt(x)：桥面抛物线起拱函数
 *   - batchGroup(THREE, root, opts)：按 (material, shadow, visible, bucket) 合批静态 BufferGeometry，
 *     显著降低 draw calls（目标 ≤ 300），同时保留 LineSegments、InstancedMesh 与 userData.noMerge 节点。
 */
(function (global) {
  'use strict';

  var DIMS = {
    X: 14.5,             // 半跨 29 / 2
    HALF_LEN: 25.935,    // 全长 51.87 / 2
    BAY: 2.5935,         // 20 间均分
    FRAME_HALF: 23.70,   // 20 间净长 47.40 / 2
    FRAME_BAY: 2.37,     // 21 榀步距
    Y0: 1.10,            // 起拱点（实测 1.10）
    DECK_Y: 6.32,        // 桥面顶（中央最高点）
    CAMBER: 1.10         // 桥面起拱：中央比端部高 1.10 m
  };

  var SAN = [[-DIMS.X, DIMS.Y0], [-4.74, 5.90], [4.74, 5.90], [DIMS.X, DIMS.Y0]];
  var WU  = [[-DIMS.X, DIMS.Y0], [-9.48, 4.03], [-4.74, 5.54], [4.74, 5.54], [9.48, 4.03], [DIMS.X, DIMS.Y0]];
  var ROWS = {
    san: [-2.2, 0, 2.2],
    wu:  [-2.85, -1.42, 0, 1.42, 2.85]
  };
  var SEC_SAN = { w: 0.58, h: 0.40 };
  var SEC_WU  = { w: 0.44, h: 0.32 };

  function deckY(x) {
    var a = Math.min(Math.abs(x), DIMS.FRAME_HALF) / DIMS.FRAME_HALF;
    return DIMS.DECK_Y - DIMS.CAMBER * a * a;
  }

  function camberAt(x) {
    return deckY(x) - DIMS.DECK_Y;
  }

  /* ---- 轻量零依赖静态 BufferGeometry 合批 ---- */
  function mergeBufferGeometries(THREE, geos) {
    if (!geos || !geos.length) return null;
    var hasUv = true;
    var hasColor = true;
    var totalVerts = 0;
    var i, g, pos;

    for (i = 0; i < geos.length; i++) {
      g = geos[i];
      pos = g.attributes && g.attributes.position;
      if (!pos) return null;
      totalVerts += pos.count;
      if (!g.attributes.uv) hasUv = false;
      if (!g.attributes.color) hasColor = false;
    }
    if (totalVerts === 0) return null;

    var posArr = new Float32Array(totalVerts * 3);
    var normArr = new Float32Array(totalVerts * 3);
    var uvArr = hasUv ? new Float32Array(totalVerts * 2) : null;
    var colArr = hasColor ? new Float32Array(totalVerts * 3) : null;

    var offset = 0;
    for (i = 0; i < geos.length; i++) {
      g = geos[i];
      pos = g.attributes.position;
      var cnt = pos.count;
      if (!g.attributes.normal) g.computeVertexNormals();
      var norm = g.attributes.normal;

      posArr.set(pos.array, offset * 3);
      normArr.set(norm.array, offset * 3);
      if (hasUv) uvArr.set(g.attributes.uv.array, offset * 2);
      if (hasColor) {
        var col = g.attributes.color;
        if (col.itemSize === 3) {
          colArr.set(col.array, offset * 3);
        } else {
          for (var c = 0; c < cnt; c++) {
            colArr[(offset + c) * 3]     = col.getX(c);
            colArr[(offset + c) * 3 + 1] = col.getY(c);
            colArr[(offset + c) * 3 + 2] = col.getZ(c);
          }
        }
      }
      offset += cnt;
    }

    var merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    if (hasUv) merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    if (hasColor) merged.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    merged.computeBoundingSphere();
    return merged;
  }

  /**
   * 将 root 下的静态 Mesh 按 (material, shadow, visible, bucket) 合批，降低 draw calls。
   * 仅合并正行列式变换的普通 Mesh（自动跳过镜像负缩放、InstancedMesh、数组材质、noMerge 标记）。
   */
  function batchGroup(THREE, root, opts) {
    if (!THREE || !root) return 0;
    opts = opts || {};
    var bucketFn = typeof opts.bucketFn === 'function' ? opts.bucketFn : null;

    root.updateMatrixWorld(true);
    var invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    var localMat = new THREE.Matrix4();
    var buckets = Object.create(null);

    root.traverse(function (o) {
      if (!o || !o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
      if (!o.geometry || !o.geometry.isBufferGeometry) return;
      if (!o.material || Array.isArray(o.material)) return;
      if (o.morphTargetInfluences && o.morphTargetInfluences.length) return;
      if (o.userData && o.userData.noMerge) return;

      localMat.multiplyMatrices(invRoot, o.matrixWorld);
      if (localMat.determinant() <= 1e-9) return; // 跳过负缩放镜像网格，避免法线/绕序翻转

      var bTag = bucketFn ? String(bucketFn(o, localMat)) : '0';
      var key = bTag + '|' + o.material.uuid + '|' + (o.castShadow ? 1 : 0) + '|' + (o.receiveShadow ? 1 : 0) + '|' + (o.visible ? 1 : 0);
      if (!buckets[key]) {
        buckets[key] = {
          material: o.material,
          castShadow: !!o.castShadow,
          receiveShadow: !!o.receiveShadow,
          visible: !!o.visible,
          items: []
        };
      }
      buckets[key].items.push({ mesh: o, mat: localMat.clone() });
    });

    var saved = 0;
    var keys = Object.keys(buckets);
    for (var k = 0; k < keys.length; k++) {
      var b = buckets[keys[k]];
      if (b.items.length < 2) continue;

      var geos = [];
      for (var i = 0; i < b.items.length; i++) {
        var it = b.items[i];
        var g = it.mesh.geometry.index ? it.mesh.geometry.toNonIndexed() : it.mesh.geometry.clone();
        g.applyMatrix4(it.mat);
        geos.push(g);
      }

      var mergedGeo = mergeBufferGeometries(THREE, geos);
      for (var j = 0; j < geos.length; j++) geos[j].dispose();
      if (!mergedGeo) continue;

      var mergedMesh = new THREE.Mesh(mergedGeo, b.material);
      mergedMesh.castShadow = b.castShadow;
      mergedMesh.receiveShadow = b.receiveShadow;
      mergedMesh.visible = b.visible;
      mergedMesh.name = 'batched-' + k;
      root.add(mergedMesh);

      for (var r = 0; r < b.items.length; r++) {
        var orig = b.items[r].mesh;
        if (orig.children && orig.children.length) {
          // 保留挂在 Mesh 上的非 Mesh 子节点（例如线框 LineSegments）
          var keep = orig.children.slice();
          for (var c = 0; c < keep.length; c++) {
            keep[c].applyMatrix4(b.items[r].mat);
            root.add(keep[c]);
          }
        }
        if (orig.parent) orig.parent.remove(orig);
        if (orig.geometry && orig.geometry.dispose) orig.geometry.dispose();
      }
      saved += (b.items.length - 1);
    }
    return saved;
  }

  var API = {
    DIMS: DIMS,
    SAN: SAN,
    WU: WU,
    ROWS: ROWS,
    SEC_SAN: SEC_SAN,
    SEC_WU: SEC_WU,
    deckY: deckY,
    camberAt: camberAt,
    batchGroup: batchGroup
  };

  global.BridgeConfig = API;
  if (typeof module !== 'undefined' && module.exports) module.exports.BridgeConfig = API;
})(typeof window !== 'undefined' ? window : globalThis);
