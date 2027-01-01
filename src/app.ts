import { controls } from './controls';
import { version as STUDIO_VERSION } from '../package.json';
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
  autoCheck?: boolean;
  sidebarVeil?: boolean;
  sidebarOpacity?: number;
  sidebarWidth?: number;
  sidebarBlur?: number;
  sidebarMode?: 'always' | 'home';
  blendStyle?: 'corner' | 'top' | 'full';
  favorites?: string[];
  savedSchemes?: SavedScheme[];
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

type TabKey = 'gallery' | 'schemes';
type SimpleFilter = 'all' | 'static' | 'animated' | 'favorites' | 'custom';
type PreviewView = 'home' | 'chat';

// Curated finest selection of high-taste wallpapers (eliminating noisy/filler presets while preserving full preset support)
const EXQUISITE_IDS = new Set([
  // Top dark & moody photography
  'preset-starry-coast', 'preset-mist-pines', 'preset-aurora-lake', 'preset-crimson-fuji',
  'preset-deep-cosmos', 'preset-winter-tree', 'preset-amber-canopy', 'preset-midnight-peaks',
  'preset-purple-aurora', 'preset-violet-coast', 'preset-desert-stars', 'preset-crimson-coupe',
  // Top light & airy photography
  'preset-cloud-sea', 'preset-turquoise-beach', 'preset-sakura-sky', 'preset-alps-aerial',
  'preset-morning-forest', 'preset-pastel-clouds', 'preset-white-snow', 'preset-minimal-arch',
  // Top Song-dynasty mineral-ink & atmospheric animated SVG
  'preset-anim-qinglv-ink', 'preset-anim-porcelain-mist', 'preset-anim-sage-breeze',
  'preset-anim-firefly-zen', 'preset-anim-dunhuang-sand', 'preset-anim-sakura-breeze',
  'preset-anim-obsidian-silk', 'preset-anim-indigo-wave', 'preset-anim-emerald-prism',
  'preset-anim-aurora-curtain', 'preset-anim-lunar-phase', 'preset-anim-amber-silk',
  // Top refined interactive scenes
  'preset-live-polar', 'preset-live-ink', 'preset-live-lantern', 'preset-live-sakura',
]);

const SIMPLE_FILTERS: Array<{ key: SimpleFilter; label: string }> = [
  { key: 'all', label: '精选' },
  { key: 'static', label: '静态' },
  { key: 'animated', label: '动态' },
  { key: 'favorites', label: '收藏' },
  { key: 'custom', label: '我的' },
];

const MAX_RASTER_BYTES = 4 * 1024 * 1024;
const MAX_SVG_BYTES = 512 * 1024;
const DIRECT_UPLOAD_B64_LIMIT = 520 * 1024;
const CHUNK_B64_SIZE = 320 * 1024;

