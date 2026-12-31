import { bindMotion } from './interaction';
import { buildReadingVeilSvg } from './palettes';
import { version as STUDIO_VERSION } from '../package.json';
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

interface StudioState {
  windows?: boolean;
  sidebarVeil?: boolean;
  sidebarOpacity?: number;
  sidebarWidth?: number;
  sidebarBlur?: number;
  sidebarMode?: 'always' | 'home';
  favorites?: string[];
  savedSchemes?: SavedScheme[];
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

type TabKey = 'gallery' | 'upload' | 'customize';
type PreviewView = 'home' | 'chat';
type FilmFilter = 'none' | 'cinematic' | 'morandi' | 'mono' | 'warm';

interface PendingPhoto {
  file: File;
  objectUrl: string;
  title: string;
  blur: number;
  dim: number;
  zoom: number;
  focusX: number;
  focusY: number;
  filter: FilmFilter;
}

const MAX_RASTER_BYTES = 4 * 1024 * 1024;
const MAX_SVG_BYTES = 512 * 1024;
const DIRECT_UPLOAD_B64_LIMIT = 520 * 1024;
const CHUNK_B64_SIZE = 320 * 1024;

const FILM_FILTERS: Array<{ key: FilmFilter; label: string; css: string }> = [
  { key: 'none', label: '原图', css: 'none' },
  { key: 'cinematic', label: '电影青橙', css: 'contrast(1.08) saturate(1.16) hue-rotate(-6deg)' },
  { key: 'morandi', label: '莫兰迪雾', css: 'saturate(0.74) contrast(0.92) brightness(1.04)' },
  { key: 'mono', label: '黑白银盐', css: 'grayscale(1) contrast(1.12)' },
  { key: 'warm', label: '暖金黄昏', css: 'sepia(0.24) saturate(1.18) brightness(0.98)' },
];

const IC = {
  check: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  x: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  arrowUp: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>`,
  upload: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  search: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>`,
  star: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/></svg>`,
  starFilled: `<svg class="ic" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/></svg>`,
  edit: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  undo: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`,
};

const FOLD_CHEV = `<svg class="fold-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;

const BRAND_MARK = `<svg class="brand-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="lmTile" x1="10%" y1="5%" x2="90%" y2="95%"><stop offset="0%" stop-color="#152630"/><stop offset="100%" stop-color="#15192b"/></linearGradient>
    <linearGradient id="lmDrop" x1="20%" y1="12%" x2="82%" y2="90%"><stop offset="0%" stop-color="#ffffff"/><stop offset="48%" stop-color="#9ef0dc"/><stop offset="100%" stop-color="#a5b4fc" stop-opacity="0.45"/></linearGradient>
  </defs>
  <rect x="1.5" y="1.5" width="29" height="29" rx="8.5" fill="url(#lmTile)" stroke="rgba(255,255,255,0.32)" stroke-width="1.1"/>
  <path d="M16 6.5C19.8 11 22.4 14.8 22.4 18.7C22.4 22.3 19.5 25.1 16 25.1C12.5 25.1 9.6 22.3 9.6 18.7C9.6 14.8 12.2 11 16 6.5Z" fill="url(#lmDrop)" fill-opacity="0.86" stroke="#ffffff" stroke-opacity="0.7" stroke-width="0.9"/>
  <circle cx="14.3" cy="17.2" r="1.5" fill="#ffffff"/>
  <circle cx="22.4" cy="9.2" r="1.1" fill="#fde68a"/>
</svg>`;

const isStandalone = window.parent === window;
const mcpApp = new App({ name: 'Lumina Studio', version: STUDIO_VERSION }, {}, { autoResize: false });

let shellMounted = false;
let connected = false;
let state: StudioState | null = null;
let activeTab: TabKey = 'gallery';
let activeMode: ThemeMode = 'dark';
let galleryFilter: GalleryFilter = 'all';
let filterOrder = defaults.filter((k) => k !== 'recent');
let galleryQuery = '';
let previewView: PreviewView = 'home';
let splitSlidersOpen = false;
let isSaving = false;
let autoSaveTimer: number | null = null;
let toastTimer: number | null = null;
let sidebarSyncTimer: number | null = null;
let lastSyncedSidebarSrc = '';
let ambientToggle = 0;
let lastAmbientUri = '';

let uploadProgress = { active: false, pct: 0, label: '' };
const uploadOptions = { applyNow: true, autoPalette: true, tuneBeforeUpload: true };
let pendingPhoto: PendingPhoto | null = null;

const assetCache = new Map<string, string>();
const assetLoading = new Set<string>();
const assetQueue: string[] = [];
let activeFetches = 0;
let thumbObserver: IntersectionObserver | null = null;

// ============================================================================
// Color Helpers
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

function applyCardSurfaceAlpha(seeds: AntigravityTheme['seeds'], alpha: number): AntigravityTheme['seeds'] {
  const next = { ...seeds };
  const baseCard = splitHexAlpha(next.card || next.background, next.background).rgb;
  const val = withHexAlpha(baseCard, alpha);
  next.card = val; next.cardStrong = val;
  return next;
}

function preserveSurfaceAlpha(nextSeeds: AntigravityTheme['seeds'], prevSeeds: AntigravityTheme['seeds']): AntigravityTheme['seeds'] {
  let out = { ...nextSeeds };
  out.sidebar = out.background;
  out.sidebarStrong = out.background;
  const cd = splitHexAlpha(prevSeeds.card);
  if (cd.alpha < 0.995) out = applyCardSurfaceAlpha(out, cd.alpha);
  return out;
}

function synthesizePalette(hue: number, sat: number, preferLight: boolean): AntigravityTheme['seeds'] {
  const accS = Math.max(0.4, Math.min(0.76, sat || 0.56));
  if (!preferLight) {
    const bg = rgbToHex(...hslToRgb(hue, 0.25, 0.062));
    const card = rgbToHex(...hslToRgb(hue, 0.25, 0.108));
    const fg = rgbToHex(...hslToRgb(hue, 0.12, 0.93));
    const primary = rgbToHex(...hslToRgb(hue, accS, 0.64));
    const codeFg = rgbToHex(...hslToRgb((hue + 30) % 360, 0.7, 0.76));
    return {
      background: bg, foreground: fg, primary, primaryForeground: bestInk(primary), codeForeground: codeFg,
      sidebar: bg, card, homeGlow: `${primary}24`, border: '#94a3b814', cardBorder: `${primary}2a`, link: primary,
      success: '#4ade80', warning: '#fbbf24', error: '#fb7185',
      sidebarStrong: bg, cardStrong: card, borderStrong: '#94a3b830', cardBorderStrong: `${primary}44`,
    };
  }
  const bg = rgbToHex(...hslToRgb(hue, 0.18, 0.978));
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
    sidebar: bg, card: '#ffffff', homeGlow: `${primary}1e`, border: '#1e293b12', cardBorder: `${primary}22`, link: primary,
    success: '#15803d', warning: '#b45309', error: '#be123c',
    sidebarStrong: bg, cardStrong: '#ffffff', borderStrong: '#1e293b26', cardBorderStrong: `${primary}40`,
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
// Bridge & Asset Loader
// ============================================================================
function toast(msg: string, isErr = false): void {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = `toast show${isErr ? ' error' : ''}`;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2400);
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
    if (src.includes('wp-colveil-')) {
      const dark = isDarkColor(getEditingTheme().seeds.background);
      const svgUri = `data:image/svg+xml;utf8,${encodeURIComponent(buildReadingVeilSvg(getEditingTheme().seeds.background, dark))}`;
      assetCache.set(src, svgUri);
      return svgUri;
    }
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
  autoSaveTimer = window.setTimeout(() => { autoSaveTimer = null; void persistThemes(msg); }, 240);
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
// Sidebar Sync, Reading Silk Veil & Frosted Chat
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

function scheduleSidebarSync(patch: { enabled?: boolean; opacity?: number; blur?: number; mode?: 'always' | 'home' }): void {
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
  if (!homeSrc) { toast('请先选择一张壁纸', true); return; }
  const isBlurred = Boolean(t.wallpapers?.chat?.src?.includes('wp-chatblur-'));
  if (isStandalone) { toast(isBlurred ? '已恢复清晰对话背景' : '已切换柔焦对话背景'); return; }
  try {
    if (isBlurred) {
      state = { ...state, ...(await action({ action: 'clearChatBlur' })) };
      toast('已恢复清晰对话背景');
      syncPreview();
      if (activeTab === 'customize') renderWorkspace();
      return;
    }
    toast('正在生成柔焦对话背景…');
    const uri = await fetchAssetNow(homeSrc);
    if (!uri) throw new Error('无法读取当前壁纸');
    const dark = isDarkColor(t.seeds.background);
    const out = await renderProcessedWebp(uri, { blur: 18, dim: dark ? 22 : 0, filter: dark ? 'none' : 'morandi' });
    state = { ...state, ...(await action({ action: 'saveChatBlur', base64: out.base64 })) };
    const newChatSrc = getEditingTheme().wallpapers?.chat?.src;
    if (newChatSrc) assetCache.set(newChatSrc, out.uri);
    previewView = 'chat';
    toast('对话页已切换为柔焦毛玻璃版');
    syncPreview();
    if (activeTab === 'customize') renderWorkspace();
  } catch (e) { toast(String(e), true); }
}

async function toggleReadingVeil(): Promise<void> {
  if (!state) return;
  const t = getEditingTheme();
  const nextOn = !Boolean(t.wallpapers?.chatColumn?.src?.includes('wp-colveil-'));
  previewView = 'chat';
  if (isStandalone) {
    const next = { ...t, wallpapers: { ...t.wallpapers } };
    if (nextOn) {
      const fakeSrc = `assets/wp-colveil-demo-${Date.now()}.svg`;
      assetCache.set(fakeSrc, `data:image/svg+xml;utf8,${encodeURIComponent(buildReadingVeilSvg(t.seeds.background, isDarkColor(t.seeds.background)))}`);
      next.wallpapers.chatColumn = { src: fakeSrc, rendering: 'auto', opacity: 0.92 };
    } else delete next.wallpapers.chatColumn;
    setEditingTheme(next);
    syncPreview();
    toast(nextOn ? '已开启阅读护眼纱' : '已关闭阅读护眼纱');
    return;
  }
  try {
    state = { ...state, ...(await action({ action: 'toggleColVeil', enabled: nextOn })) };
    syncPreview();
    if (activeTab === 'customize') renderWorkspace();
    toast(nextOn ? '已开启阅读护眼纱' : '已关闭阅读护眼纱');
  } catch (e) { toast(String(e), true); }
}

// ============================================================================
// Upload & Crop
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
  if (useCrop) { w = 1920; h = 1080; }
  else if (w > 2560 || h > 2560) {
    const r = Math.min(2560 / w, 2560 / h);
    w = Math.max(1, Math.round(w * r)); h = Math.max(1, Math.round(h * r));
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
    const dw = nw * coverScale, dh = nh * coverScale;
    const fx = Math.max(0, Math.min(100, opts.focusX ?? 50)) / 100;
    const fy = Math.max(0, Math.min(100, opts.focusY ?? 50)) / 100;
    ctx.drawImage(img, (w - dw) * fx, (h - dh) * fy, dw, dh);
  } else {
    ctx.drawImage(img, -pad, -pad, w + pad * 2, h + pad * 2);
  }
  ctx.filter = 'none';

  const dim = Math.max(0, Math.min(0.65, (opts.dim || 0) / 100));
  if (dim > 0) {
    ctx.fillStyle = `rgba(6, 10, 16, ${(dim * 0.65).toFixed(3)})`;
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

async function uploadEncodedAsset(title: string, finalExt: '.png' | '.jpg' | '.jpeg' | '.webp' | '.svg', b64: string, uri: string, switchAfter = true): Promise<LibraryAsset> {
  let asset: LibraryAsset;
  if (b64.length <= DIRECT_UPLOAD_B64_LIMIT) {
    uploadProgress = { ...uploadProgress, active: true, pct: 75 };
    renderWorkspace();
    const res = await callServer<{ asset: LibraryAsset; library: LibraryAsset[] }>('app_upload_direct', { title, ext: finalExt, base64: b64 });
    asset = res.asset;
    if (state) state.library = res.library;
  } else {
    const total = Math.ceil(b64.length / CHUNK_B64_SIZE);
    const st = await callServer<{ uploadId: string }>('app_upload_start', { title, ext: finalExt, totalChunks: total });
    for (let i = 0; i < total; i++) {
      uploadProgress = { ...uploadProgress, active: true, pct: Math.round(30 + ((i + 1) / total) * 62) };
      renderWorkspace();
      await callServer('app_upload_chunk', { uploadId: st.uploadId, index: i, chunkBase64: b64.slice(i * CHUNK_B64_SIZE, (i + 1) * CHUNK_B64_SIZE) });
    }
    const fin = await callServer<{ asset: LibraryAsset; library: LibraryAsset[] }>('app_upload_finish', { uploadId: st.uploadId });
    asset = fin.asset;
    if (state) state.library = fin.library;
  }

  assetCache.set(asset.src, uri);
  if (switchAfter && uploadOptions.applyNow && state) {
    const t = { ...getEditingTheme() };
    t.wallpapers = {
      ...t.wallpapers,
      home: { src: asset.src, rendering: 'auto', opacity: t.wallpapers?.home?.opacity ?? 0.92 },
      chat: { src: asset.src, rendering: 'auto', opacity: t.wallpapers?.chat?.opacity ?? 0.2 },
    };
    if (uploadOptions.autoPalette) {
      const tone = await analyzeImageTone(uri);
      t.seeds = preserveSurfaceAlpha(synthesizePalette(tone.hue, tone.sat, tone.isBright), t.seeds);
    }
    setEditingTheme(t);
    await persistThemes(`已应用「${asset.title}」`, true);
    void syncSidebarRasterIfNeeded(true);
  } else if (switchAfter) {
    toast(`已加入我的壁纸「${asset.title}」`);
  }
  if (switchAfter) { activeTab = 'gallery'; galleryFilter = 'all'; }
  return asset;
}

function clearPendingPhoto(): void {
  if (pendingPhoto) { URL.revokeObjectURL(pendingPhoto.objectUrl); pendingPhoto = null; }
}

async function handleSelectedFiles(fileList: FileList | File[]): Promise<void> {
  const files = Array.from(fileList);
  if (!files.length) return;
  if (files.length === 1) { await handleSingleFile(files[0], false); return; }
  let imported = 0;
  try {
    for (let i = 0; i < files.length; i++) {
      uploadProgress = { active: true, pct: Math.round(((i + 0.3) / files.length) * 100), label: `正在导入 ${i + 1} / ${files.length}…` };
      renderWorkspace();
      if (await handleSingleFile(files[i], true, i === files.length - 1)) imported++;
    }
    if (imported > 0) toast(`已批量导入 ${imported} 张壁纸`);
  } finally {
    uploadProgress = { active: false, pct: 0, label: '' };
    syncAll();
  }
}

async function handleSingleFile(file: File, skipStudio = false, isLastInBatch = true): Promise<boolean> {
  const m = file.name.toLowerCase().match(/\.(png|jpe?g|webp|svg)$/);
  const origExt = m ? (`.${m[1]}` as '.png' | '.jpg' | '.jpeg' | '.webp' | '.svg') : (file.type === 'image/png' ? '.png' : file.type === 'image/webp' ? '.webp' : file.type === 'image/jpeg' ? '.jpg' : null);
  if (!origExt) { if (!skipStudio) toast('仅支持 PNG · JPG · WebP · SVG', true); return false; }

  const title = (file.name && file.name.replace(/\.[^.]+$/, '')) || `剪贴板壁纸-${new Date().toTimeString().slice(0, 5).replace(':', '')}`;
  const buf = await file.arrayBuffer();
  const isStaticRaster = origExt !== '.svg' && !(origExt === '.webp' && isAnimWebp(buf));

  if (!skipStudio && isStaticRaster && uploadOptions.tuneBeforeUpload) {
    clearPendingPhoto();
    pendingPhoto = { file, objectUrl: URL.createObjectURL(file), title, blur: 0, dim: 0, zoom: 1, focusX: 50, focusY: 50, filter: 'none' };
    activeTab = 'upload';
    syncChrome();
    renderWorkspace();
    return true;
  }

  try {
    if (!skipStudio) { uploadProgress = { active: true, pct: 20, label: '' }; renderWorkspace(); }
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
    await uploadEncodedAsset(title, finalExt, b64, uri, isLastInBatch);
    return true;
  } catch (err) {
    toast(err instanceof Error ? err.message : String(err), true);
    return false;
  } finally {
    if (!skipStudio) { uploadProgress = { active: false, pct: 0, label: '' }; syncAll(); }
  }
}

async function commitPendingPhoto(): Promise<void> {
  if (!pendingPhoto) return;
  const p = pendingPhoto;
  try {
    uploadProgress = { active: true, pct: 25, label: '' };
    renderWorkspace();
    const opt = await renderProcessedWebp(p.objectUrl, { blur: p.blur, dim: p.dim, filter: p.filter, zoom: p.zoom, focusX: p.focusX, focusY: p.focusY });
    clearPendingPhoto();
    await uploadEncodedAsset(p.title.trim() || '自定义壁纸', opt.ext, opt.base64, opt.uri);
  } catch (err) {
    toast(err instanceof Error ? err.message : String(err), true);
  } finally {
    uploadProgress = { active: false, pct: 0, label: '' };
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

// ============================================================================
// Selection, Schemes & Modals
// ============================================================================
async function selectPreset(presetId: string): Promise<void> {
  if (!state) return;
  const preset = state.presets.find((p) => p.id === presetId);
  if (!preset) return;
  if (autoSaveTimer) { window.clearTimeout(autoSaveTimer); autoSaveTimer = null; isSaving = false; }

  const prevCol = state.darkTheme.wallpapers?.chatColumn;
  const builtDark = buildThemeFromPreset(preset, state.themeLabel, 'dark');
  const builtLight = buildThemeFromPreset(preset, state.themeLabel, 'light');
  builtDark.seeds = preserveSurfaceAlpha(builtDark.seeds, state.darkTheme.seeds);
  builtLight.seeds = preserveSurfaceAlpha(builtLight.seeds, state.lightTheme.seeds);
  if (prevCol?.src?.includes('wp-colveil-')) {
    builtDark.wallpapers = { ...builtDark.wallpapers, chatColumn: prevCol };
    builtLight.wallpapers = { ...builtLight.wallpapers, chatColumn: prevCol };
  }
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

async function selectCustom(src: string, title: string): Promise<void> {
  if (!state) return;
  const t = { ...getEditingTheme() };
  t.wallpapers = {
    ...t.wallpapers,
    home: { src, rendering: 'auto', opacity: t.wallpapers?.home?.opacity ?? 0.92 },
    chat: { src, rendering: 'auto', opacity: t.wallpapers?.chat?.opacity ?? 0.2 },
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
    toast('已删除');
    syncAll();
  } catch (err) { toast(err instanceof Error ? err.message : String(err), true); }
}

function openSaveSchemeModal(): void {
  if (!state) return;
  const homeSrc = getEditingTheme().wallpapers?.home?.src || '';
  const defTitle = state.library.find((a) => a.src === homeSrc)?.title || '我的方案';
  const dlg = document.createElement('dialog');
  dlg.className = 'mini-modal';
  dlg.innerHTML = `<h3>保存当前方案</h3>
    <p style="margin:0 0 10px;font-size:12.5px;color:var(--ink-2);">将完整保存当前壁纸、全窗透明度、侧栏透显、护眼纱与配色，换图后可随时一键还原。</p>
    <input class="input" type="text" maxlength="32" value="${esc(defTitle)}" placeholder="给方案起个名字…"/>
    <div class="modal-actions">
      <button type="button" class="btn" data-cancel>取消</button>
      <button type="button" class="btn btn-cta" data-ok>保存方案</button>
    </div>`;
  const inp = dlg.querySelector<HTMLInputElement>('input')!;
  dlg.querySelector('[data-cancel]')!.addEventListener('click', () => dlg.close());
  const submit = async () => {
    const name = inp.value.trim() || defTitle;
    if (isStandalone) { dlg.close(); toast(`已保存方案「${name}」`); return; }
    try {
      const res = await action({ action: 'saveScheme', title: name });
      if (state && Array.isArray(res.savedSchemes)) state.savedSchemes = res.savedSchemes;
      dlg.close();
      toast(`已保存方案「${name}」`);
      if (activeTab === 'customize') renderWorkspace();
    } catch (e) { toast(String(e), true); }
  };
  dlg.querySelector('[data-ok]')!.addEventListener('click', () => void submit());
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') void submit(); });
  dlg.onclose = () => dlg.remove();
  document.body.append(dlg);
  dlg.showModal();
  inp.select();
}

async function applySavedScheme(id: string): Promise<void> {
  if (!state) return;
  try {
    const res = await action({ action: 'applyScheme', id });
    state = { ...state, ...res };
    syncActiveCards();
    syncChrome();
    syncPreview();
    if (activeTab === 'customize') renderWorkspace();
    toast(`已还原方案「${res.appliedScheme || ''}」`);
    void syncSidebarRasterIfNeeded(true);
  } catch (e) { toast(String(e), true); }
}

async function deleteSavedScheme(id: string): Promise<void> {
  if (!state) return;
  try {
    const res = await action({ action: 'deleteScheme', id });
    if (Array.isArray(res.savedSchemes)) state.savedSchemes = res.savedSchemes;
    renderWorkspace();
    toast('已删除方案');
  } catch (e) { toast(String(e), true); }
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

async function toggleFavorite(targetId: string): Promise<void> {
  if (!targetId || !state) return;
  const cur = state.favorites || [];
  state.favorites = cur.includes(targetId) ? cur.filter((x) => x !== targetId) : [targetId, ...cur];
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
  const borderCol = s.border || 'rgba(148,163,184,0.14)';
  const cardBorder = s.cardBorder || borderCol;
  const visualDark = isDarkColor(s.background);
  const colVeilOn = Boolean(colSrc && colSrc.includes('wp-colveil-'));

  const paneContent =
    previewView === 'home'
      ? `<img class="stage-img stage-home-mask" data-asset-src="${esc(homeSrc || '')}" src="${esc(homeUri || '')}" style="opacity:${homeUri ? (wp.home?.opacity ?? 1) : 0};" alt=""/>
         <div class="stage-inner stage-home-inner">
           <div class="stage-greet" style="background:${visualDark ? 'rgba(9,13,18,0.54)' : 'rgba(255,255,255,0.78)'};color:${esc(s.foreground)};">今天想构建什么？</div>
           <div class="stage-input" style="background:${esc(cardBg)};border:1px solid ${esc(cardBorder)};color:${esc(s.foreground)};">
             <span style="opacity:0.55;">随时提问...</span>
             <span class="stage-send" style="background:${esc(s.primary)};color:${esc(s.primaryForeground)};">${IC.arrowUp}</span>
           </div>
         </div>`
      : `<img class="stage-img" data-asset-src="${esc(chatSrc || '')}" src="${esc(chatUri || '')}" style="opacity:${chatUri ? (wp.chat?.opacity ?? 1) : 0};" alt=""/>
         ${colSrc ? `<div class="stage-col-layer"><img data-asset-src="${esc(colSrc)}" src="${esc(colUri || '')}" style="opacity:${colUri ? (wp.chatColumn?.opacity ?? 0.92) : 0};" alt=""/></div>` : ''}
         <div class="stage-inner stage-chat-inner">
           <div class="stage-bubble" style="background:${esc(cardBg)};border:1px solid ${esc(cardBorder)};color:${esc(s.foreground)};">侧栏、首页与对话区浑然一体</div>
           <div class="stage-reply" style="color:${esc(s.foreground)};">
             当前预设 · <code style="color:${esc(s.codeForeground)};">${esc(state!.themeLabel)}</code>
           </div>
         </div>`;

  const homeOp = wp.home?.opacity ?? 0.92;
  const chatOp = wp.chat?.opacity ?? 0.2;
  const sideSrc = homeSrc || chatSrc;
  const sideUri = getCachedUri(sideSrc);
  if (sideSrc && !sideUri) enqueueAsset(sideSrc, true);
  const sbVeilOn = Boolean(state!.windows && state!.sidebarVeil && (state!.sidebarOpacity ?? 0) > 0);
  const sbOpPct = state!.windows ? (state!.sidebarVeil ? (state!.sidebarOpacity ?? 24) : 0) : 100;
  const sbPreviewOp = sbVeilOn ? (state!.sidebarOpacity ?? 24) / 100 : 0;
  const sbBlurPx = ((state!.sidebarBlur ?? 10) * 0.42).toFixed(1);
  const unifiedPct = Math.max(8, Math.min(50, Math.round(chatOp * 100)));
  const curTitle = state!.library.find((a) => a.src === homeSrc)?.title || '当前壁纸';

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
        <div class="stage-top-left">
          <button type="button" class="stage-badge expand" title="全屏预览">⛶ 展开</button>
        </div>
        <div class="stage-float-seg">
          <button type="button" data-act="pview" data-v="home" class="${previewView === 'home' ? 'on' : ''}">首页</button>
          <button type="button" data-act="pview" data-v="chat" class="${previewView === 'chat' ? 'on' : ''}">对话</button>
        </div>
        ${paneContent}
      </div>
    </div>

    <div class="quick-op">
      <div class="quick-head">
        <strong class="current-title" title="${esc(curTitle)}">${esc(curTitle)}</strong>
        <button type="button" class="save-scheme-mini" data-act="save-scheme" title="保存当前壁纸、透明度与配色，换图后可一键还原">+ 保存方案</button>
      </div>

      <div class="qo-row">
        <span class="qo-lbl">全窗氛围</span>
        <input class="range" type="range" min="8" max="50" step="1" value="${unifiedPct}" data-act="q-unified" ${!wp.home?.src ? 'disabled' : ''}/>
        <span class="pct" data-op-readout="unified">${wp.home?.src ? `${unifiedPct}%` : '关'}</span>
      </div>

      ${splitSlidersOpen ? `
        <div class="qo-row">
          <span class="qo-lbl">首页壁纸</span>
          <input class="range" type="range" min="0.05" max="1" step="0.01" value="${homeOp}" data-act="q-op" data-s="home" ${!wp.home?.src ? 'disabled' : ''}/>
          <span class="pct" data-op-readout="home">${wp.home?.src ? `${Math.round(homeOp * 100)}%` : '关'}</span>
        </div>
        <div class="qo-row">
          <span class="qo-lbl">对话背景</span>
          <input class="range" type="range" min="0.05" max="1" step="0.01" value="${chatOp}" data-act="q-op" data-s="chat" ${!wp.chat?.src ? 'disabled' : ''}/>
          <span class="pct" data-op-readout="chat">${wp.chat?.src ? `${Math.round(chatOp * 100)}%` : '关'}</span>
        </div>
        ${state!.windows ? `
        <div class="qo-row">
          <span class="qo-lbl">侧栏透显</span>
          <input class="range" type="range" min="0" max="55" step="1" value="${sbOpPct}" data-act="q-sb" ${!sideSrc ? 'disabled' : ''}/>
          <span class="pct" data-op-readout="sidebar">${sbOpPct > 0 ? `${sbOpPct}%` : '关'}</span>
        </div>` : ''}
      ` : ''}

      <div class="quick-pills">
        ${state!.windows ? `<button type="button" class="pill-toggle ${sbVeilOn ? 'on' : ''}" data-act="unify-all" title="侧栏、首页与对话区一键同色同图统一">
          <span class="pill-dot"></span>全窗一体
        </button>` : ''}
        <button type="button" class="pill-toggle ${colVeilOn ? 'on' : ''}" data-act="col-veil" title="中间文字栏柔和护眼纱：文字更清晰，两侧保留壁纸">
          <span class="pill-dot"></span>阅读护眼纱
        </button>
        <button type="button" class="pill-toggle" data-act="toggle-split">
          ${splitSlidersOpen ? '收起 ▴' : '分开调 ▾'}
        </button>
      </div>
    </div>
  `;
}

