<div align="center">

<img src="docs/images/banner.png" alt="Lumina · 流光绘境 Banner" width="100%" />

<br/>

# Lumina · 流光绘境

**简约高雅、自然融色的 Antigravity 桌面端原生壁纸与氛围插件**

[![Antigravity Plugin](https://img.shields.io/badge/Antigravity-Native%20Plugin-0e1e1f?style=flat-square)](https://github.com/Aurorawsj/antigravity-wallpaper-studio)
[![MCP App](https://img.shields.io/badge/UI-Minimal%20MCP%20App-166b5e?style=flat-square)](https://modelcontextprotocol.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-6b7280?style=flat-square)](LICENSE)

简体中文 · [English](README.en.md)

</div>

---

## ✨ 设计理念：化繁为简，无缝融合

**Lumina · 流光绘境** 基于 Antigravity 官方原生 **UI Theme Plugin** 与 **MCP App** 规范打造——免改客户端源码、免 CDP 注入、免折腾启动参数，打开即用。

借鉴经典音乐客户端的色彩过渡哲学，去掉一切冗余装饰与复杂设置条，让**侧边栏、首页与对话区**自然融进同一片柔和的氛围底色中，做到**高效、顺手、无割裂**。

| 核心特性 | 说明 |
| :--- | :--- |
| **自然融色 · 三种融合风格任选** | 整窗与左侧栏统一浸润在当前壁纸主色生成的底色中，彻底消除左右割裂；支持 **`左上晕染`**（向右向下双向渐隐融入）、**`顶部垂幕`** 与 **`全窗轻纱`** 三种无缝融合风格一键切换 |
| **极简双滑杆控制** | 砍掉繁杂冗余滑杆，右侧控制区只留最直观的 **`融合度`**（一键同步首页/对话/侧栏深浅）与 **`柔和度`**（清晰 ↔ 柔焦）两根滑杆 |
| **无限「已存方案」一键存档与还原** | 调好喜欢的壁纸、融合度与配色后，点 **`+ 保存方案`** 完整存档；换别的壁纸后在「已存方案」里点一下缩略图即可 **100% 无损还原** |
| **一步上传本地图片** | 点击顶栏 **`+ 上传图片`**、在窗口任意位置直接**拖拽多图**，或直接按 **`Ctrl+V`** 粘贴截图，自动压缩并提取和谐主题色 |
| **精选高审美画廊** | 默认精呈最具审美的 **36 款代表作**（涵盖极光星海、山海自然、宋韵矿物水墨与清雅浅色，搜索时可检索全部 80 款内置壁纸），分类精简为 **`精选 · 静态 · 动态 · 收藏 · 我的`** |
| **大号舒朗字体 · 三态外观切换** | 整体放大清晰字号，顶栏保留 **`↻ 检查更新`** 与 **`浅色 / 深色 / 随系统`** 三态切换；Windows 端自适应窗口大小与 DPI 同步侧栏透显 |

> 早期功能全集归档版仍保留于分支 [`archive/v1.5.0`](https://github.com/Aurorawsj/antigravity-wallpaper-studio/tree/archive/v1.5.0)。

---

## 🖼️ 界面实拍

<img src="docs/images/ui-gallery-dark.png" alt="Lumina · 流光绘境主界面" width="100%" />

<p align="center">
  <sub><b>流光绘境主界面 · 左上晕染无缝融色、大号舒朗字体、精选画廊与双滑杆极简控制坞</b></sub>
</p>

<details>
<summary><b>查看辅助侧边面板（Aux Side Pane）紧凑视图</b></summary>
<p align="center">
  <br/>
  <img src="docs/images/ui-sidepane.png" alt="侧边栏紧凑视图" width="380" />
</p>
</details>

---

## 🎨 精选内置壁纸一览

<img src="docs/images/showcase-dark.png" alt="深色精选" width="100%" />

<img src="docs/images/showcase-light.png" alt="浅色精选" width="100%" />

---

## ⚡ 快速安装与使用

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

### 启用步骤
1. 在 Antigravity **设置 › 外观（Settings › Appearance）** 中，将主题预设选为 **`Wallpaper Studio`**（或在 **插件 › Lumina · 流光绘境 › Themes** 点击 **Apply**）。
2. 从左侧边栏或侧边面板 `+` 菜单打开 **「流光绘境」**，点选壁纸或直接拖入本地图片即可实时生效。

---

## 🛠️ 本地开发与测试

```bash
npm install
npm run build
npm test
```

## 📄 开源协议

- 内置静态摄影源自 **Wikimedia Commons CC0** 与 **NASA / STScI Public Domain**。
- 本项目基于 [MIT License](LICENSE) 开源。
