import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {buildSync} from 'esbuild';
import {unzipSync} from 'fflate';
import assert from 'node:assert/strict';

const {version}=JSON.parse(fs.readFileSync('plugin.json'));
const filename='wallpaper-studio-v'+version+'.zip';
const notes=process.argv[2] || '壁纸工坊 '+version;
const list=['assets','themes','dist','plugin.json','mcp_config.json','install.ps1','install.sh','LICENSE'];
const tree=execFileSync('git',['write-tree'],{encoding:'utf8'}).trim();
execFileSync('git',['archive','--format=zip','-o',filename,tree,'--',...list]);
const zip=fs.readFileSync(filename);
const names=Object.keys(unzipSync(zip));
assert(!names.some(x=>x.includes('wp-')||x.includes('video-tools')||x.includes('/data/')));
assert.equal(names.filter(x=>x.startsWith('assets/preset-')).length,80);
const sha256=crypto.createHash('sha256').update(zip).digest('hex');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-release-'));
try{
  const output=path.join(temp,'verify.cjs');
  buildSync({entryPoints:['src/update.ts'],bundle:true,platform:'node',outfile:output});
  const {newer,install}=await import((await import('node:url')).pathToFileURL(output).href);
  assert(newer(version,'1.3.0')&&!newer(version)&&!newer('1.0.0'));
  for (const d of ['assets','dist','themes']) fs.mkdirSync(path.join(temp,d));
  fs.writeFileSync(path.join(temp,'themes/wallpaper-dark.json'),'user-theme');
  fs.writeFileSync(path.join(temp,'assets/wp-local.webp'),'user-image');
  assert.throws(()=>install(temp,zip,version,'bad-hash'));
  install(temp,zip,version,sha256);
  assert.equal(fs.readFileSync(path.join(temp,'themes/wallpaper-dark.json'),'utf8'),'user-theme');
  assert.equal(fs.readFileSync(path.join(temp,'assets/wp-local.webp'),'utf8'),'user-image');
  assert.equal(JSON.parse(fs.readFileSync(path.join(temp,'plugin.json'))).version,version);
  console.log('Verified updater, version, package contents and preserved user files');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
fs.writeFileSync('studio-update.json',JSON.stringify({version,sha256,notes},null,2)+'\n');
console.log(filename,sha256);
