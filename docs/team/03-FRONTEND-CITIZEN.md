# Tugas 03 — Frontend Engineer | Masyarakat, Auth UI, Peta & Shared FE

> **Repo utama:** `FP-Pemrograman-Web-FE`  
> **Branch:** **tanyakan ke operator**; nama pribadi langsung (bukan `anggota/nama`).  
> **Baca dulu:** `/PROJECT.md`, `AGENTS.md`, `src/types/api.ts`, `src/api/endpoints.ts`, `src/api/client.ts`, `src/constants/domain.ts`, dan OpenAPI BE.

## 0. WAJIB DIBACA CODING AGENT — BRANCH & GIT WORKFLOW

- Identitas peran dokumen: **03 (Frontend Citizen); nama branch pribadi WAJIB ditentukan oleh operator**.
- **Sebelum mengubah file, wajib menanyakan nama branch pribadi jika belum diberikan eksplisit dalam task aktif**, mengonfirmasi peran dan tugas, lalu memeriksa `git status`/`origin/main` dalam mode read-only. Jika branch belum ada, minta izin membuatnya dari `origin/main`; jika dirty/divergen, STOP. **Dilarang coding di `main`.**
- **Ikuti `/PROJECT.md` §0 dan §8 secara penuh:** scan → konfirmasi branch & task → preflight → rencana & izin implementasi → implementasi → testing & audit → laporan → **izin commit/push/PR** → commit pada branch pribadi → push tanpa force → PR ke `main` → **berhenti sebelum merge** → setelah merged, sinkronisasi aman.
- **Jangan menganggap instruksi kerja otomatis mengizinkan commit/push/PR atau merge.** Jika owner sudah memberi izin eksplisit dalam task saat ini, ikuti izin tersebut tanpa bertanya ulang.
- Saat agent baru memindai repo dan belum mendapat nama branch, pertanyaan wajib: **“Nama branch pribadi Anda untuk repository ini apa, dan modul yang ingin dikerjakan sekarang apa? Jika branch itu belum ada, apakah saya boleh membuatnya dari `origin/main` terbaru?”**
- Semua hasil tes harus dilaporkan sesuai yang benar-benar dieksekusi. PR harus memuat file berubah, tes, risiko, status endpoint live/mock, dan reviewer ketua. Jika `gh` tidak tersedia, berikan URL compare GitHub untuk dibuat manual.

### Setup lokal & perubahan setelah PR di-merge

- **Clone kedua repo BE dan FE** jika belum ada (dengan izin operator); lihat `PROJECT.md` §3.1. Untuk peran ini **FE adalah repo utama**, dan **BE adalah repo pendamping read-only** kecuali ada tugas lintas repo yang disetujui Ode. Tidak perlu membuat branch pribadi di repo pendamping.
- Agent **wajib meminta nama branch pribadi di FE** sebelum membuat atau berpindah branch; jangan mengubah `main`.
- Setelah Ode mengumumkan merge PR di grup, jalankan `git fetch origin` pada repo yang berubah, update `main` dengan `git pull --ff-only origin main` saat working tree aman, lalu pada branch pribadi di repo utama gunakan `git merge main` bila repo utama tersebut berubah. Periksa konflik dan jalankan ulang tes. **Tidak perlu fetch setiap menit**; cek saat mulai sesi kerja, setelah pengumuman merge, dan sebelum PR.
- Follow `PROJECT.md` §8 Fase E–F untuk langkah lengkap, pesan pengumuman, konflik, dan GitHub notification; `git fetch` tidak otomatis memperbarui source lokal.

## 1. Misi

Membangun pengalaman publik dan masyarakat: register/login, cek data simulasi jukir/lokasi, melapor dengan foto dan titik lokasi, melihat laporan milik sendiri. **Kamu juga PIC integrasi shared frontend**: client API, navigasi/router, session provider, layout umum, dan pemasangan halaman admin dari anggota 04.

Frontend belum perlu menunggu seluruh BE selesai. Untuk endpoint yang belum live, gunakan mock adapter terpisah yang mengikuti DTO kanonis, mudah dinonaktifkan; label mock harus jelas.

## 2. Batas ownership

**Utama:** `src/features/auth/**`, `src/features/citizen/**`, komponen umum `src/features/shared/**`. Koordinator untuk `src/App.tsx`, `src/main.tsx`, `src/api/client.ts`, `src/api/endpoints.ts`, `src/types/api.ts`, `src/constants/domain.ts`, routing dan style global.

**Area anggota 04:** `src/features/admin/**` — jangan ubah implementasi di dalamnya. Integrasikan dengan import/route export yang disepakati. Jika file di atas belum ada, gunakan pola folder kompatibel dengan struktur aktual dan komunikasikan perubahan shared.

Jangan mengubah backend/OpenAPI/Prisma; laporkan mismatch ke Ode dengan contoh DTO yang tidak selaras.

## 3. Backlog terurut

### A. Shared FE + sesi login

- [ ] Buat struktur router (publik, masyarakat, admin) dan layout umum/responsif; rute admin dipasang melalui export modul anggota 04.
- [ ] Integrasikan API same-origin `/api/v1`; Vite proxy `/api` tetap ke Express saat development, jangan menduplikasi prefix URL.
- [ ] Implementasikan register, login, logout, status `/auth/me`, loading initial session, dan handling 401/403/429.
- [ ] Gunakan cookie sesi `jp_session` yang **HttpOnly**; jangan membaca JWT dari JS, jangan menaruh JWT di localStorage.
- [ ] Token CSRF lewat `GET /auth/csrf` JSON + `X-CSRF-Token` pada seluruh request mutasi. Gunakan **single-flight** agar dua komponen tidak melakukan refresh bersamaan; pahami rotasi token setelah auth.
- [ ] Route guard hanyalah UX; backend tetap sumber otorisasi. Jangan menganggap keberadaan menu/admin URL cukup untuk keamanan.
- [ ] Koordinasikan kontrak shared client dan exports kepada anggota 04 sebelum mereka mengintegrasikan admin mutation.

