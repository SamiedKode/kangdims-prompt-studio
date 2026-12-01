import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const APP_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.dirname(APP_DIR);
const PUBLIC_DIR = path.join(APP_DIR, 'public');
const THUMBNAIL_DIR = path.join(PUBLIC_DIR, 'thumbnails');
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';

// Hash-only local gate: the supplied credentials are never stored in source text.
const LOGIN_EMAIL_HASH = process.env.LOCAL_LOGIN_EMAIL_HASH || 'd657af6d4bbd2b5b498e130880effb6a9fd6a63253042b86361ec2eb2d2a35eb';
const LICENSE_HASH = process.env.LOCAL_LICENSE_HASH || '427f9723f8358efd676358c7d9a3c5243ac2ab2e7750ce8fd001d9dd6cd53d7d';
const TEXT_EXTENSIONS = new Set(['.txt', '.md', '.rtf', '.csv', '.json', '.js', '.css', '.html']);
const BINARY_EXTENSIONS = new Set(['.pdf', '.zip', '.exe', '.skill']);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

const categoryRules = [
  ['Video & Cinematic', /video|cinema|film|veo|seedance|motion|storyboard|documentary|firework|roller coaster|4dx/i],
  ['ASMR & Satisfying', /asmr|crushing|cleaning|glass|hydraulic|metal|color mixing|hydro dipping|epoxy|marble|plaster/i],
  ['Craft & DIY', /craft|diy|paper|garden|paving|topiary|sculpture|miniature|tinny|street painting|banana leaf/i],
  ['Animals & Wildlife', /animal|bird|parrot|pet|wildlife|fruit|vegetables|insect|rescue|burung|parrots/i],
  ['Story & Education', /story|drama|quiz|riddle|puzzle|family|history|vintage|restoration|nature|bunker|ghost|countryside/i],
  ['Skills & Systems', /skill|prompt|master|google|chatgpt|claude|gemini|weavy|omni/i]
];

