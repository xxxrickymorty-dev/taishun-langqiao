# 北涧桥数字孪生大展 & 起始页 · V26 Blender 整桥自动接入 + 全局过曝彻底修复版

## 覆盖安装与启动
1. 直接解压覆盖至仓库根目录 `桌面/泰顺廊桥/`（本包不含 `blender/` 文件夹，不会覆盖你已经建好的整桥模型）。
2. 确认整桥模型路径保持如下即可自动加载：
   ```text
   桌面/泰顺廊桥/blender/beijian_bridge_full_opt.glb
   ```
3. 在仓库根目录执行 `python serve.py 8766`，浏览器打开 `http://localhost:8766/showcase/index.html` 并按 **`Ctrl + Shift + R`** 强制刷新。

## V26 核心升级与修复
1. **自动优先接入 Blender 整桥模型（`showcase/js/bridge.js` + `index.html` + `js/app.js`）**：
   - 自动优先加载 `../blender/beijian_bridge_full_opt.glb`（2.58 MB 轻量化整桥），自动识别 1:1 真实米制尺寸与 `Y = 0` 水面基准并精准落座，无缝保留四隅桥头屋、红灯笼串与冬季世界法线积雪效果；若缺失则优雅回退至 `beijian_upper_roof_layer.glb` + 程序桥。
   - **交互功能零冲突**：正常游览展示你的 Blender 整桥；当你点击 **「编拱透视」**、拖动 **「悬浮解构」** 或播放 **「营造演进」** 时，自动无缝切换至 12 层程序化编木拱解构模型，退出后立刻恢复你的 Blender 整桥。
   - **创作台实时微调**：在 **「创作台 → 结构解构 → Blender 整桥模型」** 中保留整体缩放（默认 100%）、高度 Y（±3.00m）、前后 Z（±3.00m）、一键旋转 90° 与一键对比切换程序桥。
2. **彻底修复清晨/正午水面与坡地过曝泛白（`shaders.js` + `environment.js` + `atmosphere.js` + `materials.js` + `postprocess.js`）**：
   - **溪面防眩光**：给平面水面倒影加上柔和 HDR 高光压肩（防止天空倒影爆白），大幅收敛水面太阳高光（`specSharp` 由 `2.6` 降至 `0.65`）与浅滩焦散强度，还原碧绿清澈的溪水与倒影。
   - **山坡草地去泛白**：为地形 `CanyonTerrain` 压低环境光反射（`envMapIntensity: 0.22`）并调深林地覆被明度，消除桥后与右岸草坡的惨白雾感；同步收敛白墙、青石与春花树冠反射。
   - **全局曝光与雾色收敛**：下调清晨/正午/暮霭的 `sunIntensity`、`exposure`（清晨 `0.92` / 正午 `0.94` / 暮霭 `0.98`）与 `bloomStrength`，并在 `postprocess.js` 加入高光软滚降曲线，彻底杜绝局部死白过曝。
