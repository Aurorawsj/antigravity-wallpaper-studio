param([int]$OwnerPid,[string]$StateFile,[string]$LiveReadyFile)
$ErrorActionPreference='Stop'
# Ignore a second helper for this plugin service during a live update.
$created = $false
$guard = [Threading.Mutex]::new($true, "Local\LuminaSidebar-$OwnerPid", [ref]$created)
if (!$created) { $guard.Dispose(); return }
Add-Type -AssemblyName PresentationFramework,PresentationCore,WindowsBase
Add-Type @"
using System;
using System.Text;
using System.Diagnostics;
using System.Runtime.InteropServices;
public static class SidebarHost {
  [StructLayout(LayoutKind.Sequential)] public struct Rect { public int L,T,R,B; }
  [StructLayout(LayoutKind.Sequential)] public struct Pt { public int X,Y; }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int len);
  [DllImport("user32.dll")] static extern int GetWindowThreadProcessId(IntPtr h, out int pid);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out Rect rect);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref Pt p);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out Pt p);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] public static extern int GetDpiForWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr h, int i, int v);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int w, int height, int flags);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  public static void EnableDpi() {
    try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch {}
  }
  public static double DpiScale(IntPtr h) {
    try { int d = GetDpiForWindow(h); return d > 0 ? d / 96.0 : 1.0; } catch { return 1.0; }
  }
  public static bool TryAntigravity(out IntPtr hwnd, out int x, out int y, out int w, out int h, out double dpi, out bool zoomed, out bool isHome) {
    hwnd = GetForegroundWindow(); x = y = w = h = 0; dpi = 1.0; zoomed = false; isHome = false;
    if (hwnd == IntPtr.Zero || IsIconic(hwnd)) return false;
    int pid; GetWindowThreadProcessId(hwnd, out pid);
    string proc = "";
    try { proc = Process.GetProcessById(pid).ProcessName.ToLowerInvariant(); } catch { return false; }
    if (proc != "antigravity") return false;
    var sb = new StringBuilder(260); GetWindowText(hwnd, sb, 260);
    string caption = sb.ToString();
    if (!caption.Equals("Antigravity", StringComparison.OrdinalIgnoreCase) && !caption.EndsWith("Antigravity", StringComparison.OrdinalIgnoreCase)) return false;
    Rect rc; if (!GetClientRect(hwnd, out rc)) return false;
    Pt origin = new Pt(); ClientToScreen(hwnd, ref origin);
    dpi = DpiScale(hwnd);
    x = origin.X; y = origin.Y; w = rc.R - rc.L; h = rc.B - rc.T;
    zoomed = IsZoomed(hwnd);
    isHome = caption.Equals("Antigravity", StringComparison.OrdinalIgnoreCase);
    return w >= (int)(620 * dpi) && h >= (int)(240 * dpi);
  }
}
"@
[SidebarHost]::EnableDpi()
$owner = [Diagnostics.Process]::GetProcessById($OwnerPid)

$w = [Windows.Window]::new()
$w.WindowStyle = 'None'
$w.ResizeMode = 'NoResize'
$w.ShowInTaskbar = $false
$w.ShowActivated = $false
$w.AllowsTransparency = $true
$w.Background = 'Transparent'
$w.Topmost = $true
$w.IsHitTestVisible = $false
$w.Opacity = 0
$w.Width = 260
$w.Height = 600

$clip = [Windows.Controls.Border]::new()
$clip.ClipToBounds = $true
$clip.CornerRadius = [Windows.CornerRadius]::new(8, 0, 0, 8)

$canvas = [Windows.Controls.Canvas]::new()
$canvas.ClipToBounds = $true

$frame = [Windows.Controls.Grid]::new()
$frame.ClipToBounds = $true
[Windows.Controls.Canvas]::SetLeft($frame, 0)
[Windows.Controls.Canvas]::SetTop($frame, 0)

$blurEffect = [Windows.Media.Effects.BlurEffect]::new()
$blurEffect.Radius = 12
$blurEffect.RenderingBias = [Windows.Media.Effects.RenderingBias]::Performance

$img = [Windows.Controls.Image]::new()
$img.Stretch = 'UniformToFill'
$img.HorizontalAlignment = 'Center'
$img.VerticalAlignment = 'Center'
$img.Effect = $blurEffect
[Windows.Media.RenderOptions]::SetBitmapScalingMode($img, [Windows.Media.BitmapScalingMode]::HighQuality)

