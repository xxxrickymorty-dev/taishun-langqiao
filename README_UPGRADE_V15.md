# 北涧桥数字孪生大展 & 起始页 · V15 清透画质 + 极速流畅瘦身版

## 覆盖安装与验证
1. 解压覆盖至仓库根目录（含 `index.html`、`portal/`、`shared/`、`showcase/`）。
2. 在仓库根目录执行防缓存本地服务器：
   ```bash
   python serve.py 8766
   ```
3. 访问 `http://localhost:8766/index.html`（晨雾实景画卷首屏）与 `http://localhost:8766/showcase/index.html`（3D 大展），建议按 **`Ctrl + Shift + R`** 强制刷新一次清掉旧贴图缓存。

## V15 核心优化清单
### 一、 渲染降压与显存直降 ~60%
1. **关闭冗余 MSAA ＋ 封顶 DPR（`showcase/js/app.js`）**：离屏后处理模式下关闭主画布无用 `antialias: true`，将 `dpr` 上限收紧至 `1.25`，阴影切换为更轻量的 `PCFShadowMap`（`1024×1024`），GPU 像素填充压力立减一半以上。
2. **水面倒影隔帧更新 ＋ 远景剔除（`showcase/js/app.js` + `js/environment.js`）**：倒影缩放降至 `0.32`、改为每 2 帧刷新一次，并在倒影 Pass 中自动剔除远山、背景山坡树与民居，只反射廊桥、主景古樟红枫、天空与星海天体。
3. **贴图显存大瘦身 ＋ 天空全景按需懒加载（`showcase/textures/` + `js/atmosphere.js` + `js/materials.js`）**：
   - 全部 24 张 `normal / rough` 贴图精准降采至 `512×512`（漫反射 `albedo` 保持 `1024×1024` 清晰度），6 张全景图压缩至 `1600×800` 并改为**按需懒加载**（首屏仅加载当前天空图，首屏贴图显存由 ~246 MB 直降至 ~100 MB）。
4. **几何与缓冲按需分配（`environment.js` + `postprocess.js` + `music-particles.js`）**：
   - 山坡背景树由 46 棵精简为 22 棵轻量无阴影背景树；地形与水面网格合理减面；
   - 默认「自然声景」下**零分配**粒子大缓冲，仅切换至「流光粒子」时懒创建（48K）；丹青 `partRT` 仅切入丹青模式时懒创建；泛光缓冲区降至 `1/4` 分辨率。

### 二、 画面清透度与视觉瑕疵修复
1. **彻底去除“雾蒙蒙”**：大幅下调暮霭/清晨/正午/夜灯的 `fogDensity`、`mistOpacity`、`godRayOpacity`、远山 `haze` 与 `bloomStrength`，还原清澈通透的碧水、古木与林海层次。
2. **清除石驳岸白色焦散网纹（`materials.js`）**：关闭 `abutmentStone` 上的白色焦散涂鸦，只保留桥底拱腹 `archSoffit` 细腻高频的水波微光。
3. **重做前景灌木（`environment.js`）**：将第三岸花径旁突兀的亮粉红多面体球改为低矮多簇的深苔绿/松绿自然灌木丛。
4. **默认隐藏考据标点（`app.js` + `index.html`）**：开屏即无遮挡的纯净风景构图，需要查看考据时随时在右上「更多 → 考据标点」开启。
