import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

export interface BingItem {
  id: string;
  date: string;
  title: string;
  story: string;
  thumbUrl: string;
  hdUrl: string;
  uhdUrl: string;
}

export interface LocalFolderItem {
  id: string;
  title: string;
  filePath: string;
  ext: string;
  sizeBytes: number;
}

const MAX_BYTES = 4 * 1024 * 1024;
const BING_HOST = 'https://www.bing.com';

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  const lower = ip.toLowerCase();
  return lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80') || lower.startsWith('::ffff:127.') || lower.startsWith('::ffff:10.') || lower.startsWith('::ffff:192.168.');
}

async function assertPublicHttpsUrl(raw: string): Promise<URL> {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new Error('图片链接格式无效');
  }
  if (u.protocol !== 'https:') throw new Error('仅支持 HTTPS 图片链接');
  if (!u.hostname || u.hostname === 'localhost' || u.hostname.endsWith('.local')) {
    throw new Error('不允许访问本机或内网地址');
  }
  if (net.isIP(u.hostname)) {
    if (isPrivateIp(u.hostname)) throw new Error('不允许访问内网地址');
  } else {
    const resolved = await dns.lookup(u.hostname, { all: true });
    if (!resolved.length || resolved.some((r) => isPrivateIp(r.address))) {
      throw new Error('目标域名解析为受限内网地址');
    }
  }
  return u;
}

async function fetchBytesLimited(url: string, maxBytes: number, timeoutMs = 15000): Promise<{ buf: Buffer; contentType: string }> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'Wallpaper-Studio/2.1' },
  });
  if (!res.ok || !res.body) throw new Error(`下载失败 (HTTP ${res.status})`);
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of res.body) {
    const b = Buffer.from(chunk);
    total += b.length;
    if (total > maxBytes) throw new Error(`图片超出大小限制 (${(maxBytes / 1024 / 1024).toFixed(0)} MiB)`);
    chunks.push(b);
  }
  return { buf: Buffer.concat(chunks), contentType: (res.headers.get('content-type') || '').toLowerCase() };
}

