<div align="center">

<img src="docs/images/banner.png" alt="Wallpaper Studio Banner" width="100%" />

<br/>

# Wallpaper Studio

**A minimalist, interactive wallpaper & paired Dark/Light theme studio plugin for Antigravity Desktop.**

[![Antigravity Plugin](https://img.shields.io/badge/Antigravity-Native%20Plugin-111318?style=flat-square)](https://github.com/Aurorawsj/antigravity-wallpaper-studio)
[![MCP App](https://img.shields.io/badge/UI-MCP%20App-255c8a?style=flat-square)](https://modelcontextprotocol.io)
[![Wallpapers](https://img.shields.io/badge/Presets-16%20Static%20%26%20Animated-2d7a6f?style=flat-square)](#curated-wallpaper-gallery)
[![License: MIT](https://img.shields.io/badge/License-MIT-6b7280?style=flat-square)](LICENSE)

[简体中文](README.md) · English

</div>

---

## Highlights

Built strictly on Antigravity's native **UI Theme Plugin** and **MCP App** APIs — zero client patching, zero CSS hacks. Open **Wallpaper Studio** from the left sidebar or the side pane `+` menu to browse curated themes, upload your own images, and fine-tune every surface live.

- **16 Curated Wallpapers** — 10 high-resolution CC0 / Public Domain photographs + 6 serene pure-CSS animated ambient SVGs (8 Dark + 8 Light), one-click apply.
- **Custom Upload & Local Import** — Drag-and-drop `PNG · JPG · WebP (including animated) · SVG` with automatic client-side WebP optimization & chunked transfer, or import directly by local file path.
- **Per-Surface Precision** — Independent toggles, images, and opacity sliders for **Home**, **Chat**, and **Chat Column**.
- **Smart Palette Extraction** — Automatically derives harmonious, WCAG AA-checked Dark & Light color palettes from any uploaded image.
- **Zero Runtime Dependencies** — Pre-bundled `dist/server.cjs` and single-file `dist/app.html` work out of the box on Node.js ≥ 20.

---

## Interface Preview

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-dark.png" alt="Dark Gallery" width="100%" />
      <sub><b>Dark Mode · Curated Gallery & Live Home Preview</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-light.png" alt="Light Gallery" width="100%" />
      <sub><b>Light Mode · Curated Gallery & Live Home Preview</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-customize-dark.png" alt="Fine-Tune & Colors" width="100%" />
      <sub><b>Surface Opacity Sliders & Color Palette Orbs</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ui-upload-light.png" alt="Custom Upload" width="100%" />
      <sub><b>Minimalist Drag-and-Drop Upload & Path Import</b></sub>
    </td>
  </tr>
</table>

---

## Curated Wallpaper Gallery

### Dark Collection (5 Fine-Art Photos + 3 Animated Ambient)

<img src="docs/images/showcase-dark.png" alt="Dark Collection" width="100%" />

### Light Collection (5 Fine-Art Photos + 3 Animated Ambient)

<img src="docs/images/showcase-light.png" alt="Light Collection" width="100%" />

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

### Activate Once

1. In Antigravity Desktop, open **Settings › Appearance › Preset** and select **`Wallpaper Studio`** (or open **Plugins › Wallpaper Studio › Themes** and click **Apply**).
2. Open **Wallpaper Studio** from the left sidebar or the side pane `+` menu — every wallpaper click or slider change now live-reloads automatically.

---

## Development

```bash
npm install
npm run build
```

## Credits & License

- Built-in photography uses verified **CC0 1.0** (Wikimedia Commons Unsplash archive) and **NASA / STScI Public Domain** imagery (*JWST Carina Nebula Cosmic Cliffs*).
- Animated ambient wallpapers are pure CSS `@keyframes` SVGs honoring `prefers-reduced-motion: reduce`.
- Released under the [MIT License](LICENSE).
