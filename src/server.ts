import {normalizeOrder} from './filters';
import {engine,openEngine,home,convert,live,sidebarOverlay} from './engine';
import {latest,upgrade} from './update';
import {
  fetchBingFeed,
  getBingThumbDataUri,
  downloadBingWallpaper,
  fetchArticFeed,
  getArticThumbDataUri,
  downloadArticWallpaper,
  fetchWikiFeed,
  getWikiThumbDataUri,
  downloadWikiWallpaper,
  downloadRemoteImage,
  scanLocalFolder,
  setWindowsDesktopWallpaper,
  type BingItem,
  type ArticItem,
  type WikiItem,
  type LocalFolderItem,
} from './discover';
import {
  buildReadingVeilSvg,
  DEFAULT_SCENE_SLOTS,
  applyMoodTintToSeeds,
  type SceneSlot,
} from './palettes';
import {version as STUDIO_VERSION} from '../package.json';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  type AntigravityTheme,
  type LibraryAsset,
  type ThemeMode,
  type ThemeSeeds,
  type ThemeSyntax,
  type ThemeWallpapers,
  type WallpaperSurfaceConfig,
  CORE_SEED_KEYS,
  CURATED_PRESETS,
  DARK_SYNTAX_BASE,
  DEFAULT_THEME_LABEL,
  EXTRA_SEED_KEYS,
  LIGHT_SYNTAX_BASE,
  SYNTAX_KEYS,
  buildThemeFromPreset,
  isHexWithOptionalAlpha,
  isOpaqueHex,
  isReservedLabel,
} from './presets';

const APP_URI = `ui://wallpaper-studio/v${STUDIO_VERSION}/studio.html`;
const APP_MIME_TYPE = 'text/html;profile=mcp-app';
const MAX_RASTER_BYTES = 4 * 1024 * 1024;
const MAX_SVG_BYTES = 512 * 1024;

const ALLOWED_EXTENSIONS: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

const PREVIEW_EXTENSIONS: Record<string, string> = {
  ...ALLOWED_EXTENSIONS,
  '.gif': 'image/gif',
};

function parseCliArgs(argv: string[]): { pluginRoot: string; dataDir: string; appHtml?: string } {
  let pluginRoot = path.resolve(__dirname, '..');
  let dataDir = '';
  let appHtml: string | undefined = process.env.WALLPAPER_STUDIO_APP_HTML;

  for (const arg of argv) {
    if (arg.startsWith('--plugin-root=')) {
      const val = arg.slice('--plugin-root='.length).trim();
      if (val && !val.includes('${PLUGIN_ROOT}')) pluginRoot = path.resolve(val);
    } else if (arg.startsWith('--data-dir=')) {
      const val = arg.slice('--data-dir='.length).trim();
      if (val && !val.includes('${PLUGIN_DATA}')) dataDir = path.resolve(val);
    } else if (arg.startsWith('--app-html=')) {
      appHtml = path.resolve(arg.slice('--app-html='.length).trim());
    }
  }
  if (!dataDir) {
    dataDir = path.join(pluginRoot, 'data');
  }
  return { pluginRoot, dataDir, appHtml };
}

const config = parseCliArgs(process.argv.slice(2));
const PLUGIN_ROOT = config.pluginRoot;
const PLUGIN_DIR_NAME = path.basename(PLUGIN_ROOT);
const ASSETS_DIR = path.join(PLUGIN_ROOT, 'assets');
const THEMES_DIR = path.join(PLUGIN_ROOT, 'themes');
const DATA_DIR = config.dataDir;
const LIBRARY_FILE = path.join(DATA_DIR, 'library.json');
const STUDIO_META_FILE = path.join(DATA_DIR, 'studio.json');
const DARK_THEME_FILE = path.join(THEMES_DIR, 'wallpaper-dark.json');
const LIGHT_THEME_FILE = path.join(THEMES_DIR, 'wallpaper-light.json');

interface StudioMeta {
  themeLabel: string;
  syncGlobal: boolean;
  darkEnabled: boolean;
  lightEnabled: boolean;
  darkTheme: AntigravityTheme;
  lightTheme: AntigravityTheme;
  updatedAt: string;
}

interface UploadSession {
  id: string;
  title: string;
  ext: string;
  totalChunks: number;
  chunks: Map<number, string>;
  createdAt: number;
}

const uploadSessions = new Map<string, UploadSession>();

function ensureDirectories(): void {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  fs.mkdirSync(THEMES_DIR, { recursive: true });
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function getHeroPreset() {
  return CURATED_PRESETS.find((p) => p.id === 'preset-starry-coast') || CURATED_PRESETS[0];
}

function getDefaultDarkTheme(label = DEFAULT_THEME_LABEL): AntigravityTheme {
  return buildThemeFromPreset(getHeroPreset(), label, 'dark');
}

function getDefaultLightTheme(label = DEFAULT_THEME_LABEL, syncGlobal = true): AntigravityTheme {
  if (syncGlobal) {
    return buildThemeFromPreset(getHeroPreset(), label, 'light');
  }
  const preset = CURATED_PRESETS.find((p) => p.id === 'preset-cloud-sea') || CURATED_PRESETS.find((p) => p.mode === 'light') || CURATED_PRESETS[0];
  return buildThemeFromPreset(preset, label, 'light');
}

function stripJsoncComments(raw: string): string {
  let out = '';
  let inStr = false;
  let escaped = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (inStr) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ch;
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < raw.length && raw[i] !== '\n') i++;
      out += '\n';
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < raw.length && !(raw[i] === '*' && raw[i + 1] === '/')) i++;
      i++;
      continue;
    }
    out += ch;
  }
  return out.replace(/,\s*([}\]])/g, '$1');
}

function readJsonSafe<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(stripJsoncComments(raw)) as T;
  } catch {
    return null;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  const tmpPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function resolveContainedAssetPath(relSrc: string): { absPath: string; normalizedRel: string; ext: string } | null {
  if (typeof relSrc !== 'string') return null;
  const trimmed = relSrc.trim().replace(/\\/g, '/');
  if (!trimmed || trimmed.startsWith('/') || trimmed.includes('..') || /^[a-zA-Z]+:/.test(trimmed)) {
    return null;
  }
  const absPath = path.resolve(PLUGIN_ROOT, trimmed);
  const relCheck = path.relative(PLUGIN_ROOT, absPath);
  if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
    return null;
  }
  const ext = path.extname(absPath).toLowerCase();
  if (!ALLOWED_EXTENSIONS[ext]) return null;
  return { absPath, normalizedRel: relCheck.replace(/\\/g, '/'), ext };
}

function verifyExistingAsset(relSrc: string): { ok: boolean; error?: string; absPath?: string; mimeType?: string; sizeBytes?: number } {
  const resolved = resolveContainedAssetPath(relSrc);
  if (!resolved) return { ok: false, error: `无效的壁纸路径：${relSrc}` };
  if (!fs.existsSync(resolved.absPath)) return { ok: false, error: `壁纸文件不存在：${relSrc}` };
  const stat = fs.lstatSync(resolved.absPath);
  if (stat.isSymbolicLink() || !stat.isFile()) return { ok: false, error: `不支持符号链接：${relSrc}` };
  const limit = resolved.ext === '.svg' ? MAX_SVG_BYTES : MAX_RASTER_BYTES;
  if (stat.size > limit) return { ok: false, error: `文件体积超出限制：${relSrc}` };
  return {
    ok: true,
    absPath: resolved.absPath,
    mimeType: ALLOWED_EXTENSIONS[resolved.ext],
    sizeBytes: stat.size,
  };
}

