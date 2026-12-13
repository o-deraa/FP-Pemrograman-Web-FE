/**
 * Request bodies for admin master data, copied from the backend `docs/openapi.yaml`.
 * They live here until Mas Mamet adds them to `src/types/api.ts`.
 *
 * TODO(Mamet): move these to src/types/api.ts, then import them from there.
 */
import type { LocationStatus } from "../../../types/api";

/** POST /report-categories. Any field other than `name` is rejected with 422. */
export interface CreateCategoryBody {
  name: string;
}

/**
 * PATCH /report-categories/{id}. At least one field is required (`minProperties: 1`);
 * an empty body or unknown fields are rejected with 422.
 */
export interface UpdateCategoryBody {
  name?: string;
  isActive?: boolean;
}

/**
 * POST /teams. `maxActiveAssignments` is an integer from 1 to 2147483647 (int32).
 * A duplicate name is rejected with 409.
 */
export interface CreateTeamBody {
  name: string;
  maxActiveAssignments: number;
}

/**
 * PATCH /teams/{id}. At least one field is required. A capacity below the team's
 * current number of AKTIF assignments is rejected with 409 TEAM_AT_CAPACITY.
 * Deactivating is allowed even with active assignments: the team just stops
 * receiving new ones.
 */
export interface UpdateTeamBody {
  name?: string;
  isActive?: boolean;
  maxActiveAssignments?: number;
}

/**
 * Query of GET /parking-locations. Search, status filter, and paging all happen on
 * the server, which orders by `code`. There is no `sort` parameter.
 */
export interface ListLocationsQuery {
  /** Matches name or code, case-insensitive. The server truncates it to 80 characters. */
  search?: string;
  status?: LocationStatus;
  /** 1-based, minimum 1. */
  page: number;
  /** 1–100. */
  limit: number;
}

/**
 * POST /parking-locations. `sourceType` is always set by the server and must not be
 * sent; `addressNote` is not accepted either. A duplicate `code` is rejected with 409.
 */
export interface CreateParkingLocationBody {
  code: string;
  name: string;
  /** -90..90, at most 7 decimal places. */
  latitude: number;
  /** -180..180, at most 7 decimal places. */
  longitude: number;
  status: LocationStatus;
}

/**
 * PATCH /parking-locations/{id}. At least one field is required; `code`, `latitude`,
 * and `longitude` cannot be changed. `addressNote`: omitted = unchanged, `null` =
 * cleared (not sent until enabled in addressNote.ts), and `""` is never sent.
 */
export interface UpdateParkingLocationBody {
  name?: string;
  status?: LocationStatus;
  addressNote?: string | null;
}
