import type { LocationSource, RejectionReason, ReportStatus } from "../../../../constants/domain";
import { StatusChip } from "../../components/badges";

/** TODO(Mamet): rejection reason labels belong in src/constants next to REPORT_LABELS. */
export const REJECTION_REASON_LABELS: Record<RejectionReason, string> = {
  DUPLIKAT: "Duplikat",
  BUKTI_TIDAK_MEMADAI: "Bukti tidak memadai",
  BUKAN_PELANGGARAN: "Bukan pelanggaran",
  DI_LUAR_CAKUPAN: "Di luar cakupan",
  LAINNYA: "Lainnya",
};

/** Handling stage of a report, as icon, label, and colour. Not a finding of guilt. */
export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return <StatusChip status={status} />;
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
