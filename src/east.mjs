import fs from 'node:fs';

// Song-dynasty mineral pigment & misty ink-wash aesthetic for the 8 Eastern animated SVGs.
const subjects = [
  { id: 'sage-breeze', name: '竹海萤光', kind: 'bamboo', skyTop: '#081b1d', skyBot: '#193b39', deep: '#061314', mid: '#143331', accent: '#c9e896', glow: '#e9f7be', moonX: 1120, moonY: 245, moonR: 76 },
  { id: 'qinglv-ink', name: '漓江帆影', kind: 'river', skyTop: '#dfeae5', skyBot: '#f5f1e6', deep: '#1e4247', mid: '#3a6e6c', accent: '#c48358', glow: '#fff4dc', moonX: 1140, moonY: 230, moonR: 72 },
  { id: 'dunhuang-sand', name: '大漠飞天', kind: 'desert', skyTop: '#26131e', skyBot: '#7d443e', deep: '#1c0f15', mid: '#592c2d', accent: '#e5b86e', glow: '#f8dca3', moonX: 1040, moonY: 260, moonR: 118 },
  { id: 'ink-wash', name: '樱映朱塔', kind: 'pagoda', skyTop: '#221728', skyBot: '#613c52', deep: '#17101c', mid: '#3d2538', accent: '#f1b7c3', glow: '#fae0e6', moonX: 740, moonY: 250, moonR: 122 },
  { id: 'porcelain-mist', name: '江南灯市', kind: 'lantern', skyTop: '#0c162b', skyBot: '#29324b', deep: '#09101f', mid: '#1d2942', accent: '#f2b866', glow: '#ffe1a8', moonX: 520, moonY: 240, moonR: 80 },
  { id: 'zen-ripples', name: '锦鲤荷塘', kind: 'pond', skyTop: '#092329', skyBot: '#123e42', deep: '#051519', mid: '#194f50', accent: '#e88362', glow: '#ffdcc4', moonX: 800, moonY: 260, moonR: 0 },
  { id: 'window-sunlight', name: '海上明灯', kind: 'lighthouse', skyTop: '#0d2238', skyBot: '#2d5773', deep: '#081726', mid: '#1b3e57', accent: '#f3d489', glow: '#fff0c4', moonX: 460, moonY: 240, moonR: 72 },
  { id: 'mobius-gold', name: '金阙云宫', kind: 'palace', skyTop: '#191a32', skyBot: '#5e3c47', deep: '#121022', mid: '#36273c', accent: '#ebd08a', glow: '#fcf0cb', moonX: 800, moonY: 260, moonR: 132 },
];

let random = 137;
const rnd = () => ((random = (Math.imul(random, 1664525) + 1013904223) >>> 0) / 4294967296);
const n = (x) => Number(x.toFixed(1));
const many = (num, fn) => Array.from({ length: num }, (_, i) => fn(i)).join('');
const anim = (a, b, d, delay = 0, type = 'translate') =>
  `<animateTransform attributeName="transform" type="${type}" values="${a};${b};${a}" dur="${d}s" begin="-${delay}s" repeatCount="indefinite"/>`;

