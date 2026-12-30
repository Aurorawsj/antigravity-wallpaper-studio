import type { ThemeSeeds, ThemeSyntax } from './presets';
import { DARK_SYNTAX_BASE, LIGHT_SYNTAX_BASE } from './presets';

export type SyntaxPresetKey = 'default' | 'nord' | 'tokyo' | 'rose' | 'solar';
export type MoodTintKey = 'natural' | 'moon' | 'amber' | 'pine' | 'sakura' | 'oled';

export interface SceneSlot {
  id: string;
  name: string;
  presetId?: string;
  src?: string;
  homeOp: number;
  chatOp: number;
  sbVeil: number;
  sbBlur: number;
  sbAlpha: number;
  cardAlpha: number;
  colVeil: boolean;
  tint?: MoodTintKey;
}

export const SYNTAX_PRESETS: Array<{ key: SyntaxPresetKey; label: string; dark: ThemeSyntax; light: ThemeSyntax }> = [
  { key: 'default', label: '流光默认', dark: DARK_SYNTAX_BASE, light: LIGHT_SYNTAX_BASE },
  {
    key: 'nord',
    label: '极北冰蓝',
    dark: {
      comment: '#6c7a96', punctuation: '#81a1c1', property: '#88c0d0', deleted: '#bf616a', inserted: '#a3be8c',
      tag: '#81a1c1', constant: '#ebcb8b', number: '#b48ead', string: '#a3be8c', attrName: '#8fbcbb',
      builtin: '#88c0d0', operator: '#81a1c1', variable: '#d8dee9', attrValue: '#a3be8c', keyword: '#81a1c1',
      function: '#88c0d0', className: '#8fbcbb', regex: '#ebcb8b',
    },
    light: {
      comment: '#7b88a1', punctuation: '#4c566a', property: '#3b6ea5', deleted: '#b43c49', inserted: '#4f7a39',
      tag: '#3b6ea5', constant: '#9a6b16', number: '#7c4d8b', string: '#437336', attrName: '#2e7270',
      builtin: '#2b6cb0', operator: '#4c566a', variable: '#2e3440', attrValue: '#437336', keyword: '#355c96',
      function: '#285e8e', className: '#2e7270', regex: '#9a6b16',
    },
  },
  {
    key: 'tokyo',
    label: '东京夜色',
    dark: {
      comment: '#636da6', punctuation: '#89ddff', property: '#73daca', deleted: '#f7768e', inserted: '#9ece6a',
      tag: '#f7768e', constant: '#ff9e64', number: '#ff9e64', string: '#9ece6a', attrName: '#bb9af7',
      builtin: '#2ac3de', operator: '#89ddff', variable: '#c0caf5', attrValue: '#9ece6a', keyword: '#bb9af7',
      function: '#7aa2f7', className: '#e0af68', regex: '#b4f9f8',
    },
    light: {
      comment: '#787c99', punctuation: '#34548a', property: '#166775', deleted: '#8c4351', inserted: '#385f0d',
      tag: '#8c4351', constant: '#965027', number: '#965027', string: '#385f0d', attrName: '#5a4a78',
      builtin: '#0f4b6e', operator: '#34548a', variable: '#343b58', attrValue: '#385f0d', keyword: '#5a4a78',
      function: '#2959aa', className: '#8f5e15', regex: '#166775',
    },
  },
  {
    key: 'rose',
    label: '松烟玫瑰',
    dark: {
      comment: '#7c768e', punctuation: '#908caa', property: '#9ccfd8', deleted: '#eb6f92', inserted: '#9ccfd8',
      tag: '#eb6f92', constant: '#f6c177', number: '#ea9a97', string: '#f6c177', attrName: '#c4a7e7',
      builtin: '#ebbcba', operator: '#908caa', variable: '#e0def4', attrValue: '#f6c177', keyword: '#3e8fb0',
      function: '#ebbcba', className: '#9ccfd8', regex: '#f6c177',
    },
    light: {
      comment: '#797593', punctuation: '#575279', property: '#286983', deleted: '#b4637a', inserted: '#286983',
      tag: '#b4637a', constant: '#aa6618', number: '#b4637a', string: '#9c5f14', attrName: '#79529c',
      builtin: '#a64d59', operator: '#575279', variable: '#464261', attrValue: '#9c5f14', keyword: '#286983',
      function: '#a64d59', className: '#286983', regex: '#aa6618',
    },
  },
  {
    key: 'solar',
    label: '暖阳羊皮',
    dark: {
      comment: '#75888f', punctuation: '#93a1a1', property: '#6c9ef8', deleted: '#dc322f', inserted: '#859900',
      tag: '#268bd2', constant: '#cb4b16', number: '#d33682', string: '#2aa198', attrName: '#b58900',
      builtin: '#268bd2', operator: '#93a1a1', variable: '#eee8d5', attrValue: '#2aa198', keyword: '#859900',
      function: '#268bd2', className: '#b58900', regex: '#cb4b16',
    },
    light: {
      comment: '#6c7c80', punctuation: '#586e75', property: '#1d6fa5', deleted: '#c02927', inserted: '#5f7000',
      tag: '#1d6fa5', constant: '#a83c10', number: '#a82563', string: '#18776f', attrName: '#8a6800',
      builtin: '#1d6fa5', operator: '#586e75', variable: '#073642', attrValue: '#18776f', keyword: '#5f7000',
      function: '#1d6fa5', className: '#8a6800', regex: '#a83c10',
    },
  },
];

