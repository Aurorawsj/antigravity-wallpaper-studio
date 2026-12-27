param([int]$OwnerPid,[string]$Marker)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName PresentationFramework,PresentationCore,WindowsBase
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class HomeLight {
 [StructLayout(LayoutKind.Sequential)] public struct Pt {public int X,Y;}
 [StructLayout(LayoutKind.Sequential)] public struct Rect {public int L,T,R,B;}
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern int GetWindowText(IntPtr h,StringBuilder s,int len);
 [DllImport("user32.dll")] static extern int GetWindowThreadProcessId(IntPtr h,out int pid);
 [DllImport("user32.dll")] static extern bool GetCursorPos(out Pt p);
 [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out Rect r);
 [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h,int i);
 [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr h,int i,int v);
 [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int w,int height,int flags);
 public static bool Home(out Pt p) {
  p=new Pt(); var h=GetForegroundWindow(); int id; GetWindowThreadProcessId(h,out id);
  var title=new StringBuilder(256); GetWindowText(h,title,256);
  if(title.ToString()!="Antigravity" || System.Diagnostics.Process.GetProcessById(id).ProcessName!="Antigravity")return false;
  Rect b; if(!GetWindowRect(h,out b)||!GetCursorPos(out p))return false;
  return p.X>b.L+(b.R-b.L)*.14 && p.X<b.R-20 && p.Y>b.T+90 && p.Y<b.T+(b.B-b.T)*.81;
 }
}
"@
$owner=[Diagnostics.Process]::GetProcessById($OwnerPid)
$w=[Windows.Window]::new()
$w.WindowStyle='None';$w.ResizeMode='NoResize';$w.ShowInTaskbar=$false
$w.ShowActivated=$false;$w.AllowsTransparency=$true;$w.Background='Transparent'
$w.Topmost=$true;$w.IsHitTestVisible=$false;$w.Width=300;$w.Height=300;$w.Opacity=0
$canvas=[Windows.Controls.Canvas]::new();$w.Content=$canvas
$glow=[Windows.Shapes.Ellipse]::new();$glow.Width=280;$glow.Height=280
$brush=[Windows.Media.RadialGradientBrush]::new()
foreach($stop in @(@('#85FFF6C0',0),@('#42FFB293',0.22),@('#2268CFFD',0.5),@('#0063C9FE',1))){
 $brush.GradientStops.Add([Windows.Media.GradientStop]::new([Windows.Media.ColorConverter]::ConvertFromString($stop[0]),$stop[1]))
}
$glow.Fill=$brush;[void]$canvas.Children.Add($glow);[Windows.Controls.Canvas]::SetLeft($glow,10);[Windows.Controls.Canvas]::SetTop($glow,10)
$dots=foreach($i in 0..13){
 $d=[Windows.Shapes.Ellipse]::new();$d.Width=3+($i%4);$d.Height=$d.Width
 $d.Fill=@('#FFF3BB','#FF9860','#FFFFFF','#54CACC')[$i%4];$d.Opacity=0;[void]$canvas.Children.Add($d);$d
}
$w.Show()
$h=[Windows.Interop.WindowInteropHelper]::new($w).Handle
[void][HomeLight]::SetWindowLong($h,-20,([HomeLight]::GetWindowLong($h,-20) -bor 0x080000A0))
$timer=[Windows.Threading.DispatcherTimer]::new()
$script:clock=[Diagnostics.Stopwatch]::StartNew()
$script:trail=@();$script:px=-1;$script:py=-1;$script:active=0
$styleFile=Join-Path (Split-Path $Marker) 'light-style.json'
$script:style=-1;$script:nextRead=0
$colors='FFBD72','51CFFF','FC90BD','B9FA79','9F98FF','FF6645','7EE6DA','E1C5FF','FFC635','A4CCFF','EF77FF','5CE8FF'
$timer.Add_Tick({
 try {
  if($owner.HasExited -or ![IO.File]::Exists($Marker)){ $timer.Stop();$w.Close();return }
  $now=$script:clock.ElapsedMilliseconds
  if($now -ge $script:nextRead){
    $script:nextRead=$now+400
    $choice=0
    if([IO.File]::Exists($styleFile)){$choice=[int][IO.File]::ReadAllText($styleFile)}
    if($choice -ne $script:style -and $choice -ge 0 -and $choice -lt 12){
      $script:style=$choice;$color=$colors[$choice]
      $brush.GradientStops[1].Color=[Windows.Media.ColorConverter]::ConvertFromString(('#66'+$color))
      $brush.GradientStops[2].Color=[Windows.Media.ColorConverter]::ConvertFromString(('#28'+$color))
      $glow.Opacity=if($choice -in 1,4,8){0.35}else{0.82}
      for($i=0;$i -lt 14;$i++){
        $d=$dots[$i];$d.Width=3+$i%4;$d.Height=$d.Width;$d.Stroke=$null
        $d.Fill=if($i%4 -eq 0){'#FFFFFF'}else{'#'+$color}
        if($choice -in 1,6,10){$d.Fill='Transparent';$d.Stroke='#'+$color;$d.StrokeThickness=1.4}
        if($choice -in 2,5,9){$d.Width=13;$d.Height=5}
        if($choice -eq 8){$d.Width=2;$d.Height=12}
        $d.RenderTransform=[Windows.Media.RotateTransform]::new(0)
      }
    }
  }
  $p=[HomeLight+Pt]::new()
  if(![HomeLight]::Home([ref]$p)){
   $w.Opacity=0;$timer.Interval=[TimeSpan]::FromMilliseconds(180);$script:trail=@();return
  }
  $now=$script:clock.ElapsedMilliseconds
  if($p.X -ne $script:px -or $p.Y -ne $script:py){
   $script:px=$p.X;$script:py=$p.Y;$script:active=$now
   $script:trail=@(@($p)+$script:trail|Select-Object -First 14)
  }
  $w.Opacity=[Math]::Max(0.0,1.0-($now-$script:active)/550.0)
  if($w.Opacity -le 0){$script:trail=@();$timer.Interval=[TimeSpan]::FromMilliseconds(60);return}
  $timer.Interval=[TimeSpan]::FromMilliseconds(22)
  $scale=[Windows.PresentationSource]::FromVisual($w).CompositionTarget.TransformToDevice.M11
  [void][HomeLight]::SetWindowPos($h,[IntPtr](-1),($p.X-150*$scale),($p.Y-150*$scale),0,0,17)
  for($i=0;$i -lt 14;$i++){
   $d=$dots[$i];if($i -ge $script:trail.Count){$d.Opacity=0;continue}
   $pt=$script:trail[$i];$angle=$now/410+$i*2.4
   $d.Opacity=1-$i/15
   $x=($pt.X-$p.X)/$scale;$y=($pt.Y-$p.Y)/$scale
   $u=$now/420+$i*0.47;$v=$now/190+$i
   $c=[Math]::Cos($u);$sine=[Math]::Sin($u)
   switch($script:style){
    0 {$x+=[Math]::Cos($angle)*(8+$i);$y+=[Math]::Sin($angle)*(8+$i)}
    1 {$d.Width=8+($i%5)*17;$d.Height=$d.Width*0.55;if($i%3){$d.Opacity=0}}
    2 {$x+=18*$sine;$y+=3*$i;$d.RenderTransform.Angle=$v*40}
    3 {$x+=28*[Math]::Sin($angle);$y-=3*$i+9*$c;$d.Opacity=0.55+0.45*[Math]::Cos($v)}
    4 {$x=0.28*$x+45*$c;$y=0.28*$y+22*$sine+12*$c}
    5 {$x-=2*$i;$y-=1.6*$i;$d.RenderTransform.Angle=40}
    6 {$d.Width=5+($i%4)*4;$d.Height=$d.Width;$x+=15*$c;$y-=$i*4}
    7 {$x+=17*$sine;$y+=20*$c}
    8 {$x+=3*$i*$c;$y+=3*$i*$sine;$d.RenderTransform.Angle=57.3*$u+90}
    9 {$x+=18*$c;$y+=4*$i;$d.RenderTransform.Angle=115}
    10 {$d.Width=6+2*$i;$d.Height=$d.Width;$y+=14*[Math]::Sin($v/2)}
    11 {$x+=10*$c;$y+=20*[Math]::Sin($u*2);if($i%2){$y-=40*[Math]::Sin($u*2);$d.Fill='#FF8FCD'}}
   }
   [Windows.Controls.Canvas]::SetLeft($d,(150+$x-$d.Width/2))
   [Windows.Controls.Canvas]::SetTop($d,(150+$y-$d.Height/2))
  }
 } catch { $w.Opacity=0; [Console]::Error.WriteLine($_.Exception.Message);$timer.Stop();$w.Close() }
})
$timer.Interval=[TimeSpan]::FromMilliseconds(80);$timer.Start()
$w.Add_Closed({[Windows.Threading.Dispatcher]::CurrentDispatcher.BeginInvokeShutdown([Windows.Threading.DispatcherPriority]::Normal)})
[Windows.Threading.Dispatcher]::Run()
