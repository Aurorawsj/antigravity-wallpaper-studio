#!/usr/bin/env bash
set -euo pipefail

SOURCE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${HOME}/.gemini/config/plugins/wallpaper-studio"

echo "Installing Wallpaper Studio -> ${TARGET_DIR}"

mkdir -p "${TARGET_DIR}/dist" "${TARGET_DIR}/assets" "${TARGET_DIR}/themes"

cp -f "${SOURCE_DIR}/plugin.json" "${TARGET_DIR}/plugin.json"
cp -f "${SOURCE_DIR}/mcp_config.json" "${TARGET_DIR}/mcp_config.json"
cp -f "${SOURCE_DIR}/dist/"* "${TARGET_DIR}/dist/"
cp -f "${SOURCE_DIR}/assets/"preset-* "${TARGET_DIR}/assets/"
cp -f "${SOURCE_DIR}/assets/"logo.svg "${TARGET_DIR}/assets/"

# Preserve existing customized themes on upgrade
for theme_file in wallpaper-dark.json wallpaper-light.json; do
  if [ ! -f "${TARGET_DIR}/themes/${theme_file}" ]; then
    cp -f "${SOURCE_DIR}/themes/${theme_file}" "${TARGET_DIR}/themes/${theme_file}"
  fi
done

echo ""
echo "Installation complete!"
echo "Next steps in Antigravity Desktop:"
echo "  1. Open 'Wallpaper Studio' from the left sidebar or side pane '+' menu."
echo "  2. In Plugins > Wallpaper Studio > Themes, click 'Apply' (or Settings > Appearance > Preset > Wallpaper Studio)."
