export type GenStyle = 'aurora' | 'mesh' | 'horizon' | 'prism' | 'cosmos';
export type GenMotion = 'still' | 'calm' | 'flow';

export interface GenConfig {
  style: GenStyle;
  title: string;
  mode: 'dark' | 'light';
  bg: string;
  c1: string;
  c2: string;
  motion: GenMotion;
  softness: number; // 0.3 .. 1.0
  seed: number;
}

export interface GenRecipe {
  name: string;
  mode: 'dark' | 'light';
  style: GenStyle;
  bg: string;
  c1: string;
  c2: string;
}

export const GEN_STYLES: Array<{ key: GenStyle; label: string }> = [
  { key: 'aurora', label: '流体极光' },
  { key: 'mesh', label: '弥散光球' },
  { key: 'horizon', label: '水墨山岚' },
  { key: 'prism', label: '建筑折光' },
  { key: 'cosmos', label: '深空星轨' },
];

export const GEN_RECIPES: GenRecipe[] = [
  { name: '冰岛极夜', mode: 'dark', style: 'aurora', bg: '#07111a', c1: '#42d8b8', c2: '#5d8bff' },
  { name: '落日琥珀', mode: 'dark', style: 'mesh', bg: '#160b10', c1: '#f08b53', c2: '#b3466c' },
  { name: '松烟水墨', mode: 'dark', style: 'horizon', bg: '#0c1317', c1: '#699e9b', c2: '#d5b982' },
  { name: '勃艮第丝绒', mode: 'dark', style: 'prism', bg: '#140910', c1: '#c84b6e', c2: '#e2a46f' },
  { name: '敦煌金砂', mode: 'dark', style: 'cosmos', bg: '#120e17', c1: '#e6b868', c2: '#5e96a6' },
  { name: '宋瓷青绿', mode: 'light', style: 'horizon', bg: '#f1f5f2', c1: '#3c7a74', c2: '#89b4a8' },
  { name: '京都绯樱', mode: 'light', style: 'mesh', bg: '#fcf6f5', c1: '#e298aa', c2: '#f2c4a2' },
  { name: '莫兰迪雾蓝', mode: 'light', style: 'aurora', bg: '#f2f5f8', c1: '#6a96b8', c2: '#9cb2c9' },
  { name: '雪霁初晴', mode: 'light', style: 'prism', bg: '#f7f8fa', c1: '#789bb8', c2: '#c5b49b' },
  { name: '薄荷晨曦', mode: 'light', style: 'mesh', bg: '#f3f8f6', c1: '#6bc4ad', c2: '#88b6e0' },
];

