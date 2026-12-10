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
