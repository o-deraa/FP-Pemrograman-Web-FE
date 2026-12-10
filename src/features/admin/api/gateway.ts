import type { ApiData, ApiList, Category, Id, ParkingLocation, Team } from "../../../types/api";
import type {
  CreateCategoryBody, CreateParkingLocationBody, CreateTeamBody, ListLocationsQuery,
  UpdateCategoryBody, UpdateParkingLocationBody, UpdateTeamBody,
} from "./types";

/**
 * Data access for admin pages. Method signatures and return envelopes follow the
 * backend `docs/openapi.yaml`, so a real adapter built on the shared `apiFetch`
 * (once it sends `X-CSRF-Token`) can replace the mock without touching the pages.
 *
 * Implementations throw `ApiRequestError` for HTTP failures and `TypeError` for
 * network failures, the same as `apiFetch`, so `describeAdminError` handles both.
 */
export interface RequestOptions {
  signal?: AbortSignal;
}

export interface CategoriesGateway {
  /**
   * GET /report-categories. Returns every category, inactive ones included.
   * The endpoint has no search, filter, or pagination parameters.
   */
  list(options?: RequestOptions): Promise<ApiData<Category[]>>;
  /** POST /report-categories (ADMIN, X-CSRF-Token). 409 when the trimmed name already exists. */
  create(body: CreateCategoryBody, options?: RequestOptions): Promise<ApiData<Category>>;
  /** PATCH /report-categories/{id} (ADMIN, X-CSRF-Token). Deactivating does not delete. */
  update(id: Id, body: UpdateCategoryBody, options?: RequestOptions): Promise<ApiData<Category>>;
}

export interface TeamsGateway {
  /**
   * GET /teams (ADMIN). Returns every team, inactive ones included.
   * The endpoint has no search, filter, or pagination parameters.
   */
  list(options?: RequestOptions): Promise<ApiData<Team[]>>;
  /** POST /teams (ADMIN, X-CSRF-Token). 409 when the name already exists. */
  create(body: CreateTeamBody, options?: RequestOptions): Promise<ApiData<Team>>;
  /** PATCH /teams/{id} (ADMIN, X-CSRF-Token). 409 TEAM_AT_CAPACITY when capacity < active assignments. */
  update(id: Id, body: UpdateTeamBody, options?: RequestOptions): Promise<ApiData<Team>>;
}

export interface LocationsGateway {
  /** GET /parking-locations. Server-side search, status filter, and pagination. */
  list(query: ListLocationsQuery, options?: RequestOptions): Promise<ApiList<ParkingLocation>>;
  /** POST /parking-locations (ADMIN, X-CSRF-Token). 409 when the code already exists. */
  create(body: CreateParkingLocationBody, options?: RequestOptions): Promise<ApiData<ParkingLocation>>;
  /** PATCH /parking-locations/{id} (ADMIN, X-CSRF-Token). Deactivate with status NONAKTIF. */
  update(id: Id, body: UpdateParkingLocationBody, options?: RequestOptions): Promise<ApiData<ParkingLocation>>;
}

export interface AdminGateway {
  categories: CategoriesGateway;
  locations: LocationsGateway;
  teams: TeamsGateway;
}
