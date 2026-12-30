import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import { execFileSync } from 'node:child_process';

export interface BingItem {
  id: string;
  date: string;
  title: string;
  story: string;
  thumbUrl: string;
  hdUrl: string;
  uhdUrl: string;
}

export interface ArticItem {
  id: string;
  title: string;
  artist: string;
  date: string;
  imageId: string;
  thumbUrl: string;
  fullUrl: string;
}

export interface WikiItem {
  id: string;
  date: string;
  title: string;
  story: string;
  thumbUrl: string;
  fullUrl: string;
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
const AIC_HEADERS = {
  'AIC-User-Agent': 'LuminaStudio/3.0 (https://github.com/Aurorawsj/antigravity-wallpaper-studio)',
  'User-Agent': 'Lumina-Studio/3.0',
};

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
  return (
    lower === '::1' ||
    lower === '::' ||
    lower.startsWith('fc') ||
    lower.startsWith('fd') ||
    lower.startsWith('fe80') ||
    lower.startsWith('::ffff:127.') ||
    lower.startsWith('::ffff:10.') ||
    lower.startsWith('::ffff:192.168.')
  );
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

async function fetchBytesLimited(url: string, maxBytes: number, timeoutMs = 15000, extraHeaders?: Record<string, string>): Promise<{ buf: Buffer; contentType: string }> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'Lumina-Studio/3.0', ...(extraHeaders || {}) },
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

