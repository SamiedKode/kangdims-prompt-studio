const state = { catalog: [], route: 'dashboard', query: '', category: '', selected: null, projects: JSON.parse(localStorage.getItem('prompt-studio-projects') || '[]') };
const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value = '') => String(value).replace(/[&<>\"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#039;' }[char]));
const formatBytes = (bytes) => bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
const textFiles = () => state.catalog.filter((item) => item.readable);

const STATIC_EMAIL_HASH = '0776ad6b1ea8980cca066e376fc3f9f1d231479255c2b8ac90373733ffbc6d3e';
const STATIC_LICENSE_HASH = '29400aadfd717c21fd6bd5aaede47c06c2f9fbb75e7bc705da53953cbc803f09';
const STATIC_SITE = location.hostname.endsWith('.github.io') || new URLSearchParams(location.search).has('static');
let staticLibraryCache;
const CREATOR_URL = 'https://lynk.id/ryulab_id';
const STATIC_DATA_URL = new URL('library.json?v=content-2026-03', document.baseURI);
async function sha256(value) { const bytes = new TextEncoder().encode(value); const digest = await crypto.subtle.digest('SHA-256', bytes); return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join(''); }
async function staticApi(path, options = {}) {
  if (path === '/api/auth') {
    const input = JSON.parse(options.body || '{}');
    const validEmail = (await sha256(input.email || '')) === STATIC_EMAIL_HASH;
    const validLicense = (await sha256(input.license || '')) === STATIC_LICENSE_HASH;
    if (!validEmail || !validLicense) throw new Error('Email atau kode lisensi tidak cocok.');
    return { ok: true, user: 'Kreator lokal', message: 'Akses workspace dibuka.' };
  }
  if (!staticLibraryCache) staticLibraryCache = fetch(STATIC_DATA_URL, { cache: 'no-store' }).then((response) => { if (!response.ok) throw new Error('Data static library tidak tersedia.'); return response.json(); });
  const library = await staticLibraryCache;
  if (path === '/api/library') return library;
  const match = path.match(/^\/api\/library\/(.+)$/);
  const item = match && library.catalog.find((entry) => entry.id === decodeURIComponent(match[1]));
  if (!item) throw new Error('Sumber tidak ditemukan.');
  return item;
}
async function api(path, options) {
  if (STATIC_SITE) return staticApi(path, options);
  try { const response = await fetch(path, options); const data = await response.json(); if (!response.ok) throw new Error(data.error || data.message || 'Permintaan gagal'); return data; }
  catch (error) { return staticApi(path, options); }
}
async function init() {
  if (localStorage.getItem('prompt-studio-auth') === '1') await showWorkspace();
  else showLogin();
  $('#loginForm').addEventListener('submit', login);
  $('#logoutButton').addEventListener('click', logout);
  $('#menuButton').addEventListener('click', () => toggleSidebar(true));
  $('#closeSidebar').addEventListener('click', () => toggleSidebar(false));
  $('#scrim').addEventListener('click', () => toggleSidebar(false));
  $('#openLab').addEventListener('click', () => navigate('lab'));
  $('#quickLab').addEventListener('click', () => navigate('lab'));
  $('#themeButton').addEventListener('click', () => document.body.classList.toggle('soft-contrast'));
  window.addEventListener('hashchange', () => renderRoute());
}
function showLogin() { $('#loginView').classList.remove('hidden'); $('#workspace').classList.add('hidden'); }
async function login(event) {
  event.preventDefault(); const message = $('#loginMessage'); message.textContent = 'Memeriksa akses lokal…';
  try { await api('/api/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: $('#emailInput').value.trim(), license: $('#licenseInput').value.trim() }) }); localStorage.setItem('prompt-studio-auth', '1'); await showWorkspace(); }
  catch (error) { message.textContent = error.message; }
}
function logout() { localStorage.removeItem('prompt-studio-auth'); state.catalog = []; showLogin(); }
async function showWorkspace() { $('#loginView').classList.add('hidden'); $('#workspace').classList.remove('hidden'); try { const data = await api('/api/library'); state.catalog = data.catalog; renderSidebar(); renderRoute(); } catch (error) { $('#content').innerHTML = `<div class="empty">Gagal membaca katalog: ${escapeHtml(error.message)}</div>`; } }
function toggleSidebar(open) { $('#sidebar').classList.toggle('open', open); $('#scrim').classList.toggle('hidden', !open); }
function navigate(route) { window.location.hash = `/${route}`; toggleSidebar(false); }
function renderSidebar() {
  const counts = state.catalog.reduce((map, item) => { map[item.category] = (map[item.category] || 0) + 1; return map; }, {});
  $('#categoryNav').innerHTML = Object.entries(counts).sort((a,b) => a[0].localeCompare(b[0])).map(([category, count]) => `<a href="#/library?category=${encodeURIComponent(category)}" class="category-link"><span>${escapeHtml(category)}</span><b>${count}</b></a>`).join('');
  $('#progressText').textContent = `${state.catalog.length} sumber`;
  $('#progressBar').style.width = `${Math.min(100, Math.max(8, state.catalog.length / 1.2))}%`;
  document.querySelectorAll('.nav-list a').forEach((link) => link.classList.toggle('active', link.dataset.route === state.route));
}
function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '') || 'dashboard'; const [path, search] = raw.split('?');
  const params = new URLSearchParams(search || ''); return { route: path || 'dashboard', category: params.get('category') || '' };
}
function renderRoute() {
  if (!state.catalog.length) return; const parsed = parseRoute(); state.route = parsed.route; state.category = parsed.category; renderSidebar();
  const titles = { dashboard: 'RYULAB PROMPT STUDIO', library: 'Semua sumber', lab: 'Prompt Lab', projects: 'Proyek tersimpan', updates: 'Update workspace', help: 'Bantuan' }; $('#topTitle').textContent = titles[state.route] || 'RYULAB PROMPT STUDIO';
  const renderers = { dashboard: renderDashboard, library: renderLibrary, lab: renderLab, projects: renderProjects, updates: renderUpdates, help: renderHelp }; (renderers[state.route] || renderDashboard)();
}
function thumbnailFor(item) {
  const haystack = `${item.name} ${item.category}`.toLowerCase();
  const rules = [
    [/family|parents|children|kids|baby|influencer ugc/, ['Family scene', 'thumb-story', 'family']],
    [/banana leaf|paper craft|craft|diy|garden transformation|street painting|topiary|paving/, ['Handmade craft', 'thumb-craft', 'craft']],
    [/rust|restoration|restore|remover|old object|vintage object/, ['Object restoration', 'thumb-asmr', 'restoration']],
    [/glass|bottle|shatter|breaking|impact|hydraulic|crushing/, ['Glass impact', 'thumb-asmr', 'glass']],
    [/bird|parrot|animal|wildlife|pet|rescue|burung/, ['Wildlife scene', 'thumb-animal', 'wildlife']],
    [/plant growth|backyard|garden|tree|topiary|paving/, ['Garden transformation', 'thumb-craft', 'garden']],
    [/storyboard|story board|shot list/, ['Storyboard', 'thumb-story', 'storyboard']],
    [/miniature|tiny|pottery|ceramic|tinny/, ['Miniature craft', 'thumb-craft', 'miniature']],
    [/fruit|vegetable|health|banana/, ['Food character', 'thumb-animal', 'food']],
    [/dental|tooth|cavity/, ['Dental transformation', 'thumb-fitness', 'dental']],
    [/fitness|gym|exercise|muscle|anatomy/, ['Fitness anatomy', 'thumb-fitness', 'fitness']],
    [/zombie|ghost|apocalypse|drama|horror/, ['Dark story', 'thumb-story', 'dark-story']],
    [/roller coaster|4dx|trampoline|cinema|film|cinematic|video|motion/, ['Cinematic motion', 'thumb-story', 'cinematic']],
    [/skill|prompt|google|chatgpt|claude|gemini|weavy|omni/, ['AI workflow', 'thumb-ai', 'workflow']]
  ];
  const [, [label, className, scene]] = rules.find(([pattern]) => pattern.test(haystack)) || [null, ['Creative prompt', 'thumb-default', 'default']];
  return { label, className, scene, imageUrl: item.thumbnailUrl || '' };
}
function motionArt(scene) {
  const art = {
    family: '<circle class="accent pulse" cx="138" cy="28" r="14"/><circle class="soft" cx="66" cy="49" r="17"/><circle class="soft" cx="96" cy="41" r="21"/><circle class="soft" cx="128" cy="50" r="17"/><path class="line float" d="M42 91c5-20 15-29 25-29s20 9 25 29M70 91c6-25 15-36 26-36s20 11 26 36M108 91c5-20 15-29 25-29s20 9 25 29"/><path class="stroke orbit" d="M28 97h139"/>',
    craft: '<path class="soft float" d="M54 22h76v82H54z"/><path class="accent float" d="M68 34h48v32H68z"/><path class="line" d="M76 80h35M76 91h25"/><path class="stroke orbit" d="M28 36l28 28-14 14M28 36l12 2-2 12"/>',
    restoration: '<rect class="soft float" x="48" y="31" width="86" height="55" rx="8"/><path class="accent" d="M59 43h64v29H59z"/><path class="line" d="M70 54h40M70 64h25"/><path class="stroke scan" d="M34 94h126"/><path class="stroke pulse" d="M145 27l5 8 9 1-7 6 2 9-9-4-8 4 2-9-7-6 9-1z"/>',
    glass: '<path class="soft float" d="M77 23h38l-5 15v45c0 10-7 16-14 16s-14-6-14-16V38z"/><path class="accent" d="M82 48h28v28c0 8-6 13-14 13s-14-5-14-13z"/><path class="line" d="M84 27h24M85 54h24"/><path class="stroke pulse" d="M50 65c-13 9-13 22 0 31M142 65c13 9 13 22 0 31"/><path class="stroke scan" d="M28 101h138"/>',
    wildlife: '<circle class="accent pulse" cx="143" cy="28" r="16"/><path class="soft" d="M40 94c10-31 34-49 58-43 24 6 38 25 51 43z"/><path class="line float" d="M48 57c17-17 31-13 43 1l-7-22 20 19c15-9 30-1 35 13"/><path class="stroke" d="M25 97c22-9 37-9 52 0M129 97c15-9 28-9 39 0"/>',
    garden: '<circle class="accent pulse" cx="144" cy="27" r="17"/><path class="soft" d="M36 96h121l-18-25H54z"/><path class="accent float" d="M78 96c2-24 4-45 18-63M95 96c0-23-7-38-21-49M96 71c16-11 28-12 40-7"/><path class="line" d="M63 96h65"/><path class="stroke scan" d="M28 102h137"/>',
    storyboard: '<rect class="soft" x="25" y="28" width="42" height="58" rx="4"/><rect class="accent" x="75" y="28" width="42" height="58" rx="4"/><rect class="soft" x="125" y="28" width="42" height="58" rx="4"/><path class="line" d="M34 72l10-19 7 9 9-13M84 72l9-13 8 8 9-18M134 72l9-22 8 15 10-8"/><path class="stroke scan" d="M27 97h140"/>',
    miniature: '<rect class="soft float" x="57" y="57" width="73" height="43" rx="4"/><path class="accent float" d="M50 58l43-32 44 32z"/><rect class="line" x="86" y="75" width="14" height="25"/><circle class="stroke pulse" cx="142" cy="31" r="18"/><path class="stroke" d="M155 44l14 15"/><path class="line" d="M33 101h129"/>',
    food: '<circle class="accent pulse" cx="76" cy="67" r="28"/><circle class="soft float" cx="122" cy="70" r="25"/><path class="line" d="M76 38c3-11 11-17 21-15M122 46c9-9 18-9 26-3"/><path class="stroke" d="M73 95c8-10 17-10 26 0M119 95c8-10 17-10 26 0"/><path class="stroke scan" d="M28 101h139"/>',
    dental: '<path class="soft float" d="M71 25c-16 0-24 13-21 28l10 43c2 8 12 9 16 2l10-21 10 21c4 7 14 6 16-2l10-43c3-15-5-28-21-28-8 0-11 5-15 5s-7-5-15-5z"/><path class="accent" d="M79 44h34M85 57h22"/><path class="stroke pulse" d="M145 30l5 10 11 2-8 7 2 11-10-5-10 5 2-11-8-7 11-2z"/>',
    fitness: '<path class="soft" d="M56 53h80v13H56z"/><path class="accent" d="M41 42h15v35H41zM136 42h15v35h-15zM30 49h11v21H30zM151 49h11v21h-11z"/><path class="line pulse" d="M28 94h20l8-22 12 44 10-30 9 8h25"/><path class="stroke orbit" d="M34 31c28-22 91-21 119 4"/>',
    'dark-story': '<path class="accent pulse" d="M128 24c-17 5-27 20-23 36s19 25 36 20c-16-5-23-19-20-33 2-10 7-17 15-23z"/><path class="soft" d="M28 99h140l-23-29-19 17-21-27-26 30-19-15z"/><circle class="stroke pulse" cx="55" cy="31" r="2"/><circle class="stroke pulse" cx="82" cy="23" r="2"/><path class="line scan" d="M28 101h140"/>',
    cinematic: '<rect class="soft" x="33" y="25" width="126" height="68" rx="6"/><path class="accent" d="M82 43l32 16-32 16z"/><path class="line" d="M47 25v10M66 25v10M126 25v10M145 25v10M47 83v10M66 83v10M126 83v10M145 83v10"/><path class="stroke scan" d="M28 101h140"/>',
    workflow: '<path class="stroke" d="M40 70l37-28 42 23 33-30M77 42l6 54M119 65l-36 31"/><circle class="accent pulse" cx="40" cy="70" r="9"/><circle class="soft pulse" cx="77" cy="42" r="9"/><circle class="accent pulse" cx="119" cy="65" r="9"/><circle class="soft pulse" cx="152" cy="35" r="9"/><circle class="accent pulse" cx="83" cy="96" r="9"/>',
    default: '<circle class="soft pulse" cx="96" cy="58" r="42"/><path class="stroke orbit" d="M33 58c0-22 28-40 63-40s63 18 63 40-28 40-63 40-63-18-63-40z"/><path class="line scan" d="M32 58h128"/><circle class="accent pulse" cx="96" cy="58" r="11"/>'
  };
  return `<svg class="motion-art" viewBox="0 0 192 116" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art[scene] || art.default}</svg>`;
}
function sourceThumb(item, detail = false) {
  const visual = thumbnailFor(item);
  const content = visual.imageUrl
    ? `<img src="${escapeHtml(visual.imageUrl)}" alt="${escapeHtml(visual.label)}" loading="${detail ? 'eager' : 'lazy'}" />`
    : `${motionArt(visual.scene)}<b>${escapeHtml(visual.label)}</b>`;
  return `<div class="source-thumb ${visual.className} ${visual.imageUrl ? 'has-image' : 'has-motion'} ${detail ? 'detail-thumb' : ''}" role="img" aria-label="${escapeHtml(visual.label)}">${content}</div>`;
}
function sourceCard(item) { return `<article class="card source-card">${sourceThumb(item)}<div class="card-top"><span class="tag ${item.readable ? '' : 'binary'}">${escapeHtml(item.kind)}</span><small>${escapeHtml(item.category)}</small></div><h3 title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</h3><p>${escapeHtml(item.preview || (item.readable ? 'Klik Buka untuk melihat isi prompt.' : 'Metadata file tersedia.'))}</p><div class="card-foot"><small>${formatBytes(item.bytes)} · ${item.readable ? 'bisa dibuka' : 'metadata saja'}</small><button class="text-btn" data-open-source="${item.id}">${item.readable ? 'Buka →' : 'Lihat metadata →'}</button></div></article>`; }
function conversionCard() {
  return `<section class="conversion-card" aria-labelledby="conversionTitle"><div class="conversion-copy"><span class="conversion-kicker">Peluang baru untuk kreator</span><h2 id="conversionTitle">Bikin konten lebih efektif, <mark>cuan digital</mark> lebih dekat.</h2><p>Jangan biarkan ide bagus berhenti jadi draft. Temukan insight dan langkah praktis untuk memperkuat konten, membangun audiens, dan membuka peluang penghasilan digital.</p><ul class="conversion-points"><li>Strategi yang bisa langsung kamu terapkan</li><li>Inspirasi untuk mempercepat pertumbuhan konten</li><li>Langkah baru menuju peluang digital</li></ul><a class="btn conversion-btn" href="${CREATOR_URL}">Dapatkan sekarang <span>↗</span></a></div><div class="conversion-art" aria-hidden="true"><span class="conversion-badge">LEVEL UP</span><div class="conversion-orbit orbit-one"></div><div class="conversion-orbit orbit-two"></div><div class="conversion-spark spark-one">✦</div><div class="conversion-spark spark-two">✧</div><div class="conversion-coin">↗</div><span class="conversion-caption">Ide → Aksi → Hasil</span></div></section>`;
}
function renderDashboard() {
  const top = state.catalog.filter((item) => item.readable).slice(0, 6); const categories = new Set(state.catalog.map((item) => item.category)).size;
  $('#content').innerHTML = `<section class="hero"><div><span class="pill">Local creative workspace</span><h1>Satu ide kecil, <mark>jadi karya</mark> yang siap dikembangkan.</h1><p>Jelajahi ${state.catalog.length} sumber prompt dari foldermu, susun ulang di Prompt Lab, lalu simpan proyek kreatif dalam satu ruang kerja yang penuh inspirasi.</p></div><div class="hero-actions"><button class="btn" data-route-action="lab">✦ Mulai dari Prompt Lab</button><button class="btn ghost" data-route-action="library">Lihat semua sumber</button></div></section>${conversionCard()}<div class="stat-grid"><div class="stat-card"><span>Total sumber</span><strong>${state.catalog.length}</strong><em>folder terindeks</em></div><div class="stat-card"><span>Prompt bisa dibaca</span><strong>${textFiles().length}</strong><em>siap diracik</em></div><div class="stat-card"><span>Koleksi tema</span><strong>${categories}</strong><em>berdasarkan isi nama</em></div><div class="stat-card"><span>Proyek lokal</span><strong>${state.projects.length}</strong><em>tersimpan di browser</em></div></div><div class="section-head"><div><h2>Inspirasi terbaru</h2><p>Beberapa sumber teks pertama dari katalog folder.</p></div><button class="btn ghost small" data-route-action="library">Eksplor katalog</button></div><div class="grid">${top.map(sourceCard).join('')}</div>`; bindContent(); }
function filteredCatalog() { return state.catalog.filter((item) => (!state.query || `${item.name} ${item.preview} ${item.category}`.toLowerCase().includes(state.query.toLowerCase())) && (!state.category || item.category === state.category)); }
function renderLibrary() { const items = filteredCatalog(); $('#content').innerHTML = `<div class="section-head"><div><span class="pill dark">Katalog read-only</span><h1>Semua sumber kreatif</h1><p>${items.length} hasil dari ${state.catalog.length} file di folder sumber.</p></div><input class="search" id="librarySearch" placeholder="Cari prompt, tema, file…" value="${escapeHtml(state.query)}" /></div><div class="card" style="padding: 14px; margin-bottom: 18px; display:flex; justify-content:space-between; gap:12px; align-items:center;"><span class="muted" style="font-size:12px;">Filter tema: <b style="color:var(--ink)">${escapeHtml(state.category || 'Semua tema')}</b></span><button class="text-btn" id="clearFilter">Reset filter</button></div><div class="grid">${items.length ? items.map(sourceCard).join('') : '<div class="empty" style="grid-column:1/-1">Tidak ada sumber yang cocok.</div>'}</div>`; $('#librarySearch').addEventListener('input', (event) => { state.query = event.target.value; renderLibrary(); }); $('#clearFilter').addEventListener('click', () => { state.query = ''; state.category = ''; renderLibrary(); }); bindContent(); }
function renderLab() {
  const selectable = textFiles(); const chosen = state.selected || selectable[0]; const defaultText = chosen ? chosen.content || chosen.preview : '';
  $('#content').innerHTML = `<div class="section-head"><div><span class="pill dark">Creative AI toolkit</span><h1>Prompt Lab</h1><p>Ambil satu sumber, tambahkan brief, lalu buat prompt siap salin.</p></div></div><div class="two-col"><section class="panel"><h2>Racik prompt</h2><p>Data asli tidak diubah. Hasil komposisi hanya tersimpan bila kamu memilih Simpan proyek.</p><div class="lab-toolbar"><div class="field"><label>Sumber prompt<select id="sourceSelect">${selectable.map((item) => `<option value="${item.id}" ${chosen && item.id === chosen.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}</select></label></div><div class="field"><label>Durasi<select id="durationSelect"><option>10 detik</option><option>30 detik</option><option>60 detik</option><option>90 detik</option></select></label></div><div class="field"><label>Rasio<select id="ratioSelect"><option>9:16 vertikal</option><option>16:9 landscape</option><option>1:1 square</option></select></label></div></div><label>Brief kreatif<textarea id="briefInput" class="editor" placeholder="Contoh: video satisfying tentang restorasi benda tua, hook cepat, visual sinematik…">${escapeHtml(defaultText)}</textarea></label><div class="lab-actions"><button id="generateButton" class="btn primary">✦ Buat prompt siap pakai</button><button id="saveButton" class="btn ghost">▣ Simpan proyek</button><button id="clearLab" class="btn ghost">Bersihkan</button></div></section><aside class="panel"><h2>Formula cepat</h2><p>Gunakan struktur ini untuk menjaga output tetap jelas dan konsisten.</p><ul class="hint-list"><li><b>Hook</b> Tarik perhatian pada 1–2 detik pertama.</li><li><b>Continuity</b> Tetapkan karakter, lokasi, cahaya, kamera, dan audio.</li><li><b>Timeline</b> Pecah aksi dalam beat pendek yang bisa divisualkan.</li><li><b>Safety</b> Hindari watermark, teks acak, anatomi rusak, dan gerak patah.</li></ul></aside></div><section class="panel" style="margin-top:18px"><div class="section-head" style="margin:0 0 14px"><div><h2>Output prompt</h2><p id="outputMeta">Belum ada output baru.</p></div><button id="copyOutput" class="btn small ghost">Salin</button></div><pre id="output" class="output">Klik “Buat prompt siap pakai” untuk menyusun brief dari sumber pilihanmu.</pre></section>`;
  $('#sourceSelect').addEventListener('change', async (event) => { state.selected = state.catalog.find((item) => item.id === event.target.value); const detail = await api(`/api/library/${event.target.value}`); $('#briefInput').value = detail.content; });
  if (chosen) api(`/api/library/${chosen.id}`).then((detail) => { if ($('#briefInput')) $('#briefInput').value = detail.content; }).catch(() => {});
  $('#generateButton').addEventListener('click', generatePrompt); $('#saveButton').addEventListener('click', saveProject); $('#clearLab').addEventListener('click', () => { $('#briefInput').value = ''; $('#output').textContent = 'Brief dibersihkan.'; }); $('#copyOutput').addEventListener('click', async () => { await navigator.clipboard?.writeText($('#output').textContent); $('#copyOutput').textContent = 'Tersalin ✓'; setTimeout(() => $('#copyOutput').textContent = 'Salin', 1400); });
}
function buildPrompt() { const source = state.selected || textFiles()[0]; const brief = $('#briefInput').value.trim(); const duration = $('#durationSelect').value; const ratio = $('#ratioSelect').value; return `ROLE\nYou are a senior AI creative director and prompt engineer.\n\nCREATIVE BRIEF\n${brief}\n\nPRODUCTION SETTINGS\n- Duration: ${duration}\n- Format: ${ratio}\n- Output: one continuous, production-ready video prompt\n\nSTRUCTURE\n1. Hook and visual setup\n2. Character / subject continuity\n3. Environment, lighting, palette, and texture\n4. Beat-by-beat action timeline\n5. Camera, lens, framing, and movement\n6. Motion, physics, and transitions\n7. Native audio, ambience, and synced sound effects\n8. Negative constraints: no watermark, no random text, no logo, no broken anatomy, no jitter, no unwanted scene changes\n\nSOURCE\nDerived from: ${source?.name || 'local prompt brief'}\nPreserve the original creative intent while making the result specific, visual, and ready to paste into an AI video or image tool.`; }
function generatePrompt() { const output = buildPrompt(); $('#output').textContent = output; $('#outputMeta').textContent = `Dibuat ${new Date().toLocaleTimeString('id-ID')} · struktur 8 bagian`; }
function saveProject() { const title = ($('#briefInput').value.trim().split(/\n/)[0] || 'Proyek tanpa judul').slice(0, 70); const project = { id: crypto.randomUUID?.() || String(Date.now()), title, source: state.selected?.name || 'Sumber lokal', prompt: buildPrompt(), savedAt: new Date().toISOString() }; state.projects.unshift(project); localStorage.setItem('prompt-studio-projects', JSON.stringify(state.projects.slice(0, 30))); $('#saveButton').textContent = 'Tersimpan ✓'; setTimeout(() => $('#saveButton').textContent = '▣ Simpan proyek', 1400); }
function renderProjects() { $('#content').innerHTML = `<div class="section-head"><div><span class="pill dark">Browser storage</span><h1>Proyek tersimpan</h1><p>Draft hasil Prompt Lab yang disimpan di perangkat ini.</p></div><button class="btn primary small" data-route-action="lab">+ Proyek baru</button></div>${state.projects.length ? `<div class="grid">${state.projects.map((project) => `<article class="card source-card"><span class="tag">Draft prompt</span><h3>${escapeHtml(project.title)}</h3><p>${escapeHtml(project.source)} · ${new Date(project.savedAt).toLocaleDateString('id-ID')}</p><div class="card-foot"><button class="text-btn" data-project-id="${project.id}">Buka di Lab →</button><button class="text-btn" data-delete-project="${project.id}">Hapus</button></div></article>`).join('')}</div>` : '<div class="empty">Belum ada proyek. Mulai dari Prompt Lab lalu simpan draft pertamamu.</div>'}`; bindContent(); document.querySelectorAll('[data-delete-project]').forEach((button) => button.addEventListener('click', () => { state.projects = state.projects.filter((item) => item.id !== button.dataset.deleteProject); localStorage.setItem('prompt-studio-projects', JSON.stringify(state.projects)); renderProjects(); })); document.querySelectorAll('[data-project-id]').forEach((button) => button.addEventListener('click', () => { const project = state.projects.find((item) => item.id === button.dataset.projectId); navigate('lab'); setTimeout(() => { $('#briefInput').value = project.prompt; $('#output').textContent = project.prompt; }, 50); })); }
function renderUpdates() { $('#content').innerHTML = `<div class="section-head"><div><span class="pill dark">Local release notes</span><h1>Update workspace</h1><p>Catatan implementasi pusat kreatif lokal.</p></div></div><div class="timeline"><article class="card update-card"><p class="meta">Versi lokal · sekarang</p><h3>RYULAB PROMPT STUDIO</h3><ul><li>Katalog otomatis membaca sumber teks dari folder induk.</li><li>Prompt Lab menyusun brief, durasi, dan rasio menjadi prompt terstruktur.</li><li>File biner ditahan sebagai metadata dan tidak pernah dieksekusi.</li></ul></article><article class="card update-card"><p class="meta">Dasar rekonstruksi · teramati</p><h3>Workspace berorientasi materi</h3><p>UI memakai pola sidebar member, topbar, kartu materi, progres, navigasi hash, dan area bantuan yang teramati pada situs referensi. Konten kreatifnya berasal dari folder lokal, bukan dari aset privat situs.</p></article></div>`; }
function renderHelp() { $('#content').innerHTML = `<div class="section-head"><div><span class="pill dark">Kami bantu</span><h1>Bantuan</h1><p>Catatan penggunaan dan batasan lokal.</p></div></div><div class="two-col"><section class="panel"><h2>Alur cepat</h2><ol><li>Masuk di halaman lokal.</li><li>Buka Semua sumber untuk mencari prompt.</li><li>Klik Buka pada sumber teks untuk membaca isi lengkap.</li><li>Kirim sumber tersebut ke Prompt Lab.</li><li>Buat prompt, salin, lalu simpan sebagai proyek bila perlu.</li></ol><p>Server hanya membaca folder. Tidak ada file yang diubah.</p></section><section class="panel"><h2>Batasan aman</h2><ul class="hint-list"><li><b>PDF / ZIP</b> Ditampilkan sebagai metadata karena tidak aman untuk dieksekusi atau diubah otomatis.</li><li><b>AI eksternal</b> Belum dipanggil. Prompt Lab bekerja offline dengan template lokal.</li><li><b>Login</b> Validasi dilakukan di server localhost menggunakan hash.</li></ul></section></div>`; }
async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  if (!copied) throw new Error('Clipboard tidak tersedia.');
}
async function openSource(id) {
  const data = await api(`/api/library/${id}`);
  const content = data.content || '';
  $('#content').innerHTML = `<section class="card detail-panel">${sourceThumb(data, true)}<a class="back-link" href="#/library">← Kembali ke katalog</a><div class="section-head" style="margin-top:0"><div><span class="pill dark">${escapeHtml(data.kind)} · ${escapeHtml(data.category)}</span><h1>${escapeHtml(data.name)}</h1><p>${escapeHtml(data.path)} · ${formatBytes(data.bytes)}</p></div><div class="detail-actions"><button class="btn ghost" id="copySource">Salin teks</button><button class="btn primary" id="useInLab">Gunakan di Prompt Lab →</button></div></div><pre id="sourceBody" class="source-body">${escapeHtml(content)}</pre></section>`;
  $('#copySource').addEventListener('click', async () => {
    const button = $('#copySource');
    try {
      await copyText(content);
      button.textContent = 'Tersalin ✓';
    } catch {
      button.textContent = 'Salin gagal';
    }
    setTimeout(() => { button.textContent = 'Salin teks'; }, 1600);
  });
  $('#useInLab').addEventListener('click', () => { state.selected = state.catalog.find((item) => item.id === id); navigate('lab'); });
}
function bindContent() { document.querySelectorAll('[data-open-source]').forEach((button) => button.addEventListener('click', () => openSource(button.dataset.openSource))); document.querySelectorAll('[data-route-action]').forEach((button) => button.addEventListener('click', () => navigate(button.dataset.routeAction))); }
init();