const IC = {
  check: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  x: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  plus: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  arrowUp: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>`,
  search: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>`,
  star: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/></svg>`,
  starFilled: `<svg class="ic" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/></svg>`,
  edit: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
};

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
let hostThemeMode: ThemeMode = 'dark';
let activeTab: TabKey = 'gallery';
let galleryFilter: SimpleFilter = 'all';
let galleryQuery = '';
let previewView: PreviewView = 'home';
let isSaving = false;
let autoSaveTimer: number | null = null;
let toastTimer: number | null = null;
let sidebarSyncTimer: number | null = null;
let lastSyncedSidebarSrc = '';
let ambientToggle = 0;
let lastAmbientUri = '';

const assetCache = new Map<string, string>();
const assetLoading = new Set<string>();
const assetQueue: string[] = [];
let activeFetches = 0;
let thumbObserver: IntersectionObserver | null = null;

// ============================================================================
// Color & Atmospheric Blending Science (QQ-Music-style unified color wash)
// ============================================================================
function parseHexRgb(hex: string): [number, number, number] | null {
  const c = (hex || '').trim().replace(/^#/, '');
  if (c.length === 3) return [parseInt(c[0] + c[0], 16), parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16)];
  if (c.length === 6 || c.length === 8) return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  return null;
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

function synthesizePalette(hue: number, sat: number, preferLight: boolean): AntigravityTheme['seeds'] {
  const accS = Math.max(0.38, Math.min(0.72, sat || 0.52));
  if (!preferLight) {
    // Rich, deep atmospheric color wash (QQ-Music-style unified emerald/navy/plum base)
    const bg = rgbToHex(...hslToRgb(hue, Math.min(0.42, accS * 0.62), 0.105));
    const card = rgbToHex(...hslToRgb(hue, Math.min(0.36, accS * 0.55), 0.155));
    const fg = rgbToHex(...hslToRgb(hue, 0.1, 0.94));
    const primary = rgbToHex(...hslToRgb(hue, accS, 0.66));
    const codeFg = rgbToHex(...hslToRgb((hue + 28) % 360, 0.68, 0.78));
    return {
      background: bg, foreground: fg, primary, primaryForeground: bestInk(primary), codeForeground: codeFg,
      sidebar: bg, card, homeGlow: `${primary}24`, border: '#ffffff08', cardBorder: `${primary}26`, link: primary,
      success: '#4ade80', warning: '#fbbf24', error: '#fb7185',
      sidebarStrong: bg, cardStrong: card, borderStrong: '#ffffff18', cardBorderStrong: `${primary}40`,
    };
  }
  const bg = rgbToHex(...hslToRgb(hue, 0.18, 0.968));
  const fg = rgbToHex(...hslToRgb(hue, 0.22, 0.14));
  let pL = 0.36;
  let primary = rgbToHex(...hslToRgb(hue, Math.min(0.7, accS), pL));
  while (ratio('#ffffff', primary) < 4.7 && pL > 0.18) {
    pL -= 0.03;
    primary = rgbToHex(...hslToRgb(hue, Math.min(0.7, accS), pL));
  }
  return {
    background: bg, foreground: fg, primary, primaryForeground: '#ffffff',
    codeForeground: rgbToHex(...hslToRgb((hue + 22) % 360, 0.62, 0.32)),
    sidebar: bg, card: '#ffffffd8', homeGlow: `${primary}1c`, border: '#1321240a', cardBorder: `${primary}22`, link: primary,
    success: '#15803d', warning: '#b45309', error: '#be123c',
    sidebarStrong: bg, cardStrong: '#ffffff', borderStrong: '#1321241c', cardBorderStrong: `${primary}3c`,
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
        if (!ctx) return resolve({ hue: 175, sat: 0.5, isBright: false });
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
          bins[idx] += w; sBins[idx] += s * w;
        }
        const avgLum = cnt > 0 ? lumSum / cnt : 0.3;
        let best = 17, bestW = -1;
        for (let i = 0; i < 36; i++) if (bins[i] > bestW) { bestW = bins[i]; best = i; }
        if (bestW <= 0) return resolve({ hue: 175, sat: 0.5, isBright: avgLum > 0.62 });
        resolve({ hue: best * 10 + 5, sat: Math.max(0.38, Math.min(0.75, sBins[best] / bestW)), isBright: avgLum > 0.62 });
      } catch { resolve({ hue: 175, sat: 0.5, isBright: false }); }
    };
    img.onerror = () => resolve({ hue: 175, sat: 0.5, isBright: false });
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
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2200);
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

function updateAmbientBackdrop(uri: string | undefined): void {
  if (!uri || uri === lastAmbientUri) return;
  lastAmbientUri = uri;
  const layers = document.querySelectorAll<HTMLImageElement>('.ambient-layer');
  if (layers.length < 2) return;
  const nextIdx = 1 - ambientToggle;
  const nextImg = layers[nextIdx];
  const prevImg = layers[ambientToggle];
  nextImg.onload = () => { nextImg.classList.add('shown'); prevImg.classList.remove('shown'); ambientToggle = nextIdx; };
  nextImg.src = uri;
  if (nextImg.complete) { nextImg.classList.add('shown'); prevImg.classList.remove('shown'); ambientToggle = nextIdx; }
}

function getCachedUri(src: string | undefined): string | undefined {
  if (!src) return undefined;
  if (assetCache.has(src)) return assetCache.get(src);
  if (isStandalone) { const rel = `../${src}`; assetCache.set(src, rel); return rel; }
  return undefined;
}

function enqueueAsset(src: string | undefined, highPriority = false): void {
  if (!src || isStandalone || assetCache.has(src) || assetLoading.has(src)) return;
  if (!assetQueue.includes(src)) { if (highPriority) assetQueue.unshift(src); else assetQueue.push(src); }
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
          const curHome = state ? getActiveTheme().wallpapers?.home?.src : '';
          if (src === curHome) updateAmbientBackdrop(res.dataUri);
          document.querySelectorAll<HTMLImageElement>(`img[data-asset-src="${CSS.escape(src)}"]`).forEach((img) => {
            img.src = res.dataUri!;
            img.closest('.photo-card')?.classList.add('loaded');
            if (img.classList.contains('stage-side-img')) {
              img.style.opacity = state?.windows && state?.sidebarVeil ? String((state.sidebarOpacity ?? 24) / 100) : '0';
            } else {
              const surface = img.closest('.stage-col-layer') ? 'chatColumn' : img.classList.contains('stage-home-mask') ? 'home' : 'chat';
              img.style.opacity = img.closest('.stage') ? String(getActiveTheme().wallpapers?.[surface]?.opacity ?? 1) : '1';
            }
          });
        }
      })
      .catch(() => {})
      .finally(() => { assetLoading.delete(src); activeFetches--; pumpAssetQueue(); });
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

function getActiveTheme(): AntigravityTheme {
  if (!state) throw new Error('No state');
  if (state.syncGlobal) return state.darkTheme;
  return hostThemeMode === 'light' ? state.lightTheme : state.darkTheme;
}

function setActiveThemeBoth(next: AntigravityTheme): void {
  if (!state) return;
  if (state.syncGlobal) {
    state.darkTheme = { ...next, id: 'wallpaper-dark', mode: 'dark' };
    state.lightTheme = { ...next, id: 'wallpaper-light', mode: 'light' };
  } else if (hostThemeMode === 'light') {
    state.lightTheme = { ...next, id: 'wallpaper-light', mode: 'light' };
  } else {
    state.darkTheme = { ...next, id: 'wallpaper-dark', mode: 'dark' };
  }
}

function updateSyncDot(): void {
  const dot = document.querySelector('.sync-dot');
  if (dot) dot.className = `sync-dot${isSaving ? ' saving' : ''}`;
}

function scheduleAutoSave(msg?: string): void {
  if (isStandalone) return;
  if (autoSaveTimer) window.clearTimeout(autoSaveTimer);
  isSaving = true; updateSyncDot();
  autoSaveTimer = window.setTimeout(() => { autoSaveTimer = null; void persistThemes(msg); }, 240);
}

async function persistThemes(successMsg?: string, changeMode = false): Promise<boolean> {
  if (!state || isStandalone) return false;
  if (isReservedLabel(state.themeLabel) || !state.themeLabel.trim()) {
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
  } finally { isSaving = false; updateSyncDot(); }
}

// ============================================================================
// Sidebar Sync & 1-Click Direct Upload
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
  const t = getActiveTheme();
  const src = t.wallpapers?.home?.src || t.wallpapers?.chat?.src;
  if (!src || (!force && lastSyncedSidebarSrc === src)) return;
  if (!src.toLowerCase().endsWith('.svg') && !src.toLowerCase().endsWith('.webp')) { lastSyncedSidebarSrc = src; return; }
  const uri = await fetchAssetNow(src);
  if (!uri) return;
  const b64 = await rasterizeToPngBase64(uri);
  if (!b64) return;
  try { await action({ action: 'sidebarImage', src, base64: b64 }); lastSyncedSidebarSrc = src; } catch {}
}

function scheduleSidebarSync(patch: { enabled?: boolean; opacity?: number; blur?: number; mode?: 'always' | 'home'; blendStyle?: 'corner' | 'top' | 'full' }): void {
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

async function compressToWebp(sourceUrl: string): Promise<{ ext: '.webp'; base64: string; uri: string }> {
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const el = new Image();
    el.onload = () => res(el);
    el.onerror = () => rej(new Error('无法读取该图片'));
    el.src = sourceUrl;
  });
  let w = img.naturalWidth || 1920, h = img.naturalHeight || 1080;
  if (w > 2560 || h > 2560) {
    const r = Math.min(2560 / w, 2560 / h);
    w = Math.max(1, Math.round(w * r)); h = Math.max(1, Math.round(h * r));
  }
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('图片处理不可用');
  ctx.drawImage(img, 0, 0, w, h);
  let q = 0.86;
  let dataUrl = cv.toDataURL('image/webp', q);
  let b64 = dataUrl.split(',')[1] || '';
  while ((b64.length * 3) / 4 > 3.4 * 1024 * 1024 && q > 0.45) {
    q -= 0.1; dataUrl = cv.toDataURL('image/webp', q); b64 = dataUrl.split(',')[1] || '';
  }
  return { ext: '.webp', base64: b64, uri: dataUrl };
}

async function handleSelectedFiles(fileList: FileList | File[]): Promise<void> {
  const files = Array.from(fileList);
  if (!files.length) return;
  let okCount = 0;
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const m = file.name.toLowerCase().match(/\.(png|jpe?g|webp|svg)$/);
    const origExt = m ? (`.${m[1]}` as '.png' | '.jpg' | '.jpeg' | '.webp' | '.svg') : (file.type === 'image/png' ? '.png' : file.type === 'image/webp' ? '.webp' : file.type === 'image/jpeg' ? '.jpg' : null);
    if (!origExt) { toast('仅支持 PNG · JPG · WebP · SVG', true); continue; }
    const title = (file.name && file.name.replace(/\.[^.]+$/, '')) || `我的壁纸-${new Date().toTimeString().slice(0, 5).replace(':', '')}`;
    try {
      toast(files.length > 1 ? `正在上传 ${i + 1}/${files.length}…` : '正在上传并应用…');
      const buf = await file.arrayBuffer();
      let finalExt = origExt, b64 = '', uri = '';
      if (origExt === '.svg') {
        if (buf.byteLength > MAX_SVG_BYTES) throw new Error('SVG 需 ≤ 512 KiB');
        b64 = toBase64(buf); uri = `data:image/svg+xml;base64,${b64}`;
      } else if (origExt === '.webp' && isAnimWebp(buf)) {
        if (buf.byteLength > MAX_RASTER_BYTES) throw new Error('动态 WebP 需 ≤ 4 MiB');
        b64 = toBase64(buf); uri = `data:image/webp;base64,${b64}`;
      } else if (buf.byteLength > 800 * 1024) {
        const obj = URL.createObjectURL(file);
        try { const opt = await compressToWebp(obj); finalExt = opt.ext; b64 = opt.base64; uri = opt.uri; }
        finally { URL.revokeObjectURL(obj); }
      } else {
        b64 = toBase64(buf);
        const mime = origExt === '.png' ? 'image/png' : origExt === '.webp' ? 'image/webp' : 'image/jpeg';
        uri = `data:${mime};base64,${b64}`;
      }

      let asset: LibraryAsset;
      if (b64.length <= DIRECT_UPLOAD_B64_LIMIT) {
        const res = await callServer<{ asset: LibraryAsset; library: LibraryAsset[] }>('app_upload_direct', { title, ext: finalExt, base64: b64 });
        asset = res.asset;
        if (state) state.library = res.library;
      } else {
        const total = Math.ceil(b64.length / CHUNK_B64_SIZE);
        const st = await callServer<{ uploadId: string }>('app_upload_start', { title, ext: finalExt, totalChunks: total });
        for (let k = 0; k < total; k++) {
          await callServer('app_upload_chunk', { uploadId: st.uploadId, index: k, chunkBase64: b64.slice(k * CHUNK_B64_SIZE, (k + 1) * CHUNK_B64_SIZE) });
        }
        const fin = await callServer<{ asset: LibraryAsset; library: LibraryAsset[] }>('app_upload_finish', { uploadId: st.uploadId });
        asset = fin.asset;
        if (state) state.library = fin.library;
      }
      assetCache.set(asset.src, uri);
      okCount++;
      if (i === files.length - 1 && state) await selectCustom(asset.src, asset.title);
    } catch (err) {
      toast(err instanceof Error ? err.message : String(err), true);
    }
  }
  if (okCount > 1) toast(`已上传 ${okCount} 张壁纸`);
  activeTab = 'gallery';
  syncAll();
}

// ============================================================================
// Selection, Appearance Mode (Light / Dark / System) & Schemes
// ============================================================================
async function selectPreset(presetId: string): Promise<void> {
  if (!state) return;
  const preset = state.presets.find((p) => p.id === presetId);
  if (!preset) return;
  if (autoSaveTimer) { window.clearTimeout(autoSaveTimer); autoSaveTimer = null; isSaving = false; }

  const darkBuilt = buildThemeFromPreset(preset, state.themeLabel, 'dark');
  const lightBuilt = buildThemeFromPreset(preset, state.themeLabel, 'light');
  darkBuilt.seeds.sidebar = darkBuilt.seeds.background;
  darkBuilt.seeds.sidebarStrong = darkBuilt.seeds.background;
  lightBuilt.seeds.sidebar = lightBuilt.seeds.background;
  lightBuilt.seeds.sidebarStrong = lightBuilt.seeds.background;

  if (state.syncGlobal) {
    state.darkTheme = darkBuilt;
    state.lightTheme = lightBuilt;
  } else {
    // Follow System: keep matching dark seeds in dark slot and light seeds in light slot for the SAME wallpaper!
    const [h, sat] = rgbToHsl(...(parseHexRgb(preset.seeds.primary) || [45, 140, 140]));
    state.darkTheme = { ...darkBuilt, seeds: preset.mode === 'dark' ? darkBuilt.seeds : synthesizePalette(h, sat, false), syntax: DARK_SYNTAX_BASE };
    state.lightTheme = { ...lightBuilt, seeds: preset.mode === 'light' ? lightBuilt.seeds : synthesizePalette(h, sat, true), syntax: LIGHT_SYNTAX_BASE };
  }

  syncActiveCards(); syncChrome(); syncPreview();
  if (isStandalone) return;
  if (state.syncGlobal) {
    try {
      isSaving = true; updateSyncDot();
      const res = await callServer<StudioState>('app_apply_preset', { presetId, applyPalette: true, syncGlobal: true });
      state = { ...state, ...res };
      syncChrome(); syncPreview();
      toast(`已应用「${preset.title}」`);
      void syncSidebarRasterIfNeeded(true);
    } catch (err) { toast(err instanceof Error ? err.message : String(err), true); }
    finally { isSaving = false; updateSyncDot(); }
  } else {
    await persistThemes(`已应用「${preset.title}」（随系统深浅）`, false);
    void syncSidebarRasterIfNeeded(true);
  }
}

async function selectCustom(src: string, title: string): Promise<void> {
  if (!state) return;
  const cur = getActiveTheme();
  const homeOp = cur.wallpapers?.home?.opacity ?? 0.92;
  const chatOp = cur.wallpapers?.chat?.opacity ?? 0.24;
  const uri = await fetchAssetNow(src);
  const tone = uri ? await analyzeImageTone(uri) : { hue: 175, sat: 0.5, isBright: false };
  const wp = {
    home: { src, rendering: 'auto' as const, opacity: homeOp },
    chat: { src, rendering: 'auto' as const, opacity: chatOp },
  };
  if (state.syncGlobal) {
    const seeds = synthesizePalette(tone.hue, tone.sat, tone.isBright);
    const syn = tone.isBright ? LIGHT_SYNTAX_BASE : DARK_SYNTAX_BASE;
    setActiveThemeBoth({ ...cur, seeds, syntax: syn, wallpapers: wp });
  } else {
    state.darkTheme = { ...state.darkTheme, seeds: synthesizePalette(tone.hue, tone.sat, false), syntax: DARK_SYNTAX_BASE, wallpapers: wp };
    state.lightTheme = { ...state.lightTheme, seeds: synthesizePalette(tone.hue, tone.sat, true), syntax: LIGHT_SYNTAX_BASE, wallpapers: wp };
  }
  syncActiveCards(); syncChrome(); syncPreview();
  await persistThemes(`已应用「${title}」`, state.syncGlobal);
  void syncSidebarRasterIfNeeded(true);
}

async function removeCustom(src: string): Promise<void> {
  try {
    state = { ...state!, ...(await callServer<StudioState>('app_delete_asset', { src })) };
    assetCache.delete(src);
    toast('已删除');
    syncAll();
  } catch (err) { toast(err instanceof Error ? err.message : String(err), true); }
}

async function switchAppearance(target: 'light' | 'dark' | 'system'): Promise<void> {
  if (!state) return;
  if (autoSaveTimer) { window.clearTimeout(autoSaveTimer); autoSaveTimer = null; }
  const cur = getActiveTheme();
  const [h, sat] = rgbToHsl(...(parseHexRgb(cur.seeds.primary) || [45, 140, 140]));
  const wp = cur.wallpapers;

  if (target === 'system') {
    state.syncGlobal = false;
    state.darkTheme = { ...state.darkTheme, seeds: synthesizePalette(h, sat, false), syntax: DARK_SYNTAX_BASE, wallpapers: wp };
    state.lightTheme = { ...state.lightTheme, seeds: synthesizePalette(h, sat, true), syntax: LIGHT_SYNTAX_BASE, wallpapers: wp };
    syncChrome(); syncPreview();
    if (!isStandalone) await persistThemes('已切换为「随系统深浅」', false);
    else toast('已切换为「随系统深浅」');
    return;
  }

  state.syncGlobal = true;
  const isLight = target === 'light';
  const src = cur.wallpapers?.home?.src || cur.wallpapers?.chat?.src;
  const preset = state.presets.find((p) => p.src === src && p.mode === target);
  const nextSeeds = preset ? { ...preset.seeds, sidebar: preset.seeds.background, sidebarStrong: preset.seeds.background } : synthesizePalette(h, sat, isLight);
  const nextSyntax = preset ? { ...preset.syntax } : (isLight ? LIGHT_SYNTAX_BASE : DARK_SYNTAX_BASE);
  setActiveThemeBoth({ ...cur, seeds: nextSeeds, syntax: nextSyntax });
  syncChrome(); syncPreview();
  if (!isStandalone) await persistThemes(isLight ? '已切换为浅色' : '已切换为深色', true);
  else toast(isLight ? '已切换为浅色' : '已切换为深色');
}

function openSaveSchemeModal(): void {
  if (!state) return;
  const homeSrc = getActiveTheme().wallpapers?.home?.src || '';
  const defTitle = state.library.find((a) => a.src === homeSrc)?.title || '我的方案';
  const dlg = document.createElement('dialog');
  dlg.className = 'mini-modal';
  dlg.innerHTML = `<h3>保存当前方案</h3>
    <p style="margin:0 0 12px;font-size:14px;color:var(--ink-2);">完整保存当前壁纸、融合度、柔和度与配色，换图后随时一键还原。</p>
    <input class="input" type="text" maxlength="32" value="${esc(defTitle)}" placeholder="方案名称…"/>
    <div class="modal-actions">
      <button type="button" class="btn" data-cancel>取消</button>
      <button type="button" class="btn btn-cta" data-ok>保存</button>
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
      if (activeTab === 'schemes') renderWorkspace();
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
    syncActiveCards(); syncChrome(); syncPreview();
    if (activeTab === 'schemes') renderWorkspace();
    toast(`已还原「${res.appliedScheme || ''}」`);
    void syncSidebarRasterIfNeeded(true);
  } catch (e) { toast(String(e), true); }
}

