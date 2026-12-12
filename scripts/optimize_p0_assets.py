#!/usr/bin/env python3
"""
P0/P1/P2 资产、解码器、温控与架构一键优化脚本（编梁 · 北涧桥）

功能：
1. 下载官方 Draco 与 Meshopt 解码器到 prototype/vendor/，实现 100% 本地离线加载。
2. 修复 showcase/js/glb-loader.js 中 Emscripten Draco Module `.then` 引起的 Promise 微任务死循环卡死 Bug，
   并优化解码器 CDN 兜底顺序与超时时间（12s -> 5s）。
3. 视觉与降温降负优化：
   - showcase/js/app.js：DPR 上限 1.25、锁帧 60fps（避免 120/144Hz 屏幕空烧 GPU）、
     阴影改为纯事件驱动刷新（消除左侧地面树影随音乐闪烁并省去平时阴影 Pass）、
     水面倒影按时间节流（每 120ms 刷新且星海模式跳过）、切后台（document.hidden）暂停渲染；
   - showcase/js/bridge.js：修复灯笼与红绸因 `time * mMid` 相位跳变导致的鬼畜抖动，恢复舒缓微风轻摆；
   - showcase/js/atmosphere.js：空闲预热星海（cosmos）环境贴图与全景图，消除切入星海时的卡顿；
   - shared/zhejiang-music.js：卷积混响脉冲 2.4s -> 1.2s、调度定时器 25ms -> 50ms；
   - showcase/js/music-particles.js：主粒子 16000 -> 6000、爆发粒子 2400 -> 900。
4. P1/P2 架构与工坊优化：
   - prototype/index.html：接入 prototype/bridge-config.js、静态几何合批（draw calls ~1750 -> <=200）、移除废弃 stairs.js/model-loader.js 引用；
   - prototype/interior.js：三块匾额接入 shared/tex/plaque_0~2.png（离线 minitool 环境无 TexLoader 自动零请求回退）；
   - minitool/build_minitool.py：COPY_FILES 替换 stairs.js 为 bridge-config.js；
   - showcase/index.html：统一复用 ../shared/zhejiang-music.js 并删除重复的 showcase/js/audio.js。
5. 将 index.html / case.html 引用的高体积 PNG（assets/*.png）批量转为 WebP（宽 <= 1920px, quality=84），
   同时为非首屏图片补充 loading="lazy" decoding="async" 并切换引用为 .webp。

用法：
  python scripts/optimize_p0_assets.py              # 执行全部优化（保留原 PNG）
  python scripts/optimize_p0_assets.py --clean-png  # 转换 WebP 后删除已被替换的原 PNG 与未引用过渡图
  python scripts/optimize_p0_assets.py --skip-webp  # 仅修复/优化 JS 与本地化解码器
"""

import argparse
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR_DIR = ROOT / "prototype" / "vendor"
ASSETS_DIR = ROOT / "assets"

DECODERS = {
    "draco_decoder.js": [
        "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/gltf/draco_decoder.js",
        "https://unpkg.com/three@0.128.0/examples/js/libs/draco/gltf/draco_decoder.js",
        "https://www.gstatic.com/draco/versioned/decoders/1.5.7/draco_decoder.js",
    ],
    "meshopt_decoder.js": [
        "https://cdn.jsdelivr.net/npm/meshoptimizer@0.20.0/meshopt_decoder.js",
        "https://unpkg.com/meshoptimizer@0.20.0/meshopt_decoder.js",
    ],
}

HERO_AND_GALLERY_PNGS = [
    "bridge-full.png",
    "arch.png",
    "showcase-pavilion.png",
    "showcase-ink.png",
    "showcase-blueprint.png",
    "showcase-night.png",
]