[void]$frame.Children.Add($img)
[void]$canvas.Children.Add($frame)
$clip.Child = $canvas
$w.Content = $clip

$w.Show()
$hwndSelf = [Windows.Interop.WindowInteropHelper]::new($w).Handle
[void][SidebarHost]::SetWindowLong($hwndSelf, -20, ([SidebarHost]::GetWindowLong($hwndSelf, -20) -bor 0x080800A0))
[void][SidebarHost]::ShowWindow($hwndSelf, 0)

function Load-BitmapSafe([string]$path) {
  if ([string]::IsNullOrWhiteSpace($path) -or ![IO.File]::Exists($path)) { return $null }
  try {
    $bytes = [IO.File]::ReadAllBytes($path)
    if ($bytes.Length -lt 16) { return $null }
    $ms = New-Object IO.MemoryStream (,$bytes)
    $bi = New-Object Windows.Media.Imaging.BitmapImage
    $bi.BeginInit()
    $bi.CacheOption = [Windows.Media.Imaging.BitmapCacheOption]::OnLoad
    $bi.StreamSource = $ms
    $bi.EndInit()
    $bi.Freeze()
    $ms.Dispose()
    return $bi
  } catch {
    return $null
  }
}

# Read only the host's persisted panel width. Keep the last good value during writes.
$script:layoutWidth = 0
$script:layoutTime = 0
$layoutPath = Join-Path $env:APPDATA 'Antigravity\app_storage.json'
function Read-LayoutWidth {
  try {
    $stamp = [IO.File]::GetLastWriteTimeUtc($layoutPath).Ticks
    if ($stamp -eq $script:layoutTime) { return }
    $raw = [IO.File]::ReadAllText($layoutPath)
    if ($raw -match '(?m)^\s*"sidebarWidth"\s*:\s*"?(\d+(?:\.\d+)?)"?' ) {
      $v = [double]::Parse($Matches[1], [Globalization.CultureInfo]::InvariantCulture)
      if ($v -ge 140 -and $v -le 1000) { $script:layoutWidth = $v }
    }
    $script:layoutTime = $stamp
  } catch {}
}
Read-LayoutWidth
$script:lastTick = [DateTime]::MinValue
$script:lastImageKey = ''
$script:enabled = $false
$script:opacity = 0.24
$script:widthDip = 260
$script:blurRadius = 12.0
$script:mode = 'always'
$script:blendStyle = 'corner'
$script:lblend = ''
$script:hasImage = $false

function Apply-BlendMask([string]$style) {
  if ($style -eq $script:lblend) { return }
  $script:lblend = $style
  if ($style -eq 'top') {
    # Top-down misty curtain dissolve
    $m = [Windows.Media.LinearGradientBrush]::new()
    $m.StartPoint = [Windows.Point]::new(0.5, 0)
    $m.EndPoint = [Windows.Point]::new(0.5, 1)
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(255, 255, 255, 255), 0.0))
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(215, 255, 255, 255), 0.35))
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(72, 255, 255, 255), 0.72))
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(0, 255, 255, 255), 1.0))
    $clip.OpacityMask = $m
  } elseif ($style -eq 'full') {
    # Full-height gentle right-edge feather (seamless horizontal merge into main pane)
    $m = [Windows.Media.LinearGradientBrush]::new()
    $m.StartPoint = [Windows.Point]::new(0, 0.5)
    $m.EndPoint = [Windows.Point]::new(1, 0.5)
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(245, 255, 255, 255), 0.0))
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(220, 255, 255, 255), 0.68))
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(90, 255, 255, 255), 0.88))
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(0, 255, 255, 255), 1.0))
    $clip.OpacityMask = $m
  } else {
    # QQ-Music-inspired two-axis top-left corner dissolve (rightward + downward)
    $m = [Windows.Media.RadialGradientBrush]::new()
    $m.GradientOrigin = [Windows.Point]::new(0.06, 0.04)
    $m.Center = [Windows.Point]::new(0.10, 0.12)
    $m.RadiusX = 0.96
    $m.RadiusY = 0.84
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(255, 255, 255, 255), 0.0))
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(228, 255, 255, 255), 0.42))
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(88, 255, 255, 255), 0.76))
    $m.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.Color]::FromArgb(0, 255, 255, 255), 1.0))
    $clip.OpacityMask = $m
  }
}
Apply-BlendMask 'corner'
$script:shown = $false
$script:lx = -99999; $script:ly = -99999; $script:lw = -1; $script:lh = -1; $script:lfw = -1; $script:lzoom = $false; $script:lblur = -1.0
$script:curAlpha = 0.0
$script:pollCounter = 0

