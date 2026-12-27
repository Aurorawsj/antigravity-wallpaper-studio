export type ThemeMode = 'dark' | 'light';
export type WallpaperRendering = 'auto' | 'pixelated';

export interface WallpaperSurfaceConfig {
  src: string;
  rendering?: WallpaperRendering;
  opacity?: number;
}

export interface ThemeWallpapers {
  home?: WallpaperSurfaceConfig;
  chat?: WallpaperSurfaceConfig;
  chatColumn?: WallpaperSurfaceConfig;
}

export interface ThemeSeeds {
  background: string;
  foreground: string;
  primary: string;
  primaryForeground: string;
  codeForeground: string;
  sidebar?: string;
  card?: string;
  homeGlow?: string;
  border?: string;
  cardBorder?: string;
  link?: string;
  success?: string;
  warning?: string;
  error?: string;
  sidebarStrong?: string;
  cardStrong?: string;
  borderStrong?: string;
  cardBorderStrong?: string;
}

export interface ThemeSyntax {
  comment?: string;
  punctuation?: string;
  property?: string;
  deleted?: string;
  inserted?: string;
  tag?: string;
  constant?: string;
  number?: string;
  string?: string;
  attrName?: string;
  builtin?: string;
  operator?: string;
  variable?: string;
  attrValue?: string;
  keyword?: string;
  function?: string;
  className?: string;
  regex?: string;
}

export interface AntigravityTheme {
  id: string;
  label: string;
  mode: ThemeMode;
  seeds: ThemeSeeds;
  syntax?: ThemeSyntax;
  wallpapers?: ThemeWallpapers;
}

export interface CuratedPreset {
  id: string;
  title: string;
  subtitle: string;
  mode: ThemeMode;
  tag: string;
  animated: boolean;
  src: string;
  recommendedOpacity: {
    home: number;
    chat: number;
  };
  seeds: ThemeSeeds;
  syntax: ThemeSyntax;
  swatch: [string, string, string];
}

export interface LibraryAsset {
  id: string;
  title: string;
  src: string;
  mimeType: string;
  sizeBytes: number;
  builtin: boolean;
  animated?: boolean;
  recommendedMode?: ThemeMode;
  presetId?: string;
  createdAt: string;
}

export const RESERVED_LABELS = new Set<string>([
  'default',
  'catppuccin',
  'everforest',
  'gruvbox material',
  'default light',
  'legacy light',
  'one light',
  'solarized light',
  'default dark',
  'legacy dark',
  'dracula',
  'monokai',
  'nord',
  'one dark pro',
  'solarized dark',
  'tokyo night',
  'vesper',
]);

export const CORE_SEED_KEYS = [
  'background',
  'foreground',
  'primary',
  'primaryForeground',
  'codeForeground',
] as const;

export const EXTRA_SEED_KEYS = [
  'sidebar',
  'card',
  'homeGlow',
  'border',
  'cardBorder',
  'link',
  'success',
  'warning',
  'error',
  'sidebarStrong',
  'cardStrong',
  'borderStrong',
  'cardBorderStrong',
] as const;

export const SYNTAX_KEYS = [
  'comment',
  'punctuation',
  'property',
  'deleted',
  'inserted',
  'tag',
  'constant',
  'number',
  'string',
  'attrName',
  'builtin',
  'operator',
  'variable',
  'attrValue',
  'keyword',
  'function',
  'className',
  'regex',
] as const;

export const DEFAULT_THEME_LABEL = 'Wallpaper Studio';

export const DARK_SYNTAX_BASE: ThemeSyntax = {
  comment: '#7e8b99',
  punctuation: '#94a3b8',
  property: '#7dd3fc',
  deleted: '#fb7185',
  inserted: '#4ade80',
  tag: '#f472b6',
  constant: '#fbbf24',
  number: '#f59e0b',
  string: '#6ee7b7',
  attrName: '#c4b5fd',
  builtin: '#38bdf8',
  operator: '#cbd5e1',
  variable: '#e2e8f0',
  attrValue: '#6ee7b7',
  keyword: '#c084fc',
  function: '#60a5fa',
  className: '#fde68a',
  regex: '#fda4af',
};

