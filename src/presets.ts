import scenes from './scenes.json';
export type ThemeMode = 'dark' | 'light';
export type WallpaperRendering = 'auto' | 'pixelated';
export type PresetCategory = 'live' | 'rich' | 'cosmos' | 'nature' | 'zen' | 'light';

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
  category: PresetCategory;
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

function darkPalette(
  bg: string,
  sidebar: string,
  card: string,
  fg: string,
  primary: string,
  primaryFg: string,
  codeFg: string,
): ThemeSeeds {
  return {
    background: bg,
    foreground: fg,
    primary,
    primaryForeground: primaryFg,
    codeForeground: codeFg,
    sidebar,
    card,
    homeGlow: `${primary}26`,
    border: '#94a3b822',
    cardBorder: `${primary}2e`,
    link: primary,
    success: '#4ade80',
    warning: '#fbbf24',
    error: '#fb7185',
    sidebarStrong: sidebar,
    cardStrong: card,
    borderStrong: '#94a3b83e',
    cardBorderStrong: `${primary}48`,
  };
}

function lightPalette(
  bg: string,
  sidebar: string,
  fg: string,
  primary: string,
  codeFg: string,
): ThemeSeeds {
  return {
    background: bg,
    foreground: fg,
    primary,
    primaryForeground: '#ffffff',
    codeForeground: codeFg,
    sidebar,
    card: '#ffffff',
    homeGlow: `${primary}22`,
    border: '#1e293b18',
    cardBorder: `${primary}24`,
    link: primary,
    success: '#15803d',
    warning: '#b45309',
    error: '#be123c',
    sidebarStrong: sidebar,
    cardStrong: '#ffffff',
    borderStrong: '#1e293b30',
    cardBorderStrong: `${primary}42`,
  };
}

interface PresetDef {
  id: string;
  title: string;
  subtitle: string;
  mode: ThemeMode;
  category: PresetCategory;
  animated: boolean;
  src: string;
  op: [number, number];
  swatch: [string, string, string];
  seeds: ThemeSeeds;
}

