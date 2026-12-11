# 北涧桥数字孪生大展（showcase）· 卡农音乐粒子流与桌面端升级包

## 使用方式（直接覆盖）
1. 解压本压缩包，将里面的 `showcase/` 目录直接覆盖到你仓库根目录下的 `showcase/` 即可（无需安装 npm、无需联网 CDN，完全兼容现有 `prototype/vendor/three.min.js` r128）。
2. 在仓库根目录使用防缓存本地服务器启动：
   ```bash
   python serve.py 8766
   ```
3. 浏览器打开：
   - 数字孪生大展：`http://localhost:8766/showcase/index.html`
   - 60 秒电影导览：`http://localhost:8766/showcase/director.html`

## 本次升级清单
- **`showcase/js/audio.js`（重写升级）**：
  - 25ms 高精度前瞻调度器，纯 Web Audio 实时合成《D 大调卡农》8 音低音循环 + 严格延迟两小节的三声部复调（含筑基/追逐/交织/十六分音符华彩四乐章）+ 山谷卷积混响 + 溪水风声。
  - 挂载 `AnalyserNode`（FFT 512）输出平滑三频段包络与零延迟 `onNote()` 音符事件总线。
  - 支持直接拖拽或上传本地 `.mp3 / .wav / .ogg / .flac` 音频实时驱动粒子流。
  - 新增「碇步琴桥」27 齿石阶演奏音色与「编木如弦」三节苗/五节苗圆木共鸣音色。
- **`showcase/js/music-particles.js`（全新模块）**：
  - 仅占 2 个 Draw Call（48,000 颗主声部丝绸粒子 + 2,400 颗 GPU 抛物线交互迸发粒子），贴合北涧桥 `WATER_Y = 0` 实测坐标与 8 处真实受力锚点。
  - 自动接入平面水面反射 Pass，三股音乐粒子丝带实时倒映在溪面上。
  - 针对实景、青绿丹青、营造蓝图与夜景动态切换材质色板与 HDR 亮度上限，不爆白、无廉价霓虹感。
- **`showcase/js/shaders.js` & `showcase/js/postprocess.js`**：
  - 水面着色器新增 8 通道物理环形声波涟漪（`uRipples[8]`），点击碇步石或触发低音时水面荡开涟漪并扰动倒影。
  - 力流光脉着色器接入 `uBassEnergy` 与 `uActiveNodeX`，随低音心跳脉动。
  - 后处理亮部提取增加软膝盖压缩，避免夜景泛光下粒子叠加过曝。
- **`showcase/js/environment.js` & `showcase/js/bridge.js` & `showcase/js/atmosphere.js`**：
  - 27 组（54 块）碇步石阶支持点击/划奏按压回弹与暖光响应；三节苗/五节苗拱肋支持点击/划奏拨弦。
  - 溪畔流萤由 CPU 110 颗升级为纯 GPU 顶点着色器 240 颗，零主线程遍历开销。
  - 平面反射 Pass 剔除细小内部木销与神龛细节，降低反射 Draw Call 开销。
- **`showcase/js/app.js` & `showcase/index.html` & `showcase/css/style.css`**：
  - 新增「卡农乐流」启停、「本地音乐」按钮与全屏音频拖拽导入、「声律粒子」开关、「抚琴划奏」模式、四声部极简电平条及乐流强度滑块。
  - 快捷键：`Space` 启停音乐、`M` 开关粒子流、`1–8` 直接敲击对应 D 大调音阶与碇步石、`H` 纯净模式、`Alt + 拖拽` 快速抚琴划奏。
  - 修复自动运镜每帧 `new THREE.Vector3` 的 GC 分配。
- **`showcase/director.html` & `showcase/js/director.js`**：
  - 60 秒电影导览接入卡农粒子流与「卡农配乐」按钮；`?capture=1` 离线录屏模式支持确定性帧同步粒子演进；修复每帧重复调用 `atmo.setMood()` 的冗余更新。
