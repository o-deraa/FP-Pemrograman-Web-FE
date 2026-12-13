# Konsol Admin

Dashboard, laporan (antrean, detail, moderasi, publikasi, penugasan, penyelesaian), peta laporan, kategori, tim, lokasi parkir, dan juru parkir memanggil API lewat HTTP gateway.

**Belum pernah diuji ke backend nyata**; sejauh ini hanya dengan data dan respons palsu.

## Sistem desain "Marka Jalan"

Token warna dan font berada di `src/index.css`: variabel `:root` plus `@theme inline`, sehingga utility seperti `bg-asphalt`, `text-ink`, `border-rule`, `rounded-card`, `font-display` langsung tersedia. Palet: `asphalt #1C1E21` dan `asphalt-2 #2A2D31` untuk chrome, `road-white #F4F2EC` untuk latar, `surface #FFFFFF` untuk kartu, `rule #DAD6CA` / `rule-strong #B5B0A3` / `concrete #8A8F94` untuk garis dan penanda, `ink #1C1E21` / `ink-muted #5E635F` untuk teks, `marka #F5C400` + `marka-tint #FBEFB8` sebagai aksen, `mangrove #2E6B55` + `mangrove-tint #DDEDE5` untuk selesai, `bata #B8402A` + `bata-tint #F6E0D9` hanya untuk data tidak valid. Tidak ada nilai palet bawaan Tailwind di komponen.

Font: Bricolage Grotesque 600/700 (`font-display`), IBM Plex Sans 400/500/600 (UI), IBM Plex Mono (`font-mono`), dimuat lewat `@import` Google Fonts dengan cadangan `system-ui`.

Status selalu tampil sebagai ikon + teks + warna dalam empat kelompok: Perlu tindakan (`marka-tint`/`asphalt`), Dalam penanganan (`asphalt` solid), Selesai (`mangrove`), Ditolak (garis `concrete`). `bata` hanya untuk data tidak valid (KTA dibekukan/dicabut, duplikat); tidak untuk tombol, dan tidak ada aksi hapus di mana pun.

Komponen bersama: `components/ui.ts` (kelas tombol, tautan, permukaan kartu, header/isi kartu, tabel, kode, focus ring `outline-2`), `cards.tsx`, `badges.tsx` (`StatusBadge`, `CardStatusBadge`, `ActiveBadge`, `NeutralChip`), `notices.tsx` (`SimulationPill`, `SimulationFooter`, `MockBadge` yang hanya tampil saat `import.meta.env.DEV`), `fields.tsx`, `states.tsx`, `Pagination.tsx`, `AdminDialog.tsx`, `ConfirmDialog.tsx`. Inline style hanya untuk lebar dinamis.

Tema tunggal terang: tidak ada mode gelap. Bila sakelar diinginkan, seluruh kelas warna harus diuji ulang di kedua mode.

Shell: topbar `h-16` asphalt dengan wordmark bergaris putus-putus marka, `SimulationPill`, nama pengguna, dan tombol "Keluar"; sidebar `w-64` yang bisa diciutkan ke `w-[72px]` dengan penanda aktif berupa garis putus-putus marka. Satu sistem pemberitahuan simulasi: pil di header dengan popover, ditambah satu strip di footer. Halaman peta: toolbar terpadu, sakelar Peta/Daftar di URL (`view`), filter status berupa chip toggle satu baris, legenda ringkas di `absolute bottom-4 left-4 z-[400]`, basemap diredam lewat `.admin-map .leaflet-tile-pane { filter: grayscale(...) }`.

Detail laporan: satu header terpadu (kode, status, judul, aksi), stepper enam langkah sebagai rel progres, dan galeri bukti `grid-cols-1 md:grid-cols-2 gap-4 aspect-video`. Dialog publikasi `max-w-3xl max-h-[90vh] flex flex-col` dengan header dan footer lengket.

