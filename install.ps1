<#
.SYNOPSIS
  Install Antigravity Wallpaper Studio plugin into the global Antigravity plugins directory.
#>
$ErrorActionPreference = 'Stop'

$SourceDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$TargetDir = Join-Path $env:USERPROFILE '.gemini\config\plugins\wallpaper-studio'

Write-Host "Installing Lumina · 流光绘境 (Wallpaper Studio v3.0) -> $TargetDir" -ForegroundColor Cyan

New-Item -ItemType Directory -Force -Path `
  $TargetDir, `
  (Join-Path $TargetDir 'dist'), `
  (Join-Path $TargetDir 'assets'), `
  (Join-Path $TargetDir 'themes') | Out-Null

Copy-Item (Join-Path $SourceDir 'plugin.json') (Join-Path $TargetDir 'plugin.json') -Force
Copy-Item (Join-Path $SourceDir 'mcp_config.json') (Join-Path $TargetDir 'mcp_config.json') -Force
Copy-Item (Join-Path $SourceDir 'dist\*') (Join-Path $TargetDir 'dist') -Force
Copy-Item (Join-Path $SourceDir 'assets\preset-*') (Join-Path $TargetDir 'assets') -Force
Copy-Item (Join-Path $SourceDir 'assets\logo.svg') (Join-Path $TargetDir 'assets') -Force

# Preserve user-customized themes if already installed; otherwise copy defaults
foreach ($themeFile in @('wallpaper-dark.json', 'wallpaper-light.json')) {
  $destTheme = Join-Path $TargetDir "themes\$themeFile"
  if (-not (Test-Path $destTheme)) {
    Copy-Item (Join-Path $SourceDir "themes\$themeFile") $destTheme -Force
  }
}

Write-Host ""
Write-Host "Installation complete!" -ForegroundColor Green
Write-Host "Next steps in Antigravity Desktop:"
Write-Host "  1. Open '流光绘境' from the left sidebar or the side pane '+' menu."
Write-Host "  2. In Plugins > Lumina · 流光绘境 > Themes, click 'Apply' (or Settings > Appearance > Preset > Wallpaper Studio)."
