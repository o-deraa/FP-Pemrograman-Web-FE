# Jaga Parkir — Agent Instructions

Instruksi ini berada langsung di repository untuk membantu coding agent selama pengembangan. File ini boleh di-commit dan di-push bersama project menurut keputusan tim. Jangan commit secret, token, data identitas asli, `.env`, atau kredensial Neon. Bila kampus mempunyai aturan pengungkapan AI, patuhi aturan tersebut.

## Mandatory Jaga Parkir onboarding

Before editing, read `/PROJECT.md` and your assigned `/docs/team/0X-....md`.
Follow `PROJECT.md` §0 and §8 strictly. If member identity, personal branch name,
or current task is not explicitly provided, ask the user first and remain read-only.
Never work directly on `main`; never commit, push, create PR, or merge without
appropriate explicit approval. Repo scan does not authorize changes.

> **Penting:** Starter sudah memiliki kode awal. Baca struktur file dan dokumen `docs/IMPLEMENTATION_STATUS.md` (backend) / `README.md` (frontend) sebelum menjalankan instruksi bootstrap lama di bawah. Jangan timpa kode yang sudah ada.

---

# v0.4 — WAJIB: Branch Pribadi Setiap Anggota (BEFORE ANY CODE CHANGE)

> **PRIORITAS TERTINGGI UNTUK CODING AGENT.** Ketentuan ini berlaku baik untuk frontend maupun backend. Baca bersama `docs/TEAM_WORKFLOW.md`.

1. **Identifikasi pemilik sesi terlebih dahulu.** Gunakan nama/slug anggota yang diberikan manusia, bukan menebak dari `git config`, nama perangkat, atau nama akun GitHub. Jika belum tersedia, **tanyakan nama/slug anggota sebelum mengubah file apa pun**. Format branch personal wajib `<nama-singkat>` (huruf kecil, angka, tanda hubung; contoh: `andi`, `siti-nur`). Setiap anggota punya **satu branch pribadi per repository yang ia kerjakan**; branch bernama sama di FE dan BE tetap merupakan branch yang terpisah.
2. **Cek Git sebelum bekerja:** `git status --short`, `git branch --show-current`, dan `git remote -v`. Jika ada perubahan yang belum di-commit atau branch aktif bukan milik anggota tersebut, **jangan ubah, reset, checkout paksa, stash, atau buang pekerjaan**; laporkan dan minta arahan. Jangan menganggap `main` boleh diedit.
3. **Jika branch pribadi belum ada**, setelah `main` dan `origin` siap serta working tree bersih: `git switch main` → `git pull --ff-only origin main` → `git switch -c <nama-singkat>` → `git push -u origin <nama-singkat>`. Jika branch sudah ada, checkout branch tersebut dan sinkronkan secara aman; jangan buat branch duplikat tiap task. Jika repo belum punya Git/initial commit, **ketua lebih dulu menyiapkan dan push baseline `main`** sebelum anggota membuat branch masing-masing.
4. **Seluruh perubahan fitur, kontrak, seed, dokumentasi, perbaikan bug, dan pengujian dilakukan di branch pribadi anggota tersebut**; dilarang commit/push langsung ke `main`. Agent tidak boleh melakukan merge ke `main`, menghapus branch, force-push, rebase paksa, atau mengubah branch anggota lain. Semua merge ke `main` **dilakukan manual oleh ketua** setelah review.
5. Setelah menyelesaikan task: jalankan pemeriksaan lokal relevan, commit kecil pada branch pribadi, push ke origin, dan siapkan Pull Request dari `<nama>` ke `main` (ketua yang memutuskan merge). Sertakan perubahan, hasil tes, dampak API/schema, dan keterbatasan. **GitHub Issues dan CI tidak diwajibkan.**
6. Sebelum task berikutnya dan sesudah perubahan `main` hasil merge, sinkronkan branch pribadi dengan `origin/main` secara hati-hati (`git fetch origin` lalu `git merge origin/main` dari branch pribadi yang bersih). Jika konflik, jangan pilih overwrite otomatis; selesaikan dengan penanggung jawab kode. **Jangan menjalankan perintah Git yang destruktif** demi mengatasi konflik.
7. Untuk inisialisasi awal oleh ketua, satu-satunya pengecualian adalah pembuatan *baseline* `main` pertama yang berisi starter dan dokumentasi. Setelah baseline tersebut dipush, ketua sendiri juga mengembangkan fitur lewat branch pribadinya.

**Stop rule:** jangan mengubah source code jika identitas anggota, branch kerja, atau kondisi working tree belum jelas.