Teks wajib: "Juru parkir"/"Tambah juru parkir", "Status" (bukan "Profil"), nilai kosong "—", tab "Sedang diproses", "Dari tanggal"/"Sampai tanggal", "Lokasi berulang, 90 hari terakhir", "Kategori dinonaktifkan, tidak dihapus.", dan "Mode simulasi akademik. Data bukan hasil penegakan parkir resmi." Tidak memakai kata "terbukti", "pelanggar", "bersalah", atau "sanksi"; laporan disebut "laporan dugaan".

Belum dikerjakan dari spesifikasi: state sesi A2 sampai A4 (butuh endpoint perpanjangan sesi yang belum ada di backend).

## Pemasangan

Sudah dipasang di `src/App.tsx` (komponen `AdminApp`), yang mengubah nilai `useAuth()` menjadi `AdminSession` lalu merender `<AdminRoutes session={session} headerActions={...} />`. Tidak ada yang perlu ditambahkan di sana.

## Serah terima (D7)

Yang dipakai dari luar modul diekspor lewat `index.ts`; jangan mengimpor berkas di dalamnya secara langsung.

| Ekspor | Kegunaan |
|---|---|
| `AdminRoutes`, `AdminRoutesProps` | Seluruh konsol, dipasang sekali di `/admin/*` |
| `AdminSession`, `AdminDataMode` | Tipe nilai untuk props |
| `AdminGuard`, `isAdminUser` | Guard peran yang sama (hanya UX) |
| `ADMIN_PATHS` | Path halaman admin |
| `createHttpAdminGateway`, `AdminRequest`, `AdminGateway` dan bagiannya | Hanya bila perlu menyuntikkan sumber data lain |

| Prop `AdminRoutes` | Wajib | Bawaan |
|---|---|---|
| `session` | ya | — |
| `headerActions` | tidak | kosong (aplikasi mengisi tombol "Keluar") |
| `gateway` | tidak | HTTP gateway dengan `apiFetch` |
| `dataMode` | tidak | `live` |
| `loginPath`, `homePath` | tidak | `ROUTES.login`, `ROUTES.home` |

Status pemasangan (`main` pada `84bcf82`): `AdminApp` di `src/App.tsx` sudah memasang `AdminRoutes` di `${ROUTES.adminDashboard}/*` dengan sesi dari `useAuth()` dan tombol "Keluar". Ini diperiksa dengan membuka aplikasi asli sambil mencegat semua request `/api/` di browser.

Catatan untuk pemilik file bersama:

- Setelah login, pengguna tidak diarahkan kembali ke `/admin`; admin memakai tautan "Admin" di menu.
- Route, endpoint, dan tipe yang masih kurang ada di komentar TODO pada [`paths.ts`](./paths.ts). Pada `main` yang sama belum ada yang terpenuhi.

## Interface sesi

Guard tidak mengambil, menyimpan, atau memperbarui sesi. Ia hanya menerima nilai ini dari auth context bersama:

```ts
type AdminSession =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "authenticated"; user: User }   // User dari src/types/api.ts
  | { status: "error"; error: unknown; retry?: () => void };
```

| Kondisi dari `GET /auth/me` | `status` | Tampilan |
|---|---|---|
| Masih berjalan | `loading` | "Memeriksa sesi admin…" |
| 401 | `anonymous` | Ajakan masuk |
| Berhasil, `role: "ADMIN"` | `authenticated` | Konsol admin |
| Berhasil, `role: "MASYARAKAT"` | `authenticated` | Akses ditolak (403) |
| Gagal karena jaringan atau 5xx | `error` | Pesan gagal dan tombol "Coba lagi" jika `retry` diisi |

Guard ini hanya untuk UX. Otorisasi tetap ditegakkan backend.

## Sumber data (gateway)

Halaman admin mengambil data lewat `AdminGateway` (`api/gateway.ts`), bukan memanggil `apiFetch` langsung. Bentuk method dan envelope respons mengikuti `docs/openapi.yaml` backend.