export const MOOD_TINTS: Array<{
  key: MoodTintKey;
  label: string;
  dot: string;
  dark?: { bg: string; side: string; card: string; fg: string; primary: string; pFg: string; code: string };
  light?: { bg: string; side: string; card: string; fg: string; primary: string; pFg: string; code: string };
}> = [
  { key: 'natural', label: '原色随图', dot: 'conic-gradient(#7dd3fc,#6ee7b7,#fcd34d,#f9a8d4,#7dd3fc)' },
  {
    key: 'moon', label: '清冷月光', dot: '#7cb7ff',
    dark: { bg: '#090f18', side: '#070c14', card: '#111b2a', fg: '#edf3fc', primary: '#7cb7ff', pFg: '#08101c', code: '#9be2f5' },
    light: { bg: '#f4f7fb', side: '#eaeff7', card: '#ffffff', fg: '#152030', primary: '#255a96', pFg: '#ffffff', code: '#1c5388' },
  },
  {
    key: 'pine', label: '森系松烟', dot: '#68c9b0',
    dark: { bg: '#081211', side: '#060d0d', card: '#10201f', fg: '#ebf5f2', primary: '#68c9b0', pFg: '#071412', code: '#a4e5c8' },
    light: { bg: '#f2f6f4', side: '#e7efeb', card: '#ffffff', fg: '#162420', primary: '#246657', pFg: '#ffffff', code: '#1e5c4e' },
  },
  {
    key: 'amber', label: '暖茶琥珀', dot: '#e8b06a',
    dark: { bg: '#130f0c', side: '#0e0b08', card: '#201914', fg: '#f6efe8', primary: '#e8b06a', pFg: '#171007', code: '#f4cb8e' },
    light: { bg: '#faf6f0', side: '#f2ebe0', card: '#ffffff', fg: '#261e16', primary: '#8a5422', pFg: '#ffffff', code: '#784416' },
  },
  {
    key: 'sakura', label: '樱粉微醺', dot: '#eca6bc',
    dark: { bg: '#140d13', side: '#0f090e', card: '#221620', fg: '#f7eef3', primary: '#eca6bc', pFg: '#1a0c12', code: '#f5c4d4' },
    light: { bg: '#fcf6f8', side: '#f5ecef', card: '#ffffff', fg: '#281b22', primary: '#963b5d', pFg: '#ffffff', code: '#802d4c' },
  },
  {
    key: 'oled', label: 'OLED 纯黑', dot: '#111111',
    dark: { bg: '#000000', side: '#000000', card: '#0d0f13', fg: '#f2f4f8', primary: '#9de0cc', pFg: '#060c0a', code: '#8ed7f2' },
    light: { bg: '#ffffff', side: '#f7f8fa', card: '#ffffff', fg: '#111418', primary: '#186256', pFg: '#ffffff', code: '#13554a' },
  },
];

export function applyMoodTintToSeeds(prev: ThemeSeeds, key: MoodTintKey, isLight: boolean): ThemeSeeds | null {
  const def = MOOD_TINTS.find((t) => t.key === key);
  if (!def || key === 'natural') return null;
  const src = isLight ? def.light! : def.dark!;
  return {
    ...prev,
    background: src.bg,
    foreground: src.fg,
    primary: src.primary,
    primaryForeground: src.pFg,
    codeForeground: src.code,
    sidebar: src.side,
    sidebarStrong: src.side,
    card: src.card,
    cardStrong: src.card,
    link: src.primary,
    homeGlow: `${src.primary}22`,
    cardBorder: `${src.primary}28`,
    cardBorderStrong: `${src.primary}42`,
  };
}

export function buildReadingVeilSvg(bgHex: string, isDark: boolean): string {
  const clean = /^#[0-9a-fA-F]{6}/.test(bgHex) ? bgHex.slice(0, 7) : isDark ? '#0b0e14' : '#f7f8fa';
  const midOp = isDark ? '0.74' : '0.8';
  const edgeOp = isDark ? '0.46' : '0.52';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="none"><defs><linearGradient id="veil" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="${clean}" stop-opacity="0"/><stop offset="11%" stop-color="${clean}" stop-opacity="${edgeOp}"/><stop offset="24%" stop-color="${clean}" stop-opacity="${midOp}"/><stop offset="76%" stop-color="${clean}" stop-opacity="${midOp}"/><stop offset="89%" stop-color="${clean}" stop-opacity="${edgeOp}"/><stop offset="100%" stop-color="${clean}" stop-opacity="0"/></linearGradient></defs><rect width="800" height="1000" fill="url(#veil)"/></svg>`;
}

export const DEFAULT_SCENE_SLOTS: SceneSlot[] = [
  { id: 'slot-night', name: '深夜编码', presetId: 'preset-starry-coast', homeOp: 0.94, chatOp: 0.24, sbVeil: 24, sbBlur: 14, sbAlpha: 0.42, cardAlpha: 0.76, colVeil: true, tint: 'moon' },
  { id: 'slot-tea', name: '清雅阅读', presetId: 'preset-anim-qinglv-ink', homeOp: 0.94, chatOp: 0.26, sbVeil: 24, sbBlur: 14, sbAlpha: 0.48, cardAlpha: 0.82, colVeil: true, tint: 'pine' },
  { id: 'slot-oled', name: '极夜纯粹', presetId: 'preset-live-orbit', homeOp: 0.9, chatOp: 0.14, sbVeil: 16, sbBlur: 18, sbAlpha: 0.78, cardAlpha: 0.88, colVeil: false, tint: 'oled' },
  { id: 'slot-zen', name: '江南夜雨', presetId: 'preset-anim-porcelain-mist', homeOp: 0.96, chatOp: 0.28, sbVeil: 28, sbBlur: 12, sbAlpha: 0.36, cardAlpha: 0.72, colVeil: true, tint: 'amber' },
];
