# 北涧桥数字孪生大展 & 起始页 · V20（Blender 3D 顶层自动接入 + 2.5D 高清远山 + 电影逆光 + FXAA）

## 覆盖安装与启动
1. 直接将本压缩包解压并覆盖至你的仓库根目录 `桌面/泰顺廊桥/`（本包不含 `blender/` 目录，不会覆盖你已经建好的 `blender/beijian_upper_roof_layer.glb`）。
2. 确认你的模型文件位于仓库内：
   ```text
   桌面/泰顺廊桥/blender/beijian_upper_roof_layer.glb
   ```
3. 在仓库根目录 `桌面/泰顺廊桥/` 启动本地防缓存服务器：
   ```bash
   python serve.py 8766
   ```
4. 浏览器打开 `http://localhost:8766/showcase/index.html` 并按 **`Ctrl + Shift + R`** 强制刷新。

## V20 五大核心升级
### 1. 自动无缝接入你在 Blender 中建好的 3D 顶层（`showcase/js/glb-loader.js` + `js/bridge.js`）
- **零外部 CDN**：新增原生 Three.js r128 兼容的 glTF 2.0 二进制 `.glb` 解析器（支持 Blender 导出的 PBR 贴图、法线、双面材质与层级节点；若 Blender 导出时勾选了 Draco 压缩，会给出清晰提示）。
- **精准自动贴合**：启动后自动读取 `../blender/beijian_upper_roof_layer.glb`，通过 `Box3` 自动对齐脊线方向（沿桥长 X 轴）、按重檐净宽（`17.8m`）等比缩放、居中落座到中段重檐屋顶台口（`y = 14.88m`），并自动接入阴影、水面倒影、营造演进/悬浮解构动画及**冬季世界法线积雪着色器**；加载完成后自动隐藏原程序化顶层。
- **创作台实时可视化微调**：在右侧 **「创作台 → 结构解构 → Blender 顶层模型」** 中，提供实时缩放（`60%–150%`）、高度 Y（`±2.00m`）、前后 Z（`±1.50m`）、旋转 90° 以及一键对比切换原程序顶层。

### 2. 双层 2.5D 高清弧形远山幕布（`environment.js` + `shaders.js` + `atmosphere.js`）
- 桥后 `R = 114m` 与 `R = 168m` 架设两层 `2048×640` 透明山脊弧幕（暮霭/春雨/月夜/冬雪 4 套共 16 张按需懒加载），清晰度较 360° 全景球提升 **3.3 倍**，自带镜头左右移动视差。

### 3. 大逆光电影布光 ＋ 暗部暖窗灯火（`atmosphere.js` + `bridge.js` + `materials.js`）
- 夕阳移至桥后左上方低角度逆光，压低环境填充光（`hemiIntensity: 0.28`、`fillIntensity: 0.13`），点亮东西桥头屋暖橙灯火与窗棂，柔化脊顶高光。

### 4. 深邃镜面溪水 ＋ 压暗近岸 ＋ 贴水薄雾（`shaders.js` + `environment.js` + `atmosphere.js`）
- 压暗原先过亮发黄的左岸沙洲与草坡；提升溪水菲涅尔反射与金色落日倒影；将 6 缕薄雾下沉至贴近水面 `y = 0.42–1.05m` 漂移。

### 5. 后处理 FXAA 抗锯齿 ＋ CAS 锐化 ＋ DPR 1.5（`postprocess.js` + `app.js`）
- 合成阶段内置轻量 FXAA 抗锯齿、自适应对比锐化（CAS）与暗部 S 曲线，同时将 `dpr` 上限回调至 `1.5`，全屏瓦片、龙鳞与远山竹海锐利扎实。