| Prop `gateway` | Sumber data |
|---|---|
| tidak diisi | `api/httpGateway.ts` dengan `apiFetch` bersama (default aplikasi) |
| mock, bersama `dataMode="mock"` | `api/mockGateway.ts`, hanya untuk preview dev |
| `null`, atau `dataMode="mock"` tanpa gateway | Tidak ada; halaman menampilkan "Sumber data belum tersedia" |

Halaman tidak pernah diam-diam memakai data contoh. CSRF, cookie sesi, dan bentuk error ditangani `src/api/client.ts`; modul admin tidak membuat client sendiri.

### Cek ke backend nyata (belum dilakukan; pakai database pengembangan sendiri)

- Daftar kategori, tim, dan lokasi tampil; pencarian dan halaman lokasi bekerja.
- Tambah dan ubah berhasil (bukti CSRF jalan).
- Nama atau kode duplikat menampilkan pesan konflik (409).
- Setelah logout, halaman admin meminta masuk.

## Status D2 awal

| Modul | Halaman | Sumber data |
|---|---|---|
| Kategori | `/admin/kategori` | HTTP (belum diuji ke backend nyata) |
| Tim | `/admin/tim` | HTTP (belum diuji ke backend nyata) |
| Lokasi parkir | `/admin/lokasi` | HTTP (belum diuji ke backend nyata) |

Aturan tim di form:

- Kapasitas divalidasi dari teks input (hanya angka, 1 sampai 2147483647). Jika server mengirim `activeAssignmentCount`, kapasitas tidak boleh di bawah angka itu. Jika tidak dikirim, server yang menolak dengan 409 `TEAM_AT_CAPACITY`.
- Menonaktifkan tim tetap boleh walau masih ada penugasan aktif. Dialog konfirmasi menjelaskan bahwa penugasan itu tetap tercatat dan dapat diselesaikan, tetapi tim tidak menerima penugasan baru.

Aturan lokasi parkir:

- Pencarian, filter status, dan pagination diproses server (`search`, `status`, `page`, `limit`).
- Form tambah hanya mengirim `code`, `name`, `latitude`, `longitude`, `status`. Koordinat divalidasi dari teks input (maksimal 7 desimal).
- Form ubah hanya mengirim field yang berubah di antara `name`, `status`, `addressNote`.
- Catatan alamat bisa dikosongkan lewat form ubah: kolom yang dikosongkan dikirim sebagai `addressNote: null`, mengikuti PR #12 (frontend) dan PR #18 (kontrak backend). `ADDRESS_NOTE_CLEAR_ENABLED` di `api/addressNote.ts` sudah `true`. `""` tidak pernah dikirim.
- Menonaktifkan = `status: "NONAKTIF"`. Mengaktifkan kembali lewat form ubah dengan memilih status (disetujui Ode); perubahan status selalu lewat dialog konfirmasi.
- Di bawah pilihan status ada penjelasan beda `RESMI_AKTIF` (bisa dipakai penempatan) dan `MENUNGGU_VERIFIKASI` (belum bisa).

Tidak ada aksi hapus karena backend tidak punya DELETE untuk master data. Tidak ada parameter `sort`, dan tidak ada pengurutan di browser.

### Keputusan Ode

- **Kategori dan tim: penyaringan di browser (disetujui).** `GET /report-categories` dan `GET /teams` mengembalikan daftar lengkap tanpa parameter pencarian atau halaman. Halaman admin memfilter dan membagi halaman atas daftar lengkap itu di browser, dengan urutan dari server. Keterangan ini tetap tertulis di UI.
- **`activeAssignmentCount`** akan dijadikan wajib di OpenAPI. Sampai kontraknya berubah, UI tetap menangani kasus field ini tidak ada.
- **`addressNote`**: tidak dikirim saat POST. Pada PATCH, tidak dikirim = tidak berubah, `null` = dikosongkan, dan `""` tidak boleh dikirim. OpenAPI akan diperbaiki Ode.