function renderGalleryTiles(): string {
  const activeHomeSrc = getEditingTheme().wallpapers?.home?.src;
  const favSet = new Set(state!.favorites || []);
  const q = galleryQuery.trim().toLowerCase();
  const matches = (text: string) => !q || text.toLowerCase().includes(q);
  const custom = state!.library.filter((a) => !a.builtin);

  const items: string[] = [];
  if (galleryFilter === 'all' || galleryFilter === 'custom' || galleryFilter === 'favorites') {
    for (const a of custom) {
      if (galleryFilter === 'favorites' && !favSet.has(a.src)) continue;
      if (!matches(a.title)) continue;
      const uri = getCachedUri(a.src);
      const active = activeHomeSrc === a.src;
      const fav = favSet.has(a.src);
      items.push(`
        <div class="photo-card ${active ? 'active' : ''} ${uri ? 'loaded' : ''}" data-act="pick-custom" data-src="${esc(a.src)}" data-title="${esc(a.title)}" role="button" tabindex="0">
          <img data-asset-src="${esc(a.src)}" src="${esc(uri || '')}" style="opacity:${uri ? 1 : 0};" alt="${esc(a.title)}"/>
          <div class="photo-scrim"></div>
          <span class="photo-title">${esc(a.title)}</span>
          <button type="button" class="photo-act-btn photo-fav ${fav ? 'on' : ''}" data-act="fav" data-id="${esc(a.src)}" title="${fav ? '取消收藏' : '收藏'}">${fav ? IC.starFilled : IC.star}</button>
          <span class="photo-check">${IC.check}</span>
          <button type="button" class="photo-act-btn photo-del" data-act="del-custom" data-src="${esc(a.src)}" title="删除">${IC.x}</button>
          <button type="button" class="photo-act-btn photo-ren" data-act="ren-custom" data-src="${esc(a.src)}" data-title="${esc(a.title)}" title="重命名">${IC.edit}</button>
        </div>`);
    }
  }

  for (const p of state!.presets) {
    if (galleryFilter === 'favorites' && !favSet.has(p.id)) continue;
    if (galleryFilter === 'custom') continue;
    if (galleryFilter === 'live' && p.category !== 'live') continue;
    if (galleryFilter === 'dark_tone' && p.mode !== 'dark') continue;
    if (galleryFilter === 'light_tone' && p.mode !== 'light') continue;
    if (galleryFilter === 'static' && p.animated) continue;
    if (galleryFilter === 'animated' && !p.animated) continue;
    if ((galleryFilter === 'rich' || galleryFilter === 'cosmos' || galleryFilter === 'nature' || galleryFilter === 'zen') && p.category !== galleryFilter) continue;
    if (!matches(`${p.title} ${p.subtitle} ${labels[p.category as GalleryFilter] || ''}`)) continue;
    const uri = getCachedUri(p.src);
    const active = activeHomeSrc === p.src;
    const fav = favSet.has(p.id);
    items.push(`
      <div class="photo-card ${active ? 'active' : ''} ${uri ? 'loaded' : ''}" data-act="pick-preset" data-id="${esc(p.id)}" data-preset-src="${esc(p.src)}" role="button" tabindex="0">
        <img data-asset-src="${esc(p.src)}" src="${esc(uri || '')}" style="opacity:${uri ? 1 : 0};" alt="${esc(p.title)}"/>
        <div class="photo-scrim"></div>
        ${p.animated ? `<span class="photo-anim">${p.category === 'live' ? '互动' : '动态'}</span>` : ''}
        <button type="button" class="photo-act-btn photo-fav ${fav ? 'on' : ''}" data-act="fav" data-id="${esc(p.id)}" title="${fav ? '取消收藏' : '收藏'}">${fav ? IC.starFilled : IC.star}</button>
        <span class="photo-title">${esc(p.title)}</span>
        <span class="photo-check">${IC.check}</span>
      </div>`);
  }

  if (!items.length) {
    return `<div class="empty-note">${galleryFilter === 'favorites' ? '悬停任意壁纸点击星标即可收藏' : '未找到匹配的壁纸'}</div>`;
  }
  return items.join('');
}

