# API Contract Guide - Jaga Parkir v0.2.0 (P2 planned)

**Sumber kanonis:** sibling backend `docs/openapi.yaml`. Panduan dan DTO FE ini mengikuti OpenAPI P2 pada backend. Endpoint baru masih kontrak rencana, belum berjalan; lakukan review lintas repo sebelum integrasi.

## Base URL & transport
- Local backend: `http://localhost:3000/api/v1`
- Frontend default: `VITE_API_BASE_URL=/api/v1`; Vite dev mem-proxy `/api` ke `http://localhost:3000`.
- Override absolute (opsional) harus berakhir `/api/v1`; konfigurasi invalid menampilkan error screen.
- Backend env: `CORS_ORIGIN=http://localhost:5173`
- JSON untuk body biasa, `multipart/form-data` untuk membuat laporan dan menyelesaikan kasus (file upload).
- JWT hanya di cookie HttpOnly `jp_session` (`Path=/api/v1`, `SameSite=Lax`, `Secure` pada HTTPS production). Browser mengirim cookie dengan kredensial pada request API; tidak ada token di body login, header Authorization, atau localStorage. **Role dan ownership diperiksa backend**.
- `GET /auth/csrf` mengembalikan `{"data":{"csrfToken":"..."}}`; kirim `X-CSRF-Token` pada setiap mutasi, termasuk register/login/logout dan upload multipart. Backend memvalidasi CSRF dan Origin; CORS bukan pengganti keduanya.

## Format respons
Success single: `{"data": {"id":"..."}}`.

Success list: `{"data":[...],"meta":{"pagination":{"page":1,"limit":10,"total":25,"totalPages":3}}}`.

Error: `{"error":{"code":"INVALID_STATUS_TRANSITION","message":"Transisi status tidak diizinkan","details":[]}}`.

| HTTP | Pemakaian |
|---|---|
| 200/201 | Berhasil / dibuat |
| 204 | Logout/hapus/arsip berhasil, no response body |
| 400/422 | Input/query atau file invalid |
| 401 | Belum login atau sesi tidak valid |
| 403 | Role/pemilik tidak berizin |
| 404 | Tidak ditemukan atau disembunyikan demi privasi |
| 409 | Status salah, kapasitas penuh, duplikat aksi, pointer kanonis invalid |
| 413 | File terlalu besar |
| 429 | Terlalu banyak request |

## Endpoint kelompok inti
| Resource | Endpoint | Akses |
|---|---|---|
| Health | `GET /health` | Publik |
| Auth | `GET /auth/csrf`, `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` | Publik, publik, publik, login, login |
| Kategori | `GET /report-categories`, `POST /report-categories`, `PATCH /report-categories/{id}` | Publik, admin, admin |
| Lokasi parkir | `GET /parking-locations`, `GET /parking-locations/{id}`, `POST /parking-locations`, `PATCH /parking-locations/{id}` | Publik baca, admin tulis |
| Jukir | `GET /attendants?code=&name=&locationId=`, `GET /attendants/{id}`, `GET /attendants/{id}/verification?locationId=&at=` | Publik |
| Master jukir | `POST /attendants`, `PATCH /attendants/{id}`, KTA & penempatan | Admin |
| Tim | `GET /teams`, `POST /teams`, `PATCH /teams/{id}` | Admin |
| Laporan | `GET /reports`, `POST /reports`, `GET /reports/{id}`, `PATCH /reports/{id}`, `DELETE /reports/{id}` | Publik list terbatas, warga create, pemilik edit/delete sebelum ditinjau |
| Publikasi | `PATCH /reports/{id}/publication` | Admin, ubah pin/teks publik tanpa transisi status; CSRF dan audit |
| Moderasi | `POST /reports/{id}/review`, `/decision`, `/assign`, `/start`, `/resolve` | Admin |
| Audit laporan | `GET /reports/{id}/logs`, `GET /reports/duplicate-candidates?reportId=` | Sesuai privasi, calon duplikat admin |
| Dashboard | `GET /dashboard/stats`, `GET /dashboard/repeat-locations` | Admin |

## Query daftar
`GET /reports?search=parkir&status=DIAJUKAN&categoryId=<uuid>&locationId=<uuid>&page=1&limit=10&sortBy=createdAt&order=desc`

Filter `mine=true` mensyaratkan sesi MASYARAKAT dan hanya mengambil laporan miliknya (admin memakai antrean publik atau detail admin). `occurredFrom`/`occurredTo` adalah batas inklusif waktu kejadian ISO 8601 (urutan terbalik ditolak 400). `sortBy` hanya `createdAt|updatedAt|occurredAt`, `order` hanya `asc|desc`; pagination di server.

## Sesi dan CSRF
`GET /auth/csrf` menghasilkan envelope `ApiData<CsrfResult>` tanpa perlu login. Server mengikat hash token acak pada ID pre-session di cookie `jp_csrf` HttpOnly atau JWT `jti` sesi aktif dalam store bersama dengan TTL 15 menit; GET merotasi token, login/logout menginvalidasi state lama. Ambil token JSON sebelum mutasi, kirim lewat `X-CSRF-Token` (termasuk `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`), dan gunakan request same-origin `/api/v1` agar browser mengirim cookie otomatis. Token hilang, tidak valid, kedaluwarsa, atau origin tidak sama menghasilkan 403 `CSRF_INVALID` tanpa side effect; ambil token baru lewat GET. Register/login saat sesi valid masih aktif ditolak 409 `SESSION_ACTIVE`; logout dahulu. `POST /auth/login` menghasilkan `{"data":{"user":{...},"expiresAt":"<ISO 8601>"}}` dan mengatur cookie sesi; `POST /auth/logout` menghapus cookie dan mengembalikan 204 tanpa body. Jangan simpan JWT/CSRF dalam localStorage.