function mulberry32(a: number) {
  let t = a >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function escXml(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function buildCustomSvg(cfg: GenConfig): string {
  const rand = mulberry32((cfg.seed || 42) * 2654435761);
  const dark = cfg.mode === 'dark';
  const durMul = cfg.motion === 'still' ? 0 : cfg.motion === 'calm' ? 1.35 : 0.72;
  const blurBase = Math.round(42 + cfg.softness * 58);
  const animCss = durMul > 0
    ? `@keyframes driftA{0%,100%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(42px,-26px,0) scale(1.06)}}
@keyframes driftB{0%,100%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(-38px,24px,0) scale(1.05)}}
@keyframes driftC{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(28px,14px,0)}}
@keyframes spinSlow{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes pulseSoft{0%,100%{opacity:.22}50%{opacity:.82}}
.a1{animation:driftA ${(24 * durMul).toFixed(1)}s ease-in-out infinite}
.a2{animation:driftB ${(31 * durMul).toFixed(1)}s ease-in-out infinite}
.a3{animation:driftC ${(38 * durMul).toFixed(1)}s ease-in-out infinite}
.rot{transform-origin:1040px 390px;animation:spinSlow ${(160 * durMul).toFixed(1)}s linear infinite}
.tw{animation:pulseSoft ${(5.5 * durMul).toFixed(1)}s ease-in-out infinite}
@media(prefers-reduced-motion:reduce){.a1,.a2,.a3,.rot,.tw{animation:none!important}}`
    : '';

  const defs: string[] = [
    `<linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0%" stop-color="${cfg.bg}"/><stop offset="100%" stop-color="${dark ? '#05080f' : '#ffffff'}" stop-opacity="${dark ? '.85' : '.45'}"/></linearGradient>`,
    `<radialGradient id="g1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${cfg.c1}" stop-opacity="${dark ? '.78' : '.56'}"/><stop offset="55%" stop-color="${cfg.c1}" stop-opacity="${dark ? '.24' : '.16'}"/><stop offset="100%" stop-color="${cfg.c1}" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="g2" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${cfg.c2}" stop-opacity="${dark ? '.72' : '.52'}"/><stop offset="55%" stop-color="${cfg.c2}" stop-opacity="${dark ? '.2' : '.14'}"/><stop offset="100%" stop-color="${cfg.c2}" stop-opacity="0"/></radialGradient>`,
    `<filter id="soft" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="${blurBase}"/></filter>`,
    `<filter id="mist" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${Math.round(18 + cfg.softness * 26)}"/></filter>`,
  ];

  let body = `<rect width="1600" height="900" fill="${cfg.bg}"/><rect width="1600" height="900" fill="url(#bg)"/>`;

  if (cfg.style === 'mesh') {
    const x1 = Math.round(320 + rand() * 340), y1 = Math.round(180 + rand() * 240);
    const x2 = Math.round(920 + rand() * 380), y2 = Math.round(220 + rand() * 300);
    const x3 = Math.round(620 + rand() * 420), y3 = Math.round(520 + rand() * 220);
    body += `<g filter="url(#soft)">
      <ellipse class="a1" cx="${x1}" cy="${y1}" rx="560" ry="420" fill="url(#g1)"/>
      <ellipse class="a2" cx="${x2}" cy="${y2}" rx="590" ry="450" fill="url(#g2)"/>
      <ellipse class="a3" cx="${x3}" cy="${y3}" rx="500" ry="340" fill="url(#g1)" opacity=".55"/>
    </g>`;
  } else if (cfg.style === 'aurora') {
    defs.push(
      `<linearGradient id="ribbon1" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0%" stop-color="${cfg.c1}" stop-opacity="0"/><stop offset="28%" stop-color="${cfg.c1}" stop-opacity="${dark ? '.78' : '.52'}"/><stop offset="68%" stop-color="${cfg.c2}" stop-opacity="${dark ? '.64' : '.42'}"/><stop offset="100%" stop-color="${cfg.c2}" stop-opacity="0"/></linearGradient>`,
      `<linearGradient id="ribbon2" x1="1" y1="0" x2="0" y2="0.6"><stop offset="0%" stop-color="${cfg.c2}" stop-opacity="0"/><stop offset="40%" stop-color="${cfg.c2}" stop-opacity="${dark ? '.65' : '.42'}"/><stop offset="76%" stop-color="${cfg.c1}" stop-opacity="${dark ? '.5' : '.34'}"/><stop offset="100%" stop-color="${cfg.c1}" stop-opacity="0"/></linearGradient>`,
    );
    const yBase = Math.round(230 + rand() * 140);
    body += `<g filter="url(#soft)" opacity=".92">
      <path class="a1" d="M-120 ${yBase + 160} C 260 ${yBase - 140}, 660 ${yBase + 220}, 1120 ${yBase - 90} C 1340 ${yBase - 190}, 1520 ${yBase + 50}, 1740 ${yBase - 40} L 1740 ${yBase + 260} C 1380 ${yBase + 380}, 840 ${yBase + 120}, 360 ${yBase + 360} L -120 ${yBase + 310} Z" fill="url(#ribbon1)"/>
      <path class="a2" d="M-140 ${yBase + 290} C 310 ${yBase + 70}, 740 ${yBase + 360}, 1220 ${yBase + 80} C 1450 ${yBase - 40}, 1620 ${yBase + 140}, 1760 ${yBase + 90} L 1760 ${yBase + 430} L -140 ${yBase + 460} Z" fill="url(#ribbon2)"/>
    </g>`;
    if (dark) {
      let stars = '';
      for (let i = 0; i < 90; i++) {
        const sx = (rand() * 1600).toFixed(1), sy = (rand() * 540).toFixed(1), sr = (0.5 + rand() * 1.3).toFixed(2);
        stars += `<circle${i % 7 === 0 ? ' class="tw"' : ''} cx="${sx}" cy="${sy}" r="${sr}" fill="#ffffff" opacity="${(0.18 + rand() * 0.55).toFixed(2)}"/>`;
      }
      body += `<g>${stars}</g>`;
    }
  } else if (cfg.style === 'horizon') {
    const sunX = Math.round(920 + rand() * 320), sunY = Math.round(210 + rand() * 120);
    body += `<circle cx="${sunX}" cy="${sunY}" r="290" fill="url(#g2)" filter="url(#mist)" opacity=".8"/>`;
    body += `<circle cx="${sunX}" cy="${sunY}" r="68" fill="${dark ? '#f6ecd4' : cfg.c2}" opacity="${dark ? '.88' : '.42'}"/>`;
    const layers = 5;
    for (let k = 0; k < layers; k++) {
      let pts = '';
      const base = 440 + k * 78;
      const amp = 74 - k * 8;
      const phase = rand() * 6 + k * 1.9;
      for (let i = 0; i <= 36; i++) {
        const x = -80 + i * 50;
        const y = base + Math.sin(i * 0.34 + phase) * amp + Math.cos(i * 0.78 + k) * (amp * 0.38);
        pts += `L${x} ${Math.round(y)} `;
      }
      const cls = k % 2 === 0 ? 'a3' : 'a2';
      const fill = k % 2 === 0 ? cfg.c1 : (dark ? '#070e14' : cfg.c2);
      const op = (dark ? 0.16 + k * 0.14 : 0.1 + k * 0.11).toFixed(2);
      body += `<path class="${cls}" d="M-80 960 ${pts} L1720 960 Z" fill="${fill}" opacity="${op}"/>`;
      if (k === 1 || k === 3) {
        body += `<ellipse class="a1" cx="${Math.round(420 + k * 210)}" cy="${base + 24}" rx="680" ry="74" fill="${dark ? cfg.c2 : '#ffffff'}" filter="url(#mist)" opacity="${dark ? '.14' : '.46'}"/>`;
      }
    }
  } else if (cfg.style === 'prism') {
    defs.push(
      `<linearGradient id="beamA" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${cfg.c1}" stop-opacity="${dark ? '.55' : '.38'}"/><stop offset="100%" stop-color="${cfg.c1}" stop-opacity="0"/></linearGradient>`,
      `<linearGradient id="beamB" x1="1" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${cfg.c2}" stop-opacity="${dark ? '.52' : '.34'}"/><stop offset="100%" stop-color="${cfg.c2}" stop-opacity="0"/></linearGradient>`,
    );
    body += `<g filter="url(#mist)">
      <polygon class="a1" points="160,-80 720,-80 1240,980 560,980" fill="url(#beamA)"/>
      <polygon class="a2" points="860,-80 1440,-80 1020,980 340,980" fill="url(#beamB)"/>
    </g>
    <g opacity="${dark ? '.18' : '.16'}" stroke="${dark ? '#ffffff' : cfg.c1}" stroke-width="1.2" fill="none">
      <line x1="360" y1="-20" x2="920" y2="920"/>
      <line x1="1120" y1="-20" x2="640" y2="920"/>
      <circle cx="820" cy="430" r="240"/>
    </g>`;
  } else {
    // cosmos
    body += `<g filter="url(#soft)"><ellipse class="a1" cx="1040" cy="390" rx="520" ry="380" fill="url(#g1)"/><ellipse class="a2" cx="460" cy="560" rx="440" ry="320" fill="url(#g2)"/></g>`;
    let arcs = '';
    for (let i = 0; i < 16; i++) {
      const r = 110 + i * 52;
      const dash = Math.round(90 + rand() * 240);
      const gap = Math.round(140 + rand() * 340);
      arcs += `<circle cx="1040" cy="390" r="${r}" fill="none" stroke="${i % 3 === 0 ? cfg.c2 : cfg.c1}" stroke-width="${(0.8 + rand() * 1.4).toFixed(2)}" stroke-dasharray="${dash} ${gap}" opacity="${(0.14 + rand() * 0.34).toFixed(2)}"/>`;
    }
    body += `<g class="rot">${arcs}</g>`;
    let stars = '';
    for (let i = 0; i < 120; i++) {
      const sx = (rand() * 1600).toFixed(1), sy = (rand() * 900).toFixed(1), sr = (0.5 + rand() * 1.5).toFixed(2);
      stars += `<circle${i % 6 === 0 ? ' class="tw"' : ''} cx="${sx}" cy="${sy}" r="${sr}" fill="${dark ? '#ffffff' : cfg.c1}" opacity="${(0.2 + rand() * 0.65).toFixed(2)}"/>`;
    }
    body += `<g>${stars}</g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><title>${escXml(cfg.title || '定制氛围')}</title><defs>${defs.join('')}</defs><style>${animCss}</style>${body}</svg>`;
}
