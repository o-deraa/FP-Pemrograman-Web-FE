# DESIGN_PLAN — Redesign konsol admin Jaga Parkir

Status: rencana kerja. Diperbarui 13 Des 2026.
Branch: `ui/console-redesign` (worktree `FE-redesign`). Basis commit: `4477ca3`.

---

## 1. Pemetaan screenshot ke route

| Screenshot | Route | Komponen utama |
|---|---|---|
| `5180-00b-after-login` | `/login` | `features/auth/AuthPage.tsx`, `features/shared/Layout.tsx` |
| `5180-01-dasbor` | `/admin` (tanpa sesi) | `features/admin/guard/AdminGuard.tsx` → `components/states.tsx` (`UnauthenticatedState`) |
| `5180-11-dasbor` | `/admin` | `pages/dashboard/DashboardPage.tsx`, `DashboardSections.tsx` |
| `5180-12-antrean` | `/admin/laporan` | `pages/reports/ReportsQueuePage.tsx`, `components/ListToolbar.tsx` |
| `5180-13-peta` | `/admin/peta` | `pages/map/AdminMapPage.tsx`, `MapFilters.tsx`, `MapLegend.tsx`, `MarkerList.tsx`, `ReportMap.tsx` |
| `5180-14-jukir` | `/admin/jukir` | `pages/attendants/AttendantsPage.tsx` |
| `NEW-06-kategori` | `/admin/kategori` (preview dev) | `pages/categories/CategoriesPage.tsx` |
| `NEW-09-tab-publikasi` | `/admin/laporan/:id`, tab Publikasi | `pages/reports/ReportDetailPage.tsx`, `PublicationSection.tsx` |

## 2. Sumber data: nyata atau mock?

Diperiksa dengan `grep mockGateway` dan pembacaan `routes.tsx`:

- **Semua halaman admin membaca API nyata** lewat `AdminGateway` (`api/httpGateway.ts`).
- `api/mockGateway.ts` hanya dipakai oleh `dev/preview.tsx` (halaman preview tanpa login) dan oleh `AdminRoutes` bila `dataMode="mock"`.
- Banner "Mode mock" pada `NEW-06-kategori` berasal dari **harness preview dev**, bukan dari logika halaman Kategori. Tidak ada data palsu yang ditanam di halaman.
- Konsekuensi: banner mock boleh tetap ada untuk dev, tetapi wajib hilang di build produksi (G1/K3). Tidak ada data yang perlu diganti dengan data karangan.

## 3. Temuan yang mengubah rencana

1. **Dua palet bertabrakan.** Brief bagian 2 (Inter/Plus Jakarta, slate–teal) lalu digantikan eksplisit oleh bagian 2 kedua ("Marka Jalan ... replaces all previous palettes"). Saya memakai **Marka Jalan**: asphalt, road-white, marka, mangrove, bata, concrete; font Bricolage Grotesque + IBM Plex Sans + IBM Plex Mono.
2. **Desain Tailwind default sudah ada di working tree** (pekerjaan belum di-commit, 57 berkas). Phase A mengganti tokennya, bukan menimpanya kembali ke kode lama.
3. **`getAdminBreadcrumbs` dipakai hanya oleh layout**, tidak ada tes. Semantiknya bisa diubah tanpa risiko.
4. **G3 butuh keputusan bentuk.** Breadcrumb dan `h1` sama-sama menampilkan nama halaman. Solusi: breadcrumb hanya berisi **leluhur** (mis. "Antrean laporan"), `h1` hanya berisi halaman saat ini. Halaman daftar tidak lagi menampilkan breadcrumb.
5. **Token warna belum ada di repo.** `src/index.css` hanya berisi `@import "tailwindcss"` + aturan dasar, jadi token baru masuk lewat `:root` + `@theme inline`.

## 4. Berkas per layar

### Chrome global (Phase A)
| Berkas | Perubahan |
|---|---|
| `src/index.css` | `:root` variabel Marka Jalan, `@theme inline` (warna, radius, font), font Google, aturan dasar, focus ring, reduced-motion |
| `src/features/admin/components/ui.ts` | token tombol/tautan/kartu/tabel/kode, focus ring |
| `src/features/admin/components/badges.tsx` | chip status = ikon + teks + warna; `ActiveBadge`, `NeutralChip` |
| `src/features/admin/components/notices.tsx` | `SimulationPill` (popover), `SimulationFooter`, `MockBadge` |
| `src/features/admin/components/cards.tsx` | permukaan + header memakai token |
| `src/features/admin/components/AdminPageHeader.tsx` | font display, baris meta |
| `src/features/admin/components/states.tsx` | warna state memakai token |
| `src/features/admin/components/fields.tsx` | input/label/error memakai token |
| `src/features/admin/components/{Pagination,ListToolbar,FlashMessage,InlineAlert,AdminDialog,ConfirmDialog,AdminErrorBoundary}.tsx` | token |
| `src/features/admin/layout/AdminLayout.tsx` | header & sidebar asphalt, pill simulasi, badge MOCK, footer strip, breadcrumb leluhur saja |
| `src/features/admin/layout/AdminSidebar.tsx` | navigasi gelap, penanda aktif marka, footer tidak terpotong |
| `src/features/admin/layout/AdminBreadcrumb.tsx` | hanya leluhur, tanpa root "Konsol Admin" |
| `src/features/admin/navigation.ts` | `getAdminBreadcrumbs` → leluhur saja, label halaman terpisah |
| `src/features/admin/components/icons.tsx` | tambah glyph `info`, `minusCircle` (tanpa dependensi) |
| `src/App.tsx` | tombol Keluar memakai token |
| `src/features/shared/Layout.tsx` | strip simulasi satu baris (bukan strip kuning) |

