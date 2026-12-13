# PUBLIC_PLAN.md - Public Site Redesign Audit, Implementation & Backend Requests

Branch: `ui/public-redesign` (Ode, branched from `origin/main` `8113b58` in dedicated worktree).
Status: **UI redesign completed for all UI-only scope**; backend-dependent privacy/endpoint items documented below.

## 1. Completed UI Work (per Page)

| Page | Route | Files Changed / Added | Status |
| --- | --- | --- | --- |
| Root & Theme | `/` shell | `index.html`, `src/index.css` | Done (title `Jaga Parkir`, `.public-map` grayscale + popup rules) |
| Public Status Mapping | Shared | `src/constants/publicStatus.tsx`, `src/constants/publicStatus.test.ts` | Done (single mapping: `TERVERIFIKASI`, `DITANGANI`, `SELESAI`; KTA `AKTIF`/`KEDALUWARSA`/`TIDAK_VALID`) |
| Shell, Header, Footer, Helpers | Shared | `src/features/shared/Layout.tsx`, `src/features/admin/components/notices.tsx`, `src/features/citizen/useApi.tsx` | Done (asphalt header, dashed marka underline, `Beranda · Peta Laporan · Lokasi Parkir · Juru Parkir · Masuk`, responsive `SimulationPill` with `Escape`, `Masuk admin` footer link, `429` handling, `nowrap` pager) |
| Router & Neon Check Isolation | Routing | `src/constants/routes.ts`, `src/App.tsx` | Done (`/` -> `PublicHomePage`, `ConnectionPage` moved to `/dev/neon-check` behind `DEV` / `VITE_ENABLE_DEV_CHECK`, `/register` and `MASYARAKAT` routes preserved) |
| Beranda (Map-First) | `/` | `src/features/citizen/PublicHomePage.tsx`, `src/features/shared/map/PublicReportMap.tsx`, `src/features/shared/map/publicMarkers.tsx` | Done (compact title, 1-row filter strip + live counter, Surabaya-bounded grayscale map above fold, collapsible legend, empty-state active location markers, 2-col bottom section) |
| Peta Laporan | `/laporan` | `src/features/citizen/PublicMapPage.tsx` | Done (reuses `PublicReportMap`, `Tampilkan laporan selesai` toggle chip, WIB list) |
| Lokasi Parkir | `/lokasi-parkir` | `src/features/citizen/LocationsPage.tsx` | Done (`RESMI_AKTIF` only, 300ms debounced search, single-line table, empty-state reset) |
| Juru Parkir & Detail | `/juru-parkir`, `/juru-parkir/:code` | `src/features/citizen/AttendantsPage.tsx`, `src/features/citizen/AttendantDetailPage.tsx` | Done (search-first UI, min 3 chars, 300ms debounce, `limit: 20`, `<meta name="robots" content="noindex">`, `RESMI_AKTIF` locations only, full KTA + WIB validity from the public DTO, detail resolved by `code`, fixed simulation notice) |
| Detail Laporan Publik | `/laporan/:id` | `src/features/citizen/ReportDetailPage.tsx` | Done (breadcrumb `Peta Laporan › {kode}`, allegation notice, `publicDescription` only, icon timeline with public statuses only, owner view preserved) |
| Masuk | `/login` | `src/features/auth/AuthPage.tsx` | Done (heading `Masuk ke ruang admin`, removed self-registration link from login card; `/register` route still functional) |

## 2. Backend Changes Needed (implemented in backend PR #21)

The five items below were reported as backend gaps and are now implemented on
`FP-Pemrograman-Web-BE` PR #21 (`feat(public-api)`): anonymous report visibility,
canonical parking-location coordinates plus `parkingLocationId`/name, `RESMI_AKTIF` +
`isPublic` filtering for locations, the public Jukir DTO (full KTA, validity, KTA search,
code lookup, 429 rate limit), and the fail-closed `isPublic` flag that hides `QA-Ode-*`
fixtures. The list is kept as the audit trail of what was requested.

1. **Published-only filtering on `GET /api/v1/reports`**: Currently `FP-Pemrograman-Web-BE/src/modules/reports/routes.ts` returns `DIAJUKAN`, `DITINJAU`, `DITOLAK`, and unpublished reports to anonymous callers. Backend must restrict anonymous `GET /reports` and `GET /reports/:id` to published ("Tayang") reports only.
2. **Parking location coordinates & metadata on public report DTOs**: `toPublicReportSummary` and `toPublicReportMarker` in `FP-Pemrograman-Web-BE/src/modules/reports/dto.ts` currently return the report's `latitude`/`longitude` and omit `parkingLocationId` / location name. Backend should place public markers at the parking location coordinates (when location visibility allows) and expose `parkingLocationId` + active location name (or `null` when non-active) so Beranda can rank top 5 locations by published reports.
3. **Server-side active-only location filtering (`RESMI_AKTIF`)**: `GET /api/v1/parking-locations` in `FP-Pemrograman-Web-BE/src/modules/master/locations.ts` should exclude `MENUNGGU_VERIFIKASI` and `NONAKTIF` for non-admin callers.
4. **Public Jukir search, code lookup, rate limit, and KTA whitelist**:
   - `GET /api/v1/attendants` (`FP-Pemrograman-Web-BE/src/modules/master/attendants.ts`) currently only searches `code` / `name` / `locationId`, does not search by KTA number, has no `429` rate limiter, and omits `validFrom`/`validUntil`.
   - `GET /api/v1/attendants/:id` requires a UUID rather than supporting jukir code (`/juru-parkir/JKS-DEMO-001`).
   - Full unmasked KTA numbers require explicit backend authorization before public exposure; FE currently displays only masked KTA (`cardNumberMasked`) from `/attendants/:id/verification`.
5. **QA / test fixture visibility flag**: Public endpoints currently return `QA-Ode-*` records; backend needs a visibility flag so test fixtures are excluded server-side rather than via UI string matching.

## 3. Verification Results

- `npm run typecheck`: PASS
- `npm run build`: PASS
- `npm test`: PASS (10 test files, 63 tests)
- Playwright live verification (`1440x900`, `1024x768`, `390x844`):
  - Beranda map box at `1440x900`: `y=275, height=540` (above the fold, >= 420px).
  - `SimulationPill` opens and closes on `Escape`; mobile popover fits within `390px` viewport.
  - DOM scan: zero occurrences of `"neon"`, `"Mode mock"`, `"Endpoint"`, or `"Data fiktif"` on public pages (`QA-Ode-*` appears only from live DB records).
  - Map tested with 0 published reports (live empty state with active location markers), 1 marker, 10 markers, and stacked markers.

## 4. FE follow-ups consuming the new backend contract (this branch)

- Detail jukir diresolusikan lewat kode: rute publik menjadi `/juru-parkir` dan `/juru-parkir/:code`, memakai `GET /attendants/code/:code`; verifikasi tetap memakai id internal dari respons lookup, sehingga UUID tidak pernah muncul di URL.
- Nomor KTA penuh ditampilkan dari `ktaNumber` pada DTO publik, bersama `validFrom`/`validUntil` (diformat WIB oleh helper tanggal). Masking dihapus.
- Beranda menghitung peringkat lima lokasi dari `parkingLocationId` pada marker yang tayang, bukan dari urutan tabel lokasi; logika dipisah ke `publicLocationRanking.ts` dengan tes.