for (const s of subjects) {
  const isLight = s.kind === 'river';
  const defs = `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s.skyTop}"/><stop offset="100%" stop-color="${s.skyBot}"/></linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s.skyBot}" stop-opacity=".86"/><stop offset="100%" stop-color="${s.deep}"/></linearGradient>
    <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s.mid}"/><stop offset="100%" stop-color="${s.deep}"/></linearGradient>
    <radialGradient id="halo"><stop offset="0%" stop-color="${s.glow}" stop-opacity=".82"/><stop offset="32%" stop-color="${s.accent}" stop-opacity=".26"/><stop offset="100%" stop-color="${s.accent}" stop-opacity="0"/></radialGradient>
    <radialGradient id="orb"><stop offset="0%" stop-color="#fffdf5"/><stop offset="70%" stop-color="${s.glow}"/><stop offset="100%" stop-color="${s.accent}" stop-opacity=".85"/></radialGradient>
    <radialGradient id="spark"><stop offset="0%" stop-color="#fffef6"/><stop offset="28%" stop-color="${s.accent}" stop-opacity=".72"/><stop offset="100%" stop-color="${s.accent}" stop-opacity="0"/></radialGradient>
    <filter id="fog" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="28"/></filter>
    <filter id="soft" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="9"/></filter>
    <g id="eave">
      <path d="M-96 8 Q-48 4 0 -24 Q48 4 96 8 Q46 22 0 15 Q-46 22 -96 8 Z" fill="${s.deep}"/>
      <path d="M-98 7 Q-46 20 0 12 Q46 20 98 7" fill="none" stroke="${s.accent}" stroke-width="2" opacity=".68"/>
      <rect x="-54" y="14" width="108" height="44" fill="${s.deep}" opacity=".94"/>
      <rect x="-42" y="23" width="84" height="18" rx="2" fill="${s.accent}" opacity=".22"/>
    </g>
    <g id="crane"><path d="M-20 -4 Q-7 -7 0 1 Q7 -7 20 -4 Q7 -1 0 5 Q-7 -1 -20 -4 Z" fill="${isLight ? s.deep : s.glow}" opacity="${isLight ? '.68' : '.52'}">${anim('1 1', '1 -.55', 2.8, 0, 'scale')}</path></g>
  </defs>`;

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1920" height="1080" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><title>${s.name}</title>${defs}<rect width="1600" height="900" fill="url(#sky)"/>`;

  // Subtle celestial halo & moon/sun
  if (s.moonR > 0) {
    svg += `<circle cx="${s.moonX}" cy="${s.moonY}" r="${s.moonR * 3.4}" fill="url(#halo)" opacity=".65"/>`;
    svg += `<circle cx="${s.moonX}" cy="${s.moonY}" r="${s.moonR}" fill="url(#orb)" opacity="${isLight ? '.78' : '.92'}"/>`;
  }

  // Drifting atmospheric ink clouds
  svg += `<g filter="url(#fog)" opacity="${isLight ? '.52' : '.22'}">` +
    many(6, (i) => `<ellipse cx="${Math.round(140 + i * 280)}" cy="${Math.round(140 + (i % 3) * 110)}" rx="${260 + i * 25}" ry="${42 + (i % 2) * 20}" fill="${isLight ? '#ffffff' : s.glow}">${anim('-48 0', '52 0', 44 + i * 8, i * 6)}</ellipse>`) +
    '</g>';

  // Layered misty mountains (except koi pond)
  if (s.kind !== 'pond') {
    for (let k = 0; k < 5; k++) {
      const base = 465 + k * 66;
      const pts = many(64, (i) => {
        const x = i * 30 - 140;
        const a = i * 0.24 + k * 2.1 + s.moonX * 0.005;
        let y = base + Math.sin(a * 0.85) * (76 - k * 8) + Math.cos(a * 1.9) * 26;
        if (s.kind === 'river') y = base - Math.pow(Math.abs(Math.sin(a * 0.65)), 5) * 165 + Math.sin(a * 1.1) * 32;
        if (s.kind === 'desert') y = base + Math.sin(a * 0.48) * 78 + Math.cos(a * 0.9) * 22;
        return `L${x} ${Math.round(y)}`;
      });
      const fill = s.kind === 'desert' ? ['#915344', '#743b36', '#56292a', '#381a1f', '#1d0e14'][k] : 'url(#hill)';
      const op = s.kind === 'desert' ? n(0.42 + k * 0.14) : n(0.16 + k * 0.15);
      svg += `<path d="M-140 940 ${pts} V940 Z" fill="${fill}" opacity="${op}">${anim('-26 0', '28 0', 76 - k * 8, k * 5)}</path>`;
      if (k === 1 || k === 3) {
        svg += `<ellipse cx="${780 + (k === 1 ? -180 : 160)}" cy="${base + 18}" rx="860" ry="64" fill="${isLight ? '#f7f5ef' : s.skyBot}" filter="url(#fog)" opacity="${isLight ? '.62' : '.34'}"/>`;
      }
    }
    // Distant cranes
    svg += `<g>${anim('-160 22', '560 -34', 68, 12)}` +
      many(6, (i) => `<use xlink:href="#crane" x="${260 + i * 54}" y="${175 + Math.abs(i - 2.5) * 18}" transform="scale(${n(0.55 + (i % 3) * 0.12)})"/>`) +
      '</g>';
  }

  // Water reflection band for river, lantern, lighthouse
  if (['river', 'lantern', 'lighthouse'].includes(s.kind)) {
    svg += '<rect x="0" y="575" width="1600" height="325" fill="url(#water)"/>';
    svg += `<ellipse cx="${s.moonX}" cy="640" rx="190" ry="95" fill="url(#halo)" filter="url(#fog)" opacity=".45"/>`;
    svg += many(44, (i) => {
      const rx = i % 2 === 0 ? s.moonX + (rnd() - 0.5) * 260 : rnd() * 1520;
      const ry = 592 + rnd() * 290;
      const w = 24 + rnd() * 110;
      return `<line x1="${n(rx)}" y1="${n(ry)}" x2="${n(rx + w)}" y2="${n(ry)}" stroke="${i % 3 === 0 ? s.deep : s.glow}" stroke-width="${n(1 + rnd() * 1.8)}" opacity="${n(0.14 + rnd() * 0.34)}">${anim('-16 0', '16 0', 8 + Math.round(rnd() * 8), i)}</line>`;
    });
  }

  // Subject focal artworks
  if (s.kind === 'bamboo') {
    svg += many(14, (i) => {
      const x = Math.round(60 + i * 116 + (rnd() - 0.5) * 55);
      const sc = n(0.55 + rnd() * 0.72);
      const op = n(0.28 + (i % 5) * 0.13);
      return `<g transform="translate(${x} 920) rotate(${n((rnd() - 0.5) * 14)}) scale(${sc})" opacity="${op}"><g>${anim('-0.8', '0.9', 9 + Math.round(rnd() * 6), i, 'rotate')}` +
        many(8, (k) => `<rect x="-9" y="${-(k * 138 + 134)}" width="18" height="130" rx="4" fill="${s.deep}"/><line x1="-5" y1="${-(k * 138 + 122)}" x2="-5" y2="${-(k * 138 + 14)}" stroke="${s.accent}" stroke-width="2" opacity=".24"/>`) +
        many(4, (k) => `<g transform="translate(0 ${-(190 + k * 210)}) scale(${k % 2 ? -1 : 1} 1)"><path d="M0 0 Q58 -52 162 -64" fill="none" stroke="${s.deep}" stroke-width="3"/>` +
          many(5, (h) => `<path transform="translate(${28 + h * 26} ${-12 - h * 10}) rotate(${-26 + h * 14})" d="M0 0 Q42 -16 84 3 Q42 -4 0 0 Z" fill="${s.mid}"/>`) + '</g>') +
        '</g></g>';
    });
  }

  if (s.kind === 'river') {
    // Serene minimalist wooden skiff & dark ink sail
    svg += `<g opacity=".88">${anim('-110 2', '120 -3', 56, 4)}
      <path d="M560 660 Q650 676 742 660 L718 678 Q650 688 584 678 Z" fill="${s.deep}"/>
      <line x1="652" y1="662" x2="652" y2="478" stroke="${s.deep}" stroke-width="3.5"/>
      <path d="M648 492 Q595 572 586 646 L648 652 Z" fill="${s.mid}" opacity=".85"/>
      <path d="M658 518 Q710 578 704 646 L658 650 Z" fill="${s.accent}" opacity=".76"/>
    </g>`;
  }

  if (s.kind === 'desert') {
    // Delicate floating Dunhuang silk ribbons & distant golden lanterns
    svg += `<g filter="url(#soft)" opacity=".55"><path class="a" d="M-80 340 C340 160, 740 440, 1220 220 C1420 140, 1560 220, 1700 180" fill="none" stroke="${s.accent}" stroke-width="14" opacity=".45">${anim('-24 8', '28 -10', 22, 2)}</path><path d="M-60 410 C420 250, 820 510, 1280 280 C1460 200, 1580 270, 1700 240" fill="none" stroke="${s.glow}" stroke-width="5" opacity=".42">${anim('20 -6', '-24 8', 26, 7)}</path></g>`;
    svg += many(9, (i) => `<g transform="translate(${210 + i * 145} ${165 + Math.round(rnd() * 210)}) scale(${n(0.32 + rnd() * 0.45)})"><g>${anim('0 -16', '0 18', 14 + i, i)}<circle r="38" fill="url(#spark)"/><rect x="-8" y="-14" width="16" height="22" rx="5" fill="${s.accent}" opacity=".85"/></g></g>`);
  }

  const tower = (x, y, size, levels) =>
    `<g transform="translate(${x} ${y}) scale(${size})"><line x1="0" y1="0" x2="0" y2="-76" stroke="${s.deep}" stroke-width="4.5"/>` +
    many(levels, (k) => `<use xlink:href="#eave" transform="translate(0 ${k * 56}) scale(${n(1 + k * 0.14)} 1)"/>`) + '</g>';

  if (s.kind === 'pagoda') {
    svg += tower(1130, 265, 1.15, 5);
    svg += `<g opacity=".72">` +
      many(42, (i) => `<circle cx="${Math.round(rnd() * 520)}" cy="${Math.round(rnd() * 260 - 40)}" r="${Math.round(18 + rnd() * 34)}" fill="${i % 3 === 0 ? s.glow : s.accent}" filter="url(#soft)" opacity="${n(0.24 + rnd() * 0.32)}"/>`) +
      '</g>';
  }

  if (s.kind === 'lantern') {
    svg += tower(1180, 290, 0.92, 4) + many(7, (i) => tower(120 + i * 210, 520 + (i % 2) * 14, 0.65, 1));
    svg += many(24, (i) => `<g transform="translate(${Math.round(rnd() * 1560)} 0) scale(${n(0.38 + rnd() * 0.65)})"><g>${anim('0 610', '0 60', 38 + Math.round(rnd() * 32), i)}<circle r="48" fill="url(#spark)"/><rect x="-9" y="-15" width="18" height="24" rx="5" fill="${s.accent}" opacity=".9"/></g></g>`);
  }

  if (s.kind === 'palace') {
    svg += tower(800, 285, 1.32, 4) + tower(410, 395, 1.02, 3) + tower(1190, 395, 1.02, 3);
    svg += `<ellipse cx="800" cy="650" rx="880" ry="120" fill="${s.skyBot}" filter="url(#fog)" opacity=".65"/>`;
  }

  if (s.kind === 'pond') {
    // Ink-wash lotus pond with translucent ripples & graceful muted koi
    svg += many(26, (i) => `<g transform="translate(${Math.round(rnd() * 1600)} ${Math.round(rnd() * 900)})"><circle r="${Math.round(28 + rnd() * 54)}" fill="${i % 2 === 0 ? s.mid : s.deep}" opacity="${n(0.32 + rnd() * 0.3)}"><animateTransform attributeName="transform" type="rotate" values="-12;12;-12" dur="${24 + (i % 8) * 3}s" repeatCount="indefinite"/></circle><circle r="${Math.round(16 + rnd() * 36)}" fill="none" stroke="${s.glow}" stroke-width="1" opacity=".12"/></g>`);
    svg += many(16, (i) => `<circle cx="${Math.round(rnd() * 1500 + 50)}" cy="${Math.round(rnd() * 800 + 50)}" r="12" fill="none" stroke="${s.glow}" stroke-width="1.4" opacity=".28"><animate attributeName="r" values="8;95" dur="${8 + (i % 5) * 2}s" begin="-${i}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".34;0" dur="${8 + (i % 5) * 2}s" begin="-${i}s" repeatCount="indefinite"/></circle>`);
    svg += many(5, (i) => `<g transform="translate(${260 + (i % 3) * 510} ${250 + Math.floor(i / 3) * 390}) rotate(${i * 68 - 22})" opacity=".86"><g>${anim('-58 0', '96 0', 22 + i * 3, i * 4)}
      <path fill="#f6e7d4" d="M-56 0 Q8 -36 74 -14 Q102 0 74 14 Q8 36 -56 0 Z"/>
      <path fill="${s.accent}" opacity=".88" d="M-38 0 Q-12 -18 22 -12 Q52 -18 76 -4 Q54 14 20 8 Q-8 16 -38 0 Z"/>
      <path fill="#f6e7d4" opacity=".72" d="M-48 0 Q-84 -36 -110 -24 Q-86 -8 -84 0 Q-86 10 -110 26 Q-84 36 -48 0 Z">${anim('-10 -48 0', '10 -48 0', 2.4, i, 'rotate')}</path>
    </g></g>`);
  }

  if (s.kind === 'lighthouse') {
    svg += `<path d="M1600 470 L1240 555 L1030 680 L1600 780 Z" fill="${s.deep}"/>
      <path d="M1215 245 h52 l28 318 h-108 Z" fill="#e9e4d8" opacity=".9"/>
      <path d="M1208 320 h66 l7 52 h-80 Z M1194 440 h94 l7 52 h-108 Z" fill="#9c3f3b" opacity=".88"/>
      <rect x="1214" y="196" width="54" height="50" fill="${s.deep}"/>
      <rect x="1224" y="206" width="34" height="32" fill="${s.glow}"/>
      <path d="M1241 222 L-40 50 L-40 385 Z" fill="url(#halo)" opacity=".46">${anim('-6 1241 222', '9 1241 222', 13, 0, 'rotate')}</path>`;
  }

  // Luminous embers / floating blossoms / mist motes
  svg += many(42, (i) => {
    const x = Math.round(rnd() * 1600);
    const dur = 26 + Math.round(rnd() * 34);
    const del = Math.round(rnd() * 30);
    if (s.kind === 'pagoda') {
      return `<g transform="translate(${x} 0)" opacity=".72"><g>${anim('0 -40', '-120 940', dur, del)}<ellipse rx="6.5" ry="3.5" fill="${s.glow}">${anim('0', '360', 6, i, 'rotate')}</ellipse></g></g>`;
    }
    return `<g transform="translate(${x} 0)" opacity=".68"><g>${anim('0 940', '64 -60', dur, del)}<circle r="${n(2.5 + rnd() * 7.5)}" fill="url(#spark)"/></g></g>`;
  });

  const out = `${svg}</svg>`;
  if (Buffer.byteLength(out) > 512 * 1024) throw new Error(`SVG too large: ${s.id}`);
  fs.writeFileSync(`assets/preset-anim-${s.id}.svg`, out);
}
