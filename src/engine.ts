import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFile,spawn,execFileSync} from 'node:child_process';
// @ts-ignore bundled via esbuild text loader as fallback for older in-app updaters
import sidebarScriptSource from './sidebar.ps1';
const sys=path.join(process.env.SystemRoot||'C:\\Windows','System32');
const ps=path.join(sys,'WindowsPowerShell/v1.0/powershell.exe');
const dirs=(p:string)=>fs.existsSync(p)?fs.readdirSync(p,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>path.join(p,d.name)):[];
export function engine(){
  if(process.platform!=='win32')return [];
  const key=execFileSync(path.join(sys,'reg.exe'),['query','HKCU\\Software\\Valve\\Steam','/v','SteamPath'],{windowsHide:true,encoding:'utf8'});
  const steam=key.match(/REG_SZ\s+(.+)/)?.[1].trim();
  if(!steam)throw Error('未检测到 Steam');
  const vdf=fs.readFileSync(path.join(steam,'steamapps/libraryfolders.vdf'),'utf8');
  const apps=[...new Set([steam,...Array.from(vdf.matchAll(/"path"\s+"([^"]+)"/g),m=>m[1].replaceAll('\\\\','\\'))].map(p=>path.resolve(p,'steamapps').toLowerCase()))];
  const out=[];
  for(const base of apps)for(const [label,folder] of [['订阅','workshop/content/431960'],['我的','common/wallpaper_engine/projects/myprojects'],['内置','common/wallpaper_engine/projects/defaultprojects']]){
    for(const dir of dirs(path.join(base,folder))){
      try{
        const file=path.join(dir,'project.json');
        if(!fs.lstatSync(file).isFile())continue;
        const p=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
        const type=String(p.type||'').toLowerCase();
        if(!['scene','video','web'].includes(type)||!p.preview||path.basename(p.preview)!==p.preview||!/\.(jpg|png|jpeg|webp|gif)$/i.test(p.preview))continue;
        const preview=path.join(dir,p.preview);
        const st=fs.lstatSync(preview);
        if(!st.isFile()||st.size>4*1024*1024)continue;
        const title=String(p.title||path.basename(dir)).slice(0,110);
        const video=type==='video' && typeof p.file==='string' && path.basename(p.file)===p.file && /\.(mp4|webm|mov)$/i.test(p.file) ? path.join(dir,p.file) : '';
        out.push({video,id:crypto.createHash('sha256').update(file).digest('hex').slice(0,20),title,type,label,file,preview,ext:path.extname(preview).toLowerCase()});
      }catch{}
    }
  }
  return out;
}
export function openEngine(file:string,preview=false,title="Wallpaper Studio Preview"){
  const script="Get-Process -Name wallpaper* -ErrorAction SilentlyContinue | Where-Object { $_.Name -in @('wallpaper32','wallpaper64') } | Select-Object -First 1 -ExpandProperty Path";
  let exe='';
  try{exe=execFileSync(ps,['-NoProfile','-Command',script],{windowsHide:true,encoding:'utf8'}).trim()}catch{}
  if(!/\\wallpaper_engine\\wallpaper(32|64)\.exe$/i.test(exe)||!fs.existsSync(exe))throw Error('请先从 Steam 启动 Wallpaper Engine，再点击应用');
  execFileSync(exe,['-control','openWallpaper','-file',file,...(preview?['-playInWindow',title,'-width','1920','-height','1080']:[])],{windowsHide:true,timeout:7000});
}
let glow:ReturnType<typeof spawn>|undefined;
export function home(root:string,data:string,on:boolean){
  if(process.platform!=='win32')return;
  const marker=path.join(data,'home-light.enabled');
  if(!on){fs.rmSync(marker,{force:true});return}
  fs.writeFileSync(marker,'on');
  if(glow?.exitCode===null)return;
  glow=spawn(ps,['-NoProfile','-STA','-File',path.join(root,'dist/home.ps1'),'-OwnerPid',String(process.pid),'-Marker',marker],{windowsHide:true,stdio:'ignore'});
  glow.on('error',()=>console.error('Unable to start Home Light'));
  glow.unref();
}

export function convert(data:string,source:string,video:boolean,pan=false){
 const local=path.join(data,'video-tools/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe');
 const binary=fs.existsSync(local)?local:'ffmpeg';
 if(!fs.lstatSync(source).isFile())throw Error('媒体文件不可用');
 const output=path.join(data,crypto.randomUUID()+'.webp');
 const args=['-hide_banner','-loglevel','error','-nostdin','-protocol_whitelist','file,pipe','-i',source,'-an','-map','0:v:0',
  ...(pan?['-vf',"scale=1280:-2,zoompan=z='1.04-0.04*cos(on*PI/36)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=72:s=640x360:fps=12",'-loop','0','-q:v','62']:video?['-t','4','-vf','fps=12,scale=640:-2','-loop','0','-q:v','58']:['-frames:v','1','-vf','scale=1920:-2','-q:v','85']),
  '-c:v','libwebp','-f','webp',output];
 return new Promise<Buffer>((resolve,reject)=>execFile(binary,args,{encoding:'buffer',windowsHide:true,maxBuffer:5*1024*1024,timeout:35000},(err)=>{
   try {
   if(err||!fs.existsSync(output)||fs.statSync(output).size>4194304)throw Error('转码失败或超出 4 MiB，请选择静态封面');
   const bytes=fs.readFileSync(output);
   if(err||!bytes.length||bytes.length>4194304)reject(Error('视频转码失败，请检查 FFmpeg 或使用动态封面'));
   else {
    if(bytes.toString('ascii',0,4)==='RIFF')bytes.writeUInt32LE(bytes.length-8,4);
    if(video&&!bytes.includes(Buffer.from('ANIM')))reject(Error('没有可播放的动态帧，请改用静态封面'));
    else resolve(bytes);
   }
   }catch(e){reject(e)}finally{if(fs.existsSync(output))fs.unlinkSync(output)}
 }));
}


let liveProcess:ReturnType<typeof spawn>|undefined;
export async function live(root:string,data:string,project?:string,alpha=60,reading=18){
 const marker=path.join(data,'live-window');
 fs.rmSync(marker,{force:true});
 if(liveProcess?.exitCode===null)await new Promise(r=>setTimeout(r,420));
 if(fs.existsSync(marker+'.ready'))fs.unlinkSync(marker+'.ready');
 if(!project)return;
 const title='StudioLive-'+crypto.randomUUID();
 fs.writeFileSync(marker,alpha+','+reading);
 const child=spawn(ps,['-NoProfile','-File',path.join(root,'dist/live.ps1'),'-OwnerPid',String(process.pid),'-Marker',marker,'-Title',title],{windowsHide:true,stdio:'ignore'});
 liveProcess=child;child.on('error',()=>console.error('Wallpaper Engine helper unavailable'));child.unref();
 try{
  openEngine(project,true,title);
  for(let i=0;i<95;i++){
    await new Promise(r=>setTimeout(r,200));
    if(fs.existsSync(marker+'.ready')&&fs.readFileSync(marker+'.ready','utf8')===title)return;
    if(child.exitCode!==null)break;
  }
  throw Error('等待 Wallpaper Engine 渲染超时，请确认已启动引擎');
 }catch(e){fs.rmSync(marker,{force:true});throw e}
}

export interface SidebarOverlayState {
  enabled: boolean;
  opacity: number;
  width: number;
  blur: number;
  mode: 'always' | 'home';
  blendStyle?: 'corner' | 'top' | 'full';
  imagePath: string;
  fallbackPath: string;
  revision: number;
}

let sidebarProc: ReturnType<typeof spawn> | undefined;
export function sidebarOverlay(root: string, data: string, state: SidebarOverlayState) {
  if (process.platform !== 'win32') return;
  const stateFile = path.join(data, 'sidebar-state.json');
  const liveReadyFile = path.join(data, 'live-window.ready');
  if (!state.enabled || state.opacity <= 0) {
    fs.rmSync(stateFile, { force: true });
    return;
  }
  const tmpFile = `${stateFile}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmpFile, JSON.stringify(state) + '\n', 'utf8');
  fs.renameSync(tmpFile, stateFile);
  if (sidebarProc?.exitCode === null) return;
  let scriptPath = path.join(root, 'dist', 'sidebar.ps1');
  if (!fs.existsSync(scriptPath)) {
    scriptPath = path.join(data, 'sidebar.ps1');
    fs.writeFileSync(scriptPath, String(sidebarScriptSource || ''), 'utf8');
  }
  sidebarProc = spawn(
    ps,
    ['-NoProfile', '-STA', '-File', scriptPath, '-OwnerPid', String(process.pid), '-StateFile', stateFile, '-LiveReadyFile', liveReadyFile],
    { windowsHide: true, stdio: 'ignore' },
  );
  sidebarProc.on('error', () => console.error('Unable to start Sidebar Overlay'));
  sidebarProc.unref();
}
