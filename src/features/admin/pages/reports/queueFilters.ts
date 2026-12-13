import type { ReportStatus } from "../../../../constants/domain";

/**
 * Status tabs for the queue. The first tab is the default because it is the work that
 * needs an admin; a single status and the legacy `perlu-ditindak` value still resolve.
 */
export type QueueTab = "sedang-diproses" | "selesai" | "ditolak" | "semua";

export const QUEUE_TABS: readonly { id: QueueTab; label: string }[] = [
  { id: "sedang-diproses", label: "Sedang diproses" },
  { id: "selesai", label: "Selesai" },
  { id: "ditolak", label: "Ditolak" },
  { id: "semua", label: "Semua" },
];

export const DEFAULT_QUEUE_FILTER = "sedang-diproses";

const IN_PROGRESS: readonly ReportStatus[] = [
  "DIAJUKAN", "DITINJAU", "TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI",
];

/** Statuses in the workflow order the console uses everywhere else. */
const ALL_STATUSES: readonly ReportStatus[] = [...IN_PROGRESS, "SELESAI", "DITOLAK"];

/** Values accepted from the URL, including the pre-redesign `perlu-ditindak`. */
export const QUEUE_FILTERS: readonly string[] = [
  ...QUEUE_TABS.map((tab) => tab.id),
  ...ALL_STATUSES,
  "perlu-ditindak",
];

/** `undefined` means "every status". */
export function statusesForFilter(filter: string): readonly ReportStatus[] | undefined {
  if (filter === "semua") return undefined;
  if (filter === "sedang-diproses") return IN_PROGRESS;
  if (filter === "selesai") return ["SELESAI"];
  if (filter === "ditolak") return ["DITOLAK"];
  if (filter === "perlu-ditindak") return ["DIAJUKAN", "DITINJAU"];
  return ALL_STATUSES.includes(filter as ReportStatus) ? [filter as ReportStatus] : IN_PROGRESS;
}

/** A single status keeps its own value but highlights the tab it belongs to. */
export function tabForFilter(filter: string): QueueTab {
  if (filter === "perlu-ditindak") return "sedang-diproses";
  if (QUEUE_TABS.some((tab) => tab.id === filter)) return filter as QueueTab;
  if (filter === "SELESAI") return "selesai";
  if (filter === "DITOLAK") return "ditolak";
  return "sedang-diproses";
}

/** Label shown when the URL pins one status instead of a whole tab. */
export function singleStatusLabel(filter: string): string | undefined {
  return QUEUE_TABS.some((tab) => tab.id === filter) || filter === "perlu-ditindak" ? undefined : filter;
}
