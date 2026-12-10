import type { ReportStatus } from "../../constants/domain";

export const STATUS_TEXT: Record<ReportStatus, string> = {
  DIAJUKAN: "Diajukan",
  DITINJAU: "Ditinjau",
  TERVERIFIKASI: "Terverifikasi",
  DITUGASKAN: "Ditugaskan",
  DITINDAKLANJUTI: "Ditindaklanjuti",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

export const formatDate = (value: string) => new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