function Reload-State {
  if (![IO.File]::Exists($StateFile)) { $script:enabled = $false; return }
  $mtime = [IO.File]::GetLastWriteTimeUtc($StateFile)
  if ($mtime -eq $script:lastTick) { return }
  $script:lastTick = $mtime
  try {
    $cfg = Get-Content -LiteralPath $StateFile -Raw -Encoding UTF8 | ConvertFrom-Json
    $script:enabled = [bool]$cfg.enabled
    $opVal = [double]$cfg.opacity
    if ($opVal -gt 1.0) { $opVal = $opVal / 100.0 }
    $script:opacity = [Math]::Max(0.0, [Math]::Min(0.65, $opVal))
    $wd = [int]$cfg.width
    if ($wd -lt 160) { $wd = 260 }
    $script:widthDip = [Math]::Max(160, [Math]::Min(440, $wd))
    $br = if ($null -ne $cfg.blur) { [double]$cfg.blur } else { 12.0 }
    $script:blurRadius = [Math]::Max(0.0, [Math]::Min(28.0, $br))
    $script:mode = if ($cfg.mode -eq 'home') { 'home' } else { 'always' }
    $bs = if ($cfg.blendStyle -eq 'top' -or $cfg.blendStyle -eq 'full') { [string]$cfg.blendStyle } else { 'corner' }
    $script:blendStyle = $bs
    Apply-BlendMask $bs

    if ([Math]::Abs($script:blurRadius - $script:lblur) -gt 0.2) {
      $script:lblur = $script:blurRadius
      if ($script:blurRadius -le 0.5) {
        $img.Effect = $null
        $img.Margin = [Windows.Thickness]::new(0)
      } else {
        $blurEffect.Radius = $script:blurRadius
        $img.Effect = $blurEffect
        $img.Margin = [Windows.Thickness]::new(0)
      }
    }

    $imgPath = [string]$cfg.imagePath
    $fbPath = [string]$cfg.fallbackPath
    $imgStamp = if ($imgPath -and [IO.File]::Exists($imgPath)) { [IO.File]::GetLastWriteTimeUtc($imgPath).Ticks } else { 0 }
    $fbStamp = if ($fbPath -and [IO.File]::Exists($fbPath)) { [IO.File]::GetLastWriteTimeUtc($fbPath).Ticks } else { 0 }
    $imgKey = "$imgPath|$imgStamp|$fbPath|$fbStamp"
    if ($imgKey -ne $script:lastImageKey) {
      $bmp = $null
      if ($imgPath -and !$imgPath.EndsWith('.svg', [StringComparison]::OrdinalIgnoreCase)) {
        $bmp = Load-BitmapSafe $imgPath
      }
      if ($null -eq $bmp -and $fbPath) {
        $bmp = Load-BitmapSafe $fbPath
      }
      if ($null -ne $bmp) {
        $img.Source = $bmp
        $script:hasImage = $true
        $script:lastImageKey = $imgKey
      } else {
        $script:hasImage = $false
      }
    }
  } catch {}
}

Reload-State

