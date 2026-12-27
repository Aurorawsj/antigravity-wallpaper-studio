import fs from 'node:fs';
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

const APP_URI = 'ui://wallpaper-studio/app.html';
const APP_MIME_TYPE = 'text/html;profile=mcp-app';
const MAX_RASTER_BYTES = 4 * 1024 * 1024; // 4 MiB
const MAX_SVG_BYTES = 512 * 1024; // 512 KiB

const ALLOWED_EXTENSIONS: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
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
  darkEnabled: boolean;
  lightEnabled: boolean;
  darkTheme: AntigravityTheme;
  lightTheme: AntigravityTheme;
  updatedAt: string;
}

interface UploadSession {
  id: string;
  filename: string;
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

function getDefaultDarkTheme(label = DEFAULT_THEME_LABEL): AntigravityTheme {
  const preset = CURATED_PRESETS.find((p) => p.mode === 'dark') || CURATED_PRESETS[0];
  return buildThemeFromPreset(preset, label);
}

function getDefaultLightTheme(label = DEFAULT_THEME_LABEL): AntigravityTheme {
  const preset = CURATED_PRESETS.find((p) => p.mode === 'light') || CURATED_PRESETS[CURATED_PRESETS.length - 1];
  return buildThemeFromPreset(preset, label);
}

function stripJsoncComments(raw: string): string {
  // Remove // and /* */ comments outside strings + trailing commas
  let out = '';
  let inStr = false;
  let escaped = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (inStr) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inStr = false;
      }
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
  if (!ALLOWED_EXTENSIONS[ext]) {
    return null;
  }
  return { absPath, normalizedRel: relCheck.replace(/\\/g, '/'), ext };
}

function verifyExistingAsset(relSrc: string): { ok: boolean; error?: string; absPath?: string; mimeType?: string; sizeBytes?: number } {
  const resolved = resolveContainedAssetPath(relSrc);
  if (!resolved) {
    return { ok: false, error: `无效的壁纸路径：${relSrc}` };
  }
  if (!fs.existsSync(resolved.absPath)) {
    return { ok: false, error: `壁纸文件不存在：${relSrc}` };
  }
  const stat = fs.lstatSync(resolved.absPath);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    return { ok: false, error: `壁纸必须是插件目录内的普通文件（不支持符号链接）：${relSrc}` };
  }
  const limit = resolved.ext === '.svg' ? MAX_SVG_BYTES : MAX_RASTER_BYTES;
  if (stat.size > limit) {
    return { ok: false, error: `文件体积超出限制（最大 ${Math.round(limit / 1024)} KiB）：${relSrc}` };
  }
  return {
    ok: true,
    absPath: resolved.absPath,
    mimeType: ALLOWED_EXTENSIONS[resolved.ext],
    sizeBytes: stat.size,
  };
}

