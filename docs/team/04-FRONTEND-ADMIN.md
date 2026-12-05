# Tugas 04 — Frontend Engineer | Admin Console, Moderation & Dashboard

> **Repo utama:** `FP-Pemrograman-Web-FE`  
> **Branch:** **tanyakan ke operator**; nama pribadi langsung (bukan `anggota/nama`).  
> **Baca dulu:** `/PROJECT.md`, `AGENTS.md`, frontend API types/endpoints, dan OpenAPI BE.

## 0. WAJIB DIBACA CODING AGENT — BRANCH & GIT WORKFLOW

- Identitas peran dokumen: **04 (Frontend Admin); nama branch pribadi WAJIB ditentukan oleh operator**.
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

Membangun **seluruh UI administratif** Jaga Parkir untuk admin pemerintah **simulasi**: master data jukir/KTA/penempatan, lokasi dan tim, review laporan, penolakan duplikat, publikasi informasi, penugasan, tindak lanjut, dan dashboard. Integrasi auth/client global dimiliki anggota 03; backend auth dan API dimiliki Ode/anggota 02.

## 2. Ownership anti-konflik

**PIC:** `src/features/admin/**` (termasuk pages, components, hooks, state lokal, API adapter lokal yang memakai shared client, styles lokal) dan tes terkait admin. Boleh membuat `src/features/admin/index.ts` atau router export untuk integrasi.

**Jangan edit tanpa izin anggota 03:** `src/App.tsx`, root router, `src/main.tsx`, `src/api/client.ts`, `src/api/endpoints.ts`, `src/types/api.ts`, global CSS/theme, common auth store. Jangan duplikasi login/CSRF logic. Jangan edit backend, Prisma, atau OpenAPI; ajukan request ke Ode.

## 3. Backlog terurut

### A. Admin shell dan state UI

- [ ] Layout admin dengan sidebar/header, breadcrumb, mobile responsive, status loading/empty/error/forbidden.
- [ ] Route hanya untuk sesi dengan role `ADMIN` sesuai auth context shared; route guard hanya UI, BE menegakkan RBAC.
- [ ] Ekspor admin route/component agar anggota 03 yang memasang di router bersama.
- [ ] Shared API client dengan cookie dan CSRF dipakai untuk semua mutasi; tidak membuat fetch langsung yang melewati auth handling.

### B. Master data (API dari Ode)

- [ ] Halaman kategori, lokasi parkir, jukir, kartu KTA, periode penempatan, dan tim sesuai cakupan OpenAPI.
- [ ] Listing/filter/sort/pagination server-side; form create/edit/nonaktifkan sesuai izin dan schema.
- [ ] Validasi field, tanggal KTA, status penempatan, lokasi, dan kapasitas tim dengan error state yang sesuai.
- [ ] Visual jelas bahwa seluruh data adalah **SIMULASI** dan bukan verifikasi resmi.
- [ ] Jangan tampilkan tombol hapus permanen jika API hanya menyetujui nonaktif/soft-delete.

### C. Moderasi laporan dan duplikat (API dari BE 02)

- [ ] List detail laporan untuk admin dengan filter status, waktu, kategori, lokasi.
- [ ] Lihat bukti privat hanya melalui alur akses terotorisasi dan URL sementara, tidak memuat storage key dalam UI/public route.
- [ ] Tombol action sesuai state machine: review, verifikasi, penolakan. Sembunyikan aksi tidak sah berdasarkan status, namun backend tetap validator utama.
- [ ] Saat menolak dengan alasan `DUPLIKAT`, UI wajib memilih/menampilkan rujukan laporan kanonis yang valid; kejadian berulang bukan otomatis duplikat.
- [ ] Tampilkan riwayat status/audit yang aman sesuai admin DTO.

### D. Publikasi lokasi dan teks