## D2 lanjutan: juru parkir, KTA, penempatan

| Modul | Halaman | Sumber data |
|---|---|---|
| Juru parkir | `/admin/jukir`, `/admin/jukir/{id}` | HTTP (belum diuji ke backend nyata) |

- Daftar memakai `GET /attendants` (publik, DTO tersanitasi) dengan filter `code`, `name`, `locationId` dan pagination server. Filter tersimpan di URL.
- Detail memakai `GET /attendants/{id}`; KTA dan penempatan memakai endpoint ADMIN `GET /attendants/{id}/cards` dan `/placements`, yang memuat nomor KTA lengkap (hanya di konsol admin; endpoint verifikasi publik tetap bertopeng).
- Tambah jukir: `POST /attendants` hanya `code`, `name`; `sourceType` tidak dikirim karena selalu SIMULASI. Kode unik, duplikat 409.
- Ubah profil: `PATCH /attendants/{id}` hanya `name` dan/atau `isActive`. Kode tidak dapat diubah, dan tidak ada DELETE di kontrak, jadi jukir hanya dinonaktifkan.
- KTA: `POST /attendants/{id}/cards` (`cardNumber`, `validFrom`, `validUntil`, `status`) dan `PATCH /attendants/{id}/cards/{cardId}` (`status` dan/atau `validUntil`; nomor dan tanggal mulai tidak dapat diubah). Tanggal adalah hari kalender; akhir tidak boleh mendahului mulai. Nomor duplikat 409.
- Penempatan: `POST /attendants/{id}/placements` (`locationId`, `startAt`) membuat penempatan terbuka, dan `POST /attendants/{id}/placements/{placementId}/end` (`endAt`) menutupnya tanpa menghapus riwayat. Server yang memeriksa jukir aktif, lokasi RESMI_AKTIF, KTA aktif pada tanggal mulai, dan tumpang tindih interval; 409 tampil di dialog konfirmasi dan isian tidak hilang. Satu penempatan berjalan pada satu waktu ditampilkan sebagai pembatas di UI.
- Tanggal-waktu penempatan dimasukkan dan ditampilkan dalam WIB (`datetime-local` + offset `+07:00`), sama dengan waktu di tabel lain.
- Semua mutasi lewat `useConfirmAction` (konfirmasi, sekali jalan, pesan sukses hanya setelah respons sukses).

## D3: laporan

Antrean, detail, tinjau, verifikasi, tolak, dan tolak sebagai duplikat lewat `ReportsGateway` (mock dan HTTP). Belum diuji ke backend nyata.

**Antrean (`/admin/laporan`):** pencarian (judul, kode laporan, teks publik), filter status, kategori, lokasi, dan rentang waktu kejadian, serta halaman diproses server lewat `search`, `status`, `categoryId`, `locationId`, `occurredFrom`, `occurredTo`, `page`, `limit`. Semua filter tersimpan di URL; mengubah filter apa pun kembali ke halaman 1. Rentang tanggal memakai hari kalender WIB yang sama dengan waktu di tabel (`occurredFrom` = 00.00 WIB, `occurredTo` = 23.59.59.999 WIB, keduanya inklusif); rentang terbalik ditolak di halaman dan tidak dikirim ke server. Pilihan lokasi memuat paling banyak 100 lokasi (batas `limit`). Id kategori atau lokasi di URL yang bukan UUID diabaikan.

