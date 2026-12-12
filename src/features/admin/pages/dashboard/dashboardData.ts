import { ApiRequestError } from "../../../../api/client";
import type { DashboardStats, RepeatLocation } from "../../../../types/api";
import type { AdminGateway, RequestOptions } from "../../api/gateway";
import type { DashboardStatsQuery, RepeatLocationsQuery } from "../../api/types";

export interface DashboardData {
  stats: DashboardStats;
  repeatLocations: RepeatLocation[];
}

/** Statuses after which the page stops asking: no session, no access, or rate limit. */
const STOPPING = [401, 403, 429];

/**
 * Both dashboard reads as one unit. It settles only when both requests have finished,
 * so the next refresh can never overlap a request that is still running. When one
 * fails, a 401/403/429 wins, because it decides whether refreshing may continue.
 */
export async function loadDashboard(
  gateway: AdminGateway, stats: DashboardStatsQuery, repeat: RepeatLocationsQuery, options: RequestOptions,
): Promise<DashboardData> {
  const [s, r] = await Promise.allSettled([
    gateway.dashboard.stats(stats, options),
    gateway.dashboard.repeatLocations(repeat, options),
  ]);
  if (s.status === "fulfilled" && r.status === "fulfilled") {
    return { stats: s.value.data, repeatLocations: r.value.data };
  }
  const reasons = [s, r].flatMap((result) => (result.status === "rejected" ? [result.reason as unknown] : []));
  throw reasons.find((e) => e instanceof ApiRequestError && STOPPING.includes(e.status)) ?? reasons[0];
}
