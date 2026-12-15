# Jaga Parkir Frontend

Aplikasi web untuk melaporkan dan memantau dugaan pelanggaran parkir di Surabaya. Frontend memakai React, React Router, dan Tailwind CSS, lalu berbicara dengan Express API dan PostgreSQL. Proyek akademik mata kuliah Pemrograman Web. Seluruh nama, lokasi, dan laporan adalah data simulasi, bukan data resmi.

| Bagian | Tautan |
| --- | --- |
| Frontend | https://github.com/o-deraa/FP-Pemrograman-Web-FE |
| Backend | https://github.com/o-deraa/FP-Pemrograman-Web-BE |
| Database | Neon PostgreSQL, project development terpisah dari data produksi |
| Penyimpanan foto | Neon Object Storage, bucket privat |

## Kelompok

| No | Nama | NRP | Peran |
| --- | --- | --- | --- |
| 1 | Dewa Ngakan Gede Wira Adhimukti | 5027251063 | Team Lead, Backend Lead, QA |
| 2 | Ahmad Rabbani Fata | 5027241046 | Frontend React, Public Frontend |
| 3 | Muhammad Hugo Rayandra E | 5027251076 | Backend Reports |
| 4 | Dian Piramidiana Rachmatika | 5027251031 | Admin Frontend |

## Ringkasan analisis

**Pengguna**

1. Masyarakat pelapor: membuat laporan dugaan pelanggaran, melampirkan 1 sampai 3 foto, dan memantau status laporan sendiri.
2. Admin: meninjau, memutuskan, menugaskan tim, mencatat tindak lanjut, dan menyelesaikan laporan.
3. Pengunjung tanpa akun: melihat peta dan daftar laporan yang sudah dipublikasikan.

**Masalah**

Laporan parkir liar di Surabaya sering tersebar di banyak kanal dan tidak terlacak. Pelapor tidak tahu laporannya diproses atau tidak, sementara petugas tidak punya antrean kerja yang rapi, bukti yang terverifikasi, dan catatan tindak lanjut.

**Hasil yang ingin dicapai**

Satu alur laporan yang dapat diaudit dari DIAJUKAN sampai SELESAI atau DITOLAK, dengan bukti foto tersimpan privat, riwayat status yang tidak bisa dilompati, penugasan tim yang dibatasi kapasitasnya, dan dashboard yang selalu menampilkan kondisi terbaru.

## 1. Proses bisnis

### Alur status

```mermaid
flowchart TD
  A[DIAJUKAN] -->|admin meninjau| B[DITINJAU]
  B -->|bukti memadai| C[TERVERIFIKASI]
  B -->|tidak memenuhi syarat| R[DITOLAK]
  C -->|admin menugaskan tim| D[DITUGASKAN]
  D -->|tim mulai bekerja| E[DITINDAKLANJUTI]
  E -->|bukti tindak lanjut| F[SELESAI]
```

Percabangan keputusan berada di DITINJAU: laporan dapat menjadi TERVERIFIKASI atau DITOLAK. DITOLAK dengan alasan DUPLIKAT wajib menunjuk satu laporan kanonis yang sudah terverifikasi. Tidak ada status DIGABUNGKAN.

### Tindakan yang diizinkan pada setiap status

| Status | Pelapor | Admin | Status berikutnya |
| --- | --- | --- | --- |
| DIAJUKAN | Ubah isi laporan, hapus lunak laporan sendiri | Tinjau laporan | DITINJAU |
| DITINJAU | Tidak ada | Terima atau tolak dengan alasan | TERVERIFIKASI atau DITOLAK |
| TERVERIFIKASI | Tidak ada | Atur publikasi, tugaskan satu atau beberapa tim | DITUGASKAN |
| DITUGASKAN | Tidak ada | Mulai tindak lanjut | DITINDAKLANJUTI |
| DITINDAKLANJUTI | Tidak ada | Selesaikan dengan ringkasan dan foto bukti | SELESAI |
| SELESAI | Tidak ada | Tidak ada, status akhir | - |
| DITOLAK | Tidak ada | Tidak ada, alasan dan rujukan duplikat terlihat | - |

