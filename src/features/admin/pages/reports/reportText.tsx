import { REPORT_LABELS, type LocationSource, type RejectionReason, type ReportStatus } from "../../../../constants/domain";

/** TODO(Mamet): rejection reason labels belong in src/constants next to REPORT_LABELS. */
export const REJECTION_REASON_LABELS: Record<RejectionReason, string> = {
  DUPLIKAT: "Duplikat",
  BUKTI_TIDAK_MEMADAI: "Bukti tidak memadai",
  BUKAN_PELANGGARAN: "Bukan pelanggaran",
  DI_LUAR_CAKUPAN: "Di luar cakupan",
  LAINNYA: "Lainnya",
};

const BADGE_CLASS: Record<ReportStatus, string> = {
  DIAJUKAN: "bg-sky-100 text-sky-900",
  DITINJAU: "bg-amber-100 text-amber-900",
  TERVERIFIKASI: "bg-emerald-100 text-emerald-900",
  DITUGASKAN: "bg-indigo-100 text-indigo-900",
  DITINDAKLANJUTI: "bg-violet-100 text-violet-900",
  SELESAI: "bg-slate-200 text-slate-800",
  DITOLAK: "bg-rose-100 text-rose-900",
};

/** Handling stage of a report, as text plus colour. Not a finding of guilt. */
export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE_CLASS[status]}`}>
      {REPORT_LABELS[status]}
    </span>
  );
}

/** Shown wherever reports are listed or opened. */
export const REPORT_DISCLAIMER =
  "Data SIMULASI. Laporan berlabel dugaan pelanggaran; status menunjukkan tahap penanganan, bukan putusan.";

/** How the final report coordinates were obtained (`locationSource`). */
export const LOCATION_SOURCE_LABELS: Record<LocationSource, string> = {
  CAMERA_GPS: "GPS kamera saat memotret",
  PHOTO_EXIF: "Metadata lokasi foto",
  DEVICE_GPS: "GPS perangkat",
  MANUAL: "Dipilih manual oleh pelapor",
};
