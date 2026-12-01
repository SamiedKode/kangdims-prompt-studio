# Analisis folder dan rekonstruksi lokal

## Cakupan folder

Server membaca folder induk secara rekursif dengan mode read-only, mengecualikan `local-app` sendiri agar hasil katalog tidak mengganda. Snapshot katalog saat verifikasi:

- 94 file sumber
- 84 file teks yang dapat dibaca langsung
- 10 file opaque: 2 PDF, 6 ZIP, 1 `.skill` biner, dan 1 executable
- Format terbanyak: 82 `.txt`, 1 `.rtf`, 1 `.md`

Koleksi yang diproyeksikan dari nama file dan isi ringkasan:

| Koleksi | Jumlah |
|---|---:|
| Video & Cinematic | 32 |
| Skills & Systems | 16 |
| Animals & Wildlife | 15 |
| Craft & DIY | 11 |
| Story & Education | 9 |
| ASMR & Satisfying | 8 |
| Lainnya | 3 |

Klasifikasi adalah indeks navigasi, bukan klaim semantik sempurna. Isi prompt tetap ditampilkan apa adanya pada halaman detail dan Prompt Lab.

## Pola isi yang ditemukan

- Banyak prompt memakai alur bertahap: ide → daftar konsep → pilihan pengguna → prompt video final.
- Struktur berulang: visual style, karakter/objek, lingkungan, timeline per detik, kamera, gerak, audio, continuity, dan negative constraints.
- Skill Seedance menekankan kesinambungan antarscene, quality control, pengambilan end frame, dan merge otomatis.
- Prompt fitness dan family memakai character/style lock untuk menjaga identitas visual.
- Prompt puzzle/craft/ASMR menekankan hook cepat, visual yang mudah dibaca, dan payoff satisfying.

## Observasi situs referensi dengan REA

Evidence controlled browser:

- `ev_f6f1a895b324f09826f0b26b10dbb63e83128c9248d054821080342ce6aaae56`: halaman login publik memiliki logo, heading member, dua field, tombol masuk, bantuan kode, dan link admin.
- `ev_22efbc11aba2749d91057cec0dae1e3de0e3acba1a88e8f8bd01ea5a30c76db8`: setelah login, struktur member teramati dengan sidebar, topbar, daftar materi 11 item, progres, hero, lesson article, bonus, update, dan bantuan.
- `ev_72dd85c77bf9f3e17865d40370c7a9f1e7d0f33fb5cf22074bbf842f452ac28b`: navigasi hash dan perpindahan menu/lesson diamati melalui aksi browser terkontrol.
- `ev_9880634996314710f5b9a43297ee918cf3b2e852cd318c2ca83e3cf9cca45586`: login localhost, shell workspace, Prompt Lab, penyusunan output, dan struktur aksesibilitas lolos smoke test tanpa console/page error.
- `ev_e21d8c58d7f6cf7ad16aafd7d64613a808452720284b16807ab26c3afbbc9610`: alur katalog → detail sumber → gunakan di Prompt Lab → generate prompt terverifikasi.

Rekonstruksi meniru pola layout yang teramati—sidebar gelap, topbar, pill, hero, kartu, progress, navigasi hash—dengan branding dan konten baru dari folder lokal. Aset privat, token, script, dan endpoint situs referensi tidak disalin.

## Batasan

- PDF, ZIP, executable, dan skill biner tidak dieksekusi. Aplikasi hanya menampilkan metadata untuk file tersebut.
- Prompt Lab adalah komposer lokal berbasis template; belum memanggil model AI eksternal.
- Login localhost adalah gate lokal untuk penggunaan workspace, bukan autentikasi produksi.

## Thumbnail hyper-realistic

`generate-thumbnails.mjs` membuat manifest prompt visual dari 94 sumber dan dapat mengirim prompt tersebut ke provider image-generation yang kompatibel dengan format OpenAI. Hasil `.webp` disimpan lokal di `public/thumbnails` menggunakan key SHA-256 dari path sumber. Server hanya mengiklankan aset yang benar-benar ada; UI memakai SVG motion graphics generatif sebagai fallback jika aset belum dibuat. Pada snapshot ini manifest sudah dibuat, tetapi gambar belum digenerate karena tidak ada API key provider di environment.
