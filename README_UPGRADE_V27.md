# 北涧桥数字孪生大展 & 起始页 · V27 整桥 GLB 解码引擎全面升级（Draco / Meshopt / WebP / GPU Instancing）

## 覆盖安装与启动
1. 直接解压覆盖至仓库根目录 `桌面/泰顺廊桥/`（不含 `blender/`，保留你已建好的 `blender/beijian_bridge_full_opt.glb`）。
2. 在仓库根目录执行 `python serve.py 8766`，浏览器打开 `http://localhost:8766/showcase/index.html` 并按 **`Ctrl + Shift + R`** 强制刷新。
3. 成功加载后屏幕上方会弹出明确提示 **「已成功加载你的 Blender 整桥模型（长×高×宽）」**，右侧 **「创作台 → 结构解构」** 同步显示状态、尺寸与「桥头屋」显隐开关。

## V27 核心修复（彻底解决 V26 静默回退导致未显示整桥模型的问题）
1. **根因修复**：你优化后的整桥 `beijian_bridge_full_opt.glb`（2.58 MB）体积小于单独顶层，启用了 glTF 压缩扩展（Draco / Meshopt / WebP）；V26 的基础解析器在遇到 Draco 时直接报错，又被 `bridge.js` 静默捕获并回退加载了旧的 `beijian_upper_roof_layer.glb` + 程序桥。
2. **全面升级 `showcase/js/glb-loader.js`**：
   - 新增 **Draco (`KHR_draco_mesh_compression`)** 按需自动解码（检测到 Draco 时自动拉取官方解码器，无需回 Blender 重新导出）；
   - 新增 **Meshopt (`EXT_meshopt_compression`)** 按需自动解码；
   - 新增 **WebP (`EXT_texture_webp`)** 嵌入式贴图读取；
   - 新增 **GPU 实例化 (`EXT_mesh_gpu_instancing`)** 支持。
3. **取消静默吞错 + 实时诊断**：
   - `beijian_bridge_full_opt.glb` 仅在确实不存在（HTTP 404）时回退顶层模型；若存在但解析受阻，会在页面和创作台直接显示具体报错原因。
   - 新增 **「桥头屋」** 一键开关，方便对比整桥本体与搭配四隅桥头屋的最终效果。
