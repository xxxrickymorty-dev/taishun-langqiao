#!/usr/bin/env python3
"""
P0 资产、解码器与大展降温一键优化脚本（编梁 · 北涧桥）

功能：
1. 下载官方 Draco 与 Meshopt 解码器到 prototype/vendor/，实现 100% 本地离线加载。
2. 修复 showcase/js/glb-loader.js 中 Emscripten Draco Module `.then` 引起的 Promise 微任务死循环卡死 Bug，
   并优化解码器 CDN 兜底顺序与超时时间（12s -> 5s）。
3. 降温降负优化：
   - showcase/js/app.js：DPR 上限 1.5 -> 1.25、关闭每帧阴影自动重算（改为每 10 帧刷新）、
     平面水面倒影降频（每 2 帧 -> 每 4 帧）、切后台（document.hidden）暂停渲染；
   - showcase/js/audio.js：卷积混响脉冲 2.4s -> 1.2s、调度定时器 25ms -> 50ms；
   - showcase/js/music-particles.js：主粒子 16000 -> 6000、爆发粒子 2400 -> 900。
4. 将 index.html / case.html 引用的高体积 PNG（assets/*.png）批量转为 WebP（宽 <= 1920px, quality=84），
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
    # 1. showcase/js/app.js: DPR 1.25 + 静态阴影节流 + 倒影 4 帧一刷 + 切后台暂停渲染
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
        updated = updated.replace(
            "if ((reflFrameIdx++ % 2) !== 0) return;",
            "if ((reflFrameIdx++ % 4) !== 0) return;",
            1,
        )
        if "if (document.hidden) return;" not in updated:
            updated = updated.replace(
                "  function animate() {\n    requestAnimationFrame(animate);",
                "  var _shadowFrame = 0;\n  function animate() {\n    requestAnimationFrame(animate);\n    if (document.hidden) return;\n    if ((_shadowFrame++ % 10) === 0) renderer.shadowMap.needsUpdate = true;",
                1,
            )
        if updated != src:
            app_path.write_text(updated, encoding="utf-8")
            print("[OK]  已优化 showcase/js/app.js（阴影按需刷新 + 倒影降频 + 切后台暂停 + DPR 1.25）")
        else:
            print("[SKIP] showcase/js/app.js 已是最新配置")

    # 2. showcase/js/audio.js: 卷积混响 2.4s -> 1.2s + 调度周期 25ms -> 50ms
    audio_path = ROOT / "showcase" / "js" / "audio.js"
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
            print("[OK]  已优化 showcase/js/audio.js（混响 1.2s + 调度间隔 50ms，降低音频 CPU 占用）")
        else:
            print("[SKIP] showcase/js/audio.js 已是最新配置")

    # 3. showcase/js/music-particles.js: 降低粒子总数量，减轻半透明叠画 GPU 负载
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

    tex_dir = ROOT / "shared" / "tex"
    if tex_dir.exists():
        big_pngs = [p for p in tex_dir.glob("*.png") if p.stat().st_size > 2 * 1024 * 1024]
        if big_pngs:
            total_mb = sum(p.stat().st_size for p in big_pngs) / 1024 / 1024
            print(f"\n[INFO] 检测到 shared/tex/ 下仍有 {len(big_pngs)} 张 >2 MB 的 PNG 原图（合计 {total_mb:.1f} MB）：")
            for p in sorted(big_pngs):
                print(f"       - {p.relative_to(ROOT)} ({p.stat().st_size / 1024 / 1024:.2f} MB)")
            print("       请核对 shared/flora.js 与 showcase/js/environment.js 实际引用后决定是否转 WebP/JPG 或清理。")


def main() -> None:
    parser = argparse.ArgumentParser(description="编梁 · 北涧桥 P0 资产与降温一键优化")
    parser.add_argument("--skip-webp", action="store_true", help="跳过 PNG -> WebP 转换")
    parser.add_argument("--clean-png", action="store_true", help="转换后删除已被替换的原 PNG 与 NEW-*.png")
    args = parser.parse_args()

    download_decoders()
    patch_glb_loader()
    patch_showcase_perf()
    converted = [] if args.skip_webp else convert_pngs_to_webp()
    patch_html_images(converted)
    audit_and_clean(converted, args.clean_png)
    print("\n[DONE] 全部优化完成。请运行 `python serve.py 8766` 并按 Ctrl+Shift+R 强制刷新验证。")


if __name__ == "__main__":
    main()
