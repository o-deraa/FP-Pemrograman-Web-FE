/** Mirrors the accepted API contract; never invent statuses in components. */
export const USER_ROLES = ["MASYARAKAT", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const LOCATION_SOURCES = ["CAMERA_GPS", "PHOTO_EXIF", "DEVICE_GPS", "MANUAL"] as const;
export type LocationSource = (typeof LOCATION_SOURCES)[number];

export const REPORT_STATUSES = [
  "DIAJUKAN", "DITINJAU", "TERVERIFIKASI", "DITUGASKAN",
  "DITINDAKLANJUTI", "SELESAI", "DITOLAK",
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_LABELS: Record<ReportStatus, string> = {
  DIAJUKAN: "Diajukan",
  DITINJAU: "Ditinjau",
  TERVERIFIKASI: "Terverifikasi",
  DITUGASKAN: "Ditugaskan",
  DITINDAKLANJUTI: "Ditindaklanjuti",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

export const REJECTION_REASONS = [
  "DUPLIKAT", "BUKTI_TIDAK_MEMADAI", "BUKAN_PELANGGARAN",
  "DI_LUAR_CAKUPAN", "LAINNYA",
] as const;
export type RejectionReason = (typeof REJECTION_REASONS)[number];

export const VERIFICATION_RESULTS = [
  "COCOK", "TERDAFTAR_LOKASI_LAIN", "KTA_TIDAK_AKTIF",
  "LOKASI_TIDAK_AKTIF", "LOKASI_BELUM_DIPILIH",
  "DATA_TIDAK_MEMADAI", "TIDAK_DITEMUKAN",
] as const;
export type VerificationResult = (typeof VERIFICATION_RESULTS)[number];

export const UI_DEFAULTS = {
  pageSize: 10,
  dashboardPollingIntervalMs: 30_000,
  maxEvidenceFiles: 3,
  maxEvidenceFileBytes: 10 * 1024 * 1024,
} as const;
