import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

const rootDir = process.cwd();
const outDir = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve('dist');

fs.mkdirSync(outDir, { recursive: true });

fs.copyFileSync(path.join(rootDir,'src','home.ps1'),path.join(outDir,'home.ps1'));
fs.copyFileSync(path.join(rootDir,'src','live.ps1'),path.join(outDir,'live.ps1'));
fs.copyFileSync(path.join(rootDir,'src','sidebar.ps1'),path.join(outDir,'sidebar.ps1'));
// 1. Bundle Node.js MCP server -> dist/server.cjs
await esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'server.ts')],
  outfile: path.join(outDir, 'server.cjs'),
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  loader: { '.ps1': 'text' },
  minify: false,
  sourcemap: false,
});

// 2. Bundle frontend MCP App JS (including @modelcontextprotocol/ext-apps/app-with-deps)
const appBuild = await esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'app.ts')],
  bundle: true,
  write: false,
  platform: 'browser',
  target: ['es2020', 'chrome110'],
  format: 'esm',
  minify: true,
});

const bundledJs = appBuild.outputFiles[0].text;
const css = fs.readFileSync(path.join(rootDir, 'src', 'app.css'), 'utf-8');
const template = fs.readFileSync(path.join(rootDir, 'src', 'app-template.html'), 'utf-8');

// Escape closing </script> inside JS bundle just in case
const safeJs = bundledJs.replace(/<\/script>/gi, '<\\/script>');
const finalHtml = template
  .replace('/*__INLINE_CSS__*/', () => css)
  .replace('/*__INLINE_JS__*/', () => safeJs);

fs.writeFileSync(path.join(outDir, 'app.html'), finalHtml, 'utf-8');

const serverStat = fs.statSync(path.join(outDir, 'server.cjs'));
const htmlStat = fs.statSync(path.join(outDir, 'app.html'));
console.log(`Built server.cjs (${(serverStat.size / 1024).toFixed(1)} KiB)`);
console.log(`Built app.html   (${(htmlStat.size / 1024).toFixed(1)} KiB)`);
