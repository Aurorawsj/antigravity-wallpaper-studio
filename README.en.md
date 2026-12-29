<div align="center">

<img src="docs/images/banner.png" alt="Wallpaper Studio Banner" width="100%" />

<br/>

# Wallpaper Studio

**Minimalist interactive wallpaper & atmosphere theme studio plugin for Antigravity Desktop.**

[![Antigravity Plugin](https://img.shields.io/badge/Antigravity-Native%20Plugin-111318?style=flat-square)](https://github.com/Aurorawsj/antigravity-wallpaper-studio)
[![MCP App](https://img.shields.io/badge/UI-MCP%20App-255c8a?style=flat-square)](https://modelcontextprotocol.io)
[![Wallpapers](https://img.shields.io/badge/Presets-80%20(34%20Static%20%2B%2046%20Animated)-2d7a6f?style=flat-square)](#highlights)
[![License: MIT](https://img.shields.io/badge/License-MIT-6b7280?style=flat-square)](LICENSE)

[简体中文](README.md) · English

</div>

---

## Highlights

Drag any gallery category to reorder it, or focus it and press Alt + Left / Right. The order is saved locally. Restore the default order under 微调 → 画廊分类.

**16 interactive scenes.** Choose 互动 and move the pointer over a tile or preview. Select 展开 to explore the wallpaper with parallax, ripples, petals or light trails. Windows also offers an optional click-through home pointer overlay via PowerShell and WPF. It uses the foreground window title and bounds, without logging coordinates. Home and chat play the SVG animations automatically.

- **80 Curated Presets** — **34** high-resolution CC0 / NASA Public Domain photographs + **46** animated SVGs (**42 Dark + 38 Light** overall) spanning Rich Cinema, Cosmos & Aurora, Mountains & Ocean, Eastern Zen & Architecture, and Airy Morandi Mesh.
- **Instant Global Apply** — One click updates both Dark and Light theme slots simultaneously by default, so your Antigravity desktop updates immediately regardless of OS/App theme mode (with optional separate Dark/Light mode editing).
- **Infinite SVG Wallpaper Studio (v2.0)** — Craft bespoke 4K animated SVG wallpapers in 5 art styles (*Aurora, Mesh Glow, Ink Horizon, Architectural Prism, Starfield Cosmos*) with 10 curated museum palettes, custom 3-color pickers, motion speed, and mist softness.
- **Frosted-Glass Sidebar Veil & Mood Formulas (v2.0)** — Native `#rrggbbaa` opacity sliders for **Sidebar Tint** and **Card / Button Glass** plus an optional Windows GPU-blurred click-through **Sidebar Wallpaper Veil** (`BlurEffect` `0–28px`, full-window or Home-only mode) and 4 one-click formulas (*Cinema / Focus / Glass / Minimal*).
- **Circadian Day/Night, Auto-Shuffle & Photo Filter Workshop (v2.0)** — Automate sunrise/sunset wallpaper shifts, interval shuffling across pools, 1-click Undo, custom upload renaming, JSON recipe import/export, and built-in photo soft-focus/vignette/film filters.
- **Instant Search, Favorites & Song-Dynasty Eastern Refresh** — Filter 80+ wallpapers by keyword or star favorites; redesigned 8 animated Eastern artworks in refined mineral ink aesthetics; search & type-filter local Wallpaper Engine libraries (`.mp4`, `.webm`, `.mov`). The previous `v1.5.0` release remains archived on branch [`archive/v1.5.0`](https://github.com/Aurorawsj/antigravity-wallpaper-studio/tree/archive/v1.5.0).
- **Custom Upload & Smart Palette** — Drag-and-drop `PNG · JPG · WebP (including animated) · SVG` with automatic WebP compression, local path import, and WCAG AA palette extraction.

---

## Interface Preview

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ui-gallery-dark.png" alt="Dark Gallery" width="100%" />
      <sub><b>Dark Atmosphere · 80-Wallpaper Gallery & Direct Opacity Sliders</b></sub>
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


## Windows integration

The Engine tab discovers local Steam Workshop previews. Import stills, animated previews, a silent four-second video loop, or a gently moving cover. Conversion requires FFmpeg with libwebp. Interactive originals require a running Wallpaper Engine and change the Windows desktop only after confirmation. No Workshop media is distributed.

The studio checks the latest GitHub release at launch and every 30 minutes while visible. Disable checks in Adjust. Installation requires confirmation, checks the package against the same release's SHA-256 and preserves user themes and images. Restart Antigravity after updating.

Live mode uses a separate Wallpaper Engine render window over the foreground Antigravity client area. Clicks pass through by default. Hold Alt for interaction supported by the original scene. Adjust the two intensity settings in Adjust or stop the link in Engine. Startup restoration needs a running Wallpaper Engine. The 12 optional home effects are independent of the chosen wallpaper.
