/*!
 * ShowcaseGLBLoader V27 — Full-Featured glTF 2.0 Binary (.glb) Loader for Three.js r128
 * Supports Blender 3.x / 4.x / 5.x & gltf-transform optimized (.glb) exports:
 *   - KHR_draco_mesh_compression (auto-loads official Draco JS decoder on demand!)
 *   - EXT_meshopt_compression (auto-loads MeshoptDecoder on demand!)
 *   - EXT_texture_webp (native WebP embedded textures!)
 *   - EXT_mesh_gpu_instancing (Three.js InstancedMesh!)
 *   - KHR_mesh_quantization, KHR_texture_transform, KHR_materials_unlit, KHR_materials_emissive_strength
 *   - Full node TRS / Matrix hierarchy, multi-primitive meshes, interleaved byteStride & sparse accessors
 * Exposes window.ShowcaseGLBLoader.load(THREE, url, onLoad, onError)
 */
(function (global) {
  'use strict';

  var COMPONENT_TYPES = {
    5120: { Array: Int8Array,    size: 1, maxVal: 127.0 },
    5121: { Array: Uint8Array,   size: 1, maxVal: 255.0 },
    5122: { Array: Int16Array,   size: 2, maxVal: 32767.0 },
    5123: { Array: Uint16Array,  size: 2, maxVal: 65535.0 },
    5125: { Array: Uint32Array,  size: 4, maxVal: 4294967295.0 },
    5126: { Array: Float32Array, size: 4, maxVal: 1.0 }
  };

  var TYPE_NUM_COMPS = {
    SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16
  };

  function resolveWrap(THREE, val) {
    if (val === 33071) return THREE.ClampToEdgeWrapping;
    if (val === 33648) return THREE.MirroredRepeatWrapping;
    return THREE.RepeatWrapping;
  }

  function resolveFilter(THREE, val, isMag) {
    if (val === 9728) return THREE.NearestFilter;
    if (val === 9729) return THREE.LinearFilter;
    if (isMag) return THREE.LinearFilter;
    if (val === 9984) return THREE.NearestMipmapNearestFilter;
    if (val === 9985) return THREE.LinearMipmapNearestFilter;
    if (val === 9986) return THREE.NearestMipmapLinearFilter;
    return THREE.LinearMipmapLinearFilter;
  }

  function decodeJSON(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return JSON.parse(new TextDecoder('utf-8').decode(bytes));
    }
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return JSON.parse(decodeURIComponent(escape(s)));
  }

  /* ---------- On-Demand External Script Loader (Only invoked when GLB uses Draco or Meshopt!) ---------- */
  function loadScriptFallback(urls, checkFn) {
    return new Promise(function (resolve, reject) {
      if (checkFn()) { resolve(); return; }
      var idx = 0;
      function tryNext() {
        if (checkFn()) { resolve(); return; }
        if (idx >= urls.length) {
          reject(new Error('无法加载解码器脚本（可能处于离线环境）'));
          return;
        }
        var url = urls[idx++];
        var s = document.createElement('script');
        s.src = url;
        s.async = true;
        var timer = setTimeout(function () {
          s.onload = s.onerror = null;
          tryNext();
        }, 5000);
        s.onload = function () {
          clearTimeout(timer);
          if (checkFn()) resolve();
          else tryNext();
        };
        s.onerror = function () {
          clearTimeout(timer);
          tryNext();
        };
        document.head.appendChild(s);
      }
      tryNext();
    });
  }

  var _dracoModulePromise = null;
  function ensureDracoDecoder() {
    if (_dracoModulePromise) return _dracoModulePromise;
    var urls = [
      '../prototype/vendor/draco_decoder.js',
      'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/gltf/draco_decoder.js',
      'https://unpkg.com/three@0.128.0/examples/js/libs/draco/gltf/draco_decoder.js',
      'https://www.gstatic.com/draco/versioned/decoders/1.5.7/draco_decoder.js'
    ];
    _dracoModulePromise = loadScriptFallback(urls, function () {
      return typeof global.DracoDecoderModule === 'function';
    }).then(function () {
      return new Promise(function (resolve, reject) {
        var settled = false;
        function finish(mod) {
          if (settled) return;
          settled = true;
          // Fix: Emscripten Draco Module keeps `.then` on itself, causing an infinite microtask freeze if passed directly to Promise resolve()!
          if (mod && typeof mod.then === 'function') {
            try { delete mod.then; } catch (e) { mod.then = undefined; }
          }
          resolve(mod);
        }
        try {
          var ret = global.DracoDecoderModule({
            onModuleLoaded: finish
          });
          if (ret && typeof ret.then === 'function') {
            ret.then(finish, reject);
          } else if (ret && ret.Decoder) {
            finish(ret);
          }
        } catch (e) {
          reject(e);
        }
      });
    }).catch(function (err) {
      _dracoModulePromise = null;
      throw new Error('该 GLB 使用了 Draco 压缩，但解码器加载失败（' + err.message + '）。请联网刷新，或在 Blender 导出时取消勾选「压缩 / Compression」');
    });
    return _dracoModulePromise;
  }

  var _meshoptPromise = null;
  function ensureMeshoptDecoder() {
    if (_meshoptPromise) return _meshoptPromise;
    var urls = [
      '../prototype/vendor/meshopt_decoder.js',
      'https://cdn.jsdelivr.net/npm/meshoptimizer@0.20.0/meshopt_decoder.js',
      'https://unpkg.com/meshoptimizer@0.20.0/meshopt_decoder.js'
    ];
    _meshoptPromise = loadScriptFallback(urls, function () {
      return !!(global.MeshoptDecoder && global.MeshoptDecoder.decodeGltfBuffer);
    }).then(function () {
      return global.MeshoptDecoder.ready ? global.MeshoptDecoder.ready.then(function () { return global.MeshoptDecoder; }) : global.MeshoptDecoder;
    }).catch(function (err) {
      _meshoptPromise = null;
      throw new Error('该 GLB 使用了 Meshopt 压缩，但解码器加载失败（' + err.message + '）。请联网刷新，或在 Blender 直接导出标准未压缩 .glb');
    });
    return _meshoptPromise;
  }

  function decodeDracoPrimitive(THREE, draco, compressedBytes, dracoExt, accessors) {
    var decoder = new draco.Decoder();
    var buffer = new draco.DecoderBuffer();
    var geo = new THREE.BufferGeometry();
    var dracoGeo = null;
    try {
      buffer.Init(new Int8Array(compressedBytes.buffer, compressedBytes.byteOffset, compressedBytes.byteLength), compressedBytes.byteLength);
      var geomType = decoder.GetEncodedGeometryType(buffer);
      var status;
      if (geomType === draco.TRIANGULAR_MESH) {
        dracoGeo = new draco.Mesh();
        status = decoder.DecodeBufferToMesh(buffer, dracoGeo);
      } else if (geomType === draco.POINT_CLOUD) {
        dracoGeo = new draco.PointCloud();
        status = decoder.DecodeBufferToPointCloud(buffer, dracoGeo);
      } else {
        throw new Error('未知的 Draco 几何类型');
      }
      if (!status.ok() || dracoGeo.ptr === 0) {
        throw new Error('Draco 解码失败: ' + status.error_msg());
      }

      var numPoints = dracoGeo.num_points();
      if (geomType === draco.TRIANGULAR_MESH) {
        var numFaces = dracoGeo.num_faces();
        var numIndices = numFaces * 3;
        var ia = new draco.DracoInt32Array();
        var indexArr = numPoints > 65535 ? new Uint32Array(numIndices) : new Uint16Array(numIndices);
        for (var fi = 0; fi < numFaces; fi++) {
          decoder.GetFaceFromMesh(dracoGeo, fi, ia);
          indexArr[fi * 3]     = ia.GetValue(0);
          indexArr[fi * 3 + 1] = ia.GetValue(1);
          indexArr[fi * 3 + 2] = ia.GetValue(2);
        }
        draco.destroy(ia);
        geo.setIndex(new THREE.BufferAttribute(indexArr, 1));
      }

      var attrMap = dracoExt.attributes || {};
      var hasNormal = false;
      var hasVC = false;
      var attrNames = Object.keys(attrMap);
      for (var ai = 0; ai < attrNames.length; ai++) {
        var sem = attrNames[ai];
        var uniqueId = attrMap[sem];
        var dAttr = decoder.GetAttributeByUniqueId(dracoGeo, uniqueId);
        if (!dAttr || dAttr.ptr === 0) continue;

        var numComp = dAttr.num_components();
        var numVals = numPoints * numComp;
        var arrF32 = new Float32Array(numVals);

        // Check if attribute is normalized integer (e.g. COLOR_0 uint8/uint16)
        var dType = dAttr.data_type ? dAttr.data_type() : 9;
        var dArr = new draco.DracoFloat32Array();
        decoder.GetAttributeFloatForAllPoints(dracoGeo, dAttr, dArr);
        for (var vi = 0; vi < numVals; vi++) {
          arrF32[vi] = dArr.GetValue(vi);
        }
        draco.destroy(dArr);

        // If vertex colors came in as 0..255 or 0..65535 integers, normalize to 0..1
        if (sem === 'COLOR_0' && (dType === 2 || dType === 4)) {
          var div = (dType === 2) ? 255.0 : 65535.0;
          for (var ci = 0; ci < numVals; ci++) arrF32[ci] = arrF32[ci] / div;
        }

        if (sem === 'POSITION') {
          geo.setAttribute('position', new THREE.BufferAttribute(arrF32, 3));
        } else if (sem === 'NORMAL') {
          geo.setAttribute('normal', new THREE.BufferAttribute(arrF32, 3));
          hasNormal = true;
        } else if (sem === 'TEXCOORD_0') {
          geo.setAttribute('uv', new THREE.BufferAttribute(arrF32, 2));
        } else if (sem === 'TEXCOORD_1') {
          geo.setAttribute('uv2', new THREE.BufferAttribute(arrF32, 2));
        } else if (sem === 'COLOR_0') {
          geo.setAttribute('color', new THREE.BufferAttribute(arrF32, numComp));
          hasVC = true;
        }
      }

      if (!geo.attributes.uv2 && geo.attributes.uv) {
        geo.setAttribute('uv2', geo.attributes.uv);
      }
      if (!hasNormal) {
        geo.computeVertexNormals();
      }
      return { geo: geo, hasVC: hasVC };
    } finally {
      if (dracoGeo) draco.destroy(dracoGeo);
      draco.destroy(buffer);
      draco.destroy(decoder);
    }
  }

  function parseGLB(THREE, arrayBuffer, baseUrl, onLoad, onError) {
    try {
      if (!arrayBuffer || arrayBuffer.byteLength < 20) {
        throw new Error('GLB 文件为空或格式不完整');
      }
      var dv = new DataView(arrayBuffer);
      var magic = dv.getUint32(0, true);
      if (magic !== 0x46546C67) {
        throw new Error('不是有效的二进制 .glb 文件 (magic mismatch)');
      }
      var version = dv.getUint32(4, true);
      if (version !== 2) {
        throw new Error('仅支持 glTF 2.0 (.glb)，当前版本: ' + version);
      }
      var totalLen = dv.getUint32(8, true);

      var json = null;
      var binChunk = null;
      var offset = 12;
      while (offset + 8 <= totalLen && offset + 8 <= arrayBuffer.byteLength) {
        var chunkLen = dv.getUint32(offset, true);
        var chunkType = dv.getUint32(offset + 4, true);
        var chunkStart = offset + 8;
        if (chunkType === 0x4E4F534A) {
          json = decodeJSON(new Uint8Array(arrayBuffer, chunkStart, chunkLen));
        } else if (chunkType === 0x004E4942) {
          binChunk = new Uint8Array(arrayBuffer, chunkStart, chunkLen);
        }
        offset = chunkStart + ((chunkLen + 3) & ~3);
      }
      if (!json) throw new Error('GLB 缺少 JSON 数据块');

      var extUsed = json.extensionsUsed || [];
      var extReq  = json.extensionsRequired || [];
      var needsDraco   = extUsed.indexOf('KHR_draco_mesh_compression') !== -1 || extReq.indexOf('KHR_draco_mesh_compression') !== -1;
      var needsMeshopt = extUsed.indexOf('EXT_meshopt_compression') !== -1 || extReq.indexOf('EXT_meshopt_compression') !== -1;

      if (extReq.indexOf('KHR_texture_basisu') !== -1) {
        throw new Error('该 GLB 使用了 KTX2/BasisU 压缩贴图，请在 Blender 导出时使用 PNG/JPEG/WebP 贴图');
      }

      var prepPromises = [];
      var dracoMod = null;
      var meshoptMod = null;
      if (needsDraco) {
        prepPromises.push(ensureDracoDecoder().then(function (m) { dracoMod = m; }));
      }
      if (needsMeshopt) {
        prepPromises.push(ensureMeshoptDecoder().then(function (m) { meshoptMod = m; }));
      }

      Promise.all(prepPromises).then(function () {
        buildSceneFromJSON(THREE, json, binChunk, baseUrl, dracoMod, meshoptMod, onLoad, onError);
      }).catch(function (err) {
        if (onError) onError(err);
      });
    } catch (err) {
      if (onError) onError(err);
    }
  }

  function buildSceneFromJSON(THREE, json, binChunk, baseUrl, dracoMod, meshoptMod, onLoad, onError) {
    try {
      var bufferViews = json.bufferViews || [];
      var accessors = json.accessors || [];
      var decodedBV = {};

      /* Pre-decompress any EXT_meshopt_compression bufferViews transparently! */
      if (meshoptMod) {
        for (var bvi = 0; bvi < bufferViews.length; bvi++) {
          var bv0 = bufferViews[bvi];
          var mExt = bv0 && bv0.extensions && bv0.extensions.EXT_meshopt_compression;
          if (mExt && binChunk) {
            var srcOff = mExt.byteOffset || 0;
            var srcSlice = new Uint8Array(binChunk.buffer, binChunk.byteOffset + srcOff, mExt.byteLength);
            var targetBuf = new Uint8Array(mExt.count * mExt.byteStride);
            meshoptMod.decodeGltfBuffer(targetBuf, mExt.count, mExt.byteStride, srcSlice, mExt.mode, mExt.filter || 'NONE');
            decodedBV[bvi] = targetBuf;
          }
        }
      }

      function getBufferViewSlice(bvIdx) {
        if (decodedBV[bvIdx]) return decodedBV[bvIdx];
        var bv = bufferViews[bvIdx];
        if (!bv || !binChunk) return null;
        var bOff = bv.byteOffset || 0;
        return new Uint8Array(binChunk.buffer, binChunk.byteOffset + bOff, bv.byteLength);
      }

      function readAccessor(accIdx, forceFloat) {
        var acc = accessors[accIdx];
        if (!acc) return null;
        var ct = COMPONENT_TYPES[acc.componentType];
        var numComp = TYPE_NUM_COMPS[acc.type];
        if (!ct || !numComp) return null;
        var count = acc.count;
        var normalized = !!acc.normalized;
        var elemSize = ct.size * numComp;
        var needFloat = forceFloat || normalized || acc.componentType === 5126;

        var outArray;
        if (acc.bufferView === undefined) {
          outArray = needFloat ? new Float32Array(count * numComp) : new ct.Array(count * numComp);
        } else {
          var bv = bufferViews[acc.bufferView];
          var slice = getBufferViewSlice(acc.bufferView);
          var accOff = acc.byteOffset || 0;
          var stride = bv.byteStride || elemSize;
          var absOff = slice.byteOffset + accOff;

          if (!needFloat && stride === elemSize && (absOff % ct.size === 0)) {
            outArray = new ct.Array(slice.buffer.slice(absOff, absOff + count * elemSize));
          } else {
            outArray = needFloat ? new Float32Array(count * numComp) : new ct.Array(count * numComp);
            var view = new DataView(slice.buffer, slice.byteOffset, slice.byteLength);
            var isSigned = (acc.componentType === 5120 || acc.componentType === 5122);
            for (var i = 0; i < count; i++) {
              var base = accOff + i * stride;
              for (var c = 0; c < numComp; c++) {
                var p = base + c * ct.size;
                var val;
                if (acc.componentType === 5126) val = view.getFloat32(p, true);
                else if (acc.componentType === 5123) val = view.getUint16(p, true);
                else if (acc.componentType === 5125) val = view.getUint32(p, true);
                else if (acc.componentType === 5121) val = view.getUint8(p);
                else if (acc.componentType === 5122) val = view.getInt16(p, true);
                else val = view.getInt8(p);

                if (normalized) {
                  val = isSigned ? Math.max(-1.0, val / ct.maxVal) : (val / ct.maxVal);
                }
                outArray[i * numComp + c] = val;
              }
            }
          }
        }

        if (acc.sparse && acc.sparse.count > 0) {
          var sp = acc.sparse;
          var sIdxSlice = getBufferViewSlice(sp.indices.bufferView);
          var sValSlice = getBufferViewSlice(sp.values.bufferView);
          var sIdxCt = COMPONENT_TYPES[sp.indices.componentType];
          if (sIdxSlice && sValSlice && sIdxCt) {
            var sdvIdx = new DataView(sIdxSlice.buffer, sIdxSlice.byteOffset, sIdxSlice.byteLength);
            var sdvVal = new DataView(sValSlice.buffer, sValSlice.byteOffset, sValSlice.byteLength);
            var idxOff = sp.indices.byteOffset || 0;
            var valOff = sp.values.byteOffset || 0;
            for (var si = 0; si < sp.count; si++) {
              var ip = idxOff + si * sIdxCt.size;
              var targetIdx = sp.indices.componentType === 5121 ? sdvIdx.getUint8(ip)
                : (sp.indices.componentType === 5123 ? sdvIdx.getUint16(ip, true) : sdvIdx.getUint32(ip, true));
              for (var sc = 0; sc < numComp; sc++) {
                var vp = valOff + (si * numComp + sc) * ct.size;
                var v = acc.componentType === 5126 ? sdvVal.getFloat32(vp, true)
                  : (acc.componentType === 5123 ? sdvVal.getUint16(vp, true) : sdvVal.getUint8(vp));
                outArray[targetIdx * numComp + sc] = normalized ? (v / ct.maxVal) : v;
              }
            }
          }
        }

        return { array: outArray, itemSize: numComp, count: count };
      }

      /* ---------- 2. Embedded Textures & Samplers (PNG / JPEG / WebP!) ---------- */
      var gltfTextures = json.textures || [];
      var gltfImages = json.images || [];
      var gltfSamplers = json.samplers || [];
      var texCache = {};
      var pendingImages = 0;
      var decodedTexCount = 0;
      var builtScene = null;
      var finished = false;
      var stats = { meshes: 0, triangles: 0, textures: 0, extensionsUsed: json.extensionsUsed || [] };

      function tryFinish() {
        if (!finished && builtScene && pendingImages <= 0) {
          finished = true;
          stats.textures = decodedTexCount;
          if (onLoad) onLoad({ scene: builtScene, json: json, stats: stats });
        }
      }

      function getTexture(texInfo, isSRGB) {
        if (!texInfo || texInfo.index === undefined) return null;
        var tDef = gltfTextures[texInfo.index];
        if (!tDef) return null;

        // Support EXT_texture_webp seamlessly (where tDef.source may be undefined!)
        var srcIdx = tDef.source;
        if (tDef.extensions && tDef.extensions.EXT_texture_webp && tDef.extensions.EXT_texture_webp.source !== undefined) {
          srcIdx = tDef.extensions.EXT_texture_webp.source;
        }
        if (srcIdx === undefined) return null;

        var cacheKey = texInfo.index + '_' + srcIdx + (isSRGB ? '_s' : '_l');
        var baseTex = texCache[cacheKey];

        if (!baseTex) {
          var imgDef = gltfImages[srcIdx];
          if (!imgDef) return null;
          var sampler = (tDef.sampler !== undefined) ? (gltfSamplers[tDef.sampler] || {}) : {};

          baseTex = new THREE.Texture();
          baseTex.flipY = false;
          baseTex.wrapS = resolveWrap(THREE, sampler.wrapS);
          baseTex.wrapT = resolveWrap(THREE, sampler.wrapT);
          baseTex.magFilter = resolveFilter(THREE, sampler.magFilter, true);
          baseTex.minFilter = resolveFilter(THREE, sampler.minFilter, false);
          baseTex.encoding = isSRGB ? THREE.sRGBEncoding : THREE.LinearEncoding;
          baseTex.anisotropy = 4;
          texCache[cacheKey] = baseTex;

          var img = new Image();
          img.crossOrigin = 'anonymous';
          var objUrl = null;
          pendingImages++;

          img.onload = function () {
            baseTex.image = img;
            baseTex.needsUpdate = true;
            decodedTexCount++;
            if (objUrl) {
              try { URL.revokeObjectURL(objUrl); } catch (e) {}
            }
            pendingImages--;
            tryFinish();
          };
          img.onerror = function () {
            if (objUrl) {
              try { URL.revokeObjectURL(objUrl); } catch (e) {}
            }
            pendingImages--;
            tryFinish();
          };

          if (imgDef.bufferView !== undefined) {
            var bytes = getBufferViewSlice(imgDef.bufferView);
            var blob = new Blob([bytes], { type: imgDef.mimeType || 'image/png' });
            objUrl = URL.createObjectURL(blob);
            img.src = objUrl;
          } else if (imgDef.uri) {
            img.src = /^data:|^https?:|^\//.test(imgDef.uri) ? imgDef.uri : (baseUrl + imgDef.uri);
          } else {
            pendingImages--;
          }
        }

        var xf = texInfo.extensions && texInfo.extensions.KHR_texture_transform;
        if (xf) {
          var cloned = baseTex.clone();
          cloned.flipY = false;
          if (xf.offset) cloned.offset.set(xf.offset[0] || 0, xf.offset[1] || 0);
          if (xf.scale) cloned.repeat.set(xf.scale[0] !== undefined ? xf.scale[0] : 1, xf.scale[1] !== undefined ? xf.scale[1] : 1);
          if (xf.rotation) cloned.rotation = xf.rotation;
          if (!baseTex.image) {
            var checkInt = setInterval(function () {
              if (baseTex.image) {
                cloned.image = baseTex.image;
                cloned.needsUpdate = true;
                clearInterval(checkInt);
              }
            }, 60);
            setTimeout(function () { clearInterval(checkInt); }, 8000);
          }
          return cloned;
        }
        return baseTex;
      }

      /* ---------- 3. PBR Materials ---------- */
      var gltfMats = json.materials || [];
      var matCache = {};
      var defaultMat = new THREE.MeshStandardMaterial({ color: 0xd8d0c4, roughness: 0.78, metalness: 0.05 });

      function getMaterial(matIdx, hasVertexColors) {
        var key = (matIdx === undefined ? -1 : matIdx) + (hasVertexColors ? '_vc' : '');
        if (matCache[key]) return matCache[key];
        if (matIdx === undefined || !gltfMats[matIdx]) {
          var dm = defaultMat.clone();
          if (hasVertexColors) dm.vertexColors = true;
          matCache[key] = dm;
          return dm;
        }

        var md = gltfMats[matIdx];
        var pbr = md.pbrMetallicRoughness || {};
        var isUnlit = !!(md.extensions && md.extensions.KHR_materials_unlit);
        var bcf = pbr.baseColorFactor || [1, 1, 1, 1];
        var mat;

        if (isUnlit) {
          mat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(bcf[0], bcf[1], bcf[2])
          });
        } else {
          mat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(bcf[0], bcf[1], bcf[2]),
            metalness: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 1.0,
            roughness: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 1.0
          });
        }
        mat.name = md.name || ('glb_mat_' + matIdx);
        mat.opacity = bcf[3] !== undefined ? bcf[3] : 1.0;

        if (pbr.baseColorTexture) {
          mat.map = getTexture(pbr.baseColorTexture, true);
        }
        if (!isUnlit) {
          if (pbr.metallicRoughnessTexture) {
            var mrTex = getTexture(pbr.metallicRoughnessTexture, false);
            mat.metalnessMap = mrTex;
            mat.roughnessMap = mrTex;
          }
          if (md.normalTexture) {
            mat.normalMap = getTexture(md.normalTexture, false);
            var ns = md.normalTexture.scale !== undefined ? md.normalTexture.scale : 1.0;
            mat.normalScale = new THREE.Vector2(ns, ns);
          }
          if (md.occlusionTexture) {
            mat.aoMap = getTexture(md.occlusionTexture, false);
            mat.aoMapIntensity = md.occlusionTexture.strength !== undefined ? md.occlusionTexture.strength : 1.0;
          }
          if (md.emissiveFactor) {
            mat.emissive = new THREE.Color(md.emissiveFactor[0], md.emissiveFactor[1], md.emissiveFactor[2]);
          }
          if (md.emissiveTexture) {
            mat.emissiveMap = getTexture(md.emissiveTexture, true);
            if (!md.emissiveFactor) mat.emissive = new THREE.Color(0xffffff);
          }
          if (md.extensions && md.extensions.KHR_materials_emissive_strength) {
            mat.emissiveIntensity = md.extensions.KHR_materials_emissive_strength.emissiveStrength;
          }
        }

        var am = md.alphaMode || 'OPAQUE';
        if (am === 'MASK') {
          mat.alphaTest = md.alphaCutoff !== undefined ? md.alphaCutoff : 0.5;
          mat.transparent = false;
        } else if (am === 'BLEND') {
          mat.transparent = true;
          mat.depthWrite = false;
        }
        if (md.doubleSided) mat.side = THREE.DoubleSide;
        if (hasVertexColors) mat.vertexColors = true;

        matCache[key] = mat;
        return mat;
      }

      /* ---------- 4. Geometry & Primitive Builder (Standard + Draco + GPU Instancing!) ---------- */
      var gltfMeshes = json.meshes || [];
      var meshPrimCache = {};

      function getMeshPrimitives(meshIdx) {
        if (meshPrimCache[meshIdx]) return meshPrimCache[meshIdx];
        var mDef = gltfMeshes[meshIdx];
        var out = [];
        if (!mDef || !mDef.primitives) return out;

        for (var pi = 0; pi < mDef.primitives.length; pi++) {
          var prim = mDef.primitives[pi];
          var mode = prim.mode !== undefined ? prim.mode : 4;
          if (mode !== 4 && mode !== 5 && mode !== 6) continue;

          var geo = null;
          var hasVC = false;
          var dracoExt = prim.extensions && prim.extensions.KHR_draco_mesh_compression;

          if (dracoExt && dracoMod) {
            var compBytes = getBufferViewSlice(dracoExt.bufferView);
            var dec = decodeDracoPrimitive(THREE, dracoMod, compBytes, dracoExt, accessors);
            geo = dec.geo;
            hasVC = dec.hasVC;
          } else {
            var attrs = prim.attributes || {};
            if (attrs.POSITION === undefined) continue;

            geo = new THREE.BufferGeometry();
            var posD = readAccessor(attrs.POSITION, true);
            geo.setAttribute('position', new THREE.BufferAttribute(posD.array, 3));

            if (attrs.NORMAL !== undefined) {
              var nrmD = readAccessor(attrs.NORMAL, true);
              geo.setAttribute('normal', new THREE.BufferAttribute(nrmD.array, 3));
            }
            if (attrs.TEXCOORD_0 !== undefined) {
              var uvD = readAccessor(attrs.TEXCOORD_0, true);
              geo.setAttribute('uv', new THREE.BufferAttribute(uvD.array, 2));
            }
            if (attrs.TEXCOORD_1 !== undefined) {
              var uv2D = readAccessor(attrs.TEXCOORD_1, true);
              geo.setAttribute('uv2', new THREE.BufferAttribute(uv2D.array, 2));
            } else if (attrs.TEXCOORD_0 !== undefined) {
              geo.setAttribute('uv2', geo.attributes.uv);
            }
            if (attrs.COLOR_0 !== undefined) {
              var colD = readAccessor(attrs.COLOR_0, true);
              geo.setAttribute('color', new THREE.BufferAttribute(colD.array, colD.itemSize));
              hasVC = true;
            }

            if (prim.indices !== undefined) {
              var idxD = readAccessor(prim.indices, false);
              var idxArr = idxD.array;
              if (mode === 5 && idxArr.length >= 3) {
                var tri = [];
                for (var s = 0; s < idxArr.length - 2; s++) {
                  if (s % 2 === 0) tri.push(idxArr[s], idxArr[s + 1], idxArr[s + 2]);
                  else tri.push(idxArr[s + 1], idxArr[s], idxArr[s + 2]);
                }
                idxArr = new Uint32Array(tri);
              } else if (mode === 6 && idxArr.length >= 3) {
                var fan = [];
                for (var f = 1; f < idxArr.length - 1; f++) fan.push(idxArr[0], idxArr[f], idxArr[f + 1]);
                idxArr = new Uint32Array(fan);
              }
              geo.setIndex(new THREE.BufferAttribute(idxArr, 1));
            }

            if (attrs.NORMAL === undefined) {
              geo.computeVertexNormals();
            }
          }

          var mat = getMaterial(prim.material, hasVC);
          out.push({ geo: geo, mat: mat, name: mDef.name ? (mDef.name + '_' + pi) : ('prim_' + meshIdx + '_' + pi) });
        }
        meshPrimCache[meshIdx] = out;
        return out;
      }

      function buildMeshObject(meshIdx, instExt) {
        var prims = getMeshPrimitives(meshIdx);
        if (!prims.length) return new THREE.Group();

        // Support EXT_mesh_gpu_instancing!
        var instCount = 0;
        var tArr = null, rArr = null, sArr = null;
        if (instExt && instExt.attributes) {
          var ia = instExt.attributes;
          if (ia.TRANSLATION !== undefined) { var td = readAccessor(ia.TRANSLATION, true); tArr = td.array; instCount = td.count; }
          if (ia.ROTATION    !== undefined) { var rd = readAccessor(ia.ROTATION, true);    rArr = rd.array; instCount = Math.max(instCount, rd.count); }
          if (ia.SCALE       !== undefined) { var sd = readAccessor(ia.SCALE, true);       sArr = sd.array; instCount = Math.max(instCount, sd.count); }
        }

        var container = prims.length === 1 ? null : new THREE.Group();
        var mDef = gltfMeshes[meshIdx];
        if (container && mDef && mDef.name) container.name = mDef.name;

        for (var pi = 0; pi < prims.length; pi++) {
          var pr = prims[pi];
          var mesh;
          var triCount = pr.geo.index ? (pr.geo.index.count / 3) : (pr.geo.attributes.position ? pr.geo.attributes.position.count / 3 : 0);

          if (instCount > 0) {
            mesh = new THREE.InstancedMesh(pr.geo, pr.mat, instCount);
            var dummy = new THREE.Object3D();
            for (var ii = 0; ii < instCount; ii++) {
              if (tArr) dummy.position.set(tArr[ii * 3], tArr[ii * 3 + 1], tArr[ii * 3 + 2]);
              else dummy.position.set(0, 0, 0);
              if (rArr) dummy.quaternion.set(rArr[ii * 4], rArr[ii * 4 + 1], rArr[ii * 4 + 2], rArr[ii * 4 + 3]);
              else dummy.quaternion.set(0, 0, 0, 1);
              if (sArr) dummy.scale.set(sArr[ii * 3], sArr[ii * 3 + 1], sArr[ii * 3 + 2]);
              else dummy.scale.set(1, 1, 1);
              dummy.updateMatrix();
              mesh.setMatrixAt(ii, dummy.matrix);
            }
            mesh.instanceMatrix.needsUpdate = true;
            stats.triangles += Math.round(triCount * instCount);
          } else {
            mesh = new THREE.Mesh(pr.geo, pr.mat);
            stats.triangles += Math.round(triCount);
          }
          stats.meshes++;
          mesh.name = pr.name;
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          if (!container) return mesh;
          container.add(mesh);
        }
        return container || new THREE.Group();
      }

      /* ---------- 5. Scene Graph Hierarchy ---------- */
      var gltfNodes = json.nodes || [];

      function buildNode(nodeIdx) {
        var nd = gltfNodes[nodeIdx];
        if (!nd) return new THREE.Group();

        var instExt = nd.extensions && nd.extensions.EXT_mesh_gpu_instancing;
        var obj = (nd.mesh !== undefined) ? buildMeshObject(nd.mesh, instExt) : new THREE.Group();
        if (nd.name) obj.name = nd.name;

        if (nd.matrix && nd.matrix.length === 16) {
          var m4 = new THREE.Matrix4().fromArray(nd.matrix);
          m4.decompose(obj.position, obj.quaternion, obj.scale);
        } else {
          if (nd.translation) obj.position.set(nd.translation[0], nd.translation[1], nd.translation[2]);
          if (nd.rotation)    obj.quaternion.set(nd.rotation[0], nd.rotation[1], nd.rotation[2], nd.rotation[3]);
          if (nd.scale)       obj.scale.set(nd.scale[0], nd.scale[1], nd.scale[2]);
        }

        if (nd.children && nd.children.length) {
          for (var c = 0; c < nd.children.length; c++) {
            obj.add(buildNode(nd.children[c]));
          }
        }
        return obj;
      }

      var rootGroup = new THREE.Group();
      rootGroup.name = 'GLBSceneRoot';
      var sceneIdx = json.scene !== undefined ? json.scene : 0;
      var scDef = (json.scenes && json.scenes[sceneIdx]) || null;
      if (scDef && scDef.nodes) {
        for (var ni = 0; ni < scDef.nodes.length; ni++) {
          rootGroup.add(buildNode(scDef.nodes[ni]));
        }
      } else {
        for (var ai = 0; ai < gltfNodes.length; ai++) {
          rootGroup.add(buildNode(ai));
        }
      }

      builtScene = rootGroup;
      // Safety timeout so a single bad image never blocks completion
      setTimeout(function () {
        if (!finished) {
          pendingImages = 0;
          tryFinish();
        }
      }, 9000);
      tryFinish();
    } catch (err) {
      if (onError) onError(err);
    }
  }

  function loadGLB(THREE, url, onLoad, onError) {
    var baseUrl = url.substring(0, url.lastIndexOf('/') + 1);
    fetch(url, { cache: 'no-store' })
      .then(function (resp) {
        if (!resp.ok) {
          var e = new Error('HTTP ' + resp.status + ' (' + url + ')');
          e.httpStatus = resp.status;
          throw e;
        }
        return resp.arrayBuffer();
      })
      .then(function (buf) {
        parseGLB(THREE, buf, baseUrl, onLoad, onError);
      })
      .catch(function (err) {
        if (onError) onError(err);
      });
  }

  global.ShowcaseGLBLoader = {
    load: loadGLB,
    parse: parseGLB
  };
})(window);
