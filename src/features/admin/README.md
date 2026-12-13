# Konsol Admin

Kategori, tim, dan lokasi parkir sudah memanggil API lewat HTTP gateway. Halaman lain masih placeholder ("Modul sedang dikembangkan").

**Belum pernah diuji ke backend nyata**; sejauh ini hanya dengan data dan respons palsu.

## Pemasangan

Sudah dipasang di `src/App.tsx` (komponen `AdminApp`), yang mengubah nilai `useAuth()` menjadi `AdminSession` lalu merender `<AdminRoutes session={session} headerActions={...} />`. Tidak ada yang perlu ditambahkan di sana.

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

Halaman D2 mengambil data lewat `AdminGateway` (`api/gateway.ts`), bukan memanggil `apiFetch` langsung. Bentuk method dan envelope respons mengikuti `docs/openapi.yaml` backend.

| Prop `gateway` | Sumber data |
|---|---|
| tidak diisi | `api/httpGateway.ts` dengan `apiFetch` bersama (default aplikasi) |
| mock, bersama `dataMode="mock"` | `api/mockGateway.ts`, hanya untuk preview dev |
| `null`, atau `dataMode="mock"` tanpa gateway | Tidak ada; halaman menampilkan "Adapter API belum tersedia" |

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
- Catatan alamat belum bisa dikosongkan: kolom kosong tidak dikirim (tidak `""`, tidak `null`). Jalur pengosongan dengan `null` sudah disiapkan tetapi dimatikan lewat `ADDRESS_NOTE_CLEAR_ENABLED` di `api/addressNote.ts`. Ubah menjadi `true` setelah Ode memperbarui OpenAPI. `""` tidak pernah dikirim.
- Menonaktifkan = `status: "NONAKTIF"`. Mengaktifkan kembali lewat form ubah dengan memilih status (disetujui Ode); perubahan status selalu lewat dialog konfirmasi.
- Di bawah pilihan status ada penjelasan beda `RESMI_AKTIF` (bisa dipakai penempatan) dan `MENUNGGU_VERIFIKASI` (belum bisa).

Tidak ada aksi hapus karena backend tidak punya DELETE untuk master data. Tidak ada parameter `sort`, dan tidak ada pengurutan di browser.

### Keputusan Ode

- **Kategori dan tim: penyaringan di browser (disetujui).** `GET /report-categories` dan `GET /teams` mengembalikan daftar lengkap tanpa parameter pencarian atau halaman. Halaman admin memfilter dan membagi halaman atas daftar lengkap itu di browser, dengan urutan dari server. Keterangan ini tetap tertulis di UI.
- **`activeAssignmentCount`** akan dijadikan wajib di OpenAPI. Sampai kontraknya berubah, UI tetap menangani kasus field ini tidak ada.
- **`addressNote`**: tidak dikirim saat POST. Pada PATCH, tidak dikirim = tidak berubah, `null` = dikosongkan, dan `""` tidak boleh dikirim. OpenAPI akan diperbaiki Ode.

## Kebutuhan dari file bersama

Route dan endpoint yang masih kurang ada di komentar TODO pada [`paths.ts`](./paths.ts).

## Melihat tampilan tanpa login

Jalankan `npm run dev`, lalu buka `http://localhost:5173/src/features/admin/dev/preview.html`. Halaman ini memakai sesi **mock** dan tidak ikut dalam build produksi.