export const LIGHT_SYNTAX_BASE: ThemeSyntax = {
  comment: '#6b7280',
  punctuation: '#475569',
  property: '#0369a1',
  deleted: '#be123c',
  inserted: '#15803d',
  tag: '#be185d',
  constant: '#b45309',
  number: '#c2410c',
  string: '#047857',
  attrName: '#6d28d9',
  builtin: '#0284c7',
  operator: '#334155',
  variable: '#1e293b',
  attrValue: '#047857',
  keyword: '#7c3aed',
  function: '#1d4ed8',
  className: '#92400e',
  regex: '#be123c',
};

export const CURATED_PRESETS: CuratedPreset[] = [
  // ======================== DARK: 5 Photography + 3 Animated ========================
  {
    id: 'preset-starry-coast',
    title: '星海微光',
    subtitle: '碧海银河与山脊微光',
    mode: 'dark',
    tag: '静态',
    animated: false,
    src: 'assets/preset-starry-coast.webp',
    recommendedOpacity: { home: 0.92, chat: 0.16 },
    swatch: ['#091012', '#3ec4b6', '#e2c28b'],
    seeds: {
      background: '#091012',
      foreground: '#e8eff0',
      primary: '#3ec4b6',
      primaryForeground: '#041f1d',
      codeForeground: '#8ee3d7',
      sidebar: '#060c0e',
      card: '#101a1e',
      homeGlow: '#3ec4b622',
      border: '#94a3b822',
      cardBorder: '#3ec4b628',
      link: '#64d8cb',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      sidebarStrong: '#04080a',
      cardStrong: '#142227',
      borderStrong: '#94a3b83d',
      cardBorderStrong: '#64d8cb46',
    },
    syntax: { ...DARK_SYNTAX_BASE, string: '#7ee0d2', constant: '#e7c98f' },
  },
  {
    id: 'preset-mist-pines',
    title: '雾隐松林',
    subtitle: '电影感黑白云雾针叶林',
    mode: 'dark',
    tag: '静态',
    animated: false,
    src: 'assets/preset-mist-pines.webp',
    recommendedOpacity: { home: 0.9, chat: 0.15 },
    swatch: ['#0b0e0f', '#9bb5ae', '#d4dce0'],
    seeds: {
      background: '#0b0e0f',
      foreground: '#ebeff0',
      primary: '#9bb5ae',
      primaryForeground: '#0a1412',
      codeForeground: '#c7d9d4',
      sidebar: '#080a0b',
      card: '#13181a',
      homeGlow: '#9bb5ae1f',
      border: '#94a3b822',
      cardBorder: '#9bb5ae28',
      link: '#b4ccc5',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      sidebarStrong: '#050708',
      cardStrong: '#181f22',
      borderStrong: '#94a3b83c',
      cardBorderStrong: '#b4ccc544',
    },
    syntax: { ...DARK_SYNTAX_BASE, keyword: '#9bb5ae', function: '#cbd5e1' },
  },
  {
    id: 'preset-aurora-lake',
    title: '极光倒影',
    subtitle: '翡绿极光映照静湖',
    mode: 'dark',
    tag: '静态',
    animated: false,
    src: 'assets/preset-aurora-lake.webp',
    recommendedOpacity: { home: 0.9, chat: 0.15 },
    swatch: ['#0a0f12', '#34d399', '#c084fc'],
    seeds: {
      background: '#0a0f12',
      foreground: '#eaf1ee',
      primary: '#34d399',
      primaryForeground: '#042218',
      codeForeground: '#86efac',
      sidebar: '#070b0e',
      card: '#121a1e',
      homeGlow: '#34d39924',
      border: '#94a3b824',
      cardBorder: '#34d39928',
      link: '#6ee7b7',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      sidebarStrong: '#05080a',
      cardStrong: '#162126',
      borderStrong: '#94a3b83f',
      cardBorderStrong: '#6ee7b746',
    },
    syntax: { ...DARK_SYNTAX_BASE },
  },
  {
    id: 'preset-winter-tree',
    title: '雪夜孤树',
    subtitle: '北欧蓝灰雪雾极简',
    mode: 'dark',
    tag: '静态',
    animated: false,
    src: 'assets/preset-winter-tree.webp',
    recommendedOpacity: { home: 0.92, chat: 0.16 },
    swatch: ['#0d1118', '#93c5fd', '#cbd5e1'],
    seeds: {
      background: '#0d1118',
      foreground: '#eaeef5',
      primary: '#93c5fd',
      primaryForeground: '#0a1628',
      codeForeground: '#bfdbfe',
      sidebar: '#090c12',
      card: '#141a24',
      homeGlow: '#93c5fd20',
      border: '#94a3b824',
      cardBorder: '#93c5fd26',
      link: '#93c5fd',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      sidebarStrong: '#06080d',
      cardStrong: '#19212e',
      borderStrong: '#94a3b83e',
      cardBorderStrong: '#bfdbfe44',
    },
    syntax: { ...DARK_SYNTAX_BASE, keyword: '#93c5fd', function: '#cbd5e1' },
  },
  {
    id: 'preset-cosmic-cliffs',
    title: '深空星崖',
    subtitle: '韦伯望远镜船底座星云',
    mode: 'dark',
    tag: '静态',
    animated: false,
    src: 'assets/preset-cosmic-cliffs.webp',
    recommendedOpacity: { home: 0.88, chat: 0.14 },
    swatch: ['#0b0d14', '#e8a86b', '#7db3e8'],
    seeds: {
      background: '#0b0d14',
      foreground: '#f1ede8',
      primary: '#e8a86b',
      primaryForeground: '#241304',
      codeForeground: '#9cc8f5',
      sidebar: '#08090f',
      card: '#141722',
      homeGlow: '#e8a86b24',
      border: '#94a3b824',
      cardBorder: '#e8a86b2a',
      link: '#f0bc88',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      sidebarStrong: '#05060b',
      cardStrong: '#1a1e2c',
      borderStrong: '#94a3b840',
      cardBorderStrong: '#f0bc8848',
    },
    syntax: { ...DARK_SYNTAX_BASE, keyword: '#e8a86b', function: '#9cc8f5' },
  },
  {
    id: 'preset-anim-obsidian-silk',
    title: '曜石流光',
    subtitle: '曜石黑与翠玉丝绸光影',
    mode: 'dark',
    tag: '动态',
    animated: true,
    src: 'assets/preset-anim-obsidian-silk.svg',
    recommendedOpacity: { home: 0.96, chat: 0.24 },
    swatch: ['#06090c', '#2dd4bf', '#d6b47c'],
    seeds: {
      background: '#06090c',
      foreground: '#e9f0f0',
      primary: '#2dd4bf',
      primaryForeground: '#031d1a',
      codeForeground: '#7ee3d4',
      sidebar: '#040709',
      card: '#0e1518',
      homeGlow: '#2dd4bf24',
      border: '#94a3b820',
      cardBorder: '#2dd4bf28',
      link: '#5eead4',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      sidebarStrong: '#030507',
      cardStrong: '#131d21',
      borderStrong: '#94a3b83a',
      cardBorderStrong: '#5eead446',
    },
    syntax: { ...DARK_SYNTAX_BASE, constant: '#d6b47c' },
  },
  {
    id: 'preset-anim-eclipse',
    title: '日冕微芒',
    subtitle: '香槟金日冕与极细星轨',
    mode: 'dark',
    tag: '动态',
    animated: true,
    src: 'assets/preset-anim-eclipse.svg',
    recommendedOpacity: { home: 0.96, chat: 0.24 },
    swatch: ['#090a0e', '#e6c189', '#a89f91'],
    seeds: {
      background: '#090a0e',
      foreground: '#f0ede7',
      primary: '#e6c189',
      primaryForeground: '#1e1406',
      codeForeground: '#f3d8ad',
      sidebar: '#06070a',
      card: '#12141b',
      homeGlow: '#e6c18922',
      border: '#94a3b822',
      cardBorder: '#e6c18928',
      link: '#efd09e',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      sidebarStrong: '#040508',
      cardStrong: '#181a24',
      borderStrong: '#94a3b83c',
      cardBorderStrong: '#efd09e44',
    },
    syntax: { ...DARK_SYNTAX_BASE, keyword: '#e6c189', string: '#d4c5a9' },
  },
  {
    id: 'preset-anim-indigo-wave',
    title: '深海蓝韵',
    subtitle: '蓝宝石与暮紫柔和流波',
    mode: 'dark',
    tag: '动态',
    animated: true,
    src: 'assets/preset-anim-indigo-wave.svg',
    recommendedOpacity: { home: 0.96, chat: 0.24 },
    swatch: ['#070a14', '#81a4f7', '#b49df7'],
    seeds: {
      background: '#070a14',
      foreground: '#ebeef8',
      primary: '#81a4f7',
      primaryForeground: '#081229',
      codeForeground: '#b4c9fc',
      sidebar: '#050710',
      card: '#101526',
      homeGlow: '#81a4f724',
      border: '#94a3b822',
      cardBorder: '#81a4f728',
      link: '#9bb8fa',
      success: '#4ade80',
      warning: '#fbbf24',
      error: '#fb7185',
      sidebarStrong: '#03050c',
      cardStrong: '#151c33',
      borderStrong: '#94a3b83d',
      cardBorderStrong: '#9bb8fa46',
    },
    syntax: { ...DARK_SYNTAX_BASE, keyword: '#b49df7', function: '#81a4f7' },
  },

  // ======================== LIGHT: 5 Photography + 3 Animated ========================
  {
    id: 'preset-cloud-sea',
    title: '云海孤峰',
    subtitle: '澄蓝晴空与无垠云海',
    mode: 'light',
    tag: '静态',
    animated: false,
    src: 'assets/preset-cloud-sea.webp',
    recommendedOpacity: { home: 0.94, chat: 0.2 },
    swatch: ['#f7f9fc', '#255c8a', '#93bce0'],
    seeds: {
      background: '#f7f9fc',
      foreground: '#17202c',
      primary: '#255c8a',
      primaryForeground: '#ffffff',
      codeForeground: '#1e4e78',
      sidebar: '#eff3f8',
      card: '#ffffff',
      homeGlow: '#60a5fa22',
      border: '#17202c18',
      cardBorder: '#255c8a22',
      link: '#1d5685',
      success: '#15803d',
      warning: '#b45309',
      error: '#be123c',
      sidebarStrong: '#e6edf6',
      cardStrong: '#ffffff',
      borderStrong: '#17202c30',
      cardBorderStrong: '#255c8a42',
    },
    syntax: { ...LIGHT_SYNTAX_BASE },
  },
  {
    id: 'preset-forest-dawn',
    title: '晨雾林间',
    subtitle: '淡雾林影与柔和晨光',
    mode: 'light',
    tag: '静态',
    animated: false,
    src: 'assets/preset-forest-dawn.webp',
    recommendedOpacity: { home: 0.9, chat: 0.18 },
    swatch: ['#f7f8f7', '#3b574c', '#a9beb5'],
    seeds: {
      background: '#f7f8f7',
      foreground: '#1b2420',
      primary: '#365448',
      primaryForeground: '#ffffff',
      codeForeground: '#28453a',
      sidebar: '#eef1ef',
      card: '#ffffff',
      homeGlow: '#6b948420',
      border: '#1b242018',
      cardBorder: '#36544822',
      link: '#2e4e41',
      success: '#15803d',
      warning: '#a16207',
      error: '#be123c',
      sidebarStrong: '#e4e9e6',
      cardStrong: '#ffffff',
      borderStrong: '#1b242030',
      cardBorderStrong: '#36544842',
    },
    syntax: { ...LIGHT_SYNTAX_BASE, keyword: '#365448' },
  },
  {
    id: 'preset-mist-ridge',
    title: '流云漫岭',
    subtitle: '柔光浮云掠过翠色山脊',
    mode: 'light',
    tag: '静态',
    animated: false,
    src: 'assets/preset-mist-ridge.webp',
    recommendedOpacity: { home: 0.92, chat: 0.18 },
    swatch: ['#f8f7f3', '#3f5945', '#c6bda8'],
    seeds: {
      background: '#f8f7f3',
      foreground: '#1e221e',
      primary: '#3f5945',
      primaryForeground: '#ffffff',
      codeForeground: '#2f4b37',
      sidebar: '#f1efe8',
      card: '#ffffff',
      homeGlow: '#6b857020',
      border: '#1e221e18',
      cardBorder: '#3f594522',
      link: '#35543d',
      success: '#15803d',
      warning: '#a16207',
      error: '#be123c',
      sidebarStrong: '#e8e5dc',
      cardStrong: '#ffffff',
      borderStrong: '#1e221e30',
      cardBorderStrong: '#3f594542',
    },
    syntax: { ...LIGHT_SYNTAX_BASE, keyword: '#3f5945' },
  },
  {
    id: 'preset-nordic-fjord',
    title: '雾锁冰湖',
    subtitle: '清冷雪山与薄雾水岸',
    mode: 'light',
    tag: '静态',
    animated: false,
    src: 'assets/preset-nordic-fjord.webp',
    recommendedOpacity: { home: 0.9, chat: 0.18 },
    swatch: ['#f5f7f7', '#30505e', '#9eb0b8'],
    seeds: {
      background: '#f5f7f7',
      foreground: '#1a2328',
      primary: '#30505e',
      primaryForeground: '#ffffff',
      codeForeground: '#244554',
      sidebar: '#ecf0f1',
      card: '#ffffff',
      homeGlow: '#64748b1f',
      border: '#1a232818',
      cardBorder: '#30505e22',
      link: '#294c5c',
      success: '#15803d',
      warning: '#a16207',
      error: '#be123c',
      sidebarStrong: '#e2e8ea',
      cardStrong: '#ffffff',
      borderStrong: '#1a232830',
      cardBorderStrong: '#30505e42',
    },
    syntax: { ...LIGHT_SYNTAX_BASE, keyword: '#30505e' },
  },
  {
    id: 'preset-sakura-sky',
    title: '樱落浅空',
    subtitle: '柔光枝头淡樱与春空',
    mode: 'light',
    tag: '静态',
    animated: false,
    src: 'assets/preset-sakura-sky.webp',
    recommendedOpacity: { home: 0.92, chat: 0.18 },
    swatch: ['#fbf8f9', '#8e3d64', '#d9b8d4'],
    seeds: {
      background: '#fbf8f9',
      foreground: '#251d23',
      primary: '#8e3d64',
      primaryForeground: '#ffffff',
      codeForeground: '#782f53',
      sidebar: '#f5eff2',
      card: '#ffffff',
      homeGlow: '#c084fc20',
      border: '#251d2318',
      cardBorder: '#8e3d6422',
      link: '#82345a',
      success: '#15803d',
      warning: '#b45309',
      error: '#be123c',
      sidebarStrong: '#ece3e8',
      cardStrong: '#ffffff',
      borderStrong: '#251d2330',
      cardBorderStrong: '#8e3d6442',
    },
    syntax: { ...LIGHT_SYNTAX_BASE, keyword: '#8e3d64' },
  },
  {
    id: 'preset-anim-porcelain-mist',
    title: '素瓷流岚',
    subtitle: '宣纸白与青瓷暖沙云晕',
    mode: 'light',
    tag: '动态',
    animated: true,
    src: 'assets/preset-anim-porcelain-mist.svg',
    recommendedOpacity: { home: 0.96, chat: 0.28 },
    swatch: ['#f6f5f0', '#3d5f5b', '#d9cbb8'],
    seeds: {
      background: '#f6f5f0',
      foreground: '#1e2423',
      primary: '#365854',
      primaryForeground: '#ffffff',
      codeForeground: '#2a4a46',
      sidebar: '#efeee8',
      card: '#ffffff',
      homeGlow: '#7ca39e20',
      border: '#1e242316',
      cardBorder: '#36585422',
      link: '#2e514d',
      success: '#15803d',
      warning: '#a16207',
      error: '#be123c',
      sidebarStrong: '#e6e4dc',
      cardStrong: '#ffffff',
      borderStrong: '#1e24232d',
      cardBorderStrong: '#36585440',
    },
    syntax: { ...LIGHT_SYNTAX_BASE, keyword: '#365854' },
  },
  {
    id: 'preset-anim-zen-ripples',
    title: '静水涟漪',
    subtitle: '珍珠白与细线水波微漾',
    mode: 'light',
    tag: '动态',
    animated: true,
    src: 'assets/preset-anim-zen-ripples.svg',
    recommendedOpacity: { home: 0.96, chat: 0.28 },
    swatch: ['#f5f7f8', '#3c576b', '#b8cbd6'],
    seeds: {
      background: '#f5f7f8',
      foreground: '#192229',
      primary: '#355266',
      primaryForeground: '#ffffff',
      codeForeground: '#284559',
      sidebar: '#edf1f3',
      card: '#ffffff',
      homeGlow: '#7aa0b820',
      border: '#19222916',
      cardBorder: '#35526622',
      link: '#2d4b60',
      success: '#15803d',
      warning: '#a16207',
      error: '#be123c',
      sidebarStrong: '#e3e9ec',
      cardStrong: '#ffffff',
      borderStrong: '#1922292d',
      cardBorderStrong: '#35526640',
    },
    syntax: { ...LIGHT_SYNTAX_BASE, keyword: '#355266' },
  },
  {
    id: 'preset-anim-amber-silk',
    title: '晨曦金纱',
    subtitle: '香槟金与淡玫瑰丝绸光影',
    mode: 'light',
    tag: '动态',
    animated: true,
    src: 'assets/preset-anim-amber-silk.svg',
    recommendedOpacity: { home: 0.96, chat: 0.28 },
    swatch: ['#faf7f2', '#8a5a32', '#e9c89b'],
    seeds: {
      background: '#faf7f2',
      foreground: '#241e19',
      primary: '#825027',
      primaryForeground: '#ffffff',
      codeForeground: '#6e411d',
      sidebar: '#f3eee6',
      card: '#ffffff',
      homeGlow: '#d4a36a22',
      border: '#241e1916',
      cardBorder: '#82502722',
      link: '#784821',
      success: '#15803d',
      warning: '#a16207',
      error: '#be123c',
      sidebarStrong: '#ebe3d7',
      cardStrong: '#ffffff',
      borderStrong: '#241e192d',
      cardBorderStrong: '#82502740',
    },
    syntax: { ...LIGHT_SYNTAX_BASE, keyword: '#825027' },
  },
];

export function buildThemeFromPreset(
  preset: CuratedPreset,
  label = DEFAULT_THEME_LABEL,
): AntigravityTheme {
  return {
    id: preset.mode === 'dark' ? 'wallpaper-dark' : 'wallpaper-light',
    label,
    mode: preset.mode,
    seeds: { ...preset.seeds },
    syntax: { ...preset.syntax },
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
}

export function isOpaqueHex(value: unknown): value is string {
  return typeof value === 'string' && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
}

export function isHexWithOptionalAlpha(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value.trim())
  );
}

export function isReservedLabel(label: string): boolean {
  return RESERVED_LABELS.has(label.trim().toLowerCase());
}