**Detail (`/admin/laporan/{id}`):** ringkasan, uraian asli (privat), lokasi dan koordinat privat, publikasi (diatur lewat D4), bukti foto, dan riwayat status dari `GET /reports/{id}/logs` dalam urutan server. Nama lokasi diambil dari `GET /parking-locations/{id}`. Foto memakai `url` bertanda tangan dari server apa adanya: tidak disimpan dan tidak dibuat dari data lain. Jika foto gagal dimuat (biasanya tautan kedaluwarsa), tombol "Muat ulang bukti" meminta detail lagi untuk tautan baru. Log hanya memuat `actorId`, jadi pelaku ditampilkan sebagai "pelapor" (sama dengan `reporterId`) atau "admin". "Kembali ke antrean" mempertahankan filter dan halaman.

**Tindakan di detail:** tombol hanya muncul untuk transisi yang sah menurut `pages/reports/reportActions.ts` (Diajukan: Mulai tinjau; Ditinjau: Verifikasi, Tolak, Tolak sebagai duplikat). Setiap tindakan lewat dialog yang menyebut status berikutnya dan bahwa alur tidak menyediakan jalan kembali (Ditolak adalah status akhir), sesuai `STATE_MACHINE.mmd`.

- Mulai tinjau: catatan opsional (1–1000 karakter setelah di-trim); kosong berarti tanpa body.
- Verifikasi: hanya `{decision:"TERIMA"}`.
- Tolak: alasan wajib (tanpa Duplikat), catatan opsional; `""` tidak pernah dikirim.
- Catatan tinjau dan catatan penolakan dapat dilihat admin serta pelapor (pelapor menerima `PrivateStatusLog` dan `rejectionNote`), tetapi tidak tampil ke publik.
- Tolak sebagai duplikat: wajib memilih laporan kanonis; body hanya `{decision:"TOLAK", rejectionReason:"DUPLIKAT", duplicateOfReportId, rejectionNote?}`. Kandidat diambil dari `GET /reports/duplicate-candidates?reportId=` dan hanya saran. Cadangannya pencarian `GET /reports?search=…&status=TERVERIFIKASI,DITUGASKAN,DITINDAKLANJUTI,SELESAI`. Pilihan yang tidak sah menurut kontrak (laporan itu sendiri, status sebelum Terverifikasi, atau sudah duplikat) tidak bisa dipilih. Alasan kecocokan hanya "kategori sama", karena respons kandidat tidak memuat lokasi parkir. Jika server membalas 409 `INVALID_CANONICAL_REPORT`, pesannya tampil di dialog, laporan itu ditandai tidak bisa dipilih, dan admin bisa memilih yang lain tanpa menutup dialog.
- Kirim ganda dikunci, dan Escape tidak menutup dialog selama request berjalan.
- 409 `INVALID_STATUS_TRANSITION` (misalnya status diubah di tab lain) menutup dialog, menampilkan pesan server, lalu memuat ulang detail dan riwayat. Error lain tetap tampil di dialog.

| Aksi | Endpoint | Status asal → tujuan |
|---|---|---|
| Mulai tinjau | `POST /reports/{id}/review` (catatan opsional) | DIAJUKAN → DITINJAU |
| Verifikasi | `POST /reports/{id}/decision` `{decision:"TERIMA"}` | DITINJAU → TERVERIFIKASI |
| Tolak | `{decision:"TOLAK", rejectionReason, rejectionNote?}` | DITINJAU → DITOLAK |
| Tolak duplikat | `+ rejectionReason:"DUPLIKAT", duplicateOfReportId` | DITINJAU → DITOLAK |

- Transisi tidak sah ditolak server dengan 409 `INVALID_STATUS_TRANSITION`; rujukan kanonis yang tidak sah dengan 409 `INVALID_CANONICAL_REPORT`.
- `GET /reports/{id}` dan `/logs` juga menjawab pengunjung tanpa sesi (tampilan PUBLIC). Jika yang datang bukan tampilan ADMIN/PRIVATE, HTTP gateway menganggap sesi berakhir (401 `ADMIN_VIEW_REQUIRED`) dan tidak menampilkan data.

### Keputusan sementara, menunggu Ode