def download_decoders() -> None:
    VENDOR_DIR.mkdir(parents=True, exist_ok=True)
    headers = {"User-Agent": "Mozilla/5.0"}
    for filename, urls in DECODERS.items():
        target = VENDOR_DIR / filename
        if target.exists() and target.stat().st_size > 10_000:
            print(f"[SKIP] 已存在本地解码器: {target.relative_to(ROOT)} ({target.stat().st_size / 1024:.1f} KB)")
            continue
        ok = False
        for url in urls:
            try:
                print(f"[GET] 正在下载 {filename} <- {url}")
                req = urllib.request.Request(url, headers=headers)
                with urllib.request.urlopen(req, timeout=20) as resp:
                    data = resp.read()
                if len(data) < 5_000:
                    raise ValueError(f"文件体积异常 ({len(data)} bytes)")
                target.write_bytes(data)
                print(f"[OK]  已保存 {target.relative_to(ROOT)} ({len(data) / 1024:.1f} KB)")
                ok = True
                break
            except Exception as exc:
                print(f"[WARN] 下载失败 ({exc})，尝试下一个镜像...")
        if not ok:
            print(f"[ERR] 无法下载 {filename}，请检查网络或代理后重试。", file=sys.stderr)


def patch_glb_loader() -> None:
    loader_path = ROOT / "showcase" / "js" / "glb-loader.js"
    if not loader_path.exists():
        print("[WARN] 未找到 showcase/js/glb-loader.js，跳过。")
        return
    src = loader_path.read_text(encoding="utf-8")
    updated = src

    updated = updated.replace("}, 12000);", "}, 5000);")

    old_urls = (
        "      '../prototype/vendor/draco_decoder.js',\n"
        "      'https://www.gstatic.com/draco/versioned/decoders/1.5.7/draco_decoder.js',\n"
        "      'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/gltf/draco_decoder.js',\n"
        "      'https://unpkg.com/three@0.128.0/examples/js/libs/draco/gltf/draco_decoder.js'"
    )
    new_urls = (
        "      '../prototype/vendor/draco_decoder.js',\n"
        "      'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/gltf/draco_decoder.js',\n"
        "      'https://unpkg.com/three@0.128.0/examples/js/libs/draco/gltf/draco_decoder.js',\n"
        "      'https://www.gstatic.com/draco/versioned/decoders/1.5.7/draco_decoder.js'"
    )
    updated = updated.replace(old_urls, new_urls)

    old_promise = """      return new Promise(function (resolve, reject) {
        try {
          var ret = global.DracoDecoderModule({
            onModuleLoaded: function (mod) { resolve(mod); }
          });
          if (ret && typeof ret.then === 'function') {
            ret.then(resolve, reject);
          } else if (ret && ret.Decoder) {
            resolve(ret);
          }
        } catch (e) {
          reject(e);
        }
      });"""

    new_promise = """      return new Promise(function (resolve, reject) {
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
      });"""

    updated = updated.replace(old_promise, new_promise)

    if updated != src:
        loader_path.write_text(updated, encoding="utf-8")
        print("[OK]  已修复 showcase/js/glb-loader.js（消除 Draco Promise 死循环卡死 + 优化 CDN 兜底）")
    else:
        print("[SKIP] showcase/js/glb-loader.js 已是最新配置")


