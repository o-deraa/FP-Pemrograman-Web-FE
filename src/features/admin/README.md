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

## Kebutuhan dari file bersama

Daftar route, endpoint, tipe, dan kebutuhan CSRF ada di komentar TODO pada [`paths.ts`](./paths.ts).

## Melihat tampilan tanpa login

Jalankan `npm run dev`, lalu buka `http://localhost:5173/src/features/admin/dev/preview.html`. Halaman ini memakai sesi **mock** dan tidak ikut dalam build produksi.
