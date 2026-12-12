import { REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";
import type { AdminMapQuery } from "../../api/types";

/** The server maximum, so one page holds as many points as possible. */
export const MAP_PAGE_SIZE = 500;

/** Statuses the server only sends together with `includeHistory=true`. */
const HISTORY: readonly ReportStatus[] = ["SELESAI", "DITOLAK"];
/** Ticked at first, and what the server sends without a `status` parameter. */
export const ACTIVE_STATUSES: readonly ReportStatus[] = REPORT_STATUSES.filter((s) => !HISTORY.includes(s));

/** Reads the comma-separated URL value. Unknown names are dropped; nothing left means the default. */
export function readStatuses(value: string): ReportStatus[] {
  const names = value.split(",");
  const chosen = REPORT_STATUSES.filter((status) => names.includes(status));
  return chosen.length > 0 ? chosen : [...ACTIVE_STATUSES];
}

/** URL value for a selection; "" for the default, so the plain URL stays plain. */
export function writeStatuses(statuses: readonly ReportStatus[]): string {
  const ordered = REPORT_STATUSES.filter((status) => statuses.includes(status));
  return ordered.join(",") === ACTIVE_STATUSES.join(",") ? "" : ordered.join(",");
}

/** The default and "everything" are asked without `status`, as the contract defines them. */
function statusQuery(statuses: readonly ReportStatus[]): Pick<AdminMapQuery, "status" | "includeHistory"> {
  if (writeStatuses(statuses) === "") return {};
  if (statuses.length === REPORT_STATUSES.length) return { includeHistory: true };
  return {
    status: [...statuses],
    ...(statuses.some((s) => HISTORY.includes(s)) ? { includeHistory: true } : {}),
  };
}

export function buildMapQuery(
  statuses: readonly ReportStatus[], categoryId: string, locationId: string, page: number,
): AdminMapQuery {
  return {
    ...statusQuery(statuses),
    ...(categoryId ? { categoryId } : {}),
    ...(locationId ? { locationId } : {}),
    page,
    limit: MAP_PAGE_SIZE,
  };
}