async function deleteSavedScheme(id: string): Promise<void> {
  if (!state) return;
  try {
    const res = await action({ action: 'deleteScheme', id });
    if (Array.isArray(res.savedSchemes)) state.savedSchemes = res.savedSchemes;
    renderWorkspace();
    toast('已删除');
  } catch (e) { toast(String(e), true); }
}

function openRenameModal(src: string, currentTitle: string): void {
  const dlg = document.createElement('dialog');
  dlg.className = 'mini-modal';
  dlg.innerHTML = `<h3>重命名</h3><input class="input" type="text" maxlength="40" value="${esc(currentTitle)}"/><div class="modal-actions"><button type="button" class="btn" data-cancel>取消</button><button type="button" class="btn btn-cta" data-ok>保存</button></div>`;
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
  if (activeTab === 'gallery' && galleryFilter === 'favorites') {
    const tiles = document.querySelector('.gallery > .tiles');
    if (tiles) { tiles.innerHTML = renderGalleryTiles(); bindWorkspace(document.querySelector('.workspace')!); observeThumbnails(); }
  }
}

function syncActiveCards(): void {
  if (!state) return;
  const activeHomeSrc = getActiveTheme().wallpapers?.home?.src;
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
  const t = getActiveTheme();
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

  const unifiedBg = s.background;
  const cardBg = s.card || s.background;
  const visualDark = isDarkColor(s.background);

  const paneContent =
    previewView === 'home'
      ? `<img class="stage-img stage-home-mask" data-asset-src="${esc(homeSrc || '')}" src="${esc(homeUri || '')}" style="opacity:${homeUri ? (wp.home?.opacity ?? 1) : 0};" alt=""/>
         <div class="stage-inner stage-home-inner">
           <div class="stage-greet" style="background:${visualDark ? 'rgba(9,13,18,0.48)' : 'rgba(255,255,255,0.78)'};color:${esc(s.foreground)};">今天想构建什么？</div>
           <div class="stage-input" style="background:${esc(cardBg)};color:${esc(s.foreground)};">
             <span style="opacity:0.55;">随时提问...</span>
             <span class="stage-send" style="background:${esc(s.primary)};color:${esc(s.primaryForeground)};">${IC.arrowUp}</span>
           </div>
         </div>`
      : `<img class="stage-img" data-asset-src="${esc(chatSrc || '')}" src="${esc(chatUri || '')}" style="opacity:${chatUri ? (wp.chat?.opacity ?? 1) : 0};" alt=""/>
         ${colSrc ? `<div class="stage-col-layer"><img data-asset-src="${esc(colSrc)}" src="${esc(colUri || '')}" style="opacity:${colUri ? (wp.chatColumn?.opacity ?? 0.92) : 0};" alt=""/></div>` : ''}
         <div class="stage-inner stage-chat-inner">
           <div class="stage-bubble" style="background:${esc(cardBg)};color:${esc(s.foreground)};">画面自然融进整窗底色，柔和通透</div>
           <div class="stage-reply" style="color:${esc(s.foreground)};">实时预览 · <code style="color:${esc(s.codeForeground)};">${esc(state!.themeLabel)}</code></div>
         </div>`;

  const chatOp = wp.chat?.opacity ?? 0.24;
  const sideSrc = homeSrc || chatSrc;
  const sideUri = getCachedUri(sideSrc);
  if (sideSrc && !sideUri) enqueueAsset(sideSrc, true);
  const sbVeilOn = Boolean(state!.windows && state!.sidebarVeil && (state!.sidebarOpacity ?? 0) > 0);
  const sbPreviewOp = sbVeilOn ? (state!.sidebarOpacity ?? 24) / 100 : 0;
  const sbBlur = state!.sidebarBlur ?? 10;
  const blendPct = Math.max(8, Math.min(55, Math.round(chatOp * 100)));
  const softPct = Math.max(0, Math.min(100, Math.round((sbBlur / 24) * 100)));
  const curTitle = state!.library.find((a) => a.src === homeSrc)?.title || '当前壁纸';

  return `
    <div class="stage" style="background:${esc(unifiedBg)};">
      <div class="stage-side" style="background:${esc(unifiedBg)};">
        ${sideSrc ? `<img class="stage-side-img" data-asset-src="${esc(sideSrc)}" src="${esc(sideUri || '')}" style="opacity:${sideUri ? sbPreviewOp : 0};filter:blur(${(sbBlur * 0.42).toFixed(1)}px);" alt=""/>` : ''}
        <i style="background:${esc(s.primary)};"></i>
        <em class="stage-side-pill" style="background:${esc(cardBg)};"></em>
        <span style="background:${esc(s.foreground)};"></span>
        <span style="background:${esc(s.foreground)};"></span>
        <span style="background:${esc(s.foreground)};"></span>
      </div>
      <div class="stage-pane" style="background:${esc(unifiedBg)};">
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
        <button type="button" class="save-scheme-btn" data-act="save-scheme">+ 保存方案</button>
      </div>
      <div class="qo-row">
        <span class="qo-lbl">融合度</span>
        <input class="range" type="range" min="8" max="55" step="1" value="${blendPct}" data-act="q-blend" ${!wp.home?.src ? 'disabled' : ''}/>
        <span class="pct" data-readout="blend">${wp.home?.src ? `${blendPct}%` : '关'}</span>
      </div>
      <div class="qo-row">
        <span class="qo-lbl">柔和度</span>
        <input class="range" type="range" min="0" max="100" step="1" value="${softPct}" data-act="q-soft"/>
        <span class="pct" data-readout="soft">${softPct}%</span>
      </div>
      <div class="qo-row">
        <span class="qo-lbl">融合风格</span>
        <div class="seg" style="flex:1;">
          ${([['corner', '左上晕染'], ['top', '顶部垂幕'], ['full', '全窗轻纱']] as const).map(([k, n]) => `<button type="button" style="flex:1;height:30px;font-size:13.5px;" class="${(state!.blendStyle || 'corner') === k ? 'on' : ''}" data-act="blend-style" data-v="${k}">${n}</button>`).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderGalleryTiles(): string {
  const activeHomeSrc = getActiveTheme().wallpapers?.home?.src;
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
          <button type="button" class="photo-act-btn photo-fav ${fav ? 'on' : ''}" data-act="fav" data-id="${esc(a.src)}">${fav ? IC.starFilled : IC.star}</button>
          <span class="photo-check">${IC.check}</span>
          <button type="button" class="photo-act-btn photo-del" data-act="del-custom" data-src="${esc(a.src)}" title="删除">${IC.x}</button>
          <button type="button" class="photo-act-btn photo-ren" data-act="ren-custom" data-src="${esc(a.src)}" data-title="${esc(a.title)}" title="重命名">${IC.edit}</button>
        </div>`);
    }
  }

  for (const p of state!.presets) {
    if (galleryFilter === 'custom') continue;
    // Show curated exquisite selection by default; searching searches all 80 presets!
    if (!q && galleryFilter !== 'favorites' && !EXQUISITE_IDS.has(p.id) && p.src !== activeHomeSrc) continue;
    if (galleryFilter === 'favorites' && !favSet.has(p.id)) continue;
    if (galleryFilter === 'static' && p.animated) continue;
    if (galleryFilter === 'animated' && !p.animated) continue;
    if (!matches(`${p.title} ${p.subtitle}`)) continue;
    const uri = getCachedUri(p.src);
    const active = activeHomeSrc === p.src;
    const fav = favSet.has(p.id);
    items.push(`
      <div class="photo-card ${active ? 'active' : ''} ${uri ? 'loaded' : ''}" data-act="pick-preset" data-id="${esc(p.id)}" data-preset-src="${esc(p.src)}" role="button" tabindex="0">
        <img data-asset-src="${esc(p.src)}" src="${esc(uri || '')}" style="opacity:${uri ? 1 : 0};" alt="${esc(p.title)}"/>
        <div class="photo-scrim"></div>
        ${p.animated ? `<span class="photo-anim">动态</span>` : ''}
        <button type="button" class="photo-act-btn photo-fav ${fav ? 'on' : ''}" data-act="fav" data-id="${esc(p.id)}">${fav ? IC.starFilled : IC.star}</button>
        <span class="photo-title">${esc(p.title)}</span>
        <span class="photo-check">${IC.check}</span>
      </div>`);
  }

  if (!items.length) {
    return `<div class="empty-note">${galleryFilter === 'custom' ? '还没有上传图片，点击右上角「+ 上传图片」或直接把图片拖进来' : galleryFilter === 'favorites' ? '悬停任意壁纸点星标即可收藏' : '没有找到匹配的壁纸'}</div>`;
  }
  return items.join('');
}