function pruneCacheDir(cacheDir: string, maxEntries = 48): void {
  try {
    const entries = fs
      .readdirSync(cacheDir)
      .map((name) => ({ name, mtime: fs.statSync(path.join(cacheDir, name)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);
    for (const stale of entries.slice(maxEntries)) fs.rmSync(path.join(cacheDir, stale.name), { force: true });
  } catch {}
}

// ============================================================================
// 1. Bing Daily 4K Feed
// ============================================================================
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
      const r = await fetch(u, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'Lumina-Studio/3.0' } });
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
  if (fs.existsSync(file)) return `data:image/jpeg;base64,${fs.readFileSync(file).toString('base64')}`;
  const { buf } = await fetchBytesLimited(item.thumbUrl, 600 * 1024, 12000);
  fs.writeFileSync(file, buf);
  pruneCacheDir(cacheDir, 36);
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

export async function downloadBingWallpaper(item: BingItem): Promise<{ buf: Buffer; ext: '.jpg' }> {
  try {
    const { buf } = await fetchBytesLimited(item.uhdUrl, 3.85 * 1024 * 1024, 20000);
    if (buf.length > 1000 && buf[0] === 0xff && buf[1] === 0xd8) return { buf, ext: '.jpg' };
  } catch {}
  const { buf } = await fetchBytesLimited(item.hdUrl, MAX_BYTES, 20000);
  if (!(buf.length > 1000 && buf[0] === 0xff && buf[1] === 0xd8)) throw new Error('必应壁纸下载校验失败');
  return { buf, ext: '.jpg' };
}

// ============================================================================
// 2. Art Institute of Chicago — Public Domain Fine Art (Muzei-style Museum)
// ============================================================================
const ART_TOPIC_QUERIES: Record<string, string> = {
  impressionism: 'monet water lilies landscape',
  ukiyo: 'hokusai hiroshige landscape',
  landscape: 'mountain sea clouds sunset painting',
  nocturne: 'whistler night moonlight stars',
};

export async function fetchArticFeed(dataDir: string, topic = 'impressionism', forceRefresh = false): Promise<ArticItem[]> {
  const cleanTopic = (topic || 'impressionism').trim().slice(0, 48);
  const slug = crypto.createHash('sha1').update(cleanTopic).digest('hex').slice(0, 10);
  const cacheFile = path.join(dataDir, `artic-${slug}.json`);
  if (!forceRefresh && fs.existsSync(cacheFile)) {
    try {
      const cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8')) as { fetchedAt: number; items: ArticItem[] };
      if (Date.now() - cached.fetchedAt < 12 * 60 * 60 * 1000 && Array.isArray(cached.items) && cached.items.length > 0) {
        return cached.items;
      }
    } catch {}
  }

  const q = ART_TOPIC_QUERIES[cleanTopic] || cleanTopic;
  const endpoint = `https://api.artic.edu/api/v1/artworks/search?q=${encodeURIComponent(q)}&query[term][is_public_domain]=true&fields=id,title,artist_title,date_display,image_id&limit=16`;
  const r = await fetch(endpoint, { signal: AbortSignal.timeout(12000), headers: AIC_HEADERS });
  if (!r.ok) throw new Error(`世界艺术馆接口暂不可用 (${r.status})`);
  const json = (await r.json()) as {
    config?: { iiif_url?: string };
    data?: Array<{ id?: number; title?: string; artist_title?: string; date_display?: string; image_id?: string }>;
  };
  const iiif = (json.config?.iiif_url || 'https://www.artic.edu/iiif/2').replace(/\/$/, '');
  const items: ArticItem[] = [];
  for (const row of json.data || []) {
    if (!row.image_id) continue;
    items.push({
      id: String(row.id || row.image_id),
      title: String(row.title || '馆藏名作').slice(0, 56),
      artist: String(row.artist_title || '佚名大师').slice(0, 42),
      date: String(row.date_display || '公共领域馆藏').slice(0, 28),
      imageId: row.image_id,
      thumbUrl: `${iiif}/${row.image_id}/full/600,/0/default.jpg`,
      fullUrl: `${iiif}/${row.image_id}/full/1686,/0/default.jpg`,
    });
    if (items.length >= 12) break;
  }
  if (items.length > 0) {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(cacheFile, JSON.stringify({ fetchedAt: Date.now(), items }, null, 2));
  }
  return items;
}

export async function getArticThumbDataUri(dataDir: string, item: ArticItem): Promise<string> {
  const cacheDir = path.join(dataDir, 'artic-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, `${item.id}.jpg`);
  if (fs.existsSync(file)) return `data:image/jpeg;base64,${fs.readFileSync(file).toString('base64')}`;
  const { buf } = await fetchBytesLimited(item.thumbUrl, 900 * 1024, 15000, AIC_HEADERS);
  fs.writeFileSync(file, buf);
  pruneCacheDir(cacheDir, 42);
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

export async function downloadArticWallpaper(item: ArticItem): Promise<{ buf: Buffer; ext: '.jpg' }> {
  try {
    const { buf } = await fetchBytesLimited(item.fullUrl, MAX_BYTES, 22000, AIC_HEADERS);
    if (buf.length > 1000 && buf[0] === 0xff && buf[1] === 0xd8) return { buf, ext: '.jpg' };
  } catch {}
  const fallback = item.fullUrl.replace('/full/1686,/', '/full/1280,/');
  const { buf } = await fetchBytesLimited(fallback, MAX_BYTES, 22000, AIC_HEADERS);
  if (!(buf.length > 1000 && buf[0] === 0xff && buf[1] === 0xd8)) throw new Error('名画原图下载失败');
  return { buf, ext: '.jpg' };
}

// ============================================================================
// 3. Wikimedia Commons Featured Picture of the Day (Past 8 Days)
// ============================================================================
export async function fetchWikiFeed(dataDir: string, forceRefresh = false): Promise<WikiItem[]> {
  const cacheFile = path.join(dataDir, 'wiki-potd.json');
  if (!forceRefresh && fs.existsSync(cacheFile)) {
    try {
      const cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8')) as { fetchedAt: number; items: WikiItem[] };
      if (Date.now() - cached.fetchedAt < 4 * 60 * 60 * 1000 && Array.isArray(cached.items) && cached.items.length > 0) {
        return cached.items;
      }
    } catch {}
  }

  const dates = Array.from({ length: 8 }, (_, idx) => {
    const d = new Date(Date.now() - idx * 86400_000);
    return {
      iso: d.toISOString().slice(0, 10),
      path: `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}`,
    };
  });

  const settled = await Promise.allSettled(
    dates.map(async (dt) => {
      const r = await fetch(`https://api.wikimedia.org/feed/v1/wikipedia/en/featured/${dt.path}`, {
        signal: AbortSignal.timeout(10000),
        headers: { 'User-Agent': 'Lumina-Studio/3.0' },
      });
      if (!r.ok) return null;
      const j = (await r.json()) as {
        image?: {
          title?: string;
          description?: { text?: string };
          thumbnail?: { source?: string };
          image?: { source?: string };
        };
      };
      const im = j.image;
      if (!im?.thumbnail?.source || !im?.image?.source) return null;
      const rawTitle = String(im.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
      const desc = String(im.description?.text || rawTitle).replace(/<[^>]+>/g, '').trim();
      const hdThumb = im.thumbnail.source.replace(/\/\d+px-/, '/1920px-');
      return {
        id: crypto.createHash('sha1').update(dt.iso + rawTitle).digest('hex').slice(0, 12),
        date: dt.iso,
        title: (rawTitle || '维基每日获奖摄影').slice(0, 48),
        story: desc.slice(0, 110) || rawTitle,
        thumbUrl: im.thumbnail.source,
        fullUrl: /\.(jpe?g|png|webp)$/i.test(im.image.source) ? hdThumb : im.thumbnail.source,
      } satisfies WikiItem;
    }),
  );

  const items = settled.map((s) => (s.status === 'fulfilled' ? s.value : null)).filter((x): x is WikiItem => Boolean(x));
  if (items.length > 0) {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(cacheFile, JSON.stringify({ fetchedAt: Date.now(), items }, null, 2));
  }
  return items;
}

export async function getWikiThumbDataUri(dataDir: string, item: WikiItem): Promise<string> {
  const cacheDir = path.join(dataDir, 'wiki-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, `${item.id}.jpg`);
  if (fs.existsSync(file)) return `data:image/jpeg;base64,${fs.readFileSync(file).toString('base64')}`;
  const { buf } = await fetchBytesLimited(item.thumbUrl, 900 * 1024, 15000);
  fs.writeFileSync(file, buf);
  pruneCacheDir(cacheDir, 30);
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

export async function downloadWikiWallpaper(item: WikiItem): Promise<{ buf: Buffer; ext: '.jpg' | '.png' | '.webp' }> {
  let buf: Buffer;
  try {
    buf = (await fetchBytesLimited(item.fullUrl, MAX_BYTES, 22000)).buf;
  } catch {
    buf = (await fetchBytesLimited(item.thumbUrl, MAX_BYTES, 20000)).buf;
  }
  if (buf[0] === 0x89 && buf[1] === 0x50) return { buf, ext: '.png' };
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF') return { buf, ext: '.webp' };
  return { buf, ext: '.jpg' };
}

// ============================================================================
// 4. Remote HTTPS URL Import, Local Folder Scanner & Windows Desktop Sync
// ============================================================================
export async function downloadRemoteImage(rawUrl: string): Promise<{ buf: Buffer; ext: '.png' | '.jpg' | '.webp' | '.svg'; title: string }> {
  const u = await assertPublicHttpsUrl(rawUrl);
  const { buf, contentType } = await fetchBytesLimited(u.toString(), MAX_BYTES, 20000);
  let ext: '.png' | '.jpg' | '.webp' | '.svg' | null = null;
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) ext = '.png';
  else if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) ext = '.jpg';
  else if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') ext = '.webp';
  else if (contentType.includes('svg') || /<svg[\s>]/i.test(buf.toString('utf8', 0, Math.min(buf.length, 512)))) ext = '.svg';
  if (!ext) throw new Error('该链接不是有效的 PNG / JPG / WebP / SVG 图片');
  const baseName = decodeURIComponent(path.basename(u.pathname, path.extname(u.pathname)) || '')
    .replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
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

export function setWindowsDesktopWallpaper(absImagePath: string): void {
  if (process.platform !== 'win32') throw new Error('仅 Windows 支持直接同步系统桌面壁纸');
  if (!fs.existsSync(absImagePath) || !fs.statSync(absImagePath).isFile()) {
    throw new Error('壁纸原图不存在');
  }
  const ps = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell/v1.0/powershell.exe');
  const script = `
Add-Type @"
using System.Runtime.InteropServices;
public class DeskWall {
  [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  public static extern bool SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);
}
"@
if (-not [DeskWall]::SystemParametersInfo(20, 0, $args[0], 3)) { throw "无法更新系统桌面壁纸" }
`;
  execFileSync(ps, ['-NoProfile', '-Command', script, absImagePath], { windowsHide: true, timeout: 9000 });
}
