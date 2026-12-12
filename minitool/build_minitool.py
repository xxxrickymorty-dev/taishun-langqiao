# -*- coding: utf-8 -*-
"""
小红书小工具 zip 构建脚本：编梁 · 北涧桥
依据 .skill/minitool-zip-builder/references/ 各规范，把 prototype/ 适配为离线 zip：
  1. 拷贝 prototype 产物（排除 README.md），index.html 提为 zip 根入口
  2. 内联主脚本抽取为 app.js（容器 CSP 禁止内联脚本）
  3. CSS 兼容 Chrome 61：inset→物理属性、flex gap→margin 基线+行为检测、max(env())→calc+安全区变量
  4. WebGL 预算对齐：像素上限 2.0e6（降级 1.0e6）、visibilitychange 停 RAF、
     webglcontextlost/restored 处理、创建失败走 #err 兜底（不白屏）
  5. btn.onclick → addEventListener（保持"仅最新动作"语义）
每处补丁都精确匹配并断言次数，防误改业务逻辑。
"""
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent          # 泰顺廊桥/
SRC = ROOT / "prototype"
DIST = Path(__file__).resolve().parent / "dist"
ZIP_PATH = Path(__file__).resolve().parent / "beijian-bridge-minitool.zip"

COPY_FILES = [
    "index.html", "copy.js", "audio.js", "environment.js", "joints.js",
    "bridge-config.js", "bridgehead.js", "interior.js", "precision-roof.js",
    "precision-materials.js", "copy-detail.js", "joint-gallery.js",
    "vendor/three.min.js", "vendor/OrbitControls.js",
]