function renderGallery(): string {
  return `
    <div class="gallery-toolbar">
      <div class="filter-bar">
        ${SIMPLE_FILTERS.map((f) => `<button type="button" class="chip ${galleryFilter === f.key ? 'on' : ''}" data-act="gfilter" data-v="${f.key}">${f.label}</button>`).join('')}
      </div>
      <div class="search-row">
        <span class="search-ic">${IC.search}</span>
        <input id="gallerySearch" class="search-input" type="search" value="${esc(galleryQuery)}" placeholder="搜索壁纸…"/>
        ${galleryQuery ? `<button type="button" class="search-clear" data-act="clear-search">${IC.x}</button>` : ''}
      </div>
    </div>
    <div class="gallery" tabindex="0" data-filter="${galleryFilter}"><div class="tiles">${renderGalleryTiles()}</div></div>
  `;
}

function renderSchemes(): string {
  const t = getActiveTheme();
  const colVeilOn = Boolean(t.wallpapers?.chatColumn?.src?.includes('wp-colveil-'));
  const sbVeilOn = Boolean(state!.windows && state!.sidebarVeil);
  const schemes = state!.savedSchemes || [];

  const schemesHtml = schemes.length
    ? `<div class="scheme-grid">${schemes.map((sc) => {
        const uri = getCachedUri(sc.thumbSrc);
        if (sc.thumbSrc && !uri) enqueueAsset(sc.thumbSrc, true);
        return `<div class="scheme-card" data-act="apply-scheme" data-id="${esc(sc.id)}" role="button" tabindex="0">
          <img class="scheme-thumb" data-asset-src="${esc(sc.thumbSrc)}" src="${esc(uri || '')}" style="opacity:${uri ? 1 : 0.2};" alt="${esc(sc.name)}"/>
          <button type="button" class="scheme-del" data-act="del-scheme" data-id="${esc(sc.id)}" title="删除">${IC.x}</button>
          <div class="scheme-body">
            <span class="scheme-name">${esc(sc.name)}</span>
            <span class="scheme-meta">${esc(sc.summary)}</span>
          </div>
        </div>`;
      }).join('')}</div>`
    : `<div class="scheme-empty">调好喜欢的壁纸与融合度后，点「+ 保存方案」，换图也能随时一键还原。</div>`;

  return `
    <div class="group">
      <div class="group-head">
        <div><span class="group-head-title">已存方案</span><span class="group-head-sub">${schemes.length} 套</span></div>
        <button type="button" class="save-scheme-btn" data-act="save-scheme">+ 保存当前方案</button>
      </div>
      ${schemesHtml}
    </div>

    <div class="group">
      ${state!.windows ? `<div class="row"><span class="row-label">侧栏自然融色透显</span>${sw(sbVeilOn, 'data-act="sb-on"')}</div>` : ''}
      <div class="row"><span class="row-label">阅读栏柔光护眼纱</span>${sw(colVeilOn, 'data-act="col-veil-sw"')}</div>
    </div>
  `;
}

