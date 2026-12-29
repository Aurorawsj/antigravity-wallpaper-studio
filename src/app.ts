import { controls } from './controls';
import { bindMotion } from './interaction';
import { version as STUDIO_VERSION } from '../package.json';
import {
  GEN_RECIPES,
  GEN_STYLES,
  buildCustomSvg,
  type GenConfig,
  type GenMotion,
  type GenStyle,
} from './generator';
import { labels, defaults, normalizeOrder, bindSort, type GalleryFilter } from './filters';
import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps/app-with-deps';
import {
  type AntigravityTheme,
  type CuratedPreset,
  type LibraryAsset,
  type ThemeMode,
  DARK_SYNTAX_BASE,
  LIGHT_SYNTAX_BASE,
  CURATED_PRESETS,
  DEFAULT_THEME_LABEL,
  buildThemeFromPreset,
  isReservedLabel,
} from './presets';

interface ShuffleState {
  enabled: boolean;
  intervalMinutes: number;
  pool: 'all' | 'favorites' | 'dark' | 'light' | 'custom';
}

interface CircadianState {
  enabled: boolean;
  dayPresetId: string;
  nightPresetId: string;
  dayStartHour: number;
  nightStartHour: number;
}

interface StudioState {
  linked?: boolean;
  alpha?: number;
  reading?: number;
  style?: number;
  autoCheck?: boolean;
  homeLight?: boolean;
  windows?: boolean;
  sidebarVeil?: boolean;
  sidebarOpacity?: number;
  sidebarWidth?: number;
  sidebarBlur?: number;
  sidebarMode?: 'always' | 'home';
  bingDaily?: boolean;
  localFolder?: string;
  favorites?: string[];
  shuffle?: ShuffleState;
  circadian?: CircadianState;
  canUndo?: boolean;
  warnings?: string[];
  pluginDirName: string;
  themeLabel: string;
  syncGlobal: boolean;
  darkEnabled: boolean;
  lightEnabled: boolean;
  darkTheme: AntigravityTheme;
  lightTheme: AntigravityTheme;
  updatedAt: string;
  library: LibraryAsset[];
  presets: CuratedPreset[];
}

type TabKey = 'gallery' | 'discover' | 'upload' | 'engine' | 'customize';
type UploadSubTab = 'file' | 'folder' | 'url' | 'create';
type ColorTone = 'all' | 'blue' | 'teal' | 'red' | 'gold' | 'violet' | 'white';
type PreviewView = 'home' | 'chat';
type FilmFilter = 'none' | 'cinematic' | 'morandi' | 'mono' | 'warm';

interface PendingPhoto {
  file: File;
  objectUrl: string;
  title: string;
  blur: number;
  dim: number;
  zoom: number;
  focusX: number; // 0 .. 100 (%)
  focusY: number; // 0 .. 100 (%)
  filter: FilmFilter;
}

interface BingCard {
  id: string;
  date: string;
  title: string;
  story: string;
}

interface FolderCard {
  id: string;
  title: string;
  ext: string;
  sizeBytes: number;
}

interface LightboxEntry {
  kind: 'preset' | 'custom' | 'bing';
  id: string;
  src?: string;
  title: string;
  subtitle: string;
}

const MAX_RASTER_BYTES = 4 * 1024 * 1024;
const MAX_SVG_BYTES = 512 * 1024;
const DIRECT_UPLOAD_B64_LIMIT = 520 * 1024;
const CHUNK_B64_SIZE = 320 * 1024;

const FORMULAS = [
  { key: 'cinema', label: '沉浸', home: 0.96, chat: 0.28, sbVeil: 24, sbBlur: 12, sbAlpha: 0.42, cardAlpha: 0.74 },
  { key: 'focus', label: '专注', home: 0.88, chat: 0.14, sbVeil: 14, sbBlur: 16, sbAlpha: 0.76, cardAlpha: 0.9 },
  { key: 'glass', label: '通透', home: 0.95, chat: 0.34, sbVeil: 30, sbBlur: 10, sbAlpha: 0.24, cardAlpha: 0.64 },
  { key: 'minimal', label: '极简', home: 0.86, chat: 0.1, sbVeil: 0, sbBlur: 12, sbAlpha: 1, cardAlpha: 1 },
] as const;

const COLOR_DOTS: Array<{ key: ColorTone; title: string; bg?: string }> = [
  { key: 'all', title: '全部色系' },
  { key: 'blue', title: '深海蓝', bg: '#3b82f6' },
  { key: 'teal', title: '青翠绿', bg: '#2dd4bf' },
  { key: 'red', title: '绯红霞', bg: '#f43f5e' },
  { key: 'gold', title: '暖金琥珀', bg: '#f59e0b' },
  { key: 'violet', title: '暮紫星云', bg: '#a855f7' },
  { key: 'white', title: '素雅浅白', bg: '#edf2f7' },
];

const FILM_FILTERS: Array<{ key: FilmFilter; label: string; css: string }> = [
  { key: 'none', label: '原图', css: 'none' },
  { key: 'cinematic', label: '电影青橙', css: 'contrast(1.08) saturate(1.16) hue-rotate(-6deg)' },
  { key: 'morandi', label: '莫兰迪雾', css: 'saturate(0.74) contrast(0.92) brightness(1.04)' },
  { key: 'mono', label: '黑白银盐', css: 'grayscale(1) contrast(1.12)' },
  { key: 'warm', label: '暖金黄昏', css: 'sepia(0.24) saturate(1.18) brightness(0.98)' },
];

const IC = {
  check: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  plus: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  x: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  arrowUp: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>`,
  upload: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  search: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>`,
  star: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/></svg>`,
  starFilled: `<svg class="ic" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/></svg>`,
  edit: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  zoom: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
  shuffle: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>`,
  undo: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`,
  spark: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2Z"/></svg>`,
};

const isStandalone = window.parent === window;
const mcpApp = new App({ name: 'Wallpaper Studio', version: STUDIO_VERSION }, {}, { autoResize: false });

let shellMounted = false;
let connected = false;
let state: StudioState | null = null;
let activeTab: TabKey = 'gallery';
let uploadSubTab: UploadSubTab = 'file';
let activeMode: ThemeMode = 'dark';
let galleryFilter: GalleryFilter = 'all';
let colorFilter: ColorTone = 'all';
let filterOrder = defaults.slice();
let galleryQuery = '';
let engineQuery = '';
let engineType: 'all' | 'scene' | 'video' | 'web' = 'all';
let previewView: PreviewView = 'home';
let isSaving = false;
let autoSaveTimer: number | null = null;
let toastTimer: number | null = null;
let sidebarSyncTimer: number | null = null;
let lastSyncedSidebarSrc = '';
let ambientToggle = 0;
let lastAmbientUri = '';

let uploadProgress = { active: false, pct: 0 };
const uploadOptions = { applyNow: true, autoPalette: true, tuneBeforeUpload: true };
let pendingPhoto: PendingPhoto | null = null;

let bingList: BingCard[] | undefined;
const bingThumbCache = new Map<string, string>();
let folderList: FolderCard[] | undefined;
const folderThumbCache = new Map<string, string>();

let genConfig: GenConfig = {
  style: GEN_RECIPES[0].style,
  title: GEN_RECIPES[0].name,
  mode: GEN_RECIPES[0].mode,
  bg: GEN_RECIPES[0].bg,
  c1: GEN_RECIPES[0].c1,
  c2: GEN_RECIPES[0].c2,
  motion: 'calm',
  softness: 0.65,
  seed: 42,
};

const assetCache = new Map<string, string>();
const assetLoading = new Set<string>();
const assetQueue: string[] = [];
let activeFetches = 0;
let thumbObserver: IntersectionObserver | null = null;

// ============================================================================
// Color Science, Color-Tone Classifier & Smart Palette Extraction
// ============================================================================
function parseHexRgb(hex: string): [number, number, number] | null {
  const c = (hex || '').trim().replace(/^#/, '');
  if (c.length === 3) return [parseInt(c[0] + c[0], 16), parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16)];
  if (c.length === 6 || c.length === 8) return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  return null;
}

function splitHexAlpha(hex: string | undefined, fallbackRgb = '#12141a'): { rgb: string; alpha: number } {
  const c = (hex || '').trim();
  if (/^#[0-9a-fA-F]{8}$/.test(c)) return { rgb: c.slice(0, 7).toLowerCase(), alpha: parseInt(c.slice(7, 9), 16) / 255 };
  if (/^#[0-9a-fA-F]{6}$/.test(c)) return { rgb: c.toLowerCase(), alpha: 1 };
  if (/^#[0-9a-fA-F]{3}$/.test(c)) return { rgb: `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`.toLowerCase(), alpha: 1 };
  return { rgb: fallbackRgb, alpha: 1 };
}

function withHexAlpha(hex: string, alpha: number): string {
  const { rgb } = splitHexAlpha(hex);
  const byte = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
  return byte >= 255 ? rgb : `${rgb}${byte.toString(16).padStart(2, '0')}`;
}

function rgbToHex(r: number, g: number, b: number): string {
  const cl = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return '#' + [cl(r), cl(g), cl(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hh = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function lum(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 0;
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
}

function ratio(a: string, b: string): number {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function bestInk(bg: string): string {
  return ratio('#081018', bg) >= ratio('#ffffff', bg) ? '#081018' : '#ffffff';
}

function isDarkColor(hex: string): boolean {
  return lum(hex || '#000000') < 0.25;
}

function matchesColorTone(preset: CuratedPreset, tone: ColorTone): boolean {
  if (tone === 'all') return true;
  if (tone === 'white') return preset.mode === 'light';
  const accent = preset.swatch?.[1] || preset.seeds.primary;
  const rgb = parseHexRgb(accent);
  if (!rgb) return false;
  const [h, s] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  if (s < 0.14) return tone === 'blue' ? preset.mode === 'dark' : false;
  if (tone === 'red') return h >= 330 || h < 18;
  if (tone === 'gold') return h >= 18 && h < 72;
  if (tone === 'teal') return h >= 72 && h < 192;
  if (tone === 'blue') return h >= 192 && h < 252;
  if (tone === 'violet') return h >= 252 && h < 330;
  return true;
}

function applySidebarSurfaceAlpha(seeds: AntigravityTheme['seeds'], alpha: number): AntigravityTheme['seeds'] {
  const next = { ...seeds };
  const baseSidebar = splitHexAlpha(next.sidebar || next.background, next.background).rgb;
  const val = withHexAlpha(baseSidebar, alpha);
  next.sidebar = val; next.sidebarStrong = val;
  const baseBorder = splitHexAlpha(next.border || (isDarkColor(next.background) ? '#94a3b822' : '#1e293b18')).rgb;
  const borderAlpha = Math.max(0, Math.min(0.16, alpha * 0.14));
  next.border = withHexAlpha(baseBorder, borderAlpha);
  next.borderStrong = withHexAlpha(baseBorder, Math.min(0.28, borderAlpha * 1.7));
  return next;
}

function applyCardSurfaceAlpha(seeds: AntigravityTheme['seeds'], alpha: number): AntigravityTheme['seeds'] {
  const next = { ...seeds };
  const baseCard = splitHexAlpha(next.card || next.background, next.background).rgb;
  const val = withHexAlpha(baseCard, alpha);
  next.card = val; next.cardStrong = val;
  return next;
}

function preserveSurfaceAlpha(nextSeeds: AntigravityTheme['seeds'], prevSeeds: AntigravityTheme['seeds']): AntigravityTheme['seeds'] {
  let out = { ...nextSeeds };
  const sb = splitHexAlpha(prevSeeds.sidebar);
  if (sb.alpha < 0.995) out = applySidebarSurfaceAlpha(out, sb.alpha);
  const cd = splitHexAlpha(prevSeeds.card);
  if (cd.alpha < 0.995) out = applyCardSurfaceAlpha(out, cd.alpha);
  return out;
}

function synthesizePalette(hue: number, sat: number, preferLight: boolean): AntigravityTheme['seeds'] {
  const accS = Math.max(0.4, Math.min(0.76, sat || 0.56));
  if (!preferLight) {
    const bg = rgbToHex(...hslToRgb(hue, 0.25, 0.062));
    const sidebar = rgbToHex(...hslToRgb(hue, 0.26, 0.045));
    const card = rgbToHex(...hslToRgb(hue, 0.25, 0.108));
    const fg = rgbToHex(...hslToRgb(hue, 0.12, 0.93));
    const primary = rgbToHex(...hslToRgb(hue, accS, 0.64));
    const codeFg = rgbToHex(...hslToRgb((hue + 30) % 360, 0.7, 0.76));
    return {
      background: bg, foreground: fg, primary, primaryForeground: bestInk(primary), codeForeground: codeFg,
      sidebar, card, homeGlow: `${primary}24`, border: '#94a3b822', cardBorder: `${primary}2a`, link: primary,
      success: '#4ade80', warning: '#fbbf24', error: '#fb7185',
      sidebarStrong: sidebar, cardStrong: card, borderStrong: '#94a3b83d', cardBorderStrong: `${primary}44`,
    };
  }
  const bg = rgbToHex(...hslToRgb(hue, 0.18, 0.978));
  const sidebar = rgbToHex(...hslToRgb(hue, 0.2, 0.948));
  const fg = rgbToHex(...hslToRgb(hue, 0.22, 0.135));
  let pL = 0.36;
  let primary = rgbToHex(...hslToRgb(hue, Math.min(0.72, accS), pL));
  while (ratio('#ffffff', primary) < 4.7 && pL > 0.18) {
    pL -= 0.03;
    primary = rgbToHex(...hslToRgb(hue, Math.min(0.72, accS), pL));
  }
  return {
    background: bg, foreground: fg, primary, primaryForeground: '#ffffff',
    codeForeground: rgbToHex(...hslToRgb((hue + 22) % 360, 0.64, 0.31)),
    sidebar, card: '#ffffff', homeGlow: `${primary}1e`, border: '#1e293b16', cardBorder: `${primary}22`, link: primary,
    success: '#15803d', warning: '#b45309', error: '#be123c',
    sidebarStrong: sidebar, cardStrong: '#ffffff', borderStrong: '#1e293b2e', cardBorderStrong: `${primary}40`,
  };
}

async function analyzeImageTone(dataUri: string): Promise<{ hue: number; sat: number; isBright: boolean }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement('canvas');
        cv.width = 64; cv.height = 36;
        const ctx = cv.getContext('2d');
        if (!ctx) return resolve({ hue: 195, sat: 0.54, isBright: false });
        ctx.drawImage(img, 0, 0, 64, 36);
        const px = ctx.getImageData(0, 0, 64, 36).data;
        const bins = new Array(36).fill(0);
        const sBins = new Array(36).fill(0);
        let lumSum = 0, cnt = 0;
        for (let i = 0; i < px.length; i += 4) {
          if (px[i + 3] < 100) continue;
          const [h, s, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
          lumSum += l; cnt++;
          if (s < 0.12 || l < 0.06 || l > 0.94) continue;
          const w = s * (1 - Math.abs(l - 0.5) * 1.3);
          const idx = Math.floor(h / 10) % 36;
          bins[idx] += w;
          sBins[idx] += s * w;
        }
        const avgLum = cnt > 0 ? lumSum / cnt : 0.3;
        let best = 19, bestW = -1;
        for (let i = 0; i < 36; i++) if (bins[i] > bestW) { bestW = bins[i]; best = i; }
        if (bestW <= 0) return resolve({ hue: 195, sat: 0.54, isBright: avgLum > 0.62 });
        resolve({ hue: best * 10 + 5, sat: Math.max(0.4, Math.min(0.78, sBins[best] / bestW)), isBright: avgLum > 0.62 });
      } catch { resolve({ hue: 195, sat: 0.54, isBright: false }); }
    };
    img.onerror = () => resolve({ hue: 195, sat: 0.54, isBright: false });
    img.src = dataUri;
  });
}

// ============================================================================
// Bridge, Ambient Crossfade & Lazy Asset Queue
// ============================================================================
function toast(msg: string, isErr = false): void {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = `toast show${isErr ? ' error' : ''}`;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2600);
}

async function callServer<T = Record<string, unknown>>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  if (isStandalone || !connected) throw new Error('请在 Antigravity 中打开插件以保存');
  const res = await mcpApp.callServerTool({ name, arguments: args });
  if (res.isError) {
    const txt = res.content?.map((c) => ('text' in c ? c.text : '')).filter(Boolean).join('\n') || '操作失败';
    throw new Error(txt);
  }
  return (res.structuredContent || {}) as T;
}

const action = (args: Record<string, unknown>) => callServer<any>('app_studio_action', args);
const checkVersion = controls(action, toast);
let checked = false;

function updateAmbientBackdrop(uri: string | undefined): void {
  if (!uri || uri === lastAmbientUri) return;
  lastAmbientUri = uri;
  const layers = document.querySelectorAll<HTMLImageElement>('.ambient-layer');
  if (layers.length < 2) return;
  const nextIdx = 1 - ambientToggle;
  const nextImg = layers[nextIdx];
  const prevImg = layers[ambientToggle];
  nextImg.onload = () => {
    nextImg.classList.add('shown');
    prevImg.classList.remove('shown');
    ambientToggle = nextIdx;
  };
  nextImg.src = uri;
  if (nextImg.complete) {
    nextImg.classList.add('shown');
    prevImg.classList.remove('shown');
    ambientToggle = nextIdx;
  }
}

function getCachedUri(src: string | undefined): string | undefined {
  if (!src) return undefined;
  if (assetCache.has(src)) return assetCache.get(src);
  if (isStandalone) {
    const rel = `../${src}`;
    assetCache.set(src, rel);
    return rel;
  }
  return undefined;
}

function enqueueAsset(src: string | undefined, highPriority = false): void {
  if (!src || isStandalone || assetCache.has(src) || assetLoading.has(src)) return;
  if (!assetQueue.includes(src)) {
    if (highPriority) assetQueue.unshift(src);
    else assetQueue.push(src);
  }
  pumpAssetQueue();
}

function pumpAssetQueue(): void {
  while (activeFetches < 6 && assetQueue.length > 0) {
    const src = assetQueue.shift()!;
    if (assetCache.has(src) || assetLoading.has(src)) continue;
    assetLoading.add(src);
    activeFetches++;
    callServer<{ dataUri?: string }>('app_get_asset', { src })
      .then((res) => {
        if (res.dataUri) {
          assetCache.set(src, res.dataUri);
          const curHome = state ? getEditingTheme().wallpapers?.home?.src : '';
          if (src === curHome) updateAmbientBackdrop(res.dataUri);
          document.querySelectorAll<HTMLImageElement>(`img[data-asset-src="${CSS.escape(src)}"]`).forEach((img) => {
            img.src = res.dataUri!;
            img.closest('.photo-card')?.classList.add('loaded');
            if (img.classList.contains('stage-side-img')) {
              img.style.opacity = state?.windows && state?.sidebarVeil ? String((state.sidebarOpacity ?? 24) / 100) : '0';
            } else {
              const surface = img.closest('.stage-col-layer') ? 'chatColumn' : img.classList.contains('stage-home-mask') ? 'home' : 'chat';
              img.style.opacity = img.closest('.stage') ? String(getEditingTheme().wallpapers?.[surface]?.opacity ?? 1) : '1';
            }
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        assetLoading.delete(src);
        activeFetches--;
        pumpAssetQueue();
      });
  }
}

async function fetchAssetNow(src: string): Promise<string | undefined> {
  const cached = getCachedUri(src);
  if (cached) return cached;
  try {
    const res = await callServer<{ dataUri?: string }>('app_get_asset', { src });
    if (res.dataUri) { assetCache.set(src, res.dataUri); return res.dataUri; }
  } catch {}
  return undefined;
}

function getEditingTheme(): AntigravityTheme {
  if (!state) throw new Error('No state');
  if (state.syncGlobal) return state.darkTheme;
  return activeMode === 'dark' ? state.darkTheme : state.lightTheme;
}

function setEditingTheme(next: AntigravityTheme): void {
  if (!state) return;
  if (state.syncGlobal) {
    state.darkTheme = { ...next, id: 'wallpaper-dark', mode: 'dark' };
    state.lightTheme = { ...next, id: 'wallpaper-light', mode: 'light' };
  } else if (activeMode === 'dark') state.darkTheme = next;
  else state.lightTheme = next;
}

function updateSyncDot(): void {
  const dot = document.querySelector('.sync-dot');
  if (dot) dot.className = `sync-dot${isSaving ? ' saving' : ''}`;
}

function scheduleAutoSave(msg?: string): void {
  if (isStandalone) return;
  if (autoSaveTimer) window.clearTimeout(autoSaveTimer);
  isSaving = true;
  updateSyncDot();
  autoSaveTimer = window.setTimeout(() => { autoSaveTimer = null; void persistThemes(msg); }, 260);
}

async function persistThemes(successMsg?: string, changeMode = false): Promise<boolean> {
  if (!state || isStandalone) return false;
  if (isReservedLabel(state.themeLabel) || !state.themeLabel.trim()) {
    toast('预设名不可使用系统内置保留名', true);
    isSaving = false; updateSyncDot(); return false;
  }
  isSaving = true; updateSyncDot();
  try {
    const res = await callServer<StudioState>('app_save_themes', {
      changeMode,
      themeLabel: state.themeLabel.trim(),
      syncGlobal: state.syncGlobal,
      darkTheme: state.darkTheme,
      lightTheme: state.lightTheme,
    });
    state = { ...state, ...res };
    syncChrome();
    if (res.warnings?.length) toast(res.warnings[0], true);
    else if (successMsg) toast(successMsg);
    return true;
  } catch (err) {
    toast(err instanceof Error ? err.message : String(err), true);
    return false;
  } finally {
    isSaving = false; updateSyncDot();
  }
}

// ============================================================================
// Sidebar Raster Sync & Frosted Chat Companion
// ============================================================================
async function rasterizeToPngBase64(uri: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const nw = img.naturalWidth || 1600, nh = img.naturalHeight || 900;
        const scale = Math.min(1, 1600 / Math.max(nw, nh));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(nw * scale)); cv.height = Math.max(1, Math.round(nh * scale));
        const ctx = cv.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        resolve(cv.toDataURL('image/png').split(',')[1] || null);
      } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = uri;
  });
}

