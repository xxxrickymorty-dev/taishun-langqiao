# HANDOFF · 泰顺北涧桥（多入口 3D 架构与交接手册）

最后更新：2026-12-11（第 3 轮 · P0/P1/P2 性能与架构重构：本地 Draco/Meshopt 解码、GPU 温控、工坊静态合批、音频统一与冗余资产清理）

## 一句话状态

项目已演进为**四入口零构建 Three.js r128 互动作品**，完整覆盖视觉门户、沉浸式三维大展（含 Blender 高精全桥 GLB + 四季五时辰 + 浙江民乐音画联动）、亲手编梁工坊（14 步速览 / 23 步匠作 / 三态反事实实验）以及小红书离线小工具包。全桥实测口径统一为 **51.87 m 全长、29.0 m 净跨、20 间 84 柱、3 排三节苗 + 5 排五节苗交错**。

## 入口与本地运行

- 本地服务（**务必使用 `serve.py`，启用 `Cache-Control: no-store` 防止缓存**）：

```powershell
python serve.py 8766
```

| 入口 | 路径 | 说明 |
|---|---|---|
| 视觉门户 | `http://localhost:8766/index.html` | 卷轴叙事门户（`portal/`），接入 `shared/zhejiang-music.js` |
| 三维大展（主展厅） | `http://localhost:8766/showcase/index.html` | Blender 高精全桥 GLB（`beijian_bridge_full_opt.glb`）+ 5 时辰（暮霭/清晨/正午/夜灯/星海）+ 四季 + 碇步抚琴 + 音画粒子 |
| 亲手编梁工坊 | `http://localhost:8766/prototype/index.html` | 14 步速览 / 23 步匠作 / 三态反事实实验 / 榫卯图鉴 |
| 纸质案例页 | `http://localhost:8766/case.html` | 平面编辑风案例说明页（展示图已转 WebP 并启用懒加载） |
| 小红书离线小工具 | `minitool/`（`python minitool/build_minitool.py`） | 从 `prototype/` 打包离线无 fetch/WASM 的单包 zip |
| 设计学院 / 调研 | `design-school/` | 专题设计研究与任务档案 |

## 核心文件地图

### 根目录
- `index.html`、`case.html`、`README.md`、`CHANGELOG.md`、`PLAN.md`、`HANDOFF.md`、`serve.py`
- `assets/` — 案例与门户展示图（已通过 `scripts/optimize_p0_assets.py` 优化为 WebP）
- `scripts/optimize_p0_assets.py` — 一键执行 P0/P1/P2 本地化、温控与架构补丁脚本（拉取本地 `draco_decoder.js` / `meshopt_decoder.js`、PNG→WebP、校验温控、工坊合批、匾额贴图与音频统一）

### `showcase/`（三维大展）
- `index.html` — 主展厅入口（已切换至共享音频 `../shared/zhejiang-music.js`）
- `js/glb-loader.js` — 内置轻量 GLB 加载器，优先读取本地 `../prototype/vendor/draco_decoder.js` 与 `meshopt_decoder.js`（含 Emscripten `Module.then` 死循环修复）
- `js/bridge.js` — 优先加载 `../blender/beijian_bridge_full_opt.glb`，404/失败时回退 `../blender/beijian_upper_roof_layer.glb` 与程序化桥体；灯笼与垂带摆动采用独立平滑相位（无音频倍频抖动）
- `js/atmosphere.js` — 暮霭/清晨/正午/夜灯/星海 5 时辰 + 四季切换 + 1.8s 延迟静默预热星海 `envMap`/全景，消除首次切星海卡顿
- `js/environment.js` — 泗溪地形、碇步石琴、溪水倒影（`PlanarWaterReflector` 按 120ms 节流并在星海跳过）与古树民居
- `js/app.js` — 主循环（60 fps 上限、DPR 1.25、后台自动暂停、`shadowMap.needsUpdate` 事件驱动按需刷新，杜绝清晨光影闪烁）
- `js/music-particles.js` — 音画粒子系统（主粒子 6,000 + 爆发粒子 900，控温流畅）