function validateImageBytes(ext: string, buf: Buffer): { ok: boolean; error?: string; animated?: boolean } {
  if (!ALLOWED_EXTENSIONS[ext]) {
    return { ok: false, error: `不支持的格式 ${ext}，请使用 .png / .jpg / .jpeg / .webp / .svg` };
  }
  if (ext === '.svg') {
    if (buf.length === 0 || buf.length > MAX_SVG_BYTES) {
      return { ok: false, error: `SVG 大小需 ≤ 512 KiB（当前 ${(buf.length / 1024).toFixed(1)} KiB）` };
    }
    const text = buf.toString('utf-8');
    if (text.includes('\u0000')) return { ok: false, error: 'SVG 必须是 UTF-8 文本' };
    if (!/<svg[\s>]/i.test(text) || !/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(text)) {
      return { ok: false, error: 'SVG 缺少 <svg xmlns="http://www.w3.org/2000/svg">' };
    }
    if (/<!DOCTYPE[\s\S]*?\[/i.test(text)) return { ok: false, error: 'SVG 不能包含 DTD 内部子集' };
    if (/<script[\s>]/i.test(text)) return { ok: false, error: 'SVG 不允许包含 <script>' };
    return { ok: true, animated: /@keyframes|<animate/i.test(text) };
  }

  if (buf.length === 0 || buf.length > MAX_RASTER_BYTES) {
    return { ok: false, error: `图片超过 4 MiB（当前 ${(buf.length / (1024 * 1024)).toFixed(2)} MiB），请直接拖入上传区自动压缩` };
  }
  if (ext === '.png') {
    if (!(buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47)) {
      return { ok: false, error: '无效的 PNG 文件' };
    }
    return { ok: true, animated: false };
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    if (!(buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) {
      return { ok: false, error: '无效的 JPEG 文件' };
    }
    return { ok: true, animated: false };
  }
  if (ext === '.webp') {
    const ok = buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
    if (!ok) return { ok: false, error: '无效的 WebP 文件' };
    return { ok: true, animated: buf.includes(Buffer.from('ANIM', 'ascii')) };
  }
  return { ok: false, error: '不支持的文件格式' };
}

function sanitizeTheme(
  raw: AntigravityTheme,
  mode: ThemeMode,
  label: string,
  repairIfMissingWallpaper = false,
): { theme: AntigravityTheme; warnings: string[] } {
  const warnings: string[] = [];
  const fallback = mode === 'dark' ? getDefaultDarkTheme(label) : getDefaultLightTheme(label, false);
  const seeds: ThemeSeeds = { ...fallback.seeds };

  for (const key of CORE_SEED_KEYS) {
    const val = raw.seeds?.[key];
    if (isOpaqueHex(val)) seeds[key] = val.trim();
  }
  for (const key of EXTRA_SEED_KEYS) {
    const val = raw.seeds?.[key];
    if (val === undefined || val === '') delete seeds[key];
    else if (isHexWithOptionalAlpha(val)) seeds[key] = val.trim();
  }

  // Pick syntax colors matching whether the theme background itself is dark or light!
  const bgHex = (seeds.background || '#000000').replace('#', '');
  const r = parseInt(bgHex.length === 3 ? bgHex[0] + bgHex[0] : bgHex.slice(0, 2), 16) || 0;
  const g = parseInt(bgHex.length === 3 ? bgHex[1] + bgHex[1] : bgHex.slice(2, 4), 16) || 0;
  const b = parseInt(bgHex.length === 3 ? bgHex[2] + bgHex[2] : bgHex.slice(4, 6), 16) || 0;
  const isVisualDark = (0.299 * r + 0.587 * g + 0.114 * b) < 128;

  const syntax: ThemeSyntax = isVisualDark ? { ...DARK_SYNTAX_BASE } : { ...LIGHT_SYNTAX_BASE };
  if (raw.syntax) {
    for (const key of SYNTAX_KEYS) {
      const val = raw.syntax[key];
      if (isHexWithOptionalAlpha(val)) syntax[key] = val.trim();
    }
  }

  let wallpapers: ThemeWallpapers = {};
  let hadRequestedWallpaper = false;
  for (const surface of ['home', 'chat', 'chatColumn'] as const) {
    const cfg = raw.wallpapers?.[surface];
    if (!cfg || !cfg.src) continue;
    hadRequestedWallpaper = true;
    const check = verifyExistingAsset(cfg.src);
    if (!check.ok) {
      warnings.push(`${surface}: ${check.error}`);
      continue;
    }
    const opRaw = typeof cfg.opacity === 'number' ? cfg.opacity : 1;
    if (opRaw <= 0) continue;
    const entry: WallpaperSurfaceConfig = {
      src: cfg.src.replace(/\\/g, '/'),
      rendering: cfg.rendering === 'pixelated' ? 'pixelated' : 'auto',
      opacity: Math.min(1, Math.max(0.02, Math.round(opRaw * 100) / 100)),
    };
    wallpapers[surface] = entry;
  }

  if (Object.keys(wallpapers).length === 0 && (repairIfMissingWallpaper || hadRequestedWallpaper)) {
    wallpapers = { ...(fallback.wallpapers || {}) };
  }

  const theme: AntigravityTheme = {
    id: mode === 'dark' ? 'wallpaper-dark' : 'wallpaper-light',
    label: label.trim(),
    mode,
    seeds,
    syntax,
    ...(Object.keys(wallpapers).length > 0 ? { wallpapers } : {}),
  };
  return { theme, warnings };
}

function cloneThemeToMode(source: AntigravityTheme, targetMode: ThemeMode, label: string): AntigravityTheme {
  return {
    ...source,
    id: targetMode === 'dark' ? 'wallpaper-dark' : 'wallpaper-light',
    label: label.trim(),
    mode: targetMode,
    seeds: { ...source.seeds },
    syntax: source.syntax ? { ...source.syntax } : undefined,
    wallpapers: source.wallpapers
      ? {
          ...(source.wallpapers.home ? { home: { ...source.wallpapers.home } } : {}),
          ...(source.wallpapers.chat ? { chat: { ...source.wallpapers.chat } } : {}),
          ...(source.wallpapers.chatColumn ? { chatColumn: { ...source.wallpapers.chatColumn } } : {}),
        }
      : undefined,
  };
}

function loadStudioMeta(): StudioMeta {
  ensureDirectories();
  const saved = readJsonSafe<StudioMeta>(STUDIO_META_FILE);
  const diskDark = readJsonSafe<AntigravityTheme>(DARK_THEME_FILE);
  const diskLight = readJsonSafe<AntigravityTheme>(LIGHT_THEME_FILE);

  const label =
    (saved?.themeLabel && !isReservedLabel(saved.themeLabel) ? saved.themeLabel : '') ||
    (diskDark?.label && !isReservedLabel(diskDark.label) ? diskDark.label : '') ||
    (diskLight?.label && !isReservedLabel(diskLight.label) ? diskLight.label : '') ||
    DEFAULT_THEME_LABEL;

  const syncGlobal = saved?.syncGlobal !== undefined ? Boolean(saved.syncGlobal) : true;

  let darkTheme = diskDark
    ? sanitizeTheme(diskDark, 'dark', label, true).theme
    : saved?.darkTheme
      ? sanitizeTheme(saved.darkTheme, 'dark', label, true).theme
      : getDefaultDarkTheme(label);

  let lightTheme = diskLight
    ? sanitizeTheme(diskLight, 'light', label, true).theme
    : saved?.lightTheme
      ? sanitizeTheme(saved.lightTheme, 'light', label, true).theme
      : getDefaultLightTheme(label, syncGlobal);

  // Repair case where lightTheme lost its wallpaper during an earlier upgrade
  if (!lightTheme.wallpapers || Object.keys(lightTheme.wallpapers).length === 0) {
    if (syncGlobal && darkTheme.wallpapers && Object.keys(darkTheme.wallpapers).length > 0) {
      lightTheme = cloneThemeToMode(darkTheme, 'light', label);
    } else {
      lightTheme = getDefaultLightTheme(label, syncGlobal);
    }
    writeJsonAtomic(LIGHT_THEME_FILE, lightTheme);
  }

  if (!diskDark) writeJsonAtomic(DARK_THEME_FILE, darkTheme);
  if (!diskLight) writeJsonAtomic(LIGHT_THEME_FILE, lightTheme);

  const meta: StudioMeta = {
    themeLabel: label,
    syncGlobal,
    darkEnabled: true,
    lightEnabled: true,
    darkTheme,
    lightTheme,
    updatedAt: saved?.updatedAt || new Date().toISOString(),
  };
  writeJsonAtomic(STUDIO_META_FILE, meta);
  return meta;
}

// Desktop caches the foreground separately from watched plugin theme files.
// Only touch the selected Studio preset in a normal global installation.
function refreshDesktop(meta: StudioMeta, changeMode: boolean): string | undefined {
  const base = path.join(os.homedir(), '.gemini', 'config');
  if (PLUGIN_ROOT !== path.join(base, 'plugins', 'wallpaper-studio')) return;
  const file = path.join(base, 'config.json');
  if (!fs.existsSync(file)) return;
  try {
    const original = fs.readFileSync(file, 'utf8');
    const config = JSON.parse(original);
    const settings = config.userSettings;
    if (!settings) return;
    const before = JSON.stringify(settings);
    const dark = settings.pluginThemeDark?.preset === meta.themeLabel;
    const light = settings.pluginThemeLight?.preset === meta.themeLabel;
    if (!dark && !light) return '请先在设置 › 外观中启用 Wallpaper Studio';
    for (const [slot, theme] of [['pluginThemeDark', meta.darkTheme], ['pluginThemeLight', meta.lightTheme]] as const) {
      if (settings[slot]?.preset !== meta.themeLabel) continue;
      const s = theme.seeds;
      Object.assign(settings[slot], {
        background: s.background, foregroundOverride: s.foreground,
        primary: s.primary, primaryForegroundOverride: s.primaryForeground,
        codeForegroundOverride: s.codeForeground,
      });
    }
    if (changeMode && meta.syncGlobal && dark && light) {
      const hex = meta.darkTheme.seeds.background.slice(1);
      const rgb = parseInt(hex.length === 3 ? hex.replace(/./g, c => c+c) : hex, 16);
      const brightness = (rgb >> 16)*.2126 + ((rgb >> 8)&255)*.7152 + (rgb&255)*.0722;
      settings.themeMode = brightness > 170 ? 'THEME_MODE_LIGHT' : 'THEME_MODE_DARK';
    }
    if (before !== JSON.stringify(settings)) {
      if (fs.readFileSync(file, 'utf8') !== original) return '外观设置已变化，请再点一次';
      writeJsonAtomic(file, config);
    }
    if (meta.syncGlobal && !(dark && light)) return '请为深浅两种外观都启用 Wallpaper Studio';
  } catch {
    return '主题已保存，桌面外观设置未同步';
  }
}

const undoStack: StudioMeta[] = [];
let lastUndoPushAt = 0;

function pushUndoSnapshot(prev: StudioMeta | null, next: StudioMeta): void {
  if (!prev) return;
  const prevSig = JSON.stringify({
    label: prev.themeLabel,
    sync: prev.syncGlobal,
    dw: prev.darkTheme.wallpapers,
    lw: prev.lightTheme.wallpapers,
    ds: prev.darkTheme.seeds,
    ls: prev.lightTheme.seeds,
  });
  const nextSig = JSON.stringify({
    label: next.themeLabel,
    sync: next.syncGlobal,
    dw: next.darkTheme.wallpapers,
    lw: next.lightTheme.wallpapers,
    ds: next.darkTheme.seeds,
    ls: next.lightTheme.seeds,
  });
  if (prevSig === nextSig) return;
  const now = Date.now();
  const sameWallpaper =
    prev.darkTheme.wallpapers?.home?.src === next.darkTheme.wallpapers?.home?.src &&
    prev.darkTheme.wallpapers?.chat?.src === next.darkTheme.wallpapers?.chat?.src &&
    prev.darkTheme.seeds.background === next.darkTheme.seeds.background;
  if (sameWallpaper && now - lastUndoPushAt < 2500 && undoStack.length > 0) return;
  undoStack.push(JSON.parse(JSON.stringify(prev)) as StudioMeta);
  if (undoStack.length > 15) undoStack.shift();
  lastUndoPushAt = now;
}

function isVisualDarkHex(hex: string | undefined): boolean {
  const clean = (hex || '#000000').replace('#', '');
  const r = parseInt(clean.length === 3 ? clean[0] + clean[0] : clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.length === 3 ? clean[1] + clean[1] : clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.length === 3 ? clean[2] + clean[2] : clean.slice(4, 6), 16) || 0;
  return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
}

function clearReadingVeilFiles(): void {
  try {
    for (const f of fs.readdirSync(ASSETS_DIR)) {
      if (f.startsWith('wp-colveil-')) fs.rmSync(path.join(ASSETS_DIR, f), { force: true });
    }
  } catch {}
}

function writeReadingVeilFiles(darkBg: string, lightBg: string, syncGlobal: boolean): { darkSrc: string; lightSrc: string } {
  clearReadingVeilFiles();
  const stamp = Date.now();
  const dName = `wp-colveil-${stamp}-d.svg`;
  const dSvg = buildReadingVeilSvg(darkBg, isVisualDarkHex(darkBg));
  fs.writeFileSync(path.join(ASSETS_DIR, dName), dSvg, 'utf-8');
  if (syncGlobal) {
    const rel = `assets/${dName}`;
    return { darkSrc: rel, lightSrc: rel };
  }
  const lName = `wp-colveil-${stamp}-l.svg`;
  const lSvg = buildReadingVeilSvg(lightBg, isVisualDarkHex(lightBg));
  fs.writeFileSync(path.join(ASSETS_DIR, lName), lSvg, 'utf-8');
  return { darkSrc: `assets/${dName}`, lightSrc: `assets/${lName}` };
}

function recordRecentBySrc(src: string | undefined): void {
  if (!src || src.includes('wp-chatblur-') || src.includes('wp-colveil-')) return;
  const matchedPreset = CURATED_PRESETS.find((p) => p.src === src);
  const token = matchedPreset ? matchedPreset.id : src;
  const rFile = path.join(DATA_DIR, 'recent.json');
  const prev = readJsonSafe<unknown>(rFile);
  const arr = Array.isArray(prev) ? prev.filter((x): x is string => typeof x === 'string' && x.length > 0) : [];
  const next = [token, ...arr.filter((x) => x !== token)].slice(0, 18);
  writeJsonAtomic(rFile, next);
}

function saveStudioAndThemes(next: StudioMeta, changeMode = false, skipUndo = false): { meta: StudioMeta; warnings: string[]; writtenFiles: string[] } {
  ensureDirectories();
  const label = next.themeLabel.trim();
  if (!label) throw new Error('主题名称不能为空');
  if (isReservedLabel(label)) {
    throw new Error(`"${label}" 是内置保留主题名，请换一个自定义名称`);
  }

  // Keep Reading Silk Veil SVG color synced whenever background changes while active
  const dCol = next.darkTheme.wallpapers?.chatColumn;
  const lCol = next.lightTheme.wallpapers?.chatColumn;
  if (dCol?.src?.includes('wp-colveil-') || lCol?.src?.includes('wp-colveil-')) {
    const veils = writeReadingVeilFiles(next.darkTheme.seeds.background, next.lightTheme.seeds.background, next.syncGlobal);
    if (dCol?.src?.includes('wp-colveil-')) {
      next.darkTheme = {
        ...next.darkTheme,
        wallpapers: { ...next.darkTheme.wallpapers, chatColumn: { src: veils.darkSrc, rendering: 'auto', opacity: dCol.opacity ?? 0.92 } },
      };
    }
    if (lCol?.src?.includes('wp-colveil-') || next.syncGlobal) {
      next.lightTheme = {
        ...next.lightTheme,
        wallpapers: { ...next.lightTheme.wallpapers, chatColumn: { src: veils.lightSrc, rendering: 'auto', opacity: lCol?.opacity ?? dCol?.opacity ?? 0.92 } },
      };
    }
  }

  const prevMeta = skipUndo ? null : readJsonSafe<StudioMeta>(STUDIO_META_FILE);
  const darkSanitized = sanitizeTheme(next.darkTheme, 'dark', label, false);
  const lightInput = next.syncGlobal ? cloneThemeToMode(darkSanitized.theme, 'light', label) : next.lightTheme;
  const lightSanitized = sanitizeTheme(lightInput, 'light', label, false);

  const warnings = [...darkSanitized.warnings, ...lightSanitized.warnings];
  const writtenFiles: string[] = [];

  writeJsonAtomic(DARK_THEME_FILE, darkSanitized.theme);
  writtenFiles.push(DARK_THEME_FILE);

  writeJsonAtomic(LIGHT_THEME_FILE, lightSanitized.theme);
  writtenFiles.push(LIGHT_THEME_FILE);

  const meta: StudioMeta = {
    themeLabel: label,
    syncGlobal: next.syncGlobal,
    darkEnabled: true,
    lightEnabled: true,
    darkTheme: darkSanitized.theme,
    lightTheme: lightSanitized.theme,
    updatedAt: new Date().toISOString(),
  };
  if (!skipUndo) pushUndoSnapshot(prevMeta, meta);
  writeJsonAtomic(STUDIO_META_FILE, meta);
  recordRecentBySrc(meta.darkTheme.wallpapers?.home?.src || meta.lightTheme.wallpapers?.home?.src);
  const notice = refreshDesktop(meta, changeMode);
  if (notice) warnings.push(notice);
  syncSidebarOverlay(meta);
  return { meta, warnings, writtenFiles };
}

function loadLibrary(): LibraryAsset[] {
  ensureDirectories();
  const storedCustom = readJsonSafe<LibraryAsset[]>(LIBRARY_FILE) || [];
  const customBySrc = new Map<string, LibraryAsset>();
  for (const item of storedCustom) {
    if (!item.builtin && item.src) customBySrc.set(item.src.replace(/\\/g, '/'), item);
  }

  const builtinSrcSet = new Set<string>();
  const assets: LibraryAsset[] = [];

  for (const preset of CURATED_PRESETS) {
    const check = verifyExistingAsset(preset.src);
    if (!check.ok) continue;
    builtinSrcSet.add(preset.src);
    assets.push({
      id: preset.id,
      title: preset.title,
      src: preset.src,
      mimeType: check.mimeType || 'image/webp',
      sizeBytes: check.sizeBytes || 0,
      builtin: true,
      animated: preset.animated,
      recommendedMode: preset.mode,
      presetId: preset.id,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  }

  const files = fs.readdirSync(ASSETS_DIR, { withFileTypes: true });
  const liveCustom: LibraryAsset[] = [];
  for (const dirent of files) {
    if (!dirent.isFile()) continue;
    const name = dirent.name;
    if (name === 'logo.svg' || name.startsWith('preset-') || name.startsWith('wp-chatblur-') || name.startsWith('wp-colveil-')) continue;
    const ext = path.extname(name).toLowerCase();
    if (!ALLOWED_EXTENSIONS[ext]) continue;
    const relSrc = `assets/${name}`;
    if (builtinSrcSet.has(relSrc)) continue;
    const check = verifyExistingAsset(relSrc);
    if (!check.ok) continue;
    const existing = customBySrc.get(relSrc);
    const stat = fs.statSync(path.join(ASSETS_DIR, name));
    liveCustom.push(
      existing
        ? { ...existing, sizeBytes: check.sizeBytes || stat.size, mimeType: check.mimeType || existing.mimeType }
        : {
            id: `user-${crypto.createHash('sha1').update(relSrc).digest('hex').slice(0, 10)}`,
            title: path.basename(name, ext).replace(/^wp-\d+-/, ''),
            src: relSrc,
            mimeType: check.mimeType || 'image/webp',
            sizeBytes: check.sizeBytes || stat.size,
            builtin: false,
            createdAt: stat.mtime.toISOString(),
          },
    );
  }

  liveCustom.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  writeJsonAtomic(LIBRARY_FILE, liveCustom);
  return [...liveCustom, ...assets];
}

function saveCustomAssetBytes(title: string, ext: string, buf: Buffer): LibraryAsset {
  ensureDirectories();
  const normalizedExt = ext.startsWith('.') ? ext.toLowerCase() : `.${ext.toLowerCase()}`;
  const validation = validateImageBytes(normalizedExt, buf);
  if (!validation.ok) throw new Error(validation.error || '图片校验失败');

  const safeSlug =
    title
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'wallpaper';

  const id = `user-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const filename = `wp-${Date.now()}-${crypto.randomBytes(3).toString('hex')}${normalizedExt}`;
  fs.writeFileSync(path.join(ASSETS_DIR, filename), buf);

  const relSrc = `assets/${filename}`;
  const item: LibraryAsset = {
    id,
    title: safeSlug,
    src: relSrc,
    mimeType: ALLOWED_EXTENSIONS[normalizedExt],
    sizeBytes: buf.length,
    builtin: false,
    animated: validation.animated,
    createdAt: new Date().toISOString(),
  };

  const existing = readJsonSafe<LibraryAsset[]>(LIBRARY_FILE) || [];
  writeJsonAtomic(LIBRARY_FILE, [item, ...existing.filter((x) => x.src !== relSrc)]);
  return item;
}

function getFullStatePayload() {
  const meta = loadStudioMeta();
  const library = loadLibrary();
  return {
    ...preferences(),
    pluginDirName: PLUGIN_DIR_NAME,
    themeLabel: meta.themeLabel,
    syncGlobal: meta.syncGlobal,
    darkEnabled: meta.darkEnabled,
    lightEnabled: meta.lightEnabled,
    darkTheme: meta.darkTheme,
    lightTheme: meta.lightTheme,
    updatedAt: meta.updatedAt,
    library,
    presets: CURATED_PRESETS,
  };
}

function readAppHtml(): string {
  const htmlPath = config.appHtml || path.join(PLUGIN_ROOT, 'dist', 'app.html');
  if (!fs.existsSync(htmlPath)) {
    return `<!doctype html><html><body style="font-family:system-ui;padding:24px;"><h2>Wallpaper Studio UI 尚未构建</h2></body></html>`;
  }
  return fs.readFileSync(htmlPath, 'utf-8');
}

const server = new McpServer({
  name: 'wallpaper-studio',
  version: STUDIO_VERSION,
});

server.registerResource(
  'Lumina Studio UI',
  APP_URI,
  {
    description: 'Lumina · 流光绘境 — Antigravity 通透流体玻璃壁纸与心流氛围空间',
    mimeType: APP_MIME_TYPE,
    _meta: { ui: { prefersBorder: false } },
  },
  async () => ({
    contents: [
      {
        uri: APP_URI,
        mimeType: APP_MIME_TYPE,
        text: readAppHtml(),
        _meta: { ui: { prefersBorder: false } },
      },
    ],
  }),
);

server.registerTool(
  'open_wallpaper_studio',
  {
    title: 'Lumina · 流光绘境',
    description:
      '打开 Lumina · 流光绘境（原壁纸工坊 3.0）：80 款精选动静壁纸 + 世界艺术馆名画/维基获奖摄影/必应每日 4K + 阅读护眼纱 + 灵犀悬停预看 + 5 套代码高亮 + 6 种情绪色温 + 4 大心流场景槽 + 自然白噪音音景。',
    inputSchema: {
      initialTab: z.enum(['gallery', 'discover', 'customize', 'upload']).optional(),
      mode: z.enum(['dark', 'light']).optional(),
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      'ui/resourceUri': APP_URI,
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: '流光绘境', hideFloatingComposer: true },
          { type: 'global', title: '流光绘境' },
        ],
      },
    },
  },
  async (args) => {
    const state = getFullStatePayload();
    return {
      content: [
        {
          type: 'text',
          text: `已打开 Lumina · 流光绘境（内置 ${state.presets.length} 套精选壁纸与三大全球艺术画馆，当前预设：${state.themeLabel}）。点击任意壁纸即可实时生效。`,
        },
      ],
      structuredContent: {
        ...state,
        ...(args?.initialTab ? { initialTab: args.initialTab } : {}),
        ...(args?.mode ? { initialMode: args.mode } : {}),
      },
    };
  },
);

server.registerTool(
  'app_get_state',
  {
    title: 'Get Wallpaper Studio State',
    description: '获取壁纸工坊当前配置与素材库',
    _meta: { ui: { visibility: ['app'] } },
  },
  async () => ({
    content: [{ type: 'text', text: 'ok' }],
    structuredContent: getFullStatePayload(),
  }),
);

server.registerTool(
  'app_get_asset',
  {
    title: 'Get Wallpaper Asset Data URI',
    description: '读取壁纸预览 data URI',
    inputSchema: { src: z.string().min(1) },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ src }) => {
    const check = verifyExistingAsset(src);
    if (!check.ok || !check.absPath || !check.mimeType) {
      return { isError: true, content: [{ type: 'text', text: check.error || '无法读取素材' }] };
    }
    const buf = fs.readFileSync(check.absPath);
    return {
      content: [{ type: 'text', text: 'ok' }],
      structuredContent: {
        src,
        mimeType: check.mimeType,
        sizeBytes: buf.length,
        dataUri: `data:${check.mimeType};base64,${buf.toString('base64')}`,
      },
    };
  },
);

server.registerTool(
  'app_upload_direct',
  {
    title: 'Upload Wallpaper Image',
    description: '上传自定义壁纸',
    inputSchema: {
      title: z.string().min(1).max(80),
      ext: z.enum(['.png', '.jpg', '.jpeg', '.webp', '.svg']),
      base64: z.string().min(1),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ title, ext, base64 }) => {
    try {
      const asset = saveCustomAssetBytes(title, ext, Buffer.from(base64, 'base64'));
      return {
        content: [{ type: 'text', text: `已上传 ${asset.title}` }],
        structuredContent: { asset, library: loadLibrary() },
      };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }] };
    }
  },
);

server.registerTool(
  'app_upload_start',
  {
    title: 'Start Chunked Upload',
    inputSchema: {
      title: z.string().min(1).max(80),
      ext: z.enum(['.png', '.jpg', '.jpeg', '.webp', '.svg']),
      totalChunks: z.number().int().min(1).max(64),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ title, ext, totalChunks }) => {
    const now = Date.now();
    for (const [k, s] of uploadSessions.entries()) if (now - s.createdAt > 10 * 60 * 1000) uploadSessions.delete(k);
    const id = crypto.randomBytes(8).toString('hex');
    uploadSessions.set(id, { id, title, ext, totalChunks, chunks: new Map(), createdAt: now });
    return { content: [{ type: 'text', text: 'ok' }], structuredContent: { uploadId: id } };
  },
);

server.registerTool(
  'app_upload_chunk',
  {
    title: 'Upload Chunk',
    inputSchema: {
      uploadId: z.string().min(1),
      index: z.number().int().min(0),
      chunkBase64: z.string().min(1),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ uploadId, index, chunkBase64 }) => {
    const sess = uploadSessions.get(uploadId);
    if (!sess) return { isError: true, content: [{ type: 'text', text: '上传会话已过期' }] };
    sess.chunks.set(index, chunkBase64);
    return { content: [{ type: 'text', text: 'ok' }], structuredContent: { received: sess.chunks.size } };
  },
);

server.registerTool(
  'app_upload_finish',
  {
    title: 'Finish Chunked Upload',
    inputSchema: { uploadId: z.string().min(1) },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ uploadId }) => {
    const sess = uploadSessions.get(uploadId);
    if (!sess) return { isError: true, content: [{ type: 'text', text: '上传会话已过期' }] };
    try {
      const parts: string[] = [];
      for (let i = 0; i < sess.totalChunks; i++) {
        const p = sess.chunks.get(i);
        if (p === undefined) throw new Error(`缺少分片 ${i + 1}`);
        parts.push(p);
      }
      uploadSessions.delete(uploadId);
      const asset = saveCustomAssetBytes(sess.title, sess.ext, Buffer.from(parts.join(''), 'base64'));
      return {
        content: [{ type: 'text', text: `已保存 ${asset.title}` }],
        structuredContent: { asset, library: loadLibrary() },
      };
    } catch (err) {
      uploadSessions.delete(uploadId);
      return { isError: true, content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }] };
    }
  },
);

server.registerTool(
  'app_import_local_file',
  {
    title: 'Import Local File',
    inputSchema: {
      filePath: z.string().min(1),
      title: z.string().max(80).optional(),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ filePath, title }) => {
    try {
      const abs = path.resolve(filePath.trim().replace(/^["']|["']$/g, ''));
      if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) throw new Error(`找不到文件：${abs}`);
      const ext = path.extname(abs).toLowerCase();
      if (ext === '.gif') {
        let converted: Buffer;
        try {
          converted = await convert(DATA_DIR, abs, true, false);
        } catch {
          throw new Error('Antigravity 原生主题不支持 .gif，需安装 FFmpeg 自动转为动态 WebP，或改用 .webp / .svg');
        }
        const asset = saveCustomAssetBytes((title && title.trim()) || path.basename(abs, ext), '.webp', converted);
        return {
          content: [{ type: 'text', text: `已将 GIF 转为动态 WebP 并导入 ${asset.title}` }],
          structuredContent: { asset, library: loadLibrary() },
        };
      }
      if (!ALLOWED_EXTENSIONS[ext]) throw new Error(`不支持的格式 "${ext}"，请使用 .png / .jpg / .jpeg / .webp / .svg`);
      const buf = fs.readFileSync(abs);
      const asset = saveCustomAssetBytes((title && title.trim()) || path.basename(abs, ext), ext, buf);
      return {
        content: [{ type: 'text', text: `已导入 ${asset.title}` }],
        structuredContent: { asset, library: loadLibrary() },
      };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }] };
    }
  },
);

server.registerTool(
  'app_delete_asset',
  {
    title: 'Delete Custom Asset',
    inputSchema: { src: z.string().min(1) },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ src }) => {
    try {
      if (CURATED_PRESETS.some((p) => p.src === src)) throw new Error('内置壁纸不可删除');
      const resolved = resolveContainedAssetPath(src);
      if (!resolved || path.dirname(resolved.absPath) !== ASSETS_DIR || path.basename(resolved.absPath) === 'logo.svg') {
        throw new Error('只能删除自定义上传的壁纸');
      }
      const current=loadStudioMeta();
      if([current.darkTheme,current.lightTheme].some(theme=>Object.values(theme.wallpapers||{}).some(w=>w?.src===src)))throw Error('正在使用这张壁纸，请先选择另一张');
      if (fs.existsSync(resolved.absPath)) fs.unlinkSync(resolved.absPath);
      const existing = readJsonSafe<LibraryAsset[]>(LIBRARY_FILE) || [];
      writeJsonAtomic(LIBRARY_FILE, existing.filter((x) => x.src !== src));
      return { content: [{ type: 'text', text: '已删除' }], structuredContent: getFullStatePayload() };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }] };
    }
  },
);

const SurfaceSchema = z
  .object({
    src: z.string().min(1),
    rendering: z.enum(['auto', 'pixelated']).optional(),
    opacity: z.number().min(0).max(1).optional(),
  })
  .optional();

const ThemeInputSchema = z.object({
  id: z.string().optional(),
  label: z.string().optional(),
  mode: z.enum(['dark', 'light']),
  seeds: z.record(z.string(), z.string()),
  syntax: z.record(z.string(), z.string()).optional(),
  wallpapers: z.object({ home: SurfaceSchema, chat: SurfaceSchema, chatColumn: SurfaceSchema }).optional(),
});

server.registerTool(
  'app_save_themes',
  {
    title: 'Save Wallpaper Themes',
    inputSchema: {
      themeLabel: z.string().min(1).max(60),
      syncGlobal: z.boolean().optional(),
      darkEnabled: z.boolean().optional(),
      lightEnabled: z.boolean().optional(),
      changeMode: z.boolean().optional(),
      darkTheme: ThemeInputSchema,
      lightTheme: ThemeInputSchema,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ themeLabel, syncGlobal = true, darkTheme, lightTheme, changeMode }) => {
    try {
      const result = saveStudioAndThemes({
        themeLabel,
        syncGlobal,
        darkEnabled: true,
        lightEnabled: true,
        darkTheme: darkTheme as unknown as AntigravityTheme,
        lightTheme: lightTheme as unknown as AntigravityTheme,
        updatedAt: new Date().toISOString(),
      }, changeMode);
      return {
        content: [{ type: 'text', text: '已保存' }],
        structuredContent: { ...getFullStatePayload(), warnings: result.warnings },
      };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }] };
    }
  },
);

function extractAlphaSuffix(hex: string | undefined): string {
  const c = (hex || '').trim();
  return /^#[0-9a-fA-F]{8}$/.test(c) ? c.slice(7, 9).toLowerCase() : '';
}

function applyAlphaToHex(hex: string | undefined, alphaHex: string): string | undefined {
  if (!hex || !alphaHex) return hex;
  const c = hex.trim();
  const rgb = c.length === 4 ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c.slice(0, 7);
  if (!/^#[0-9a-fA-F]{6}$/.test(rgb)) return hex;
  return alphaHex === 'ff' ? rgb : `${rgb}${alphaHex}`;
}

function preserveSurfaceTranslucency(target: ThemeSeeds, prev: ThemeSeeds): void {
  // Always keep sidebar 100% opaque & color-matched to background so Electron's base chrome never bleeds through and causes a light/dark split!
  target.sidebar = target.background;
  target.sidebarStrong = target.background;
  const cardA = extractAlphaSuffix(prev.card);
  if (cardA) {
    target.card = applyAlphaToHex(target.card || target.background, cardA);
    target.cardStrong = applyAlphaToHex(target.cardStrong || target.card, cardA);
  }
}

function applyPresetInternal(
  presetId: string,
  opts: { applyPalette?: boolean; syncGlobal?: boolean; targetMode?: ThemeMode; skipUndo?: boolean } = {},
) {
  const preset = CURATED_PRESETS.find((p) => p.id === presetId);
  if (!preset) throw new Error(`未找到预设：${presetId}`);
  const meta = loadStudioMeta();
  const useGlobal = opts.syncGlobal !== undefined ? opts.syncGlobal : meta.syncGlobal;
  meta.syncGlobal = useGlobal;
  const applyPalette = opts.applyPalette !== false;

  const prevDarkCol = meta.darkTheme.wallpapers?.chatColumn;
  const prevLightCol = meta.lightTheme.wallpapers?.chatColumn;

  if (useGlobal) {
    const darkBuilt = buildThemeFromPreset(preset, meta.themeLabel, 'dark');
    const lightBuilt = buildThemeFromPreset(preset, meta.themeLabel, 'light');
    if (!applyPalette) {
      darkBuilt.seeds = { ...meta.darkTheme.seeds };
      lightBuilt.seeds = { ...meta.lightTheme.seeds };
    } else {
      preserveSurfaceTranslucency(darkBuilt.seeds, meta.darkTheme.seeds);
      preserveSurfaceTranslucency(lightBuilt.seeds, meta.lightTheme.seeds);
    }
    if (prevDarkCol?.src?.includes('wp-colveil-')) {
      darkBuilt.wallpapers = { ...darkBuilt.wallpapers, chatColumn: { ...prevDarkCol } };
      lightBuilt.wallpapers = { ...lightBuilt.wallpapers, chatColumn: { ...prevDarkCol } };
    }
    meta.darkTheme = darkBuilt;
    meta.lightTheme = lightBuilt;
  } else {
    const mode: ThemeMode = opts.targetMode || preset.mode;
    const built = buildThemeFromPreset(preset, meta.themeLabel, mode);
    const prevSeeds = mode === 'dark' ? meta.darkTheme.seeds : meta.lightTheme.seeds;
    if (!applyPalette) {
      built.seeds = { ...prevSeeds };
    } else {
      preserveSurfaceTranslucency(built.seeds, prevSeeds);
    }
    const prevCol = mode === 'dark' ? prevDarkCol : prevLightCol;
    if (prevCol?.src?.includes('wp-colveil-')) {
      built.wallpapers = { ...built.wallpapers, chatColumn: { ...prevCol } };
    }
    if (mode === 'dark') meta.darkTheme = built;
    else meta.lightTheme = built;
  }
  return { preset, result: saveStudioAndThemes(meta, true, Boolean(opts.skipUndo)) };
}

server.registerTool(
  'app_apply_preset',
  {
    title: 'Apply Curated Preset',
    inputSchema: {
      presetId: z.string().min(1),
      applyPalette: z.boolean().optional(),
      syncGlobal: z.boolean().optional(),
      targetMode: z.enum(['dark', 'light']).optional(),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ presetId, applyPalette = true, syncGlobal, targetMode }) => {
    try {
      const { preset, result } = applyPresetInternal(presetId, { applyPalette, syncGlobal, targetMode });
      return {
        content: [{ type: 'text', text: `已应用「${preset.title}」` }],
        structuredContent: { ...getFullStatePayload(), warnings: result.warnings },
      };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }] };
    }
  },
);

server.registerTool(
  'app_reset_defaults',
  {
    title: 'Reset Defaults',
    _meta: { ui: { visibility: ['app'] } },
  },
  async () => {
    try {
      const result = saveStudioAndThemes({
        themeLabel: DEFAULT_THEME_LABEL,
        syncGlobal: true,
        darkEnabled: true,
        lightEnabled: true,
        darkTheme: getDefaultDarkTheme(DEFAULT_THEME_LABEL),
        lightTheme: getDefaultLightTheme(DEFAULT_THEME_LABEL, true),
        updatedAt: new Date().toISOString(),
      }, true);
      return {
        content: [{ type: 'text', text: '已重置' }],
        structuredContent: { ...getFullStatePayload(), warnings: result.warnings },
      };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }] };
    }
  },
);

const orderFile=path.join(DATA_DIR,'gallery-order.json');
const prefsFile=path.join(DATA_DIR,'preferences.json');
const favFile=path.join(DATA_DIR,'favorites.json');
const recentFile=path.join(DATA_DIR,'recent.json');
const sceneSlotsFile=path.join(DATA_DIR,'scene-slots.json');
const schemesFile=path.join(DATA_DIR,'saved-schemes.json');
const selectedFile=path.join(DATA_DIR,'live-selection.json');
const sidebarCachePng=path.join(DATA_DIR,'sidebar-wallpaper.png');
const sidebarCacheMeta=path.join(DATA_DIR,'sidebar-wallpaper.meta.json');
let restoring=false;
let sidebarRev=1;

interface ShuffleConfig {
  enabled: boolean;
  intervalMinutes: number;
  pool: 'all' | 'favorites' | 'dark' | 'light' | 'custom';
  lastSwitchedAt?: number;
}

interface CircadianConfig {
  enabled: boolean;
  dayPresetId: string;
  nightPresetId: string;
  dayStartHour: number;
  nightStartHour: number;
  lastSlot?: 'day' | 'night';
}

interface StoredPrefs {
  autoCheck?: boolean;
  sidebarVeil?: boolean;
  sidebarOpacity?: number;
  sidebarWidth?: number;
  sidebarBlur?: number;
  sidebarMode?: 'always' | 'home';
  blendStyle?: 'corner' | 'top' | 'full';
  bingDaily?: boolean;
  bingLastDate?: string;
  localFolder?: string;
  shuffle?: Partial<ShuffleConfig>;
  circadian?: Partial<CircadianConfig>;
}

const DEFAULT_SHUFFLE: ShuffleConfig = {
  enabled: false,
  intervalMinutes: 60,
  pool: 'all',
};

const DEFAULT_CIRCADIAN: CircadianConfig = {
  enabled: false,
  dayPresetId: 'preset-cloud-sea',
  nightPresetId: 'preset-starry-coast',
  dayStartHour: 7,
  nightStartHour: 19,
};

function readStoredPrefs(): StoredPrefs {
  return readJsonSafe<StoredPrefs>(prefsFile) || {};
}

function getShuffleConfig(p = readStoredPrefs()): ShuffleConfig {
  const s = p.shuffle || {};
  const allowedIntervals = [15, 30, 60, 180, 1440];
  const allowedPools = ['all', 'favorites', 'dark', 'light', 'custom'] as const;
  return {
    enabled: Boolean(s.enabled),
    intervalMinutes: allowedIntervals.includes(Number(s.intervalMinutes)) ? Number(s.intervalMinutes) : 60,
    pool: allowedPools.includes(s.pool as ShuffleConfig['pool']) ? (s.pool as ShuffleConfig['pool']) : 'all',
    lastSwitchedAt: typeof s.lastSwitchedAt === 'number' ? s.lastSwitchedAt : undefined,
  };
}

function getCircadianConfig(p = readStoredPrefs()): CircadianConfig {
  const c = p.circadian || {};
  const validPreset = (id: unknown, fb: string) =>
    typeof id === 'string' && CURATED_PRESETS.some((x) => x.id === id) ? id : fb;
  return {
    enabled: Boolean(c.enabled),
    dayPresetId: validPreset(c.dayPresetId, DEFAULT_CIRCADIAN.dayPresetId),
    nightPresetId: validPreset(c.nightPresetId, DEFAULT_CIRCADIAN.nightPresetId),
    dayStartHour: typeof c.dayStartHour === 'number' ? Math.max(4, Math.min(12, Math.round(c.dayStartHour))) : 7,
    nightStartHour: typeof c.nightStartHour === 'number' ? Math.max(15, Math.min(23, Math.round(c.nightStartHour))) : 19,
    lastSlot: c.lastSlot === 'day' || c.lastSlot === 'night' ? c.lastSlot : undefined,
  };
}

function pickAndApplyShuffle(poolOverride?: ShuffleConfig['pool']): { title: string; warnings: string[] } {
  const curPrefs = readStoredPrefs();
  const cfg = getShuffleConfig(curPrefs);
  const pool = poolOverride || cfg.pool;
  const meta = loadStudioMeta();
  const currentSrc = getActiveWallpaperSrc(meta);
  const favs = new Set(readFavorites());
  const customAssets = loadLibrary().filter((a) => !a.builtin);

  type Candidate = { kind: 'preset'; id: string; src: string; title: string } | { kind: 'custom'; src: string; title: string };
  let candidates: Candidate[] = [];
  if (pool === 'custom') {
    candidates = customAssets.map((a) => ({ kind: 'custom', src: a.src, title: a.title }));
  } else if (pool === 'favorites') {
    for (const p of CURATED_PRESETS) if (favs.has(p.id)) candidates.push({ kind: 'preset', id: p.id, src: p.src, title: p.title });
    for (const a of customAssets) if (favs.has(a.src)) candidates.push({ kind: 'custom', src: a.src, title: a.title });
  } else if (pool === 'dark' || pool === 'light') {
    candidates = CURATED_PRESETS.filter((p) => p.mode === pool).map((p) => ({ kind: 'preset', id: p.id, src: p.src, title: p.title }));
  } else {
    candidates = CURATED_PRESETS.map((p) => ({ kind: 'preset', id: p.id, src: p.src, title: p.title }));
  }

  if (candidates.length === 0) {
    candidates = CURATED_PRESETS.map((p) => ({ kind: 'preset', id: p.id, src: p.src, title: p.title }));
  }
  const filtered = candidates.filter((c) => c.src !== currentSrc);
  const list = filtered.length > 0 ? filtered : candidates;
  const chosen = list[Math.floor(Math.random() * list.length)];

  let warnings: string[] = [];
  if (chosen.kind === 'preset') {
    warnings = applyPresetInternal(chosen.id, { applyPalette: true, syncGlobal: meta.syncGlobal }).result.warnings;
  } else {
    const nextMeta = loadStudioMeta();
    const homeOp = nextMeta.darkTheme.wallpapers?.home?.opacity ?? 0.92;
    const chatOp = nextMeta.darkTheme.wallpapers?.chat?.opacity ?? 0.18;
    nextMeta.darkTheme = {
      ...nextMeta.darkTheme,
      wallpapers: {
        ...nextMeta.darkTheme.wallpapers,
        home: { src: chosen.src, rendering: 'auto', opacity: homeOp },
        chat: { src: chosen.src, rendering: 'auto', opacity: chatOp },
      },
    };
    if (!nextMeta.syncGlobal) {
      nextMeta.lightTheme = {
        ...nextMeta.lightTheme,
        wallpapers: {
          ...nextMeta.lightTheme.wallpapers,
          home: { src: chosen.src, rendering: 'auto', opacity: homeOp },
          chat: { src: chosen.src, rendering: 'auto', opacity: chatOp },
        },
      };
    }
    warnings = saveStudioAndThemes(nextMeta, false).warnings;
  }
  writeJsonAtomic(prefsFile, {
    ...curPrefs,
    shuffle: { ...cfg, lastSwitchedAt: Date.now() },
  });
  return { title: chosen.title, warnings };
}

function tickAutomation(forceCircadian = false): void {
  try {
    const prefs = readStoredPrefs();
    if (prefs.bingDaily) {
      const today = new Date().toISOString().slice(0, 10);
      if (prefs.bingLastDate !== today) {
        void (async () => {
          try {
            const list = await fetchBingFeed(DATA_DIR, false);
            const first = list[0];
            if (!first || first.date === prefs.bingLastDate) return;
            const dl = await downloadBingWallpaper(first);
            const asset = saveCustomAssetBytes(`必应·${first.title}`, dl.ext, dl.buf);
            const meta = loadStudioMeta();
            const homeOp = meta.darkTheme.wallpapers?.home?.opacity ?? 0.94;
            const chatOp = meta.darkTheme.wallpapers?.chat?.opacity ?? 0.18;
            meta.darkTheme.wallpapers = { ...meta.darkTheme.wallpapers, home: { src: asset.src, rendering: 'auto', opacity: homeOp }, chat: { src: asset.src, rendering: 'auto', opacity: chatOp } };
            if (!meta.syncGlobal) {
              meta.lightTheme.wallpapers = { ...meta.lightTheme.wallpapers, home: { src: asset.src, rendering: 'auto', opacity: homeOp }, chat: { src: asset.src, rendering: 'auto', opacity: chatOp } };
            }
            saveStudioAndThemes(meta, false, true);
            writeJsonAtomic(prefsFile, { ...readStoredPrefs(), bingLastDate: today });
          } catch {}
        })();
        return;
      }
    }
    const circ = getCircadianConfig(prefs);
    if (circ.enabled) {
      const hour = new Date().getHours();
      const slot: 'day' | 'night' = hour >= circ.dayStartHour && hour < circ.nightStartHour ? 'day' : 'night';
      if (forceCircadian || circ.lastSlot !== slot) {
        const targetId = slot === 'day' ? circ.dayPresetId : circ.nightPresetId;
        applyPresetInternal(targetId, { applyPalette: true, skipUndo: !forceCircadian });
        writeJsonAtomic(prefsFile, { ...readStoredPrefs(), circadian: { ...circ, lastSlot: slot } });
      }
      return;
    }
    const sh = getShuffleConfig(prefs);
    if (sh.enabled) {
      const elapsed = Date.now() - (sh.lastSwitchedAt || 0);
      if (elapsed >= sh.intervalMinutes * 60_000) {
        pickAndApplyShuffle(sh.pool);
      }
    }
  } catch {
    // never crash background scheduler
  }
}

function readFavorites(): string[] {
  const raw = readJsonSafe<unknown>(favFile);
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 160))];
}

function readRecent(): string[] {
  const raw = readJsonSafe<unknown>(recentFile);
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 180))].slice(0, 18);
}

interface SavedScheme {
  id: string;
  name: string;
  thumbSrc: string;
  summary: string;
  createdAt: string;
  syncGlobal: boolean;
  darkTheme: AntigravityTheme;
  lightTheme: AntigravityTheme;
  sidebarVeil: boolean;
  sidebarOpacity: number;
  sidebarWidth: number;
  sidebarBlur: number;
  sidebarMode: 'always' | 'home';
}

function readSavedSchemes(): SavedScheme[] {
  const raw = readJsonSafe<unknown>(schemesFile);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is SavedScheme => Boolean(x && typeof x === 'object' && typeof (x as SavedScheme).id === 'string' && (x as SavedScheme).darkTheme))
    .slice(0, 32);
}

function readSceneSlots(): SceneSlot[] {
  const raw = readJsonSafe<unknown>(sceneSlotsFile);
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_SCENE_SLOTS.map((s) => ({ ...s }));
  const byId = new Map<string, SceneSlot>();
  for (const item of raw) {
    if (item && typeof item === 'object' && typeof (item as SceneSlot).id === 'string') {
      byId.set((item as SceneSlot).id, item as SceneSlot);
    }
  }
  return DEFAULT_SCENE_SLOTS.map((def) => {
    const saved = byId.get(def.id);
    if (!saved) return { ...def };
    return {
      ...def,
      ...saved,
      id: def.id,
      name: String(saved.name || def.name).slice(0, 16),
    };
  });
}

function getActiveWallpaperSrc(meta?: StudioMeta): string {
  const m = meta || loadStudioMeta();
  return m.darkTheme.wallpapers?.chat?.src || m.darkTheme.wallpapers?.home?.src || m.lightTheme.wallpapers?.chat?.src || m.lightTheme.wallpapers?.home?.src || '';
}

function syncSidebarOverlay(meta?: StudioMeta): void {
  if (process.platform !== 'win32') return;
  const p = readStoredPrefs();
  const enabled = Boolean(p.sidebarVeil);
  const opacity = typeof p.sidebarOpacity === 'number' ? Math.max(0, Math.min(60, Math.round(p.sidebarOpacity))) : 24;
  const width = typeof p.sidebarWidth === 'number' ? Math.max(160, Math.min(440, Math.round(p.sidebarWidth))) : 260;
  const blur = typeof p.sidebarBlur === 'number' ? Math.max(0, Math.min(28, Math.round(p.sidebarBlur))) : 12;
  const mode: 'always' | 'home' = p.sidebarMode === 'home' ? 'home' : 'always';
  const blendStyle: 'corner' | 'top' | 'full' = p.blendStyle === 'top' || p.blendStyle === 'full' ? p.blendStyle : 'corner';
  const src = getActiveWallpaperSrc(meta);
  const resolved = src ? resolveContainedAssetPath(src) : null;
  const imagePath = resolved && fs.existsSync(resolved.absPath) ? resolved.absPath : '';
  const cacheMeta = readJsonSafe<{ src?: string }>(sidebarCacheMeta);
  const fallbackPath = fs.existsSync(sidebarCachePng) && (!cacheMeta?.src || cacheMeta.src === src) ? sidebarCachePng : '';
  sidebarOverlay(PLUGIN_ROOT, DATA_DIR, {
    enabled: enabled && opacity > 0 && Boolean(imagePath || fallbackPath),
    opacity: opacity / 100,
    width,
    blur,
    mode,
    blendStyle,
    imagePath,
    fallbackPath,
    revision: ++sidebarRev,
  });
}

function preferences(){
 const p=readStoredPrefs();
 const [alpha,reading]=fs.existsSync(path.join(DATA_DIR,'live-window'))?fs.readFileSync(path.join(DATA_DIR,'live-window'),'utf8').split(',').map(Number):[60,18];
 const sidebarOpacity = typeof p.sidebarOpacity === 'number' ? Math.max(0, Math.min(60, Math.round(p.sidebarOpacity))) : 24;
 const sidebarWidth = typeof p.sidebarWidth === 'number' ? Math.max(160, Math.min(440, Math.round(p.sidebarWidth))) : 260;
 const sidebarBlur = typeof p.sidebarBlur === 'number' ? Math.max(0, Math.min(28, Math.round(p.sidebarBlur))) : 12;
 const sidebarMode: 'always' | 'home' = p.sidebarMode === 'home' ? 'home' : 'always';
 const sidebarVeil = Boolean(p.sidebarVeil) && sidebarOpacity > 0;
 return {
   alpha, reading,
   filterOrder: normalizeOrder(readJsonSafe<unknown>(orderFile)),
   favorites: readFavorites(),
   recent: readRecent(),
   sceneSlots: readSceneSlots(),
   savedSchemes: readSavedSchemes(),
   linked: fs.existsSync(path.join(DATA_DIR,'live-window.ready')) && fs.existsSync(path.join(DATA_DIR,'live-window')),
   style: readJsonSafe<number>(path.join(DATA_DIR,'light-style.json')) || 0,
   autoCheck: p.autoCheck !== false,
   homeLight: fs.existsSync(path.join(DATA_DIR,'home-light.enabled')),
   sidebarVeil,
   sidebarOpacity,
   sidebarWidth,
   sidebarBlur,
   sidebarMode,
   blendStyle: (p.blendStyle === 'top' || p.blendStyle === 'full' ? p.blendStyle : 'corner') as 'corner' | 'top' | 'full',
   bingDaily: Boolean(p.bingDaily),
   localFolder: typeof p.localFolder === 'string' ? p.localFolder : '',
   shuffle: getShuffleConfig(p),
   circadian: getCircadianConfig(p),
   canUndo: undoStack.length > 0,
   windows: process.platform === 'win32',
 };
}
let items:ReturnType<typeof engine>=[];
let bingItems:BingItem[]=[];
let articItems:ArticItem[]=[];
let wikiItems:WikiItem[]=[];
let folderItems:LocalFolderItem[]=[];
server.registerTool('app_studio_action',{
 title:'Lumina Studio controls',
 inputSchema:{
   alpha:z.number().int().min(5).max(90).optional(),
   reading:z.number().int().min(5).max(50).optional(),
   order:z.array(z.string().max(24)).max(50).optional(),
   action:z.enum([
     'sort','status','live','stopLive','liveOptions','style','engine','preview','import','still','clip','pan','nativePreview','desktop','check','update','home','auto',
     'favorite','sidebar','sidebarImage','shuffle','shuffleNow','circadian','undo','renameAsset','exportSnapshot','importSnapshot',
     'bingFeed','bingThumb','bingApply','bingDaily','importUrl','scanFolder','folderThumb','folderImport','saveChatBlur','clearChatBlur',
     'articFeed','articThumb','articApply','wikiFeed','wikiThumb','wikiApply','toggleColVeil','saveSceneSlot','applySceneSlot','setDesktopWallpaper',
     'saveScheme','applyScheme','deleteScheme',
   ]),
   id:z.string().max(160).optional(),
   topic:z.string().max(60).optional(),
   enabled:z.boolean().optional(),
   force:z.boolean().optional(),
   opacity:z.number().min(0).max(60).optional(),
   width:z.number().int().min(160).max(440).optional(),
   blur:z.number().int().min(0).max(28).optional(),
   mode:z.enum(['always','home']).optional(),
   blendStyle:z.enum(['corner','top','full']).optional(),
   src:z.string().max(200).optional(),
   url:z.string().max(2048).optional(),
   folderPath:z.string().max(500).optional(),
   title:z.string().max(80).optional(),
   base64:z.string().optional(),
   intervalMinutes:z.number().int().optional(),
   pool:z.enum(['all','favorites','dark','light','custom']).optional(),
   dayPresetId:z.string().max(80).optional(),
   nightPresetId:z.string().max(80).optional(),
   dayStartHour:z.number().int().min(4).max(12).optional(),
   nightStartHour:z.number().int().min(15).max(23).optional(),
   snapshot:z.string().max(120000).optional(),
 },
 _meta:{ui:{visibility:['app']}}
},async ({action,id,topic,enabled,force,alpha,reading,order,opacity,width,blur,mode,blendStyle,src,url,folderPath,title,base64,intervalMinutes,pool,dayPresetId,nightPresetId,dayStartHour,nightStartHour,snapshot})=>{
 try{
  let result:Record<string,unknown>={};
  if(action==='sort'){
    const filterOrder=normalizeOrder(order);
    writeJsonAtomic(orderFile,filterOrder);
    result={filterOrder};
  } else if(action==='articFeed'){
    articItems=await fetchArticFeed(DATA_DIR,topic||'impressionism',Boolean(force));
    result={items:articItems.map(({id,title,artist,date})=>({id,title,artist,date}))};
  } else if(action==='articThumb'){
    if(!articItems.length)articItems=await fetchArticFeed(DATA_DIR,topic||'impressionism',false);
    const it=articItems.find(x=>x.id===id);
    if(!it)throw Error('未找到馆藏名作条目');
    result={dataUri:await getArticThumbDataUri(DATA_DIR,it)};
  } else if(action==='articApply'){
    if(!articItems.length)articItems=await fetchArticFeed(DATA_DIR,topic||'impressionism',false);
    const it=articItems.find(x=>x.id===id);
    if(!it)throw Error('未找到馆藏名作条目');
    const dl=await downloadArticWallpaper(it);
    const asset=saveCustomAssetBytes(`名画·${it.title}`,dl.ext,dl.buf);
    result={asset,library:loadLibrary()};
  } else if(action==='wikiFeed'){
    wikiItems=await fetchWikiFeed(DATA_DIR,Boolean(force));
    result={items:wikiItems.map(({id,date,title,story})=>({id,date,title,story}))};
  } else if(action==='wikiThumb'){
    if(!wikiItems.length)wikiItems=await fetchWikiFeed(DATA_DIR,false);
    const it=wikiItems.find(x=>x.id===id);
    if(!it)throw Error('未找到维基每日摄影条目');
    result={dataUri:await getWikiThumbDataUri(DATA_DIR,it)};
  } else if(action==='wikiApply'){
    if(!wikiItems.length)wikiItems=await fetchWikiFeed(DATA_DIR,false);
    const it=wikiItems.find(x=>x.id===id);
    if(!it)throw Error('未找到维基每日摄影条目');
    const dl=await downloadWikiWallpaper(it);
    const asset=saveCustomAssetBytes(`维基·${it.title}`,dl.ext,dl.buf);
    result={asset,library:loadLibrary()};
  } else if(action==='toggleColVeil'){
    const meta=loadStudioMeta();
    const turnOn=enabled!==undefined?Boolean(enabled):!Boolean(meta.darkTheme.wallpapers?.chatColumn?.src?.includes('wp-colveil-'));
    if(turnOn){
      const veils=writeReadingVeilFiles(meta.darkTheme.seeds.background,meta.lightTheme.seeds.background,meta.syncGlobal);
      meta.darkTheme={...meta.darkTheme,wallpapers:{...meta.darkTheme.wallpapers,chatColumn:{src:veils.darkSrc,rendering:'auto',opacity:0.92}}};
      meta.lightTheme={...meta.lightTheme,wallpapers:{...meta.lightTheme.wallpapers,chatColumn:{src:veils.lightSrc,rendering:'auto',opacity:0.92}}};
    } else {
      const dw={...meta.darkTheme.wallpapers}; delete dw.chatColumn;
      const lw={...meta.lightTheme.wallpapers}; delete lw.chatColumn;
      meta.darkTheme={...meta.darkTheme,wallpapers:dw};
      meta.lightTheme={...meta.lightTheme,wallpapers:lw};
      clearReadingVeilFiles();
    }
    const saved=saveStudioAndThemes(meta,false);
    result={...getFullStatePayload(),warnings:saved.warnings};
  } else if(action==='saveScheme'){
    const meta=loadStudioMeta();
    const p=readStoredPrefs();
    const homeSrc=meta.darkTheme.wallpapers?.home?.src||meta.darkTheme.wallpapers?.chat?.src||meta.lightTheme.wallpapers?.home?.src||'';
    const libTitle=loadLibrary().find(a=>a.src===homeSrc)?.title||'我的绘境';
    const schemeName=(title?.trim()||libTitle).slice(0,32);
    const homePct=Math.round((meta.darkTheme.wallpapers?.home?.opacity??0.92)*100);
    const chatPct=Math.round((meta.darkTheme.wallpapers?.chat?.opacity??0.18)*100);
    const sbPct=p.sidebarVeil?(p.sidebarOpacity??24):0;
    const scheme:SavedScheme={
      id:`sch-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      name:schemeName,
      thumbSrc:homeSrc,
      summary:`首页 ${homePct}% · 对话 ${chatPct}%${sbPct>0?` · 侧栏 ${sbPct}%`:''}`,
      createdAt:new Date().toISOString(),
      syncGlobal:meta.syncGlobal,
      darkTheme:JSON.parse(JSON.stringify(meta.darkTheme)) as AntigravityTheme,
      lightTheme:JSON.parse(JSON.stringify(meta.lightTheme)) as AntigravityTheme,
      sidebarVeil:Boolean(p.sidebarVeil),
      sidebarOpacity:typeof p.sidebarOpacity==='number'?p.sidebarOpacity:24,
      sidebarWidth:typeof p.sidebarWidth==='number'?p.sidebarWidth:260,
      sidebarBlur:typeof p.sidebarBlur==='number'?p.sidebarBlur:12,
      sidebarMode:p.sidebarMode==='home'?'home':'always',
    };
    const next=[scheme,...readSavedSchemes()].slice(0,32);
    writeJsonAtomic(schemesFile,next);
    result={savedSchemes:next,scheme};
  } else if(action==='applyScheme'){
    if(!id)throw Error('缺少方案 ID');
    const scheme=readSavedSchemes().find(s=>s.id===id);
    if(!scheme)throw Error('未找到该已保存方案');
    const curP=readStoredPrefs();
    writeJsonAtomic(prefsFile,{
      ...curP,
      sidebarVeil:scheme.sidebarVeil,
      sidebarOpacity:scheme.sidebarOpacity,
      sidebarWidth:scheme.sidebarWidth,
      sidebarBlur:scheme.sidebarBlur,
      sidebarMode:scheme.sidebarMode,
    });
    const meta=loadStudioMeta();
    const fixMissingChatBlur=(th:AntigravityTheme):AntigravityTheme=>{
      const cloned=JSON.parse(JSON.stringify(th)) as AntigravityTheme;
      const cSrc=cloned.wallpapers?.chat?.src;
      const hSrc=cloned.wallpapers?.home?.src;
      if(cSrc && cSrc.includes('wp-chatblur-') && !verifyExistingAsset(cSrc).ok && hSrc && verifyExistingAsset(hSrc).ok){
        cloned.wallpapers!.chat={...cloned.wallpapers!.chat!,src:hSrc};
      }
      return cloned;
    };
    const saved=saveStudioAndThemes({
      themeLabel:meta.themeLabel,
      syncGlobal:scheme.syncGlobal,
      darkEnabled:true,
      lightEnabled:true,
      darkTheme:fixMissingChatBlur(scheme.darkTheme),
      lightTheme:fixMissingChatBlur(scheme.lightTheme),
      updatedAt:new Date().toISOString(),
    },true);
    result={...getFullStatePayload(),appliedScheme:scheme.name,warnings:saved.warnings};
  } else if(action==='deleteScheme'){
    if(!id)throw Error('缺少方案 ID');
    const next=readSavedSchemes().filter(s=>s.id!==id);
    writeJsonAtomic(schemesFile,next);
    result={savedSchemes:next};
  } else if(action==='saveSceneSlot'){
    if(!id)throw Error('缺少场景槽位 ID');
    const slots=readSceneSlots();
    const idx=slots.findIndex(s=>s.id===id);
    if(idx===-1)throw Error('无效的场景槽位');
    const meta=loadStudioMeta();
    const p=readStoredPrefs();
    const homeSrc=meta.darkTheme.wallpapers?.home?.src||meta.lightTheme.wallpapers?.home?.src||'';
    const matchedPreset=CURATED_PRESETS.find(pr=>pr.src===homeSrc);
    const sbAlphaHex=extractAlphaSuffix(meta.darkTheme.seeds.sidebar);
    const cdAlphaHex=extractAlphaSuffix(meta.darkTheme.seeds.card);
    slots[idx]={
      id:slots[idx].id,
      name:(title?.trim()||slots[idx].name).slice(0,16),
      presetId:matchedPreset?.id,
      src:homeSrc,
      homeOp:meta.darkTheme.wallpapers?.home?.opacity??0.92,
      chatOp:meta.darkTheme.wallpapers?.chat?.opacity??0.22,
      sbVeil:p.sidebarVeil?(p.sidebarOpacity??24):0,
      sbBlur:p.sidebarBlur??14,
      sbAlpha:sbAlphaHex?Math.round((parseInt(sbAlphaHex,16)/255)*100)/100:1,
      cardAlpha:cdAlphaHex?Math.round((parseInt(cdAlphaHex,16)/255)*100)/100:1,
      colVeil:Boolean(meta.darkTheme.wallpapers?.chatColumn?.src?.includes('wp-colveil-')),
    };
    writeJsonAtomic(sceneSlotsFile,slots);
    result={sceneSlots:slots};
  } else if(action==='applySceneSlot'){
    if(!id)throw Error('缺少场景槽位 ID');
    const slot=readSceneSlots().find(s=>s.id===id);
    if(!slot)throw Error('未找到该场景槽位');
    const meta=loadStudioMeta();
    const preset=CURATED_PRESETS.find(pr=>pr.id===slot.presetId)||CURATED_PRESETS.find(pr=>pr.src===slot.src)||getHeroPreset();
    let dTheme=buildThemeFromPreset(preset,meta.themeLabel,'dark');
    let lTheme=buildThemeFromPreset(preset,meta.themeLabel,'light');
    if(!slot.presetId && slot.src && verifyExistingAsset(slot.src).ok){
      dTheme.wallpapers={home:{src:slot.src,rendering:'auto',opacity:slot.homeOp},chat:{src:slot.src,rendering:'auto',opacity:slot.chatOp}};
      lTheme.wallpapers={home:{src:slot.src,rendering:'auto',opacity:slot.homeOp},chat:{src:slot.src,rendering:'auto',opacity:slot.chatOp}};
    } else {
      if(dTheme.wallpapers?.home)dTheme.wallpapers.home.opacity=slot.homeOp;
      if(dTheme.wallpapers?.chat)dTheme.wallpapers.chat.opacity=slot.chatOp;
      if(lTheme.wallpapers?.home)lTheme.wallpapers.home.opacity=slot.homeOp;
      if(lTheme.wallpapers?.chat)lTheme.wallpapers.chat.opacity=slot.chatOp;
    }
    if(slot.tint && slot.tint!=='natural'){
      const dTinted=applyMoodTintToSeeds(dTheme.seeds,slot.tint,false);
      const lTinted=applyMoodTintToSeeds(lTheme.seeds,slot.tint,true);
      if(dTinted)dTheme.seeds=dTinted;
      if(lTinted)lTheme.seeds=lTinted;
    }
    const sbA=Math.round(Math.max(0,Math.min(1,slot.sbAlpha))*255).toString(16).padStart(2,'0');
    const cdA=Math.round(Math.max(0,Math.min(1,slot.cardAlpha))*255).toString(16).padStart(2,'0');
    for(const th of [dTheme,lTheme]){
      th.seeds.sidebar=applyAlphaToHex(th.seeds.sidebar||th.seeds.background,sbA);
      th.seeds.sidebarStrong=th.seeds.sidebar;
      th.seeds.card=applyAlphaToHex(th.seeds.card||th.seeds.background,cdA);
      th.seeds.cardStrong=th.seeds.card;
    }
    if(slot.colVeil){
      const veils=writeReadingVeilFiles(dTheme.seeds.background,lTheme.seeds.background,meta.syncGlobal);
      dTheme.wallpapers={...dTheme.wallpapers,chatColumn:{src:veils.darkSrc,rendering:'auto',opacity:0.92}};
      lTheme.wallpapers={...lTheme.wallpapers,chatColumn:{src:veils.lightSrc,rendering:'auto',opacity:0.92}};
    } else {
      clearReadingVeilFiles();
    }
    const curP=readStoredPrefs();
    writeJsonAtomic(prefsFile,{...curP,sidebarVeil:slot.sbVeil>0,sidebarOpacity:slot.sbVeil,sidebarBlur:slot.sbBlur});
    meta.darkTheme=dTheme;
    meta.lightTheme=meta.syncGlobal?cloneThemeToMode(dTheme,'light',meta.themeLabel):lTheme;
    const saved=saveStudioAndThemes(meta,true);
    result={...getFullStatePayload(),appliedSlot:slot.name,warnings:saved.warnings};
  } else if(action==='setDesktopWallpaper'){
    let targetPath='';
    if(base64){
      const buf=Buffer.from(base64,'base64');
      if(buf.length<16||buf.length>MAX_RASTER_BYTES||!(buf[0]===0x89&&buf[1]===0x50))throw Error('无效的桌面壁纸图像数据');
      targetPath=path.join(DATA_DIR,'desktop-wallpaper.png');
      fs.writeFileSync(targetPath,buf);
    } else {
      const activeSrc=getActiveWallpaperSrc();
      const resolved=activeSrc?resolveContainedAssetPath(activeSrc):null;
      if(!resolved||!fs.existsSync(resolved.absPath))throw Error('当前未启用有效壁纸');
      targetPath=resolved.ext==='.svg'&&fs.existsSync(sidebarCachePng)?sidebarCachePng:resolved.absPath;
    }
    setWindowsDesktopWallpaper(targetPath);
    result={desktopSynced:true};
  } else if(action==='bingFeed'){
    bingItems=await fetchBingFeed(DATA_DIR,Boolean(force));
    result={items:bingItems.map(({id,date,title,story})=>({id,date,title,story}))};
  } else if(action==='bingThumb'){
    if(!bingItems.length)bingItems=await fetchBingFeed(DATA_DIR,false);
    const it=bingItems.find(x=>x.id===id);
    if(!it)throw Error('未找到必应美图条目');
    result={dataUri:await getBingThumbDataUri(DATA_DIR,it)};
  } else if(action==='bingApply'){
    if(!bingItems.length)bingItems=await fetchBingFeed(DATA_DIR,false);
    const it=bingItems.find(x=>x.id===id);
    if(!it)throw Error('未找到必应美图条目');
    const dl=await downloadBingWallpaper(it);
    const asset=saveCustomAssetBytes(`必应·${it.title}`,dl.ext,dl.buf);
    result={asset,library:loadLibrary()};
  } else if(action==='bingDaily'){
    const cur=readStoredPrefs();
    writeJsonAtomic(prefsFile,{...cur,bingDaily:!!enabled});
    result=preferences();
  } else if(action==='importUrl'){
    if(!url?.trim())throw Error('请输入有效的 HTTPS 图片链接');
    const dl=await downloadRemoteImage(url.trim());
    const asset=saveCustomAssetBytes(title?.trim()||dl.title,dl.ext,dl.buf);
    result={asset,library:loadLibrary()};
  } else if(action==='scanFolder'){
    const targetDir=(folderPath||readStoredPrefs().localFolder||'').trim();
    if(!targetDir)throw Error('请输入本地壁纸文件夹路径');
    folderItems=scanLocalFolder(targetDir);
    writeJsonAtomic(prefsFile,{...readStoredPrefs(),localFolder:path.resolve(targetDir.replace(/^["']|["']$/g,''))});
    result={folder:path.resolve(targetDir.replace(/^["']|["']$/g,'')),items:folderItems.map(({id,title,ext,sizeBytes})=>({id,title,ext,sizeBytes}))};
  } else if(action==='folderThumb'){
    const it=folderItems.find(x=>x.id===id);
    if(!it||!fs.existsSync(it.filePath))throw Error('请重新扫描文件夹');
    const bytes=fs.readFileSync(it.filePath);
    result={dataUri:`data:${ALLOWED_EXTENSIONS[it.ext]||'image/jpeg'};base64,${bytes.toString('base64')}`};
  } else if(action==='folderImport'){
    const it=folderItems.find(x=>x.id===id);
    if(!it||!fs.existsSync(it.filePath))throw Error('请重新扫描文件夹');
    const bytes=fs.readFileSync(it.filePath);
    const asset=saveCustomAssetBytes(it.title,it.ext,bytes);
    result={asset,library:loadLibrary()};
  } else if(action==='saveChatBlur'){
    if(!base64)throw Error('缺少柔焦图像数据');
    const buf=Buffer.from(base64,'base64');
    const val=validateImageBytes('.webp',buf);
    if(!val.ok)throw Error(val.error||'无效的柔焦图');
    // Remove stale chatblur companions first
    for(const f of fs.readdirSync(ASSETS_DIR)){
      if(f.startsWith('wp-chatblur-'))fs.rmSync(path.join(ASSETS_DIR,f),{force:true});
    }
    const filename=`wp-chatblur-${Date.now()}.webp`;
    fs.writeFileSync(path.join(ASSETS_DIR,filename),buf);
    const relSrc=`assets/${filename}`;
    const meta=loadStudioMeta();
    const chatOp=meta.darkTheme.wallpapers?.chat?.opacity??0.22;
    meta.darkTheme={...meta.darkTheme,wallpapers:{...meta.darkTheme.wallpapers,chat:{src:relSrc,rendering:'auto',opacity:chatOp}}};
    if(!meta.syncGlobal){
      const lOp=meta.lightTheme.wallpapers?.chat?.opacity??0.22;
      meta.lightTheme={...meta.lightTheme,wallpapers:{...meta.lightTheme.wallpapers,chat:{src:relSrc,rendering:'auto',opacity:lOp}}};
    }
    const saved=saveStudioAndThemes(meta,false);
    result={...getFullStatePayload(),warnings:saved.warnings};
  } else if(action==='clearChatBlur'){
    const meta=loadStudioMeta();
    const hSrc=meta.darkTheme.wallpapers?.home?.src;
    if(hSrc && meta.darkTheme.wallpapers?.chat){
      meta.darkTheme={...meta.darkTheme,wallpapers:{...meta.darkTheme.wallpapers,chat:{...meta.darkTheme.wallpapers.chat,src:hSrc}}};
    }
    const lhSrc=meta.lightTheme.wallpapers?.home?.src;
    if(!meta.syncGlobal && lhSrc && meta.lightTheme.wallpapers?.chat){
      meta.lightTheme={...meta.lightTheme,wallpapers:{...meta.lightTheme.wallpapers,chat:{...meta.lightTheme.wallpapers.chat,src:lhSrc}}};
    }
    const saved=saveStudioAndThemes(meta,false);
    for(const f of fs.readdirSync(ASSETS_DIR)){
      if(f.startsWith('wp-chatblur-'))fs.rmSync(path.join(ASSETS_DIR,f),{force:true});
    }
    result={...getFullStatePayload(),warnings:saved.warnings};
  } else if(action==='favorite'){
    if(!id)throw Error('缺少收藏目标');
    const cur=readFavorites();
    const next=cur.includes(id)?cur.filter(x=>x!==id):[id,...cur];
    writeJsonAtomic(favFile,next);
    result={favorites:next};
  } else if(action==='sidebar'){
    const cur=readStoredPrefs();
    const next:StoredPrefs={
      ...cur,
      ...(enabled!==undefined?{sidebarVeil:!!enabled}:{}),
      ...(opacity!==undefined?{sidebarOpacity:Math.max(0,Math.min(60,Math.round(opacity)))}:{}),
      ...(width!==undefined?{sidebarWidth:Math.max(160,Math.min(440,Math.round(width)))}:{}),
      ...(blur!==undefined?{sidebarBlur:Math.max(0,Math.min(28,Math.round(blur)))}:{}),
      ...(mode!==undefined?{sidebarMode:mode}:{}),
      ...(blendStyle!==undefined?{blendStyle}:{}),
    };
    if(opacity!==undefined && opacity===0)next.sidebarVeil=false;
    writeJsonAtomic(prefsFile,next);
    syncSidebarOverlay();
    result=preferences();
  } else if(action==='sidebarImage'){
    if(!base64||!src)throw Error('缺少侧栏图像数据');
    const buf=Buffer.from(base64,'base64');
    if(buf.length<16||buf.length>MAX_RASTER_BYTES||!(buf[0]===0x89&&buf[1]===0x50&&buf[2]===0x4e&&buf[3]===0x47)){
      throw Error('无效的 PNG 缓存数据');
    }
    const tmpPng=`${sidebarCachePng}.tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tmpPng,buf);
    fs.renameSync(tmpPng,sidebarCachePng);
    writeJsonAtomic(sidebarCacheMeta,{src,updatedAt:new Date().toISOString()});
    syncSidebarOverlay();
    result={synced:true};
  } else if(action==='shuffle'){
    const cur=readStoredPrefs();
    const prev=getShuffleConfig(cur);
    const nextShuffle:ShuffleConfig={
      ...prev,
      ...(enabled!==undefined?{enabled:!!enabled}:{}),
      ...(intervalMinutes!==undefined?{intervalMinutes}:{}),
      ...(pool!==undefined?{pool}:{}),
      ...(enabled?{lastSwitchedAt:Date.now()}:{}),
    };
    writeJsonAtomic(prefsFile,{...cur,shuffle:nextShuffle});
    result=preferences();
  } else if(action==='shuffleNow'){
    const picked=pickAndApplyShuffle(pool);
    result={...getFullStatePayload(),pickedTitle:picked.title,warnings:picked.warnings};
  } else if(action==='circadian'){
    const cur=readStoredPrefs();
    const prev=getCircadianConfig(cur);
    const nextCirc:CircadianConfig={
      ...prev,
      ...(enabled!==undefined?{enabled:!!enabled}:{}),
      ...(dayPresetId!==undefined?{dayPresetId}:{}),
      ...(nightPresetId!==undefined?{nightPresetId}:{}),
      ...(dayStartHour!==undefined?{dayStartHour}:{}),
      ...(nightStartHour!==undefined?{nightStartHour}:{}),
    };
    delete nextCirc.lastSlot;
    writeJsonAtomic(prefsFile,{...cur,circadian:nextCirc});
    if(nextCirc.enabled)tickAutomation(true);
    result=getFullStatePayload();
  } else if(action==='undo'){
    const prev=undoStack.pop();
    if(!prev)throw Error('没有可撤销的历史记录');
    const saved=saveStudioAndThemes(prev,true,true);
    result={...getFullStatePayload(),warnings:saved.warnings};
  } else if(action==='renameAsset'){
    if(!src||!title?.trim())throw Error('名称不能为空');
    const clean=title.trim().slice(0,40);
    const existing=readJsonSafe<LibraryAsset[]>(LIBRARY_FILE)||[];
    const idx=existing.findIndex(x=>x.src===src && !x.builtin);
    if(idx===-1)throw Error('仅支持重命名自定义或生成的壁纸');
    existing[idx]={...existing[idx],title:clean};
    writeJsonAtomic(LIBRARY_FILE,existing);
    result={library:loadLibrary()};
  } else if(action==='exportSnapshot'){
    const meta=loadStudioMeta();
    const payload={
      schema:'wallpaper-studio-recipe/v2',
      version:STUDIO_VERSION,
      exportedAt:new Date().toISOString(),
      themeLabel:meta.themeLabel,
      syncGlobal:meta.syncGlobal,
      darkTheme:meta.darkTheme,
      lightTheme:meta.lightTheme,
      favorites:readFavorites(),
      filterOrder:normalizeOrder(readJsonSafe<unknown>(orderFile)),
      prefs:readStoredPrefs(),
    };
    result={snapshot:JSON.stringify(payload,null,2)};
  } else if(action==='importSnapshot'){
    if(!snapshot)throw Error('请粘贴有效的配方 JSON');
    const parsed=JSON.parse(snapshot) as Record<string,unknown>;
    if(parsed.schema!=='wallpaper-studio-recipe/v2'||!parsed.darkTheme||!parsed.lightTheme){
      throw Error('配方格式无效（需为 Wallpaper Studio v2 配方）');
    }
    if(Array.isArray(parsed.favorites)){
      writeJsonAtomic(favFile,parsed.favorites.filter((x):x is string=>typeof x==='string').slice(0,200));
    }
    if(Array.isArray(parsed.filterOrder)){
      writeJsonAtomic(orderFile,normalizeOrder(parsed.filterOrder));
    }
    if(parsed.prefs && typeof parsed.prefs==='object'){
      const pr=parsed.prefs as StoredPrefs;
      const cur=readStoredPrefs();
      writeJsonAtomic(prefsFile,{
        ...cur,
        ...(typeof pr.sidebarOpacity==='number'?{sidebarOpacity:Math.max(0,Math.min(60,Math.round(pr.sidebarOpacity)))}:{}),
        ...(typeof pr.sidebarWidth==='number'?{sidebarWidth:Math.max(160,Math.min(440,Math.round(pr.sidebarWidth)))}:{}),
        ...(typeof pr.sidebarBlur==='number'?{sidebarBlur:Math.max(0,Math.min(28,Math.round(pr.sidebarBlur)))}:{}),
        ...(pr.sidebarMode==='home'||pr.sidebarMode==='always'?{sidebarMode:pr.sidebarMode}:{}),
      });
    }
    const saved=saveStudioAndThemes({
      themeLabel:typeof parsed.themeLabel==='string'&&!isReservedLabel(parsed.themeLabel)?parsed.themeLabel:DEFAULT_THEME_LABEL,
      syncGlobal:parsed.syncGlobal!==undefined?Boolean(parsed.syncGlobal):true,
      darkEnabled:true,
      lightEnabled:true,
      darkTheme:parsed.darkTheme as AntigravityTheme,
      lightTheme:parsed.lightTheme as AntigravityTheme,
      updatedAt:new Date().toISOString(),
    },true);
    result={...getFullStatePayload(),warnings:saved.warnings};
  } else if(action==='status')result=preferences();
  else if(action==='stopLive'){fs.rmSync(selectedFile,{force:true});await live(PLUGIN_ROOT,DATA_DIR);result={linked:false}}
  else if(action==='liveOptions'){
   if(!preferences().linked)throw Error('请先启动实时联动');
   fs.writeFileSync(path.join(DATA_DIR,'live-window'),(alpha||60)+','+(reading??18));
  }
  else if(action==='style'){
    if(!id||!/^([0-9]|1[01])$/.test(id))throw Error('请选择光效');
    writeJsonAtomic(path.join(DATA_DIR,'light-style.json'),Number(id));result=preferences();
  }else if(action==='engine'){
    items=engine();
    result={items:items.map(({id,title,type,label,ext,video})=>({id,title,type,label,ext,video:!!video}))};
  }else if(action==='check')result=await latest();
  else if(action==='update')await upgrade(PLUGIN_ROOT,id||'');
  else if(action==='auto'){writeJsonAtomic(prefsFile,{...readStoredPrefs(),autoCheck:!!enabled});result=preferences()}
  else if(action==='home'){home(PLUGIN_ROOT,DATA_DIR,!!enabled);result=preferences()}
  else {
    const item=items.find(x=>x.id===id);
    if(!item)throw Error('请刷新引擎列表');
    if(action==='live'){
      if(restoring)throw Error('正在恢复上一场景，请稍后重试');
      await live(PLUGIN_ROOT,DATA_DIR,item.file,alpha,reading);
      writeJsonAtomic(selectedFile,{id:item.id});result={linked:true};
    }else if(action==='desktop'||action==='nativePreview')openEngine(item.file,action==='nativePreview');
    else {
      const st=fs.lstatSync(item.preview);
      if(!st.isFile()||st.size>MAX_RASTER_BYTES)throw Error('封面不可用');
      const bytes=fs.readFileSync(item.preview);
      if(action==='preview')result={dataUri:'data:'+(PREVIEW_EXTENSIONS[item.ext]||'image/png')+';base64,'+bytes.toString('base64')};
      else {
        const transcode=action==='clip'||action==='still'||action==='pan'||item.ext==='.gif';
        const media=transcode ? await convert(DATA_DIR,item.video||item.preview,action!=='still',action==='pan') : bytes;
        const asset=saveCustomAssetBytes(item.title,transcode?'.webp':item.ext,media);
        result={asset,library:loadLibrary()};
      }
    }
  }
  return {content:[{type:'text' as const,text:'ok'}],structuredContent:result};
 }catch(e){return {isError:true,content:[{type:'text' as const,text:e instanceof Error?e.message:'操作失败'}]}}
});

async function main() {
  ensureDirectories();
  fs.rmSync(path.join(DATA_DIR,'live-window.ready'),{force:true});
  const prefs = preferences();
  if(prefs.homeLight)home(PLUGIN_ROOT,DATA_DIR,true);
  const meta = loadStudioMeta();
  if(prefs.sidebarVeil)syncSidebarOverlay(meta);
  loadLibrary();
  tickAutomation(false);
  const autoTimer = setInterval(() => tickAutomation(false), 60_000);
  autoTimer.unref();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  const selected=readJsonSafe<{id:string}>(selectedFile);
  if(selected?.id&&process.platform==='win32'){
    try{
      const item=engine().find(e=>e.id===selected.id);
      if(item){
        restoring=true;
        const {alpha,reading}=preferences();
        await live(PLUGIN_ROOT,DATA_DIR,item.file,alpha,reading);
      }
    }catch{console.error('Start Wallpaper Engine and select a scene to reconnect')}
    finally{restoring=false}
  }
}

main().catch((err) => {
  console.error('[wallpaper-studio] fatal error:', err);
  process.exit(1);
});