# (old, new, expected_count)：作用于 index.html（CSS / DOM / 脚本引用）
HTML_PATCHES = [
    # ---- inset 简写（Chrome 87+）→ 物理属性 ----
    ("  #app{position:fixed;inset:0;}",
     "  #app{position:fixed;top:0;right:0;bottom:0;left:0;}", 1),
    ("  #vig{position:fixed;inset:0;z-index:2;pointer-events:none;",
     "  #vig{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2;pointer-events:none;", 1),
    ("    position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:flex-start;",
     "    position:fixed;top:0;right:0;bottom:0;left:0;z-index:20;display:flex;align-items:center;justify-content:flex-start;", 1),
    ("    position:fixed;inset:0;z-index:50;display:none;align-items:center;justify-content:center;",
     "    position:fixed;top:0;right:0;bottom:0;left:0;z-index:50;display:none;align-items:center;justify-content:center;", 1),
    ("position:absolute;inset:-52px -90px -52px -74px;z-index:-1;",
     "position:absolute;top:-52px;right:-90px;bottom:-52px;left:-74px;z-index:-1;", 1),

    # ---- 安全区变量：:root 基线 0px，@supports(env) 后升级；容器注入的 --safe-area-inset-* 优先 ----
    ('    --sans:"PingFang SC","Microsoft YaHei","Hiragino Sans GB",system-ui,sans-serif;\n  }',
     '''    --sans:"PingFang SC","Microsoft YaHei","Hiragino Sans GB",system-ui,sans-serif;
    --sat:0px;--sar:0px;--sab:0px;--sal:0px;   /* Chrome 61 基线 */
  }
  @supports (top: env(safe-area-inset-top, 0px)){
    :root{
      --sat:var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
      --sar:var(--safe-area-inset-right, env(safe-area-inset-right, 0px));
      --sab:var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
      --sal:var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
    }
  }''', 1),

    # ---- header：max(env()) → calc 基线；flex gap → margin 基线 ----
    ("    padding:max(22px, env(safe-area-inset-top)) max(30px, env(safe-area-inset-right)) 0 max(30px, env(safe-area-inset-left));\n"
     "    display:flex;align-items:flex-start;gap:16px;pointer-events:none;z-index:5;",
     "    padding:22px 30px 0;\n"
     "    padding-top:calc(22px + var(--sat));\n"
     "    padding-right:calc(30px + var(--sar));\n"
     "    padding-left:calc(30px + var(--sal));\n"
     "    display:flex;align-items:flex-start;pointer-events:none;z-index:5;", 1),
    ("    background:linear-gradient(to bottom, rgba(10,14,14,.55), rgba(10,14,14,0));\n  }",
     "    background:linear-gradient(to bottom, rgba(10,14,14,.55), rgba(10,14,14,0));\n"
     "  }\n"
     "  header > * + *{margin-left:16px;}\n"
     "  .supports-flex-gap header{gap:16px;}\n"
     "  .supports-flex-gap header > * + *{margin-left:0;}", 1),

    # ---- #hud ----
    ("    left:max(30px, env(safe-area-inset-left));\n    bottom:max(30px, env(safe-area-inset-bottom));",
     "    left:calc(30px + var(--sal));\n    bottom:calc(30px + var(--sab));", 1),

    # ---- .ticks（flex wrap，gap 3px）----
    ("  .ticks{display:flex;flex-wrap:wrap;gap:3px;margin-bottom:16px;}",
     "  .ticks{display:flex;flex-wrap:wrap;margin-bottom:16px;}\n"
     "  .ticks i{margin-right:3px;}\n"
     "  .supports-flex-gap .ticks{gap:3px;}\n"
     "  .supports-flex-gap .ticks i{margin-right:0;}", 1),

    # ---- #autoBtn / #cta 底距（同文案出现 2 次）----
    ("bottom:max(34px, env(safe-area-inset-bottom))",
     "bottom:calc(34px + var(--sab))", 2),

    # ---- #views ----
    ("    right:max(30px, env(safe-area-inset-right));\n"
     "    bottom:max(30px, env(safe-area-inset-bottom));\n"
     "    z-index:6;\n"
     "    display:none;align-items:center;gap:4px;flex-wrap:wrap;",
     "    right:calc(30px + var(--sar));\n"
     "    bottom:calc(30px + var(--sab));\n"
     "    z-index:6;\n"
     "    display:none;align-items:center;flex-wrap:wrap;", 1),
    ("  #views.show{display:flex;}",
     "  #views.show{display:flex;}\n"
     "  #views > * + *{margin-left:4px;}\n"
     "  .supports-flex-gap #views{gap:4px;}\n"
     "  .supports-flex-gap #views > * + *{margin-left:0;}", 1),

    # ---- backdrop-filter：补 -webkit- 前缀（模糊仅增强，半透明底色兜底）----
    ("    padding:13px 26px;border-radius:2px;cursor:pointer;backdrop-filter:blur(6px);",
     "    padding:13px 26px;border-radius:2px;cursor:pointer;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);", 1),
    ("    background:rgba(12,10,8,.52);backdrop-filter:blur(4px);",
     "    background:rgba(12,10,8,.52);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);", 1),

    # ---- .meta（flex gap 30px）----
    ("  .meta{display:flex;gap:30px;margin:6px 0 3px;}",
     "  .meta{display:flex;margin:6px 0 3px;}\n"
     "  .meta > * + *{margin-left:30px;}\n"
     "  .supports-flex-gap .meta{gap:30px;}\n"
     "  .supports-flex-gap .meta > * + *{margin-left:0;}", 1),

    # ---- 媒体查询（max-width:760px）----
    ("    header{padding-top:max(14px, env(safe-area-inset-top));gap:8px;}",
     "    header{padding-top:calc(14px + var(--sat));}\n"
     "    header > * + *{margin-left:8px;}\n"
     "    .supports-flex-gap header{gap:8px;}\n"
     "    .supports-flex-gap header > * + *{margin-left:0;}", 1),
    ("    #hud{left:max(14px, env(safe-area-inset-left));bottom:max(16px, env(safe-area-inset-bottom));",
     "    #hud{left:calc(14px + var(--sal));bottom:calc(16px + var(--sab));", 1),
    ("         width:calc(100vw - max(28px, env(safe-area-inset-left) + env(safe-area-inset-right)));",
     "         width:calc(100vw - 28px - var(--sal) - var(--sar));", 1),
    ("top:calc(max(14px, env(safe-area-inset-top)) + 44px);",
     "top:calc(58px + var(--sat));", 1),
    ("bottom:calc(max(16px, env(safe-area-inset-bottom)) + 168px);",
     "bottom:calc(184px + var(--sab));", 1),
    ("top:calc(max(14px, env(safe-area-inset-top)) + 112px);",
     "top:calc(126px + var(--sat));", 1),

    # ---- #err 文案覆盖两种失败（库加载 / WebGL 初始化）----
    ('<div id="err">Three.js 没有加载成功。<br>请确认 vendor 目录和本文件在同一层。</div>',
     '<div id="err">此环境暂无法初始化 3D 渲染。<br>请更新小红书 App 或更换设备后重试。</div>', 1),
]