### `prototype/`（亲手编梁工坊）
- `index.html` — 场景、14/23 步状态机、廊屋、力流、三态反事实实验、测验与音频接线
- `bridge-config.js` — **共享几何常量单一数据源 + 零依赖静态合批工具 `BridgeConfig.batchGroup`**（将廊屋、桥头屋、陈设 ~1,750 次 draw calls 降至 ≤ 200 次，同时保留详细模式 4 段逐波显形与线框子节点）
- `interior.js` — 神龛、香案、长凳、雀替与三块匾额（在非离线环境下自动通过 `TexLoader` 挂载 `../shared/tex/plaque_0~2.png`，`minitool/` 离线模式零请求平滑回退）
- `bridgehead.js` — 四角桥头屋（参数化局部坐标）
- `precision-roof.js` / `precision-materials.js` — 实体瓦垄与程序化 PBR 材质
- `joints.js` / `joint-gallery.js` — 榫卯节点与六式独立图鉴
- `environment.js` — 青山绿水与地形函数 `terrainY`（引用 `../shared/tex/leaf_camphor_a.png`）
- `audio.js` — 工坊独立离线音效（保持自包含以兼容 `minitool/`）
- `vendor/` — `three.min.js` (r128)、`OrbitControls.js`、`postprocess.js`、`draco_decoder.js`、`meshopt_decoder.js`

### `shared/` 与 `blender/`
- `shared/zhejiang-music.js` — **统一浙江民乐 WebAudio 引擎**（供 `index.html` 与 `showcase/index.html` 共享，已应用 1.2s 混响 + 50ms 调度间隔控温参数）
- `shared/sky/`（`sky_*.bin` + `.json`）— 供 `prototype/index.html` 通过 `shared/sky-hdr.js` 加载的 IBL 天空球
- `shared/tex/` — 仅保留实际引用贴图：`leaf_camphor_a.png`、`bark_s.jpg`、`mountains.jpg`、`plaque_0~2.png`
- `shared/flora.js` / `shared/matte.js` / `shared/tex-loader.js` / `shared/sky-hdr.js` — 共享植被、远山、抠像与天空工具
- `blender/` — `beijian_bridge_full_opt.glb`（主展厅全桥）、`beijian_upper_roof_layer.glb`（降级回退顶层）、`未命名.blend`（源文件）

## 近期已完成里程碑（PR #1 – #6）

1. **PR #1**：建立根 `README.md` 与 `CHANGELOG.md`，清理根目录 14 份零散升级说明。
2. **PR #2**：新增 `scripts/optimize_p0_assets.py`（本地化 Draco/Meshopt 解码器、WebP 转换与懒加载），清理 `blender/未命名.blend1` 并补充 `.gitignore`。
3. **PR #3**：修复 Emscripten 1.38 `DracoDecoderModule` 返回含 `.then` 属性对象引发的 ES6 Promise 无限微任务死循环（导致页面卡死与无法加载全桥 GLB）。
4. **PR #4**：加入 GPU/CPU 温控补丁（DPR 1.25、后台暂停、混响 1.2s、调度 50ms、粒子减负）。
5. **PR #5**：清理 `shared/tex/` 下 5 张未引用原图（34.3 MB）；锁定 60 fps 流畅上限；改用事件驱动 `shadowMap.needsUpdate` 根除清晨树影闪烁；水面倒影 120ms 节流；修复灯笼/垂带鬼畜抖动；加入星海场景 1.8s 延迟预热。
6. **PR #6（本轮）**：
   - `prototype/` 新增 `bridge-config.js` 实现共享尺寸常量与静态几何合批（draw calls 从 ~1,750 压降至 ~150–200），同步更新 `minitool/build_minitool.py` 并删除废弃的 `prototype/stairs.js`。
   - `prototype/interior.js` 接入 `shared/tex/plaque_0~2.png` 实拍匾额贴图（`minitool/` 自动离线回退）。
   - 统一 `showcase/index.html` 与门户共用 `shared/zhejiang-music.js`，删除重复的 `showcase/js/audio.js` 与废弃的 `shared/zhejiang-audio.js`。
   - 二次资源审计并清理未引用文件约 12.8 MB（`shared/models/*`、`leaf_bamboo_a.png`、`leaf_maple_a.png`、`ground_d.jpg`、`dragon_scale*.png`）。

## 已知边界与注意事项

- **离线小工具约束**：`minitool/` 禁止 `fetch`/XHR/WASM 与内联脚本；`prototype/audio.js` 必须保持自包含，`prototype/interior.js` 匾额贴图仅在存在 `window.TexLoader` 时加载。
- **排数与节点考据**：3 排三节苗 + 5 排五节苗与节点细节仍保留在 `PLAN.md` 的测绘/传承人复核清单中。
- **历史未做项**：`PLAN.md` 中的「造桥记」合龙署名分享卡已按需求明确跳过，暂不排期。
