<div align="center">

<img src="docs/images/banner.png" alt="Wallpaper Studio Banner" width="100%" />

<br/>

# Wallpaper Studio · 壁纸工坊

**高雅极简的 Antigravity 桌面端可视化壁纸与氛围主题插件**

[![Antigravity Plugin](https://img.shields.io/badge/Antigravity-Native%20Plugin-111318?style=flat-square)](https://github.com/Aurorawsj/antigravity-wallpaper-studio)
[![MCP App](https://img.shields.io/badge/UI-MCP%20App-255c8a?style=flat-square)](https://modelcontextprotocol.io)
[![Wallpapers](https://img.shields.io/badge/Presets-80%20(34%20Static%20%2B%2046%20Animated)-2d7a6f?style=flat-square)](#内置-80-款多元风格壁纸画廊)
[![License: MIT](https://img.shields.io/badge/License-MIT-6b7280?style=flat-square)](LICENSE)

简体中文 · [English](README.en.md)

</div>

---

## ✨ 核心亮点

**Wallpaper Studio（壁纸工坊）** 基于 Antigravity 原生 **UI Theme Plugin** 与 **MCP App** 规范打造——无需修改客户端源码，即可在**左侧边栏**或**辅助侧边面板**中打开极简画廊，一键切换桌面壁纸与整体氛围配色。

| 特性 | 说明 |
| :--- | :--- |
| **无限创意动态壁纸生成器（v2.0 新增）** | 全新「创作」工坊：内置 **流体极光 / 弥散光球 / 水墨山岚 / 建筑折光 / 深空星轨** 5 大艺术模板与 10 套美术馆配色配方，自定义三色、动效节奏与柔雾氛围，一键生成 4K 纯矢量动态 SVG（约 5–10 KiB）并直连应用 |
| **侧边栏毛玻璃透显与一键氛围配方（v2.0 升级）** | Windows 端侧栏壁纸透显升级 GPU 加速 **毛玻璃高斯柔焦（0–28px）** 与 **全窗 / 仅首页** 范围切换；预览区内置 **沉浸 / 专注 / 通透 / 极简** 四套一键氛围配方，一键协调首页、对话、侧栏毛玻璃与浮层卡片通透度 |
| **昼夜节律、定时轮播与撤销快照（v2.0 新增）** | 支持 **昼夜自动切换**（07:00 白昼浅色 / 19:00 夜晚深色）、**定时随机轮播**（按全部/收藏/深浅/自定义池每 15 分钟至每天切换）、顶栏 **随心一换**、**一键撤销**、自定义壁纸重命名及主题配方 JSON 导入导出 |
| **照片柔焦与电影滤镜工坊（v2.0 新增）** | 上传自定义静态照片时支持内置 **柔焦毛玻璃（0–18px）**、**暗角压暗** 与 **电影青橙 / 莫兰迪雾 / 黑白银盐 / 暖金黄昏** 滤镜预处理，普通照片秒变高可读性氛围壁纸 |
| **画廊搜索、收藏与宋代东方美学重塑** | 画廊支持即时关键词搜索与星标收藏；8 款国风动态壁纸全面重塑为低饱和宋代岩彩与水墨烟岚美学；Wallpaper Engine 浏览页支持搜索、按类型筛选及 `.webm / .mov` |
| **16 款互动场景** | 选择「互动」，移动鼠标体验局部光影与视差。点击预览左上角「展开」，在工坊内体验涟漪、花瓣和粒子轨迹。首页与对话区自动播放 SVG 动画。Windows 首页另有独立的鼠标光效开关。 |
| **80 款内置精选壁纸** | **34 张**高清摄影壁纸（CC0 / NASA 公共领域）+ **46 款** SVG 动态壁纸（合计 **49 款深色 + 31 款浅色**），覆盖浓郁重彩、星空极光、山海自然、宋代国风、极简建筑与清雅浅色等多元风格 |
| **一键全局即刻生效 & 三滑杆直调** | 默认全局同步双槽主题，预览下方常驻 **首页 / 对话 / 侧栏** 三滑杆直调，零依赖预打包开箱即用；原 `v1.5.0` 版本已完整归档于 [`archive/v1.5.0`](https://github.com/Aurorawsj/antigravity-wallpaper-studio/tree/archive/v1.5.0) 分支与 Release |

---

## 🖼️ 界面实拍

### 精选画廊与常驻透明度直调（深色 / 浅色）

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-dark.png" alt="深色画廊视图" width="100%" />
      <sub><b>深色氛围 · 80 款分类画廊 + 首页/对话透明度直调</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-light.png" alt="浅色画廊视图" width="100%" />
      <sub><b>浅色氛围 · 清雅画廊 + 实时预览</b></sub>
    </td>
  </tr>
</table>

### 无限创作工坊 · 侧栏通透与自动化微调

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-create.png" alt="无限动态壁纸创作工坊" width="100%" />
      <sub><b>创意工坊 · 5 大风格 × 10 套美术馆配方一键生成 4K 动态 SVG</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ui-customize-dark.png" alt="侧栏毛玻璃与昼夜节律" width="100%" />
      <sub><b>侧栏毛玻璃透显 · 昼夜自动切换 · 定时轮播与配色管理</b></sub>
    </td>
  </tr>
</table>

<details>
<summary><b>查看侧边栏（Aux Pane）紧凑布局实拍</b></summary>
<p align="center">
  <br/>
  <img src="docs/images/ui-sidepane.png" alt="侧边栏紧凑视图" width="380" />
</p>
</details>

---

## Windows 桌面与 Wallpaper Engine

![引擎详情示例，使用内置星环演示](docs/images/ui-engine.png)

启动 Steam 和 Wallpaper Engine，打开「引擎」，点封面进入详情。选 **实时联动 › 全窗口联动** 使用原引擎实时渲染。详见 [Wallpaper Engine 官方控制说明](https://help.wallpaperengine.io/en/functionality/cli.html)。

- 实时模式把独立的原作窗口叠加到前台 Antigravity 客户区。普通点击穿透，按住 Alt 可把鼠标交给作品，松开后恢复。具体反馈取决于作品。离开应用时隐藏图层。开关和强度在「微调」，也可在「引擎」停止联动。重开工坊时尝试恢复所选项目，需要引擎已运行。
- 整个窗口共享一层画面。标题栏、侧栏、输入区域附近会降低画面强度，对话与插件页使用阅读强度。透明叠加会影响正文对比度，建议首页 60%、阅读 18%。原生帧率取决于引擎、显卡与作品。轻量动态用于离线预览，源封面分辨率可能很低。
- 首页光效提供暖金星尘、水波涟漪、樱落微风、林间萤火、行星环绕、焰尾流星、薄荷气泡、紫藤旋涡、金色烟花、初雪斜落、霓虹光圈、双生流光等 12 种风格。


- **引擎** 会读取 Steam 创意工坊、本机项目和引擎内置项目的封面。选择静态封面、视频首帧、4 秒无声循环片段、动态封面或封面微动。导入后可在「我的」中再次选择。720p 以上的原片也会转换为轻量预览，动态片段宽 640 像素。原生场景、网页脚本和实时渲染需要在已启动的 Wallpaper Engine 中播放。「设为桌面」经过二次点击确认后更改 Windows 桌面。
- 转码需要可从 PATH 调用的 FFmpeg（含 libwebp）。程序也识别插件数据目录下的 `video-tools/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe`。安装包不含 FFmpeg、用户上传或创意工坊文件。
- **微调 › 侧栏壁纸透显与界面通透（v1.5）**：Antigravity 原生主题仅提供首页/对话壁纸槽位，支持将 `sidebar`、`card`、`border` 设为 `#rrggbbaa` 半透明以消除侧栏硬分割感；在 Windows 上开启 **侧栏壁纸透显** 后，会启动一个点击穿透（`WS_EX_TRANSPARENT`）的独立 WPF 羽化图层，按主窗口完整比例自动裁切当前壁纸（支持 PNG / JPG / WebP / SVG）并贴合左侧边栏，切换应用、缩小窗口或开启 Wallpaper Engine 全窗联动时自动隐藏，不修改客户端本体。
- **微调 › 首页鼠标光效** 使用独立的 Windows PowerShell/WPF 透明窗口。根据 Antigravity 前台窗口标题和范围判断首页，在光标附近绘制淡光和短尾迹，停止移动后淡出。仅在本机内存处理位置，不保存轨迹。系统限制 PowerShell 脚本时可能无法启动。关闭开关或退出插件服务可结束光效。
- **检查更新** 查询 GitHub 最新正式版。默认打开工坊时及前台每 30 分钟检查，可在微调关闭。发现新版时可稍后提醒或确认安装。插件核对发布文件 SHA-256 和版本，更新后重启 Antigravity。校验值来自同一 GitHub 仓库，未使用独立签名。

## 国风建筑

画廊默认将「国风建筑」放在「全部」之后。按住任意分类拖动即可排序，也可以在分类获得焦点后按 Alt + ← / →。顺序保存在本机，可在「微调 → 画廊分类」恢复默认顺序。

![新版国风插画和单屏画廊](docs/images/ui-east.png)

## 🎨 内置 80 款多元风格壁纸画廊

### 部分深色与浓郁重彩代表作预览

<img src="docs/images/showcase-dark.png" alt="深色与重彩精选" width="100%" />

### 部分浅色与东方清雅代表作预览

<img src="docs/images/showcase-light.png" alt="浅色与国风精选" width="100%" />

### 完整内置系列分布（共 80 款：34 静态 + 46 动态）

| 风格系列 | 数量 | 包含壁纸一览 |
| :--- | :---: | :--- |
| **互动场景** | **16 款** | 北境光幕 · 花信风 · 土星来信 · 烟雨远岫 · 星落长夜 · 潮汐来信 · 孔雀丝绒 · 鹤归云海 · 山灯浮金 · 初雪来时 · 蓝月潮生 · 珠光折扇 · 雨夜疾驰 · 日出松间 · 萤火入林 · 晨星轨道 |
| **浓郁重彩（Rich & Moody）** | **14 款** | `绯影超跑` · `翠影棱光(动态)` · `港风霓虹(动态)` · `赤霞富士` · `落日熔金(动态)` · `绯紫极光` · `流金秋林` · `紫霞海岸` · `旷野暮金` · `青黛群山` · `银翼敞篷` · `霓虹天际(动态)` · `绯夜流霞(动态)` · `电光天窗(动态)` |
| **星空极光（Cosmos & Aurora）** | **13 款** | `星海微光` · `极光倒影` · `深空星崖(韦伯星云)` · `银河穹夜` · `雪林极光` · `大漠星夜` · `日冕微芒(动态)` · `极夜纱幔(动态)` · `星尘微息(动态)` · `月影清辉(动态)` · `曜石流光(动态)` · `深海蓝韵(动态)` · `钛金掠影(动态)` |
| **山海自然（Mountains & Nature）** | **10 款** | `雾隐松林` · `雪夜孤树` · `午夜雪峰` · `光影长廊` · `暮云富士` · `雪域苍穹` · `雾锁冰湖` · `流云漫岭` · `幽林流萤(动态)` · `深海焦散(动态)` |
| **国风建筑（Eastern Zen & Arch）** | **9 款** | `漓江帆影(动态)` · `大漠飞天(动态)` · `竹海萤光(动态)` · `樱映朱塔(动态)` · `江南灯市(动态)` · `锦鲤荷塘(动态)` · `海上明灯(动态)` · `金阙云宫(动态)` · `晴空白筑` |
| **清雅浅色（Airy Light & Mesh）** | **18 款** | `雾境银轿` · `云海孤峰` · `晨雾林间` · `樱落浅空` · `暖沙涟漪` · `几何晴空` · `晴云飞鸥` · `碧海晴沙` · `柔粉晴云` · `纯白雪境` · `春野花影` · `珊瑚流彩(动态)` · `薄荷海风(动态)` · `晨曦金纱(动态)` · `破晓微曦(动态)` · `落樱微风(动态)` · `冰晶折光(动态)` · `暮紫云舒(动态)` |

---

## ⚡ 快速安装与使用

### 1. 一键安装（无需 `npm install`）

> 前置要求：本机已安装 **Antigravity Desktop** 与 **Node.js ≥ 20**。

**Windows (PowerShell):**

```powershell
git clone https://github.com/Aurorawsj/antigravity-wallpaper-studio.git
cd antigravity-wallpaper-studio
.\install.ps1
```

**macOS / Linux:**

```bash
git clone https://github.com/Aurorawsj/antigravity-wallpaper-studio.git
cd antigravity-wallpaper-studio
chmod +x install.sh && ./install.sh
```

### 2. 启用与一键换壁纸

1. 在 **设置 › 外观** 中，将浅色主题和深色主题的预设都选为 **Wallpaper Studio**。
2. 打开 **壁纸工坊 › 画廊**。点击「浅色壁纸」只筛选图片，点击缩略图才应用。无需提前切换外观。
3. 要保留图片与透明度，直接点右上角的 **浅色 / 深色**。在「微调」关闭同步后，可以分别编辑两套主题。

默认同步时，选图或切换配色会将桌面模式设为对应的浅色或深色，覆盖「跟随系统」。插件会更新本机 `~/.gemini/config/config.json` 中已启用的 Wallpaper Studio 配色缓存和模式。需要跟随系统时，在「微调」关闭同步，并在设置中选择跟随系统。上传的图片仅保存在本机插件目录。

---

## 🧩 架构原理

```mermaid
flowchart LR
    UI["壁纸工坊 MCP App<br/>dist/app.html"]
    SRV["本地 Node MCP 服务端<br/>dist/server.cjs"]
    ASSETS["插件壁纸库<br/>assets/*.webp / *.svg"]
    THEMES["双模式同步主题文件<br/>themes/wallpaper-dark.json<br/>themes/wallpaper-light.json"]
    HOST["Antigravity 桌面端<br/>原生主题引擎（实时热重载）"]

    UI -- "一键换图 / 透明度滑杆 / 分片上传" --> SRV
    SRV -- "校验与保存素材" --> ASSETS
    SRV -- "原子更新双槽主题" --> THEMES
    ASSETS --> HOST
    THEMES --> HOST
```

---

## 🛠️ 本地二次开发

```bash
npm install
npm run build
npm test
```

发布时同步修改版本并暂存构建产物，运行 `node src/release.mjs "更新说明"`。将生成的 ZIP 与 `studio-update.json` 一起上传到同版本 GitHub 正式版。

`src/scenes.mjs` 生成 8 款矢量场景和 8 款使用内置摄影图片的动态场景。互动效果在工坊中本地渲染，不跟踪其他窗口的鼠标活动。

## 📄 素材致谢与开源协议

- 内置 34 张高清摄影壁纸均源自 **Wikimedia Commons** 认证的 **CC0 1.0 Public Domain** 与 **NASA / STScI Public Domain** 影像档案。
- 内置 46 款动态与互动壁纸采用纯 SVG + CSS `@keyframes` 编写，原生支持 `prefers-reduced-motion: reduce`。
- 本项目基于 [MIT License](LICENSE) 开源。
