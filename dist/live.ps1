param([int]$OwnerPid,[string]$Marker,[string]$Title)
$ErrorActionPreference='Stop'
Add-Type @"
using System;
using System.Text;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.IO;
using System.Threading;
public static class StudioLive {
 [StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,W,H;}
 [StructLayout(LayoutKind.Sequential)]public struct P{public int X,Y;}
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern IntPtr FindWindow(string c,string title);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetWindowText(IntPtr h,StringBuilder s,int len);
 [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")]static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")]static extern int GetWindowThreadProcessId(IntPtr h,out int pid);
 [DllImport("user32.dll")]static extern bool GetClientRect(IntPtr h,out R rect);
 [DllImport("user32.dll")]static extern bool ClientToScreen(IntPtr h,ref P p);
 [DllImport("user32.dll")]static extern bool GetCursorPos(out P p);
 [DllImport("user32.dll")]static extern short GetAsyncKeyState(int key);
 [DllImport("user32.dll")]static extern int GetDpiForWindow(IntPtr h);
 [DllImport("user32.dll")]static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
 [DllImport("user32.dll")]static extern bool IsWindow(IntPtr h);
 [DllImport("user32.dll")]static extern int GetWindowLong(IntPtr h,int i);
 [DllImport("user32.dll")]static extern int SetWindowLong(IntPtr h,int i,int value);
 [DllImport("user32.dll")]static extern bool ShowWindow(IntPtr h,int cmd);
 [DllImport("user32.dll")]static extern bool SetWindowPos(IntPtr h,IntPtr z,int x,int y,int w,int height,int flags);
 [DllImport("user32.dll")]static extern bool SetLayeredWindowAttributes(IntPtr h,int color,byte alpha,int flags);
 [DllImport("user32.dll")]static extern bool PostMessage(IntPtr h,int msg,int w,int l);
 static string App(IntPtr h){try{int pid;GetWindowThreadProcessId(h,out pid);return Process.GetProcessById(pid).ProcessName.ToLowerInvariant();}catch{return "";}}
 static string Text(IntPtr h){var b=new StringBuilder(260);GetWindowText(h,b,260);return b.ToString();}
 public static void Run(int pid,string marker,string title){
  SetThreadDpiAwarenessContext(new IntPtr(-4));
  var owner=Process.GetProcessById(pid);
  IntPtr h=IntPtr.Zero,host=IntPtr.Zero;
  for(int i=0;i<180;i++){
    h=FindWindow(null,title);
    if(h!=IntPtr.Zero)break;
    Thread.Sleep(100);
  }
  if(h==IntPtr.Zero||!(App(h)=="wallpaper64"||App(h)=="wallpaper32"))throw new Exception("Wallpaper Engine preview unavailable");
  try {
    ShowWindow(h,0);
    int ex=(GetWindowLong(h,-20)|0x08080080)&~0x40000;
    SetWindowLong(h,-16,GetWindowLong(h,-16)&~0x00CF0000);
    SetWindowLong(h,-20,ex|32);
    bool shown=false,interactive=false;
    int x=0,y=0,w=0,height=0,last=-1,alpha=60,reading=18,shownAlpha=0,frame=0;
    File.WriteAllText(marker+".ready",title);
    while(IsWindow(h)&&!owner.HasExited&&File.Exists(marker)){
      if(frame++%10==0){
        string[] settings=File.ReadAllText(marker).Split(',');
        int a,m;
        if(settings.Length>1&&Int32.TryParse(settings[0],out a)&&Int32.TryParse(settings[1],out m)){
          alpha=Math.Max(5,Math.Min(90,a));reading=Math.Max(5,Math.Min(50,m));
        }
      }
      var fg=GetForegroundWindow();
      if(fg==h&&host!=IntPtr.Zero){SetForegroundWindow(host);fg=host;}
      string caption=Text(fg);
      if(!caption.EndsWith("Antigravity",StringComparison.OrdinalIgnoreCase)||App(fg)!="antigravity"){
        if(shown){ShowWindow(h,0);shown=false;}
        Thread.Sleep(110);continue;
      }
      host=fg;
      R bounds;GetClientRect(host,out bounds);P orig=new P();ClientToScreen(host,ref orig);
      double dpi=GetDpiForWindow(host)/96.0;
      int nx=orig.X,ny=orig.Y;
      int nw=bounds.W,nh=bounds.H;
      if(nw<180||nh<160){if(shown)ShowWindow(h,0);shown=false;Thread.Sleep(130);continue;}
      if(!shown||x!=nx||y!=ny||w!=nw||height!=nh){
        x=nx;y=ny;w=nw;height=nh;
        SetWindowPos(h,new IntPtr(-1),x,y,w,height,0x0070);shown=true;
      }
      P p;GetCursorPos(out p);p.X-=x;p.Y-=y;
      bool inside=p.X>=0&&p.Y>=0&&p.X<w&&p.Y<height;
      bool alt=inside&&GetAsyncKeyState(0x12)<0;
      bool controls=inside&&(p.Y>height*.79||p.Y<48*dpi||p.X<260*dpi);
      int strength=alt?90:caption=="Antigravity"&&!controls?alpha:reading;
      if(strength!=shownAlpha){
        shownAlpha+=Math.Sign(strength-shownAlpha)*Math.Min(5,Math.Abs(strength-shownAlpha));
        SetLayeredWindowAttributes(h,0,(byte)(shownAlpha*255/100),2);
      }
      if(alt!=interactive){SetWindowLong(h,-20,alt?ex:ex|32);interactive=alt;}
      int point=(p.Y<<16)|(p.X&65535);
      if(inside&&point!=last&&!alt){PostMessage(h,512,0,point);last=point;}
      Thread.Sleep(16);
    }
  }finally{
   if(IsWindow(h)&&Text(h)==title)PostMessage(h,16,0,0);
   if(File.Exists(marker+".ready")&&File.ReadAllText(marker+".ready")==title)File.Delete(marker+".ready");
  }
 }
}
"@
[StudioLive]::Run($OwnerPid,$Marker,$Title)