function renderGallery(): string {
  const allCount = state!.presets.length + state!.library.filter((a) => !a.builtin).length;
  const favCount = (state!.favorites || []).length;
  const visibleFilters = filterOrder.filter((k) => k !== 'recent');
  return `
    <div class="search-row">
      <span class="search-ic">${IC.search}</span>
      <input id="gallerySearch" class="search-input" type="search" value="${esc(galleryQuery)}" placeholder="搜索壁纸，或按 Ctrl+V 直接粘贴图片…" aria-label="搜索壁纸"/>
      ${galleryQuery ? `<button type="button" class="search-clear" data-act="clear-search" aria-label="清空">${IC.x}</button>` : ''}
    </div>
    <div class="filter-bar">
      ${visibleFilters.map((key) => {
        const badge = key === 'all' ? `<em>${allCount}</em>` : key === 'favorites' && favCount > 0 ? `<em>${favCount}</em>` : '';
        return `<button type="button" class="chip ${galleryFilter === key ? 'on' : ''}" data-act="gfilter" data-v="${key}" aria-pressed="${galleryFilter === key}">${labels[key]}${badge}</button>`;
      }).join('')}
    </div>
    <div class="gallery" tabindex="0" aria-label="壁纸列表" data-filter="${galleryFilter}"><div class="tiles">${renderGalleryTiles()}</div></div>
  `;
}