def patch_showcase_perf() -> None:
    # 1. showcase/js/app.js: DPR 1.25 + 锁帧 60fps + 纯事件驱动阴影（消除树影闪烁）+ 120ms 倒影节流 + 切后台暂停
    app_path = ROOT / "showcase" / "js" / "app.js"
    if app_path.exists():
        src = app_path.read_text(encoding="utf-8")
        updated = src
        updated = updated.replace(
            "Math.min(window.devicePixelRatio || 1, 1.5)",
            "Math.min(window.devicePixelRatio || 1, 1.25)",
        )
        if "renderer.shadowMap.autoUpdate = false;" not in updated:
            updated = updated.replace(
                "  renderer.shadowMap.enabled = true;\n  renderer.shadowMap.type = THREE.PCFShadowMap;",
                "  renderer.shadowMap.enabled = true;\n  renderer.shadowMap.type = THREE.PCFShadowMap;\n  renderer.shadowMap.autoUpdate = false;\n  renderer.shadowMap.needsUpdate = true;",
                1,
            )
        # 替换旧版 10 帧阴影轮询为纯事件驱动 + 60fps 锁帧
        updated = updated.replace(
            "  var _shadowFrame = 0;\n  function animate() {\n    requestAnimationFrame(animate);\n    if (document.hidden) return;\n    if ((_shadowFrame++ % 10) === 0) renderer.shadowMap.needsUpdate = true;",
            "  function animate() {\n    requestAnimationFrame(animate);",
        )
        if "var _lastRenderMs = 0;" not in updated:
            updated = updated.replace(
                "  function animate() {\n    requestAnimationFrame(animate);",
                "  var _lastRenderMs = 0;\n  var _shadowDirtyFrames = 3;\n  function markShadowDirty() { _shadowDirtyFrames = 2; }\n  setTimeout(markShadowDirty, 1600);\n  setTimeout(markShadowDirty, 3500);\n  function animate() {\n    requestAnimationFrame(animate);\n    if (document.hidden) return;\n    var _nowMs = performance.now();\n    if (_nowMs - _lastRenderMs < 15.8) return;\n    _lastRenderMs = _nowMs;\n    if (_shadowDirtyFrames > 0) { renderer.shadowMap.needsUpdate = true; _shadowDirtyFrames--; }",
                1,
            )
        # 水面倒影按时间节流（每 120ms 刷新，星海模式跳过）
        updated = updated.replace("if ((reflFrameIdx++ % 4) !== 0) return;", "if ((reflFrameIdx++ % 2) !== 0) return;")
        if "var _lastReflMs = 0;" not in updated:
            updated = updated.replace(
                "  var reflFrameIdx = 0;\n  function renderPlanarReflection() {\n    if (camera.position.y < 0.08) return;\n    // Render planar creek reflection every 2nd frame (imperceptible on rippled water, cuts reflection GPU cost 50%!)\n    if ((reflFrameIdx++ % 2) !== 0) return;",
                "  var _lastReflMs = 0;\n  function renderPlanarReflection() {\n    if (camera.position.y < 0.08 || (atmo && atmo.getMood && atmo.getMood() === 'cosmos')) return;\n    var _rNow = performance.now();\n    if (_rNow - _lastReflMs < 120) return;\n    _lastReflMs = _rNow;",
                1,
            )
        if "atmo.setMood(m);\n    markShadowDirty();" not in updated:
            updated = updated.replace("atmo.setMood(m);", "atmo.setMood(m);\n    markShadowDirty();", 1)
        if "atmo.setSeason(s);\n    markShadowDirty();" not in updated:
            updated = updated.replace("atmo.setSeason(s);", "atmo.setSeason(s);\n    markShadowDirty();", 1)

        if updated != src:
            app_path.write_text(updated, encoding="utf-8")
            print("[OK]  已优化 showcase/js/app.js（60fps 锁帧 + 事件驱动阴影防闪烁 + 120ms 倒影节流 + 切后台暂停）")
        else:
            print("[SKIP] showcase/js/app.js 已是最新配置")

    # 2. showcase/js/bridge.js: 修复灯笼与红绸因 `time * mMid` 导致的鬼畜跳动
    bridge_path = ROOT / "showcase" / "js" / "bridge.js"
    if bridge_path.exists():
        src = bridge_path.read_text(encoding="utf-8")
        updated = src
        old_lan = """      for (var li = 0; li < lanterns.length; li++) {
        var lan = lanterns[li];
        var ph = lan.userData.phase;
        var lWave = kb > 0.002 ? Math.exp(-Math.pow((lan.position.x - activeNodeX) * 0.14, 2)) * (0.40 + mBass) : 0;
        var swayBoost = 1.0 + (mMid * 1.45 + lWave * 1.65) * kb;
        lan.rotation.z = Math.sin(time * (1.35 + mMid * 0.9) + ph) * 0.052 * swayBoost;
        lan.rotation.x = Math.cos(time * 1.05 + ph * 1.3) * 0.032 * swayBoost;
      }"""
        new_lan = """      for (var li = 0; li < lanterns.length; li++) {
        var lan = lanterns[li];
        var ph = lan.userData.phase;
        // Fixed gentle breeze frequency (never multiply `time` by fluctuating audio energy!)
        lan.rotation.z = Math.sin(time * 1.15 + ph) * 0.032;
        lan.rotation.x = Math.cos(time * 0.95 + ph * 1.3) * 0.020;
      }"""
        updated = updated.replace(old_lan, new_lan, 1)

        old_silk = """        sw.position.y = Math.sin(time * (1.4 + mMid * 1.1) + sph) * (0.018 + mMid * 0.045 * kb);
        sw.rotation.x = Math.sin(time * (1.65 + mHigh * 0.9) + sph) * (0.02 + mMid * 0.06 * kb);"""
        new_silk = """        sw.position.y = Math.sin(time * 1.25 + sph) * 0.016;
        sw.rotation.x = Math.sin(time * 1.45 + sph) * 0.018;"""
        updated = updated.replace(old_silk, new_silk, 1)

        if updated != src:
            bridge_path.write_text(updated, encoding="utf-8")
            print("[OK]  已修复 showcase/js/bridge.js（灯笼与红绸改为平滑微风轻摆，彻底消除鬼畜抖动）")
        else:
            print("[SKIP] showcase/js/bridge.js 已是最新配置")

    # 3. showcase/js/atmosphere.js: 空闲预热星海（cosmos）环境贴图与全景，消除切星海卡顿
    atm_path = ROOT / "showcase" / "js" / "atmosphere.js"
    if atm_path.exists():
        src = atm_path.read_text(encoding="utf-8")
        updated = src
        if "getEnvMap('cosmos')" not in updated:
            updated = updated.replace(
                "    if (env.ensureSeasonalTextures) env.ensureSeasonalTextures('autumn');",
                "    if (env.ensureSeasonalTextures) env.ensureSeasonalTextures('autumn');\n    setTimeout(function () { try { getEnvMap('cosmos'); ensurePanoLoaded('cosmos'); } catch (e) {} }, 1800);",
                1,
            )
        if updated != src:
            atm_path.write_text(updated, encoding="utf-8")
            print("[OK]  已优化 showcase/js/atmosphere.js（空闲预热星海环境贴图与全景，减少切星海卡顿）")
        else:
            print("[SKIP] showcase/js/atmosphere.js 已是最新配置")

    # 4. shared/zhejiang-music.js: 卷积混响 2.4s -> 1.2s + 调度周期 25ms -> 50ms
    audio_path = ROOT / "shared" / "zhejiang-music.js"
    if audio_path.exists():
        src = audio_path.read_text(encoding="utf-8")
        updated = src
        updated = updated.replace(
            "reverb.buffer = this._makeImpulse(2.4, 2.5);",
            "reverb.buffer = this._makeImpulse(1.2, 2.6);",
            1,
        )
        updated = updated.replace(
            "this._timer = setInterval(function () { self._schedulerTick(); }, 25);",
            "this._timer = setInterval(function () { self._schedulerTick(); }, 50);",
            1,
        )
        if updated != src:
            audio_path.write_text(updated, encoding="utf-8")
            print("[OK]  已优化 shared/zhejiang-music.js（混响 1.2s + 调度间隔 50ms，降低音频 CPU 占用）")
        else:
            print("[SKIP] shared/zhejiang-music.js 已是最新配置")

    # 5. showcase/js/music-particles.js: 降低粒子总数量，减轻半透明叠画 GPU 负载
    mp_path = ROOT / "showcase" / "js" / "music-particles.js"
    if mp_path.exists():
        src = mp_path.read_text(encoding="utf-8")
        updated = src
        updated = updated.replace("var MAIN_COUNT = 16000;", "var MAIN_COUNT = 6000;", 1)
        updated = updated.replace("var BURST_COUNT = 2400;", "var BURST_COUNT = 900;", 1)
        if updated != src:
            mp_path.write_text(updated, encoding="utf-8")
            print("[OK]  已优化 showcase/js/music-particles.js（主粒子 6000 + 爆发粒子 900）")
        else:
            print("[SKIP] showcase/js/music-particles.js 已是最新配置")


