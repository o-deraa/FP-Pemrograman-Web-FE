# Konsol Admin: cara memasang `AdminRoutes`

Modul ini bisa dipasang ke router sekarang. Semua halamannya masih placeholder ("Modul sedang dikembangkan") dan belum memanggil API.

## Pemasangan di `src/App.tsx`

```tsx
import { AdminRoutes } from "./features/admin";

<Route path="/admin/*" element={<AdminRoutes session={session} headerActions={<LogoutButton />} />} />
```

`LogoutButton` hanya contoh; `headerActions` opsional.

## Interface sesi (usulan, mohon dikonfirmasi)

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

Halaman D2 mengambil data lewat `AdminGateway` (`api/gateway.ts`), bukan memanggil `apiFetch` langsung. Bentuk method dan envelope respons mengikuti `docs/openapi.yaml` backend.

```tsx
<AdminRoutes session={session} gateway={gateway} />
```

- Tanpa prop `gateway`, halaman D2 menampilkan "Adapter API belum tersedia". Halaman tidak pernah diam-diam memakai data contoh.
- `api/mockGateway.ts` hanya untuk preview dev dan dipakai bersama `dataMode="mock"`.
- `api/httpGateway.ts` adalah adapter asli. Sudah dibuat tetapi **belum dipasang**; lihat serah-terima di bawah.

## Serah-terima HTTP gateway (untuk Mas Mamet)

`createHttpAdminGateway(request)` tidak membuat API client sendiri. Fungsi `request` disuntikkan dan bentuknya sama dengan `apiFetch`. Gateway ini baru diuji dengan requester palsu, **belum pernah memanggil backend nyata**.

### Yang perlu disediakan

1. **CSRF di `src/api/client.ts`**: kirim `X-CSRF-Token` pada POST dan PATCH. Ambil token lewat `GET /auth/csrf` secara single-flight, dan ambil ulang setelah login dan logout. Tanpa ini semua aksi tambah dan ubah ditolak 403 `CSRF_INVALID`.
2. **Cookie sesi**: pastikan cookie `jp_session` ikut terkirim. Jika API berbeda origin dengan FE, `apiFetch` perlu `credentials: "include"`. Gateway tidak mengaturnya.
3. **AuthContext** yang menghasilkan nilai `AdminSession` (lihat "Interface sesi" di atas).
4. Opsional: `category(id)` dan `team(id)` di `src/api/endpoints.ts` (sekarang konstanta lokal di `httpGateway.ts`), dan `error.details` pada `ApiRequestError`.

Jika client yang sudah ber-CSRF diekspor dengan nama lain, serahkan fungsi itu ke gateway selama tanda tangannya `<T>(path, options?) => Promise<T>` dan tetap melempar `ApiRequestError`.

### Tempat memasang

Di `src/App.tsx` (atau file komposisi route milik Mas Mamet). Buat gateway **di luar komponen** supaya referensinya tetap; jika dibuat saat render, halaman akan memuat ulang data terus-menerus.

```tsx
import { apiFetch } from "./api/client";
import { AdminRoutes, createHttpAdminGateway } from "./features/admin";

const adminGateway = createHttpAdminGateway(apiFetch);

// di dalam <Routes>:
<Route path="/admin/*" element={<AdminRoutes session={session} gateway={adminGateway} />} />
```

`AdminRoutes` tidak memasang gateway apa pun secara default.

### Cek setelah dipasang (pakai database pengembangan sendiri)

- Daftar kategori, tim, dan lokasi tampil; pencarian dan halaman lokasi bekerja.
- Tambah dan ubah berhasil (bukti CSRF jalan).
- Nama atau kode duplikat menampilkan pesan konflik (409).
- Setelah logout, halaman admin meminta masuk.

## Status D2 awal

| Modul | Halaman | Sumber data |
|---|---|---|
| Kategori | `/admin/kategori` | mock |
| Tim | `/admin/tim` | mock |
| Lokasi parkir | `/admin/lokasi` | mock |

Aturan tim di form:

- Kapasitas divalidasi dari teks input (hanya angka, 1 sampai 2147483647). Jika server mengirim `activeAssignmentCount`, kapasitas tidak boleh di bawah angka itu. Jika tidak dikirim, server yang menolak dengan 409 `TEAM_AT_CAPACITY`.
- Menonaktifkan tim tetap boleh walau masih ada penugasan aktif. Dialog konfirmasi menjelaskan bahwa penugasan itu tetap tercatat dan dapat diselesaikan, tetapi tim tidak menerima penugasan baru.

Aturan lokasi parkir:

- Pencarian, filter status, dan pagination diproses server (`search`, `status`, `page`, `limit`).
- Form tambah hanya mengirim `code`, `name`, `latitude`, `longitude`, `status`. Koordinat divalidasi dari teks input (maksimal 7 desimal).
- Form ubah hanya mengirim field yang berubah di antara `name`, `status`, `addressNote`.
- Catatan alamat belum bisa dikosongkan: kolom kosong tidak dikirim (tidak `""`, tidak `null`). Jalur pengosongan dengan `null` sudah disiapkan tetapi dimatikan lewat `ADDRESS_NOTE_CLEAR_ENABLED` di `api/addressNote.ts`. Ubah menjadi `true` setelah Ode memperbarui OpenAPI. `""` tidak pernah dikirim.
- Menonaktifkan = `status: "NONAKTIF"`. Mengaktifkan kembali lewat form ubah dengan memilih status (disetujui Ode); perubahan status selalu lewat dialog konfirmasi.
- Di bawah pilihan status ada penjelasan beda `RESMI_AKTIF` (bisa dipakai penempatan) dan `MENUNGGU_VERIFIKASI` (belum bisa).

Tidak ada aksi hapus karena backend tidak punya DELETE untuk master data. Tidak ada parameter `sort`, dan tidak ada pengurutan di browser.

### Keputusan Ode

- **Kategori dan tim: penyaringan di browser (disetujui).** `GET /report-categories` dan `GET /teams` mengembalikan daftar lengkap tanpa parameter pencarian atau halaman. Halaman admin memfilter dan membagi halaman atas daftar lengkap itu di browser, dengan urutan dari server. Keterangan ini tetap tertulis di UI.
- **`activeAssignmentCount`** akan dijadikan wajib di OpenAPI. Sampai kontraknya berubah, UI tetap menangani kasus field ini tidak ada.
- **`addressNote`**: tidak dikirim saat POST. Pada PATCH, tidak dikirim = tidak berubah, `null` = dikosongkan, dan `""` tidak boleh dikirim. OpenAPI akan diperbaiki Ode.

## Kebutuhan dari file bersama

Daftar route, endpoint, tipe, dan kebutuhan CSRF ada di komentar TODO pada [`paths.ts`](./paths.ts).

## Melihat tampilan tanpa login

Jalankan `npm run dev`, lalu buka `http://localhost:5173/src/features/admin/dev/preview.html`. Halaman ini memakai sesi **mock** dan tidak ikut dalam build produksi.
