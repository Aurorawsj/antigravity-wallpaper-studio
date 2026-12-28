import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {unzipSync} from 'fflate';
import {version} from '../package.json';
const repo='https://github.com/Aurorawsj/antigravity-wallpaper-studio';
export function newer(v:string,old=version){
 if(!/^\d+\.\d+\.\d+$/.test(v))return false;
 const diff=v.split('.').map((x,i)=>Number(x)-Number(old.split('.')[i])).find(n=>n!==0);
 return !!diff && diff>0;
}
async function download(url:string,limit:number){
 const response=await fetch(url,{signal:AbortSignal.timeout(30000),headers:{'User-Agent':'Wallpaper-Studio/'+version}});
 if(!response.ok||!response.body||!response.url.startsWith('https://'))throw Error('GitHub 暂不可用 ('+response.status+')');
 const parts=[];let size=0;
 for await(const b of response.body){size+=b.length;if(size>limit)throw Error('更新包过大');parts.push(b)}
 return Buffer.concat(parts);
}
export async function latest(){
 try{
 const json=JSON.parse((await download(repo+'/releases/latest/download/studio-update.json',32000)).toString());
 if(!/^\d+\.\d+\.\d+$/.test(json.version)||!/^[a-f0-9]{64}$/.test(json.sha256))throw Error('更新信息无效');
 return {version:json.version,notes:String(json.notes||'').slice(0,800),sha256:json.sha256,available:newer(json.version)};
 }catch{
 const res=JSON.parse((await download('https://api.github.com/repos/Aurorawsj/antigravity-wallpaper-studio/releases/latest',200000)).toString());
 const v=res.tag_name.replace(/^v/,'');
 const asset=res.assets.find((a:any)=>a.name==='wallpaper-studio-v'+v+'.zip');
 if(!asset?.digest?.startsWith('sha256:'))throw Error('正式版缺少校验值');
 return {version:v,notes:String(res.body||'').slice(0,800),sha256:asset.digest.slice(7),available:newer(v)};
 }
}
export function install(root:string,zip:Buffer,v:string,digest:string){
 if(crypto.createHash('sha256').update(zip).digest('hex')!==digest)throw Error('更新包校验失败');
 let bytes=0;
 const files=unzipSync(zip,{filter:entry=>{
   if(!/^(plugin\.json|mcp_config\.json|dist\/(app\.html|server\.cjs|home\.ps1|live\.ps1|sidebar\.ps1)|assets\/(logo\.svg|preset-[\w-]+\.(webp|svg)))$/.test(entry.name))return false;
   bytes+=entry.originalSize;if(bytes>85e6)throw Error('更新包展开过大');return true;
 }});
 for(const name of ['plugin.json','mcp_config.json','dist/server.cjs','dist/app.html','dist/home.ps1','dist/live.ps1','dist/sidebar.ps1','assets/logo.svg'])if(!files[name]?.length)throw Error('更新包不完整');
 const plugin=JSON.parse(Buffer.from(files['plugin.json']).toString());
 if(plugin.name!=='wallpaper-studio'||plugin.version!==v)throw Error('版本不匹配');
 const backups=new Map<string,Buffer|null>();
 const tmp=path.join(root,'.studio-'+crypto.randomUUID());
 try{
 for(const name of Object.keys(files).sort((a,b)=>Number(a==='plugin.json')-Number(b==='plugin.json'))){
   const target=path.join(root,name);
   if(fs.realpathSync(path.dirname(target))!==path.join(fs.realpathSync(root),path.dirname(name)))throw Error('安装路径异常');
   if(fs.existsSync(target)&&!fs.lstatSync(target).isFile())throw Error('文件路径异常');
   const old=fs.existsSync(target)?fs.readFileSync(target):null;
   if(old?.equals(files[name]))continue;
   fs.writeFileSync(tmp,files[name],{flag:'wx'});
   fs.renameSync(tmp,target);backups.set(target,old);
 }
 }catch(e){
 for(const [target,old] of backups)if(old)fs.writeFileSync(target,old);else fs.unlinkSync(target);
 throw e;
 }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}
let busy=false;
export async function upgrade(root:string,v:string){
 if(busy)throw Error('正在更新');busy=true;
 try{
 const info=await latest();
 if(!info.available||info.version!==v)throw Error('版本已变化，请重新检查');
 const zip=await download(repo+'/releases/download/v'+v+'/wallpaper-studio-v'+v+'.zip',45e6);
 install(root,zip,v,info.sha256);
 }finally{busy=false}
}
