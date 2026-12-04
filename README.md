# Jaga Parkir Frontend — runnable bootstrap v0.3

**Scope:** Halaman React + Router + Tailwind yang menguji Express API, Neon PostgreSQL, membaca daftar lokasi dan jukir fiktif. Form upload dan alur laporan lengkap **belum dibuat**.

## Setup
```bash
# Node.js 24 LTS
cp .env.example .env.local     # Windows PowerShell: Copy-Item .env.example .env.local
npm install
npm run dev
```

Buka http://localhost:5173. Backend berjalan terpisah pada http://localhost:3000 dan harus disiapkan mengikuti `jaga-parkir-backend/docs/NEON_SETUP.md`.

**JANGAN isi `DATABASE_URL`, Neon API Key, atau `STORAGE_S3_*` di sini.** Foto nantinya dikirim via `FormData` melalui backend; API client tetap di `src/api/client.ts`.

Setelah instalasi, commit `package-lock.json`; starter dibangun offline sehingga tidak memalsukan lockfile. Jangan gunakan dashboard awal ini sebagai bukti aplikasi penuh selesai.

## Instruksi coding agent

`AGENTS.md` (utama), `AGENT.md` (pintasan), dan `docs/AGENT_PROMPTS.md` disimpan langsung di repository. Sesuai keputusan kelompok, dokumen ini boleh dikomit selama pengembangan; tidak perlu installer Local Agent Pack atau hook pembatasan file agent. Setiap anggota tetap wajib bekerja di branch pribadi `<nama>` dan hanya ketua yang melakukan merge ke `main`. Jangan commit `.env` atau credential.