Aturan transisi ditegakkan di backend, bukan hanya dengan menyembunyikan tombol. Setiap perubahan status menulis satu baris `ReportStatusLog` berisi aktor, status asal, status tujuan, dan catatan.

## 2. Database relasional

PostgreSQL dipakai melalui Prisma. Skema dan migrasi berada di repositori backend (`prisma/schema.prisma`, `prisma/migrations/`).

```mermaid
erDiagram
  User ||--o{ Report : melaporkan
  User ||--o{ ReportStatusLog : mencatat
  ReportCategory ||--o{ Report : mengategorikan
  ParkingLocation |o--o{ Report : lokasi
  ParkingAttendant |o--o{ Report : disebut
  Report ||--o{ ReportEvidence : memiliki
  Report ||--o{ ReportStatusLog : memiliki
  Report ||--o{ ReportTeamAssignment : ditugaskan
  Team ||--o{ ReportTeamAssignment : menangani
  ParkingAttendant ||--o{ AttendantAssignment : ditempatkan
  ParkingLocation ||--o{ AttendantAssignment : menampung
  ParkingAttendant ||--o{ AttendantCard : memiliki
  Report ||--o{ EnforcementAction : tindakan
```

**Relasi induk dan detail**

- `Report` ke `ReportEvidence`: satu laporan memiliki 1 sampai 3 foto bukti.
- `Report` ke `ReportStatusLog`: satu laporan memiliki banyak catatan riwayat status.
- `Report` ke `EnforcementAction`: satu laporan selesai memiliki catatan tindak lanjut.

**Relasi banyak ke banyak melalui tabel penghubung**

- `Report` dan `Team` dihubungkan oleh `ReportTeamAssignment`, dengan kunci unik gabungan `(reportId, teamId)`. Satu tim dapat menangani banyak laporan pada waktu berbeda.
- `ParkingAttendant` dan `ParkingLocation` dihubungkan oleh `AttendantAssignment` yang menyimpan rentang waktu penempatan. Lokasi jukir adalah penempatan tercatat, bukan pelacakan GPS.

**Migrasi dan data awal**

```bash
npx prisma migrate deploy
ALLOW_DEMO_SEED=yes npx tsx scripts/seed-demo.ts --apply --confirm-wipe --confirm-reset
```

Seed deterministik mengisi 13 akun, 8 kategori, 12 lokasi, 4 tim, 24 jukir dengan kartu, 56 laporan, 200 riwayat status, 24 penugasan tim, 30 penempatan, dan 119 bukti foto. Pemeriksaan invarian dijalankan dengan `npx tsx scripts/check-demo-seed.ts`.

## 3. Aturan bisnis dan transaksi basis data

Tiga aturan utama diterapkan di backend:

1. **Batasi perpindahan status.** Setiap aksi memakai `updateMany` bersyarat `where: { id, status: <status asal> }` di dalam transaksi. Jika jumlah baris yang berubah nol, aksi ditolak dengan `409 INVALID_STATUS_TRANSITION`. Contohnya tinjauan hanya berjalan dari DIAJUKAN, dan penyelesaian hanya dari DITINDAKLANJUTI. Lihat `src/modules/reports/prisma-store.ts`.
2. **Periksa batas dari data tersimpan.** Kapasitas tim dibaca dari kolom `Team.maxActiveAssignments`, bukan angka global di kode. Di dalam transaksi, tim dikunci dengan `SELECT ... FOR UPDATE`, jumlah penugasan aktif dihitung, dan permintaan ditolak dengan `409 TEAM_CAPACITY_EXCEEDED` bila batas tercapai.
3. **Cegah tindakan ganda atau bertentangan.** Penugasan hanya untuk laporan TERVERIFIKASI dan menolak tim yang sudah pernah ditugaskan pada laporan yang sama (`409 ASSIGNMENT_CONFLICT`). Rujukan duplikat harus laporan terverifikasi yang bukan duplikat dan bukan dirinya sendiri (`INVALID_CANONICAL_REPORT`). Pengaturan publikasi tanpa perubahan ditolak (`PUBLICATION_UNCHANGED`).

