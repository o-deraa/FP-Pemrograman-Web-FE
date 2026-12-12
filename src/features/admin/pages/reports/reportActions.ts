import type { ReportStatus } from "../../../../constants/domain";

/**
 * Admin actions on a report, from the backend STATE_MACHINE.mmd (read only):
 *   DIAJUKAN  --review-->            DITINJAU
 *   DITINJAU  --decision TERIMA-->   TERVERIFIKASI
 *   DITINJAU  --decision TOLAK-->    DITOLAK (terminal; DUPLIKAT needs a canonical report)
 *   TERVERIFIKASI --assign-->        DITUGASKAN
 * Start and resolve are added by the following D5 steps.
 * This only decides which buttons to show; the backend still validates every transition.
 */
export type ReportAction = "review" | "accept" | "reject" | "reject-duplicate" | "assign";

const ACTIONS_BY_STATUS: Record<ReportStatus, readonly ReportAction[]> = {
  DIAJUKAN: ["review"],
  DITINJAU: ["accept", "reject", "reject-duplicate"],
  TERVERIFIKASI: ["assign"],
  DITUGASKAN: [],
  DITINDAKLANJUTI: [],
  SELESAI: [],
  DITOLAK: [],
};

export const NEXT_STATUS: Record<ReportAction, ReportStatus> = {
  review: "DITINJAU",
  accept: "TERVERIFIKASI",
  reject: "DITOLAK",
  "reject-duplicate": "DITOLAK",
  assign: "DITUGASKAN",
};

export function availableActions(status: ReportStatus): readonly ReportAction[] {
  return ACTIONS_BY_STATUS[status];
}

/** Shown when a status has no action in this console. */
export const NO_ACTION_TEXT: Record<ReportStatus, string> = {
  DIAJUKAN: "",
  DITINJAU: "",
  TERVERIFIKASI: "",
  DITUGASKAN: "Tahap berikutnya adalah mulai penanganan. Tindakan ini belum tersedia di konsol ini.",
  DITINDAKLANJUTI: "Tahap berikutnya adalah mencatat hasil dan bukti. Tindakan ini belum tersedia di konsol ini.",
  SELESAI: "Selesai adalah status akhir dalam alur laporan. Tidak ada tindakan lanjutan.",
  DITOLAK: "Ditolak adalah status akhir dalam alur laporan. Tidak ada tindakan lanjutan.",
};