def convert_pngs_to_webp(max_width: int = 1920, quality: int = 84) -> list[str]:
    try:
        from PIL import Image
    except ImportError:
        print("[WARN] 未安装 Pillow，跳过 WebP 转换。可运行 `pip install pillow` 后重跑。", file=sys.stderr)
        return []

    converted: list[str] = []
    total_before = 0
    total_after = 0

    for name in HERO_AND_GALLERY_PNGS:
        src_path = ASSETS_DIR / name
        if not src_path.exists():
            continue
        dst_path = src_path.with_suffix(".webp")
        before = src_path.stat().st_size
        total_before += before

        with Image.open(src_path) as im:
            if im.width > max_width:
                ratio = max_width / im.width
                im = im.resize((max_width, int(im.height * ratio)), Image.Resampling.LANCZOS)
            if im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGBA")
            im.save(dst_path, "WEBP", quality=quality, method=6)

        after = dst_path.stat().st_size
        total_after += after
        converted.append(name)
        print(f"[WEBP] {name}: {before / 1024 / 1024:.2f} MB -> {dst_path.name}: {after / 1024:.0f} KB")

    if converted:
        saved_mb = (total_before - total_after) / 1024 / 1024
        print(f"[OK]  共转换 {len(converted)} 张展示图，累计节省 {saved_mb:.2f} MB")
    return converted