async function syncSidebarRasterIfNeeded(force = false): Promise<void> {
  if (isStandalone || !state?.windows || !state.sidebarVeil) return;
  const t = getEditingTheme();
  const src = t.wallpapers?.home?.src || t.wallpapers?.chat?.src;
  if (!src || (!force && lastSyncedSidebarSrc === src)) return;
  if (!src.toLowerCase().endsWith('.svg') && !src.toLowerCase().endsWith('.webp')) { lastSyncedSidebarSrc = src; return; }
  const uri = await fetchAssetNow(src);
  if (!uri) return;
  const b64 = await rasterizeToPngBase64(uri);
  if (!b64) return;
  try { await action({ action: 'sidebarImage', src, base64: b64 }); lastSyncedSidebarSrc = src; } catch {}
}

function scheduleSidebarSync(patch: { enabled?: boolean; opacity?: number; width?: number; blur?: number; mode?: 'always' | 'home' }): void {
  if (isStandalone || !state?.windows) return;
  if (sidebarSyncTimer) window.clearTimeout(sidebarSyncTimer);
  sidebarSyncTimer = window.setTimeout(async () => {
    sidebarSyncTimer = null;
    try {
      const res = await action({ action: 'sidebar', ...patch });
      if (state) Object.assign(state, res);
      if (state?.sidebarVeil) void syncSidebarRasterIfNeeded();
    } catch (e) { toast(String(e), true); }
  }, 130);
}

async function toggleChatBlur(): Promise<void> {
  if (!state) return;
  const t = getEditingTheme();
  const homeSrc = t.wallpapers?.home?.src;
  if (!homeSrc) { toast('请先选择一张首页壁纸', true); return; }
  const isBlurred = Boolean(t.wallpapers?.chat?.src?.includes('wp-chatblur-'));
  if (isStandalone) {
    toast(isBlurred ? '演示模式：已恢复清晰对话背景' : '演示模式：已生成柔焦毛玻璃对话背景');
    return;
  }
  try {
    if (isBlurred) {
      const res = await action({ action: 'clearChatBlur' });
      state = { ...state, ...res };
      toast('已恢复清晰对话背景');
      syncPreview();
      return;
    }
    toast('正在生成柔焦毛玻璃对话背景…');
    const uri = await fetchAssetNow(homeSrc);
    if (!uri) throw new Error('无法读取首页壁纸');
    const dark = isDarkColor(t.seeds.background);
    const out = await renderProcessedWebp(uri, { blur: 18, dim: dark ? 22 : 0, filter: dark ? 'none' : 'morandi' });
    const res = await action({ action: 'saveChatBlur', base64: out.base64 });
    state = { ...state, ...res };
    const newChatSrc = getEditingTheme().wallpapers?.chat?.src;
    if (newChatSrc) assetCache.set(newChatSrc, out.uri);
    previewView = 'chat';
    toast('对话页已切换为柔焦毛玻璃版');
    syncPreview();
  } catch (e) {
    toast(String(e), true);
  }
}

// ============================================================================
// Upload, Focus Crop & Filter Workshop, Bing 4K & Folder Helpers
// ============================================================================
function toBase64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function isAnimWebp(buf: ArrayBuffer): boolean {
  const b = new Uint8Array(buf);
  if (b.length < 16) return false;
  const h = String.fromCharCode(...b.subarray(0, 12));
  if (!h.startsWith('RIFF') || !h.endsWith('WEBP')) return false;
  for (let i = 12; i < Math.min(b.length - 4, 256); i++) {
    if (b[i] === 0x41 && b[i + 1] === 0x4e && b[i + 2] === 0x49 && b[i + 3] === 0x4d) return true;
  }
  return false;
}