1. Antrean memakai `PublicReportSummary` dari `GET /reports` (tanpa pelapor dan deskripsi asli); detail memakai `AdminReportDetail`.
2. Urutan antrean mengikuti bawaan server (`createdAt` terbaru dulu); `sortBy` dan `order` tidak dikirim.
3. Filter bawaan "Perlu ditindak" = `status=DIAJUKAN,DITINJAU` (status ganda dipisah koma didukung OpenAPI), dengan pilihan satu status atau semua.
4. Verifikasi hanya mengirim `{decision:"TERIMA"}`, jadi titik dan teks publik tidak disetujui saat verifikasi. Publikasi ditunda ke D4.
5. `rejectionNote` opsional untuk semua alasan penolakan, mengikuti kontrak.
6. Laporan kanonis dipilih dari kandidat `GET /reports/duplicate-candidates` dulu; pencarian manual sebagai cadangan.
7. Riwayat status diambil dari `GET /reports/{id}/logs`.

## D4: publikasi laporan

Mengatur titik lokasi publik dan teks publik dari detail laporan lewat `PATCH /reports/{id}/publication` (hanya admin, dengan CSRF). Status laporan tidak berubah. Belum diuji ke backend nyata.

**Panel Publikasi** selalu menampilkan keadaan saat ini. Tombol "Atur publikasi" hanya ada pada Terverifikasi, Ditugaskan, Ditindaklanjuti, dan Selesai; status lain hanya baca dengan penjelasan singkat.

**Dialog:**

- Centang "Tampilkan titik lokasi persis ke publik", dengan koordinat kejadian.
- Teks publik terisi teks publik saat ini, tidak pernah uraian asli. Mengosongkannya menarik teks (`publicDescription: null`).
- Alasan perubahan wajib, 1–1000 karakter setelah di-trim; dicatat di audit log.
- Hanya field yang berubah yang dikirim, dan `""` tidak pernah dikirim. Tanpa perubahan, tombol simpan nonaktif.
- **Pratinjau publik** di dalam dialog memperlihatkan apa yang akan tampil ke publik setelah disimpan: judul, kode laporan, teks publik yang akan dipakai, dan keterangan apakah titik persis ditampilkan. Pratinjau diberi label jelas ("Pratinjau perubahan, belum disimpan" atau "Sama dengan data tersimpan") dan hanya memakai field publik; uraian asli, identitas pelapor, bukti foto, dan kunci storage tidak pernah masuk pratinjau.
- Pengingat privasi mengikuti dokumen backend (uraian asli tidak disalin; tanpa identitas pelapor, NIK, alamat rumah, nomor pribadi, atau riwayat tuduhan personal). Tidak ada deteksi otomatis.

Dialog Verifikasi (D3) tidak berubah: verifikasi tidak menerbitkan apa pun.

| Field | Kontrak |
|---|---|
| `reason` | wajib, 1–1000 |
| `publishLocation` | opsional, boolean; `false` menarik titik |
| `publicDescription` | opsional, 1–4000, atau `null` untuk menarik |

Minimal satu dari `publishLocation` atau `publicDescription` harus ikut dikirim.

**Error:**

- 409 `PUBLICATION_UNCHANGED`, `CONFLICT`, dan `INVALID_STATUS_TRANSITION`: dialog ditutup, pesan server tampil di halaman apa adanya, detail dan riwayat dimuat ulang.
- 422, 401, 403, jaringan, dan error lain: tampil di dalam dialog, isian tidak hilang.

### Pertanyaan terbuka untuk Ode

1. `title` dari pelapor ikut di respons publik tanpa moderasi, dan endpoint publikasi tidak bisa mengubahnya. Apakah disengaja?
2. Backend bisa membalas 409 `CONFLICT` (perubahan bersamaan) dan `INVALID_STATUS_TRANSITION` untuk publikasi, tetapi OpenAPI belum menjelaskannya.
3. Alasan perubahan tersimpan di audit log tanpa endpoint untuk membacanya. Apakah riwayat publikasi tidak perlu tampil?
4. Adakah aturan isi teks publik selain yang di atas? DEC-015 (privasi) masih `OPEN`.