export async function fetchBingFeed(dataDir: string, forceRefresh = false): Promise<BingItem[]> {
  const cacheFile = path.join(dataDir, 'bing-feed.json');
  if (!forceRefresh && fs.existsSync(cacheFile)) {
    try {
      const cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8')) as { fetchedAt: number; items: BingItem[] };
      if (Date.now() - cached.fetchedAt < 3 * 60 * 60 * 1000 && Array.isArray(cached.items) && cached.items.length > 0) {
        return cached.items;
      }
    } catch {}
  }

  const urls = [
    `${BING_HOST}/HPImageArchive.aspx?format=js&idx=0&n=8&uhd=1&mkt=zh-CN`,
    `${BING_HOST}/HPImageArchive.aspx?format=js&idx=7&n=8&uhd=1&mkt=zh-CN`,
  ];
  const responses = await Promise.all(
    urls.map(async (u) => {
      const r = await fetch(u, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'Wallpaper-Studio/2.1' } });
      if (!r.ok) throw new Error(`必应接口暂不可用 (${r.status})`);
      return (await r.json()) as { images?: Array<{ enddate?: string; title?: string; copyright?: string; urlbase?: string }> };
    }),
  );

  const byBase = new Map<string, BingItem>();
  for (const data of responses) {
    for (const img of data.images || []) {
      if (!img.urlbase || !img.urlbase.startsWith('/th?id=')) continue;
      const id = crypto.createHash('sha1').update(img.urlbase).digest('hex').slice(0, 12);
      const rawDate = String(img.enddate || '');
      const date = rawDate.length === 8 ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}` : rawDate;
      const copy = String(img.copyright || '');
      const title = String(img.title || copy.split('(')[0] || '必应每日美图').trim().slice(0, 48);
      byBase.set(img.urlbase, {
        id,
        date,
        title,
        story: copy.replace(/\s*\(©.*?\)\s*$/, '').trim() || title,
        thumbUrl: `${BING_HOST}${img.urlbase}_800x480.jpg`,
        hdUrl: `${BING_HOST}${img.urlbase}_1920x1080.jpg`,
        uhdUrl: `${BING_HOST}${img.urlbase}_UHD.jpg`,
      });
    }
  }

  const items = [...byBase.values()].sort((a, b) => b.date.localeCompare(a.date));
  if (items.length > 0) {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(cacheFile, JSON.stringify({ fetchedAt: Date.now(), items }, null, 2));
  }
  return items;
}

export async function getBingThumbDataUri(dataDir: string, item: BingItem): Promise<string> {
  const cacheDir = path.join(dataDir, 'bing-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, `${item.id}.jpg`);
  if (fs.existsSync(file)) {
    return `data:image/jpeg;base64,${fs.readFileSync(file).toString('base64')}`;
  }
  const { buf } = await fetchBytesLimited(item.thumbUrl, 600 * 1024, 12000);
  fs.writeFileSync(file, buf);
  // Keep cache bounded to 36 thumbnails
  try {
    const entries = fs.readdirSync(cacheDir)
      .map((name) => ({ name, mtime: fs.statSync(path.join(cacheDir, name)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);
    for (const stale of entries.slice(36)) fs.rmSync(path.join(cacheDir, stale.name), { force: true });
  } catch {}
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

export async function downloadBingWallpaper(item: BingItem): Promise<{ buf: Buffer; ext: '.jpg' }> {
  try {
    const { buf } = await fetchBytesLimited(item.uhdUrl, 3.85 * 1024 * 1024, 20000);
    if (buf.length > 1000 && buf[0] === 0xff && buf[1] === 0xd8) return { buf, ext: '.jpg' };
  } catch {
    // Fallback cleanly to 1920x1080 when UHD exceeds 3.85 MiB or is slow
  }
  const { buf } = await fetchBytesLimited(item.hdUrl, MAX_BYTES, 20000);
  if (!(buf.length > 1000 && buf[0] === 0xff && buf[1] === 0xd8)) {
    throw new Error('必应壁纸下载校验失败');
  }
  return { buf, ext: '.jpg' };
}

export async function downloadRemoteImage(rawUrl: string): Promise<{ buf: Buffer; ext: '.png' | '.jpg' | '.webp' | '.svg'; title: string }> {
  const u = await assertPublicHttpsUrl(rawUrl);
  const { buf, contentType } = await fetchBytesLimited(u.toString(), MAX_BYTES, 20000);
  let ext: '.png' | '.jpg' | '.webp' | '.svg' | null = null;
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) ext = '.png';
  else if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) ext = '.jpg';
  else if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') ext = '.webp';
  else if (contentType.includes('svg') || /<svg[\s>]/i.test(buf.toString('utf8', 0, Math.min(buf.length, 512)))) ext = '.svg';
  if (!ext) throw new Error('该链接不是有效的 PNG / JPG / WebP / SVG 图片');
  const baseName = decodeURIComponent(path.basename(u.pathname, path.extname(u.pathname)) || '').replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28);
  return { buf, ext, title: baseName || '网络壁纸' };
}

export function scanLocalFolder(folderPath: string): LocalFolderItem[] {
  const absDir = path.resolve(folderPath.trim().replace(/^["']|["']$/g, ''));
  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    throw new Error(`找不到文件夹：${absDir}`);
  }
  const allowed = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  const out: LocalFolderItem[] = [];
  for (const e of entries) {
    if (!e.isFile()) continue;
    const ext = path.extname(e.name).toLowerCase();
    if (!allowed.has(ext)) continue;
    const full = path.join(absDir, e.name);
    try {
      const st = fs.statSync(full);
      const limit = ext === '.svg' ? 512 * 1024 : MAX_BYTES;
      if (st.size === 0 || st.size > limit) continue;
      out.push({
        id: crypto.createHash('sha1').update(full).digest('hex').slice(0, 12),
        title: path.basename(e.name, ext).slice(0, 40),
        filePath: full,
        ext,
        sizeBytes: st.size,
      });
    } catch {}
    if (out.length >= 96) break;
  }
  return out;
}