**Transaksi multi record**

Aksi tinjau, keputusan, publikasi, penugasan, mulai tindak lanjut, dan penyelesaian berjalan di dalam `prisma.$transaction`. Satu aksi menyentuh beberapa tabel sekaligus, misalnya penyelesaian laporan:

- `Report.status` menjadi SELESAI dan `resolvedAt` diisi,
- seluruh `ReportTeamAssignment` aktif menjadi SELESAI,
- satu `EnforcementAction` dibuat,
- satu `ReportEvidence` jenis TINDAK_LANJUT dicatat,
- satu `ReportStatusLog` ditulis.

Jika salah satu langkah gagal, Prisma membatalkan seluruh transaksi sehingga status, penugasan, bukti, dan log tetap konsisten. Upload foto terjadi sebelum transaksi. Bila transaksi database gagal setelah upload, backend menghapus objek yang baru diunggah (compensating delete) dan tidak mencoba ulang dengan parameter berbeda.

## 4. API Express

Base path `/api/v1`. Autentikasi memakai cookie HttpOnly `jp_session` dan token CSRF pada setiap mutasi. Bentuk respons berhasil `{ "data": ... }`, daftar menyertakan `meta.pagination`, dan galat `{ "error": { "code", "message" } }`.

| Operasi | Endpoint | Akses |
| --- | --- | --- |
| Daftar laporan | `GET /reports` | publik, pelapor, admin |
| Detail laporan | `GET /reports/:id` | publik tersanitasi, pemilik, admin |
| Buat laporan | `POST /reports` | MASYARAKAT |
| Ubah laporan | `PATCH /reports/:id` | pemilik, hanya DIAJUKAN |
| Hapus lunak | `DELETE /reports/:id` | pemilik, hanya DIAJUKAN |
| Riwayat status | `GET /reports/:id/logs` | pemilik, admin, versi publik tersanitasi |
| Tinjau | `POST /reports/:id/review` | ADMIN |
| Keputusan | `POST /reports/:id/decision` | ADMIN |
| Publikasi | `PATCH /reports/:id/publication` | ADMIN |
| Tugaskan tim | `POST /reports/:id/assign` | ADMIN |
| Mulai tindak lanjut | `POST /reports/:id/start` | ADMIN |
| Selesaikan | `POST /reports/:id/resolve` | ADMIN, multipart |
| Kategori | `GET/POST /report-categories`, `PATCH /report-categories/:id` | publik baca, ADMIN tulis |
| Lokasi parkir | `GET/POST /parking-locations`, `GET/PATCH /parking-locations/:id` | publik baca, ADMIN tulis |
| Jukir | `GET/POST /attendants`, `GET/PATCH /attendants/:id` | publik baca, ADMIN tulis |
| Verifikasi jukir | `GET /attendants/:id/verification`, `GET /attendants/code/:code` | publik |
| Kartu jukir | `GET/POST /attendants/:id/cards`, `PATCH /attendants/:id/cards/:cardId` | ADMIN |
| Penempatan | `GET/POST /attendants/:id/placements`, `POST /attendants/:id/placements/:placementId/end` | ADMIN |
| Tim | `GET/POST /teams`, `PATCH /teams/:id` | ADMIN |
| Kandidat duplikat | `GET /reports/duplicate-candidates` | ADMIN |
| Peta publik | `GET /map/reports` | publik |
| Peta admin | `GET /map/reports/admin` | ADMIN |
| Dashboard | `GET /dashboard/stats`, `GET /dashboard/repeat-locations` | ADMIN |

**Pencarian, filter, pengurutan, pagination pada daftar utama**