---

# v0.3 ADDENDUM — Neon-connected bootstrap

- A working-source React/Vite/Router/Tailwind connection page is now present in `src/App.tsx`. Do not reinitialize or overwrite it. Run install/build first.
- FE only knows `VITE_API_BASE_URL` in `.env.local`. Neon database URL, secret access key and bucket details belong only in backend `.env`.
- `src/App.tsx` is a **development connectivity page** reading health, dev DB status, fictional locations/attendants. This is NOT a finished citizen/admin interface.
- BE Neon live connectivity and photo storage PUT/GET/DELETE are tested by backend `npm run neon:smoke` after user supplies credentials; FE must not attempt storage writes.
- GitHub Issues and CI are skipped; manual review/merge with local checks.

---

# AGENTS.md — Jaga Parkir FRONTEND

> **Agent operating contract (initialization release v0.2 — Neon storage locked).** Read this project instruction file FIRST. This is an **academic simulation**, not the official Surabaya government application.

## Identity and boundaries
- Repo: `jaga-parkir-frontend` only. Do not embed an Express server or Prisma/database connection here.
- Goal: accessible React + React Router + Tailwind CSS application with public/citizen and admin routes, connected to backend via `fetch` and `/api/v1` contract.
- Only two logged-in account roles: `MASYARAKAT`, `ADMIN`. Anonymous users may browse sanitized public data.
- ALL seeded jukir/locations/cards are **SIMULASI**. Show a visible disclaimer when presenting verification data. `Data tidak ditemukan` != `jukir ilegal`.
- Never leak reporter personal data, uploaded raw photos containing identifying details, private administrative data, tokens, or backend env secrets.

## Required files to read
1. `docs/PROJECT_SPEC.md`, `docs/DECISIONS.md`, `docs/QA_PLAN.md` (already present).
2. `src/constants/domain.ts` and `src/constants/routes.ts` — stable status labels/route paths.
3. `src/api/endpoints.ts` and `src/types/api.ts` — API contract snapshot.
4. **Canonical** API contract is at sibling backend repo `docs/openapi.yaml` (do not assume sibling folder always exists; request current version).
5. `src/config/env.ts` — browser-safe env configuration.

## First task — bootstrap only
When prompted to initialize project:
1. Inspect current tree, pin compatible Node LTS, React, TypeScript, Vite, React Router, Tailwind CSS versions; document selected versions; commit lockfile.
2. Set up React app entry, React Router, Tailwind, base layouts for public/citizen/admin, error boundary, route guard (UX only; BE enforces auth).
3. Add `.env.example`, shared fetch client, and minimal `/` page that fetches `GET /health` from configured backend and handles loading/success/error.
4. Add typecheck/lint/test scripts and a smoke test; stop after bootstrap. Do not generate 20 unfinished pages in a single PR.
5. Report commands and tests actually run; if backend unavailable, report the blocker and show fallback error state, not fabricated demo data presented as real.

## Domain and UX contract
- Lookup jukir by **code ID**, **name**, and/or `locationId` (filters can be combined). Location means stored assignment interval, **not GPS tracking**.
- On verification show current card status, validity, placement, source type `SIMULASI`, and state when selected location is missing. Never label somebody illegal due to missing data.
- Report statuses are exactly: `DIAJUKAN`, `DITINJAU`, `TERVERIFIKASI`, `DITUGASKAN`, `DITINDAKLANJUTI`, `SELESAI`, `DITOLAK`.
- A duplicate is `DITOLAK` with reason `DUPLIKAT` and visible link to first canonical report (`duplicateOfReportId`). There is NO `DIGABUNGKAN` status. A later new incident at same location is not automatically duplicate.
- `MASYARAKAT`: create with photo, map coordinates, category, occurrence time, description; see own reports/timeline, update/soft-delete only if DIAJUKAN.
- `ADMIN`: review, accept/reject, assign, start, resolve with evidence; manage jukir/cards/placements/locations/categories/teams and dashboard.
- Source dropdown options from backend, not hard-coded; centralize routes and API paths; use React components/props/useState/useEffect/Fetch API.
- Always show accessible loading, empty, API validation errors, `401/403/409` conflict, and retry states. Do not infer success before API returns success.
- Dashboard refresh from backend every 30s while active and immediately after successful mutations. Do NOT compute totals from currently paginated table rows.

