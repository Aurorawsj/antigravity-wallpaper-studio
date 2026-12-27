import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
const base = path.join(home, '.gemini', 'config');
const root = path.join(base, 'plugins', 'wallpaper-studio');
const config = path.join(base, 'config.json');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const client = new Client({ name: 'studio-test', version: '1' });
try {
  fs.mkdirSync(root, {recursive:true});
  for (const dir of ['dist','themes','assets']) {
    fs.cpSync(dir, path.join(root,dir), {recursive:true, filter: f => !path.basename(f).startsWith('wp-')});
  }
  const slot = { preset: 'Wallpaper Studio' };
  fs.writeFileSync(config, JSON.stringify({userSettings:{
    themeMode:'THEME_MODE_DARK', pluginThemeDark:slot, pluginThemeLight:slot, unrelated:'preserve'
  }}));
  await client.connect(new StdioClientTransport({
    command:process.execPath, args:[path.join(root,'dist/server.cjs')],
    env:{USERPROFILE:home,HOME:home}
  }));
  async function call(name, args = {}) {
    const result = await client.callTool({ name, arguments:args });
    assert.ok(!result.isError, JSON.stringify(result.content));
    return result.structuredContent;
  }
  const initial = await call('app_get_state');
  assert.deepEqual(initial.filterOrder.slice(0,2), ['all','zen']);
  const reversed = [...initial.filterOrder].reverse();
  const sort = order => call('app_studio_action', {action:'sort',order});
  await sort(reversed);
  assert.deepEqual((await call('app_get_state')).filterOrder, reversed);
  assert.deepEqual((await sort(['zen','zen','obsolete'])).filterOrder, ['zen', ...initial.filterOrder.filter(k=>k!=='zen')]);
  await sort(initial.filterOrder);
  assert.equal(initial.presets.length,80);
  assert.equal(initial.presets.filter(p => p.animated).length,46);
  const presets = initial.presets.sort((a,b)=>a.mode.localeCompare(b.mode));
  for (let i=0;i<80;i++) {
    const p = presets[i%2 ? (i-1)/2 : 79-i/2];
    assert.ok(fs.existsSync(path.join(root,p.src)));
    const result = await call('app_apply_preset',{presetId:p.id,syncGlobal:true});
    const settings = read(config).userSettings;
    assert.equal(settings.themeMode,'THEME_MODE_'+p.mode.toUpperCase(),p.id);
    assert.equal(settings.unrelated,'preserve');
    for (const mode of ['dark','light']) {
      const t = read(path.join(root,'themes','wallpaper-'+mode+'.json'));
      assert.equal(t.wallpapers.home.src,p.src);
      assert.equal(t.wallpapers.chat.src,p.src);
      assert.equal(t.seeds.foreground,settings.pluginThemeLight.foregroundOverride);
      assert.equal(t.seeds.background,settings.pluginThemeDark.background);
      assert.deepEqual(t.wallpapers,result[mode+'Theme'].wallpapers);
    }
  }
  const data = await call('app_get_state');
  data.darkTheme.wallpapers.home.opacity=.61;
  data.darkTheme.wallpapers.chat.opacity=.23;
  const saved = await call('app_save_themes',data);
  assert.equal(saved.lightTheme.wallpapers.home.opacity,.61);
  assert.equal(saved.lightTheme.wallpapers.chat.opacity,.23);
  const separate = await call('app_apply_preset',{presetId:presets.at(-1).id,syncGlobal:false,targetMode:'light'});
  assert.deepEqual(separate.darkTheme.wallpapers,saved.darkTheme.wallpapers);
  console.log('PASS: 80 presets, desktop colors, both theme files, opacity, independent slots');
} finally {
  await client.close();
  fs.rmSync(home,{recursive:true,force:true});
}