`GET /reports` menerima `search`, `status` (daftar dipisah koma), `categoryId`, `locationId`, `mine`, `sortBy` (`createdAt`, `updatedAt`, `occurredAt`), `order` (`asc`, `desc`), `page`, dan `limit` (maksimum 100, default 10). Respons memuat `meta.pagination` berisi `page`, `limit`, `total`, dan `totalPages`.

**Pilihan dropdown dari backend**

Kategori diambil dari `GET /report-categories`, lokasi dari `GET /parking-locations`, tim dari `GET /teams`, dan jukir dari `GET /attendants`. Tidak ada daftar pilihan yang ditulis tetap di komponen.

## 5. Frontend React

React Router menangani seluruh halaman. Tailwind CSS dipakai untuk tata letak dan tema. Data diambil dengan Fetch API melalui satu klien di `src/api/client.ts`, yang juga mengurus token CSRF, cookie sesi, dan pemetaan galat.

| Halaman | Rute | Keterangan |
| --- | --- | --- |
| Beranda dan peta publik | `/` | ringkasan, peta, laporan terbanyak per lokasi |
| Daftar laporan publik | `/laporan` | peta, filter kategori, daftar |
| Detail laporan publik | `/laporan/:id` | parameter URL, data tersanitasi |
| Formulir laporan | `/laporan/buat` | MASYARAKAT, unggah 1 sampai 3 foto |
| Laporan saya | `/laporan-saya` | daftar dan status milik pelapor |
| Lokasi parkir | `/lokasi-parkir` | daftar lokasi |
| Juru parkir | `/juru-parkir` | pencarian kode atau nama |
| Detail jukir | `/juru-parkir/:code` | parameter URL, status kartu dan penempatan |
| Masuk dan daftar | `/login`, `/register` | sesi dan validasi |
| Dashboard admin | `/admin` | ringkasan dan filter |
| Antrean laporan | `/admin/laporan` | cari, filter status, urut, pagination |
| Detail laporan admin | `/admin/laporan/:id` | parameter URL, aksi sesuai status |
| Data master | `/admin/jukir`, `/admin/lokasi`, `/admin/kategori`, `/admin/tim` | CRUD admin |
| Peta admin | `/admin/peta` | sebaran laporan |

**Komponen dan state**

- Halaman dipecah menjadi komponen kecil dengan props bertipe, misalnya `AdminPageHeader`, `ListToolbar`, `Pagination`, `ConfirmDialog`, `StatusStepper`, dan `StatusTimeline`.
- `useState` menyimpan state formulir, dialog, dan filter lokal. `useEffect` dipakai oleh `useAsyncData` dan `usePolling` untuk memuat data, membatalkan request, dan menghentikan polling saat tab tidak terlihat.
- `useListParams` menyimpan halaman, pencarian, filter, dan urutan di URL sehingga tombol kembali browser tetap bekerja.
- Setiap permintaan menampilkan status memuat, kondisi data kosong, dan pesan galat dari API. Galat validasi ditampilkan per field pada formulir.

## 6. Dashboard monitoring

Dashboard admin menampilkan total laporan, jumlah per status, jumlah per kategori, laporan terlama yang menunggu, dan lokasi dengan laporan berulang. Filter kategori, lokasi, rentang tanggal, dan jendela lokasi berulang disimpan di URL.

Data diambil dari `GET /dashboard/stats` dan `GET /dashboard/repeat-locations`, yang menghitung agregasi dari seluruh data yang memenuhi filter, bukan dari baris tabel yang sedang tampil. Halaman memuat ulang otomatis setiap 30 detik selama tab aktif, berhenti saat tab tidak terlihat, dan langsung memuat ulang setelah aksi admin berhasil.

![Dashboard admin](assets/10-dashboard-admin.png)

## Menjalankan aplikasi

Prasyarat: Node.js 24 LTS, akses ke database PostgreSQL development, dan backend yang sudah dimigrasi serta diisi seed.

1. Siapkan backend lebih dulu:

