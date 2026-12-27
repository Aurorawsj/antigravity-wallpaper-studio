<div align="center">

<img src="docs/images/banner.png" alt="Wallpaper Studio Banner" width="100%" />

<br/>

# Wallpaper Studio · 壁纸工坊

**高雅极简的 Antigravity 桌面端可视化壁纸与氛围主题插件**

[![Antigravity Plugin](https://img.shields.io/badge/Antigravity-Native%20Plugin-111318?style=flat-square)](https://github.com/Aurorawsj/antigravity-wallpaper-studio)
[![MCP App](https://img.shields.io/badge/UI-MCP%20App-255c8a?style=flat-square)](https://modelcontextprotocol.io)
[![Wallpapers](https://img.shields.io/badge/Presets-64%20(34%20Static%20%2B%2030%20Animated)-2d7a6f?style=flat-square)](#内置-64-款多元风格壁纸画廊)
[![License: MIT](https://img.shields.io/badge/License-MIT-6b7280?style=flat-square)](LICENSE)

简体中文 · [English](README.en.md)

</div>

---

## ✨ 核心亮点

**Wallpaper Studio（壁纸工坊）** 基于 Antigravity 原生 **UI Theme Plugin** 与 **MCP App** 规范打造——零客户端源码修改、零第三方 CSS 注入，即可在**左侧边栏**或**辅助侧边面板**中打开极简画廊，一键切换桌面壁纸与整体氛围配色。

| 特性 | 说明 |
| :--- | :--- |
| **单屏画廊** | 左上角切换画廊、上传和微调，右上角切换浅色或深色。滚动缩略图时，预览与透明度滑杆保持可见。 |
| **64 款内置精选壁纸** | **34 张**高清摄影壁纸（CC0 / NASA 公共领域）+ **30 款**纯 CSS 流光动态壁纸（**34 款深色 + 30 款浅色**），覆盖浓郁重彩、星空极光、山海自然、东方国风、极简建筑、清新花影、现代流彩等多元风格 |
| **一键全局即刻生效** | 默认开启全局同步模式——无论系统或 Antigravity 当前处于深色还是浅色模式，**点击任意一张壁纸即刻全局同步生效**（亦可在「微调」中切换为深浅分别设置） |
| **首页 & 对话双透明度直调** | 实时预览窗下方常驻 **首页透明度** 与 **对话透明度** 双滑杆（并在「微调」中支持阅读栏第三层独立透明度），拖动即实时预览并自动热重载落盘 |
| **自由上传与智能取色** | 支持拖拽/选取 `PNG · JPG · WebP（含动态）· SVG`，静态大图自动无感压缩为高清 WebP，支持本机路径直导，并自动从画面提取符合 **WCAG AA** 对比度的主题配色 |
| **零依赖开箱即用** | 服务端 `dist/server.cjs` 与单文件前端 `dist/app.html` 已预打包，配合 `IntersectionObserver` 懒加载，64 款壁纸丝滑浏览，安装无需 `npm install` |

---

## 🖼️ 界面实拍

### 精选画廊与常驻透明度直调（深色 / 浅色）

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-dark.png" alt="深色画廊视图" width="100%" />
      <sub><b>深色氛围 · 64 款分类画廊 + 首页/对话透明度直调</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-light.png" alt="浅色画廊视图" width="100%" />
      <sub><b>浅色氛围 · 清雅画廊 + 实时预览</b></sub>
    </td>
  </tr>
</table>

### 三层精细微调 · 自定义上传

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-customize-dark.png" alt="微调与配色" width="100%" />
      <sub><b>全局同步开关 · 三层独立壁纸与圆形色板</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ui-upload-light.png" alt="上传自定义壁纸" width="100%" />
      <sub><b>拖拽上传自动压缩 · 本机路径直接导入</b></sub>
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

## 🎨 内置 64 款多元风格壁纸画廊

### 部分深色与浓郁重彩代表作预览

<img src="docs/images/showcase-dark.png" alt="深色与重彩精选" width="100%" />

### 部分浅色与东方清雅代表作预览

<img src="docs/images/showcase-light.png" alt="浅色与国风精选" width="100%" />

### 完整内置系列分布（共 64 款：34 静态 + 30 动态）

| 风格系列 | 数量 | 包含壁纸一览 |
| :--- | :---: | :--- |
| **浓郁重彩（Rich & Moody）** | **14 款** | `绯影超跑` · `翠影棱光(动态)` · `港风霓虹(动态)` · `赤霞富士` · `落日熔金(动态)` · `绯紫极光` · `流金秋林` · `紫霞海岸` · `旷野暮金` · `青黛群山` · `银翼敞篷` · `霓虹天际(动态)` · `绯夜流霞(动态)` · `电光天窗(动态)` |
| **星空极光（Cosmos & Aurora）** | **13 款** | `星海微光` · `极光倒影` · `深空星崖(韦伯星云)` · `银河穹夜` · `雪林极光` · `大漠星夜` · `日冕微芒(动态)` · `极夜纱幔(动态)` · `星尘微息(动态)` · `月影清辉(动态)` · `曜石流光(动态)` · `深海蓝韵(动态)` · `钛金掠影(动态)` |
| **山海自然（Mountains & Nature）** | **10 款** | `雾隐松林` · `雪夜孤树` · `午夜雪峰` · `光影长廊` · `暮云富士` · `雪域苍穹` · `雾锁冰湖` · `流云漫岭` · `幽林流萤(动态)` · `深海焦散(动态)` |
| **国风建筑（Eastern Zen & Arch）** | **10 款** | `千里青绿(动态)` · `敦煌流沙(动态)` · `竹影清风(动态)` · `水墨晕染(动态)` · `素瓷流岚(动态)` · `静水涟漪(动态)` · `晴窗斜阳(动态)` · `金环星轨(动态)` · `晴空白筑` · `雾境银轿` |
| **清雅浅色（Airy Light & Mesh）** | **17 款** | `云海孤峰` · `晨雾林间` · `樱落浅空` · `暖沙涟漪` · `几何晴空` · `晴云飞鸥` · `碧海晴沙` · `柔粉晴云` · `纯白雪境` · `春野花影` · `珊瑚流彩(动态)` · `薄荷海风(动态)` · `晨曦金纱(动态)` · `破晓微曦(动态)` · `落樱微风(动态)` · `冰晶折光(动态)` · `暮紫云舒(动态)` |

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

## 📄 素材致谢与开源协议

- 内置 34 张高清摄影壁纸均源自 **Wikimedia Commons** 认证的 **CC0 1.0 Public Domain** 与 **NASA / STScI Public Domain** 影像档案。
- 内置 30 款动态壁纸采用纯 SVG + CSS `@keyframes` 编写，原生支持 `prefers-reduced-motion: reduce`。
- 本项目基于 [MIT License](LICENSE) 开源。