// ============================================================================
// Persistent Shell
// ============================================================================
function currentAppearanceKey(): 'light' | 'dark' | 'system' {
  if (!state) return 'dark';
  if (!state.syncGlobal) return 'system';
  return lum(state.darkTheme.seeds.background) > 0.4 ? 'light' : 'dark';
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
        ${BRAND_MARK}
        <span class="brand-name">流光绘境</span>
        <span class="sync-dot" title="已同步"></span>
      </div>
      <nav class="seg pages" aria-label="导航">
        <button type="button" data-nav="gallery">画廊</button>
        <button type="button" data-nav="schemes">已存方案</button>
      </nav>
      <div class="top-actions">
        <button type="button" class="upload-cta" data-top="upload">${IC.plus}上传图片</button>
        <input id="globalFileInput" type="file" multiple accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml" class="hidden"/>
        <button type="button" class="icon-btn" data-top="check" title="检查更新 · v${esc(STUDIO_VERSION)}">↻</button>
        <div class="seg appearance" role="group" aria-label="外观模式">
          <button type="button" data-pal="light">浅色</button>
          <button type="button" data-pal="dark">深色</button>
          <button type="button" data-pal="system">随系统</button>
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
    btn.onclick = () => void switchAppearance(btn.dataset.pal as 'light' | 'dark' | 'system');
  });
  root.querySelector<HTMLButtonElement>('[data-top="check"]')!.onclick = () => void checkVersion(true);

  const fileInp = document.getElementById('globalFileInput') as HTMLInputElement;
  root.querySelector<HTMLButtonElement>('[data-top="upload"]')!.onclick = () => fileInp.click();
  fileInp.onchange = () => { if (fileInp.files?.length) void handleSelectedFiles(fileInp.files); fileInp.value = ''; };

  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    if (e.dataTransfer?.files?.length) void handleSelectedFiles(e.dataTransfer.files);
  });
  window.addEventListener('paste', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) { const f = item.getAsFile(); if (f) files.push(f); }
    }
    if (files.length) { e.preventDefault(); void handleSelectedFiles(files); }
  });
}

