# Jaga Parkir Frontend — runnable bootstrap v0.3

**Scope:** Halaman React + Router + Tailwind yang menguji Express API, Neon PostgreSQL, serta membaca daftar lokasi dan jukir fiktif setelah migrasi/seed. Form upload dan alur laporan lengkap **belum dibuat**.

## Setup
```bash
# Node.js 24 LTS
# .env.local opsional; tanpa file ini frontend memakai /api/v1.
npm install
npm run dev
```

Buka http://localhost:5173. Vite mem-proxy `/api` ke `http://localhost:3000`, jadi backend harus berjalan dan disiapkan mengikuti `jaga-parkir-backend/docs/NEON_SETUP.md`.

**JANGAN isi `DATABASE_URL`, Neon API Key, atau `STORAGE_S3_*` di sini.** Foto nantinya dikirim via `FormData` melalui backend; API client tetap di `src/api/client.ts`.

`VITE_API_BASE_URL` default `/api/v1`. Jika diisi, nilainya harus berakhir `/api/v1`; konfigurasi invalid menampilkan error screen. `npm install` menghasilkan `package-lock.json`; commit setelah review. Jangan gunakan dashboard awal ini sebagai bukti aplikasi penuh selesai.
