import type { ReportStatus } from "../../../constants/domain";

/**
 * Parameter peta publik. Kontrak `GET /api/v1/map/reports` hanya menerima empat status
 * yang layak tampil ke publik; DIAJUKAN, DITINJAU, dan DITOLAK ditolak server dengan 400,
 * jadi nilai itu tidak pernah dikirim dari sisi klien.
 */
export const PUBLIC_MARKER_STATUSES = ["TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI", "SELESAI"] as const;
export type PublicMarkerStatus = (typeof PUBLIC_MARKER_STATUSES)[number];

/** Default server bila `status` tidak dikirim. */
export const DEFAULT_PUBLIC_STATUSES: readonly PublicMarkerStatus[] = [
  "TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI",
];

/** Label tampilan per status, sejalan dengan `REPORT_LABELS` di `constants/domain`. */
export const PUBLIC_STATUS_LABELS: Record<PublicMarkerStatus, string> = {
  TERVERIFIKASI: "Terverifikasi",
  DITUGASKAN: "Ditugaskan",
  DITINDAKLANJUTI: "Ditindaklanjuti",
  SELESAI: "Selesai",
};

/** Maksimum `limit` yang diterima server; satu halaman memuat sebanyak mungkin titik. */
export const PUBLIC_MAP_PAGE_SIZE = 500;

/** Jeda penyegaran otomatis peta publik. */
export const PUBLIC_MAP_REFRESH_INTERVAL_MS = 30_000;

/**
 * Satu baris `GET /map/reports`. Hanya field publik: tanpa identitas pelapor, bukti, atau
 * catatan internal. `location` ada hanya setelah admin menyetujui publikasi lokasi.
 */
export type PublicMapMarker = {
  id: string;
  publicCode: string;
  title: string;
  status: ReportStatus;
  categoryId: string;
  occurredAt: string;
  location?: { latitude: number; longitude: number };
};

/**
 * Query string untuk satu halaman. Bentuknya juga memenuhi `Record<string, string | number>`
 * yang dipakai `apiFetch`, jadi bisa langsung dikirim tanpa konversi.
 */
export type PublicMapQuery = {
  status?: string;
  categoryId?: string;
  locationId?: string;
  page: number;
  limit: number;
} & Record<string, string | number | undefined>;

/** Membaca nilai CSV dari URL. Nama tak dikenal dibuang; kosong berarti default. */
export function readStatuses(value: string | null): PublicMarkerStatus[] {
  const parts = (value ?? "").split(",").map((s) => s.trim());
  const chosen = PUBLIC_MARKER_STATUSES.filter((status) => parts.includes(status));
  return chosen.length > 0 ? chosen : [...DEFAULT_PUBLIC_STATUSES];
}

/** Nilai URL untuk sebuah pilihan; "" untuk default supaya URL tetap bersih. */
export function writeStatuses(statuses: readonly PublicMarkerStatus[]): string {
  const ordered = PUBLIC_MARKER_STATUSES.filter((status) => statuses.includes(status));
  return ordered.join(",") === DEFAULT_PUBLIC_STATUSES.join(",") ? "" : ordered.join(",");
}

/**
 * Query untuk satu halaman. Status default dikirim tanpa `status` agar mengikuti kontrak;
 * daftar kosong juga jatuh ke default karena server menolak himpunan kosong.
 */
export function buildPublicMapQuery(
  statuses: readonly PublicMarkerStatus[],
  categoryId: string,
  locationId: string,
  page: number,
): PublicMapQuery {
  const csv = writeStatuses(statuses.length > 0 ? statuses : DEFAULT_PUBLIC_STATUSES);
  return {
    ...(csv ? { status: csv } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(locationId ? { locationId } : {}),
    page: Math.max(1, page),
    limit: PUBLIC_MAP_PAGE_SIZE,
  };
}

/**
 * Kunci filter. Berubah hanya ketika filter berubah, bukan saat data disegarkan, sehingga
 * peta hanya menyesuaikan tampilan pada filter baru dan zoom pengguna tidak direset.
 */
export function mapFilterKey(
  statuses: readonly PublicMarkerStatus[],
  categoryId: string,
  locationId: string,
): string {
  return `${writeStatuses(statuses) || "default"}|${categoryId}|${locationId}`;
}
