/**
 * Request bodies for admin master data, copied from the backend `docs/openapi.yaml`.
 * They live here until Mas Mamet adds them to `src/types/api.ts`.
 *
 * TODO(Mamet): move these to src/types/api.ts, then import them from there.
 */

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