function validateImageBytes(ext: string, buf: Buffer): { ok: boolean; error?: string; animated?: boolean } {
  if (!ALLOWED_EXTENSIONS[ext]) {
    return { ok: false, error: `不支持的图片格式 ${ext}，请使用 .png / .jpg / .jpeg / .webp / .svg` };
  }
  if (ext === '.svg') {
    if (buf.length === 0 || buf.length > MAX_SVG_BYTES) {
      return { ok: false, error: `SVG 文件大小须在 1 B ~ 512 KiB 之间（当前 ${(buf.length / 1024).toFixed(1)} KiB）` };
    }
    const text = buf.toString('utf-8');
    if (text.includes('\u0000')) {
      return { ok: false, error: 'SVG 必须是合法的 UTF-8 文本文件' };
    }
    if (!/<svg[\s>]/i.test(text) || !/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(text)) {
      return { ok: false, error: 'SVG 必须包含根元素 <svg xmlns="http://www.w3.org/2000/svg">' };
    }
    if (/<!DOCTYPE[\s\S]*?\[/i.test(text)) {
      return { ok: false, error: '出于安全限制，SVG 不能包含 DTD 内部子集 (<!DOCTYPE ... [...]>)' };
    }
    if (/<script[\s>]/i.test(text)) {
      return { ok: false, error: 'SVG 中不支持 <script> 脚本标签，动画请使用纯 CSS @keyframes' };
    }
    const animated = /@keyframes|<animate/i.test(text);
    return { ok: true, animated };
  }

  if (buf.length === 0 || buf.length > MAX_RASTER_BYTES) {
    return {
      ok: false,
      error: `位图文件大小须不超过 4 MiB（当前 ${(buf.length / (1024 * 1024)).toFixed(2)} MiB）。请直接拖入上传区，界面会自动压缩优化为 WebP。`,
    };
  }

  if (ext === '.png') {
    const isPng = buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    if (!isPng) return { ok: false, error: '文件内容不是有效的 PNG 图片' };
    return { ok: true, animated: false };
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    const isJpg = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    if (!isJpg) return { ok: false, error: '文件内容不是有效的 JPEG 图片' };
    return { ok: true, animated: false };
  }
  if (ext === '.webp') {
    const isWebp =
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP';
    if (!isWebp) return { ok: false, error: '文件内容不是有效的 WebP 图片' };
    const animated = buf.includes(Buffer.from('ANIM', 'ascii'));
    return { ok: true, animated };
  }
  return { ok: false, error: '不支持的文件格式' };
}

function sanitizeTheme(raw: AntigravityTheme, mode: ThemeMode, label: string): { theme: AntigravityTheme; warnings: string[] } {
  const warnings: string[] = [];
  const fallback = mode === 'dark' ? getDefaultDarkTheme(label) : getDefaultLightTheme(label);
  const seeds: ThemeSeeds = { ...fallback.seeds };

  for (const key of CORE_SEED_KEYS) {
    const val = raw.seeds?.[key];
    if (isOpaqueHex(val)) {
      seeds[key] = val.trim();
    } else if (val !== undefined) {
      warnings.push(`核心色 ${key} 需要不透明十六进制色值 (#rrggbb)，已回退默认值`);
    }
  }
  for (const key of EXTRA_SEED_KEYS) {
    const val = raw.seeds?.[key];
    if (val === undefined || val === '') {
      delete seeds[key];
    } else if (isHexWithOptionalAlpha(val)) {
      seeds[key] = val.trim();
    } else {
      warnings.push(`扩展色 ${key} 格式无效，已忽略`);
    }
  }

  const syntaxBase = mode === 'dark' ? DARK_SYNTAX_BASE : LIGHT_SYNTAX_BASE;
  const syntax: ThemeSyntax = { ...syntaxBase };
  if (raw.syntax) {
    for (const key of SYNTAX_KEYS) {
      const val = raw.syntax[key];
      if (isHexWithOptionalAlpha(val)) {
        syntax[key] = val.trim();
      }
    }
  }

  const wallpapers: ThemeWallpapers = {};
  const surfaces = ['home', 'chat', 'chatColumn'] as const;
  for (const surface of surfaces) {
    const cfg = raw.wallpapers?.[surface];
    if (!cfg || !cfg.src) continue;
    const check = verifyExistingAsset(cfg.src);
    if (!check.ok) {
      warnings.push(`${surface} 壁纸无效（${check.error}），已跳过`);
      continue;
    }
    const opacityRaw = typeof cfg.opacity === 'number' ? cfg.opacity : 1;
    if (opacityRaw <= 0) {
      continue;
    }
    const opacity = Math.min(1, Math.max(0.02, Math.round(opacityRaw * 100) / 100));
    const rendering = cfg.rendering === 'pixelated' ? 'pixelated' : 'auto';
    const entry: WallpaperSurfaceConfig = {
      src: cfg.src.replace(/\\/g, '/'),
      rendering,
      opacity,
    };
    wallpapers[surface] = entry;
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

  const darkTheme = diskDark
    ? sanitizeTheme(diskDark, 'dark', label).theme
    : saved?.darkTheme
      ? sanitizeTheme(saved.darkTheme, 'dark', label).theme
      : getDefaultDarkTheme(label);

  const lightTheme = diskLight
    ? sanitizeTheme(diskLight, 'light', label).theme
    : saved?.lightTheme
      ? sanitizeTheme(saved.lightTheme, 'light', label).theme
      : getDefaultLightTheme(label);

  const darkEnabled = diskDark ? true : saved ? Boolean(saved.darkEnabled) : true;
  const lightEnabled = diskLight ? true : saved ? Boolean(saved.lightEnabled) : true;

  // Bootstrap theme files on very first run if neither exists
  if (!diskDark && !diskLight) {
    writeJsonAtomic(DARK_THEME_FILE, darkTheme);
    writeJsonAtomic(LIGHT_THEME_FILE, lightTheme);
  }

  const meta: StudioMeta = {
    themeLabel: label,
    darkEnabled: darkEnabled || !lightEnabled,
    lightEnabled,
    darkTheme,
    lightTheme,
    updatedAt: saved?.updatedAt || new Date().toISOString(),
  };
  writeJsonAtomic(STUDIO_META_FILE, meta);
  return meta;
}

function saveStudioAndThemes(next: StudioMeta): { meta: StudioMeta; warnings: string[]; writtenFiles: string[] } {
  ensureDirectories();
  const label = next.themeLabel.trim();
  if (!label) {
    throw new Error('主题名称不能为空');
  }
  if (isReservedLabel(label)) {
    throw new Error(`"${label}" 是 Antigravity 保留的内置主题名称，请换一个自定义名称（例如 "Wallpaper Studio" 或 "我的壁纸"）`);
  }
  if (!next.darkEnabled && !next.lightEnabled) {
    throw new Error('深色模式和浅色模式至少需要启用一个');
  }

  const darkSanitized = sanitizeTheme(next.darkTheme, 'dark', label);
  const lightSanitized = sanitizeTheme(next.lightTheme, 'light', label);
  const warnings = [...darkSanitized.warnings, ...lightSanitized.warnings];
  const writtenFiles: string[] = [];

  if (next.darkEnabled) {
    writeJsonAtomic(DARK_THEME_FILE, darkSanitized.theme);
    writtenFiles.push(DARK_THEME_FILE);
  } else if (fs.existsSync(DARK_THEME_FILE)) {
    fs.unlinkSync(DARK_THEME_FILE);
  }

  if (next.lightEnabled) {
    writeJsonAtomic(LIGHT_THEME_FILE, lightSanitized.theme);
    writtenFiles.push(LIGHT_THEME_FILE);
  } else if (fs.existsSync(LIGHT_THEME_FILE)) {
    fs.unlinkSync(LIGHT_THEME_FILE);
  }

  const meta: StudioMeta = {
    themeLabel: label,
    darkEnabled: next.darkEnabled,
    lightEnabled: next.lightEnabled,
    darkTheme: darkSanitized.theme,
    lightTheme: lightSanitized.theme,
    updatedAt: new Date().toISOString(),
  };
  writeJsonAtomic(STUDIO_META_FILE, meta);
  return { meta, warnings, writtenFiles };
}

function loadLibrary(): LibraryAsset[] {
  ensureDirectories();
  const storedCustom = readJsonSafe<LibraryAsset[]>(LIBRARY_FILE) || [];
  const customBySrc = new Map<string, LibraryAsset>();
  for (const item of storedCustom) {
    if (!item.builtin && item.src) {
      customBySrc.set(item.src.replace(/\\/g, '/'), item);
    }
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
      mimeType: check.mimeType || 'image/svg+xml',
      sizeBytes: check.sizeBytes || 0,
      builtin: true,
      animated: preset.animated,
      recommendedMode: preset.mode,
      presetId: preset.id,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  }

  // Scan assets/ for any custom user wallpaper files (ignore logo.svg and builtin presets)
  const files = fs.readdirSync(ASSETS_DIR, { withFileTypes: true });
  const liveCustom: LibraryAsset[] = [];
  for (const dirent of files) {
    if (!dirent.isFile()) continue;
    const name = dirent.name;
    if (name === 'logo.svg') continue;
    const ext = path.extname(name).toLowerCase();
    if (!ALLOWED_EXTENSIONS[ext]) continue;
    const relSrc = `assets/${name}`;
    if (builtinSrcSet.has(relSrc)) continue;
    const check = verifyExistingAsset(relSrc);
    if (!check.ok) continue;
    const existing = customBySrc.get(relSrc);
    const stat = fs.statSync(path.join(ASSETS_DIR, name));
    const item: LibraryAsset = existing
      ? { ...existing, sizeBytes: check.sizeBytes || stat.size, mimeType: check.mimeType || existing.mimeType }
      : {
          id: `user-${crypto.createHash('sha1').update(relSrc).digest('hex').slice(0, 10)}`,
          title: path.basename(name, ext).replace(/^wp-\d+-/, ''),
          src: relSrc,
          mimeType: check.mimeType || 'image/webp',
          sizeBytes: check.sizeBytes || stat.size,
          builtin: false,
          createdAt: stat.mtime.toISOString(),
        };
    liveCustom.push(item);
  }

  liveCustom.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  writeJsonAtomic(LIBRARY_FILE, liveCustom);

  return [...liveCustom, ...assets];
}

function saveCustomAssetBytes(title: string, ext: string, buf: Buffer): LibraryAsset {
  ensureDirectories();
  const normalizedExt = ext.startsWith('.') ? ext.toLowerCase() : `.${ext.toLowerCase()}`;
  const validation = validateImageBytes(normalizedExt, buf);
  if (!validation.ok) {
    throw new Error(validation.error || '图片校验失败');
  }

  const safeSlug = title
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'wallpaper';

  const id = `user-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const filename = `wp-${Date.now()}-${crypto.randomBytes(3).toString('hex')}${normalizedExt}`;
  const absPath = path.join(ASSETS_DIR, filename);
  fs.writeFileSync(absPath, buf);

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
    pluginDirName: PLUGIN_DIR_NAME,
    pluginRoot: PLUGIN_ROOT,
    themeLabel: meta.themeLabel,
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
    return `<!doctype html><html><body style="font-family:system-ui;padding:24px;"><h2>Wallpaper Studio UI 尚未构建</h2><p>缺少文件：${htmlPath}</p></body></html>`;
  }
  return fs.readFileSync(htmlPath, 'utf-8');
}

// ============================================================================
// MCP Server setup
// ============================================================================
const server = new McpServer({
  name: 'wallpaper-studio',
  version: '1.0.0',
});

// 1. UI Resource
server.registerResource(
  'Wallpaper Studio UI',
  APP_URI,
  {
    description: 'Antigravity 壁纸工坊交互式配置界面（推荐预设、上传自定义图片、透明度与配色定制、实时预览）',
    mimeType: APP_MIME_TYPE,
    _meta: {
      ui: {
        prefersBorder: false,
      },
    },
  },
  async () => ({
    contents: [
      {
        uri: APP_URI,
        mimeType: APP_MIME_TYPE,
        text: readAppHtml(),
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  }),
);

// 2. Main entrypoint tool (model + app + sidebar global + aux_pane)
server.registerTool(
  'open_wallpaper_studio',
  {
    title: '壁纸工坊',
    description:
      '打开 Antigravity 壁纸工坊交互界面：一键选用推荐壁纸、上传或导入本地自定义图片、分别设置首页(Home)/对话页(Chat)/阅读栏(chatColumn)壁纸与透明度，以及自定义深色与浅色配对主题。',
    inputSchema: {
      initialTab: z.enum(['gallery', 'customize', 'upload']).optional().describe('打开时默认定位的标签页'),
      mode: z.enum(['dark', 'light']).optional().describe('打开时默认编辑的主题模式'),
    },
    _meta: {
      ui: {
        resourceUri: APP_URI,
      },
      'ui/resourceUri': APP_URI,
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: '壁纸工坊', hideFloatingComposer: true },
          { type: 'global', title: '壁纸工坊' },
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
          text:
            `已打开壁纸工坊（当前主题名称：${state.themeLabel}，` +
            `深色：${state.darkEnabled ? '已启用' : '已关闭'}，` +
            `浅色：${state.lightEnabled ? '已启用' : '已关闭'}，` +
            `素材库共 ${state.library.length} 张壁纸）。` +
            `修改保存后，在 Themes 卡片中点击 Apply 即可生效。`,
        },
      ],
      structuredContent: {
        ...state,
        initialTab: args?.initialTab || 'gallery',
        initialMode: args?.mode || 'dark',
      },
    };
  },
);

// 3. App-only tool: fetch fresh state
server.registerTool(
  'app_get_state',
  {
    title: 'Get Wallpaper Studio State',
    description: '获取壁纸工坊当前配置、主题和素材库元数据',
    _meta: { ui: { visibility: ['app'] } },
  },
  async () => {
    const state = getFullStatePayload();
    return {
      content: [{ type: 'text', text: 'ok' }],
      structuredContent: state,
    };
  },
);

// 4. App-only tool: load asset preview as data URI
server.registerTool(
  'app_get_asset',
  {
    title: 'Get Wallpaper Asset Data URI',
    description: '读取插件目录内壁纸文件的 data URI 用于界面预览',
    inputSchema: {
      src: z.string().min(1),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ src }) => {
    const check = verifyExistingAsset(src);
    if (!check.ok || !check.absPath || !check.mimeType) {
      return {
        isError: true,
        content: [{ type: 'text', text: check.error || '无法读取素材' }],
      };
    }
    const buf = fs.readFileSync(check.absPath);
    const dataUri = `data:${check.mimeType};base64,${buf.toString('base64')}`;
    return {
      content: [{ type: 'text', text: 'ok' }],
      structuredContent: {
        src,
        mimeType: check.mimeType,
        sizeBytes: buf.length,
        dataUri,
      },
    };
  },
);

// 5. App-only tool: direct upload for small/medium images (<= 700 KiB base64)
server.registerTool(
  'app_upload_direct',
  {
    title: 'Upload Wallpaper Image',
    description: '直接上传自定义壁纸图片到插件 assets 目录',
    inputSchema: {
      title: z.string().min(1).max(80),
      ext: z.enum(['.png', '.jpg', '.jpeg', '.webp', '.svg']),
      base64: z.string().min(1),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ title, ext, base64 }) => {
    try {
      const buf = Buffer.from(base64, 'base64');
      const asset = saveCustomAssetBytes(title, ext, buf);
      return {
        content: [{ type: 'text', text: `已上传壁纸 ${asset.title}` }],
        structuredContent: { asset, library: loadLibrary() },
      };
    } catch (err) {
      return {
        isError: true,
        content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
      };
    }
  },
);

// 6. App-only chunked upload tools (for large files up to 4 MiB)
server.registerTool(
  'app_upload_start',
  {
    title: 'Start Chunked Upload',
    description: '开始分片上传大尺寸壁纸',
    inputSchema: {
      title: z.string().min(1).max(80),
      ext: z.enum(['.png', '.jpg', '.jpeg', '.webp', '.svg']),
      totalChunks: z.number().int().min(1).max(64),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ title, ext, totalChunks }) => {
    // Cleanup stale sessions older than 10 min
    const now = Date.now();
    for (const [key, sess] of uploadSessions.entries()) {
      if (now - sess.createdAt > 10 * 60 * 1000) uploadSessions.delete(key);
    }
    const id = crypto.randomBytes(8).toString('hex');
    uploadSessions.set(id, {
      id,
      filename: `${title}${ext}`,
      title,
      ext,
      totalChunks,
      chunks: new Map(),
      createdAt: now,
    });
    return {
      content: [{ type: 'text', text: 'ok' }],
      structuredContent: { uploadId: id },
    };
  },
);

server.registerTool(
  'app_upload_chunk',
  {
    title: 'Upload Chunk',
    description: '上传壁纸文件分片',
    inputSchema: {
      uploadId: z.string().min(1),
      index: z.number().int().min(0),
      chunkBase64: z.string().min(1),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ uploadId, index, chunkBase64 }) => {
    const sess = uploadSessions.get(uploadId);
    if (!sess) {
      return { isError: true, content: [{ type: 'text', text: '上传会话已过期，请重试' }] };
    }
    sess.chunks.set(index, chunkBase64);
    return {
      content: [{ type: 'text', text: 'ok' }],
      structuredContent: { received: sess.chunks.size, total: sess.totalChunks },
    };
  },
);

server.registerTool(
  'app_upload_finish',
  {
    title: 'Finish Chunked Upload',
    description: '合并分片并保存自定义壁纸',
    inputSchema: {
      uploadId: z.string().min(1),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ uploadId }) => {
    const sess = uploadSessions.get(uploadId);
    if (!sess) {
      return { isError: true, content: [{ type: 'text', text: '上传会话不存在或已过期' }] };
    }
    try {
      const ordered: string[] = [];
      for (let i = 0; i < sess.totalChunks; i++) {
        const part = sess.chunks.get(i);
        if (part === undefined) {
          throw new Error(`缺少第 ${i + 1} 个分片，请重新上传`);
        }
        ordered.push(part);
      }
      const buf = Buffer.from(ordered.join(''), 'base64');
      uploadSessions.delete(uploadId);
      const asset = saveCustomAssetBytes(sess.title, sess.ext, buf);
      return {
        content: [{ type: 'text', text: `已保存壁纸 ${asset.title}` }],
        structuredContent: { asset, library: loadLibrary() },
      };
    } catch (err) {
      uploadSessions.delete(uploadId);
      return {
        isError: true,
        content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
      };
    }
  },
);

// 7. App-only tool: import local file directly from user's filesystem
server.registerTool(
  'app_import_local_file',
  {
    title: 'Import Local Wallpaper Path',
    description: '从本机文件路径导入壁纸到插件 assets 目录',
    inputSchema: {
      filePath: z.string().min(1),
      title: z.string().max(80).optional(),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ filePath, title }) => {
    try {
      const cleaned = filePath.trim().replace(/^["']|["']$/g, '');
      const abs = path.resolve(cleaned);
      if (!fs.existsSync(abs)) {
        throw new Error(`找不到文件：${abs}`);
      }
      const stat = fs.statSync(abs);
      if (!stat.isFile()) {
        throw new Error(`路径不是有效文件：${abs}`);
      }
      const ext = path.extname(abs).toLowerCase();
      if (!ALLOWED_EXTENSIONS[ext]) {
        throw new Error(`不支持的格式 "${ext || '未知'}"，请使用 .png / .jpg / .jpeg / .webp / .svg`);
      }
      const buf = fs.readFileSync(abs);
      const assetTitle = (title && title.trim()) || path.basename(abs, ext);
      const asset = saveCustomAssetBytes(assetTitle, ext, buf);
      return {
        content: [{ type: 'text', text: `已导入本地壁纸 ${asset.title}` }],
        structuredContent: { asset, library: loadLibrary() },
      };
    } catch (err) {
      return {
        isError: true,
        content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
      };
    }
  },
);

// 8. App-only tool: delete custom asset
server.registerTool(
  'app_delete_asset',
  {
    title: 'Delete Custom Wallpaper Asset',
    description: '删除自定义上传的壁纸素材',
    inputSchema: {
      src: z.string().min(1),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ src }) => {
    try {
      if (CURATED_PRESETS.some((p) => p.src === src)) {
        throw new Error('内置推荐壁纸不支持删除');
      }
      const resolved = resolveContainedAssetPath(src);
      if (!resolved || path.dirname(resolved.absPath) !== ASSETS_DIR) {
        throw new Error('只能删除插件 assets 目录内的自定义壁纸');
      }
      if (path.basename(resolved.absPath) === 'logo.svg') {
        throw new Error('不能删除插件图标');
      }
      if (fs.existsSync(resolved.absPath)) {
        fs.unlinkSync(resolved.absPath);
      }

      // Detach from active themes if it was referenced
      const meta = loadStudioMeta();
      let changed = false;
      for (const theme of [meta.darkTheme, meta.lightTheme]) {
        if (!theme.wallpapers) continue;
        for (const key of ['home', 'chat', 'chatColumn'] as const) {
          if (theme.wallpapers[key]?.src === src) {
            delete theme.wallpapers[key];
            changed = true;
          }
        }
      }
      if (changed) {
        saveStudioAndThemes(meta);
      }

      const existing = readJsonSafe<LibraryAsset[]>(LIBRARY_FILE) || [];
      writeJsonAtomic(LIBRARY_FILE, existing.filter((x) => x.src !== src));

      return {
        content: [{ type: 'text', text: '已删除壁纸素材' }],
        structuredContent: getFullStatePayload(),
      };
    } catch (err) {
      return {
        isError: true,
        content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
      };
    }
  },
);

// 9. App-only tool: save full dark + light theme configuration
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
  wallpapers: z
    .object({
      home: SurfaceSchema,
      chat: SurfaceSchema,
      chatColumn: SurfaceSchema,
    })
    .optional(),
});

server.registerTool(
  'app_save_themes',
  {
    title: 'Save Wallpaper Themes',
    description: '保存深色/浅色壁纸主题配置到插件 themes/*.json（Antigravity 自动热重载）',
    inputSchema: {
      themeLabel: z.string().min(1).max(60),
      darkEnabled: z.boolean(),
      lightEnabled: z.boolean(),
      darkTheme: ThemeInputSchema,
      lightTheme: ThemeInputSchema,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ themeLabel, darkEnabled, lightEnabled, darkTheme, lightTheme }) => {
    try {
      const result = saveStudioAndThemes({
        themeLabel,
        darkEnabled,
        lightEnabled,
        darkTheme: darkTheme as unknown as AntigravityTheme,
        lightTheme: lightTheme as unknown as AntigravityTheme,
        updatedAt: new Date().toISOString(),
      });
      return {
        content: [{ type: 'text', text: '主题配置已保存' }],
        structuredContent: {
          ...getFullStatePayload(),
          warnings: result.warnings,
          writtenFiles: result.writtenFiles,
        },
      };
    } catch (err) {
      return {
        isError: true,
        content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
      };
    }
  },
);

// 10. App-only tool: one-click apply curated preset
server.registerTool(
  'app_apply_preset',
  {
    title: 'Apply Curated Preset',
    description: '一键将内置推荐壁纸及对应配色方案应用到深色或浅色主题',
    inputSchema: {
      presetId: z.string().min(1),
      applyPalette: z.boolean().optional(),
      targetMode: z.enum(['dark', 'light']).optional(),
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ presetId, applyPalette = true, targetMode }) => {
    try {
      const preset = CURATED_PRESETS.find((p) => p.id === presetId);
      if (!preset) {
        throw new Error(`未找到预设：${presetId}`);
      }
      const meta = loadStudioMeta();
      const mode: ThemeMode = targetMode || preset.mode;
      const baseTheme = mode === 'dark' ? meta.darkTheme : meta.lightTheme;
      const presetTheme = buildThemeFromPreset(preset, meta.themeLabel);

      const updated: AntigravityTheme = {
        ...baseTheme,
        mode,
        label: meta.themeLabel,
        seeds: applyPalette ? { ...presetTheme.seeds } : { ...baseTheme.seeds },
        syntax: applyPalette ? { ...presetTheme.syntax } : baseTheme.syntax,
        wallpapers: {
          home: {
            src: preset.src,
            rendering: 'auto',
            opacity: preset.recommendedOpacity.home,
          },
          chat: {
            src: preset.src,
            rendering: 'auto',
            opacity: preset.recommendedOpacity.chat,
          },
        },
      };

      if (mode === 'dark') {
        meta.darkTheme = updated;
        meta.darkEnabled = true;
      } else {
        meta.lightTheme = updated;
        meta.lightEnabled = true;
      }

      const result = saveStudioAndThemes(meta);
      return {
        content: [{ type: 'text', text: `已应用推荐壁纸「${preset.title}」到${mode === 'dark' ? '深色' : '浅色'}主题` }],
        structuredContent: {
          ...getFullStatePayload(),
          warnings: result.warnings,
        },
      };
    } catch (err) {
      return {
        isError: true,
        content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
      };
    }
  },
);

// 11. App-only tool: reset to defaults
server.registerTool(
  'app_reset_defaults',
  {
    title: 'Reset Default Wallpaper Themes',
    description: '重置为默认深色（极光冰湖）与浅色（云海日出）配对主题',
    _meta: { ui: { visibility: ['app'] } },
  },
  async () => {
    try {
      const result = saveStudioAndThemes({
        themeLabel: DEFAULT_THEME_LABEL,
        darkEnabled: true,
        lightEnabled: true,
        darkTheme: getDefaultDarkTheme(DEFAULT_THEME_LABEL),
        lightTheme: getDefaultLightTheme(DEFAULT_THEME_LABEL),
        updatedAt: new Date().toISOString(),
      });
      return {
        content: [{ type: 'text', text: '已重置为默认配对壁纸主题' }],
        structuredContent: {
          ...getFullStatePayload(),
          warnings: result.warnings,
        },
      };
    } catch (err) {
      return {
        isError: true,
        content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
      };
    }
  },
);

async function main() {
  ensureDirectories();
  loadStudioMeta();
  loadLibrary();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[wallpaper-studio] fatal error:', err);
  process.exit(1);
});