```bash
cd FP-Pemrograman-Web-BE
npm install
npm run db:generate
npm run db:deploy
npm run dev
```

2. Jalankan frontend:

```bash
cd FP-Pemrograman-Web-FE
npm install
npm run dev
```

3. Buka `http://localhost:5173`. Vite mem-proxy `/api` ke `http://localhost:3000`.

Konfigurasi frontend hanya memakai `VITE_API_BASE_URL` (default `/api/v1`). Tidak ada kredensial database atau penyimpanan di repositori ini.

**Akun demo**

Seluruh akun memakai satu kata sandi yang disimpan sebagai `DEMO_SEED_PASSWORD` di `.env` backend. Nilainya tidak ditulis di repositori.

| Peran | Email |
| --- | --- |
| Admin | `admin@jagaparkir.test` |
| Admin | `admin2@jagaparkir.test` |
| Admin | `admin3@jagaparkir.test` |
| Masyarakat | `warga1@jagaparkir.test` sampai `warga10@jagaparkir.test` |

## Pengujian dan bukti

```bash
npm run typecheck
npm test
npm run build
```

Hasil terakhir: typecheck bersih, 112 tes lulus, build produksi berhasil.

### Skenario 1: alur berhasil

| Langkah | Antarmuka | Data yang tersimpan |
| --- | --- | --- |
| 1 | Pelapor masuk dan membuka `/laporan/buat` | Sesi MASYARAKAT aktif |
| 2 | Isi judul, kategori, waktu, uraian, lokasi, 1 sampai 3 foto, lalu kirim | `Report` baru berstatus DIAJUKAN, `ReportEvidence` 1 sampai 3 baris |
| 3 | Admin membuka antrean dan meninjau laporan | Status DITINJAU, satu `ReportStatusLog` |
| 4 | Admin menyetujui laporan | Status TERVERIFIKASI, log keputusan |
| 5 | Admin menugaskan tim | Status DITUGASKAN, `ReportTeamAssignment` aktif, log |
| 6 | Admin memulai tindak lanjut | Status DITINDAKLANJUTI, log |
| 7 | Admin menyelesaikan dengan ringkasan dan foto | Status SELESAI, `EnforcementAction`, bukti TINDAK_LANJUT, penugasan selesai, log |

Contoh hasil yang diperiksa: laporan `JP-2026-0048` berstatus SELESAI dengan 2 bukti, penugasan Tim Lapangan Barat, dan 5 transisi status yang lengkap. Rincian diperiksa langsung pada database development.

![Detail laporan selesai](assets/12-detail-laporan-selesai.png)
![Formulir laporan](assets/20-form-buat-laporan.png)

### Skenario 2: dashboard sesuai data

| Sumber | Total | DIAJUKAN | DITINJAU | TERVERIFIKASI | DITUGASKAN | DITINDAKLANJUTI | SELESAI | DITOLAK |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Agregasi database, filter 1 Okt sampai 13 Des 2026 | 56 | 8 | 6 | 10 | 6 | 6 | 12 | 8 |

| Kartu dashboard | Nilai | Isi |
| --- | --- | --- |
| Menunggu tinjauan | 14 | DIAJUKAN 8 + DITINJAU 6 |
| Menunggu penugasan | 10 | TERVERIFIKASI 10 |
| Dalam penanganan | 12 | DITUGASKAN 6 + DITINDAKLANJUTI 6 |
| Selesai | 12 | SELESAI 12 |
| Ditolak | 8 | DITOLAK 8 |

Kartu Menunggu tinjauan berisi DIAJUKAN 8 + DITINJAU 6 = 14. Kartu Dalam penanganan berisi DITUGASKAN 6 + DITINDAKLANJUTI 6 = 12. Jumlah seluruh kartu dan tabel status kembali ke 56, termasuk data yang berada di halaman lain. Tujuh kategori berisi laporan, masing-masing 8 laporan.

### Skenario 3: positive case dan negative case