function syncChrome(): void {
  if (!state || !shellMounted) return;
  const theme = getActiveTheme();
  const visualLight = lum(theme.seeds.background) > 0.4;
  document.documentElement.dataset.theme = visualLight ? 'light' : 'dark';
  document.documentElement.dataset.blend = state.blendStyle || 'corner';
  // QQ-Music unified background wash derived directly from the active theme's real background & primary!
  document.documentElement.style.setProperty('--bg', theme.seeds.background);
  document.documentElement.style.setProperty('--bg-wash', theme.seeds.card?.slice(0, 7) || theme.seeds.background);
  document.documentElement.style.setProperty('--aura', theme.seeds.primary || '#2c7a72');
  document.documentElement.style.setProperty('--accent', theme.seeds.primary || (visualLight ? '#146b5e' : '#9ef0dc'));

  const modeKey = currentAppearanceKey();
  document.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((b) => b.classList.toggle('on', b.dataset.nav === activeTab));
  document.querySelectorAll<HTMLButtonElement>('[data-pal]').forEach((b) => b.classList.toggle('on', b.dataset.pal === modeKey));
  updateSyncDot();
}

function syncPreview(): void {
  const pCol = document.querySelector<HTMLElement>('.preview-col');
  if (!pCol || !state) return;
  pCol.innerHTML = renderPreviewHtml();
  bindPreviewEvents(pCol);
}

