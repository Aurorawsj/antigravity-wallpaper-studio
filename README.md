<div align="center">

<img src="docs/images/banner.png" alt="Wallpaper Studio Banner" width="100%" />

<br/>

# Wallpaper Studio · 壁纸工坊

**高雅简约的 Antigravity 桌面端可视化壁纸与深浅配对主题插件**

[![Antigravity Plugin](https://img.shields.io/badge/Antigravity-Native%20Plugin-111318?style=flat-square)](https://github.com/Aurorawsj/antigravity-wallpaper-studio)
[![MCP App](https://img.shields.io/badge/UI-MCP%20App-255c8a?style=flat-square)](https://modelcontextprotocol.io)
[![Wallpapers](https://img.shields.io/badge/Presets-16%20Static%20%26%20Animated-2d7a6f?style=flat-square)](#内置精选壁纸画廊)
[![License: MIT](https://img.shields.io/badge/License-MIT-6b7280?style=flat-square)](LICENSE)

简体中文 · [English](README.en.md)

</div>

---

## ✨ 为什么做这个插件

**Wallpaper Studio（壁纸工坊）** 基于 Antigravity 原生 **UI Theme Plugin** 与 **MCP App** 机制构建——无需修改客户端源码、无需注入第三方 CSS，即可在 Antigravity 的**左侧边栏**或**辅助侧边面板**中打开高雅极简的交互界面，随时为你的桌面工作区更换深色与浅色配对壁纸。

| 核心特性 | 说明 |
| :--- | :--- |
| **16 套内置精选壁纸** | 10 张世界级高清摄影（CC0 / Public Domain）+ 6 款纯 CSS 极简光影动态壁纸，深色与浅色各 8 套，点击即切 |
| **自定义上传与本地导入** | 支持拖拽/选取 `PNG · JPG · WebP（含动态）· SVG`，静态大图自动压缩优化为高清 WebP，亦可直接粘贴本机路径导入 |
| **三层独立控制** | 分别独立开关、选图并调节 **首页（Home）**、**对话页（Chat）** 与 **阅读栏（ChatColumn）** 的壁纸与透明度 |
| **智能取色与自动配色** | 上传任意图片后自动提取主色调，合成符合 **WCAG AA** 对比度标准的深/浅配色方案，兼顾美感与阅读清晰度 |
| **零依赖开箱即用** | 服务端与单文件前端已预打包至 `dist/`，安装后无需 `npm install`，配置修改后自动热重载 |

---

## 🖼️ 界面实拍

### 深色与浅色画廊（宽屏全局视图）

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-dark.png" alt="深色画廊视图" width="100%" />
      <sub><b>深色模式 · 精选画廊与首页实时预览</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-light.png" alt="浅色画廊视图" width="100%" />
      <sub><b>浅色模式 · 精选画廊与首页实时预览</b></sub>
    </td>
  </tr>
</table>

### 画面与配色微调 · 自定义上传

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-customize-dark.png" alt="微调与配色" width="100%" />
      <sub><b>三层壁纸透明度滑杆 · 圆形色板与智能取色</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ui-upload-light.png" alt="上传自定义壁纸" width="100%" />
      <sub><b>极简拖拽上传 · 自动压缩优化与本机路径导入</b></sub>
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

## 🎨 内置精选壁纸画廊

所有内置壁纸均针对 Antigravity 首页渐隐遮罩与对话页低透明度护眼阅读做过视觉调优，单次点击即可同时切换壁纸与和谐配色。

### 🌙 深色精选 · Dark Collection（8 套）

<img src="docs/images/showcase-dark.png" alt="深色精选壁纸集合" width="100%" />

| 预设名称 | 类型 | 视觉氛围 | 推荐透明度（首页 / 对话） |
| :--- | :---: | :--- | :---: |
| **星海微光** *(默认)* | 静态摄影 | 碧海银河与山脊微光，沉静深邃 | `92% / 16%` |
| **雾隐松林** | 静态摄影 | 电影感黑白云雾针叶林，克制高级 | `90% / 15%` |
| **极光倒影** | 静态摄影 | 翡绿极光映照静湖，通透雅致 | `90% / 15%` |
| **雪夜孤树** | 静态摄影 | 北欧蓝灰雪雾与孤树，画廊极简 | `92% / 16%` |
| **深空星崖** | 静态摄影 | NASA 韦伯望远镜船底座星云 | `88% / 14%` |
| **曜石流光** | 动态光影 | 曜石黑与翠玉丝绸光影缓缓呼吸 | `96% / 24%` |
| **日冕微芒** | 动态光影 | 香槟金日冕光晕与极细星轨旋转 | `96% / 24%` |
| **深海蓝韵** | 动态光影 | 蓝宝石与暮紫柔和流波 | `96% / 24%` |

### ☀️ 浅色精选 · Light Collection（8 套）

<img src="docs/images/showcase-light.png" alt="浅色精选壁纸集合" width="100%" />

| 预设名称 | 类型 | 视觉氛围 | 推荐透明度（首页 / 对话） |
| :--- | :---: | :--- | :---: |
| **云海孤峰** *(默认)* | 静态摄影 | 澄蓝晴空与无垠云海，清朗开阔 | `94% / 20%` |
| **晨雾林间** | 静态摄影 | 淡雾林影与柔和晨光 | `90% / 18%` |
| **流云漫岭** | 静态摄影 | 柔光浮云掠过翠色山脊 | `92% / 18%` |
| **雾锁冰湖** | 静态摄影 | 清冷雪山与薄雾水岸 | `90% / 18%` |
| **樱落浅空** | 静态摄影 | 柔光枝头淡樱与春空 | `92% / 18%` |
| **素瓷流岚** | 动态光影 | 宣纸白与青瓷暖沙柔和云晕 | `96% / 28%` |
| **静水涟漪** | 动态光影 | 珍珠白与极细水波静谧微漾 | `96% / 28%` |
| **晨曦金纱** | 动态光影 | 香槟金与淡玫瑰丝绸流光 | `96% / 28%` |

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

安装脚本会将插件部署到全局插件目录 `~/.gemini/config/plugins/wallpaper-studio/`（升级时会自动保留你已保存的自定义主题配置）。

### 2. 首次启用主题（关键一步）

Antigravity 出于安全与体验原则不会自动替用户切换当前外观主题。安装完成后只需**手动应用一次**：

1. 在 Antigravity 中打开 **Settings › Appearance › Preset**（设置 › 外观 › 预设），选择 **`Wallpaper Studio`**；
   > 或者进入 **Plugins › Wallpaper Studio › Themes**，在深色/浅色主题卡片上点击 **Apply**。
2. 之后只需从**左侧边栏**或侧边面板 **`+`** 菜单打开 **壁纸工坊**，点击任意壁纸或上传自己的图片，桌面壁纸与配色便会**自动实时热重载生效**！
3. 随时可在 **Settings › Appearance › Preset** 中切换回 `Default` 或其他主题。

---

## 🧩 工作原理与架构

```mermaid
flowchart LR
    UI["壁纸工坊 MCP App 界面<br/>dist/app.html（隔离 iframe）"]
    SRV["本地 MCP 服务端<br/>dist/server.cjs（Node.js Stdio）"]
    ASSETS["插件资源目录<br/>assets/*.webp / *.svg"]
    THEMES["原生主题声明<br/>themes/wallpaper-dark.json<br/>themes/wallpaper-light.json"]
    HOST["Antigravity 桌面端<br/>原生主题引擎（自动热重载）"]

    UI -- "app.callServerTool()<br/>一键换图 / 分片上传 / 调色" --> SRV
    SRV -- "校验与写入图片" --> ASSETS
    SRV -- "原子更新主题配置" --> THEMES
    ASSETS --> HOST
    THEMES --> HOST
```

### 目录结构

```text
antigravity-wallpaper-studio/
├── plugin.json               # Antigravity 插件清单
├── mcp_config.json           # MCP App 服务入口配置
├── assets/                   # 16 套内置壁纸与插件图标
├── themes/                   # 默认深色与浅色主题配置
├── dist/                     # 预打包产物（server.cjs + 单文件 app.html）
├── src/                      # TypeScript 完整源码与 esbuild 构建脚本
├── install.ps1 / install.sh  # 跨平台一键安装脚本
└── docs/images/              # README 实机截图与壁纸画廊预览
```

---

## 🛠️ 本地二次开发

如果你想修改界面样式、扩充内置壁纸或定制配色算法：

```bash
npm install
npm run build
```

执行 `npm run build` 会通过 `esbuild` 重新打包 `dist/server.cjs` 与自包含单文件 `dist/app.html`，随后重新运行 `install.ps1` / `install.sh` 并在 Antigravity 的 **MCP Servers** 中刷新 `wallpaper-studio_studio` 即可预览改动。

---

## 📄 素材致谢与开源协议

- 内置 10 张高清摄影作品均来自 **Wikimedia Commons** 标注为 **CC0 1.0 Public Domain Dedication**（Unsplash 早期 CC0 归档）及 **NASA / STScI Public Domain**（James Webb Space Telescope *Cosmic Cliffs*）。
- 内置 6 款动态光影壁纸由纯 SVG + CSS `@keyframes` 手工编写，原生遵循 `prefers-reduced-motion: reduce` 无障碍规范。
- 本项目基于 [MIT License](LICENSE) 开源，欢迎 Star、Fork 与 PR！