def patch_html_images(converted_pngs: list[str]) -> None:
    converted_set = set(converted_pngs)
    for html_name in ("index.html", "case.html"):
        html_path = ROOT / html_name
        if not html_path.exists():
            continue
        src = html_path.read_text(encoding="utf-8")
        updated = src

        def add_lazy(match: re.Match) -> str:
            tag = match.group(0)
            if "fetchpriority=" in tag:
                return tag
            if "loading=" not in tag:
                tag = tag[:-1] + ' loading="lazy">'
            if "decoding=" not in tag:
                tag = tag[:-1] + ' decoding="async">'
            return tag

        updated = re.sub(r'<img\b[^>]*src="assets/[^"]+"[^>]*>', add_lazy, updated)

        for png_name in converted_set:
            webp_name = Path(png_name).with_suffix(".webp").name
            updated = updated.replace(f"assets/{png_name}", f"assets/{webp_name}")

        if updated != src:
            html_path.write_text(updated, encoding="utf-8")
            print(f"[OK]  已更新 {html_name} 图片懒加载与 WebP 引用")
        else:
            print(f"[SKIP] {html_name} 无需变更")


def patch_p1_p2_architecture() -> None:
    """应用 P1/P2 架构与性能补丁：工坊合批与解耦、匾额实拍贴图、minitool 同步、音频统一。"""
    # 1. prototype/index.html: 接入 bridge-config.js、移除 stairs.js/model-loader.js、启用静态几何合批
    proto_html = ROOT / "prototype" / "index.html"
    if proto_html.exists():
        src = proto_html.read_text(encoding="utf-8")
        upd = src

        old_scripts = (
            '<script src="../shared/model-loader.js"></script>\n'
            '<script src="environment.js"></script>\n'
            '<script src="joints.js"></script>\n'
            '<script src="stairs.js"></script>'
        )
        new_scripts = (
            '<script src="bridge-config.js"></script>\n'
            '<script src="environment.js"></script>\n'
            '<script src="joints.js"></script>'
        )
        if old_scripts in upd:
            upd = upd.replace(old_scripts, new_scripts, 1)

        old_dims = (
            '  const X = 14.5;              // 半跨 29 / 2\n'
            '  const HALF_LEN = 25.935;     // 51.87 / 2\n'
            '  const BAY = 2.5935;          // 20 间\n'
            '  const FRAME_HALF = 23.70;    // 20 间净长 47.40 / 2\n'
            '  const FRAME_BAY = 2.37;      // 21 榀\n'
            '  const Y0 = 1.10;             // 起拱点（实测 1.10）\n'
            '  const DECK_Y = 6.32;         // 桥面顶（中央最高点）\n'
            '  const CAMBER = 1.10;         // 桥面起拱：中央比端部高 1.10 m，廊屋跟着一起弯'
        )
        new_dims = (
            '  const CFG = (window.BridgeConfig && window.BridgeConfig.DIMS) || {};\n'
            '  const X = CFG.X || 14.5;                  // 半跨 29 / 2\n'
            '  const HALF_LEN = CFG.HALF_LEN || 25.935;  // 51.87 / 2\n'
            '  const BAY = CFG.BAY || 2.5935;            // 20 间\n'
            '  const FRAME_HALF = CFG.FRAME_HALF || 23.70; // 20 间净长 47.40 / 2\n'
            '  const FRAME_BAY = CFG.FRAME_BAY || 2.37;  // 21 榀\n'
            '  const Y0 = CFG.Y0 || 1.10;                // 起拱点（实测 1.10）\n'
            '  const DECK_Y = CFG.DECK_Y || 6.32;        // 桥面顶（中央最高点）\n'
            '  const CAMBER = CFG.CAMBER || 1.10;        // 桥面起拱：中央比端部高 1.10 m，廊屋跟着一起弯'
        )
        if old_dims in upd:
            upd = upd.replace(old_dims, new_dims, 1)

        old_bh = (
            '          const bh = window.BridgeHead.build(T, {corner: c.corner, baseDepth: c.baseDepth, hidden: !instant});\n'
            '          bh.group.position.set(c.x, BridgeHead.floorY, c.z);'
        )
        new_bh = (
            '          const bh = window.BridgeHead.build(T, {corner: c.corner, baseDepth: c.baseDepth, hidden: !instant});\n'
            '          if(window.BridgeConfig && window.BridgeConfig.batchGroup){\n'
            '            (bh.parts || []).forEach(function(p){ window.BridgeConfig.batchGroup(T, p); });\n'
            '          }\n'
            '          bh.group.position.set(c.x, BridgeHead.floorY, c.z);'
        )
        if old_bh in upd and 'BridgeConfig.batchGroup(T, p)' not in upd:
            upd = upd.replace(old_bh, new_bh, 1)

        old_it = (
            '        const it = window.BridgeInterior.build(T, {});\n'
            '        bendToCamber(it.group);            // 神龛、坐凳、匾额跟着拱背弯\n'
            '        galleryGroups.interior.add(it.group);'
        )
        new_it = (
            '        const it = window.BridgeInterior.build(T, {});\n'
            '        bendToCamber(it.group);            // 神龛、坐凳、匾额跟着拱背弯\n'
            '        if(window.BridgeConfig && window.BridgeConfig.batchGroup){\n'
            '          (it.parts || []).forEach(function(p){ window.BridgeConfig.batchGroup(T, p); });\n'
            '        }\n'
            '        galleryGroups.interior.add(it.group);'
        )
        if old_it in upd:
            upd = upd.replace(old_it, new_it, 1)

        old_end = (
            "    add('pav', gblock(0, 12.13, 0, 1.1, .30, .30, MAT_HEAD));                            // 脊饰\n\n"
            "    bridge.add(gallery);\n"
            "  }"
        )
        new_end = (
            "    add('pav', gblock(0, 12.13, 0, 1.1, .30, .30, MAT_HEAD));                            // 脊饰\n\n"
            "    // 静态几何合批：将 ~1,200 个廊屋/屋面零散构件压降至少量 draw call（详细模式按 4 段沿跨合批保留逐波显形）\n"
            "    if(window.BridgeConfig && window.BridgeConfig.batchGroup){\n"
            "      const batchCats = ['stairs', 'deck', 'support', 'columns', 'beams', 'rails', 'purlins', 'rafters', 'roof', 'pav'];\n"
            "      const waveBucket = detailed ? function(m, mat){\n"
            "        const ex = mat.elements[12] || 0;\n"
            "        return Math.max(0, Math.min(3, Math.floor((ex + 26) / 13)));\n"
            "      } : null;\n"
            "      batchCats.forEach(function(cat){\n"
            "        if(galleryGroups[cat]) window.BridgeConfig.batchGroup(T, galleryGroups[cat], waveBucket ? { bucketFn: waveBucket } : undefined);\n"
            "      });\n"
            "    }\n\n"
            "    bridge.add(gallery);\n"
            "  }"
        )
        if old_end in upd and 'batchCats' not in upd:
            upd = upd.replace(old_end, new_end, 1)

        if upd != src:
            proto_html.write_text(upd, encoding="utf-8")
            print("[OK]  已优化 prototype/index.html（接入 bridge-config.js + 静态几何合批 + 移除废弃脚本引用）")
        else:
            print("[SKIP] prototype/index.html 静态合批已是最新配置")

    # 2. prototype/interior.js: 接入 shared/tex/plaque_0~2.png（离线 minitool 无 TexLoader 时自动零请求回退）
    interior_js = ROOT / "prototype" / "interior.js"
    if interior_js.exists():
        src = interior_js.read_text(encoding="utf-8")
        upd = src
        old_fn = (
            "  /* ===================== 匾额（无文字，深板 + 边框 + 两销钉） ===================== */\n"
            "  function buildPlaque(THREE, mats, cfg) {\n"
            "    var g = new THREE.Group();\n"
            "    var x = cfg.x, w = cfg.w, h = cfg.h, top = cfg.top;\n"
            "    var thBack = 0.06, thFace = 0.08;\n\n"
            "    g.add(box(THREE, x - thBack / 2, x + thBack / 2, top - h - 0.06, top, -w / 2 - 0.07, w / 2 + 0.07, mats.frame));\n"
            "    g.add(box(THREE, x - thFace / 2, x + thFace / 2, top - h - 0.02, top - 0.04, -w / 2, w / 2, mats.board));\n\n"
            "    [-1, 1].forEach(function (o) {\n"
            "      var z = o * w * 0.30;\n"
            "      g.add(box(THREE, x - 0.05, x + 0.05, top - 0.02, top + 0.04, z - 0.02, z + 0.02, mats.woodDark));\n"
            "    });\n\n"
            "    return g;\n"
            "  }"
        )
        new_fn = (
            "  /* ===================== 匾额（深板 + 边框 + 两销钉 + 可选贴图 plaque_0~2.png） ===================== */\n"
            "  function buildPlaque(THREE, mats, cfg, idx, opts) {\n"
            "    var g = new THREE.Group();\n"
            "    var x = cfg.x, w = cfg.w, h = cfg.h, top = cfg.top;\n"
            "    var thBack = 0.06, thFace = 0.08;\n\n"
            "    g.add(box(THREE, x - thBack / 2, x + thBack / 2, top - h - 0.06, top, -w / 2 - 0.07, w / 2 + 0.07, mats.frame));\n"
            "    g.add(box(THREE, x - thFace / 2, x + thFace / 2, top - h - 0.02, top - 0.04, -w / 2, w / 2, mats.board));\n\n"
            "    [-1, 1].forEach(function (o) {\n"
            "      var z = o * w * 0.30;\n"
            "      g.add(box(THREE, x - 0.05, x + 0.05, top - 0.02, top + 0.04, z - 0.02, z + 0.02, mats.woodDark));\n"
            "    });\n\n"
            "    var texBase = (opts && opts.plaqueTexBase !== undefined) ? opts.plaqueTexBase : '../shared/tex/';\n"
            "    if (texBase && typeof window !== 'undefined' && window.TexLoader && typeof idx === 'number') {\n"
            "      var faceMat = new THREE.MeshStandardMaterial({\n"
            "        color: 0xffffff, roughness: 0.72, metalness: 0.08, transparent: true, opacity: 0\n"
            "      });\n"
            "      var yc = top - h / 2 - 0.03;\n"
            "      var pw = w * 0.94, ph = h * 0.86;\n"
            "      [-1, 1].forEach(function (side) {\n"
            "        var plane = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), faceMat);\n"
            "        plane.position.set(x + side * (thFace / 2 + 0.004), yc, 0);\n"
            "        plane.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;\n"
            "        plane.userData.noMerge = true;\n"
            "        g.add(plane);\n"
            "      });\n"
            "      window.TexLoader.load(THREE, texBase + 'plaque_' + idx + '.png', { size: 512, key: false }).then(function (tex) {\n"
            "        if (!tex) return;\n"
            "        faceMat.map = tex;\n"
            "        faceMat.opacity = 1;\n"
            "        faceMat.transparent = false;\n"
            "        faceMat.needsUpdate = true;\n"
            "      }).catch(function () {});\n"
            "    }\n\n"
            "    return g;\n"
            "  }"
        )
        if old_fn in upd:
            upd = upd.replace(old_fn, new_fn, 1)
        old_call = "addPart(PLAQUES[i].name, buildPlaque(THREE, mats, PLAQUES[i]));"
        new_call = "addPart(PLAQUES[i].name, buildPlaque(THREE, mats, PLAQUES[i], i, opts));"
        if old_call in upd:
            upd = upd.replace(old_call, new_call, 1)
        if upd != src:
            interior_js.write_text(upd, encoding="utf-8")
            print("[OK]  已优化 prototype/interior.js（三块匾额接入 shared/tex/plaque_0~2.png，离线自动回退）")
        else:
            print("[SKIP] prototype/interior.js 匾额贴图已是最新配置")

    # 3. minitool/build_minitool.py: COPY_FILES 用 bridge-config.js 替换已废弃的 stairs.js
    mt_py = ROOT / "minitool" / "build_minitool.py"
    if mt_py.exists():
        src = mt_py.read_text(encoding="utf-8")
        if '"stairs.js",' in src:
            mt_py.write_text(src.replace('"stairs.js",', '"bridge-config.js",', 1), encoding="utf-8")
            print("[OK]  已更新 minitool/build_minitool.py（COPY_FILES 同步替换为 bridge-config.js）")
        else:
            print("[SKIP] minitool/build_minitool.py 无需变更")

    # 4. showcase/index.html: 复用 shared/zhejiang-music.js 并清理重复的 showcase/js/audio.js
    sh_html = ROOT / "showcase" / "index.html"
    if sh_html.exists():
        src = sh_html.read_text(encoding="utf-8")
        if '<script src="js/audio.js"></script>' in src:
            sh_html.write_text(src.replace('<script src="js/audio.js"></script>', '<script src="../shared/zhejiang-music.js"></script>', 1), encoding="utf-8")
            print("[OK]  已更新 showcase/index.html（复用 shared/zhejiang-music.js 统一音频引擎）")
        else:
            print("[SKIP] showcase/index.html 音频引用已是最新配置")
    dup_audio = ROOT / "showcase" / "js" / "audio.js"
    if dup_audio.exists() and sh_html.exists() and "../shared/zhejiang-music.js" in sh_html.read_text(encoding="utf-8"):
        dup_audio.unlink()
        print("[DEL] 已删除重复音频文件: showcase/js/audio.js")