# (old, new, expected_count)：作用于抽取出的 app.js
JS_PATCHES = [
    # ---- WebGL 创建失败兜底：不白屏，展示 #err，不重试 ----
    ('  const renderer = new T.WebGLRenderer({antialias:true, powerPreference:"high-performance"});',
     '''  let renderer = null;
  try{
    renderer = new T.WebGLRenderer({antialias:true, powerPreference:"high-performance"});
  }catch(errGl){ renderer = null; }
  if(!renderer){
    const fail = document.getElementById('err');
    if(fail){ fail.style.display = 'flex'; }
    const intro = document.getElementById('intro');
    if(intro){ intro.style.display = 'none'; }
    return;
  }''', 1),

    # ---- 像素预算：默认 ≤2.0e6，降级档 1.0e6（performance-budget §4）----
    ("  let qualityScale = 1;",
     "  let qualityScale = 1;\n"
     "  let pixelCap = 2.0e6;      /* 小工具性能预算：默认档 ≤ 200 万像素 */\n"
     "  let pixelCapLow = 1.0e6;   /* 降级档 */", 1),
    ("    const cap = COARSE ? 2.6e6 : 4.2e6;   /* 手机帧缓冲减半，阴影与像素由下面分档 */",
     "    const cap = pixelCap;                 /* 小工具预算：默认 ≤2M，降级 ≤1M */", 1),

    # ---- 自动降质：保留首窗一次性降档，追加持续掉帧再降一档 ----
    ('''  let perfFrames = 0, perfTime = 0, perfDone = false;
  function autoQuality(dt){
    if(perfDone) return;
    perfFrames++;
    perfTime += dt;
    if(perfTime < 2.5) return;
    const fps = perfFrames / perfTime;
    if(fps < 45){ qualityScale = .72; applyResolution(); }
    if(fps < 28){ qualityScale = .58; applyResolution(); }
    perfDone = true;
  }''',
     '''  let perfFrames = 0, perfTime = 0, perfDone = false;
  function autoQuality(dt){
    if(glLost) return;
    perfFrames++;
    perfTime += dt;
    if(perfTime < 2.5) return;
    const fps = perfFrames / perfTime;
    perfFrames = 0; perfTime = 0;
    if(!perfDone){
      perfDone = true;
      if(fps < 45){ qualityScale = .72; applyResolution(); }
      if(fps < 28){ qualityScale = .58; pixelCap = pixelCapLow; applyResolution(); }
    }else if(fps < 24 && pixelCap > pixelCapLow){
      qualityScale = Math.max(qualityScale * .85, .5);
      pixelCap = pixelCapLow;
      applyResolution();
    }
  }''', 1),

    # ---- RAF 句柄：供 visibilitychange / context lost 取消 ----
    ("  function animate(){\n    requestAnimationFrame(animate);",
     "  function animate(){\n    rafId = requestAnimationFrame(animate);", 1),

    # ---- onclick → addEventListener（保持"仅最新动作"语义，避免监听器叠加）----
    ('''  function showCTA(label, fn){
    const cta = document.getElementById('cta');
    const btn = document.getElementById('ctaBtn');
    btn.textContent = label;
    btn.onclick = function(){ initAudio(); fn(); };
    cta.classList.add('show');
  }''',
     '''  let ctaAction = null;
  document.getElementById('ctaBtn').addEventListener('click', function(){
    if(ctaAction){ initAudio(); ctaAction(); }
  });
  function showCTA(label, fn){
    const cta = document.getElementById('cta');
    const btn = document.getElementById('ctaBtn');
    btn.textContent = label;
    ctaAction = fn;
    cta.classList.add('show');
  }''', 1),

    # ---- 页面可见性 / WebGL 上下文恢复（插在 animate() 首次调用前）----
    ("  animate();",
     '''  /* 页面不可见停 RAF；上下文丢失停渲染并展示轻提示，恢复后续播（不重建不重试） */
  let rafId = 0, glLost = false, pageHidden = false;
  function startLoop(){
    if(!pageHidden && !glLost){ rafId = requestAnimationFrame(animate); }
  }
  document.addEventListener('visibilitychange', function(){
    if(document.hidden){
      pageHidden = true;
      cancelAnimationFrame(rafId);
    }else{
      pageHidden = false;
      clock.getDelta();
      startLoop();
    }
  });
  renderer.domElement.addEventListener('webglcontextlost', function(e){
    e.preventDefault();
    glLost = true;
    cancelAnimationFrame(rafId);
    const fail = document.getElementById('err');
    if(fail){ fail.style.display = 'flex'; }
  });
  renderer.domElement.addEventListener('webglcontextrestored', function(){
    glLost = false;
    clock.getDelta();
    const fail = document.getElementById('err');
    if(fail){ fail.style.display = 'none'; }
    startLoop();
  });

  animate();''', 1),
]