const DEFS: PresetDef[] = [
  ...scenes.map(({id,title,mode,bg,c}): PresetDef => ({
    id:'preset-live-'+id, title, mode:mode as ThemeMode, category:'live',
    subtitle:'展开预览，移动鼠标互动', animated:true,
    src:'assets/preset-live-'+id+'.svg', op:[.96,.21], swatch:[bg,c,'#ffffff'],
    seeds:mode==='dark' ? darkPalette(bg,'#0b1017','#17202b','#f6f8ff',c,'#0b1017','#96dcef')
      : lightPalette(bg,'#f4f5f6','#1c2634','#2b576a','#26547c'),
  })),
  // ======================== 浓郁氛围 · RICH ATMOSPHERE (14: 8 Static + 6 Animated) ========================
  {
    id: 'preset-supercar-tail',
    title: '绯影超跑',
    subtitle: '暗夜流线车身与绯红尾灯',
    mode: 'dark',
    category: 'rich',
    animated: false,
    src: 'assets/preset-supercar-tail.webp',
    op: [0.92, 0.16],
    swatch: ['#12090b', '#f43f5e', '#38bdf8'],
    seeds: darkPalette('#11090c', '#0b0608', '#1b1014', '#f4ecee', '#fb7185', '#24060c', '#7dd3fc'),
  },
  {
    id: 'preset-anim-emerald-prism',
    title: '翠影棱光',
    subtitle: '跑车级曜石翠绿金属折光',
    mode: 'dark',
    category: 'rich',
    animated: true,
    src: 'assets/preset-anim-emerald-prism.svg',
    op: [0.96, 0.24],
    swatch: ['#050b0c', '#14b8a6', '#99f6e4'],
    seeds: darkPalette('#050b0c', '#030708', '#0c1719', '#e8f5f3', '#2dd4bf', '#03201c', '#99f6e4'),
  },
  {
    id: 'preset-anim-wong-neon',
    title: '港风霓虹',
    subtitle: '王家卫式绯红与祖母绿撞色',
    mode: 'dark',
    category: 'rich',
    animated: true,
    src: 'assets/preset-anim-wong-neon.svg',
    op: [0.96, 0.24],
    swatch: ['#13060a', '#f43f5e', '#14b8a6'],
    seeds: darkPalette('#13060a', '#0c0406', '#1f0d13', '#f6eaee', '#fb7185', '#26050c', '#5eead4'),
  },
  {
    id: 'preset-crimson-fuji',
    title: '赤霞富士',
    subtitle: '浓烈绯紫晚霞漫过火山云海',
    mode: 'dark',
    category: 'rich',
    animated: false,
    src: 'assets/preset-crimson-fuji.webp',
    op: [0.92, 0.16],
    swatch: ['#160b12', '#f472b6', '#fb923c'],
    seeds: darkPalette('#160b12', '#0f070c', '#22121c', '#f5ebf1', '#f472b6', '#260718', '#fdba74'),
  },
  {
    id: 'preset-anim-molten-dusk',
    title: '落日熔金',
    subtitle: '暮紫与炽烈熔金地平线呼吸',
    mode: 'dark',
    category: 'rich',
    animated: true,
    src: 'assets/preset-anim-molten-dusk.svg',
    op: [0.95, 0.22],
    swatch: ['#150a0d', '#f97316', '#c084fc'],
    seeds: darkPalette('#150a0d', '#0e0608', '#221216', '#f6ede8', '#fb923c', '#261004', '#fde047'),
  },
  {
    id: 'preset-ruby-aurora',
    title: '绯紫极光',
    subtitle: '浓艳紫罗兰与翡绿极光交织',
    mode: 'dark',
    category: 'rich',
    animated: false,
    src: 'assets/preset-ruby-aurora.webp',
    op: [0.9, 0.15],
    swatch: ['#110a18', '#e879f9', '#34d399'],
    seeds: darkPalette('#110a18', '#0b0610', '#1b1126', '#f3ecf8', '#e879f9', '#240729', '#6ee7b7'),
  },
  {
    id: 'preset-amber-canopy',
    title: '流金秋林',
    subtitle: '浓郁金琥珀仰视秋叶穹顶',
    mode: 'dark',
    category: 'rich',
    animated: false,
    src: 'assets/preset-amber-canopy.webp',
    op: [0.88, 0.14],
    swatch: ['#141008', '#f59e0b', '#fde047'],
    seeds: darkPalette('#141008', '#0d0a05', '#201a0e', '#f5f0e4', '#fbbf24', '#241803', '#fde68a'),
  },
  {
    id: 'preset-violet-coast',
    title: '紫霞海岸',
    subtitle: '苏格兰暮紫云霞与礁石海湾',
    mode: 'dark',
    category: 'rich',
    animated: false,
    src: 'assets/preset-violet-coast.webp',
    op: [0.9, 0.15],
    swatch: ['#110e1a', '#c084fc', '#f472b6'],
    seeds: darkPalette('#110e1a', '#0b0912', '#1a1628', '#f0ecf8', '#c084fc', '#1d0930', '#f9a8d4'),
  },
  {
    id: 'preset-cobalt-amber',
    title: '旷野暮金',
    subtitle: '电影感暖金落日与深褐荒原',
    mode: 'dark',
    category: 'rich',
    animated: false,
    src: 'assets/preset-cobalt-amber.webp',
    op: [0.9, 0.15],
    swatch: ['#130f0a', '#f59e0b', '#60a5fa'],
    seeds: darkPalette('#130f0a', '#0c0906', '#1e1811', '#f3eee6', '#f59e0b', '#231402', '#93c5fd'),
  },
  {
    id: 'preset-blue-ridges',
    title: '青黛群山',
    subtitle: '高饱和孔雀青蓝层叠山峦',
    mode: 'dark',
    category: 'rich',
    animated: false,
    src: 'assets/preset-blue-ridges.webp',
    op: [0.92, 0.16],
    swatch: ['#07141e', '#0ea5e9', '#38bdf8'],
    seeds: darkPalette('#07141e', '#040d14', '#0d202e', '#e6f3fa', '#38bdf8', '#041d2b', '#7dd3fc'),
  },
  {
    id: 'preset-silver-roadster',
    title: '银翼敞篷',
    subtitle: '冰蓝金属车身与琥珀皮革光影',
    mode: 'dark',
    category: 'rich',
    animated: false,
    src: 'assets/preset-silver-roadster.webp',
    op: [0.9, 0.15],
    swatch: ['#0b1218', '#60a5fa', '#f59e0b'],
    seeds: darkPalette('#0b1218', '#070c10', '#121d26', '#eaf1f7', '#60a5fa', '#06192e', '#fcd34d'),
  },
  {
    id: 'preset-anim-cyber-horizon',
    title: '霓虹天际',
    subtitle: '赛博电光粉与冰蓝地平线',
    mode: 'dark',
    category: 'rich',
    animated: true,
    src: 'assets/preset-anim-cyber-horizon.svg',
    op: [0.96, 0.24],
    swatch: ['#080710', '#ec4899', '#38bdf8'],
    seeds: darkPalette('#080710', '#05040b', '#121022', '#f1ecf8', '#f472b6', '#260619', '#38bdf8'),
  },
  {
    id: 'preset-anim-crimson-nebula',
    title: '绯夜流霞',
    subtitle: '勃艮第红丝绒与暖铜流光',
    mode: 'dark',
    category: 'rich',
    animated: true,
    src: 'assets/preset-anim-crimson-nebula.svg',
    op: [0.96, 0.24],
    swatch: ['#0c080b', '#fb7185', '#e9a178'],
    seeds: darkPalette('#0c080b', '#080507', '#181016', '#f4ebef', '#fb7185', '#26070e', '#fdba74'),
  },
  {
    id: 'preset-anim-turrell-void',
    title: '电光天窗',
    subtitle: '高饱和克莱因蓝光晕呼吸',
    mode: 'dark',
    category: 'rich',
    animated: true,
    src: 'assets/preset-anim-turrell-void.svg',
    op: [0.96, 0.24],
    swatch: ['#050811', '#3b82f6', '#93c5fd'],
    seeds: darkPalette('#050811', '#03050b', '#0c1326', '#eaf0fc', '#60a5fa', '#05152e', '#93c5fd'),
  },

  // ======================== 星空极光 · COSMOS & AURORA (13: 6 Static + 7 Animated) ========================
  {
    id: 'preset-starry-coast',
    title: '星海微光',
    subtitle: '碧海银河与山脊微光',
    mode: 'dark',
    category: 'cosmos',
    animated: false,
    src: 'assets/preset-starry-coast.webp',
    op: [0.92, 0.16],
    swatch: ['#091012', '#3ec4b6', '#e2c28b'],
    seeds: darkPalette('#091012', '#060c0e', '#101a1e', '#e8eff0', '#3ec4b6', '#041f1d', '#8ee3d7'),
  },
  {
    id: 'preset-aurora-lake',
    title: '极光倒影',
    subtitle: '翡绿极光映照静湖',
    mode: 'dark',
    category: 'cosmos',
    animated: false,
    src: 'assets/preset-aurora-lake.webp',
    op: [0.9, 0.15],
    swatch: ['#0a0f12', '#34d399', '#c084fc'],
    seeds: darkPalette('#0a0f12', '#070b0e', '#121a1e', '#eaf1ee', '#34d399', '#042218', '#86efac'),
  },
  {
    id: 'preset-cosmic-cliffs',
    title: '深空星崖',
    subtitle: '韦伯望远镜船底座星云',
    mode: 'dark',
    category: 'cosmos',
    animated: false,
    src: 'assets/preset-cosmic-cliffs.webp',
    op: [0.88, 0.14],
    swatch: ['#0b0d14', '#e8a86b', '#7db3e8'],
    seeds: darkPalette('#0b0d14', '#08090f', '#141722', '#f1ede8', '#e8a86b', '#241304', '#9cc8f5'),
  },
  {
    id: 'preset-yosemite-galaxy',
    title: '银河穹夜',
    subtitle: '优胜美地深紫银河拱桥',
    mode: 'dark',
    category: 'cosmos',
    animated: false,
    src: 'assets/preset-yosemite-galaxy.webp',
    op: [0.92, 0.16],
    swatch: ['#090a12', '#a78bfa', '#93c5fd'],
    seeds: darkPalette('#090a12', '#06070d', '#121424', '#eceef7', '#a78bfa', '#140b2e', '#c4b5fd'),
  },
  {
    id: 'preset-lapland-aurora',
    title: '雪林极光',
    subtitle: '拉普兰雾凇雪原与绿极光',
    mode: 'dark',
    category: 'cosmos',
    animated: false,
    src: 'assets/preset-lapland-aurora.webp',
    op: [0.9, 0.15],
    swatch: ['#0c1017', '#5eead4', '#a5b4fc'],
    seeds: darkPalette('#0c1017', '#080b10', '#141b26', '#ebf1f6', '#5eead4', '#04221e', '#a5b4fc'),
  },
  {
    id: 'preset-desert-stars',
    title: '大漠星夜',
    subtitle: '宝蓝夜空下的金色沙丘',
    mode: 'dark',
    category: 'cosmos',
    animated: false,
    src: 'assets/preset-desert-stars.webp',
    op: [0.9, 0.15],
    swatch: ['#0a101d', '#60a5fa', '#e5c08e'],
    seeds: darkPalette('#0a101d', '#070b14', '#121b2e', '#ebf0f8', '#60a5fa', '#06182e', '#f3d4a0'),
  },
  {
    id: 'preset-anim-eclipse',
    title: '日冕微芒',
    subtitle: '香槟金日冕与极细星轨',
    mode: 'dark',
    category: 'cosmos',
    animated: true,
    src: 'assets/preset-anim-eclipse.svg',
    op: [0.96, 0.24],
    swatch: ['#090a0e', '#e6c189', '#a89f91'],
    seeds: darkPalette('#090a0e', '#06070a', '#12141b', '#f0ede7', '#e6c189', '#1e1406', '#f3d8ad'),
  },
  {
    id: 'preset-anim-aurora-curtain',
    title: '极夜纱幔',
    subtitle: '垂落天幕的翠绿与紫晶极光',
    mode: 'dark',
    category: 'cosmos',
    animated: true,
    src: 'assets/preset-anim-aurora-curtain.svg',
    op: [0.96, 0.24],
    swatch: ['#060a14', '#34d399', '#a78bfa'],
    seeds: darkPalette('#060a14', '#04070e', '#0e1524', '#eaf2f6', '#34d399', '#042217', '#a78bfa'),
  },
  {
    id: 'preset-anim-cosmos-breath',
    title: '星尘微息',
    subtitle: '行星弧光地平线与闪烁繁星',
    mode: 'dark',
    category: 'cosmos',
    animated: true,
    src: 'assets/preset-anim-cosmos-breath.svg',
    op: [0.96, 0.24],
    swatch: ['#060911', '#60a5fa', '#fde68a'],
    seeds: darkPalette('#060911', '#04060c', '#0e1422', '#ebf0f8', '#60a5fa', '#05162b', '#bae6fd'),
  },
  {
    id: 'preset-anim-lunar-phase',
    title: '月影清辉',
    subtitle: '银白弯月与夜光薄云轻移',
    mode: 'dark',
    category: 'cosmos',
    animated: true,
    src: 'assets/preset-anim-lunar-phase.svg',
    op: [0.96, 0.24],
    swatch: ['#080b12', '#cbd5e1', '#94a3b8'],
    seeds: darkPalette('#080b12', '#05070c', '#111622', '#edf1f7', '#cbd5e1', '#0b101a', '#93c5fd'),
  },
  {
    id: 'preset-anim-obsidian-silk',
    title: '曜石流光',
    subtitle: '曜石黑与翠玉丝绸光影',
    mode: 'dark',
    category: 'cosmos',
    animated: true,
    src: 'assets/preset-anim-obsidian-silk.svg',
    op: [0.96, 0.24],
    swatch: ['#06090c', '#2dd4bf', '#d6b47c'],
    seeds: darkPalette('#06090c', '#040709', '#0e1518', '#e9f0f0', '#2dd4bf', '#031d1a', '#7ee3d4'),
  },
  {
    id: 'preset-anim-indigo-wave',
    title: '深海蓝韵',
    subtitle: '蓝宝石与暮紫柔和流波',
    mode: 'dark',
    category: 'cosmos',
    animated: true,
    src: 'assets/preset-anim-indigo-wave.svg',
    op: [0.96, 0.24],
    swatch: ['#070a14', '#81a4f7', '#b49df7'],
    seeds: darkPalette('#070a14', '#050710', '#101526', '#ebeef8', '#81a4f7', '#081229', '#b4c9fc'),
  },
  {
    id: 'preset-anim-titanium-sweep',
    title: '钛金掠影',
    subtitle: '暗夜拉丝钛金属光泽掠过',
    mode: 'dark',
    category: 'cosmos',
    animated: true,
    src: 'assets/preset-anim-titanium-sweep.svg',
    op: [0.96, 0.24],
    swatch: ['#0b0c0e', '#d6d3cd', '#9ca3af'],
    seeds: darkPalette('#0b0c0e', '#08090a', '#14161a', '#eeeeec', '#d6d3cd', '#121316', '#cbd5e1'),
  },

  // ======================== 山海自然 · MOUNTAINS & NATURE (11: 8 Static + 3 Animated) ========================
  {
    id: 'preset-mist-pines',
    title: '雾隐松林',
    subtitle: '电影感黑白云雾针叶林',
    mode: 'dark',
    category: 'nature',
    animated: false,
    src: 'assets/preset-mist-pines.webp',
    op: [0.9, 0.15],
    swatch: ['#0b0e0f', '#9bb5ae', '#d4dce0'],
    seeds: darkPalette('#0b0e0f', '#080a0b', '#13181a', '#ebeff0', '#9bb5ae', '#0a1412', '#c7d9d4'),
  },
  {
    id: 'preset-winter-tree',
    title: '雪夜孤树',
    subtitle: '北欧蓝灰雪雾与孤树',
    mode: 'dark',
    category: 'nature',
    animated: false,
    src: 'assets/preset-winter-tree.webp',
    op: [0.92, 0.16],
    swatch: ['#0d1118', '#93c5fd', '#cbd5e1'],
    seeds: darkPalette('#0d1118', '#090c12', '#141a24', '#eaeef5', '#93c5fd', '#0a1628', '#bfdbfe'),
  },
  {
    id: 'preset-midnight-peak',
    title: '午夜雪峰',
    subtitle: '深蓝夜幕下的冷峻雪岭',
    mode: 'dark',
    category: 'nature',
    animated: false,
    src: 'assets/preset-midnight-peak.webp',
    op: [0.9, 0.15],
    swatch: ['#080e1c', '#60a5fa', '#e2e8f0'],
    seeds: darkPalette('#080e1c', '#050913', '#10192e', '#ecf1f9', '#60a5fa', '#05162d', '#bfdbfe'),
  },
  {
    id: 'preset-concrete-light',
    title: '光影长廊',
    subtitle: '安藤忠雄式清水混凝土光束',
    mode: 'dark',
    category: 'nature',
    animated: false,
    src: 'assets/preset-concrete-light.webp',
    op: [0.9, 0.15],
    swatch: ['#0e1012', '#cbd5e1', '#94a3b8'],
    seeds: darkPalette('#0e1012', '#0a0b0d', '#171a1e', '#eef0f2', '#cbd5e1', '#111317', '#93c5fd'),
  },
  {
    id: 'preset-fuji-sunset',
    title: '暮云富士',
    subtitle: '柔和藕荷色晚云与富士山影',
    mode: 'dark',
    category: 'nature',
    animated: false,
    src: 'assets/preset-fuji-sunset.webp',
    op: [0.92, 0.16],
    swatch: ['#151015', '#e9a8a8', '#c4b5fd'],
    seeds: darkPalette('#151015', '#0e0b0e', '#211921', '#f3ecef', '#f0abae', '#240c10', '#d8b4fe'),
  },
  {
    id: 'preset-alps-aerial',
    title: '雪域苍穹',
    subtitle: '高空俯瞰阿尔卑斯冰川山脉',
    mode: 'light',
    category: 'nature',
    animated: false,
    src: 'assets/preset-alps-aerial.webp',
    op: [0.9, 0.18],
    swatch: ['#f4f7fb', '#255482', '#94b8db'],
    seeds: lightPalette('#f4f7fb', '#ebf0f7', '#16202e', '#235382', '#1b456e'),
  },
  {
    id: 'preset-nordic-fjord',
    title: '雾锁冰湖',
    subtitle: '清冷雪山与薄雾水岸',
    mode: 'light',
    category: 'nature',
    animated: false,
    src: 'assets/preset-nordic-fjord.webp',
    op: [0.9, 0.18],
    swatch: ['#f5f7f7', '#30505e', '#9eb0b8'],
    seeds: lightPalette('#f5f7f7', '#ecf0f1', '#1a2328', '#30505e', '#244554'),
  },
  {
    id: 'preset-mist-ridge',
    title: '流云漫岭',
    subtitle: '柔光浮云掠过翠色山脊',
    mode: 'light',
    category: 'nature',
    animated: false,
    src: 'assets/preset-mist-ridge.webp',
    op: [0.92, 0.18],
    swatch: ['#f8f7f3', '#3f5945', '#c6bda8'],
    seeds: lightPalette('#f8f7f3', '#f1efe8', '#1e221e', '#3f5945', '#2f4b37'),
  },
  {
    id: 'preset-anim-firefly-zen',
    title: '幽林流萤',
    subtitle: '静谧墨绿林雾与暖金流萤',
    mode: 'dark',
    category: 'nature',
    animated: true,
    src: 'assets/preset-anim-firefly-zen.svg',
    op: [0.96, 0.24],
    swatch: ['#080e0b', '#fbbf24', '#34d399'],
    seeds: darkPalette('#080e0b', '#050907', '#111c17', '#ebf2ee', '#fbbf24', '#211703', '#6ee7b7'),
  },
  {
    id: 'preset-anim-abyss-caustics',
    title: '深海焦散',
    subtitle: '幽蓝海底阳光水波摇曳',
    mode: 'dark',
    category: 'nature',
    animated: true,
    src: 'assets/preset-anim-abyss-caustics.svg',
    op: [0.96, 0.24],
    swatch: ['#04111a', '#38bdf8', '#2dd4bf'],
    seeds: darkPalette('#04111a', '#030b11', '#0a1e2c', '#e7f3f9', '#38bdf8', '#041c2b', '#5eead4'),
  },
  {
    id: 'preset-anim-sage-breeze',
    title: '竹海萤光',
    subtitle: '苍竹烟岚与夜林流萤',
    mode: 'dark',
    category: 'zen',
    animated: true,
    src: 'assets/preset-anim-sage-breeze.svg',
    op: [0.96, 0.22],
    swatch: ['#081b1d', '#94c97d', '#193b39'],
    seeds: darkPalette('#071314', '#050d0e', '#0f2021', '#edf4ef', '#a3d98f', '#071314', '#b7e8a9'),
  },

  // ======================== 东方国风与极简建筑 · ZEN & ARCHITECTURAL (9) ========================
  {
    id: 'preset-anim-qinglv-ink',
    title: '漓江帆影',
    subtitle: '宋代青绿山水与烟雨轻舟',
    mode: 'light',
    category: 'zen',
    animated: true,
    src: 'assets/preset-anim-qinglv-ink.svg',
    op: [0.95, 0.26],
    swatch: ['#e9f0ec', '#2f6460', '#c48358'],
    seeds: lightPalette('#f2f6f3', '#e8efe9', '#1a2623', '#2e5e59', '#234c47'),
  },
  {
    id: 'preset-anim-dunhuang-sand',
    title: '大漠飞天',
    subtitle: '敦煌岩彩暮色与金砂丝带',
    mode: 'dark',
    category: 'zen',
    animated: true,
    src: 'assets/preset-anim-dunhuang-sand.svg',
    op: [0.95, 0.22],
    swatch: ['#1e1017', '#e5b86e', '#7d443e'],
    seeds: darkPalette('#160c11', '#10080c', '#24141a', '#f7efe8', '#e5b86e', '#1a0e09', '#f2cf94'),
  },
  {
    id: 'preset-anim-ink-wash',
    title: '樱映朱塔',
    subtitle: '暮紫烟岚、孤塔与夜樱微落',
    mode: 'dark',
    category: 'zen',
    animated: true,
    src: 'assets/preset-anim-ink-wash.svg',
    op: [0.96, 0.22],
    swatch: ['#1a1120', '#f1b7c3', '#613c52'],
    seeds: darkPalette('#140d18', '#0e0911', '#221728', '#f5eef2', '#eab0be', '#190f18', '#f5c7d2'),
  },
  {
    id: 'preset-anim-porcelain-mist',
    title: '江南灯市',
    subtitle: '水墨黛瓦、孤月与浮空灯火',
    mode: 'dark',
    category: 'zen',
    animated: true,
    src: 'assets/preset-anim-porcelain-mist.svg',
    op: [0.96, 0.22],
    swatch: ['#0b1426', '#f2b866', '#29324b'],
    seeds: darkPalette('#0a111f', '#070c17', '#131d31', '#eff2f7', '#f0ba6d', '#140f08', '#f7d196'),
  },
  {
    id: 'preset-anim-zen-ripples',
    title: '锦鲤荷塘',
    subtitle: '墨青莲叶、水波涟漪与朱鲤',
    mode: 'dark',
    category: 'zen',
    animated: true,
    src: 'assets/preset-anim-zen-ripples.svg',
    op: [0.96, 0.22],
    swatch: ['#081e23', '#e88362', '#194f50'],
    seeds: darkPalette('#06171b', '#041013', '#0d252a', '#edf5f5', '#eb9072', '#180d0a', '#8fd6cf'),
  },
  {
    id: 'preset-anim-window-sunlight',
    title: '海上明灯',
    subtitle: '海雾蓝夜与旋转琥珀灯塔光束',
    mode: 'dark',
    category: 'zen',
    animated: true,
    src: 'assets/preset-anim-window-sunlight.svg',
    op: [0.96, 0.22],
    swatch: ['#0c1e31', '#f3d489', '#2d5773'],
    seeds: darkPalette('#091624', '#06101b', '#122438', '#eef3f8', '#f0cf80', '#161108', '#9fd2f0'),
  },
  {
    id: 'preset-anim-mobius-gold',
    title: '金阙云宫',
    subtitle: '云海仙阙与月华鎏金剪影',
    mode: 'dark',
    category: 'zen',
    animated: true,
    src: 'assets/preset-anim-mobius-gold.svg',
    op: [0.96, 0.22],
    swatch: ['#151529', '#ebd08a', '#5e3c47'],
    seeds: darkPalette('#111020', '#0b0b17', '#1d1a2f', '#f4f1f8', '#e8cb82', '#17120a', '#f2ddaa'),
  },
  {
    id: 'preset-minimal-concrete',
    title: '晴空白筑',
    subtitle: '澄澈天青与极简清水白墙',
    mode: 'light',
    category: 'zen',
    animated: false,
    src: 'assets/preset-minimal-concrete.webp',
    op: [0.92, 0.18],
    swatch: ['#f5f9fc', '#0284c7', '#cbd5e1'],
    seeds: lightPalette('#f5f9fc', '#ebf2f7', '#18222c', '#0369a1', '#075985'),
  },
  {
    id: 'preset-fog-coupe',
    title: '雾境银轿',
    subtitle: '晨雾留白与极简银灰跑车',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-fog-coupe.webp',
    op: [0.92, 0.18],
    swatch: ['#f4f5f6', '#475569', '#94a3b8'],
    seeds: lightPalette('#f4f5f6', '#eaecef', '#1b2026', '#3e4c5e', '#334155'),
  },

  // ======================== 清雅浅色 · AIRY LIGHT (14: 6 Static + 8 Animated) ========================
  {
    id: 'preset-cloud-sea',
    title: '云海孤峰',
    subtitle: '澄蓝晴空与无垠云海',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-cloud-sea.webp',
    op: [0.94, 0.2],
    swatch: ['#f7f9fc', '#255c8a', '#93bce0'],
    seeds: lightPalette('#f7f9fc', '#eff3f8', '#17202c', '#255c8a', '#1e4e78'),
  },
  {
    id: 'preset-forest-dawn',
    title: '晨雾林间',
    subtitle: '淡雾林影与柔和晨光',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-forest-dawn.webp',
    op: [0.9, 0.18],
    swatch: ['#f7f8f7', '#365448', '#a9beb5'],
    seeds: lightPalette('#f7f8f7', '#eef1ef', '#1b2420', '#365448', '#28453a'),
  },
  {
    id: 'preset-sakura-sky',
    title: '樱落浅空',
    subtitle: '柔光枝头淡樱与春空',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-sakura-sky.webp',
    op: [0.92, 0.18],
    swatch: ['#fbf8f9', '#8e3d64', '#d9b8d4'],
    seeds: lightPalette('#fbf8f9', '#f5eff2', '#251d23', '#8e3d64', '#782f53'),
  },
  {
    id: 'preset-golden-dunes',
    title: '暖沙涟漪',
    subtitle: '极简暖米色沙漠风纹肌理',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-golden-dunes.webp',
    op: [0.88, 0.16],
    swatch: ['#faf6f0', '#8c5425', '#deb887'],
    seeds: lightPalette('#faf6f0', '#f3ece1', '#261e17', '#8c5425', '#734219'),
  },
  {
    id: 'preset-glass-geometry',
    title: '几何晴空',
    subtitle: '现代极简白石与湛蓝玻璃穹顶',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-glass-geometry.webp',
    op: [0.9, 0.18],
    swatch: ['#f5f8fc', '#1d4ed8', '#93c5fd'],
    seeds: lightPalette('#f5f8fc', '#ecf1f9', '#172033', '#1e4fd6', '#1e40af'),
  },
  {
    id: 'preset-sky-seagull',
    title: '晴云飞鸥',
    subtitle: '澄澈蓝白晴空与自由飞鸟',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-sky-seagull.webp',
    op: [0.92, 0.18],
    swatch: ['#f6f9fd', '#1e568c', '#bae6fd'],
    seeds: lightPalette('#f6f9fd', '#edf3fa', '#162130', '#1e568c', '#184775'),
  },
  {
    id: 'preset-turquoise-beach',
    title: '碧海晴沙',
    subtitle: '清新海岛薄荷蓝与白浪水岸',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-turquoise-beach.webp',
    op: [0.92, 0.18],
    swatch: ['#f4fbfb', '#0f766e', '#5eead4'],
    seeds: lightPalette('#f4fbfb', '#e9f5f5', '#152626', '#0f766e', '#115e59'),
  },
  {
    id: 'preset-pastel-clouds',
    title: '柔粉晴云',
    subtitle: '奶油粉蓝天空与轻盈云朵',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-pastel-clouds.webp',
    op: [0.92, 0.18],
    swatch: ['#faf7fb', '#6d4c94', '#fbcfe8'],
    seeds: lightPalette('#faf7fb', '#f2edf6', '#221c2b', '#6d4c94', '#583b7a'),
  },
  {
    id: 'preset-white-winter',
    title: '纯白雪境',
    subtitle: '静谧冬日纯白雾凇与浅灰山林',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-white-winter.webp',
    op: [0.92, 0.18],
    swatch: ['#f8f9fb', '#3b526b', '#cbd5e1'],
    seeds: lightPalette('#f8f9fb', '#eff2f6', '#1a222c', '#3b526b', '#2d4157'),
  },
  {
    id: 'preset-meadow-flowers',
    title: '春野花影',
    subtitle: '明媚春日浅草与自然清风',
    mode: 'light',
    category: 'light',
    animated: false,
    src: 'assets/preset-meadow-flowers.webp',
    op: [0.9, 0.18],
    swatch: ['#f8faf6', '#3f6212', '#bef264'],
    seeds: lightPalette('#f8faf6', '#eff4eb', '#1c2417', '#3f6212', '#365314'),
  },
  {
    id: 'preset-anim-coral-mesh',
    title: '珊瑚流彩',
    subtitle: '莫兰迪蜜桃珊瑚与暖杏弥散',
    mode: 'light',
    category: 'light',
    animated: true,
    src: 'assets/preset-anim-coral-mesh.svg',
    op: [0.96, 0.28],
    swatch: ['#fcf8f6', '#b84357', '#fdba74'],
    seeds: lightPalette('#fcf8f6', '#f6efec', '#261c1d', '#b84357', '#993346'),
  },
  {
    id: 'preset-anim-mint-lagoon',
    title: '薄荷海风',
    subtitle: '清透薄荷绿与冰川蓝呼吸流光',
    mode: 'light',
    category: 'light',
    animated: true,
    src: 'assets/preset-anim-mint-lagoon.svg',
    op: [0.96, 0.28],
    swatch: ['#f4faf8', '#0d7369', '#7dd3fc'],
    seeds: lightPalette('#f4faf8', '#eaf4f1', '#152524', '#0d7369', '#0f5c54'),
  },
  {
    id: 'preset-anim-amber-silk',
    title: '晨曦金纱',
    subtitle: '香槟金与淡玫瑰丝绸光影',
    mode: 'light',
    category: 'light',
    animated: true,
    src: 'assets/preset-anim-amber-silk.svg',
    op: [0.96, 0.28],
    swatch: ['#faf7f2', '#825027', '#e9c89b'],
    seeds: lightPalette('#faf7f2', '#f3eee6', '#241e19', '#825027', '#6e411d'),
  },
  {
    id: 'preset-anim-nordic-dawn',
    title: '破晓微曦',
    subtitle: '北欧淡蓝与蜜桃晨光渐染',
    mode: 'light',
    category: 'light',
    animated: true,
    src: 'assets/preset-anim-nordic-dawn.svg',
    op: [0.96, 0.28],
    swatch: ['#f9f7f4', '#8c4f2b', '#dce7f5'],
    seeds: lightPalette('#f9f7f4', '#f1eee8', '#211f26', '#8c4f2b', '#753f1f'),
  },
  {
    id: 'preset-anim-sakura-breeze',
    title: '落樱微风',
    subtitle: '淡粉樱色柔焦光斑浮动',
    mode: 'light',
    category: 'light',
    animated: true,
    src: 'assets/preset-anim-sakura-breeze.svg',
    op: [0.96, 0.28],
    swatch: ['#fcf7f8', '#9d3462', '#f9a8d4'],
    seeds: lightPalette('#fcf7f8', '#f6eef0', '#261c21', '#9d3462', '#852850'),
  },
  {
    id: 'preset-anim-arctic-prism',
    title: '冰晶折光',
    subtitle: '纯净冰川白与天青斜射光束',
    mode: 'light',
    category: 'light',
    animated: true,
    src: 'assets/preset-anim-arctic-prism.svg',
    op: [0.96, 0.28],
    swatch: ['#f6fafd', '#1d5b86', '#7dd3fc'],
    seeds: lightPalette('#f6fafd', '#ecf4fa', '#15222e', '#1d5b86', '#164b70'),
  },
  {
    id: 'preset-anim-lavender-cloud',
    title: '暮紫云舒',
    subtitle: '淡薰衣草紫与晴空蓝丝绒渐变',
    mode: 'light',
    category: 'light',
    animated: true,
    src: 'assets/preset-anim-lavender-cloud.svg',
    op: [0.96, 0.28],
    swatch: ['#f8f7fc', '#5b3fa8', '#c4b5fd'],
    seeds: lightPalette('#f8f7fc', '#f0eef9', '#1e1b2e', '#5b3fa8', '#4c3294'),
  },
];

export const CURATED_PRESETS: CuratedPreset[] = DEFS.map((d) => ({
  id: d.id,
  title: d.title,
  subtitle: d.subtitle,
  mode: d.mode,
  category: d.category,
  tag: d.animated ? '动态' : '静态',
  animated: d.animated,
  src: d.src,
  recommendedOpacity: { home: d.op[0], chat: d.op[1] },
  swatch: d.swatch,
  seeds: d.seeds,
  syntax: d.mode === 'dark' ? { ...DARK_SYNTAX_BASE } : { ...LIGHT_SYNTAX_BASE },
}));

export function buildThemeFromPreset(
  preset: CuratedPreset,
  label = DEFAULT_THEME_LABEL,
  overrideMode?: ThemeMode,
): AntigravityTheme {
  const targetMode = overrideMode || preset.mode;
  return {
    id: targetMode === 'dark' ? 'wallpaper-dark' : 'wallpaper-light',
    label,
    mode: targetMode,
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
