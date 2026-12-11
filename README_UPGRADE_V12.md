# 北涧桥数字孪生大展 & 起始页 · V12 漫步修复 + 双层挡风板与林海贴图升级包

## 覆盖安装与启动
1. 本压缩包按仓库根目录相对路径打包（含 `index.html`、`portal/`、`shared/`、`showcase/`），直接解压覆盖至仓库根目录即可。
2. 在仓库根目录执行防缓存本地服务器：
   ```bash
   python serve.py 8766
   ```
3. 访问 `http://localhost:8766/showcase/index.html` 点击底部 **「漫步」**（或直接打开 `http://localhost:8766/showcase/index.html?walk=1`）。

## V12 核心修复与升级
1. **彻底修复 WASD 漫步按键无响应的根因（`showcase/js/app.js` + `js/walker.js` + `css/style.css`）**：
   - 修复 V11 中 `walker.update(elapsed, dt)` 误落在初始化 `?cam=` 分支、未进入 `animate()` 主循环的 Bug。
   - 键盘监听升级为 `e.code`（`KeyW/A/S/D`）+ `e.key` 双识别，**中文输入法开启状态下也能流畅行走**；补充切窗 `blur` 防粘键、进漫步瞬间对齐桥头视角，并将 `#play-hint` 下移至 `top: 120px` 避免遮挡顶部漫步操作栏。
2. **中上部深灰褐残漆挡风板分层接入（`upper_sheath_*` + `bridge.js` + `materials.js`）**：
   - 将桥拱外立面护板按真实北涧桥分为**上下两层材质**：中上部水平廊身使用你刚生成的深灰褐斑驳残漆竖木板（`upperSheathing`），下部斜撑三角区保留褪色朱红护板（`redSheathing`），层次与实拍高度一致。
3. **远山林海与山谷绿坡实景覆被（`forest_canopy_*` + `environment.js` + `shaders.js`）**：
   - 将你刚生成的 2K 浙南竹林阔叶林海贴图消缝并推导法线/粗糙度，同时接入**近中景山谷斜坡**（自动避让河床、沙洲与青石广场）与 **4 层远山着色器**，彻底消除低模光滑绿坡感。