$timer = [Windows.Threading.DispatcherTimer]::new()
$timer.Add_Tick({
  try {
    if ($owner.HasExited -or ![IO.File]::Exists($StateFile)) {
      $timer.Stop(); $w.Close(); return
    }
    $script:pollCounter++
    if (($script:pollCounter % 3) -eq 0) { Reload-State }
    if (!$script:enabled -or $script:opacity -le 0.005 -or !$script:hasImage -or ($LiveReadyFile -and [IO.File]::Exists($LiveReadyFile))) {
      if ($script:shown) {
        $w.Opacity = 0; $script:curAlpha = 0.0
        [void][SidebarHost]::ShowWindow($hwndSelf, 0)
        $script:shown = $false
      }
      $timer.Interval = [TimeSpan]::FromMilliseconds(160)
      return
    }

    $fg = [IntPtr]::Zero
    $gx = 0; $gy = 0; $gw = 0; $gh = 0; $dpi = 1.0; $zoomed = $false; $isHome = $false
    $valid = [SidebarHost]::TryAntigravity([ref]$fg, [ref]$gx, [ref]$gy, [ref]$gw, [ref]$gh, [ref]$dpi, [ref]$zoomed, [ref]$isHome)
    if (!$valid -or ($script:mode -eq 'home' -and !$isHome)) {
      if ($script:shown) {
        $w.Opacity = 0; $script:curAlpha = 0.0
        [void][SidebarHost]::ShowWindow($hwndSelf, 0)
        $script:shown = $false
      }
      $timer.Interval = [TimeSpan]::FromMilliseconds(130)
      return
    }

    $srcVisual = [Windows.PresentationSource]::FromVisual($w)
    $wpfScale = if ($null -ne $srcVisual -and $null -ne $srcVisual.CompositionTarget) { $srcVisual.CompositionTarget.TransformToDevice.M11 } else { $dpi }
    if ($wpfScale -le 0) { $wpfScale = $dpi }
    $fullW = $gw / $wpfScale
    $fullH = $gh / $wpfScale

    # Auto-adapt to window width & DPI; hide smoothly when Antigravity collapses the sidebar on narrow windows
    if (($script:pollCounter % 6) -eq 1) { Read-LayoutWidth }
    $layoutWidth = if ($script:layoutWidth -gt 0) { $script:layoutWidth } else { $script:widthDip }
    $sidePx = [Math]::Min([int][Math]::Round($layoutWidth * $dpi), [int]($gw * 0.6))
    if ($fullW -lt 760) { $sidePx = 0 }
    $sideDip = $sidePx / $wpfScale
    $barDip = [Math]::Round(46.0 * $dpi) / $wpfScale

    if (!$script:shown -or $script:lx -ne $gx -or $script:ly -ne $gy -or $script:lw -ne $sidePx -or $script:lh -ne $gh -or [Math]::Abs($script:lfw - $fullW) -gt 0.5 -or $script:lzoom -ne $zoomed) {
      $script:lx = $gx; $script:ly = $gy; $script:lw = $sidePx; $script:lh = $gh; $script:lfw = $fullW; $script:lzoom = $zoomed
      $clip.CornerRadius = if ($zoomed) { [Windows.CornerRadius]::new(0) } else { [Windows.CornerRadius]::new(8, 0, 0, 8) }
      # One continuous surface, no paint inside the main view.
      $bar = [Windows.Media.RectangleGeometry]::new([Windows.Rect]::new(0,0,$fullW,$barDip))
      $left = [Windows.Media.RectangleGeometry]::new([Windows.Rect]::new(0,0,$sideDip,$fullH))
      $shape = [Windows.Media.CombinedGeometry]::new([Windows.Media.GeometryCombineMode]::Union,$bar,$left)
      $shape.Freeze()
      $clip.Clip = $shape
      $w.Width = $fullW
      $w.Height = $fullH
      $frame.Width = $fullW
      $frame.Height = $fullH
      [void][SidebarHost]::SetWindowPos($hwndSelf, [IntPtr](-1), $gx, $gy, $gw, $gh, 0x0050)
      $script:shown = $true
    }

    $target = $script:opacity
    $diff = $target - $script:curAlpha
    if ([Math]::Abs($diff) -gt 0.008) {
      $script:curAlpha += [Math]::Sign($diff) * [Math]::Min(0.045, [Math]::Abs($diff))
      $w.Opacity = $script:curAlpha
      $timer.Interval = [TimeSpan]::FromMilliseconds(22)
    } else {
      if ($script:curAlpha -ne $target) {
        $script:curAlpha = $target
        $w.Opacity = $target
      }
      $timer.Interval = [TimeSpan]::FromMilliseconds(45)
    }
  } catch {
    $w.Opacity = 0
    [Console]::Error.WriteLine($_.Exception.Message)
    $timer.Stop(); $w.Close()
  }
})
$timer.Interval = [TimeSpan]::FromMilliseconds(50)
$timer.Start()
$w.Add_Closed({ [Windows.Threading.Dispatcher]::CurrentDispatcher.BeginInvokeShutdown([Windows.Threading.DispatcherPriority]::Normal) })
try { [Windows.Threading.Dispatcher]::Run() } finally { $guard.ReleaseMutex(); $guard.Dispose() }