function renderWorkspace(): void {
  const ws = document.querySelector<HTMLElement>('.workspace');
  if (!ws || !state) return;
  const prevGallery = ws.querySelector<HTMLElement>('.gallery');
  const galScroll = prevGallery?.dataset.filter === galleryFilter ? prevGallery.scrollTop : 0;
  ws.dataset.tab = activeTab;
  ws.innerHTML = activeTab === 'gallery' ? renderGallery() : renderSchemes();
  const g = ws.querySelector<HTMLElement>('.gallery');
  if (g) g.scrollTop = galScroll;
  bindWorkspace(ws);
  observeThumbnails();
}

function syncAll(): void {
  if (!state) return;
  if (!shellMounted) mountShell();
  syncChrome(); syncPreview(); renderWorkspace();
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

function bindPreviewEvents(pCol: HTMLElement): void {
  pCol.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
    const act = el.dataset.act;
    if (act === 'pview') el.onclick = () => { previewView = (el.dataset.v as PreviewView) || 'home'; syncPreview(); };
    else if (act === 'save-scheme') el.onclick = () => openSaveSchemeModal();
    else if (act === 'q-blend') (el as HTMLInputElement).oninput = () => {
      const pct = Number((el as HTMLInputElement).value);
      const chatVal = Math.round(pct) / 100;
      const homeVal = Math.min(1, Math.round((0.76 + chatVal * 0.48) * 100) / 100);
      const t = { ...getActiveTheme(), wallpapers: { ...getActiveTheme().wallpapers } };
      const mainSrc = t.wallpapers.home?.src || t.wallpapers.chat?.src;
      if (!mainSrc) return;
      t.wallpapers.home = { src: mainSrc, rendering: 'auto', opacity: homeVal };
      t.wallpapers.chat = { src: mainSrc, rendering: 'auto', opacity: chatVal };
      t.seeds = { ...t.seeds, sidebar: t.seeds.background, sidebarStrong: t.seeds.background };
      setActiveThemeBoth(t);
      const rd = pCol.querySelector('[data-readout="blend"]'); if (rd) rd.textContent = `${pct}%`;
      const img = pCol.querySelector<HTMLImageElement>('.stage-pane > .stage-img');
      if (img) img.style.opacity = String(previewView === 'home' ? homeVal : chatVal);
      if (state!.windows) {
        state!.sidebarVeil = true;
        state!.sidebarOpacity = Math.min(48, Math.round(pct * 0.92));
        const sideImg = pCol.querySelector<HTMLImageElement>('.stage-side-img');
        if (sideImg) sideImg.style.opacity = String(state!.sidebarOpacity / 100);
        scheduleSidebarSync({ enabled: true, opacity: state!.sidebarOpacity, blur: state!.sidebarBlur ?? 10, mode: 'always' });
      }
      scheduleAutoSave();
    };
    else if (act === 'q-soft') (el as HTMLInputElement).oninput = () => {
      const pct = Number((el as HTMLInputElement).value);
      const blurVal = Math.round((pct / 100) * 24);
      state!.sidebarBlur = blurVal;
      const rd = pCol.querySelector('[data-readout="soft"]'); if (rd) rd.textContent = `${pct}%`;
      const sideImg = pCol.querySelector<HTMLImageElement>('.stage-side-img');
      if (sideImg) sideImg.style.filter = `blur(${(blurVal * 0.42).toFixed(1)}px)`;
      if (state!.windows) {
        scheduleSidebarSync({ enabled: !!state!.sidebarVeil, opacity: state!.sidebarOpacity ?? 24, blur: blurVal, mode: 'always', blendStyle: state!.blendStyle || 'corner' });
      }
    };
    else if (act === 'blend-style') el.onclick = () => {
      const next = (el.dataset.v === 'top' || el.dataset.v === 'full' ? el.dataset.v : 'corner') as 'corner' | 'top' | 'full';
      state!.blendStyle = next;
      syncChrome();
      syncPreview();
      if (state!.windows) {
        scheduleSidebarSync({ enabled: !!state!.sidebarVeil, opacity: state!.sidebarOpacity ?? 24, blur: state!.sidebarBlur ?? 10, mode: 'always', blendStyle: next });
      }
      toast(next === 'corner' ? '已切换为「左上晕染」融合' : next === 'top' ? '已切换为「顶部垂幕」融合' : '已切换为「全窗轻纱」融合');
    };
  });
}