FLEX_GAP_DETECT = '''/* Flex gap 行为检测（css-compatibility §4）：Chrome 61 无 flex 容器 gap，基线用 margin，实测通过才启用 */
(function(){
  var probe = document.createElement('div');
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.display = 'flex';
  probe.style.flexDirection = 'column';
  probe.style.rowGap = '1px';
  probe.appendChild(document.createElement('div'));
  probe.appendChild(document.createElement('div'));
  document.body.appendChild(probe);
  if (probe.scrollHeight === 1) document.documentElement.classList.add('supports-flex-gap');
  probe.parentNode.removeChild(probe);
})();

'''


def apply_patches(text, patches, label):
    for old, new, count in patches:
        found = text.count(old)
        if found != count:
            raise SystemExit(f"[{label}] 补丁匹配 {found} 次（期望 {count}）：{old[:72]!r}")
        text = text.replace(old, new)
    return text


def main():
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)

    for rel in COPY_FILES:
        src = SRC / rel
        dst = DIST / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dst)

    html = (DIST / "index.html").read_text(encoding="utf-8")

    # 抽取内联脚本：head + <script>js</script> + tail → head + <script src> + tail
    assert html.count("<script>\n") == 1, "内联 <script> 应只有 1 段"
    head, rest = html.split("<script>\n", 1)
    js, tail = rest.split("</script>", 1)
    (DIST / "app.js").write_text(FLEX_GAP_DETECT + js, encoding="utf-8", newline="\n")
    html = head + '<script src="./app.js"></script>\n' + tail
    (DIST / "index.html").write_text(html, encoding="utf-8", newline="\n")

    # JS 补丁
    app = (DIST / "app.js").read_text(encoding="utf-8")
    app = apply_patches(app, JS_PATCHES, "app.js")
    (DIST / "app.js").write_text(app, encoding="utf-8", newline="\n")

    # HTML 补丁（此时只剩 CSS / DOM / 脚本引用类补丁）
    html = (DIST / "index.html").read_text(encoding="utf-8")
    html = apply_patches(html, [p for p in HTML_PATCHES], "index.html")
    (DIST / "index.html").write_text(html, encoding="utf-8", newline="\n")

    # 打 zip：压缩「与 index.html 同级的内容」，index.html 必须在 zip 根
    if ZIP_PATH.exists():
        ZIP_PATH.unlink()
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for f in sorted(DIST.rglob("*")):
            if f.is_file():
                zf.write(f, f.relative_to(DIST).as_posix())

    total = sum(f.stat().st_size for f in DIST.rglob("*") if f.is_file())
    print(f"OK dist 文件数: {len([f for f in DIST.rglob('*') if f.is_file()])}, 解压后 {total/1024:.0f} KB")
    print(f"OK zip: {ZIP_PATH} ({ZIP_PATH.stat().st_size/1024:.0f} KB)")


if __name__ == "__main__":
    main()
