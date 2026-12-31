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
  assert.ok(initial.filterOrder.includes('favorites'));
  assert.ok(initial.filterOrder.includes('recent'));
  assert.equal(initial.sceneSlots.length, 4);
  const reversed = [...initial.filterOrder].reverse();
  const sort = order => call('app_studio_action', {action:'sort',order});
  await sort(reversed);
  assert.deepEqual((await call('app_get_state')).filterOrder, reversed);
  assert.deepEqual((await sort(['zen','zen','obsolete'])).filterOrder, ['zen', ...initial.filterOrder.filter(k=>k!=='zen')]);
  await sort(initial.filterOrder);

  // Favorites toggle & persistence
  const fav1 = await call('app_studio_action', {action:'favorite', id:'preset-starry-coast'});
  assert.deepEqual(fav1.favorites, ['preset-starry-coast']);
  assert.deepEqual((await call('app_get_state')).favorites, ['preset-starry-coast']);
  const fav2 = await call('app_studio_action', {action:'favorite', id:'preset-starry-coast'});
  assert.deepEqual(fav2.favorites, []);

  // Sidebar overlay prefs (blur & mode) & PNG cache sync (keep enabled:false during test so no GUI spawns)
  const sbPref = await call('app_studio_action', {action:'sidebar', enabled:false, opacity:26, width:272, blur:16, mode:'home'});
  assert.equal(sbPref.sidebarOpacity, 26);
  assert.equal(sbPref.sidebarWidth, 272);
  assert.equal(sbPref.sidebarBlur, 16);
  assert.equal(sbPref.sidebarMode, 'home');
  assert.equal(sbPref.sidebarVeil, false);
  const tinyPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const sbImg = await call('app_studio_action', {action:'sidebarImage', src:'assets/preset-live-lantern.svg', base64:tinyPng});
  assert.equal(sbImg.synced, true);
  const badImg = await client.callTool({name:'app_studio_action', arguments:{action:'sidebarImage', src:'assets/x.svg', base64:Buffer.from('not-png').toString('base64')}});
  assert.equal(badImg.isError, true);

  // Studio generator SVG upload + rename + undo + shuffleNow + circadian + snapshot export/import
  const sampleSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#07111a"/></svg>';
  const genUp = await call('app_upload_direct', {title:'定制极夜', ext:'.svg', base64:Buffer.from(sampleSvg).toString('base64')});
  assert.ok(genUp.asset.src.endsWith('.svg'));
  const renamed = await call('app_studio_action', {action:'renameAsset', src:genUp.asset.src, title:'我的极夜作品'});
  assert.equal(renamed.library.find(x => x.src === genUp.asset.src)?.title, '我的极夜作品');

  const shCfg = await call('app_studio_action', {action:'shuffle', enabled:true, intervalMinutes:30, pool:'dark'});
  assert.equal(shCfg.shuffle.enabled, true);
  assert.equal(shCfg.shuffle.intervalMinutes, 30);
  const shNow = await call('app_studio_action', {action:'shuffleNow', pool:'dark'});
  assert.ok(shNow.pickedTitle && shNow.canUndo === true);
  const beforeUndoSrc = shNow.darkTheme.wallpapers.home.src;
  const undone = await call('app_studio_action', {action:'undo'});
  assert.notEqual(undone.darkTheme.wallpapers.home.src, beforeUndoSrc);

  const circRes = await call('app_studio_action', {action:'circadian', enabled:true, dayPresetId:'preset-cloud-sea', nightPresetId:'preset-starry-coast'});
  assert.equal(circRes.circadian.enabled, true);
  await call('app_studio_action', {action:'circadian', enabled:false});
  await call('app_studio_action', {action:'shuffle', enabled:false});

  const exported = await call('app_studio_action', {action:'exportSnapshot'});
  assert.ok(JSON.parse(exported.snapshot).schema === 'wallpaper-studio-recipe/v2');
  const imported = await call('app_studio_action', {action:'importSnapshot', snapshot:exported.snapshot});
  assert.equal(imported.themeLabel, 'Wallpaper Studio');

  // v2.1 tests: Frosted chat companion, local folder scan/import, Bing daily toggle, SSRF URL guard
  const sampleWebp = fs.readFileSync(path.join(root, 'assets/preset-starry-coast.webp')).toString('base64');
  const blurred = await call('app_studio_action', {action:'saveChatBlur', base64:sampleWebp});
  assert.ok(blurred.darkTheme.wallpapers.chat.src.includes('wp-chatblur-'));
  assert.equal(blurred.library.some(a => a.src.includes('wp-chatblur-')), false, 'chatblur companion must stay hidden from library');
  const cleared = await call('app_studio_action', {action:'clearChatBlur'});
  assert.equal(cleared.darkTheme.wallpapers.chat.src, cleared.darkTheme.wallpapers.home.src);

  const localDir = path.join(home, 'my-walls');
  fs.mkdirSync(localDir);
  fs.copyFileSync(path.join(root, 'assets/preset-cloud-sea.webp'), path.join(localDir, 'mountain.webp'));
  const scanned = await call('app_studio_action', {action:'scanFolder', folderPath:localDir});
  assert.equal(scanned.items.length, 1);
  const fThumb = await call('app_studio_action', {action:'folderThumb', id:scanned.items[0].id});
  assert.ok(fThumb.dataUri.startsWith('data:image/webp;base64,'));
  const fImp = await call('app_studio_action', {action:'folderImport', id:scanned.items[0].id});
  assert.ok(fImp.asset.src.endsWith('.webp'));

  const bd = await call('app_studio_action', {action:'bingDaily', enabled:true});
  assert.equal(bd.bingDaily, true);
  await call('app_studio_action', {action:'bingDaily', enabled:false});

  const ssrf = await client.callTool({name:'app_studio_action', arguments:{action:'importUrl', url:'https://127.0.0.1/secret.png'}});
  assert.equal(ssrf.isError, true, 'must block loopback SSRF URL');
  const nonHttps = await client.callTool({name:'app_studio_action', arguments:{action:'importUrl', url:'http://example.com/a.jpg'}});
  assert.equal(nonHttps.isError, true, 'must block non-HTTPS URL');

  // GIF direct import must never write raw .gif into assets/
  const fakeGif = path.join(home, 'anim.gif');
  fs.writeFileSync(fakeGif, Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;'));
  const gifRes = await client.callTool({name:'app_import_local_file', arguments:{filePath:fakeGif}});
  if (!gifRes.isError) {
    assert.ok(String(gifRes.structuredContent.asset.src).endsWith('.webp'), 'GIF must transcode to .webp');
  }
  assert.equal(fs.readdirSync(path.join(root, 'assets')).some(f => f.endsWith('.gif')), false);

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
  data.darkTheme.seeds.sidebar = '#0b10178c';
  data.darkTheme.seeds.sidebarStrong = '#0b10178c';
  data.darkTheme.seeds.card = '#17202bb8';
  data.darkTheme.seeds.cardStrong = '#17202bb8';
  const saved = await call('app_save_themes',data);
  assert.equal(saved.lightTheme.wallpapers.home.opacity,.61);
  assert.equal(saved.lightTheme.wallpapers.chat.opacity,.23);
  assert.equal(saved.darkTheme.seeds.sidebar, '#0b10178c');
  assert.equal(saved.lightTheme.seeds.card, '#17202bb8');

  // Switching presets keeps sidebar opaque & color-matched to background (preventing light/dark split) while preserving card translucency
  const afterPreset = await call('app_apply_preset', {presetId: presets[0].id, syncGlobal: true});
  assert.equal(afterPreset.darkTheme.seeds.sidebar, afterPreset.darkTheme.seeds.background, 'sidebar matches background cleanly');
  assert.ok(afterPreset.darkTheme.seeds.card.endsWith('b8'), 'card alpha preserved across presets');

  const separate = await call('app_apply_preset',{presetId:presets.at(-1).id,syncGlobal:false,targetMode:'light'});
  assert.deepEqual(separate.darkTheme.wallpapers,afterPreset.darkTheme.wallpapers);

  // v3.0 tests: Reading Silk Veil (wp-colveil- hidden from library & preserved across preset switch), recent history, 4 flow scene slots
  const veilOn = await call('app_studio_action', {action:'toggleColVeil', enabled:true});
  assert.ok(veilOn.darkTheme.wallpapers.chatColumn.src.includes('wp-colveil-'), 'colVeil sets chatColumn SVG');
  assert.equal(veilOn.library.some(a => a.src.includes('wp-colveil-')), false, 'wp-colveil- must stay hidden from library');
  const veilPreserved = await call('app_apply_preset', {presetId:'preset-starry-coast', syncGlobal:true});
  assert.ok(veilPreserved.darkTheme.wallpapers.chatColumn.src.includes('wp-colveil-'), 'colVeil survives preset switch');
  assert.ok(veilPreserved.recent[0] === 'preset-starry-coast', 'recent tracks latest preset');
  const veilOff = await call('app_studio_action', {action:'toggleColVeil', enabled:false});
  assert.equal(veilOff.darkTheme.wallpapers.chatColumn, undefined, 'colVeil disabled cleanly');

  const slotSaved = await call('app_studio_action', {action:'saveSceneSlot', id:'slot-night', title:'我的深夜心流'});
  assert.equal(slotSaved.sceneSlots.find(s => s.id === 'slot-night')?.name, '我的深夜心流');
  const slotApplied = await call('app_studio_action', {action:'applySceneSlot', id:'slot-tea'});
  assert.equal(slotApplied.appliedSlot, '清雅阅读');
  assert.ok(slotApplied.darkTheme.wallpapers.chatColumn.src.includes('wp-colveil-'), 'tea slot enables reading silk veil');
  // Saved Schemes (unlimited save/apply/delete + companion recovery edge cases)
  await call('app_studio_action', {action:'toggleColVeil', enabled:true});
  await call('app_studio_action', {action:'saveChatBlur', base64:sampleWebp});
  const sc1 = await call('app_studio_action', {action:'saveScheme', title:'我的专属星海方案'});
  assert.equal(sc1.savedSchemes.length, 1);
  assert.equal(sc1.savedSchemes[0].name, '我的专属星海方案');
  // Turn off both companions (deleting temp files) and switch preset, then restore saved scheme -> must recover cleanly!
  await call('app_studio_action', {action:'toggleColVeil', enabled:false});
  await call('app_studio_action', {action:'clearChatBlur'});
  await call('app_apply_preset', {presetId:'preset-cloud-sea', syncGlobal:true});
  const scApplied = await call('app_studio_action', {action:'applyScheme', id:sc1.savedSchemes[0].id});
  assert.equal(scApplied.appliedScheme, '我的专属星海方案');
  assert.ok(scApplied.darkTheme.wallpapers.chatColumn.src.includes('wp-colveil-'), 'colVeil regenerated on scheme restore');
  assert.equal(scApplied.darkTheme.wallpapers.chat.src, scApplied.darkTheme.wallpapers.home.src, 'missing chatblur falls back cleanly to home.src');
  const scDel = await call('app_studio_action', {action:'deleteScheme', id:sc1.savedSchemes[0].id});
  assert.equal(scDel.savedSchemes.length, 0);
  await call('app_studio_action', {action:'toggleColVeil', enabled:false});

  // Reserved label rejection
  const badLabel = await client.callTool({name:'app_save_themes', arguments:{...data, themeLabel:'Default'}});
  assert.equal(badLabel.isError, true, 'must reject reserved built-in theme label');

  console.log('PASS: v3.1 Lumina Minimal (80 presets, saved schemes + companion recovery, reserved label guard, reading silk veil, frosted chat blur, frosted sidebar, undo, GIF guard)');
} finally {
  await client.close();
  fs.rmSync(home,{recursive:true,force:true});
}