function renderUpload(): string {
  if (pendingPhoto) {
    const filterCss = FILM_FILTERS.find((f) => f.key === pendingPhoto!.filter)?.css || 'none';
    const imgFilter = [filterCss !== 'none' ? filterCss : '', pendingPhoto.blur > 0 ? `blur(${pendingPhoto.blur}px)` : ''].filter(Boolean).join(' ') || 'none';
    const dimAlpha = (pendingPhoto.dim / 100) * 0.65;
    return `
      <div id="prepStage" class="prep-stage">
        <img id="prepImg" src="${esc(pendingPhoto.objectUrl)}" style="filter:${imgFilter};object-position:${pendingPhoto.focusX}% ${pendingPhoto.focusY}%;transform:scale(${(pendingPhoto.zoom * (pendingPhoto.blur > 0 ? 1.07 : 1)).toFixed(3)});" alt="预览"/>
        <div id="prepVig" class="prep-vignette" style="background:rgba(6,10,16,${dimAlpha.toFixed(2)});"></div>
        <span class="prep-hint">拖动调整取景位置</span>
      </div>
      ${uploadProgress.active ? `<div class="progress"><div style="width:${uploadProgress.pct}%;"></div></div>` : ''}
      <div class="group">
        <div class="row-stack">
          <div class="row-top"><span class="row-label">构图缩放</span><span class="pct" data-prep-r="zoom">${pendingPhoto.zoom.toFixed(2)}×</span></div>
          <div class="slider-row"><input class="range" type="range" min="1" max="2.2" step="0.05" value="${pendingPhoto.zoom}" data-act="prep-zoom"/></div>
        </div>
        <div class="row-stack">
          <div class="row-top"><span class="row-label">柔和虚化</span><span class="pct" data-prep-r="blur">${pendingPhoto.blur}px</span></div>
          <div class="slider-row"><input class="range" type="range" min="0" max="18" step="1" value="${pendingPhoto.blur}" data-act="prep-blur"/></div>
        </div>
        <div class="row-stack">
          <div class="row-top"><span class="row-label">压暗护眼</span><span class="pct" data-prep-r="dim">${pendingPhoto.dim}%</span></div>
          <div class="slider-row"><input class="range" type="range" min="0" max="55" step="1" value="${pendingPhoto.dim}" data-act="prep-dim"/></div>
        </div>
        <div class="row-stack">
          <span class="row-label">滤镜风格</span>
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

  return `
    <div id="dropzone" class="drop" role="button" tabindex="0">
      <div class="drop-circle">${IC.upload}</div>
      <div class="drop-title">${uploadProgress.label || '点击、拖入本地图片，或按 Ctrl+V 直接粘贴'}</div>
      <div class="drop-sub">支持单图裁剪调色或多图批量直传 · PNG · JPG · WebP · SVG</div>
      <input id="fileInput" type="file" multiple accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml" class="hidden"/>
    </div>
    ${uploadProgress.active ? `<div class="progress"><div style="width:${uploadProgress.pct}%;"></div></div>` : ''}
    <div class="group">
      <div class="row"><span class="row-label">上传前打开构图裁剪与虚化</span>${sw(uploadOptions.tuneBeforeUpload, 'data-act="uopt" data-k="tuneBeforeUpload"')}</div>
      <div class="row"><span class="row-label">导入后自动应用并提取配色</span>${sw(uploadOptions.applyNow, 'data-act="uopt" data-k="applyNow"')}</div>
      <div class="row">
        <div class="field-row" style="width:100%;">
          <input id="localPath" class="input" type="text" placeholder="或直接粘贴本机图片路径…"/>
          <button type="button" class="btn btn-cta" data-act="import-path">导入</button>
        </div>
      </div>
    </div>`;
}

function renderCustomize(): string {
  const t = getEditingTheme();
  const s = t.seeds;
  const sbVeilOn = Boolean(state!.windows && state!.sidebarVeil);
  const sbBlur = state!.sidebarBlur ?? 10;
  const colVeilOn = Boolean(t.wallpapers?.chatColumn?.src?.includes('wp-colveil-'));
  const chatBlurOn = Boolean(t.wallpapers?.chat?.src?.includes('wp-chatblur-'));
  const cardAlphaPct = Math.round(splitHexAlpha(s.card || s.background).alpha * 100);
  const schemes = state!.savedSchemes || [];
  const orbs: Array<{ k: keyof AntigravityTheme['seeds']; n: string }> = [
    { k: 'background', n: '背景' }, { k: 'foreground', n: '文字' }, { k: 'primary', n: '主色' }, { k: 'card', n: '卡片' },
  ];

  const schemesHtml = schemes.length
    ? `<div class="scheme-grid">${schemes.map((sc) => {
        const uri = getCachedUri(sc.thumbSrc);
        if (sc.thumbSrc && !uri) enqueueAsset(sc.thumbSrc, true);
        return `<div class="scheme-card" data-act="apply-scheme" data-id="${esc(sc.id)}" role="button" tabindex="0" title="一键还原「${esc(sc.name)}」">
          <img class="scheme-thumb" data-asset-src="${esc(sc.thumbSrc)}" src="${esc(uri || '')}" style="opacity:${uri ? 1 : 0.2};" alt="${esc(sc.name)}"/>
          <button type="button" class="scheme-del" data-act="del-scheme" data-id="${esc(sc.id)}" title="删除方案">${IC.x}</button>
          <div class="scheme-body">
            <span class="scheme-name">${esc(sc.name)}</span>
            <span class="scheme-meta">${esc(sc.summary)}</span>
          </div>
        </div>`;
      }).join('')}</div>`
    : `<div class="scheme-empty">调好喜欢的壁纸和透明度后，点右上角「保存当前方案」，下次换别的壁纸也能一键切回。</div>`;

  return `
    <div class="group">
      <div class="group-head">
        <div><span class="group-head-title">我的方案</span><span class="group-head-sub">${schemes.length} 套已存</span></div>
        <button type="button" class="btn btn-cta" style="height:29px;padding:0 12px;font-size:12.5px;" data-act="save-scheme">+ 保存当前方案</button>
      </div>
      ${schemesHtml}
    </div>

    <div class="group">
      <div class="group-title">基础效果</div>
      <div class="row"><span class="row-label">阅读护眼纱（文字清透 · 两侧留景）</span>${sw(colVeilOn, 'data-act="col-veil-sw"')}</div>
      <div class="row"><span class="row-label">对话区柔焦毛玻璃版</span>${sw(chatBlurOn, 'data-act="chat-blur-sw"')}</div>
      ${state!.windows ? `
      <div class="row-stack">
        <div class="row-top"><span class="row-label">侧栏一体透显（自适应窗口宽度）</span>${sw(sbVeilOn, 'data-act="sb-on"')}</div>
        ${sbVeilOn ? `<div class="slider-row"><span class="sub-lbl">毛玻璃</span><input class="range" type="range" min="0" max="24" step="1" value="${sbBlur}" data-act="sb-blur"/><span class="pct" data-sb-readout="blur">${sbBlur}px</span></div>` : ''}
      </div>` : ''}
    </div>

    <details class="fold">
      <summary><span>更多配色与偏好</span><span class="fold-sub">卡片通透 · 自定义颜色 · 重置</span>${FOLD_CHEV}</summary>
      <div class="row-stack">
        <div class="row-top"><span class="row-label">输入框与卡片不透明度</span><span class="pct" data-surface-readout="card">${cardAlphaPct}%</span></div>
        <div class="slider-row"><input class="range" type="range" min="45" max="100" step="1" value="${cardAlphaPct}" data-act="card-alpha"/></div>
      </div>
      <div class="row-stack">
        <div class="row-top">
          <span class="row-label">自定义主题色</span>
          <button type="button" class="btn-link" data-act="auto-color">从壁纸自动取色</button>
        </div>
        <div class="orbs">
          ${orbs.map((o) => {
            const hex = (s[o.k] || '#000000').slice(0, 7);
            return `<div class="orb-item"><span class="orb" style="background:${esc(hex)};"><input type="color" value="${esc(hex)}" data-act="seed" data-k="${o.k}"/></span><span class="orb-label">${o.n}</span></div>`;
          }).join('')}
        </div>
      </div>
      <div class="row"><span class="row-label">深浅外观同步生效</span>${sw(state!.syncGlobal, 'data-act="toggle-sync"')}</div>
      <div class="row"><span class="row-label">恢复出厂默认配置</span><button type="button" class="btn-link" data-act="reset">重置</button></div>
    </details>
  `;
}

// ============================================================================
// Persistent Shell & Surgical Updates
// ============================================================================
function paletteMode(): ThemeMode {
  return lum(getEditingTheme().seeds.background) > 0.4 ? 'light' : 'dark';
}

async function switchPalette(mode: ThemeMode) {
  if (!state || mode === paletteMode()) return;
  if (isSaving && !autoSaveTimer) return toast('正在保存，请稍后');
  if (autoSaveTimer) { window.clearTimeout(autoSaveTimer); autoSaveTimer = null; }
  const theme = getEditingTheme();
  const src = theme.wallpapers?.home?.src || theme.wallpapers?.chat?.src;
  const preset = state.presets.find((p) => p.src === src && p.mode === mode);
  const [h, sat] = rgbToHsl(...(parseHexRgb(theme.seeds.primary) || [45, 140, 160]));
  const next = preset || {
    seeds: synthesizePalette(h, sat, mode === 'light'),
    syntax: mode === 'light' ? LIGHT_SYNTAX_BASE : DARK_SYNTAX_BASE,
  };
  setEditingTheme({ ...theme, seeds: preserveSurfaceAlpha({ ...next.seeds }, theme.seeds), syntax: { ...next.syntax } });
  syncChrome();
  syncPreview();
  if (activeTab === 'customize') renderWorkspace();
  if (!isStandalone) await persistThemes(mode === 'light' ? '已切换为浅色氛围' : '已切换为深色氛围', true);
}

function mountShell(): void {
  const root = document.getElementById('root');
  if (!root || !state || shellMounted) return;
  shellMounted = true;
  root.innerHTML = `
    <div class="ambient-bg" aria-hidden="true">
      <img class="ambient-layer" alt=""/>
      <img class="ambient-layer" alt=""/>
      <div class="ambient-orb ambient-orb-a"></div>
      <div class="ambient-orb ambient-orb-b"></div>
      <div class="ambient-veil"></div>
    </div>
    <header class="topbar">
      <div class="brand">
        ${BRAND_MARK}
        <div class="brand-text">
          <span class="brand-name">流光绘境</span>
          <span class="brand-sub">Lumina</span>
        </div>
        <span class="sync-dot" title="已同步"></span>
      </div>
      <nav class="seg pages" aria-label="导航">
        <button type="button" data-nav="gallery">画廊</button>
        <button type="button" data-nav="upload">上传</button>
        <button type="button" data-nav="customize">方案与设置</button>
      </nav>
      <div class="top-actions">
        <button type="button" class="icon-btn" data-top="undo" title="撤销上一次修改">${IC.undo}</button>
        <div class="seg appearance" role="group" aria-label="切换深浅">
          <button type="button" data-pal="light">浅色</button>
          <button type="button" data-pal="dark">深色</button>
        </div>
      </div>
    </header>
    <main class="main">
      <section class="workspace" data-tab="${activeTab}"></section>
      <aside class="preview-col"></aside>
    </main>
  `;

  root.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((btn) => {
    btn.onclick = () => { activeTab = btn.dataset.nav as TabKey; syncChrome(); renderWorkspace(); };
  });
  root.querySelectorAll<HTMLButtonElement>('[data-pal]').forEach((btn) => {
    btn.onclick = () => void switchPalette(btn.dataset.pal as ThemeMode);
  });
  root.querySelector<HTMLButtonElement>('[data-top="undo"]')!.onclick = () => void triggerUndo();

  window.addEventListener('paste', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) pastedFiles.push(f);
      }
    }
    if (pastedFiles.length) { e.preventDefault(); void handleSelectedFiles(pastedFiles); }
  });
}

async function triggerUndo(): Promise<void> {
  if (!state || isStandalone) return;
  try {
    state = { ...state, ...(await action({ action: 'undo' })) };
    syncActiveCards();
    syncChrome();
    syncPreview();
    if (activeTab === 'customize') renderWorkspace();
    toast('已撤销上一次修改');
    void syncSidebarRasterIfNeeded(true);
  } catch (e) { toast(String(e), true); }
}

function syncChrome(): void {
  if (!state || !shellMounted) return;
  const tone = paletteMode();
  const theme = getEditingTheme();
  document.documentElement.dataset.theme = tone;
  document.documentElement.style.setProperty('--aura', theme.seeds.primary || '#68d8c0');
  document.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((b) => b.classList.toggle('on', b.dataset.nav === activeTab));
  document.querySelectorAll<HTMLButtonElement>('[data-pal]').forEach((b) => {
    const on = b.dataset.pal === tone;
    b.classList.toggle('on', on);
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
  ws.innerHTML = activeTab === 'gallery' ? renderGallery() : activeTab === 'upload' ? renderUpload() : renderCustomize();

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
  if (vig) vig.style.background = `rgba(6,10,16,${((pendingPhoto.dim / 100) * 0.65).toFixed(2)})`;
}

function bindPreviewEvents(pCol: HTMLElement): void {
  pCol.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
    const act = el.dataset.act;
    if (act === 'pview') el.onclick = () => { previewView = (el.dataset.v as PreviewView) || 'home'; syncPreview(); };
    else if (act === 'col-veil') el.onclick = () => void toggleReadingVeil();
    else if (act === 'save-scheme') el.onclick = () => openSaveSchemeModal();
    else if (act === 'toggle-split') el.onclick = () => { splitSlidersOpen = !splitSlidersOpen; syncPreview(); };
    else if (act === 'unify-all') el.onclick = async () => {
      if (!state) return;
      const t = { ...getEditingTheme(), wallpapers: { ...getEditingTheme().wallpapers } };
      const mainSrc = t.wallpapers.home?.src || t.wallpapers.chat?.src;
      if (mainSrc) {
        const chatVal = t.wallpapers.chat?.opacity ?? 0.22;
        t.wallpapers.home = { src: mainSrc, rendering: 'auto', opacity: Math.max(0.88, t.wallpapers.home?.opacity ?? 0.94) };
        t.wallpapers.chat = { src: mainSrc, rendering: 'auto', opacity: chatVal };
      }
      t.seeds = { ...t.seeds, sidebar: t.seeds.background, sidebarStrong: t.seeds.background, border: '#94a3b80a' };
      setEditingTheme(t);
      if (state.windows) {
        const nextOn = !state.sidebarVeil;
        const op = Math.max(18, Math.min(34, Math.round((t.wallpapers.chat?.opacity ?? 0.22) * 100)));
        state.sidebarVeil = nextOn;
        state.sidebarOpacity = nextOn ? op : 0;
        scheduleSidebarSync({ enabled: nextOn, opacity: nextOn ? op : 0, blur: state.sidebarBlur ?? 10, mode: 'always' });
      }
      syncPreview();
      if (activeTab === 'customize') renderWorkspace();
      await persistThemes(state.sidebarVeil ? '已开启全窗一体：侧栏、首页与对话已统一' : '已关闭侧栏壁纸透显，保持同色统一', true);
    };
    else if (act === 'q-unified') (el as HTMLInputElement).oninput = () => {
      const pct = Number((el as HTMLInputElement).value);
      const chatVal = Math.round(pct) / 100;
      const homeVal = Math.min(1, Math.round((0.74 + chatVal * 0.52) * 100) / 100);
      const t = { ...getEditingTheme(), wallpapers: { ...getEditingTheme().wallpapers } };
      const mainSrc = t.wallpapers.home?.src || t.wallpapers.chat?.src;
      if (!mainSrc) return;
      t.wallpapers.home = { src: mainSrc, rendering: 'auto', opacity: homeVal };
      t.wallpapers.chat = { src: mainSrc, rendering: 'auto', opacity: chatVal };
      t.seeds = { ...t.seeds, sidebar: t.seeds.background, sidebarStrong: t.seeds.background };
      setEditingTheme(t);
      const ur = pCol.querySelector('[data-op-readout="unified"]'); if (ur) ur.textContent = `${pct}%`;
      const hSl = pCol.querySelector<HTMLInputElement>('input[data-act="q-op"][data-s="home"]');
      if (hSl) { hSl.value = String(homeVal); const hr = pCol.querySelector('[data-op-readout="home"]'); if (hr) hr.textContent = `${Math.round(homeVal * 100)}%`; }
      const cSl = pCol.querySelector<HTMLInputElement>('input[data-act="q-op"][data-s="chat"]');
      if (cSl) { cSl.value = String(chatVal); const cr = pCol.querySelector('[data-op-readout="chat"]'); if (cr) cr.textContent = `${pct}%`; }
      const img = pCol.querySelector<HTMLImageElement>('.stage-pane > .stage-img');
      if (img) img.style.opacity = String(previewView === 'home' ? homeVal : chatVal);
      if (state!.windows) {
        state!.sidebarVeil = true; state!.sidebarOpacity = pct;
        const sbSl = pCol.querySelector<HTMLInputElement>('input[data-act="q-sb"]');
        if (sbSl) { sbSl.value = String(pct); const sbr = pCol.querySelector('[data-op-readout="sidebar"]'); if (sbr) sbr.textContent = `${pct}%`; }
        const sideImg = pCol.querySelector<HTMLImageElement>('.stage-side-img');
        if (sideImg) sideImg.style.opacity = String(pct / 100);
        scheduleSidebarSync({ enabled: true, opacity: pct, blur: state!.sidebarBlur ?? 10, mode: 'always' });
      }
      scheduleAutoSave();
    };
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
      scheduleAutoSave();
    };
    else if (act === 'q-sb') (el as HTMLInputElement).oninput = () => {
      const val = Number((el as HTMLInputElement).value);
      if (!state!.windows) return;
      state!.sidebarVeil = val > 0; state!.sidebarOpacity = val;
      const qr = pCol.querySelector('[data-op-readout="sidebar"]'); if (qr) qr.textContent = val > 0 ? `${val}%` : '关';
      const sideImg = pCol.querySelector<HTMLImageElement>('.stage-side-img'); if (sideImg) sideImg.style.opacity = String(val / 100);
      scheduleSidebarSync({ enabled: val > 0, opacity: val, blur: state!.sidebarBlur ?? 10, mode: 'always' });
    };
  });
}

function saveOrder(order: GalleryFilter[]) {
  filterOrder = order;
  if (!isStandalone) void action({ action: 'sort', order }).catch(() => {});
}

function bindWorkspace(ws: HTMLElement): void {
  if (!state) return;
  bindMotion(ws);
  const strip = ws.querySelector<HTMLElement>('.filter-bar');
  if (strip) {
    bindSort(strip, saveOrder);
    strip.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); strip.scrollLeft += e.deltaY; }
    }, { passive: false });
  }

  ws.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
    const act = el.dataset.act;
    if (act === 'gfilter') el.onclick = () => { galleryFilter = (el.dataset.v as GalleryFilter) || 'all'; renderWorkspace(); };
    else if (act === 'clear-search') el.onclick = () => { galleryQuery = ''; renderWorkspace(); };
    else if (act === 'fav') el.onclick = (e) => { e.stopPropagation(); void toggleFavorite(el.dataset.id || ''); };
    else if (act === 'pick-preset') {
      el.onclick = (e) => { if ((e.target as HTMLElement).closest('[data-act="fav"]')) return; void selectPreset(el.dataset.id || ''); };
      el.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); void selectPreset(el.dataset.id || ''); } };
    }
    else if (act === 'pick-custom') {
      el.onclick = (e) => { if ((e.target as HTMLElement).closest('[data-act="del-custom"], [data-act="fav"], [data-act="ren-custom"]')) return; void selectCustom(el.dataset.src || '', el.dataset.title || '自定义壁纸'); };
      el.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); void selectCustom(el.dataset.src || '', el.dataset.title || '自定义壁纸'); } };
    }
    else if (act === 'del-custom') el.onclick = (e) => { e.stopPropagation(); void removeCustom(el.dataset.src || ''); };
    else if (act === 'ren-custom') el.onclick = (e) => { e.stopPropagation(); openRenameModal(el.dataset.src || '', el.dataset.title || ''); };
    else if (act === 'save-scheme') el.onclick = () => openSaveSchemeModal();
    else if (act === 'apply-scheme') el.onclick = (e) => { if ((e.target as HTMLElement).closest('[data-act="del-scheme"]')) return; void applySavedScheme(el.dataset.id || ''); };
    else if (act === 'del-scheme') el.onclick = (e) => { e.stopPropagation(); void deleteSavedScheme(el.dataset.id || ''); };
    else if (act === 'col-veil-sw') (el as HTMLInputElement).onchange = () => void toggleReadingVeil();
    else if (act === 'chat-blur-sw') (el as HTMLInputElement).onchange = () => void toggleChatBlur();
    else if (act === 'sb-on') (el as HTMLInputElement).onchange = () => {
      const on = (el as HTMLInputElement).checked; state!.sidebarVeil = on;
      if (on && !(state!.sidebarOpacity && state!.sidebarOpacity > 0)) state!.sidebarOpacity = 24;
      syncPreview(); renderWorkspace();
      scheduleSidebarSync({ enabled: on, opacity: on ? (state!.sidebarOpacity || 24) : 0, blur: state!.sidebarBlur ?? 10, mode: 'always' });
    };
    else if (act === 'sb-blur') (el as HTMLInputElement).oninput = () => {
      const val = Number((el as HTMLInputElement).value); state!.sidebarBlur = val;
      const r = ws.querySelector('[data-sb-readout="blur"]'); if (r) r.textContent = `${val}px`;
      const sideImg = document.querySelector<HTMLImageElement>('.stage-side-img'); if (sideImg) sideImg.style.filter = `blur(${(val * 0.42).toFixed(1)}px)`;
      scheduleSidebarSync({ enabled: !!state!.sidebarVeil, opacity: state!.sidebarOpacity ?? 24, blur: val, mode: 'always' });
    };
    else if (act === 'card-alpha') (el as HTMLInputElement).oninput = () => {
      const val = Number((el as HTMLInputElement).value); const t = { ...getEditingTheme() };
      t.seeds = applyCardSurfaceAlpha(t.seeds, val / 100); setEditingTheme(t);
      const r = ws.querySelector('[data-surface-readout="card"]'); if (r) r.textContent = `${val}%`;
      scheduleAutoSave();
    };
    else if (act === 'seed') (el as HTMLInputElement).oninput = () => {
      const k = el.dataset.k as keyof AntigravityTheme['seeds'];
      const val = (el as HTMLInputElement).value;
      const prevSeeds = getEditingTheme().seeds;
      const nextSeeds = { ...prevSeeds };
      if (k === 'background') { nextSeeds.background = val; nextSeeds.sidebar = val; nextSeeds.sidebarStrong = val; }
      else if (k === 'card') { const m = withHexAlpha(val, splitHexAlpha(prevSeeds.card).alpha); nextSeeds.card = m; nextSeeds.cardStrong = m; }
      else nextSeeds[k] = val;
      if (k === 'primary') nextSeeds.primaryForeground = bestInk(val);
      (el.parentElement as HTMLElement).style.background = val;
      setEditingTheme({ ...getEditingTheme(), seeds: nextSeeds });
      syncChrome(); syncPreview(); scheduleAutoSave();
    };
    else if (act === 'auto-color') el.onclick = async () => {
      const src = getEditingTheme().wallpapers?.home?.src || getEditingTheme().wallpapers?.chat?.src;
      if (!src) return;
      const uri = await fetchAssetNow(src); if (!uri) return;
      const tone = await analyzeImageTone(uri);
      const cur = getEditingTheme();
      setEditingTheme({ ...cur, seeds: preserveSurfaceAlpha(synthesizePalette(tone.hue, tone.sat, tone.isBright), cur.seeds) });
      syncChrome(); syncPreview(); renderWorkspace(); scheduleAutoSave('已自动取色');
    };
    else if (act === 'toggle-sync') (el as HTMLInputElement).onchange = () => {
      state!.syncGlobal = (el as HTMLInputElement).checked;
      if (state!.syncGlobal) setEditingTheme(activeMode === 'dark' ? state!.darkTheme : state!.lightTheme);
      syncPreview(); renderWorkspace(); scheduleAutoSave();
    };
    else if (act === 'reset') el.onclick = async () => {
      try { state = { ...state!, ...(await callServer<StudioState>('app_reset_defaults', {})) }; toast('已恢复默认'); syncAll(); void syncSidebarRasterIfNeeded(true); }
      catch (err) { toast(err instanceof Error ? err.message : String(err), true); }
    };
    else if (act === 'prep-zoom') (el as HTMLInputElement).oninput = () => { if (!pendingPhoto) return; pendingPhoto.zoom = Number((el as HTMLInputElement).value); const r = ws.querySelector('[data-prep-r="zoom"]'); if (r) r.textContent = `${pendingPhoto.zoom.toFixed(2)}×`; updatePrepPreview(); };
    else if (act === 'prep-blur') (el as HTMLInputElement).oninput = () => { if (!pendingPhoto) return; pendingPhoto.blur = Number((el as HTMLInputElement).value); const r = ws.querySelector('[data-prep-r="blur"]'); if (r) r.textContent = `${pendingPhoto.blur}px`; updatePrepPreview(); };
    else if (act === 'prep-dim') (el as HTMLInputElement).oninput = () => { if (!pendingPhoto) return; pendingPhoto.dim = Number((el as HTMLInputElement).value); const r = ws.querySelector('[data-prep-r="dim"]'); if (r) r.textContent = `${pendingPhoto.dim}%`; updatePrepPreview(); };
    else if (act === 'prep-filter') el.onclick = () => { if (!pendingPhoto) return; pendingPhoto.filter = (el.dataset.v as FilmFilter) || 'none'; renderWorkspace(); };
    else if (act === 'prep-cancel') el.onclick = () => { clearPendingPhoto(); renderWorkspace(); };
    else if (act === 'prep-commit') el.onclick = () => void commitPendingPhoto();
    else if (act === 'uopt') (el as HTMLInputElement).onchange = () => {
      const k = el.dataset.k as keyof typeof uploadOptions;
      uploadOptions[k] = (el as HTMLInputElement).checked;
      if (k === 'applyNow') uploadOptions.autoPalette = uploadOptions.applyNow;
    };
    else if (act === 'import-path') el.onclick = () => void importLocalPath((document.getElementById('localPath') as HTMLInputElement | null)?.value || '');
  });

  const prepStage = document.getElementById('prepStage');
  if (prepStage && pendingPhoto) {
    let dragging = false, sx = 0, sy = 0, ox = 50, oy = 50;
    prepStage.onpointerdown = (e) => { if (!pendingPhoto) return; dragging = true; sx = e.clientX; sy = e.clientY; ox = pendingPhoto.focusX; oy = pendingPhoto.focusY; prepStage.setPointerCapture(e.pointerId); };
    prepStage.onpointermove = (e) => {
      if (!dragging || !pendingPhoto) return;
      const rect = prepStage.getBoundingClientRect();
      pendingPhoto.focusX = Math.max(0, Math.min(100, Math.round(ox - ((e.clientX - sx) / rect.width) * 100)));
      pendingPhoto.focusY = Math.max(0, Math.min(100, Math.round(oy - ((e.clientY - sy) / rect.height) * 100)));
      updatePrepPreview();
    };
    prepStage.onpointerup = prepStage.onpointercancel = () => { dragging = false; };
  }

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
        btn.type = 'button'; btn.className = 'search-clear'; btn.dataset.act = 'clear-search'; btn.setAttribute('aria-label', '清空'); btn.innerHTML = IC.x;
        btn.onclick = () => { galleryQuery = ''; renderWorkspace(); };
        row.append(btn);
      } else if (!galleryQuery && existingClear) existingClear.remove();
    };
  }
  const prepTitle = document.getElementById('prepTitle') as HTMLInputElement | null;
  if (prepTitle && pendingPhoto) prepTitle.oninput = () => { if (pendingPhoto) pendingPhoto.title = prepTitle.value; };

  const drop = document.getElementById('dropzone');
  const fileInp = document.getElementById('fileInput') as HTMLInputElement | null;
  if (drop && fileInp) {
    drop.onclick = () => fileInp.click();
    drop.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInp.click(); } };
    fileInp.onchange = () => { if (fileInp.files?.length) void handleSelectedFiles(fileInp.files); fileInp.value = ''; };
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer?.files?.length) void handleSelectedFiles(e.dataTransfer.files); };
  }
}

// ============================================================================
// Boot
// ============================================================================
function applyState(payload: Record<string, unknown>): void {
  if (!payload || !payload.darkTheme || !payload.lightTheme) return;
  if (!state && Array.isArray(payload.filterOrder)) filterOrder = normalizeOrder(payload.filterOrder).filter((k) => k !== 'recent');
  state = {
    windows: !!payload.windows,
    sidebarVeil: !!payload.sidebarVeil,
    sidebarOpacity: payload.sidebarOpacity !== undefined ? Number(payload.sidebarOpacity) : 24,
    sidebarWidth: payload.sidebarWidth !== undefined ? Number(payload.sidebarWidth) : 260,
    sidebarBlur: payload.sidebarBlur !== undefined ? Number(payload.sidebarBlur) : 10,
    sidebarMode: payload.sidebarMode === 'home' ? 'home' : 'always',
    favorites: Array.isArray(payload.favorites) ? payload.favorites.map(String) : [],
    savedSchemes: Array.isArray(payload.savedSchemes) ? (payload.savedSchemes as SavedScheme[]) : [],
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
  if (payload.initialTab === 'gallery' || payload.initialTab === 'upload' || payload.initialTab === 'customize') activeTab = payload.initialTab;
  if (payload.initialMode === 'dark' || payload.initialMode === 'light') activeMode = payload.initialMode;
  syncAll();
}

async function boot(): Promise<void> {
  if (isStandalone) {
    const hero = CURATED_PRESETS.find((p) => p.id === 'preset-starry-coast') || CURATED_PRESETS[0];
    state = {
      windows: true, sidebarVeil: true, sidebarOpacity: 24, sidebarWidth: 260, sidebarBlur: 10, sidebarMode: 'always',
      favorites: ['preset-starry-coast'], savedSchemes: [], canUndo: false,
      pluginDirName: 'wallpaper-studio', themeLabel: DEFAULT_THEME_LABEL, syncGlobal: true, darkEnabled: true, lightEnabled: true,
      darkTheme: buildThemeFromPreset(hero, DEFAULT_THEME_LABEL, 'dark'),
      lightTheme: buildThemeFromPreset(hero, DEFAULT_THEME_LABEL, 'light'),
      updatedAt: new Date().toISOString(),
      library: CURATED_PRESETS.map((p) => ({ id: p.id, title: p.title, src: p.src, mimeType: p.animated ? 'image/svg+xml' : 'image/webp', sizeBytes: 120000, builtin: true, animated: p.animated, recommendedMode: p.mode, presetId: p.id, createdAt: '2026-01-01T00:00:00.000Z' })),
      presets: CURATED_PRESETS,
    };
    syncAll();
    return;
  }

  mcpApp.ontoolinput = ({ arguments: args }) => {
    if (args && typeof args === 'object') {
      const a = args as Record<string, unknown>;
      if (a.initialTab === 'gallery' || a.initialTab === 'upload' || a.initialTab === 'customize') activeTab = a.initialTab;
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
  if (root) root.innerHTML = `<div style="padding:24px;color:#f0758a;">启动失败：${esc(String(err))}</div>`;
});