async function renderProcessedWebp(
  sourceUrl: string,
  opts: { blur?: number; dim?: number; filter?: FilmFilter; zoom?: number; focusX?: number; focusY?: number } = {},
): Promise<{ ext: '.webp'; base64: string; uri: string }> {
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const el = new Image();
    el.onload = () => res(el);
    el.onerror = () => rej(new Error('无法读取该图片'));
    el.src = sourceUrl;
  });
  const nw = img.naturalWidth || 1920, nh = img.naturalHeight || 1080;
  const useCrop = (opts.zoom && opts.zoom > 1.01) || (opts.focusX !== undefined && Math.abs(opts.focusX - 50) > 1) || (opts.focusY !== undefined && Math.abs(opts.focusY - 50) > 1);
  let w = nw, h = nh;
  if (useCrop) {
    w = 1920; h = 1080;
  } else {
    const maxDim = 2560;
    if (w > maxDim || h > maxDim) {
      const r = Math.min(maxDim / w, maxDim / h);
      w = Math.max(1, Math.round(w * r)); h = Math.max(1, Math.round(h * r));
    }
  }
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('图片处理不可用');
  const filterDef = FILM_FILTERS.find((f) => f.key === (opts.filter || 'none'))?.css || 'none';
  const blurPx = opts.blur || 0;
  const parts: string[] = [];
  if (filterDef !== 'none') parts.push(filterDef);
  if (blurPx > 0) parts.push(`blur(${(blurPx * (w / 1280)).toFixed(1)}px)`);
  ctx.filter = parts.length ? parts.join(' ') : 'none';

  const pad = blurPx > 0 ? Math.ceil(blurPx * 2.4 * (w / 1280)) : 0;
  if (useCrop) {
    const zoom = Math.max(1, Math.min(2.4, opts.zoom || 1));
    const coverScale = Math.max((w + pad * 2) / nw, (h + pad * 2) / nh) * zoom;
    const dw = nw * coverScale;
    const dh = nh * coverScale;
    const fx = Math.max(0, Math.min(100, opts.focusX ?? 50)) / 100;
    const fy = Math.max(0, Math.min(100, opts.focusY ?? 50)) / 100;
    const dx = (w - dw) * fx;
    const dy = (h - dh) * fy;
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    ctx.drawImage(img, -pad, -pad, w + pad * 2, h + pad * 2);
  }
  ctx.filter = 'none';

  const dim = Math.max(0, Math.min(0.65, (opts.dim || 0) / 100));
  if (dim > 0) {
    ctx.fillStyle = `rgba(6, 10, 16, ${(dim * 0.65).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.22, w / 2, h / 2, Math.max(w, h) * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(4, 8, 14, ${(dim * 0.85).toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
  let q = 0.86;
  let dataUrl = cv.toDataURL('image/webp', q);
  let b64 = dataUrl.split(',')[1] || '';
  while ((b64.length * 3) / 4 > 3.4 * 1024 * 1024 && q > 0.45) {
    q -= 0.1; dataUrl = cv.toDataURL('image/webp', q); b64 = dataUrl.split(',')[1] || '';
  }
  return { ext: '.webp', base64: b64, uri: dataUrl };
}

async function uploadEncodedAsset(title: string, finalExt: '.png' | '.jpg' | '.jpeg' | '.webp' | '.svg', b64: string, uri: string, forceApply = false): Promise<void> {
  let asset: LibraryAsset;
  if (b64.length <= DIRECT_UPLOAD_B64_LIMIT) {
    uploadProgress = { active: true, pct: 75 };
    renderWorkspace();
    const res = await callServer<{ asset: LibraryAsset; library: LibraryAsset[] }>('app_upload_direct', { title, ext: finalExt, base64: b64 });
    asset = res.asset;
    if (state) state.library = res.library;
  } else {
    const total = Math.ceil(b64.length / CHUNK_B64_SIZE);
    const st = await callServer<{ uploadId: string }>('app_upload_start', { title, ext: finalExt, totalChunks: total });
    for (let i = 0; i < total; i++) {
      uploadProgress = { active: true, pct: Math.round(30 + ((i + 1) / total) * 62) };
      renderWorkspace();
      await callServer('app_upload_chunk', { uploadId: st.uploadId, index: i, chunkBase64: b64.slice(i * CHUNK_B64_SIZE, (i + 1) * CHUNK_B64_SIZE) });
    }
    const fin = await callServer<{ asset: LibraryAsset; library: LibraryAsset[] }>('app_upload_finish', { uploadId: st.uploadId });
    asset = fin.asset;
    if (state) state.library = fin.library;
  }

  assetCache.set(asset.src, uri);
  if ((forceApply || uploadOptions.applyNow) && state) {
    if (state.linked) { await action({ action: 'stopLive' }); state.linked = false; }
    const t = { ...getEditingTheme() };
    t.wallpapers = {
      ...t.wallpapers,
      home: { src: asset.src, rendering: 'auto', opacity: t.wallpapers?.home?.opacity ?? 0.92 },
      chat: { src: asset.src, rendering: 'auto', opacity: t.wallpapers?.chat?.opacity ?? 0.18 },
    };
    if (forceApply || uploadOptions.autoPalette) {
      const tone = await analyzeImageTone(uri);
      t.seeds = preserveSurfaceAlpha(synthesizePalette(tone.hue, tone.sat, tone.isBright), t.seeds);
    }
    setEditingTheme(t);
    await persistThemes(`已应用「${asset.title}」`, true);
    void syncSidebarRasterIfNeeded(true);
  } else {
    toast(`已加入画廊「${asset.title}」`);
  }
  activeTab = 'gallery';
  galleryFilter = 'all';
}

function clearPendingPhoto(): void {
  if (pendingPhoto) { URL.revokeObjectURL(pendingPhoto.objectUrl); pendingPhoto = null; }
}

async function handleSelectedFile(file: File): Promise<void> {
  const m = file.name.toLowerCase().match(/\.(png|jpe?g|webp|svg)$/);
  const origExt = m ? (`.${m[1]}` as '.png' | '.jpg' | '.jpeg' | '.webp' | '.svg') : (file.type === 'image/png' ? '.png' : file.type === 'image/webp' ? '.webp' : file.type === 'image/jpeg' ? '.jpg' : null);
  if (!origExt) { toast('仅支持 PNG · JPG · WebP · SVG', true); return; }
  const title = (file.name && file.name.replace(/\.[^.]+$/, '')) || `剪贴板壁纸-${new Date().toTimeString().slice(0, 5).replace(':', '')}`;
  const buf = await file.arrayBuffer();
  const isStaticRaster = origExt !== '.svg' && !(origExt === '.webp' && isAnimWebp(buf));

  if (isStaticRaster && uploadOptions.tuneBeforeUpload) {
    clearPendingPhoto();
    pendingPhoto = { file, objectUrl: URL.createObjectURL(file), title, blur: 0, dim: 0, zoom: 1, focusX: 50, focusY: 50, filter: 'none' };
    activeTab = 'upload';
    uploadSubTab = 'file';
    syncChrome();
    renderWorkspace();
    return;
  }

  try {
    uploadProgress = { active: true, pct: 20 };
    renderWorkspace();
    let finalExt = origExt, b64 = '', uri = '';
    if (origExt === '.svg') {
      if (buf.byteLength > MAX_SVG_BYTES) throw new Error('SVG 需 ≤ 512 KiB');
      b64 = toBase64(buf); uri = `data:image/svg+xml;base64,${b64}`;
    } else if (origExt === '.webp' && isAnimWebp(buf)) {
      if (buf.byteLength > MAX_RASTER_BYTES) throw new Error('动态 WebP 需 ≤ 4 MiB');
      b64 = toBase64(buf); uri = `data:image/webp;base64,${b64}`;
    } else if (buf.byteLength > 800 * 1024) {
      const obj = URL.createObjectURL(file);
      try { const opt = await renderProcessedWebp(obj); finalExt = opt.ext; b64 = opt.base64; uri = opt.uri; }
      finally { URL.revokeObjectURL(obj); }
    } else {
      b64 = toBase64(buf);
      const mime = origExt === '.png' ? 'image/png' : origExt === '.webp' ? 'image/webp' : 'image/jpeg';
      uri = `data:${mime};base64,${b64}`;
    }
    await uploadEncodedAsset(title, finalExt, b64, uri);
  } catch (err) {
    toast(err instanceof Error ? err.message : String(err), true);
  } finally {
    uploadProgress = { active: false, pct: 0 };
    syncAll();
  }
}

async function commitPendingPhoto(): Promise<void> {
  if (!pendingPhoto) return;
  const p = pendingPhoto;
  try {
    uploadProgress = { active: true, pct: 25 };
    renderWorkspace();
    const opt = await renderProcessedWebp(p.objectUrl, { blur: p.blur, dim: p.dim, filter: p.filter, zoom: p.zoom, focusX: p.focusX, focusY: p.focusY });
    clearPendingPhoto();
    await uploadEncodedAsset(p.title.trim() || '自定义壁纸', opt.ext, opt.base64, opt.uri);
  } catch (err) {
    toast(err instanceof Error ? err.message : String(err), true);
  } finally {
    uploadProgress = { active: false, pct: 0 };
    syncAll();
  }
}

async function commitGeneratedWallpaper(): Promise<void> {
  const svg = buildCustomSvg(genConfig);
  const b64 = toBase64(new TextEncoder().encode(svg));
  const uri = `data:image/svg+xml;base64,${b64}`;
  if (isStandalone) { toast(`演示模式：已生成「${genConfig.title || '定制氛围'}」`); return; }
  try {
    uploadProgress = { active: true, pct: 40 };
    renderWorkspace();
    await uploadEncodedAsset(genConfig.title.trim() || '定制氛围', '.svg', b64, uri, true);
  } catch (err) {
    toast(err instanceof Error ? err.message : String(err), true);
  } finally {
    uploadProgress = { active: false, pct: 0 };
    syncAll();
  }
}

async function importLocalPath(filePath: string): Promise<void> {
  if (!filePath.trim()) { toast('请输入图片路径', true); return; }
  try {
    const res = await callServer<{ asset: LibraryAsset; library: LibraryAsset[] }>('app_import_local_file', { filePath: filePath.trim() });
    if (state) state.library = res.library;
    await selectCustom(res.asset.src, res.asset.title);
    activeTab = 'gallery'; galleryFilter = 'all'; syncAll();
  } catch (err) { toast(err instanceof Error ? err.message : String(err), true); }
}

async function importRemoteUrl(url: string): Promise<void> {
  if (!url.trim()) { toast('请粘贴 HTTPS 图片链接', true); return; }
  try {
    toast('正在下载网络壁纸…');
    const res = await action({ action: 'importUrl', url: url.trim() });
    if (state) state.library = res.library;
    await selectCustom(res.asset.src, res.asset.title);
    activeTab = 'gallery'; galleryFilter = 'all'; syncAll();
  } catch (err) { toast(err instanceof Error ? err.message : String(err), true); }
}

async function loadBingDiscover(force = false): Promise<void> {
  if (isStandalone) {
    bingList = [
      { id: '0', date: '2026-12-29', title: '极光下的冰原倒影', story: '冰岛北境冬季极光与静谧冰湖 · 必应每日 4K 精选示例' },
      { id: '1', date: '2026-12-28', title: '云海之上的孤峰日出', story: '高山晨雾与清透晴空 · 4K UHD 实景摄影' },
      { id: '2', date: '2026-12-27', title: '赤霞富士与绯色云海', story: '日落时分的富士雪冠与漫天红霞' },
      { id: '3', date: '2026-12-26', title: '深林晨雾与松影', story: '北欧针叶林间流动的清晨薄雾' },
      { id: '4', date: '2026-12-25', title: '雪夜孤树', story: '静谧冬夜里的银白旷野与孤树剪影' },
      { id: '5', date: '2026-12-24', title: '碧海晴沙', story: '清澈薄荷蓝海岸与细软白浪' },
    ];
    const demoSrcs = ['preset-starry-coast', 'preset-cloud-sea', 'preset-crimson-fuji', 'preset-mist-pines', 'preset-winter-tree', 'preset-turquoise-beach'];
    demoSrcs.forEach((s, i) => bingThumbCache.set(String(i), `../assets/${s}.webp`));
    return;
  }
  if (force) bingList = undefined;
  if (activeTab === 'discover') renderWorkspace();
  try {
    bingList = (await action({ action: 'bingFeed', force })).items || [];
  } catch (e) {
    bingList = [];
    toast(String(e), true);
  }
  if (activeTab === 'discover') renderWorkspace();
}

async function applyBingWallpaper(id: string): Promise<void> {
  if (isStandalone) { toast('演示模式：已应用必应 4K 每日壁纸'); return; }
  try {
    toast('正在获取必应 4K 高清原图…');
    const res = await action({ action: 'bingApply', id });
    if (state) state.library = res.library;
    await selectCustom(res.asset.src, res.asset.title);
    syncChrome();
    syncPreview();
  } catch (e) { toast(String(e), true); }
}

async function scanFolderNow(folderPath?: string): Promise<void> {
  if (isStandalone) {
    folderList = CURATED_PRESETS.filter((p) => !p.animated).slice(0, 8).map((p, i) => ({ id: String(i), title: p.title, ext: '.webp', sizeBytes: 240000 }));
    folderList.forEach((f, i) => {
      const p = CURATED_PRESETS.filter((x) => !x.animated)[i];
      if (p) folderThumbCache.set(f.id, `../${p.src}`);
    });
    renderWorkspace();
    return;
  }
  try {
    const res = await action({ action: 'scanFolder', folderPath });
    if (state && res.folder) state.localFolder = res.folder;
    folderList = res.items || [];
    folderThumbCache.clear();
    toast(`已发现 ${folderList.length} 张本地图片`);
    renderWorkspace();
  } catch (e) { toast(String(e), true); }
}

async function applyFormula(key: string): Promise<void> {
  if (!state) return;
  const f = FORMULAS.find((x) => x.key === key);
  if (!f) return;
  const t = { ...getEditingTheme(), wallpapers: { ...getEditingTheme().wallpapers } };
  if (t.wallpapers.home?.src) t.wallpapers.home = { ...t.wallpapers.home, opacity: f.home };
  if (t.wallpapers.chat?.src) t.wallpapers.chat = { ...t.wallpapers.chat, opacity: f.chat };
  t.seeds = applyCardSurfaceAlpha(applySidebarSurfaceAlpha(t.seeds, f.sbAlpha), f.cardAlpha);
  setEditingTheme(t);
  if (state.windows) {
    state.sidebarVeil = f.sbVeil > 0;
    state.sidebarOpacity = f.sbVeil;
    state.sidebarBlur = f.sbBlur;
    scheduleSidebarSync({ enabled: f.sbVeil > 0, opacity: f.sbVeil, blur: f.sbBlur, width: state.sidebarWidth || 260, mode: state.sidebarMode || 'always' });
  }
  syncPreview();
  if (activeTab === 'customize') renderWorkspace();
  if (!isStandalone) await persistThemes(`已切换「${f.label}」氛围配方`, false);
  else toast(`已切换「${f.label}」氛围配方`);
}

// Surgical selection — ZERO gallery flicker!
async function selectPreset(presetId: string): Promise<void> {
  if (!state) return;
  const preset = state.presets.find((p) => p.id === presetId);
  if (!preset) return;
  if (state.linked) { await action({ action: 'stopLive' }); state.linked = false; }
  if (autoSaveTimer) { window.clearTimeout(autoSaveTimer); autoSaveTimer = null; isSaving = false; }

  // Optimistic instant visual feedback BEFORE server roundtrip!
  const builtDark = buildThemeFromPreset(preset, state.themeLabel, 'dark');
  const builtLight = buildThemeFromPreset(preset, state.themeLabel, 'light');
  builtDark.seeds = preserveSurfaceAlpha(builtDark.seeds, state.darkTheme.seeds);
  builtLight.seeds = preserveSurfaceAlpha(builtLight.seeds, state.lightTheme.seeds);
  if (state.syncGlobal) { state.darkTheme = builtDark; state.lightTheme = builtLight; }
  else if (activeMode === 'dark') state.darkTheme = builtDark;
  else state.lightTheme = builtLight;

  syncActiveCards();
  syncChrome();
  syncPreview();

  if (isStandalone) return;
  try {
    isSaving = true; updateSyncDot();
    const res = await callServer<StudioState>('app_apply_preset', { presetId, applyPalette: true, syncGlobal: state.syncGlobal, targetMode: activeMode });
    state = { ...state, ...res };
    syncChrome();
    syncPreview();
    if (res.warnings?.length) toast(res.warnings[0], true);
    else toast(`已应用「${preset.title}」`);
    void syncSidebarRasterIfNeeded(true);
  } catch (err) {
    toast(err instanceof Error ? err.message : String(err), true);
  } finally {
    isSaving = false; updateSyncDot();
  }
}

async function selectCustom(src: string, title: string, levels?: number[]): Promise<void> {
  if (!state) return;
  if (state.linked) { await action({ action: 'stopLive' }); state.linked = false; }
  const t = { ...getEditingTheme() };
  t.wallpapers = {
    ...t.wallpapers,
    home: { src, rendering: t.wallpapers?.home?.rendering || 'auto', opacity: levels?.[0] ?? t.wallpapers?.home?.opacity ?? 0.92 },
    chat: { src, rendering: t.wallpapers?.chat?.rendering || 'auto', opacity: levels?.[1] ?? t.wallpapers?.chat?.opacity ?? 0.18 },
  };
  const uri = await fetchAssetNow(src);
  if (uri) {
    const tone = await analyzeImageTone(uri);
    t.seeds = preserveSurfaceAlpha(synthesizePalette(tone.hue, tone.sat, tone.isBright), t.seeds);
  }
  setEditingTheme(t);
  syncActiveCards();
  syncChrome();
  syncPreview();
  await persistThemes(`已应用「${title}」`, true);
  void syncSidebarRasterIfNeeded(true);
}

async function removeCustom(src: string): Promise<void> {
  try {
    const res = await callServer<StudioState>('app_delete_asset', { src });
    assetCache.delete(src);
    state = { ...state!, ...res };
    toast('已移除');
    syncAll();
  } catch (err) { toast(err instanceof Error ? err.message : String(err), true); }
}

// ============================================================================
// Cinema Lightbox & Modals
// ============================================================================
function getCurrentGalleryEntries(): LightboxEntry[] {
  if (!state) return [];
  const favSet = new Set(state.favorites || []);
  const q = galleryQuery.trim().toLowerCase();
  const matches = (text: string) => !q || text.toLowerCase().includes(q);
  const custom = state.library.filter((a) => !a.builtin);
  const showCustom = galleryFilter === 'all' || galleryFilter === 'custom' || galleryFilter === 'favorites';
  const out: LightboxEntry[] = [];
  if (showCustom && colorFilter === 'all') {
    for (const a of custom) {
      if (galleryFilter === 'favorites' && !favSet.has(a.src)) continue;
      if (!matches(a.title)) continue;
      out.push({ kind: 'custom', id: a.src, src: a.src, title: a.title, subtitle: '我的自定义壁纸' });
    }
  }
  for (const p of state.presets) {
    if (galleryFilter === 'favorites' && !favSet.has(p.id)) continue;
    if (galleryFilter === 'live' && p.category !== 'live') continue;
    if (galleryFilter === 'custom') continue;
    if (galleryFilter === 'dark_tone' && p.mode !== 'dark') continue;
    if (galleryFilter === 'light_tone' && p.mode !== 'light') continue;
    if (galleryFilter === 'static' && p.animated) continue;
    if (galleryFilter === 'animated' && !p.animated) continue;
    if ((galleryFilter === 'rich' || galleryFilter === 'cosmos' || galleryFilter === 'nature' || galleryFilter === 'zen') && p.category !== galleryFilter) continue;
    if (!matchesColorTone(p, colorFilter)) continue;
    if (!matches(`${p.title} ${p.subtitle} ${labels[p.category as GalleryFilter] || ''}`)) continue;
    out.push({ kind: 'preset', id: p.id, src: p.src, title: p.title, subtitle: p.subtitle });
  }
  return out;
}

function openLightbox(entries: LightboxEntry[], startIdx = 0): void {
  if (!entries.length) return;
  let idx = Math.max(0, Math.min(entries.length - 1, startIdx));
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.innerHTML = `
    <img class="lightbox-img" alt=""/>
    <div class="lightbox-top"><button type="button" class="lb-btn" data-close>关闭  ×</button></div>
    ${entries.length > 1 ? `<button type="button" class="lightbox-nav lightbox-prev" aria-label="上一张">‹</button><button type="button" class="lightbox-nav lightbox-next" aria-label="下一张">›</button>` : ''}
    <div class="lightbox-dock">
      <div class="lightbox-meta"><h3></h3><p></p></div>
      <div class="lightbox-btns">
        <button type="button" class="lb-btn" data-lb-fav></button>
        <button type="button" class="lb-btn primary" data-lb-apply>设为壁纸</button>
      </div>
    </div>`;

  const img = dlg.querySelector<HTMLImageElement>('.lightbox-img')!;
  const h3 = dlg.querySelector('h3')!;
  const p = dlg.querySelector('p')!;
  const favBtn = dlg.querySelector<HTMLButtonElement>('[data-lb-fav]')!;
  const applyBtn = dlg.querySelector<HTMLButtonElement>('[data-lb-apply]')!;

  const show = async () => {
    const item = entries[idx];
    h3.textContent = item.title;
    p.textContent = `${item.subtitle} · ${idx + 1} / ${entries.length}`;
    if (item.kind === 'bing') {
      favBtn.style.display = 'none';
      img.style.opacity = '0.35';
      const uri = bingThumbCache.get(item.id) || (await action({ action: 'bingThumb', id: item.id }).then((r) => r.dataUri).catch(() => ''));
      if (uri) { bingThumbCache.set(item.id, uri); img.src = uri; }
      img.style.opacity = '1';
    } else {
      favBtn.style.display = '';
      const fav = Boolean(state?.favorites?.includes(item.id));
      favBtn.innerHTML = `${fav ? IC.starFilled : IC.star}${fav ? '已收藏' : '收藏'}`;
      img.style.opacity = '0.35';
      const uri = item.src ? await fetchAssetNow(item.src) : '';
      if (uri) img.src = uri;
      img.style.opacity = '1';
    }
  };

  const step = (delta: number) => { idx = (idx + delta + entries.length) % entries.length; void show(); };
  dlg.querySelector('.lightbox-prev')?.addEventListener('click', () => step(-1));
  dlg.querySelector('.lightbox-next')?.addEventListener('click', () => step(1));
  dlg.querySelector('[data-close]')!.addEventListener('click', () => dlg.close());
  favBtn.onclick = () => {
    const item = entries[idx];
    if (item.kind !== 'bing') void toggleFavorite(item.id).then(() => void show());
  };
  applyBtn.onclick = async () => {
    const item = entries[idx];
    applyBtn.disabled = true;
    applyBtn.textContent = '应用中…';
    try {
      if (item.kind === 'preset') await selectPreset(item.id);
      else if (item.kind === 'custom' && item.src) await selectCustom(item.src, item.title);
      else if (item.kind === 'bing') await applyBingWallpaper(item.id);
      dlg.close();
    } finally {
      applyBtn.disabled = false;
      applyBtn.textContent = '设为壁纸';
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  };
  dlg.addEventListener('keydown', onKey);
  dlg.onclose = () => dlg.remove();
  document.body.append(dlg);
  dlg.showModal();
  void show();
}

function openRenameModal(src: string, currentTitle: string): void {
  const dlg = document.createElement('dialog');
  dlg.className = 'mini-modal';
  dlg.innerHTML = `<h3>重命名壁纸</h3><input class="input" type="text" maxlength="40" value="${esc(currentTitle)}"/><div class="modal-actions"><button type="button" class="btn" data-cancel>取消</button><button type="button" class="btn btn-cta" data-ok>保存</button></div>`;
  const inp = dlg.querySelector<HTMLInputElement>('input')!;
  dlg.querySelector('[data-cancel]')!.addEventListener('click', () => dlg.close());
  const submit = async () => {
    const next = inp.value.trim();
    if (!next) return;
    try {
      const res = await action({ action: 'renameAsset', src, title: next });
      if (state && Array.isArray(res.library)) state.library = res.library;
      dlg.close(); toast('已重命名'); syncAll();
    } catch (e) { toast(String(e), true); }
  };
  dlg.querySelector('[data-ok]')!.addEventListener('click', () => void submit());
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') void submit(); });
  dlg.onclose = () => dlg.remove();
  document.body.append(dlg);
  dlg.showModal();
  inp.select();
}

async function openSnapshotModal(mode: 'export' | 'import'): Promise<void> {
  const dlg = document.createElement('dialog');
  dlg.className = 'mini-modal';
  if (mode === 'export') {
    let text = '';
    try { text = isStandalone ? JSON.stringify({ schema: 'wallpaper-studio-recipe/v2', demo: true }, null, 2) : (await action({ action: 'exportSnapshot' })).snapshot; }
    catch (e) { toast(String(e), true); return; }
    dlg.innerHTML = `<h3>导出工坊配方</h3><textarea readonly></textarea><div class="modal-actions"><button type="button" class="btn" data-copy>复制 JSON</button><button type="button" class="btn btn-cta" data-close>完成</button></div>`;
    const ta = dlg.querySelector('textarea')!; ta.value = text;
    dlg.querySelector('[data-copy]')!.addEventListener('click', () => {
      void navigator.clipboard?.writeText(text).then(() => toast('已复制到剪贴板')).catch(() => { ta.select(); toast('请按 Ctrl+C 复制'); });
    });
    dlg.querySelector('[data-close]')!.addEventListener('click', () => dlg.close());
  } else {
    dlg.innerHTML = `<h3>导入工坊配方</h3><textarea placeholder="粘贴导出的 Wallpaper Studio v2 JSON…"></textarea><div class="modal-actions"><button type="button" class="btn" data-close>取消</button><button type="button" class="btn btn-cta" data-apply>导入并应用</button></div>`;
    const ta = dlg.querySelector('textarea')!;
    dlg.querySelector('[data-close]')!.addEventListener('click', () => dlg.close());
    dlg.querySelector('[data-apply]')!.addEventListener('click', async () => {
      try {
        const res = await action({ action: 'importSnapshot', snapshot: ta.value });
        if (state) state = { ...state, ...res };
        dlg.close(); toast('已导入配方'); syncAll(); void syncSidebarRasterIfNeeded(true);
      } catch (e) { toast(String(e), true); }
    });
  }
  dlg.onclose = () => dlg.remove();
  document.body.append(dlg);
  dlg.showModal();
}

async function toggleFavorite(targetId: string): Promise<void> {
  if (!targetId || !state) return;
  const cur = state.favorites || [];
  const next = cur.includes(targetId) ? cur.filter((x) => x !== targetId) : [targetId, ...cur];
  state.favorites = next;
  syncFavVisual(targetId);
  if (!isStandalone) {
    try {
      const res = await action({ action: 'favorite', id: targetId });
      if (state && Array.isArray(res.favorites)) state.favorites = res.favorites;
      syncFavVisual(targetId);
    } catch (err) { state.favorites = cur; toast(String(err), true); syncFavVisual(targetId); }
  }
}

function syncFavVisual(targetId: string): void {
  if (!state) return;
  const isFav = (state.favorites || []).includes(targetId);
  document.querySelectorAll<HTMLButtonElement>(`[data-act="fav"][data-id="${CSS.escape(targetId)}"]`).forEach((btn) => {
    btn.classList.toggle('on', isFav);
    btn.innerHTML = isFav ? IC.starFilled : IC.star;
    btn.title = isFav ? '取消收藏' : '收藏';
  });
  const favChip = document.querySelector<HTMLElement>('.chip[data-v="favorites"]');
  if (favChip) {
    const cnt = (state.favorites || []).length;
    favChip.innerHTML = `${labels.favorites}${cnt > 0 ? `<em>${cnt}</em>` : ''}`;
  }
  if (activeTab === 'gallery' && galleryFilter === 'favorites') {
    const tiles = document.querySelector('.gallery > .tiles');
    if (tiles) { tiles.innerHTML = renderGalleryTiles(); bindWorkspace(document.querySelector('.workspace')!); observeThumbnails(); }
  }
}

function syncActiveCards(): void {
  if (!state) return;
  const activeHomeSrc = getEditingTheme().wallpapers?.home?.src;
  document.querySelectorAll<HTMLElement>('.photo-card[data-src], .photo-card[data-preset-src]').forEach((card) => {
    const cardSrc = card.dataset.src || card.dataset.presetSrc;
    card.classList.toggle('active', cardSrc === activeHomeSrc);
  });
}

// ============================================================================
// Pure Minimal Renderers
// ============================================================================
function esc(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function sw(checked: boolean, attrs: string): string {
  return `<label class="sw"><input type="checkbox" ${checked ? 'checked' : ''} ${attrs}/><span class="sw-track"></span></label>`;
}

function renderPreviewHtml(): string {
  const t = getEditingTheme();
  const s = t.seeds;
  const wp = t.wallpapers || {};
  const homeSrc = wp.home?.src;
  const chatSrc = wp.chat?.src;
  const colSrc = wp.chatColumn?.src;

  const homeUri = getCachedUri(homeSrc);
  const chatUri = getCachedUri(chatSrc);
  const colUri = getCachedUri(colSrc);
  if (homeSrc && !homeUri) enqueueAsset(homeSrc, true);
  if (chatSrc && !chatUri) enqueueAsset(chatSrc, true);
  if (colSrc && !colUri) enqueueAsset(colSrc, true);
  if (homeUri) updateAmbientBackdrop(homeUri);

  const sidebarBg = s.sidebar || s.background;
  const cardBg = s.card || s.background;
  const borderCol = s.border || 'rgba(148,163,184,0.18)';
  const cardBorder = s.cardBorder || borderCol;
  const visualDark = isDarkColor(s.background);
  const chatBlurOn = Boolean(chatSrc && chatSrc.includes('wp-chatblur-'));

  const paneContent =
    previewView === 'home'
      ? `<img class="stage-img stage-home-mask" data-asset-src="${esc(homeSrc || '')}" src="${esc(homeUri || '')}" style="opacity:${homeUri ? (wp.home?.opacity ?? 1) : 0};image-rendering:${wp.home?.rendering === 'pixelated' ? 'pixelated' : 'auto'};" alt=""/>
         <div class="stage-inner stage-home-inner">
           <div class="stage-greet" style="background:${visualDark ? 'rgba(9,13,18,0.54)' : 'rgba(255,255,255,0.78)'};color:${esc(s.foreground)};">今天想构建什么？</div>
           <div class="stage-input" style="background:${esc(cardBg)};border:1px solid ${esc(cardBorder)};color:${esc(s.foreground)};">
             <span style="opacity:0.55;">随时提问...</span>
             <span class="stage-send" style="background:${esc(s.primary)};color:${esc(s.primaryForeground)};">${IC.arrowUp}</span>
           </div>
         </div>`
      : `<img class="stage-img" data-asset-src="${esc(chatSrc || '')}" src="${esc(chatUri || '')}" style="opacity:${chatUri ? (wp.chat?.opacity ?? 1) : 0};image-rendering:${wp.chat?.rendering === 'pixelated' ? 'pixelated' : 'auto'};" alt=""/>
         ${colSrc ? `<div class="stage-col-layer"><img data-asset-src="${esc(colSrc)}" src="${esc(colUri || '')}" style="opacity:${colUri ? (wp.chatColumn?.opacity ?? 1) : 0};" alt=""/></div>` : ''}
         <div class="stage-inner stage-chat-inner">
           <div class="stage-bubble" style="background:${esc(cardBg)};border:1px solid ${esc(cardBorder)};color:${esc(s.foreground)};">侧栏与主窗融为一体，静谧工作</div>
           <div class="stage-reply" style="color:${esc(s.foreground)};">
             氛围预览 · <code style="color:${esc(s.codeForeground)};">${esc(state!.themeLabel)}</code>
             <div class="stage-code"><span style="color:${esc(t.syntax?.keyword || s.primary)};">opacity</span>: <span style="color:${esc(t.syntax?.number || s.codeForeground)};">${wp.chat?.opacity ?? 0.18}</span></div>
           </div>
         </div>`;

  const homeOp = wp.home?.opacity ?? 0.92;
  const chatOp = wp.chat?.opacity ?? 0.18;
  const sideSrc = homeSrc || chatSrc;
  const sideUri = getCachedUri(sideSrc);
  if (sideSrc && !sideUri) enqueueAsset(sideSrc, true);
  const sbVeilOn = Boolean(state!.windows && state!.sidebarVeil && (state!.sidebarOpacity ?? 0) > 0);
  const sbOpPct = state!.windows ? (state!.sidebarVeil ? (state!.sidebarOpacity ?? 24) : 0) : Math.round(splitHexAlpha(s.sidebar || s.background).alpha * 100);
  const sbPreviewOp = sbVeilOn ? (state!.sidebarOpacity ?? 24) / 100 : 0;
  const sbBlurPx = ((state!.sidebarBlur ?? 12) * 0.42).toFixed(1);

  return `
    <div class="stage" style="background:${esc(s.background)};">
      <div class="stage-side" style="background:${esc(sidebarBg)};border-right-color:${esc(borderCol)};">
        ${sideSrc ? `<img class="stage-side-img" data-asset-src="${esc(sideSrc)}" src="${esc(sideUri || '')}" style="opacity:${sideUri ? sbPreviewOp : 0};filter:blur(${sbBlurPx}px);" alt=""/>` : ''}
        <i style="background:${esc(s.primary)};"></i>
        <em class="stage-side-pill" style="background:${esc(cardBg)};border-color:${esc(cardBorder)};"></em>
        <span style="background:${esc(s.foreground)};"></span>
        <span style="background:${esc(s.foreground)};"></span>
        <span style="background:${esc(s.foreground)};"></span>
      </div>
      <div class="stage-pane" style="background:${esc(s.background)};">
        <button type="button" class="expand" title="展开预览（或按空格键）">⛶ 展开</button>
        <div class="stage-float-seg">
          <button type="button" data-act="pview" data-v="home" class="${previewView === 'home' ? 'on' : ''}">首页</button>
          <button type="button" data-act="pview" data-v="chat" class="${previewView === 'chat' ? 'on' : ''}">对话</button>
        </div>
        ${paneContent}
      </div>
    </div>

    <div class="quick-op">
      ${(previewView === 'home' ? homeSrc : chatSrc)?.includes('preset-live-') ? '<span class="live-hint">预览内移动鼠标互动 · 桌面自动播放</span>' : ''}
      <div class="quick-head">
        <strong class="current-title">${esc(state!.library.find((a) => a.src === homeSrc)?.title || '当前壁纸')}</strong>
        <div class="formulas" aria-label="一键氛围配方">
          ${FORMULAS.map((f) => `<button type="button" class="formula-btn" data-act="formula" data-v="${f.key}" title="一键应用「${f.label}」配方">${f.label}</button>`).join('')}
        </div>
      </div>
      <div class="qo-row">
        <span class="qo-lbl">首页透明度</span>
        <input class="range" type="range" min="0.05" max="1" step="0.01" value="${homeOp}" data-act="q-op" data-s="home" ${!wp.home?.src ? 'disabled' : ''}/>
        <span class="pct" data-op-readout="home">${wp.home?.src ? `${Math.round(homeOp * 100)}%` : '关'}</span>
      </div>
      <div class="qo-row">
        <span class="qo-lbl">对话透明度</span>
        <input class="range" type="range" min="0.05" max="1" step="0.01" value="${chatOp}" data-act="q-op" data-s="chat" ${!wp.chat?.src ? 'disabled' : ''}/>
        <span class="pct" data-op-readout="chat">${wp.chat?.src ? `${Math.round(chatOp * 100)}%` : '关'}</span>
      </div>
      <div class="qo-row">
        <span class="qo-lbl">${state!.windows ? '侧栏透明度' : '侧栏底色'}</span>
        <input class="range" type="range" min="0" max="${state!.windows ? 55 : 100}" step="1" value="${sbOpPct}" data-act="q-sb" ${state!.windows && !sideSrc ? 'disabled' : ''}/>
        <span class="pct" data-op-readout="sidebar">${state!.windows ? (sbOpPct > 0 ? `${sbOpPct}%` : '关') : `${sbOpPct}%`}</span>
      </div>
      <div class="quick-pills">
        <button type="button" class="pill-toggle ${chatBlurOn ? 'on' : ''}" data-act="chat-blur" title="首页保持高清，对话区自动切换为柔焦毛玻璃版提升阅读清晰度">
          <span class="pill-dot"></span>对话柔焦版
        </button>
        <button type="button" class="pill-toggle" data-act="open-lb-cur" title="全屏沉浸灯箱浏览（Space）">
          ${IC.zoom}灯箱浏览
        </button>
      </div>
    </div>

    ${!state!.syncGlobal ? `<div class="footnote">正在单独编辑${activeMode === 'dark' ? '深色' : '浅色'}主题</div>` : ''}
  `;
}

function renderGalleryTiles(): string {
  const activeHomeSrc = getEditingTheme().wallpapers?.home?.src;
  const favSet = new Set(state!.favorites || []);
  const entries = getCurrentGalleryEntries();

  if (!entries.length) {
    const emptyText = galleryFilter === 'favorites'
      ? '还没有收藏壁纸，悬停任意壁纸点击星标即可收藏'
      : galleryQuery.trim() ? `未找到包含「${esc(galleryQuery.trim())}」的壁纸` : '当前筛选下暂无壁纸';
    return `<div class="empty-note">${emptyText}</div>`;
  }

  const cards = entries.map((e, idx) => {
    const uri = getCachedUri(e.src);
    const active = activeHomeSrc === e.src;
    const fav = favSet.has(e.id);
    if (e.kind === 'custom') {
      return `
        <div class="photo-card ${active ? 'active' : ''} ${uri ? 'loaded' : ''}" data-act="pick-custom" data-src="${esc(e.src || '')}" data-title="${esc(e.title)}" role="button" tabindex="0">
          <img data-asset-src="${esc(e.src || '')}" src="${esc(uri || '')}" style="opacity:${uri ? 1 : 0};" alt="${esc(e.title)}"/>
          <div class="photo-scrim"></div>
          <span class="photo-title">${esc(e.title)}</span>
          <button type="button" class="photo-act-btn photo-zoom" data-act="lb-gal" data-idx="${idx}" title="全屏灯箱预览">${IC.zoom}</button>
          <button type="button" class="photo-act-btn photo-fav ${fav ? 'on' : ''}" data-act="fav" data-id="${esc(e.id)}" title="${fav ? '取消收藏' : '收藏'}">${fav ? IC.starFilled : IC.star}</button>
          <span class="photo-check">${IC.check}</span>
          <button type="button" class="photo-act-btn photo-del" data-act="del-custom" data-src="${esc(e.src || '')}" title="删除">${IC.x}</button>
          <button type="button" class="photo-act-btn photo-ren" data-act="ren-custom" data-src="${esc(e.src || '')}" data-title="${esc(e.title)}" title="重命名">${IC.edit}</button>
        </div>`;
    }
    const p = state!.presets.find((x) => x.id === e.id)!;
    return `
      <div class="photo-card ${active ? 'active' : ''} ${uri ? 'loaded' : ''}" data-act="pick-preset" data-id="${esc(p.id)}" data-preset-src="${esc(p.src)}" role="button" tabindex="0">
        <img data-asset-src="${esc(p.src)}" src="${esc(uri || '')}" style="opacity:${uri ? 1 : 0};" alt="${esc(p.title)}"/>
        <div class="photo-scrim"></div>
        ${p.animated ? `<span class="photo-anim">${p.category === 'live' ? '互动' : '动态'}</span>` : ''}
        <button type="button" class="photo-act-btn photo-zoom" data-act="lb-gal" data-idx="${idx}" title="全屏灯箱预览">${IC.zoom}</button>
        <button type="button" class="photo-act-btn photo-fav ${fav ? 'on' : ''}" data-act="fav" data-id="${esc(p.id)}" title="${fav ? '取消收藏' : '收藏'}">${fav ? IC.starFilled : IC.star}</button>
        <span class="photo-title">${esc(p.title)}</span>
        <span class="photo-check">${IC.check}</span>
      </div>`;
  }).join('');

  return `${cards}${!galleryQuery.trim() && colorFilter === 'all' ? `<button type="button" class="photo-add" data-act="tab" data-v="discover">${IC.spark}<span>必应每日 4K 大片</span></button>` : ''}`;
}

function renderGallery(): string {
  const allPresets = state!.presets;
  const custom = state!.library.filter((a) => !a.builtin);
  const favCount = (state!.favorites || []).length;
  return `
    <div class="gallery-toolbar">
      <div class="search-row">
        <span class="search-ic">${IC.search}</span>
        <input id="gallerySearch" class="search-input" type="search" value="${esc(galleryQuery)}" placeholder="搜索壁纸名称、风格，或 Ctrl+V 直接粘贴图片…" aria-label="搜索壁纸"/>
        ${galleryQuery ? `<button type="button" class="search-clear" data-act="clear-search" aria-label="清空搜索">${IC.x}</button>` : ''}
      </div>
      <div class="color-dots" role="group" aria-label="按色系筛选">
        ${COLOR_DOTS.map((d) => `<button type="button" class="cdot ${d.key === 'all' ? 'cdot-all' : ''} ${colorFilter === d.key ? 'on' : ''}" ${d.bg ? `style="background:${d.bg};"` : ''} data-act="cfilter" data-v="${d.key}" title="${d.title}" aria-pressed="${colorFilter === d.key}"></button>`).join('')}
      </div>
    </div>
    <div class="filter-bar">
      ${filterOrder.map((key) => `<button type="button" class="chip ${galleryFilter === key ? 'on' : ''}" data-act="gfilter" data-v="${key}" aria-pressed="${galleryFilter === key}" title="拖动排序 · Alt + ← / →">${labels[key]}${key === 'all' ? `<em>${allPresets.length + custom.length}</em>` : key === 'favorites' && favCount > 0 ? `<em>${favCount}</em>` : ''}</button>`).join('')}
    </div>
    <div class="gallery" tabindex="0" aria-label="壁纸列表" data-filter="${galleryFilter}"><div class="tiles">${renderGalleryTiles()}</div></div>
  `;
}

function renderDiscover(): string {
  if (bingList === undefined) return `<p class="empty-note">正在连接必应全球每日 4K 图库…</p>`;
  if (!bingList.length) {
    return `<div class="empty-note">暂未获取到必应每日美图，请检查网络后重试<br/><br/><button type="button" class="btn" data-act="bing-refresh">重新加载</button></div>`;
  }
  const hero = bingList[0];
  const heroUri = bingThumbCache.get(hero.id);
  const rest = bingList.slice(1);
  return `
    <div class="bing-bar">
      <div style="display:flex;align-items:center;gap:10px;">
        <strong>必应全球每日 4K</strong>
        <button type="button" class="btn-link" data-act="bing-refresh">↻ 刷新</button>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span style="font-size:13px;color:var(--ink-2);">每日自动同步今日美图</span>
        ${sw(!!state!.bingDaily, 'data-act="bing-daily"')}
      </div>
    </div>

    <div class="bing-hero">
      <img data-bing-id="${esc(hero.id)}" src="${esc(heroUri || '')}" style="opacity:${heroUri ? 1 : 0};" alt="${esc(hero.title)}"/>
      <div class="bing-hero-overlay">
        <div class="bing-hero-top">
          <span class="bing-pill">今日推荐 · ${esc(hero.date)}</span>
          <button type="button" class="bing-pill" style="cursor:pointer;" data-act="lb-bing" data-idx="0">⛶ 预览</button>
        </div>
        <div class="bing-hero-bot">
          <div class="bing-hero-text">
            <h3>${esc(hero.title)}</h3>
            <p>${esc(hero.story)}</p>
          </div>
          <button type="button" class="btn btn-cta" data-act="bing-apply" data-id="${esc(hero.id)}">设为壁纸</button>
        </div>
      </div>
    </div>

    <div class="tiles">
      ${rest.map((item, i) => {
        const uri = bingThumbCache.get(item.id);
        return `
          <div class="photo-card ${uri ? 'loaded' : ''}" data-act="bing-apply" data-id="${esc(item.id)}" role="button" tabindex="0" title="${esc(item.story)}">
            <img data-bing-id="${esc(item.id)}" src="${esc(uri || '')}" style="opacity:${uri ? 1 : 0};" alt="${esc(item.title)}"/>
            <div class="photo-scrim"></div>
            <button type="button" class="photo-act-btn photo-zoom" style="right:8px;" data-act="lb-bing" data-idx="${i + 1}" title="全屏预览">${IC.zoom}</button>
            <span class="bing-card-sub">${esc(item.date)}</span>
            <span class="photo-title">${esc(item.title)}</span>
          </div>`;
      }).join('')}
    </div>
  `;
}

function renderUpload(): string {
  const subNav = `
    <div class="seg sub-nav">
      ${([['file', '本地图片'], ['folder', '本地文件夹'], ['url', '图片链接'], ['create', '动态创作']] as const)
        .map(([k, n]) => `<button type="button" class="${uploadSubTab === k ? 'on' : ''}" data-act="utab" data-v="${k}">${n}</button>`).join('')}
    </div>`;

  if (uploadSubTab === 'create') {
    const svg = buildCustomSvg(genConfig);
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    return `${subNav}
      <div class="create-stage">
        <img id="genPreviewImg" src="${dataUri}" alt="定制壁纸预览"/>
        <span class="create-badge">纯矢量 4K 动态 SVG · 约 ${(svg.length / 1024).toFixed(1)} KiB</span>
      </div>
      <div class="group">
        <div class="row-stack">
          <div class="row-top"><span class="row-label">艺术风格</span><button type="button" class="btn-link" data-act="gen-rand">随机灵感</button></div>
          <div class="seg" style="width:100%;">
            ${GEN_STYLES.map((s) => `<button type="button" style="flex:1;" class="${genConfig.style === s.key ? 'on' : ''}" data-act="gen-style" data-v="${s.key}">${s.label}</button>`).join('')}
          </div>
        </div>
        <div class="row-stack">
          <span class="row-label">配色配方</span>
          <div class="recipe-grid">
            ${GEN_RECIPES.map((r, idx) => `<button type="button" class="recipe-pill ${genConfig.bg === r.bg && genConfig.c1 === r.c1 ? 'on' : ''}" data-act="gen-recipe" data-v="${idx}"><span class="recipe-dot" style="background:linear-gradient(135deg,${r.bg} 35%,${r.c1} 70%,${r.c2});"></span>${r.name}</button>`).join('')}
          </div>
        </div>
        <div class="row">
          <div class="orbs">
            ${([['bg', '底色'], ['c1', '主光'], ['c2', '辅光']] as const).map(([k, n]) => `
              <div class="orb-item"><span class="orb" style="background:${esc(genConfig[k])};"><input type="color" value="${esc(genConfig[k])}" data-act="gen-color" data-k="${k}"/></span><span class="orb-label">${n}</span></div>`).join('')}
          </div>
          <div class="seg">
            ${([['still', '静止'], ['calm', '舒缓'], ['flow', '灵动']] as const).map(([k, n]) => `<button type="button" class="${genConfig.motion === k ? 'on' : ''}" data-act="gen-motion" data-v="${k}">${n}</button>`).join('')}
          </div>
        </div>
        <div class="row-stack">
          <div class="row-top"><span class="row-label">柔雾氛围</span><span class="pct" data-gen-soft>${Math.round(genConfig.softness * 100)}%</span></div>
          <div class="slider-row"><input class="range" type="range" min="30" max="100" step="1" value="${Math.round(genConfig.softness * 100)}" data-act="gen-soft"/></div>
        </div>
        <div class="row">
          <div class="field-row" style="width:100%;">
            <input id="genTitle" class="input" type="text" maxlength="32" value="${esc(genConfig.title)}" placeholder="作品名称…"/>
            <button type="button" class="btn btn-cta" data-act="gen-apply">生成并应用</button>
          </div>
        </div>
      </div>`;
  }

  if (uploadSubTab === 'folder') {
    const cards = folderList
      ? folderList.map((f) => {
          const uri = folderThumbCache.get(f.id);
          return `<div class="photo-card ${uri ? 'loaded' : ''}" data-act="folder-apply" data-id="${esc(f.id)}" role="button" tabindex="0">
            <img data-folder-id="${esc(f.id)}" src="${esc(uri || '')}" style="opacity:${uri ? 1 : 0};" alt="${esc(f.title)}"/>
            <div class="photo-scrim"></div>
            <span class="photo-title">${esc(f.title)}</span>
          </div>`;
        }).join('') || `<div class="empty-note">该文件夹下未找到 4 MiB 以内的 PNG / JPG / WebP / SVG 图片</div>`
      : `<div class="empty-note">输入本地壁纸文件夹路径（如 <code>D:\\Wallpapers</code>），一键扫描浏览</div>`;
    return `${subNav}
      <div class="group"><div class="row">
        <div class="field-row" style="width:100%;">
          <input id="folderInput" class="input" type="text" value="${esc(state!.localFolder || '')}" placeholder="输入本机壁纸文件夹路径…"/>
          <button type="button" class="btn btn-cta" data-act="scan-folder">扫描文件夹</button>
        </div>
      </div></div>
      <div class="tiles">${cards}</div>`;
  }

  if (uploadSubTab === 'url') {
    return `${subNav}
      <div class="group">
        <div class="row-stack">
          <span class="row-label">从网络图片链接直接导入（HTTPS）</span>
          <div class="field-row">
            <input id="remoteUrlInput" class="input" type="url" placeholder="https://example.com/wallpaper.jpg"/>
            <button type="button" class="btn btn-cta" data-act="import-url">下载并应用</button>
          </div>
        </div>
        <div class="row"><span class="row-label" style="color:var(--ink-2);font-weight:400;">也可在工坊任意页面按 Ctrl+V 直接粘贴图片或链接</span></div>
      </div>`;
  }

  if (pendingPhoto) {
    const filterCss = FILM_FILTERS.find((f) => f.key === pendingPhoto!.filter)?.css || 'none';
    const imgFilter = [filterCss !== 'none' ? filterCss : '', pendingPhoto.blur > 0 ? `blur(${pendingPhoto.blur}px)` : ''].filter(Boolean).join(' ') || 'none';
    const dimAlpha = (pendingPhoto.dim / 100) * 0.65;
    return `${subNav}
      <div id="prepStage" class="prep-stage">
        <img id="prepImg" src="${esc(pendingPhoto.objectUrl)}" style="filter:${imgFilter};object-position:${pendingPhoto.focusX}% ${pendingPhoto.focusY}%;transform:scale(${(pendingPhoto.zoom * (pendingPhoto.blur > 0 ? 1.07 : 1)).toFixed(3)});" alt="构图与调色预览"/>
        <div id="prepVig" class="prep-vignette" style="background:radial-gradient(circle at 50% 50%, rgba(6,10,16,${dimAlpha.toFixed(2)}) 0%, rgba(4,8,14,${Math.min(0.85, dimAlpha * 1.45).toFixed(2)}) 100%);"></div>
        <span class="prep-hint">拖动画面调整取景焦点</span>
      </div>
      ${uploadProgress.active ? `<div class="progress"><div style="width:${uploadProgress.pct}%;"></div></div>` : ''}
      <div class="group">
        <div class="row-stack">
          <div class="row-top"><span class="row-label">构图缩放</span><span class="pct" data-prep-r="zoom">${pendingPhoto.zoom.toFixed(2)}×</span></div>
          <div class="slider-row"><input class="range" type="range" min="1" max="2.2" step="0.05" value="${pendingPhoto.zoom}" data-act="prep-zoom"/></div>
        </div>
        <div class="row-stack">
          <div class="row-top"><span class="row-label">柔焦毛玻璃</span><span class="pct" data-prep-r="blur">${pendingPhoto.blur}px</span></div>
          <div class="slider-row"><input class="range" type="range" min="0" max="18" step="1" value="${pendingPhoto.blur}" data-act="prep-blur"/></div>
        </div>
        <div class="row-stack">
          <div class="row-top"><span class="row-label">暗角压暗</span><span class="pct" data-prep-r="dim">${pendingPhoto.dim}%</span></div>
          <div class="slider-row"><input class="range" type="range" min="0" max="55" step="1" value="${pendingPhoto.dim}" data-act="prep-dim"/></div>
        </div>
        <div class="row-stack">
          <span class="row-label">氛围滤镜</span>
          <div class="seg" style="width:100%;">
            ${FILM_FILTERS.map((f) => `<button type="button" style="flex:1;" class="${pendingPhoto!.filter === f.key ? 'on' : ''}" data-act="prep-filter" data-v="${f.key}">${f.label}</button>`).join('')}
          </div>
        </div>
        <div class="row">
          <div class="field-row" style="width:100%;">
            <input id="prepTitle" class="input" type="text" maxlength="40" value="${esc(pendingPhoto.title)}" placeholder="壁纸名称…"/>
            <button type="button" class="btn" data-act="prep-cancel">取消</button>
            <button type="button" class="btn btn-cta" data-act="prep-commit">保存并应用</button>
          </div>
        </div>
      </div>`;
  }

  return `${subNav}
    <div id="dropzone" class="drop" role="button" tabindex="0">
      <div class="drop-circle">${IC.upload}</div>
      <div class="drop-title">点击、拖入图片，或按 Ctrl+V 直接粘贴</div>
      <div class="drop-sub">支持 PNG · JPG · WebP · SVG（自动压缩并支持焦点裁剪与柔焦调色）</div>
      <input id="fileInput" type="file" accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml" class="hidden"/>
    </div>
    ${uploadProgress.active ? `<div class="progress"><div style="width:${uploadProgress.pct}%;"></div></div>` : ''}
    <div class="group">
      <div class="row"><span class="row-label">上传前打开构图裁剪与柔焦调色</span>${sw(uploadOptions.tuneBeforeUpload, 'data-act="uopt" data-k="tuneBeforeUpload"')}</div>
      <div class="row"><span class="row-label">导入后立即应用</span>${sw(uploadOptions.applyNow, 'data-act="uopt" data-k="applyNow"')}</div>
      <div class="row"><span class="row-label">自动提取主题配色</span>${sw(uploadOptions.autoPalette, 'data-act="uopt" data-k="autoPalette"')}</div>
      <div class="row">
        <div class="field-row" style="width:100%;">
          <input id="localPath" class="input" type="text" placeholder="或粘贴本机单张图片路径…"/>
          <button type="button" class="btn btn-cta" data-act="import-path">导入</button>
        </div>
      </div>
    </div>`;
}

// Wallpaper Engine Browser
let orderSave = Promise.resolve();
const orderKey = 'wallpaper-studio:order';
function saveOrder(order: GalleryFilter[]) {
  const prev = filterOrder.slice();
  filterOrder = order;
  orderSave = orderSave.then(async () => {
    if (isStandalone) localStorage.setItem(orderKey, JSON.stringify(order));
    else await action({ action: 'sort', order });
  }).catch(() => { filterOrder = prev; toast('分类顺序保存失败，请重试', true); renderWorkspace(); });
}

let engineItems: any[] | undefined;
let enginePage = 0;
async function readEngine() {
  if (isStandalone) {
    engineItems = CURATED_PRESETS.slice(0, 12).map((p, i) => ({ id: String(i), label: '示例', title: p.title, type: i % 3 === 0 ? 'scene' : i % 3 === 1 ? 'video' : 'web', ext: '.gif' }));
    return;
  }
  engineItems = undefined;
  try { engineItems = (await action({ action: 'engine' })).items; }
  catch { engineItems = []; toast('未能读取 Steam 壁纸库', true); }
  if (activeTab === 'engine') renderWorkspace();
}
const engineCache = new Map<string, string>();
const medium = (item: any) => item.type === 'scene' ? '场景' : item.type === 'video' ? '视频' : '网页';
function getFilteredEngineItems(): any[] {
  if (!engineItems) return [];
  const q = engineQuery.trim().toLowerCase();
  return engineItems.filter((item) => {
    if (engineType !== 'all' && item.type !== engineType) return false;
    if (q && !String(item.title || '').toLowerCase().includes(q) && !String(item.label || '').toLowerCase().includes(q)) return false;
    return true;
  });
}
function renderEngineListHtml(): string {
  const filtered = getFilteredEngineItems();
  const maxPage = Math.max(0, Math.ceil(filtered.length / 12) - 1);
  if (enginePage > maxPage) enginePage = maxPage;
  const list = filtered.slice(enginePage * 12, enginePage * 12 + 12);
  return list.map((item) => `
    <button class="engine-card" data-engine="${item.id}" data-act="details" title="${esc(item.title)}">
      <img alt="" loading="lazy"><span>${medium(item)}</span><b>${esc(item.title)}</b>
    </button>`).join('') || `<div class="empty-note">${engineQuery.trim() ? `未找到「${esc(engineQuery.trim())}」相关项目` : '未找到带封面的本机项目'}</div>`;
}
function renderEngine(): string {
  if (!engineItems) return '<p class="empty-note">正在读取本机 Wallpaper Engine…</p>';
  const filtered = getFilteredEngineItems();
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  if (enginePage >= pages) enginePage = pages - 1;
  return `<div class="engine-bar">
    <strong>Wallpaper Engine</strong><span data-engine-count>${filtered.length} 款</span>
    <button title="刷新图库" class="chip" data-act="engine-refresh">↻</button>
    <button title="上一页" class="chip" data-act="engine-back" ${enginePage ? '' : 'disabled'}>‹</button>
    <span data-engine-page>${enginePage + 1} / ${pages}</span>
    <button title="下一页" class="chip" data-act="engine-next" ${(enginePage + 1) * 12 >= filtered.length ? 'disabled' : ''}>›</button></div>
    <div class="engine-controls">
      <div class="search-row">
        <span class="search-ic">${IC.search}</span>
        <input id="engineSearch" class="search-input" type="search" value="${esc(engineQuery)}" placeholder="搜索本机项目…" aria-label="搜索本机壁纸项目"/>
        ${engineQuery ? `<button type="button" class="search-clear" data-act="clear-engine-search" aria-label="清空搜索">${IC.x}</button>` : ''}
      </div>
      <div class="engine-types">
        ${([['all', '全部'], ['scene', '场景'], ['video', '视频'], ['web', '网页']] as const).map(([k, n]) => `<button type="button" class="chip ${engineType === k ? 'on' : ''}" data-act="etype" data-v="${k}">${n}</button>`).join('')}
      </div>
    </div>
    ${state?.linked ? `<div class="live-bar"><b>全窗联动中</b><button data-act="live-off" class="engine-action">停止联动</button></div>` : ''}
    <div class="gallery" data-filter="engine"><div class="tiles engine-tiles">${renderEngineListHtml()}</div></div>`;
}
async function engineImage(id: string) {
  if (isStandalone) return '../' + CURATED_PRESETS[Number(id)].src;
  if (!engineCache.has(id)) {
    const r = await action({ action: 'preview', id });
    if (engineCache.size >= 24) engineCache.delete(engineCache.keys().next().value!);
    engineCache.set(id, r.dataUri);
  }
  return engineCache.get(id)!;
}
function engineDetails(item: any) {
  const box = document.createElement('dialog');
  box.className = 'engine-detail'; box.dataset.engine = item.id;
  const still = item.video || item.ext === '.gif' ? 'still' : 'import';
  const motion = item.video || item.ext === '.gif' ? 'clip' : 'pan';
  const wp = getEditingTheme().wallpapers;
  box.innerHTML = `<div class="engine-hero"><img alt=""><button aria-label="返回" class="detail-close">×</button></div>
  <section><small>${item.label} · ${medium(item)}</small><h2>${esc(item.title)}</h2>
  <div class="seg"><button data-mode="live">实时联动</button><button data-mode="${still}">静态</button><button data-mode="${motion}">轻量动态</button></div>
  <p></p>
  ${(['home', 'chat'] as const).map((k) => `<label class="qo-row">${k === 'home' ? '首页' : '对话'}透明度<input type="range" class="range" data-key="${k}" min="5" max="100" value="${Math.round((wp?.[k]?.opacity ?? (k === 'home' ? 0.92 : 0.16)) * 100)}"><output></output></label>`).join('')}
  <div class="detail-footer"><button data-v="nativePreview">原作预览</button><button data-v="desktop">设为桌面</button><button class="primary">应用到工坊</button></div></section>`;
  const primary = box.querySelector<HTMLButtonElement>('.primary')!;
  const change = (value: string) => {
    primary.dataset.v = value;
    primary.textContent = value === 'live' ? '全窗口联动' : '应用到工坊';
    box.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
      const home = input.dataset.key === 'home';
      input.max = value === 'live' ? (home ? '90' : '50') : '100';
      input.value = String(value === 'live' ? (home ? state?.alpha || 60 : state?.reading || 18) : Math.round((home ? wp?.home?.opacity ?? 0.92 : wp?.chat?.opacity ?? 0.16) * 100));
      input.nextElementSibling!.textContent = input.value + '%';
    });
    box.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === value));
    box.querySelector('p')!.textContent = value === 'live' ? '引擎实时渲染整个窗口。默认点击穿透，按住 Alt 与原作交互。切到其他应用时隐藏。' : value === still ? (item.video ? '提取视频首帧。' : '使用项目封面的静态画面。') : item.video ? '截取开头 4 秒，静音循环播放。' : motion === 'clip' ? '使用项目的 GIF 动态封面，不含原场景脚本。' : '让静态封面缓慢推近和拉远。';
  };
  box.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) => (b.onclick = () => change(b.dataset.mode!)));
  change('live');
  box.querySelectorAll<HTMLInputElement>('input').forEach((input) => { const update = () => { input.nextElementSibling!.textContent = input.value + '%'; }; input.oninput = update; update(); });
  box.querySelectorAll<HTMLButtonElement>('.detail-footer button').forEach((b) => (b.onclick = () => void importEngine(b)));
  box.querySelector<HTMLButtonElement>('.detail-close')!.onclick = () => box.close();
  box.onclose = () => box.remove();
  document.body.append(box);
  box.showModal();
  void engineImage(item.id).then((uri) => (box.querySelector('img')!.src = uri)).catch(() => {});
}
async function importEngine(button: HTMLElement) {
  const id = button.closest<HTMLElement>('[data-engine]')!.dataset.engine;
  const op = button.dataset.v;
  if (op === 'desktop' && button.dataset.confirm !== 'yes') {
    button.dataset.confirm = 'yes'; button.textContent = '确认更改 Windows 桌面';
    setTimeout(() => { button.dataset.confirm = ''; button.textContent = '设为桌面'; }, 4500);
    return;
  }
  const label = op === 'desktop' ? '设为桌面' : button.textContent;
  button.dataset.confirm = ''; button.textContent = '处理中…'; button.setAttribute('disabled', '');
  try {
    if (op === 'live') {
      const box = button.closest('dialog')!;
      const v = (k: string) => Number(box.querySelector<HTMLInputElement>('[data-key="' + k + '"]')!.value);
      const alpha = v('home'), reading = v('chat');
      await action({ action: op, id, alpha, reading });
      Object.assign(state!, { linked: true, alpha, reading });
      box.close(); renderWorkspace(); toast('全窗口联动已开启'); return;
    }
    const result = await action({ action: op, id });
    if (op === 'nativePreview') { button.closest('dialog')!.querySelector('p')!.textContent = '已请求 Wallpaper Engine 在独立窗口预览原作。'; return; }
    if (op === 'desktop') { button.closest('dialog')?.close(); toast('已向 Wallpaper Engine 发送切换请求'); return; }
    state!.library = result.library;
    const box = button.closest('dialog')!;
    const read = (k: string) => Number(box.querySelector<HTMLInputElement>('[data-key="' + k + '"]')!.value) / 100;
    await selectCustom(result.asset.src, result.asset.title, [read('home'), read('chat')]);
    box.close();
  } catch (e) {
    const msg = button.closest('dialog')?.querySelector('p');
    if (msg) msg.textContent = String(e); else toast(String(e), true);
  } finally { button.textContent = label; button.removeAttribute('disabled'); }
}

function renderSurfaceRow(key: 'home' | 'chat' | 'chatColumn', label: string, defOp: number): string {
  const cfg = getEditingTheme().wallpapers?.[key];
  const on = Boolean(cfg && cfg.src);
  const op = cfg?.opacity ?? defOp;
  const curSrc = cfg?.src || state!.library[0]?.src || '';
  const opts = state!.library.map((a) => `<option value="${esc(a.src)}" ${a.src === curSrc ? 'selected' : ''}>${esc(a.title)}</option>`).join('');
  return `
    <div class="row-stack">
      <div class="row-top">
        <span class="row-label">${label}</span>
        <div style="display:flex;align-items:center;gap:8px;">
          ${on ? `<select class="mini-select" data-act="s-src" data-s="${key}">${opts}</select>` : ''}
          ${sw(on, `data-act="s-on" data-s="${key}"`)}
        </div>
      </div>
      ${on ? `<div class="slider-row"><input class="range" type="range" min="0.05" max="1" step="0.01" value="${op}" data-act="s-op" data-s="${key}"/><span class="pct">${Math.round(op * 100)}%</span></div>` : ''}
    </div>`;
}

const effects = ['暖金星尘', '水波涟漪', '樱落微风', '林间萤火', '行星环绕', '焰尾流星', '薄荷气泡', '紫藤旋涡', '金色烟花', '初雪斜落', '霓虹光圈', '双生流光'];
const hues = ['ffbd72', '51cfff', 'fc90bd', 'b9fa79', '9f98ff', 'ff6645', '7ee6da', 'e1c5ff', 'ffc635', 'a4ccff', 'ef77ff', '5ce8ff'];

function renderCustomize(): string {
  const s = getEditingTheme().seeds;
  const orbs: Array<{ k: keyof AntigravityTheme['seeds']; n: string }> = [
    { k: 'background', n: '背景' }, { k: 'foreground', n: '文字' }, { k: 'primary', n: '主色' },
    { k: 'sidebar', n: '侧栏' }, { k: 'card', n: '卡片' }, { k: 'codeForeground', n: '代码' },
  ];
  const badContrast = ratio(s.foreground, s.background) < 4.5 || ratio(s.primaryForeground, s.primary) < 4.5;
  const sbAlphaPct = Math.round(splitHexAlpha(s.sidebar || s.background).alpha * 100);
  const cardAlphaPct = Math.round(splitHexAlpha(s.card || s.background).alpha * 100);
  const sbVeilOn = Boolean(state!.windows && state!.sidebarVeil);
  const sbVeilOp = state!.sidebarOpacity ?? 24;
  const sbWidth = state!.sidebarWidth ?? 260;
  const sbBlur = state!.sidebarBlur ?? 12;
  const sbMode = state!.sidebarMode || 'always';

  const sh = state!.shuffle || { enabled: false, intervalMinutes: 60, pool: 'all' };
  const circ = state!.circadian || { enabled: false, dayPresetId: 'preset-cloud-sea', nightPresetId: 'preset-starry-coast', dayStartHour: 7, nightStartHour: 19 };
  const lightOpts = state!.presets.filter((p) => p.mode === 'light').map((p) => `<option value="${esc(p.id)}" ${p.id === circ.dayPresetId ? 'selected' : ''}>${esc(p.title)}</option>`).join('');
  const darkOpts = state!.presets.filter((p) => p.mode === 'dark').map((p) => `<option value="${esc(p.id)}" ${p.id === circ.nightPresetId ? 'selected' : ''}>${esc(p.title)}</option>`).join('');

  return `
    ${state!.linked ? `<div class="group"><div class="live-bar"><b>全窗口联动</b><button class="engine-action" data-act="live-off">停止联动</button></div>
      ${(['alpha', 'reading'] as const).map((k) => `<label class="qo-row">${k === 'alpha' ? '首页强度' : '阅读强度'}<input type="range" class="range" data-act="live-level" data-v="${k}" min="5" max="${k === 'alpha' ? 90 : 50}" value="${state![k]}"><output>${state![k]}%</output></label>`).join('')}</div>` : ''}

    <div class="group">
      <div class="group-title">侧栏与界面通透</div>
      ${state!.windows ? `
      <div class="row-stack">
        <div class="row-top">
          <span class="row-label">侧栏壁纸透显</span>
          <div style="display:flex;align-items:center;gap:8px;">
            ${sbVeilOn ? `<div class="seg"><button type="button" data-act="sb-mode" data-v="always" class="${sbMode === 'always' ? 'on' : ''}">全窗</button><button type="button" data-act="sb-mode" data-v="home" class="${sbMode === 'home' ? 'on' : ''}">仅首页</button></div>` : ''}
            ${sw(sbVeilOn, 'data-act="sb-on"')}
          </div>
        </div>
        ${sbVeilOn ? `
          <div class="slider-row"><span class="sub-lbl">透显度</span><input class="range" type="range" min="5" max="55" step="1" value="${Math.max(5, sbVeilOp)}" data-act="sb-op"/><span class="pct" data-sb-readout="op">${Math.max(5, sbVeilOp)}%</span></div>
          <div class="slider-row"><span class="sub-lbl">毛玻璃</span><input class="range" type="range" min="0" max="28" step="1" value="${sbBlur}" data-act="sb-blur"/><span class="pct" data-sb-readout="blur">${sbBlur}px</span></div>
          <div class="slider-row"><span class="sub-lbl">侧栏宽</span><input class="range" type="range" min="180" max="420" step="2" value="${sbWidth}" data-act="sb-w"/><span class="pct" data-sb-readout="w">${sbWidth}px</span></div>
        ` : ''}
      </div>` : ''}
      <div class="row-stack">
        <div class="row-top"><span class="row-label">侧栏底色不透明度</span><span class="pct" data-surface-readout="sidebar">${sbAlphaPct}%</span></div>
        <div class="slider-row"><input class="range" type="range" min="0" max="100" step="1" value="${sbAlphaPct}" data-act="sb-alpha"/></div>
      </div>
      <div class="row-stack">
        <div class="row-top"><span class="row-label">卡片与按钮不透明度</span><span class="pct" data-surface-readout="card">${cardAlphaPct}%</span></div>
        <div class="slider-row"><input class="range" type="range" min="45" max="100" step="1" value="${cardAlphaPct}" data-act="card-alpha"/></div>
      </div>
    </div>

    <div class="group">
      <div class="group-title">自动换图与昼夜节律</div>
      <div class="row"><span class="row-label">每日同步必应 4K 大片</span>${sw(!!state!.bingDaily, 'data-act="bing-daily"')}</div>
      <div class="row-stack">
        <div class="row-top"><span class="row-label">昼夜自动切换（07:00 / 19:00）</span>${sw(circ.enabled, 'data-act="circ-on"')}</div>
        ${circ.enabled ? `
          <div class="row-top"><span class="sub-lbl">白昼</span><select class="mini-select" style="max-width:200px;" data-act="circ-day">${lightOpts}</select></div>
          <div class="row-top"><span class="sub-lbl">夜晚</span><select class="mini-select" style="max-width:200px;" data-act="circ-night">${darkOpts}</select></div>
        ` : ''}
      </div>
      <div class="row-stack">
        <div class="row-top"><span class="row-label">定时随机轮播</span>${sw(sh.enabled, 'data-act="sh-on"')}</div>
        ${sh.enabled ? `
          <div class="row-top">
            <select class="mini-select" data-act="sh-pool">
              ${([['all', '全部精选'], ['favorites', '仅收藏'], ['dark', '深色系列'], ['light', '浅色系列'], ['custom', '我的上传']] as const).map(([k, n]) => `<option value="${k}" ${sh.pool === k ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
            <select class="mini-select" data-act="sh-int">
              ${([[15, '每 15 分钟'], [30, '每 30 分钟'], [60, '每 1 小时'], [180, '每 3 小时'], [1440, '每天']] as const).map(([m, n]) => `<option value="${m}" ${sh.intervalMinutes === m ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </div>` : ''}
      </div>
    </div>

    <div class="group">
      <div class="group-title">三层壁纸控制</div>
      ${renderSurfaceRow('home', '首页壁纸', 0.92)}
      ${renderSurfaceRow('chat', '对话背景', 0.18)}
      ${renderSurfaceRow('chatColumn', '阅读栏层', 0.12)}
    </div>

    <div class="group">
      <div class="group-title">色彩与主题</div>
      <div class="row-stack">
        <div class="row-top">
          <span class="row-label">主题色板</span>
          <div style="display:flex;gap:4px;">
            ${badContrast ? `<button type="button" class="btn-link" data-act="fix-aa">修正对比度</button>` : ''}
            <button type="button" class="btn-link" data-act="auto-color">智能取色</button>
          </div>
        </div>
        <div class="orbs">
          ${orbs.map((o) => {
            const hex = (s[o.k] || '#000000').slice(0, 7);
            return `<div class="orb-item"><span class="orb" style="background:${esc(hex)};"><input type="color" value="${esc(hex)}" data-act="seed" data-k="${o.k}"/></span><span class="orb-label">${o.n}</span></div>`;
          }).join('')}
        </div>
      </div>
      <div class="row">
        <span class="row-label">预设名</span>
        <div class="field-row" style="flex:1;max-width:250px;">
          <input id="labelInput" class="input" type="text" value="${esc(state!.themeLabel)}" maxlength="40"/>
          <button type="button" class="btn-link" data-act="reset">重置</button>
        </div>
      </div>
      <div class="row">
        <span class="row-label">主题配方备份</span>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn-link" data-act="export-snap">导出</button>
          <button type="button" class="btn-link" data-act="import-snap">导入</button>
        </div>
      </div>
    </div>

    <div class="group">
      <div class="group-title">工坊偏好</div>
      <div class="row"><span class="row-label">画廊分类</span><button type="button" class="btn-link" data-act="reset-order">恢复默认顺序</button></div>
      <div class="row"><span class="row-label">自动检查更新</span><div style="display:flex;align-items:center;gap:8px;"><button type="button" class="btn-link" data-act="check">检查更新</button>${sw(!!state!.autoCheck, 'data-act="auto"')}</div></div>
      ${state!.windows ? `<div class="row"><span class="row-label">首页鼠标光效</span>${sw(!!state!.homeLight, 'data-act="home"')}</div>` : ''}
      ${state!.windows && state!.homeLight ? `<div class="effect-grid">${effects.map((effect, i) => `<button type="button" class="effect" aria-pressed="${i === (state!.style || 0)}" data-act="effect" data-v="${i}"><i style="--h:#${hues[i]}"></i>${effect}</button>`).join('')}</div>` : ''}
      <div class="row"><span class="row-label">同步深浅主题</span>${sw(state!.syncGlobal, 'data-act="toggle-sync"')}</div>
      ${!state!.syncGlobal ? `<div class="row"><span class="row-label">当前编辑槽位</span><div class="seg"><button type="button" data-act="mode" data-v="dark" class="${activeMode === 'dark' ? 'on' : ''}">深色槽</button><button type="button" data-act="mode" data-v="light" class="${activeMode === 'light' ? 'on' : ''}">浅色槽</button></div></div>` : ''}
    </div>
  `;
}

// ============================================================================
// Persistent Shell Architecture — Zero-Flicker Surgical Updates
// ============================================================================
function paletteMode(): ThemeMode {
  return lum(getEditingTheme().seeds.background) > 0.4 ? 'light' : 'dark';
}

const remembered = new Map<string, Pick<AntigravityTheme, 'seeds' | 'syntax'>>();
async function switchPalette(mode: ThemeMode) {
  if (!state || mode === paletteMode()) return;
  if (isSaving && !autoSaveTimer) return toast('正在保存，请稍后切换');
  if (autoSaveTimer) window.clearTimeout(autoSaveTimer);
  autoSaveTimer = null;
  const theme = getEditingTheme();
  const src = theme.wallpapers?.home?.src || theme.wallpapers?.chat?.src;
  const key = (state.syncGlobal ? 'both' : activeMode) + ':' + src + ':';
  remembered.set(key + paletteMode(), { seeds: { ...theme.seeds }, syntax: theme.syntax });
  const preset = state.presets.find((p) => p.src === src && p.mode === mode);
  const [h, sat] = rgbToHsl(...(parseHexRgb(theme.seeds.primary) || [45, 140, 160]));
  const next = remembered.get(key + mode) || preset || {
    seeds: synthesizePalette(h, sat, mode === 'light'),
    syntax: mode === 'light' ? LIGHT_SYNTAX_BASE : DARK_SYNTAX_BASE,
  };
  setEditingTheme({ ...theme, seeds: preserveSurfaceAlpha({ ...next.seeds }, theme.seeds), syntax: { ...next.syntax } });
  syncChrome();
  syncPreview();
  if (activeTab === 'customize') renderWorkspace();
  if (!isStandalone) {
    const ok = await persistThemes(mode === 'light' ? '已保存浅色配色' : '已保存深色配色', true);
    if (!ok) { setEditingTheme(theme); syncChrome(); syncPreview(); }
  }
}

function mountShell(): void {
  const root = document.getElementById('root');
  if (!root || !state || shellMounted) return;
  shellMounted = true;
  root.innerHTML = `
    <div class="ambient-bg" aria-hidden="true">
      <img class="ambient-layer" alt=""/>
      <img class="ambient-layer" alt=""/>
      <div class="ambient-veil"></div>
    </div>
    <header class="topbar">
      <div class="brand">
        <svg width="24" height="24" viewBox="0 0 26 26" fill="none" aria-hidden="true"><rect x="1" y="1" width="24" height="24" rx="7" fill="var(--accent)"/><circle cx="17" cy="8" r="2.4" fill="var(--bg)"/><path d="M4 18l6-8 5 6 3-3 4 5" stroke="var(--bg)" stroke-width="2" stroke-linejoin="round"/></svg>
        <span class="brand-name">壁纸工坊</span>
        <span class="sync-dot" title="实时热重载"></span>
      </div>
      <nav class="seg pages" aria-label="工坊导航">
        <button type="button" data-nav="gallery">画廊</button>
        <button type="button" data-nav="discover">每日发现</button>
        <button type="button" data-nav="upload">导入</button>
        ${state.windows ? `<button type="button" data-nav="engine">引擎</button>` : ''}
        <button type="button" data-nav="customize">微调</button>
      </nav>
      <div class="top-actions">
        <button type="button" class="icon-btn" data-top="shuffle" title="随心一换（快捷键 R）">${IC.shuffle}<span>随心</span></button>
        <button type="button" class="icon-btn" data-top="undo" title="撤销上一次切换">${IC.undo}</button>
        <button type="button" class="icon-btn" data-top="check" title="检查 GitHub 更新 · v${esc(STUDIO_VERSION)}">↻</button>
        <div class="seg appearance" role="group" aria-label="切换主题配色">
          <button type="button" data-pal="light" title="保留壁纸与透明度，切换浅色配色"><svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>浅色</button>
          <button type="button" data-pal="dark" title="保留壁纸与透明度，切换深色配色"><svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M21 13A9 9 0 0 1 11 3a7.8 7.8 0 0 0 10 10Z"/></svg>深色</button>
        </div>
      </div>
    </header>
    <main class="main">
      <section class="workspace" data-tab="${activeTab}"></section>
      <aside class="preview-col"></aside>
    </main>
  `;

  root.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((btn) => {
    btn.onclick = () => switchTab(btn.dataset.nav as TabKey);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-pal]').forEach((btn) => {
    btn.onclick = () => void switchPalette(btn.dataset.pal as ThemeMode);
  });
  root.querySelector<HTMLButtonElement>('[data-top="check"]')!.onclick = () => void checkVersion(true);
  root.querySelector<HTMLButtonElement>('[data-top="shuffle"]')!.onclick = () => void triggerShuffle();
  root.querySelector<HTMLButtonElement>('[data-top="undo"]')!.onclick = () => void triggerUndo();

  // Global keyboard shortcuts & Ctrl+V clipboard paste!
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    if (e.key === '/' && !typing) {
      e.preventDefault();
      if (activeTab !== 'gallery') switchTab('gallery');
      document.getElementById('gallerySearch')?.focus();
    } else if ((e.key === 'r' || e.key === 'R') && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      void triggerShuffle();
    } else if (e.key === ' ' && !typing) {
      e.preventDefault();
      openCurrentLightbox();
    }
  });

  window.addEventListener('paste', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    const items = e.clipboardData?.items;
    if (items) {
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) { e.preventDefault(); void handleSelectedFile(f); return; }
        }
      }
    }
    if (tag !== 'input' && tag !== 'textarea') {
      const text = (e.clipboardData?.getData('text/plain') || '').trim();
      if (/^https:\/\/.+\.(png|jpe?g|webp|svg)(\?.*)?$/i.test(text)) {
        e.preventDefault();
        void importRemoteUrl(text);
      }
    }
  });
}

function switchTab(next: TabKey): void {
  activeTab = next;
  if (activeTab === 'engine' && !engineItems) void readEngine();
  if (activeTab === 'discover' && bingList === undefined) void loadBingDiscover(false);
  syncChrome();
  renderWorkspace();
}

async function triggerShuffle(): Promise<void> {
  if (!state) return;
  if (isStandalone) {
    const pick = state.presets[Math.floor(Math.random() * state.presets.length)];
    void selectPreset(pick.id);
    toast(`随心切换「${pick.title}」`);
    return;
  }
  try {
    const res = await action({ action: 'shuffleNow' });
    state = { ...state, ...res };
    syncActiveCards();
    syncChrome();
    syncPreview();
    toast(`随心切换「${res.pickedTitle || '新壁纸'}」`);
    void syncSidebarRasterIfNeeded(true);
  } catch (e) { toast(String(e), true); }
}

async function triggerUndo(): Promise<void> {
  if (!state || isStandalone) return;
  try {
    const res = await action({ action: 'undo' });
    state = { ...state, ...res };
    syncActiveCards();
    syncChrome();
    syncPreview();
    if (activeTab === 'customize') renderWorkspace();
    toast('已撤销上一次切换');
    void syncSidebarRasterIfNeeded(true);
  } catch (e) { toast(String(e), true); }
}

function openCurrentLightbox(): void {
  if (!state) return;
  if (activeTab === 'discover' && bingList?.length) {
    openLightbox(bingList.map((b) => ({ kind: 'bing', id: b.id, title: b.title, subtitle: `${b.date} · ${b.story}` })), 0);
    return;
  }
  const entries = getCurrentGalleryEntries();
  const activeSrc = getEditingTheme().wallpapers?.home?.src;
  const idx = Math.max(0, entries.findIndex((e) => e.src === activeSrc));
  openLightbox(entries, idx);
}

function syncChrome(): void {
  if (!state || !shellMounted) return;
  const tone = paletteMode();
  const theme = getEditingTheme();
  document.documentElement.dataset.theme = tone;
  document.documentElement.style.setProperty('--aura', theme.seeds.primary || '#5fd2b8');
  document.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((b) => b.classList.toggle('on', b.dataset.nav === activeTab));
  document.querySelectorAll<HTMLButtonElement>('[data-pal]').forEach((b) => {
    const on = b.dataset.pal === tone;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const undoBtn = document.querySelector<HTMLButtonElement>('[data-top="undo"]');
  if (undoBtn) undoBtn.disabled = !state.canUndo;
  updateSyncDot();
}

function syncPreview(): void {
  const pCol = document.querySelector<HTMLElement>('.preview-col');
  if (!pCol || !state) return;
  pCol.innerHTML = renderPreviewHtml();
  bindMotion(pCol);
  bindPreviewEvents(pCol);
}

function renderWorkspace(): void {
  const ws = document.querySelector<HTMLElement>('.workspace');
  if (!ws || !state) return;
  const prevGallery = ws.querySelector<HTMLElement>('.gallery');
  const galScroll = prevGallery?.dataset.filter === galleryFilter ? prevGallery.scrollTop : 0;
  const filterScroll = ws.querySelector('.filter-bar')?.scrollLeft || 0;
  const wsScroll = ws.dataset.tab === activeTab ? ws.scrollTop : 0;

  ws.dataset.tab = activeTab;
  ws.innerHTML =
    activeTab === 'gallery' ? renderGallery()
    : activeTab === 'discover' ? renderDiscover()
    : activeTab === 'upload' ? renderUpload()
    : activeTab === 'engine' ? renderEngine()
    : renderCustomize();

  const g = ws.querySelector<HTMLElement>('.gallery');
  if (g) g.scrollTop = galScroll;
  const fb = ws.querySelector('.filter-bar');
  if (fb) fb.scrollLeft = filterScroll;
  ws.scrollTop = wsScroll;

  bindWorkspace(ws);
  observeThumbnails();
}

function syncAll(): void {
  if (!state) return;
  if (!shellMounted) mountShell();
  syncChrome();
  syncPreview();
  renderWorkspace();
}

function observeThumbnails(): void {
  if (thumbObserver) thumbObserver.disconnect();
  if (isStandalone) return;
  const imgs = document.querySelectorAll<HTMLImageElement>('img[data-asset-src]');
  if (!('IntersectionObserver' in window)) { imgs.forEach((img) => enqueueAsset(img.dataset.assetSrc)); return; }
  thumbObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const img = entry.target as HTMLImageElement;
        if (img.dataset.assetSrc) enqueueAsset(img.dataset.assetSrc);
        thumbObserver?.unobserve(img);
      }
    }
  }, { rootMargin: '320px 0px' });
  imgs.forEach((img) => { if (img.dataset.assetSrc && !assetCache.has(img.dataset.assetSrc)) thumbObserver!.observe(img); });
}

function refreshGenPreview(): void {
  const img = document.getElementById('genPreviewImg') as HTMLImageElement | null;
  if (!img) return;
  const svg = buildCustomSvg(genConfig);
  img.src = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  const badge = document.querySelector('.create-badge');
  if (badge) badge.textContent = `纯矢量 4K 动态 SVG · 约 ${(svg.length / 1024).toFixed(1)} KiB`;
}

function updatePrepPreview(): void {
  if (!pendingPhoto) return;
  const img = document.getElementById('prepImg') as HTMLImageElement | null;
  if (img) {
    const fc = FILM_FILTERS.find((f) => f.key === pendingPhoto!.filter)?.css || 'none';
    img.style.filter = [fc !== 'none' ? fc : '', pendingPhoto.blur > 0 ? `blur(${pendingPhoto.blur}px)` : ''].filter(Boolean).join(' ') || 'none';
    img.style.objectPosition = `${pendingPhoto.focusX}% ${pendingPhoto.focusY}%`;
    img.style.transform = `scale(${(pendingPhoto.zoom * (pendingPhoto.blur > 0 ? 1.07 : 1)).toFixed(3)})`;
  }
  const vig = document.getElementById('prepVig');
  if (vig) {
    const a = (pendingPhoto.dim / 100) * 0.65;
    vig.style.background = `radial-gradient(circle at 50% 50%, rgba(6,10,16,${a.toFixed(2)}) 0%, rgba(4,8,14,${Math.min(0.85, a * 1.45).toFixed(2)}) 100%)`;
  }
}

function bindPreviewEvents(pCol: HTMLElement): void {
  pCol.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
    const act = el.dataset.act;
    if (act === 'pview') el.onclick = () => { previewView = (el.dataset.v as PreviewView) || 'home'; syncPreview(); };
    else if (act === 'formula') el.onclick = () => void applyFormula(el.dataset.v || '');
    else if (act === 'chat-blur') el.onclick = () => void toggleChatBlur();
    else if (act === 'open-lb-cur') el.onclick = () => openCurrentLightbox();
    else if (act === 'q-op') (el as HTMLInputElement).oninput = () => {
      const s = el.dataset.s as 'home' | 'chat';
      const t = { ...getEditingTheme(), wallpapers: { ...getEditingTheme().wallpapers } };
      if (!t.wallpapers[s]) return;
      const val = Number((el as HTMLInputElement).value);
      t.wallpapers[s] = { ...t.wallpapers[s]!, opacity: val };
      setEditingTheme(t);
      const readout = pCol.querySelector(`[data-op-readout="${s}"]`);
      if (readout) readout.textContent = `${Math.round(val * 100)}%`;
      if (previewView !== s) { previewView = s; syncPreview(); }
      else { const img = pCol.querySelector<HTMLImageElement>('.stage-pane > .stage-img'); if (img) img.style.opacity = String(val); }
      const cs = document.querySelector<HTMLInputElement>(`input[data-act="s-op"][data-s="${s}"]`);
      if (cs) { cs.value = String(val); const cp = cs.parentElement?.querySelector('.pct'); if (cp) cp.textContent = `${Math.round(val * 100)}%`; }
      scheduleAutoSave();
    };
    else if (act === 'q-sb') (el as HTMLInputElement).oninput = () => {
      const val = Number((el as HTMLInputElement).value);
      if (state!.windows) {
        const wasOff = !state!.sidebarVeil;
        state!.sidebarVeil = val > 0; state!.sidebarOpacity = val;
        const qr = pCol.querySelector('[data-op-readout="sidebar"]'); if (qr) qr.textContent = val > 0 ? `${val}%` : '关';
        const sideImg = pCol.querySelector<HTMLImageElement>('.stage-side-img'); if (sideImg) sideImg.style.opacity = String(val / 100);
        if (wasOff && val > 0) {
          const t = { ...getEditingTheme() };
          if (splitHexAlpha(t.seeds.sidebar).alpha > 0.85) {
            t.seeds = applySidebarSurfaceAlpha(t.seeds, 0.55); setEditingTheme(t);
            const sideEl = pCol.querySelector<HTMLElement>('.stage-side');
            if (sideEl) { sideEl.style.background = t.seeds.sidebar || t.seeds.background; sideEl.style.borderRightColor = t.seeds.border || 'transparent'; }
            scheduleAutoSave();
          }
        }
        const cs = document.querySelector<HTMLInputElement>('input[data-act="sb-op"]');
        if (cs) { cs.value = String(Math.max(5, val)); const cr = document.querySelector('[data-sb-readout="op"]'); if (cr) cr.textContent = `${Math.max(5, val)}%`; }
        scheduleSidebarSync({ enabled: val > 0, opacity: val, width: state!.sidebarWidth || 260, blur: state!.sidebarBlur ?? 12, mode: state!.sidebarMode || 'always' });
      } else {
        const t = { ...getEditingTheme() };
        t.seeds = applySidebarSurfaceAlpha(t.seeds, val / 100); setEditingTheme(t);
        const qr = pCol.querySelector('[data-op-readout="sidebar"]'); if (qr) qr.textContent = `${val}%`;
        const sideEl = pCol.querySelector<HTMLElement>('.stage-side');
        if (sideEl) { sideEl.style.background = t.seeds.sidebar || t.seeds.background; sideEl.style.borderRightColor = t.seeds.border || 'transparent'; }
        scheduleAutoSave();
      }
    };
  });
}

function bindWorkspace(ws: HTMLElement): void {
  if (!state) return;
  bindMotion(ws);
  const strip = ws.querySelector<HTMLElement>('.filter-bar');
  if (strip) {
    bindSort(strip, saveOrder);
    strip.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        strip.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  }

  // Lazy load Bing / Engine / Folder thumbnails
  ws.querySelectorAll<HTMLImageElement>('img[data-bing-id]').forEach((img) => {
    const id = img.dataset.bingId!;
    if (bingThumbCache.has(id)) { img.src = bingThumbCache.get(id)!; img.style.opacity = '1'; img.closest('.photo-card')?.classList.add('loaded'); return; }
    if (!isStandalone) {
      void action({ action: 'bingThumb', id }).then((r) => {
        if (r.dataUri) { bingThumbCache.set(id, r.dataUri); img.src = r.dataUri; img.style.opacity = '1'; img.closest('.photo-card')?.classList.add('loaded'); }
      }).catch(() => {});
    }
  });
  ws.querySelectorAll<HTMLImageElement>('img[data-folder-id]').forEach((img) => {
    const id = img.dataset.folderId!;
    if (folderThumbCache.has(id)) { img.src = folderThumbCache.get(id)!; img.style.opacity = '1'; img.closest('.photo-card')?.classList.add('loaded'); return; }
    if (!isStandalone) {
      void action({ action: 'folderThumb', id }).then((r) => {
        if (r.dataUri) { folderThumbCache.set(id, r.dataUri); img.src = r.dataUri; img.style.opacity = '1'; img.closest('.photo-card')?.classList.add('loaded'); }
      }).catch(() => {});
    }
  });
  ws.querySelectorAll<HTMLElement>('[data-engine]').forEach((card) => {
    const image = card.querySelector('img')!;
    if (!image.src) engineImage(card.dataset.engine!).then((uri) => (image.src = uri)).catch(() => (image.alt = '封面不可用'));
  });

  ws.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
    const act = el.dataset.act;
    if (act === 'tab') el.onclick = () => switchTab((el.dataset.v as TabKey) || 'gallery');
    else if (act === 'utab') el.onclick = () => { uploadSubTab = (el.dataset.v as UploadSubTab) || 'file'; renderWorkspace(); };
    else if (act === 'gfilter') el.onclick = () => { galleryFilter = (el.dataset.v as GalleryFilter) || 'all'; renderWorkspace(); };
    else if (act === 'cfilter') el.onclick = () => { colorFilter = (el.dataset.v as ColorTone) || 'all'; renderWorkspace(); };
    else if (act === 'clear-search') el.onclick = () => { galleryQuery = ''; renderWorkspace(); };
    else if (act === 'clear-engine-search') el.onclick = () => { engineQuery = ''; enginePage = 0; renderWorkspace(); };
    else if (act === 'lb-gal') el.onclick = (e) => { e.stopPropagation(); openLightbox(getCurrentGalleryEntries(), Number(el.dataset.idx) || 0); };
    else if (act === 'lb-bing') el.onclick = (e) => {
      e.stopPropagation();
      if (!bingList?.length) return;
      openLightbox(bingList.map((b) => ({ kind: 'bing', id: b.id, title: b.title, subtitle: `${b.date} · ${b.story}` })), Number(el.dataset.idx) || 0);
    };
    else if (act === 'bing-refresh') el.onclick = () => void loadBingDiscover(true);
    else if (act === 'bing-apply') el.onclick = (e) => { if ((e.target as HTMLElement).closest('[data-act="lb-bing"]')) return; void applyBingWallpaper(el.dataset.id || ''); };
    else if (act === 'bing-daily') (el as HTMLInputElement).onchange = async () => {
      const enabled = (el as HTMLInputElement).checked;
      if (isStandalone) { state!.bingDaily = enabled; toast(enabled ? '已开启每日必应同步' : '已关闭每日必应同步'); return; }
      try { Object.assign(state!, await action({ action: 'bingDaily', enabled })); toast(enabled ? '已开启每日必应 4K 自动同步' : '已关闭每日必应同步'); }
      catch (e) { toast(String(e), true); }
    };
    else if (act === 'scan-folder') el.onclick = () => void scanFolderNow((document.getElementById('folderInput') as HTMLInputElement | null)?.value);
    else if (act === 'folder-apply') el.onclick = async () => {
      if (isStandalone) { toast('演示模式：已导入本地文件夹壁纸'); return; }
      try {
        const res = await action({ action: 'folderImport', id: el.dataset.id });
        if (state) state.library = res.library;
        await selectCustom(res.asset.src, res.asset.title);
      } catch (e) { toast(String(e), true); }
    };
    else if (act === 'import-url') el.onclick = () => void importRemoteUrl((document.getElementById('remoteUrlInput') as HTMLInputElement | null)?.value || '');
    else if (act === 'fav') el.onclick = (e) => { e.stopPropagation(); void toggleFavorite(el.dataset.id || ''); };
    else if (act === 'pick-preset') {
      el.onclick = (e) => { if ((e.target as HTMLElement).closest('[data-act="fav"], [data-act="lb-gal"]')) return; void selectPreset(el.dataset.id || ''); };
      el.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); void selectPreset(el.dataset.id || ''); } };
    }
    else if (act === 'pick-custom') {
      el.onclick = (e) => { if ((e.target as HTMLElement).closest('[data-act="del-custom"], [data-act="fav"], [data-act="ren-custom"], [data-act="lb-gal"]')) return; void selectCustom(el.dataset.src || '', el.dataset.title || '自定义壁纸'); };
      el.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); void selectCustom(el.dataset.src || '', el.dataset.title || '自定义壁纸'); } };
    }
    else if (act === 'del-custom') el.onclick = (e) => { e.stopPropagation(); void removeCustom(el.dataset.src || ''); };
    else if (act === 'ren-custom') el.onclick = (e) => { e.stopPropagation(); openRenameModal(el.dataset.src || '', el.dataset.title || ''); };
    else if (act === 'gen-style') el.onclick = () => { genConfig.style = (el.dataset.v as GenStyle) || 'aurora'; renderWorkspace(); };
    else if (act === 'gen-recipe') el.onclick = () => { const r = GEN_RECIPES[Number(el.dataset.v) || 0]; if (!r) return; genConfig = { ...genConfig, style: r.style, title: r.name, mode: r.mode, bg: r.bg, c1: r.c1, c2: r.c2 }; renderWorkspace(); };
    else if (act === 'gen-motion') el.onclick = () => { genConfig.motion = (el.dataset.v as GenMotion) || 'calm'; renderWorkspace(); };
    else if (act === 'gen-rand') el.onclick = () => {
      const r = GEN_RECIPES[Math.floor(Math.random() * GEN_RECIPES.length)];
      const st = GEN_STYLES[Math.floor(Math.random() * GEN_STYLES.length)].key;
      genConfig = { ...genConfig, style: st, mode: r.mode, bg: r.bg, c1: r.c1, c2: r.c2, title: `${r.name}·${GEN_STYLES.find((x) => x.key === st)?.label.slice(0, 2) || ''}`, seed: Math.floor(Math.random() * 9999) + 1 };
      renderWorkspace();
    };
    else if (act === 'gen-color') (el as HTMLInputElement).oninput = () => {
      const k = el.dataset.k as 'bg' | 'c1' | 'c2'; genConfig[k] = (el as HTMLInputElement).value;
      if (k === 'bg') genConfig.mode = lum(genConfig.bg) > 0.4 ? 'light' : 'dark';
      (el.parentElement as HTMLElement).style.background = genConfig[k];
      refreshGenPreview();
    };
    else if (act === 'gen-soft') (el as HTMLInputElement).oninput = () => {
      const pct = Number((el as HTMLInputElement).value); genConfig.softness = pct / 100;
      const out = ws.querySelector('[data-gen-soft]'); if (out) out.textContent = `${pct}%`;
      refreshGenPreview();
    };
    else if (act === 'gen-apply') el.onclick = () => void commitGeneratedWallpaper();
    else if (act === 'prep-zoom') (el as HTMLInputElement).oninput = () => { if (!pendingPhoto) return; pendingPhoto.zoom = Number((el as HTMLInputElement).value); const r = ws.querySelector('[data-prep-r="zoom"]'); if (r) r.textContent = `${pendingPhoto.zoom.toFixed(2)}×`; updatePrepPreview(); };
    else if (act === 'prep-blur') (el as HTMLInputElement).oninput = () => { if (!pendingPhoto) return; pendingPhoto.blur = Number((el as HTMLInputElement).value); const r = ws.querySelector('[data-prep-r="blur"]'); if (r) r.textContent = `${pendingPhoto.blur}px`; updatePrepPreview(); };
    else if (act === 'prep-dim') (el as HTMLInputElement).oninput = () => { if (!pendingPhoto) return; pendingPhoto.dim = Number((el as HTMLInputElement).value); const r = ws.querySelector('[data-prep-r="dim"]'); if (r) r.textContent = `${pendingPhoto.dim}%`; updatePrepPreview(); };
    else if (act === 'prep-filter') el.onclick = () => { if (!pendingPhoto) return; pendingPhoto.filter = (el.dataset.v as FilmFilter) || 'none'; renderWorkspace(); };
    else if (act === 'prep-cancel') el.onclick = () => { clearPendingPhoto(); renderWorkspace(); };
    else if (act === 'prep-commit') el.onclick = () => void commitPendingPhoto();
    else if (act === 'uopt') (el as HTMLInputElement).onchange = () => { uploadOptions[el.dataset.k as keyof typeof uploadOptions] = (el as HTMLInputElement).checked; };
    else if (act === 'import-path') el.onclick = () => void importLocalPath((document.getElementById('localPath') as HTMLInputElement | null)?.value || '');
    else if (act === 'check') el.onclick = () => void checkVersion(true);
    else if (act === 'export-snap') el.onclick = () => void openSnapshotModal('export');
    else if (act === 'import-snap') el.onclick = () => void openSnapshotModal('import');
    else if (act === 'reset-order') el.onclick = () => { saveOrder(defaults.slice()); toast('已恢复默认分类顺序'); };
    else if (act === 'circ-on') (el as HTMLInputElement).onchange = async () => {
      const enabled = (el as HTMLInputElement).checked;
      if (isStandalone) { state!.circadian = { ...(state!.circadian || { dayPresetId: 'preset-cloud-sea', nightPresetId: 'preset-starry-coast', dayStartHour: 7, nightStartHour: 19 }), enabled }; renderWorkspace(); return; }
      try { state = { ...state!, ...(await action({ action: 'circadian', enabled })) }; toast(enabled ? '已开启昼夜自动切换' : '已关闭昼夜切换'); syncAll(); void syncSidebarRasterIfNeeded(true); }
      catch (e) { toast(String(e), true); renderWorkspace(); }
    };
    else if (act === 'circ-day' || act === 'circ-night') (el as HTMLSelectElement).onchange = async () => {
      const v = (el as HTMLSelectElement).value;
      const patch = act === 'circ-day' ? { dayPresetId: v } : { nightPresetId: v };
      if (isStandalone) { if (state!.circadian) Object.assign(state!.circadian, patch); return; }
      try { state = { ...state!, ...(await action({ action: 'circadian', ...patch })) }; toast('已更新昼夜壁纸'); syncChrome(); syncPreview(); void syncSidebarRasterIfNeeded(true); }
      catch (e) { toast(String(e), true); }
    };
    else if (act === 'sh-on') (el as HTMLInputElement).onchange = async () => {
      const enabled = (el as HTMLInputElement).checked;
      if (isStandalone) { state!.shuffle = { ...(state!.shuffle || { intervalMinutes: 60, pool: 'all' }), enabled }; renderWorkspace(); return; }
      try { Object.assign(state!, await action({ action: 'shuffle', enabled })); toast(enabled ? '已开启定时轮播' : '已关闭定时轮播'); renderWorkspace(); }
      catch (e) { toast(String(e), true); renderWorkspace(); }
    };
    else if (act === 'sh-pool' || act === 'sh-int') (el as HTMLSelectElement).onchange = async () => {
      const patch = act === 'sh-pool' ? { pool: (el as HTMLSelectElement).value } : { intervalMinutes: Number((el as HTMLSelectElement).value) };
      if (isStandalone) { if (state!.shuffle) Object.assign(state!.shuffle, patch); return; }
      try { Object.assign(state!, await action({ action: 'shuffle', ...patch })); toast('已更新轮播设置'); }
      catch (e) { toast(String(e), true); }
    };
    else if (act === 'live-level') {
      const slider = el as HTMLInputElement;
      slider.oninput = () => { slider.nextElementSibling!.textContent = slider.value + '%'; };
      slider.onchange = () => { state![el.dataset.v as 'alpha' | 'reading'] = Number(slider.value); void action({ action: 'liveOptions', alpha: state!.alpha, reading: state!.reading }).catch((e) => toast(String(e), true)); };
    }
    else if (act === 'live-off') el.onclick = async () => { try { await action({ action: 'stopLive' }); state!.linked = false; renderWorkspace(); } catch (e) { toast(String(e), true); } };
    else if (act === 'details') el.onclick = () => engineDetails(engineItems!.find((x) => x.id === el.dataset.engine));
    else if (act === 'effect') el.onclick = async () => { try { Object.assign(state!, await action({ action: 'style', id: el.dataset.v })); renderWorkspace(); } catch (e) { toast(String(e), true); } };
    else if (act === 'engine-refresh') el.onclick = () => { enginePage = 0; engineCache.clear(); void readEngine(); };
    else if (act === 'engine-next' || act === 'engine-back') el.onclick = () => { enginePage += act === 'engine-next' ? 1 : -1; renderWorkspace(); };
    else if (act === 'etype') el.onclick = () => { engineType = (el.dataset.v as typeof engineType) || 'all'; enginePage = 0; renderWorkspace(); };
    else if (act === 'home' || act === 'auto') (el as HTMLInputElement).onchange = async () => {
      const input = el as HTMLInputElement;
      try { Object.assign(state!, await action({ action: act, enabled: input.checked })); if (act === 'home') renderWorkspace(); if (act === 'auto' && input.checked) void checkVersion(false); }
      catch (e) { input.checked = !input.checked; toast(String(e), true); }
    };
    else if (act === 'sb-on') (el as HTMLInputElement).onchange = () => {
      const on = (el as HTMLInputElement).checked; state!.sidebarVeil = on;
      if (on && !(state!.sidebarOpacity && state!.sidebarOpacity > 0)) state!.sidebarOpacity = 24;
      if (on) { const t = { ...getEditingTheme() }; if (splitHexAlpha(t.seeds.sidebar).alpha > 0.85) { t.seeds = applySidebarSurfaceAlpha(t.seeds, 0.55); setEditingTheme(t); scheduleAutoSave(); } }
      syncPreview(); renderWorkspace();
      scheduleSidebarSync({ enabled: on, opacity: on ? (state!.sidebarOpacity || 24) : 0, width: state!.sidebarWidth || 260, blur: state!.sidebarBlur ?? 12, mode: state!.sidebarMode || 'always' });
    };
    else if (act === 'sb-mode') el.onclick = () => {
      state!.sidebarMode = el.dataset.v === 'home' ? 'home' : 'always'; renderWorkspace();
      scheduleSidebarSync({ enabled: !!state!.sidebarVeil, opacity: state!.sidebarOpacity ?? 24, width: state!.sidebarWidth || 260, blur: state!.sidebarBlur ?? 12, mode: state!.sidebarMode });
    };
    else if (act === 'sb-op') (el as HTMLInputElement).oninput = () => {
      const val = Number((el as HTMLInputElement).value); state!.sidebarVeil = val > 0; state!.sidebarOpacity = val;
      const r = ws.querySelector('[data-sb-readout="op"]'); if (r) r.textContent = `${val}%`;
      const qr = document.querySelector('[data-op-readout="sidebar"]'); if (qr) qr.textContent = val > 0 ? `${val}%` : '关';
      const qsl = document.querySelector<HTMLInputElement>('input[data-act="q-sb"]'); if (qsl) qsl.value = String(val);
      const sideImg = document.querySelector<HTMLImageElement>('.stage-side-img'); if (sideImg) sideImg.style.opacity = String(val / 100);
      scheduleSidebarSync({ enabled: val > 0, opacity: val, width: state!.sidebarWidth || 260, blur: state!.sidebarBlur ?? 12, mode: state!.sidebarMode || 'always' });
    };
    else if (act === 'sb-blur') (el as HTMLInputElement).oninput = () => {
      const val = Number((el as HTMLInputElement).value); state!.sidebarBlur = val;
      const r = ws.querySelector('[data-sb-readout="blur"]'); if (r) r.textContent = `${val}px`;
      const sideImg = document.querySelector<HTMLImageElement>('.stage-side-img'); if (sideImg) sideImg.style.filter = `blur(${(val * 0.42).toFixed(1)}px)`;
      scheduleSidebarSync({ enabled: !!state!.sidebarVeil, opacity: state!.sidebarOpacity ?? 24, width: state!.sidebarWidth || 260, blur: val, mode: state!.sidebarMode || 'always' });
    };
    else if (act === 'sb-w') (el as HTMLInputElement).oninput = () => {
      const val = Number((el as HTMLInputElement).value); state!.sidebarWidth = val;
      const r = ws.querySelector('[data-sb-readout="w"]'); if (r) r.textContent = `${val}px`;
      scheduleSidebarSync({ enabled: !!state!.sidebarVeil, opacity: state!.sidebarOpacity ?? 24, width: val, blur: state!.sidebarBlur ?? 12, mode: state!.sidebarMode || 'always' });
    };
    else if (act === 'sb-alpha') (el as HTMLInputElement).oninput = () => {
      const val = Number((el as HTMLInputElement).value); const t = { ...getEditingTheme() };
      t.seeds = applySidebarSurfaceAlpha(t.seeds, val / 100); setEditingTheme(t);
      const r = ws.querySelector('[data-surface-readout="sidebar"]'); if (r) r.textContent = `${val}%`;
      const sideEl = document.querySelector<HTMLElement>('.stage-side');
      if (sideEl) { sideEl.style.background = t.seeds.sidebar || t.seeds.background; sideEl.style.borderRightColor = t.seeds.border || 'transparent'; }
      scheduleAutoSave();
    };
    else if (act === 'card-alpha') (el as HTMLInputElement).oninput = () => {
      const val = Number((el as HTMLInputElement).value); const t = { ...getEditingTheme() };
      t.seeds = applyCardSurfaceAlpha(t.seeds, val / 100); setEditingTheme(t);
      const r = ws.querySelector('[data-surface-readout="card"]'); if (r) r.textContent = `${val}%`;
      const c = t.seeds.card || t.seeds.background;
      document.querySelectorAll<HTMLElement>('.stage-input, .stage-bubble, .stage-side-pill').forEach((n) => (n.style.background = c));
      scheduleAutoSave();
    };
    else if (act === 'toggle-sync') (el as HTMLInputElement).onchange = () => {
      state!.syncGlobal = (el as HTMLInputElement).checked;
      if (state!.syncGlobal) setEditingTheme(activeMode === 'dark' ? state!.darkTheme : state!.lightTheme);
      syncPreview(); renderWorkspace();
      scheduleAutoSave(state!.syncGlobal ? '已开启全局同步生效' : '已切换为深浅分别设置');
    };
    else if (act === 'mode') el.onclick = () => { activeMode = (el.dataset.v as ThemeMode) || 'dark'; syncChrome(); syncPreview(); renderWorkspace(); };
    else if (act === 's-on') (el as HTMLInputElement).onchange = () => {
      const s = el.dataset.s as 'home' | 'chat' | 'chatColumn';
      const t = { ...getEditingTheme(), wallpapers: { ...getEditingTheme().wallpapers } };
      if ((el as HTMLInputElement).checked) {
        const fallback = t.wallpapers?.home?.src || t.wallpapers?.chat?.src || state!.library[0]?.src || CURATED_PRESETS[0].src;
        t.wallpapers[s] = { src: fallback, rendering: 'auto', opacity: s === 'home' ? 0.92 : s === 'chat' ? 0.18 : 0.12 };
      } else delete t.wallpapers[s];
      setEditingTheme(t); syncPreview(); renderWorkspace(); scheduleAutoSave();
    };
    else if (act === 's-src') (el as HTMLSelectElement).onchange = () => {
      const s = el.dataset.s as 'home' | 'chat' | 'chatColumn';
      const t = { ...getEditingTheme(), wallpapers: { ...getEditingTheme().wallpapers } };
      if (!t.wallpapers[s]) return;
      t.wallpapers[s] = { ...t.wallpapers[s]!, src: (el as HTMLSelectElement).value };
      enqueueAsset(t.wallpapers[s]!.src, true); setEditingTheme(t); syncPreview(); scheduleAutoSave();
    };
    else if (act === 's-op') (el as HTMLInputElement).oninput = () => {
      const s = el.dataset.s as 'home' | 'chat' | 'chatColumn';
      const t = { ...getEditingTheme(), wallpapers: { ...getEditingTheme().wallpapers } };
      if (!t.wallpapers[s]) return;
      const val = Number((el as HTMLInputElement).value);
      t.wallpapers[s] = { ...t.wallpapers[s]!, opacity: val }; setEditingTheme(t);
      const pct = el.parentElement?.querySelector('.pct'); if (pct) pct.textContent = `${Math.round(val * 100)}%`;
      syncPreview(); scheduleAutoSave();
    };
    else if (act === 'seed') (el as HTMLInputElement).oninput = () => {
      const k = el.dataset.k as keyof AntigravityTheme['seeds'];
      const val = (el as HTMLInputElement).value;
      const prevSeeds = getEditingTheme().seeds;
      const nextSeeds = { ...prevSeeds };
      if (k === 'sidebar' || k === 'card') {
        const merged = withHexAlpha(val, splitHexAlpha(prevSeeds[k]).alpha);
        nextSeeds[k] = merged;
        if (k === 'sidebar') nextSeeds.sidebarStrong = merged;
        if (k === 'card') nextSeeds.cardStrong = merged;
      } else nextSeeds[k] = val;
      if (k === 'primary') nextSeeds.primaryForeground = bestInk(val);
      (el.parentElement as HTMLElement).style.background = val;
      setEditingTheme({ ...getEditingTheme(), seeds: nextSeeds });
      syncChrome(); syncPreview(); scheduleAutoSave();
    };
    else if (act === 'auto-color') el.onclick = async () => {
      const src = getEditingTheme().wallpapers?.home?.src || getEditingTheme().wallpapers?.chat?.src;
      if (!src) { toast('请先选择壁纸', true); return; }
      const uri = await fetchAssetNow(src); if (!uri) return;
      const tone = await analyzeImageTone(uri);
      const cur = getEditingTheme();
      setEditingTheme({ ...cur, seeds: preserveSurfaceAlpha(synthesizePalette(tone.hue, tone.sat, tone.isBright), cur.seeds) });
      syncChrome(); syncPreview(); renderWorkspace(); scheduleAutoSave('已自动取色');
    };
    else if (act === 'fix-aa') el.onclick = () => {
      const seeds = { ...getEditingTheme().seeds };
      const darkBg = isDarkColor(seeds.background);
      if (ratio(seeds.foreground, seeds.background) < 4.5) seeds.foreground = darkBg ? '#eef2f8' : '#15171d';
      if (ratio(seeds.primaryForeground, seeds.primary) < 4.5) seeds.primaryForeground = bestInk(seeds.primary);
      setEditingTheme({ ...getEditingTheme(), seeds }); syncChrome(); syncPreview(); renderWorkspace(); scheduleAutoSave('已修正对比度');
    };
    else if (act === 'reset') el.onclick = async () => {
      try { state = { ...state!, ...(await callServer<StudioState>('app_reset_defaults', {})) }; toast('已恢复默认'); syncAll(); void syncSidebarRasterIfNeeded(true); }
      catch (err) { toast(err instanceof Error ? err.message : String(err), true); }
    };
  });

  // Focus-crop drag handler on .prep-stage
  const prepStage = document.getElementById('prepStage');
  if (prepStage && pendingPhoto) {
    let dragging = false, sx = 0, sy = 0, ox = 50, oy = 50;
    prepStage.onpointerdown = (e) => {
      if (!pendingPhoto) return;
      dragging = true; sx = e.clientX; sy = e.clientY; ox = pendingPhoto.focusX; oy = pendingPhoto.focusY;
      prepStage.setPointerCapture(e.pointerId);
    };
    prepStage.onpointermove = (e) => {
      if (!dragging || !pendingPhoto) return;
      const rect = prepStage.getBoundingClientRect();
      pendingPhoto.focusX = Math.max(0, Math.min(100, Math.round(ox - ((e.clientX - sx) / rect.width) * 100)));
      pendingPhoto.focusY = Math.max(0, Math.min(100, Math.round(oy - ((e.clientY - sy) / rect.height) * 100)));
      updatePrepPreview();
    };
    prepStage.onpointerup = prepStage.onpointercancel = () => { dragging = false; };
  }

  // Live search inputs (in-place update, zero IME drop)
  const gallerySearch = document.getElementById('gallerySearch') as HTMLInputElement | null;
  if (gallerySearch) {
    gallerySearch.oninput = () => {
      galleryQuery = gallerySearch.value;
      const tiles = ws.querySelector('.gallery > .tiles');
      if (tiles) { tiles.innerHTML = renderGalleryTiles(); bindWorkspace(ws); observeThumbnails(); }
      const row = gallerySearch.parentElement;
      const existingClear = row?.querySelector('.search-clear');
      if (galleryQuery && !existingClear && row) {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'search-clear'; btn.dataset.act = 'clear-search'; btn.setAttribute('aria-label', '清空搜索'); btn.innerHTML = IC.x;
        btn.onclick = () => { galleryQuery = ''; renderWorkspace(); };
        row.append(btn);
      } else if (!galleryQuery && existingClear) existingClear.remove();
    };
  }

  const engineSearch = document.getElementById('engineSearch') as HTMLInputElement | null;
  if (engineSearch) {
    engineSearch.oninput = () => {
      engineQuery = engineSearch.value; enginePage = 0;
      const tiles = ws.querySelector('.engine-tiles');
      if (tiles) {
        tiles.innerHTML = renderEngineListHtml();
        const filtered = getFilteredEngineItems();
        const pages = Math.max(1, Math.ceil(filtered.length / 12));
        const cnt = ws.querySelector('[data-engine-count]'); if (cnt) cnt.textContent = `${filtered.length} 款`;
        const pg = ws.querySelector('[data-engine-page]'); if (pg) pg.textContent = `1 / ${pages}`;
        const back = ws.querySelector<HTMLButtonElement>('[data-act="engine-back"]'); if (back) back.disabled = true;
        const next = ws.querySelector<HTMLButtonElement>('[data-act="engine-next"]'); if (next) next.disabled = filtered.length <= 12;
        bindWorkspace(ws);
      }
      const row = engineSearch.parentElement;
      const existingClear = row?.querySelector('.search-clear');
      if (engineQuery && !existingClear && row) {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'search-clear'; btn.dataset.act = 'clear-engine-search'; btn.setAttribute('aria-label', '清空搜索'); btn.innerHTML = IC.x;
        btn.onclick = () => { engineQuery = ''; enginePage = 0; renderWorkspace(); };
        row.append(btn);
      } else if (!engineQuery && existingClear) existingClear.remove();
    };
  }

  const genTitle = document.getElementById('genTitle') as HTMLInputElement | null;
  if (genTitle) genTitle.oninput = () => { genConfig.title = genTitle.value; };
  const prepTitle = document.getElementById('prepTitle') as HTMLInputElement | null;
  if (prepTitle && pendingPhoto) prepTitle.oninput = () => { if (pendingPhoto) pendingPhoto.title = prepTitle.value; };
  const labelInput = document.getElementById('labelInput') as HTMLInputElement | null;
  if (labelInput) labelInput.oninput = () => { state!.themeLabel = labelInput.value; scheduleAutoSave(); };

  const drop = document.getElementById('dropzone');
  const fileInp = document.getElementById('fileInput') as HTMLInputElement | null;
  if (drop && fileInp) {
    drop.onclick = () => fileInp.click();
    drop.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInp.click(); } };
    fileInp.onchange = () => { const f = fileInp.files?.[0]; if (f) void handleSelectedFile(f); fileInp.value = ''; };
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer?.files?.[0]; if (f) void handleSelectedFile(f); };
  }
}

// ============================================================================
// Lifecycle Boot
// ============================================================================
function applyState(payload: Record<string, unknown>): void {
  if (!payload || !payload.darkTheme || !payload.lightTheme) return;
  if (!state && Array.isArray(payload.filterOrder)) filterOrder = normalizeOrder(payload.filterOrder);
  state = {
    linked: !!payload.linked,
    alpha: Number(payload.alpha) || 60,
    reading: Number(payload.reading) || 18,
    style: Number(payload.style) || 0,
    autoCheck: payload.autoCheck !== false,
    windows: !!payload.windows,
    homeLight: !!payload.homeLight,
    sidebarVeil: !!payload.sidebarVeil,
    sidebarOpacity: payload.sidebarOpacity !== undefined ? Number(payload.sidebarOpacity) : 24,
    sidebarWidth: payload.sidebarWidth !== undefined ? Number(payload.sidebarWidth) : 260,
    sidebarBlur: payload.sidebarBlur !== undefined ? Number(payload.sidebarBlur) : 12,
    sidebarMode: payload.sidebarMode === 'home' ? 'home' : 'always',
    bingDaily: !!payload.bingDaily,
    localFolder: typeof payload.localFolder === 'string' ? payload.localFolder : '',
    favorites: Array.isArray(payload.favorites) ? payload.favorites.map(String) : [],
    shuffle: (payload.shuffle as ShuffleState) || { enabled: false, intervalMinutes: 60, pool: 'all' },
    circadian: (payload.circadian as CircadianState) || { enabled: false, dayPresetId: 'preset-cloud-sea', nightPresetId: 'preset-starry-coast', dayStartHour: 7, nightStartHour: 19 },
    canUndo: !!payload.canUndo,
    pluginDirName: String(payload.pluginDirName || 'wallpaper-studio'),
    themeLabel: String(payload.themeLabel || DEFAULT_THEME_LABEL),
    syncGlobal: payload.syncGlobal !== undefined ? Boolean(payload.syncGlobal) : true,
    darkEnabled: Boolean(payload.darkEnabled),
    lightEnabled: Boolean(payload.lightEnabled),
    darkTheme: payload.darkTheme as AntigravityTheme,
    lightTheme: payload.lightTheme as AntigravityTheme,
    updatedAt: String(payload.updatedAt || new Date().toISOString()),
    library: (payload.library as LibraryAsset[]) || [],
    presets: (payload.presets as CuratedPreset[]) || CURATED_PRESETS,
  };
  if (state.windows && state.sidebarVeil) void syncSidebarRasterIfNeeded();
  if (!checked && state.windows) {
    setTimeout(async () => {
      try {
        const status = await action({ action: 'status' });
        if (state && state.linked !== status.linked) { Object.assign(state, status); renderWorkspace(); }
      } catch {}
    }, 6500);
  }
  if (!checked && state.autoCheck) { checked = true; setTimeout(() => { if (state?.autoCheck) void checkVersion(false); }, 1500); }
  if (payload.initialTab === 'gallery' || payload.initialTab === 'discover' || payload.initialTab === 'upload' || payload.initialTab === 'customize') activeTab = payload.initialTab;
  if (payload.initialMode === 'dark' || payload.initialMode === 'light') activeMode = payload.initialMode;
  syncAll();
}

function buildDemoState(presetId = 'preset-starry-coast'): StudioState {
  const hero = CURATED_PRESETS.find((p) => p.id === presetId) || CURATED_PRESETS[0];
  return {
    windows: true, autoCheck: true, sidebarVeil: true, sidebarOpacity: 24, sidebarWidth: 260, sidebarBlur: 12, sidebarMode: 'always',
    bingDaily: true, localFolder: 'D:\\Pictures\\Wallpapers',
    favorites: ['preset-starry-coast', 'preset-live-lantern'],
    shuffle: { enabled: true, intervalMinutes: 60, pool: 'all' },
    circadian: { enabled: true, dayPresetId: 'preset-cloud-sea', nightPresetId: 'preset-starry-coast', dayStartHour: 7, nightStartHour: 19 },
    canUndo: true, pluginDirName: 'wallpaper-studio', themeLabel: DEFAULT_THEME_LABEL,
    syncGlobal: true, darkEnabled: true, lightEnabled: true,
    darkTheme: buildThemeFromPreset(hero, DEFAULT_THEME_LABEL, 'dark'),
    lightTheme: buildThemeFromPreset(hero, DEFAULT_THEME_LABEL, 'light'),
    updatedAt: new Date().toISOString(),
    library: CURATED_PRESETS.map((p) => ({
      id: p.id, title: p.title, src: p.src, mimeType: p.animated ? 'image/svg+xml' : 'image/webp', sizeBytes: p.animated ? 3200 : 210000,
      builtin: true, animated: p.animated, recommendedMode: p.mode, presetId: p.id, createdAt: '2026-01-01T00:00:00.000Z',
    })),
    presets: CURATED_PRESETS,
  };
}

async function boot(): Promise<void> {
  if (isStandalone) {
    const q = new URLSearchParams(window.location.search);
    const ht = q.get('hostTheme');
    if (ht === 'light' || ht === 'dark') document.documentElement.setAttribute('data-theme', ht);
    const t = q.get('tab');
    if (t === 'gallery' || t === 'discover' || t === 'upload' || t === 'customize' || t === 'engine') activeTab = t;
    const ut = q.get('utab');
    if (ut === 'file' || ut === 'folder' || ut === 'url' || ut === 'create') uploadSubTab = ut;
    const p = q.get('preview');
    if (p === 'home' || p === 'chat') previewView = p;
    const gf = q.get('filter') as GalleryFilter | null;
    if (gf) galleryFilter = gf;
    const cf = q.get('color') as ColorTone | null;
    if (cf) colorFilter = cf;
    const pid = q.get('preset') || (ht === 'light' ? 'preset-cloud-sea' : 'preset-starry-coast');
    try { filterOrder = normalizeOrder(JSON.parse(localStorage.getItem(orderKey) || '[]')); } catch {}
    state = buildDemoState(pid);
    state.homeLight = true;
    if (activeTab === 'engine') void readEngine();
    if (activeTab === 'discover') await loadBingDiscover(false);
    syncAll();
    if (activeTab === 'engine' && q.get('detail') && engineItems) engineDetails(engineItems[2]);
    return;
  }

  mcpApp.ontoolinput = ({ arguments: args }) => {
    if (args && typeof args === 'object') {
      const a = args as Record<string, unknown>;
      if (a.initialTab === 'gallery' || a.initialTab === 'discover' || a.initialTab === 'upload' || a.initialTab === 'customize') activeTab = a.initialTab;
      if (a.mode === 'dark' || a.mode === 'light') activeMode = a.mode;
    }
  };
  mcpApp.ontoolresult = (res) => {
    if (res?.structuredContent && typeof res.structuredContent === 'object') applyState(res.structuredContent as Record<string, unknown>);
  };
  mcpApp.onhostcontextchanged = (ctx) => {
    if (ctx.theme) { applyDocumentTheme(state ? paletteMode() : ctx.theme); activeMode = ctx.theme === 'light' ? 'light' : 'dark'; }
    if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  };

  await mcpApp.connect();
  connected = true;
  setInterval(() => { if (state?.autoCheck && !document.hidden) void checkVersion(false); }, 30 * 60 * 1000);
  const ctx = mcpApp.getHostContext();
  if (ctx?.theme) { applyDocumentTheme(state ? paletteMode() : ctx.theme); activeMode = ctx.theme === 'light' ? 'light' : 'dark'; }
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);

  window.setTimeout(async () => {
    if (!state) {
      try { applyState(await callServer<Record<string, unknown>>('app_get_state', {})); }
      catch (err) { toast(err instanceof Error ? err.message : '加载失败', true); }
    }
  }, 350);
}

boot().catch((err) => {
  const root = document.getElementById('root');
  if (root) root.innerHTML = `<div style="padding:24px;color:#ee7488;">启动失败：${esc(String(err))}</div>`;
});
