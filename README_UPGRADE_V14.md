# 北涧桥数字孪生大展 & 起始页 · V14 卡死根因修复 + 电影级晨雾实景画卷首屏

## 覆盖安装与启动
1. 解压覆盖至仓库根目录（含 `index.html`、`portal/`、`shared/`、`showcase/`）。
2. 在仓库根目录执行防缓存本地服务器：
   ```bash
   python serve.py 8766
   ```
3. 打开 `http://localhost:8766/index.html` 与 `http://localhost:8766/showcase/index.html`，建议按 **`Ctrl + Shift + R`** 强制刷新一次清掉旧缓存。

## V14 核心修复与升级
1. **彻底修复 `showcase/index.html` 卡死在「北 涧 桥」加载页的 Bug（`showcase/js/environment.js` + `js/app.js`）**：
   - 根因：V12/V13 在向 `environment.js` 注入山谷林海 `onBeforeCompile` 着色器片段时，单引号字符串内意外带入原始换行符导致 `SyntaxError`。
   - 修复：已重写为规范的 `.join('\n')` 拼接，并通过全项目 15 个 JS 文件的括号配对 + 引号换行严格校验；同时在 `app.js` 加入全局异常兜底提示，杜绝静默卡死。
2. **电影级晨雾实景画卷首屏重构（`index.html` + `portal/hero-beijian.jpg` + `portal/portal.css` + `portal/portal-app.js`）**：
   - 首屏默认铺满 1920×1080 晨雾金晖北涧桥实景画卷（双色挡风板、青苔小青瓦、二龙戏珠正脊、斜跨碇步石、千年古樟红枫），叠加缓呼吸缩放、鼠标视差纵深与 60fps 晨光金尘/落叶 Canvas。
   - 右下角极简毛玻璃胶囊支持 **「实景画卷 ↔ 3D 编拱透视」** 一键丝滑切换，保留完整的实时 3D WebGL 编木拱、4 种着色器（实体/水墨/蓝图/力流）与拆解滑块交互。
   - 开场序幕提速至 420ms，顶部改为通透渐变玻璃栏，左下定向暗角凸显主标、单行营造数据与主次行动入口，底部居中增设向下卷动引导。