## D5: penugasan, tindak lanjut, penyelesaian

Tombol di detail hanya muncul untuk status yang sah (`pages/reports/reportActions.ts`). Belum diuji ke backend nyata, termasuk unggahan.

| Status | Aksi | Endpoint | Isi |
|---|---|---|---|
| Terverifikasi | Tugaskan tim | `POST /reports/{id}/assign` | `teamIds` (minimal 1), `note` wajib 1–1000 |
| Ditugaskan | Mulai tindak lanjut | `POST /reports/{id}/start` | `note` opsional 1–1000; kosong berarti tanpa body |
| Ditindaklanjuti | Selesaikan | `POST /reports/{id}/resolve` (multipart) | `summary` 10–4000, satu `evidenceFile` |

- **Tim:** dari `GET /teams` dengan jumlah penugasan aktif. Tim nonaktif atau penuh tidak bisa dipilih; server tetap penentu.
- **Foto:** JPEG, PNG, atau WebP, maksimal 10.485.760 byte. Pratinjau memakai object URL yang dicabut saat berkas diganti atau dialog ditutup. `Content-Type` tidak diisi; `apiFetch` meneruskan `FormData` sehingga browser mengisi boundary.
- Catatan penugasan, catatan tindak lanjut, dan ringkasan hasil tercatat di riwayat status (terlihat oleh admin dan pelapor, tidak publik).
- Semua tombol kirim dikunci selama proses, dan Escape tidak menutup dialog.

**Error:**

- `TEAM_CAPACITY_EXCEEDED`, `CONFLICT` (tim nonaktif), dan 404 tim: tetap di dialog, daftar tim dimuat ulang.
- `ASSIGNMENT_CONFLICT` dan `INVALID_STATUS_TRANSITION`: dialog ditutup, pesan server tampil, laporan dimuat ulang.
- 413, 422, 401, 403, jaringan: tetap di dialog, isian tidak hilang.

### Pertanyaan terbuka untuk Ode

1. `AdminReportDetail` tidak memuat penugasan atau hasil tindak lanjut, jadi konsol tidak bisa menampilkan tim yang ditugaskan. Jejaknya hanya catatan di riwayat.
2. Tim nonaktif dijawab 409 `CONFLICT`, yang tidak tertulis di OpenAPI untuk assign.

## D6: dashboard

`/admin` menampilkan angka dari `GET /dashboard/stats` dan daftar dari `GET /dashboard/repeat-locations`, persis seperti dikirim server; tidak ada persentase atau hitung ulang di browser. Belum diuji ke backend nyata.

- **Filter:** kategori, lokasi, dan tanggal **laporan dibuat** (`from`/`to`, hari WIB). Jendela 30/90/180/365 hari (bawaan 90) hanya untuk lokasi berulang, yang juga hanya mengikuti filter lokasi.
- **Status:** ketujuh status selalu ditampilkan; yang tidak dikirim server ditulis 0. Kategori tanpa laporan tidak ditampilkan.
- **Penyegaran** (`hooks/usePolling.ts`, hanya GET): tiap 30 detik saat tab aktif. Request berikutnya dijadwalkan setelah yang sebelumnya selesai. Tab tersembunyi: tidak ada request. 401/403: berhenti dan angka disembunyikan. 429: menunggu `Retry-After`; tanpa header itu berhenti. Error lain: angka terakhir tetap tampil dengan peringatan dan dicoba lagi.

### Pertanyaan terbuka untuk Ode

1. `from`/`to` di stats menyaring `createdAt`, sedangkan antrean menyaring waktu kejadian. OpenAPI tidak menyebutnya.
2. `byStatus` hanya memuat status yang jumlahnya di atas 0; tidak tertulis di OpenAPI.
3. `repeatLocationCount` (semua waktu, mengikuti filter) bisa berbeda dari daftar lokasi berulang (per jendela hari). Daftar itu juga menghitung laporan yang ditolak selain duplikat, dan urutannya tidak ditentukan.

