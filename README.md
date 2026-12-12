# 编梁 · 北涧桥（Taishun Langqiao）

以浙江泰顺泗溪镇**北涧桥**为原型的纯前端 Three.js 编梁木拱廊桥数字孪生与交互营造作品。零构建工具链（原生 Three.js r128 + Classic Script），支持直接通过静态服务器或 GitHub Pages 运行。

> **核心教学命题**：用短木头亲手编出一座 29 米净跨的编梁木拱，拆掉支架，看它如何无钉无铆、越压越牢。

## 在线体验

- **数字专著门户**：<https://xxxrickymorty-dev.github.io/taishun-langqiao/>
- **3D 数字孪生大展**：<https://xxxrickymorty-dev.github.io/taishun-langqiao/showcase/index.html>
- **WASD 漫步听传说**：<https://xxxrickymorty-dev.github.io/taishun-langqiao/showcase/index.html?walk=1>
- **60 秒电影导览**：<https://xxxrickymorty-dev.github.io/taishun-langqiao/showcase/director.html>
- **亲手编梁工坊（交互营造）**：<https://xxxrickymorty-dev.github.io/taishun-langqiao/prototype/index.html>

## 核心模块

| 模块 | 路径 | 说明 |
| --- | --- | --- |
| **数字专著门户** | `index.html`、`portal/` | 主入口页：立意、实景/骨架 X 光透视对比、营造序法、力学交互、榫卯入口与实景影院轮播（早期纸质案例页保留在 `case.html`） |
| **3D 数字孪生大展** | `showcase/` | 优先加载 Blender 轻量化整桥（`blender/beijian_bridge_full_opt.glb`，支持 Draco/Meshopt/WebP/GPU Instancing），解构/透视/营造演进时自动切换至 12 层程序化编木拱；含春夏秋冬 × 五境氛围、WASD 漫步、电影导览与声画粒子 |
| **亲手编梁工坊** | `prototype/` | 速览（14 步）与匠作（23 步）交互体验：拖拽入卯、7 处关键节点微距特写、独立「榫卯节点图鉴」（六式装配动画）、三态反事实实验（少五节苗 / 抽剪刀苗 / 换铁钉）、力流示意与小测验 |
| **共享资产与音频** | `shared/` | 抽离的天空盒、远山/植被贴图、模型加载器及浙江民乐/自然声景引擎 |
| **小红书小工具打包** | `minitool/` | 基于 `prototype/` 的容器合规离线构建脚本与交付产物（详见 `minitool/交付说明.md`） |
| **前端设计学习记录** | `design-school/` | 结合本项目进行的 UI/UX 视觉设计迭代与重构课程笔记 |

## 原型桥参考口径（北涧桥）

- **基本尺度**：全长 51.87 m（含两端平台，廊屋 20 间净长 47.40 m）、宽 5.39 m、桥面距水 11.22 m、主拱净跨 29 m、84 柱（21 榀 × 4 柱）
- **编木拱体系**：3 排三节苗（主拱）+ 5 排五节苗（副拱）交错骑搭、节点木夹持与竖向木销穿锁，辅以牛头承插、剪刀苗抗侧晃与将军柱锁固廊屋
- **声明**：项目中的几何、力流与榫卯动画均以科普与交互示意为目的，不作为文物测绘或修缮依据。

## 本地运行

请使用根目录自带的防缓存开发服务器（避免浏览器缓存旧 JS）：

```bash
python serve.py 8766
```

启动后在浏览器访问：

- 门户首页：`http://localhost:8766/index.html`
- 3D 数字孪生大展：`http://localhost:8766/showcase/index.html`
- 亲手编梁工坊：`http://localhost:8766/prototype/index.html`

### 常用调试参数

- 工坊：`?auto=1`（直入速览）、`?built=1`（静态整桥）、`?detail=1`（静态匠作）、`?view=arch|san|wu`（结构视图）、`?cf=wu|braces|nails`（反事实实验）、`?clean=1`（隐藏 UI）
- 大展：`?walk=1`（漫步模式）、`?season=spring|summer|autumn|winter&mood=dawn|noon|dusk|night`（时空氛围直达）

## 目录结构

```text
taishun-langqiao/
├── index.html                   # 数字专著门户入口
├── case.html                    # 早期纸质编辑风案例页
├── serve.py                     # 本地 no-store 开发服务器
├── portal/                      # 门户样式、交互与模拟脚本
├── showcase/                    # 3D 数字孪生大展（含 GLB 解码、漫步、电影导览）
├── prototype/                   # 亲手编梁工坊（14/23 步营造、榫卯图鉴、反事实实验）
├── shared/                      # 共享贴图、天空盒、模型与音频引擎
├── blender/                     # Blender 整桥源文件与优化后的 GLB 模型
├── assets/                      # 门户与案例页静态展示截图
├── minitool/                    # 小红书小工具构建脚本与交付包
├── design-school/               # 前端视觉设计学习与项目重构笔记
├── specs/                       # 实测对照、性能审计与模块接入规范
├── PLAN.md                      # 产品规划、考据清单与体验原则
├── HANDOFF.md                   # 开发交接记录、已知口径与排坑手册
└── CHANGELOG.md                 # V12–V27 及历史升级归档记录
```

## 相关文档

- [版本升级记录（CHANGELOG.md）](./CHANGELOG.md)
- [产品规划与考据清单（PLAN.md）](./PLAN.md)
- [开发交接与排坑手册（HANDOFF.md）](./HANDOFF.md)
- [工坊操作说明（prototype/README.md）](./prototype/README.md)
- [小红书小工具交付说明（minitool/交付说明.md）](./minitool/交付说明.md)