## API & typing discipline
- Backend `docs/openapi.yaml` is canonical. `src/types/api.ts` is a **human-authored bootstrap snapshot**, not an auto-synced generated contract yet. Once OpenAPI generation is installed, replace snapshots with generated types/clients after peer review.
- Use `src/api/client.ts` for common fetch/error handling. Do not `fetch('http://localhost:3000')` directly in components; read `VITE_API_BASE_URL`.
- Keep `.env` secrets out of Git; browser `VITE_` values are public. Auth P2 uses JWT in HttpOnly `jp_session` cookie (`Path=/api/v1`, `SameSite=Lax`, `Secure` on production HTTPS) and is **implemented in backend P4**. `GET /auth/csrf` returns `{data:{csrfToken}}` even before login; server binds a token hash to pre-session ID or JWT jti, rotates on GET and invalidates on login/logout. Send `X-CSRF-Token` on every mutation including register/login/logout; missing/invalid/expired token returns 403 CSRF_INVALID. Login returns `{data:{user,expiresAt}}`, no token; logout returns 204. Never put JWT in localStorage. FE must fetch a fresh CSRF token after login and after logout, and must not run two CSRF fetches in parallel for the same session context.
- Do NOT hard-code status labels, endpoint strings, or API data shapes across components.
- All mutable admin actions require API authorization; hiding a button is insufficient for security.
- For multipart report upload, use `FormData` and allow browser to set boundary; do not force `Content-Type: application/json`. Backend handles uploads to private Neon Object Storage; frontend sees only authorized temporary URLs.


## Photo storage policy — ACCEPTED (Neon Object Storage)
- **Frontend NEVER accesses Neon PostgreSQL or Neon Object Storage directly.** Do not install S3/Neon storage SDKs in React or add storage credentials to `VITE_*` values.
- Use the existing `POST /api/v1/reports` and `POST /api/v1/reports/{id}/resolve` multipart/form-data contracts. Send selected image files in `FormData` using the exact OpenAPI field names `evidenceFiles` (array) / `evidenceFile` (single). The browser must set multipart boundaries automatically.
- Local validation before submission: JPEG/PNG/WebP only, maximum **10 MiB (10,485,760 bytes) per input file before processing**, **1 to 3 photos per report** (maximum **30 MiB / 31,457,280 file bytes total**, excluding multipart overhead); admin `evidenceFile` follows the same per-file limit; show user-friendly invalid-size/type/count errors. Backend validation is authoritative.
- Show upload loading/progress state where supported, display clear failure/413 messages, and prevent accidental duplicate submit while pending. Only show success after the API succeeds; clean up object URLs created for previews when no longer needed.
- `ReportEvidence.url` is **optional**, time-limited, and only returned when the viewer is authorized. Never construct a storage URL from `storageKey`, never persist URLs or upload images in localStorage, and refresh via API if signed URL expires.
- Public list/map/detail use `PublicReportSummary` / `PublicReportDetail`: no precise coordinates for early statuses; `location` contains precise incident coordinates only when verified status and publishLocation=true; admin can revoke without status change, with audit. Never expose raw unmoderated evidence photos, reporter identity, EXIF, object keys, or private file URLs. Public detail exposes only moderated publicDescription, never raw description. Public logs omit actorId/note. Owner/admin `ReportDetail` carries full latitude/longitude, `locationSource`, `locationNote`, `locationConfirmed: true`; private logs include actorId/note. Display a neutral placeholder until a safely redacted public photo policy is implemented.
- Backend owns the choice of private bucket, file upload, authorization, and presigned reads. See `docs/STORAGE_NEON.md` and `docs/openapi.yaml` (canonical BE).

## Code structure & testing
- Organize `src/pages/{public,citizen,admin}`, `src/components/{ui,reports,attendants,layout}`, `src/api`, `src/constants`, `src/types`, `src/hooks` as needed.
- Prefer semantic elements, explicit form labels, responsive Tailwind patterns, keyboard navigation.
- Test main routes and flows with UI/React tests; include role guard UX, loading/empty/error, verification results, duplicate link, pagination, dashboard count expectations.
- Do not add unrelated state libraries or design systems unless group approves. Use React built-ins first.
- When changing API field/endpoint: request a contract change PR against backend, do not silently diverge.

## Collaboration / DoD
- Work on scoped task in your personal `<nama>` branch; small PR, screenshots for visual changes, and local test commands/results. GitHub Issues and CI are optional and not required for this course project.
- Do not overwrite another member's module or remove failing tests to make a manual check pass.
- One reviewer besides author, prioritizing backend reviewer for API touches. Treat decisions marked `ACCEPTED` as locked without group approval.
- If product docs are absent, request the product specification from the maintainer; never invent official policy, credentials, or a new role.