### Sign-in & guard (Phase B)
`features/auth/AuthPage.tsx`, `features/shared/Layout.tsx`, `components/InlineAlert.tsx`, `components/states.tsx`.

### Dasbor (Phase C)
`pages/dashboard/DashboardPage.tsx`, `DashboardSections.tsx`, `components/StatusBadge` (pemakaian), `pages/dashboard/*` helper.

### Antrean (Phase D)
`pages/reports/ReportsQueuePage.tsx`, `components/ListToolbar.tsx`, `components/Pagination.tsx`, `pages/reports/reportText.tsx`.

### Detail & Publikasi (Phase E)
`pages/reports/ReportDetailPage.tsx`, `StatusStepper.tsx`, `StatusTimeline.tsx`, `PublicationSection.tsx`, `PublicationDialog.tsx`, `PublicationPreview.tsx`, `EvidenceGallery.tsx`, `AssignDialog.tsx`, `ResolveDialog.tsx`, `ReportActionDialog.tsx`, `DuplicatePicker.tsx`.

### Peta (Phase F)
`pages/map/AdminMapPage.tsx`, `MapFilters.tsx`, `MapLegend.tsx`, `MarkerList.tsx`, `ReportMap.tsx`, `statusMarker.ts`.

### Master data (Phase G)
`pages/attendants/*`, `pages/categories/*`, `pages/teams/*`, `pages/locations/*`.

## 5. Urutan kerja

1. **Phase A** — token + chrome global (G1–G8), tipografi, tombol, chip, sidebar, pola page header, sistem notifikasi simulasi.
2. **Phase B** — sign-in + guard (L1–L4).
3. **Phase C** — dasbor (D1–D6).
4. **Phase D** — antrean (Q1–Q6).
5. **Phase E** — detail + publikasi (R1–R6).
6. **Phase F** — peta (M1–M5).
7. **Phase G** — juru parkir, kategori, tim, lokasi (J, K + pola sama).

Setelah tiap fase: `npm run typecheck`, `npm run test`, `npm run build`, lalu commit terpisah.

## 6. Penyimpangan yang sudah diketahui

- Hover tombol primary tidak punya token sendiri di brief; dipakai `brightness` alih-alih hex baru.
- `text-[32px]` untuk angka dasbor memakai nilai arbitrer Tailwind karena skala brief (32) bukan langkah bawaan.
- Font diambil dari Google Fonts lewat `@import` CSS (tanpa dependensi npm). Bila offline, jatuh ke `system-ui` dan `ui-monospace`.
- `buttonClass.danger` tidak lagi merah (bata hanya untuk data tidak valid), tetapi tetap ada agar pemanggil tidak berubah.
- Radius 6/10/14 px menjadi token `rounded-control`, `rounded-card`, `rounded-dialog`.
- **Indikator status: ikon berwarna, bukan titik/bentuk.** Titik dan kode bentuk dihapus. Satu sumber: `pages/reports/statusStyle.tsx` (`label`, `icon`, `token`, `hex`, `markerFill`, `markerInk`, plus `StatusIcon` dan `StatusMarkerPreview`). Dipakai dasbor, chip antrean, stepper, legenda peta, dan marker Leaflet.
- **DITOLAK digelapkan ke `#81868B`** (`--concrete-ink`). `#8A8F94` hanya mencapai 2,91:1 di atas road-white, gagal ambang 3:1; brief memerintahkan menggelapkan warna, bukan kembali ke titik. `--concrete` tetap untuk garis.
- Token baru: `--marka-ink #A67C00` (DIAJUKAN, lebih gelap dari marka tombol), `--ochre-ink #B85C0A` (DITINJAU), `--concrete-ink #81868B` (DITOLAK). `--ochre` dan `--road-blue` tetap ada.
- Chip status memakai latar road-white + garis rule, teks ink; ikon berwarna tidak pernah di atas latar berwarna. Chip filter peta: latar road-white, garis solid 1,5 px asphalt saat aktif, garis putus-putus saat tidak aktif.
- Kode laporan tampil sebagai label kecil **di samping** disc marker, bukan di dalamnya, dan di-escape sebelum masuk markup Leaflet.
- Marker: ikon SVG dirender lewat `renderToStaticMarkup` dari `Icon` yang sama, jadi tidak ada salinan path.

## 7. Pertanyaan terbuka

1. Apakah pendaftaran mandiri (`/register`, "Belum punya akun? Daftar") memang fitur resmi? Saat ini route ada; brief L3 meminta tautannya dihapus dari sign-in.
2. Basemap mana yang berlisensi untuk produksi? Sementara: tile OSM + filter CSS `grayscale`, atribusi tetap tampil.
3. Apakah API mengembalikan jumlah pemakaian per kategori (untuk K4)? Belum ada di kontrak yang dibaca.
4. Apakah `activeAssignmentCount` selalu ada (dipakai untuk chip kapasitas tim)?