| Kasus | Tindakan | Hasil yang diharapkan | Hasil |
| --- | --- | --- | --- |
| Positive | Pelapor mengirim laporan lengkap dengan foto | Laporan tersimpan dan muncul di Laporan Saya | Tersimpan, status DIAJUKAN |
| Positive | Admin menyetujui laporan DITINJAU | Status menjadi TERVERIFIKASI | Berhasil |
| Negative | Login dengan kata sandi salah | Pesan galat, tidak ada sesi | `Email atau kata sandi tidak sesuai` |
| Negative | Tinjau ulang laporan yang sudah SELESAI | Ditolak, status tidak berubah | `409 INVALID_STATUS_TRANSITION` |
| Negative | Tugaskan laporan yang sudah DITUGASKAN | Ditolak, penugasan tidak berubah | `409 ASSIGNMENT_CONFLICT` |
| Negative | Tugaskan tim yang kapasitasnya penuh | Ditolak, kapasitas tetap 3 dari 3 | `409 TEAM_CAPACITY_EXCEEDED` |

Tiga permintaan negatif terakhir dijalankan langsung ke API dengan sesi admin. Ketiganya menghasilkan 409 dan tidak mengubah satu baris pun.

![Login gagal](assets/30-login-gagal.png)

## Tangkapan layar

### Halaman publik

<img src="assets/02-beranda-publik.png" alt="Beranda publik dengan peta laporan" width="760">
<img src="assets/03-daftar-laporan-publik.png" alt="Daftar laporan publik" width="760">
<img src="assets/04-detail-laporan-publik.png" alt="Detail laporan publik" width="760">
<img src="assets/05-daftar-juru-parkir.png" alt="Pencarian juru parkir" width="760">
<img src="assets/06-daftar-lokasi.png" alt="Daftar lokasi parkir" width="760">

### Halaman pelapor

<img src="assets/20-form-buat-laporan.png" alt="Formulir buat laporan" width="760">
<img src="assets/21-laporan-saya.png" alt="Laporan saya" width="760">

### Halaman admin

<img src="assets/10-dashboard-admin.png" alt="Dashboard admin" width="760">
<img src="assets/11-antrean-laporan.png" alt="Antrean laporan" width="760">
<img src="assets/12-detail-laporan-selesai.png" alt="Detail laporan selesai" width="760">
<img src="assets/13-detail-laporan-terverifikasi.png" alt="Detail laporan terverifikasi" width="760">
<img src="assets/14-data-juru-parkir.png" alt="Data juru parkir" width="760">
<img src="assets/15-kategori-laporan.png" alt="Kategori laporan" width="760">
<img src="assets/16-tim-lapangan.png" alt="Tim lapangan" width="760">
<img src="assets/17-lokasi-parkir-admin.png" alt="Lokasi parkir admin" width="760">

### Autentikasi

<img src="assets/01-halaman-masuk.png" alt="Halaman masuk" width="760">
<img src="assets/30-login-gagal.png" alt="Pesan galat login" width="760">

## Kontribusi anggota

| Anggota | Kontribusi |
| --- | --- |
| Nama Anggota 1 | Skema Prisma, migrasi, transaksi status dan penugasan, API laporan |
| Nama Anggota 2 | Halaman admin, dashboard, komponen tabel dan dialog |
| Nama Anggota 3 | Halaman publik, peta, formulir laporan, pengujian frontend |
| Nama Anggota 4 | Seed data presentasi, dokumentasi, tangkapan layar, QA |

## Keterbatasan

- Data 56 laporan adalah data simulasi dengan seed tetap. Satu laporan uji buatan pengguna tidak termasuk dalam dataset presentasi.
- Bukti foto yang ditampilkan adalah placeholder abstrak tanpa wajah, pelat, atau teks.
- Status laporan adalah tahap penanganan, bukan putusan hukum.
- Catatan footer `Data contoh untuk keperluan presentasi` dapat dimatikan saat build melalui `SHOW_DEMO_NOTE`, default aktif.