def audit_and_clean(converted_pngs: list[str], clean_png: bool) -> None:
    if clean_png and converted_pngs:
        for name in converted_pngs:
            p = ASSETS_DIR / name
            if p.exists() and p.with_suffix(".webp").exists():
                p.unlink()
                print(f"[DEL] 已清理已替换原图: assets/{name}")
        for extra in ASSETS_DIR.glob("NEW-*.png"):
            extra.unlink()
            print(f"[DEL] 已清理历史过渡图: assets/{extra.name}")


def main() -> None:
    parser = argparse.ArgumentParser(description="编梁 · 北涧桥 P0/P1/P2 资产、温控与架构一键优化")
    parser.add_argument("--skip-webp", action="store_true", help="跳过 PNG -> WebP 转换")
    parser.add_argument("--clean-png", action="store_true", help="转换后删除已被替换的原 PNG 与 NEW-*.png")
    args = parser.parse_args()

    download_decoders()
    patch_glb_loader()
    patch_showcase_perf()
    patch_p1_p2_architecture()
    converted = [] if args.skip_webp else convert_pngs_to_webp()
    patch_html_images(converted)
    audit_and_clean(converted, args.clean_png)
    print("\n[DONE] 全部优化完成。请运行 `python serve.py 8766` 并按 Ctrl+Shift+R 强制刷新验证。")


if __name__ == "__main__":
    main()
