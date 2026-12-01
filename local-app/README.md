# RYULAB PROMPT STUDIO

Pusat kreatif AI lokal berbasis data folder `masterprompt`.

Branding menggunakan logo lokal `ryulab logo.png` dari folder `local-app`.

## Jalankan

```powershell
cd C:\Users\RYU\OneDrive\Desktop\masterprompt\local-app
npm start
```

Buka `http://127.0.0.1:4173`.

Untuk Windows, klik dua kali file `JALANKAN-PROMPT-STUDIO.bat` di folder `local-app`. File tersebut memeriksa Node.js, membuka browser, lalu menjalankan server.

## GitHub Pages

Dataset static untuk deployment dibuat saat server lokal aktif:

```powershell
npm run build:static
```

Workflow `.github/workflows/pages.yml` mempublikasikan `local-app/public` ke GitHub Pages setiap push ke branch `main`. Login pada GitHub Pages adalah gate sisi-klien untuk akses UI, bukan autentikasi server; jangan gunakan untuk melindungi data rahasia.
- Setiap prompt pada katalog memiliki thumbnail visual berdasarkan tema agar fungsi prompt lebih mudah dipahami.


## Thumbnail hyper-realistic

Katalog memakai aset `.webp` lokal bila tersedia. Jika belum ada aset, kartu memakai SVG motion graphics generatif berdasarkan tema dan mendukung reduced-motion.

```powershell
node generate-thumbnails.mjs --prompts-only
$env:THUMBNAIL_API_KEY = "API_KEY_PROVIDER_GAMBAR"
node generate-thumbnails.mjs --limit=3
```

Endpoint default memakai format API image-generation yang kompatibel dengan OpenAI. Ubah `THUMBNAIL_API_URL` dan `THUMBNAIL_MODEL` bila provider berbeda. Hasil disimpan di `public/thumbnails`; server otomatis menampilkannya pada katalog.

Fallback SVG tetap berjalan offline dan tidak memakai API gambar.

## Catatan desain

- Server membaca katalog sumber secara read-only dari folder induk.
- File teks dapat dicari, dibuka, disalin, dan dipakai sebagai bahan Prompt Lab.
- PDF, ZIP, executable, dan skill biner hanya ditampilkan sebagai metadata; tidak dieksekusi.
- Kredensial login lokal dibandingkan sebagai hash SHA-256. Nilai asli tidak disimpan di source code.
- UI mengikuti pola yang teramati dari situs referensi: sidebar member, topbar, kartu materi, progres, dan navigasi hash.
- Ini implementasi lokal mandiri, bukan salinan aset privat atau integrasi API eksternal.