### B. Katalog publik dan verifikasi jukir

- [ ] Halaman pencarian berdasarkan ID/kode, nama, lokasi; filter/sort/pagination, loading/empty/error.
- [ ] Detail jukir/lokasi dan hasil verifikasi administratif berdasar KTA serta penempatan. Tampilkan label **DATA SIMULASI**.
- [ ] Hindari label "ilegal" dari hasil `TIDAK_DITEMUKAN` atau `TERDAFTAR_LOKASI_LAIN`.
- [ ] Gunakan endpoint `/parking-locations`, `/attendants`, dan endpoint verifikasi **persis dari OpenAPI**, bukan URL yang ditebak.

### C. Form laporan masyarakat

- [ ] Field sesuai kontrak: kategori, waktu kejadian, judul/uraian bila diminta schema, lokasi, `locationSource`, keterangan lokasi, konfirmasi titik final, foto.
- [ ] Unggah `evidenceFiles` **1–3 foto** JPEG/PNG/WebP; maksimal **10 MiB per file**. Validasi dan preview; pesan kesalahan yang membantu. Jangan anggap validasi FE mengganti BE.
- [ ] Jika mengambil foto dari kamera: coba GPS perangkat dengan persetujuan; jika galeri: coba GPS EXIF **sebelum kompresi/pemrosesan**.
- [ ] Fallback GPS perangkat/manual dan peta Leaflet draggable pin; juga izinkan input lat/lon dan keterangan tambahan.
- [ ] Setelah pengguna mengubah posisi manual, flag user override harus mencegah hasil GPS/EXIF berikutnya menimpa lokasi.
- [ ] Lokasi akhir **harus dikonfirmasi pengguna**. Jika izin GPS ditolak atau EXIF kosong, laporan tetap bisa dikirim via manual.
- [ ] Kirim form multipart menurut field kontrak, tampilkan progres/pending, error 413/401/403/409/422 dan hasil sukses (kode laporan).
- [ ] Jika endpoint belum tersedia, mock harus jelas dan tidak pernah membuat data palsu seolah tersimpan.

### D. My Reports dan peta publik

- [ ] Daftar dan detail laporan **milik user**, status timeline, kategori, waktu, map sesuai akses owner.
- [ ] Peta publik hanya pakai DTO `PUBLIC`: `publishLocation=true` dan status memenuhi syarat; jangan memanfaatkan API owner/admin atau menyimpan koordinat privat dalam state publik.
- [ ] Tampilkan `publicDescription` jika tersedia, jangan deskripsi mentah pada halaman publik.
- [ ] Empty/loading/error states, mobile layout, aksesibilitas keyboard dan label form.

## 4. Tanggung jawab integrasi FE bersama

- [ ] Sediakan `apiFetch` atau abstraksi sejenis yang menangani base URL, cookie, CSRF, JSON/multipart, response error dan `204`.
- [ ] Sepakati route contract dengan anggota 04, misalnya admin mengekspor `AdminRoutes` atau komponen `AdminApp` tanpa mengubah root router.
- [ ] Berikan pola shared UI (button, form feedback, status badge, table) agar admin konsisten tanpa harus edit file global bersama.
- [ ] Review PR FE 04 terkait shared UI/client; konflik router dan client diselesaikan oleh PIC FE 03 dengan persetujuan.

## 5. Acceptance tests

- [ ] Auth UI menangani sukses/gagal, refresh, logout, CSRF rotasi dan rate limit tanpa token di storage.
- [ ] Pencarian jukir dan lokasi dengan pagination, label simulasi, empty state, mismatch KTA yang netral.
- [ ] Form menerima 1–3 foto <=10 MiB/file; menolak 0, 4, ukuran berlebih/tipe salah; foto admin bukan tugas ini.
- [ ] Simulasi kamera/galeri/GPS manual, izin ditolak, EXIF kosong, dan **manual override tidak tertimpa**.
- [ ] My Reports hanya tampil berdasarkan DTO owner; peta publik tidak mengungkap data privat.
- [ ] Responsif mobile dan keyboard accessible, error state jelas, tidak ada ketergantungan env lokal wajib agar halaman hidup.
- [ ] `npm run typecheck` dan `npm run build` lulus; tes UI untuk form/CSRF bila tool tersedia.
- [ ] Demo membedakan API live dari mocks.

## 6. Dependensi/handoff

Dari Ode: auth P4, katalog lokasi/jukir, verifikasi API dan keputusan OpenAPI. Dari BE 02: report create/multipart, list/detail, kebijakan publikasi, error code. Ke anggota 04: auth/session client + admin route mount + shared UI serta pola fetch. **Jangan meminta anggota 04 membuat duplikat API client atau auth state.**

## 7. Deliverable bertahap dan PR

1. Layout + shared client + auth UI.
2. Cari jukir/lokasi dan verifikasi.
3. Form foto + geolocation + peta.
4. Laporan saya + peta publik dan integrasi live.

Setiap PR mencantumkan screenshot desktop/mobile, tes, route/endpoint, daftar mocks belum live, dan dependensi blokir.

**Definition of Done mengikuti `/PROJECT.md`.**