function hash(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}
function safeEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
function idFor(relativePath) {
  return Buffer.from(relativePath).toString('base64url');
}
function thumbnailKey(relativePath) {
  return hash(relativePath).slice(0, 20);
}
async function thumbnailUrlFor(relativePath) {
  const filePath = path.join(THUMBNAIL_DIR, `${thumbnailKey(relativePath)}.webp`);
  try {
    await fs.access(filePath);
    return `thumbnails/${thumbnailKey(relativePath)}.webp`;
  } catch {
    return null;
  }
}
function pathFor(id) {
  return Buffer.from(id, 'base64url').toString('utf8');
}
function isTextFile(name) {
  const lower = name.toLowerCase();
  return [...TEXT_EXTENSIONS].some((ext) => lower.endsWith(ext)) || lower.endsWith('.txt');
}
function categoryFor(name) {
  return categoryRules.find(([, rule]) => rule.test(name))?.[0] || 'Lainnya';
}
function kindFor(name) {
  const lower = name.toLowerCase();
  if (lower.endsWith('.zip')) return 'Arsip';
  if (lower.endsWith('.pdf')) return 'PDF';
  if (lower.endsWith('.exe')) return 'Executable';
  if (lower.endsWith('.skill')) return 'Skill binary';
  if (lower.includes('skill')) return 'Skill text';
  return 'Prompt text';
}
function cleanRtf(value) {
  return value
    .replace(/\\'[0-9a-f]{2}/gi, '')
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\[a-z]+\d* ?/gi, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
function excerpt(value) {
  const normalized = cleanRtf(value).replace(/\s+/g, ' ').trim();
  return normalized.length > 260 ? `${normalized.slice(0, 260)}…` : normalized;
}
async function walk(dir, relative = '') {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === 'local-app' || entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const absolute = path.join(dir, entry.name);
    const rel = path.join(relative, entry.name);
    if (entry.isDirectory()) files.push(...await walk(absolute, rel));
    else files.push({ absolute, relative: rel });
  }
  return files;
}
async function buildCatalog() {
  const files = await walk(ROOT_DIR);
  const rows = [];
  for (const file of files) {
    const stat = await fs.stat(file.absolute);
    const ext = path.extname(file.relative).toLowerCase() || '[none]';
    let preview = 'File tersedia di folder sumber.';
    if (isTextFile(file.relative)) {
      try { preview = excerpt(await fs.readFile(file.absolute, 'utf8')); } catch { preview = 'Teks tidak dapat dibaca.'; }
    } else if (ext === '.pdf') preview = 'Dokumen PDF; katalog menampilkan metadata file.';
    else if (ext === '.zip') preview = 'Arsip skill; katalog menampilkan metadata file.';
    else if (ext === '.exe') preview = 'Executable; tidak dieksekusi oleh aplikasi lokal.';
    rows.push({
      id: idFor(file.relative),
      name: path.basename(file.relative),
      path: file.relative.replaceAll('\\', '/'),
      bytes: stat.size,
      extension: ext,
      kind: kindFor(file.relative),
      category: categoryFor(file.relative),
      readable: isTextFile(file.relative),
      preview,
      thumbnailUrl: await thumbnailUrlFor(file.relative)
    });
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name, 'id'));
}
async function readDetail(id) {
  const relative = pathFor(id);
  const absolute = path.resolve(ROOT_DIR, relative);
  if (!absolute.startsWith(ROOT_DIR) || relative.startsWith('local-app')) throw new Error('Path tidak valid');
  const stat = await fs.stat(absolute);
  const row = { id, name: path.basename(relative), path: relative.replaceAll('\\', '/'), bytes: stat.size, kind: kindFor(relative), category: categoryFor(relative), readable: isTextFile(relative), thumbnailUrl: await thumbnailUrlFor(relative) };
  if (row.readable) {
    row.content = await fs.readFile(absolute, 'utf8');
    row.preview = excerpt(row.content);
  }
  return row;
}
function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(body);
}
function sendFile(res, filePath) {
  return fs.readFile(filePath).then((body) => {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(body);
  }).catch(() => json(res, 404, { error: 'File tidak ditemukan' }));
}
async function handle(req, res) {
  const parsed = new URL(req.url, `http://${HOST}:${PORT}`);
  if (req.method === 'POST' && parsed.pathname === '/api/auth') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    try {
      const input = JSON.parse(raw);
      const validEmail = safeEqual(hash(input.email || ''), LOGIN_EMAIL_HASH);
      const validLicense = safeEqual(hash(input.license || ''), LICENSE_HASH);
      if (!validEmail || !validLicense) return json(res, 401, { ok: false, message: 'Email atau kode lisensi tidak cocok.' });
      return json(res, 200, { ok: true, user: 'Kreator lokal', message: 'Akses lokal dibuka.' });
    } catch { return json(res, 400, { ok: false, message: 'Permintaan login tidak valid.' }); }
  }
  if (req.method === 'GET' && parsed.pathname === '/api/library') {
    const catalog = await buildCatalog();
    return json(res, 200, { generatedAt: new Date().toISOString(), total: catalog.length, catalog });
  }
  if (req.method === 'GET' && parsed.pathname.startsWith('/api/library/')) {
    try { return json(res, 200, await readDetail(parsed.pathname.slice('/api/library/'.length))); }
    catch (error) { return json(res, 404, { error: error.message }); }
  }
  if (req.method === 'GET' && parsed.pathname === '/api/health') return json(res, 200, { ok: true, service: 'ryulab-prompt-studio-local' });
  if (req.method === 'GET' && parsed.pathname === '/ryulab-logo.png') return sendFile(res, path.join(APP_DIR, 'ryulab logo.png'));
  let publicPath = parsed.pathname === '/' ? '/index.html' : parsed.pathname;
  publicPath = path.normalize(publicPath).replace(/^([/\\])+/, '');
  const target = path.resolve(PUBLIC_DIR, publicPath);
  if (!target.startsWith(PUBLIC_DIR)) return json(res, 403, { error: 'Forbidden' });
  return sendFile(res, target);
}

http.createServer((req, res) => handle(req, res).catch((error) => json(res, 500, { error: error.message }))).listen(PORT, HOST, () => {
  console.log(`RYULAB PROMPT STUDIO berjalan di http://${HOST}:${PORT}`);
  console.log('Sumber dibaca read-only dari folder proyek induk.');
});