## Privasi laporan
`GET /reports` publik memakai `PublicReportSummary`, `GET /reports/{id}` publik memakai `PublicReportDetail`. Keduanya tanpa koordinat presisi pada status awal; `location` hanya tersedia untuk status terverifikasi setelah admin menyetujui publikasi titik (`publicLocationApprovedAt` tersimpan); isinya koordinat presisi kejadian yang disetujui untuk publikasi. `publicationLabel=DUGAAN_PELANGGARAN` tetap ditampilkan bersama status penanganan. `PublicReportDetail` tidak memiliki `description` asli; `publicDescription` hanya muncul setelah admin meninjau dan menyunting teks, dan dihilangkan sebelum moderasi. Publik tidak menerima `reporterId`, EXIF, object key, foto mentah, atau signed URL bukti privat. `PublicStatusLog` hanya memuat view, id, fromStatus, toStatus, createdAt (tanpa actorId/note).

Pemilik/admin menerima `ReportDetail` dengan latitude/longitude penuh, `locationSource`, `locationNote`, `locationConfirmed` (true saat submit), dan `StatusLog` privat berisi actorId/note. `ReportEvidence.url` opsional hanya berupa signed URL berumur pendek bagi viewer berizin. Backend wajib memisahkan serialisasi dan mengotorisasi akses per objek; FE tidak boleh menganggap `location` tersedia hanya karena status berubah.

## Contoh keputusan laporan

```http
POST /api/v1/reports/<UUID>/decision
Cookie: jp_session=<session-cookie>
X-CSRF-Token: <csrf-token>
Content-Type: application/json
```

```json
{
  "decision": "TOLAK",
  "rejectionReason": "DUPLIKAT",
  "rejectionNote": "Laporan menunjuk kejadian yang sama, referensi ditemukan",
  "duplicateOfReportId": "11111111-1111-4111-8111-111111111111"
}
```

Untuk keputusan `TERIMA`, `publishLocation=true` menyetujui publikasi titik (default false) dan `publicDescription` opsional berisi teks yang telah dimoderasi. Keduanya tidak boleh dikirim untuk `TOLAK`. Setelah verifikasi, admin dapat mencabut/menyetujui ulang titik atau teks dengan `PATCH /reports/{id}/publication`, mengirim `reason` serta `publishLocation` dan/atau `publicDescription` (null menarik teks). Perubahan tidak mengubah status atau koordinat asli, tercatat dalam audit; tanpa perubahan menghasilkan 409 `PUBLICATION_UNCHANGED`. Bukti asli tetap privat.

Backend harus memastikan UUID rujukan adalah **laporan kanonis pertama yang valid untuk kejadian yang sama**; keputusan hanya boleh dari `DITINJAU`. Jika validasi gagal, kembali 409/422 tanpa perubahan DB.

## Contoh penugasan

```http
POST /api/v1/reports/<UUID>/assign
Cookie: jp_session=<session-cookie>
X-CSRF-Token: <csrf-token>
Content-Type: application/json
```

```json
{"teamIds":["22222222-2222-4222-8222-222222222222"],"note":"Periksa lokasi dan catat hasil"}
```

Lakukan transaksi atomik dengan pemeriksaan kapasitas tim dari DB dan guard concurrency. Permintaan ulang setelah transisi ditolak 409 tanpa tindakan ganda; `Idempotency-Key` belum menjadi bagian kontrak P2.

## Bukti foto
`POST /reports` dan `POST /reports/{id}/resolve` memakai `FormData`, bukan body JSON. Buat laporan dengan `title`, `description`, `categoryId`, `occurredAt`, `latitude`, `longitude`, `locationSource` (`CAMERA_GPS|PHOTO_EXIF|DEVICE_GPS|MANUAL`), `locationConfirmed=true`, `evidenceFiles` (array File), dan `locationNote` opsional; `parkingLocationId`/`attendantId` opsional. Resolve memakai `summary` dan satu `evidenceFile` (File). React tidak mengatur header `Content-Type` multipart secara manual; mutasi tetap membawa `X-CSRF-Token`. **Backend** mengunggah ke bucket **private Neon Object Storage** (S3-compatible), kemudian mencatat opaque object key pada `ReportEvidence.storageKey` di Neon PostgreSQL. Maksimal **3 foto laporan**, **10 MiB (10.485.760 byte) tiap file input sebelum pemrosesan; total tiga foto maksimal 30 MiB (31.457.280 byte) tanpa overhead multipart**, tipe JPEG/PNG/WebP; resolve memakai satu `evidenceFile`. Prisma rollback **tidak membatalkan S3 upload**, jadi Express harus menjalankan compensating delete bila database gagal. FE tidak boleh melihat kredensial atau object key; URL baca hanya signed URL sementara untuk pengguna berizin. Lihat `docs/STORAGE_NEON.md`.

## Sinkronisasi lintas repo
1. PR backend ubah `docs/openapi.yaml` lebih dahulu.
2. Reviewer FE cek perubahan endpoint/status/nullability/field.
3. Setelah disepakati, update `src/types/api.ts` (nanti dihasilkan otomatis dari OpenAPI) dan `src/api/endpoints.ts` di FE dalam PR terpisah yang menunjuk versi kontrak baru.
4. Tes kontrak dan end-to-end. Jangan memecah kompatibilitas diam-diam.