function bindWorkspace(ws: HTMLElement): void {
  if (!state) return;
  ws.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
    const act = el.dataset.act;
    if (act === 'gfilter') el.onclick = () => { galleryFilter = (el.dataset.v as SimpleFilter) || 'all'; renderWorkspace(); };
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
    else if (act === 'sb-on') (el as HTMLInputElement).onchange = () => {
      const on = (el as HTMLInputElement).checked;
      state!.sidebarVeil = on;
      if (on && !(state!.sidebarOpacity && state!.sidebarOpacity > 0)) state!.sidebarOpacity = 24;
      syncPreview();
      scheduleSidebarSync({ enabled: on, opacity: on ? (state!.sidebarOpacity || 24) : 0, blur: state!.sidebarBlur ?? 10, mode: 'always' });
    };
    else if (act === 'col-veil-sw') (el as HTMLInputElement).onchange = async () => {
      const on = (el as HTMLInputElement).checked;
      if (isStandalone) return;
      try {
        state = { ...state!, ...(await action({ action: 'toggleColVeil', enabled: on })) };
        syncPreview();
        toast(on ? '已开启阅读栏柔光护眼纱' : '已关闭阅读栏柔光护眼纱');
      } catch (e) { toast(String(e), true); }
    };
  });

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
        btn.type = 'button'; btn.className = 'search-clear'; btn.dataset.act = 'clear-search'; btn.innerHTML = IC.x;
        btn.onclick = () => { galleryQuery = ''; renderWorkspace(); };
        row.append(btn);
      } else if (!galleryQuery && existingClear) existingClear.remove();
    };
  }
}

// ============================================================================
// Boot
// ============================================================================
function applyState(payload: Record<string, unknown>): void {
  if (!payload || !payload.darkTheme || !payload.lightTheme) return;
  state = {
    windows: !!payload.windows,
    autoCheck: payload.autoCheck !== false,
    sidebarVeil: !!payload.sidebarVeil,
    sidebarOpacity: payload.sidebarOpacity !== undefined ? Number(payload.sidebarOpacity) : 24,
    sidebarWidth: payload.sidebarWidth !== undefined ? Number(payload.sidebarWidth) : 260,
    sidebarBlur: payload.sidebarBlur !== undefined ? Number(payload.sidebarBlur) : 10,
    sidebarMode: payload.sidebarMode === 'home' ? 'home' : 'always',
    blendStyle: payload.blendStyle === 'top' || payload.blendStyle === 'full' ? payload.blendStyle : 'corner',
    favorites: Array.isArray(payload.favorites) ? payload.favorites.map(String) : [],
    savedSchemes: Array.isArray(payload.savedSchemes) ? (payload.savedSchemes as SavedScheme[]) : [],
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
  if (payload.initialTab === 'customize') activeTab = 'schemes';
  else if (payload.initialTab === 'gallery') activeTab = 'gallery';
  syncAll();
}

async function boot(): Promise<void> {
  if (isStandalone) {
    const hero = CURATED_PRESETS.find((p) => p.id === 'preset-starry-coast') || CURATED_PRESETS[0];
    state = {
      windows: true, autoCheck: true, sidebarVeil: true, sidebarOpacity: 24, sidebarWidth: 260, sidebarBlur: 10, sidebarMode: 'always',
      favorites: ['preset-starry-coast'], savedSchemes: [],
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
      if (a.initialTab === 'customize') activeTab = 'schemes';
      else if (a.initialTab === 'gallery') activeTab = 'gallery';
    }
  };
  mcpApp.ontoolresult = (res) => {
    if (res?.structuredContent && typeof res.structuredContent === 'object') applyState(res.structuredContent as Record<string, unknown>);
  };
  mcpApp.onhostcontextchanged = (ctx) => {
    if (ctx.theme) {
      hostThemeMode = ctx.theme === 'light' ? 'light' : 'dark';
      applyDocumentTheme(state ? (lum(getActiveTheme().seeds.background) > 0.4 ? 'light' : 'dark') : hostThemeMode);
      if (state && !state.syncGlobal) { syncChrome(); syncPreview(); }
    }
    if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  };

  await mcpApp.connect();
  connected = true;
  const ctx = mcpApp.getHostContext();
  if (ctx?.theme) {
    hostThemeMode = ctx.theme === 'light' ? 'light' : 'dark';
    applyDocumentTheme(hostThemeMode);
  }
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
