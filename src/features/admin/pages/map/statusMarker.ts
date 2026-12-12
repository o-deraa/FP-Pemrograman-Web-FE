import { divIcon, type DivIcon } from "leaflet";
import { REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";

/**
 * Colour plus two letters, so a status never depends on colour alone. Class names are
 * written in full for Tailwind.
 */
export const STATUS_MARKS: Record<ReportStatus, { code: string; className: string }> = {
  DIAJUKAN: { code: "DA", className: "bg-sky-700" },
  DITINJAU: { code: "DT", className: "bg-amber-700" },
  TERVERIFIKASI: { code: "TV", className: "bg-emerald-700" },
  DITUGASKAN: { code: "TG", className: "bg-indigo-700" },
  DITINDAKLANJUTI: { code: "TL", className: "bg-violet-700" },
  SELESAI: { code: "SL", className: "bg-slate-600" },
  DITOLAK: { code: "TK", className: "bg-rose-700" },
};

export const MARK_CLASS =
  "flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold leading-none text-white shadow-md";

/**
 * One `divIcon` per status, built once. No image files, so there is nothing for Vite to
 * resolve. The HTML holds constants only, never data from the server.
 */
export const STATUS_ICONS = Object.fromEntries(REPORT_STATUSES.map((status) => [status, divIcon({
  className: "",
  html: `<span aria-hidden="true" class="${MARK_CLASS} ${STATUS_MARKS[status].className}">${STATUS_MARKS[status].code}</span>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
})])) as Record<ReportStatus, DivIcon>;