## D8: peta laporan

`/admin/peta` memakai `GET /map/reports/admin` (hanya GET) dengan Leaflet dan `react-leaflet` yang sudah ada di `package.json`. Belum diuji ke backend nyata.

- Filter status (tujuh kotak centang, lima status aktif di awal), kategori, dan lokasi, disimpan di URL. `includeHistory=true` dikirim bila `SELESAI` atau `DITOLAK` dipilih. Tidak ada `sortBy`, `order`, maupun kotak wilayah (bbox).
- `limit=500` (maksimum server); lebih dari itu dibagi halaman.
- Marker memakai `divIcon` berwarna dengan singkatan dua huruf dan legenda, tanpa berkas gambar. Klik atau Enter membuka popup berisi tautan ke detail laporan; Escape menutupnya.
- Laporan pada koordinat yang sama digambar sebagai satu marker bertanda jumlah (`pages/map/markerGroups.ts`). Klik atau Enter memisahkannya menjadi lingkaran marker, dan tiap marker tetap membuka popupnya. Pemisahan memakai geseran layar pada `iconAnchor`, jadi koordinat yang dikirim ke Leaflet tidak pernah diubah. Marker bertumpuk tetap bisa ditutup dengan Escape atau klik peta.
- Daftar titik di bawah peta memuat data yang sama, termasuk semua laporan yang bertumpuk, sehingga keyboard dan pembaca layar selalu punya jalan ke tiap laporan tanpa memisahkan marker.
- Animasi zoom dimatikan: Leaflet melempar error bila halaman ditinggalkan saat animasi masih berjalan.
- Penyegaran otomatis tiap 30 detik (`MAP_REFRESH_INTERVAL_MS` di `pages/map/AdminMapPage.tsx`) memakai `hooks/usePolling.ts`: satu request pada satu waktu, berhenti saat tab disembunyikan, langsung menyegarkan saat tab aktif lagi, dan tidak menampilkan jawaban request lama. Tombol "Muat ulang" tetap ada. 401/403 menyembunyikan titik, 429 menunggu `Retry-After`.
- `npm test` (Vitest) menguji `filterQuery.ts`, `markerGroups.ts`, dan `usePolling.ts`.
- Peta dasar dari tile OpenStreetMap, dengan atribusi. Server tile dapat mengetahui wilayah yang sedang dilihat; data laporan tidak ikut terkirim.

### Privasi koordinat

Titik di peta adalah koordinat presisi yang hanya boleh dilihat admin (DEC-014).

- Jangan tulis koordinat ke console, pesan error, URL, atau storage (`localStorage`, `sessionStorage`, dan sejenisnya), dan jangan pakai di halaman publik.
- Gateway menolak titik yang bukan angka dengan pesan umum, supaya Leaflet tidak melempar error yang memuat nilainya.
- Data mock memakai koordinat karangan yang dihitung dari nomor laporan, bukan lokasi kejadian nyata.

### Pertanyaan terbuka untuk Ode

- `teamId` hanya satu tim dari penugasan aktif, padahal penugasan menerima beberapa tim; popup menulis "Salah satu tim". Setelah laporan selesai nilainya `null`.
- Peta tidak punya filter tanggal.
- Marker tidak memuat lokasi parkir, jadi nama lokasi tidak bisa ditampilkan per titik.

## Kebutuhan dari file bersama

Route dan endpoint yang masih kurang ada di komentar TODO pada [`paths.ts`](./paths.ts).

## Melihat tampilan tanpa login

Jalankan `npm run dev`, lalu buka `http://localhost:5173/src/features/admin/dev/preview.html`. Halaman ini memakai sesi **mock** dan tidak ikut dalam build produksi.