- [ ] Kelola `publishLocation=false` default, persetujuan/pencabutan melalui `PATCH /reports/{id}/publication`.
- [ ] Form wajib alasan dan `publicDescription` yang telah dimoderasi, bukan langsung menyalin deskripsi mentah ke publik.
- [ ] Jelaskan bahwa pin publik hanya tampil setelah status eligible **dan** admin menyetujui publikasi.
- [ ] Perubahan publikasi tidak boleh mengubah koordinat asli maupun status penanganan.
- [ ] Tampilkan preview informasi yang **benar-benar akan terlihat publik**, tanpa PII/foto asli/EXIF/key storage.

### E. Penugasan dan tindak lanjut

- [ ] Pilih tim dan lihat kapasitas saat ini; tampilkan konflik kapasitas/penugasan, mis. HTTP 409, tanpa membuat duplikasi manual di FE.
- [ ] Status penugasan, mulai tindak lanjut dan resolusi mengikuti urutan state machine.
- [ ] Unggah `evidenceFile` tindak lanjut **maks. 10 MiB**, JPEG/PNG/WebP, sesuai kontrak.
- [ ] Hasil tindakan, catatan, waktu, histori, loading dan recoverable error.

### F. Dashboard admin

- [ ] Gunakan **API agregasi**, bukan menghitung dari 10 item halaman pertama atau membuat chart static dari seed.
- [ ] Ringkasan total laporan, distribusi status, kategori, tren waktu, kasus berulang, workload tim mengikuti OpenAPI yang ada.
- [ ] Perjelas filter tanggal/status; angka null/empty tidak ditafsirkan 0 tanpa alasan.
- [ ] Saat API belum tersedia, boleh gunakan fixture UI berlabel `mock` dan mudah diganti; jangan klaim dashboard live.

## 4. Kontrak/koordinasi

- API master data + verification: Ode.
- API reports, publication, assignment, resolve, stats: BE 02.
- Client auth, single-flight CSRF, root router, shared components: FE 03.
- **Tidak ada endpoint baru boleh diasumsikan**: cocokkan `docs/openapi.yaml` backend dan DTO `src/types/api.ts`. Jika butuh penyesuaian, kirim proposal beserta layar/field yang membutuhkan perubahan ke pemilik kontrak.
- Role admin hanya pada demo/stub yang sesuai kontrak; jangan simpan privilege boolean hardcoded di localStorage.

## 5. Acceptance tests

- [ ] User non-admin tidak dapat masuk halaman admin via route guard, dan response 403 BE ditangani tanpa leak.
- [ ] CRUD master data menampilkan validasi, loading/empty/error, data sumber simulasi, dan pagination.
- [ ] Tombol status mengikuti state machine dan tidak membuat status yang tidak mungkin.
- [ ] Penolakan duplikat meminta referensi kanonis; kejadian baru pada lokasi sama tidak otomatis ditolak.
- [ ] Publikasi membutuhkan alasan, dapat dicabut, mengubah hanya field publikasi, menampilkan preview tanpa data privat.
- [ ] Penugasan menangani 409 kapasitas dan konflik; tidak menggandakan action saat double-click.
- [ ] Bukti admin menerima file <=10 MiB dan menolak file di luar batas/format.
- [ ] Dashboard memanggil agregat benar dan memisahkan mock/live.
- [ ] Tampilan admin dapat digunakan pada mobile, aksesibilitas form/tabel terjaga.
- [ ] `npm run typecheck` dan `npm run build` PASS, screenshot dan langkah demo tersedia.

## 6. Deliverable dan PR

Pisahkan menjadi PR: (1) admin shell + contracts, (2) master data forms, (3) moderasi + publication, (4) assignment/resolve, (5) dashboard. **Hindari perubahan root FE**; kirim export dan catatan route ke anggota 03 untuk pemasangan.

Tiap PR harus berisi screenshot, daftar endpoint live/mock, hasil tes, error states, dan dependensi dengan BE. Jangan push ke `main` atau merge sendiri tanpa approval ketua.

**Definition of Done mengikuti `/PROJECT.md`.**
