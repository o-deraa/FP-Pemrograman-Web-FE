import { ApiRequestError } from "../../../../api/client";
import type { AdminReportSummary, DashboardStats, RepeatLocation } from "../../../../types/api";
import type { AdminGateway, RequestOptions } from "../../api/gateway";
import type { DashboardStatsQuery, RepeatLocationsQuery } from "../../api/types";

export interface DashboardData {
  stats: DashboardStats;
  repeatLocations: RepeatLocation[];
  /** Oldest DIAJUKAN reports: the work that has waited longest. */
  pending: AdminReportSummary[];
}

/** Statuses after which the page stops asking: no session, no access, or rate limit. */
const STOPPING = [401, 403, 429];

const PENDING_LIMIT = 5;

/**
 * The server returns newest first, so the oldest DIAJUKAN reports live on the last page.
 * One extra request, and only when there is more than a page waiting.
 */
async function loadOldestPending(gateway: AdminGateway, options: RequestOptions): Promise<AdminReportSummary[]> {
  const first = await gateway.reports.list({ status: ["DIAJUKAN"], page: 1, limit: PENDING_LIMIT }, options);
  const { total, totalPages } = first.meta.pagination;
  if (total <= PENDING_LIMIT || totalPages <= 1) return first.data;
  const last = await gateway.reports.list({ status: ["DIAJUKAN"], page: totalPages, limit: PENDING_LIMIT }, options);
  return [...last.data].reverse();
}

/**
 * All dashboard reads as one unit. It settles only when every request has finished,
 * so the next refresh can never overlap a request that is still running. When one
 * fails, a 401/403/429 wins, because it decides whether refreshing may continue.
 */
export async function loadDashboard(
  gateway: AdminGateway, stats: DashboardStatsQuery, repeat: RepeatLocationsQuery, options: RequestOptions,
): Promise<DashboardData> {
  const [s, r, p] = await Promise.allSettled([
    gateway.dashboard.stats(stats, options),
    gateway.dashboard.repeatLocations(repeat, options),
    loadOldestPending(gateway, options),
  ]);
  if (s.status === "fulfilled" && r.status === "fulfilled" && p.status === "fulfilled") {
    return { stats: s.value.data, repeatLocations: r.value.data, pending: p.value };
  }
  const reasons = [s, r, p].flatMap((result) => (result.status === "rejected" ? [result.reason as unknown] : []));
  throw reasons.find((e) => e instanceof ApiRequestError && STOPPING.includes(e.status)) ?? reasons[0];
}
