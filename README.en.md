<div align="center">

<img src="docs/images/banner.png" alt="Wallpaper Studio Banner" width="100%" />

<br/>

# Wallpaper Studio

**Minimalist interactive wallpaper & atmosphere theme studio plugin for Antigravity Desktop.**

[![Antigravity Plugin](https://img.shields.io/badge/Antigravity-Native%20Plugin-111318?style=flat-square)](https://github.com/Aurorawsj/antigravity-wallpaper-studio)
[![MCP App](https://img.shields.io/badge/UI-MCP%20App-255c8a?style=flat-square)](https://modelcontextprotocol.io)
[![Wallpapers](https://img.shields.io/badge/Presets-64%20(34%20Static%20%2B%2030%20Animated)-2d7a6f?style=flat-square)](#highlights)
[![License: MIT](https://img.shields.io/badge/License-MIT-6b7280?style=flat-square)](LICENSE)

[简体中文](README.md) · English

</div>

---

## Highlights

- **64 Curated Presets** — **34** high-resolution CC0 / NASA Public Domain photographs + **30** pure-CSS animated ambient SVGs (**34 Dark + 30 Light**) spanning Rich Cinema, Cosmos & Aurora, Mountains & Ocean, Eastern Zen & Architecture, and Airy Morandi Mesh.
- **Instant Global Apply** — One click updates both Dark and Light theme slots simultaneously by default, so your Antigravity desktop updates immediately regardless of OS/App theme mode (with optional separate Dark/Light mode editing).
- **Always-Visible Opacity Sliders** — Direct **Home Opacity** and **Chat Opacity** sliders sit right below the live preview (plus an optional **Chat Column** layer in Fine-Tune).
- **Custom Upload & Smart Palette** — Drag-and-drop `PNG · JPG · WebP (including animated) · SVG` with automatic WebP compression, local path import, and WCAG AA palette extraction.

---

## Interface Preview

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-dark.png" alt="Dark Gallery" width="100%" />
      <sub><b>Dark Atmosphere · 64-Wallpaper Gallery & Direct Opacity Sliders</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-light.png" alt="Light Gallery" width="100%" />
      <sub><b>Light Atmosphere · Airy Gallery & Live Preview</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-customize-dark.png" alt="Fine-Tune" width="100%" />
      <sub><b>3-Layer Surface Controls & Color Orbs</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ui-upload-light.png" alt="Upload" width="100%" />
      <sub><b>Drag-and-Drop Upload & Local Path Import</b></sub>
    </td>
  </tr>
</table>

---

## Quick Start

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

Choose **Wallpaper Studio** for both light and dark presets under **Settings › Appearance**. Use the top-left tabs for Gallery, Upload and Adjust. Scroll the collection independently of the preview. Select any thumbnail to apply it, or use Light / Dark at the top right to keep the wallpaper and opacity.

Global sync updates the active Studio color overrides in `~/.gemini/config/config.json` and sets desktop appearance to Light or Dark when applying a wallpaper or palette. To follow the OS, disable global sync in Adjust and select System in Appearance. Uploaded images stay local.

## License

Released under the [MIT License](LICENSE).
