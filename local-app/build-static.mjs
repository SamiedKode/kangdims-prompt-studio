import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(APP_DIR, 'public');
const BASE_URL = process.env.PROMPT_STUDIO_URL || 'http://127.0.0.1:4173';

const response = await fetch(`${BASE_URL}/api/library`);
if (!response.ok) throw new Error(`Katalog gagal diambil: HTTP ${response.status}`);
const catalog = await response.json();
const detailed = [];
for (const item of catalog.catalog) {
  const detailResponse = await fetch(`${BASE_URL}/api/library/${encodeURIComponent(item.id)}`);
  if (!detailResponse.ok) throw new Error(`Detail gagal diambil: ${item.name}`);
  const detail = await detailResponse.json();
  detailed.push({ ...item, ...detail });
}
await fs.mkdir(PUBLIC_DIR, { recursive: true });
await fs.writeFile(path.join(PUBLIC_DIR, 'library.json'), JSON.stringify({ generatedAt: new Date().toISOString(), total: detailed.length, catalog: detailed }, null, 2));
await fs.copyFile(path.join(APP_DIR, 'ryulab logo.png'), path.join(PUBLIC_DIR, 'ryulab-logo.png'));
console.log(`Static dataset dibuat: ${detailed.length} sumber`);
console.log('Logo disalin ke public/ryulab-logo.png');
