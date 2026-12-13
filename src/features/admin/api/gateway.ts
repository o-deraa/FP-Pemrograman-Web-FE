import type {
  AdminReportDetail, AdminReportSummary, ApiData, ApiList, AssignRequest, Attendant, AttendantCard, AttendantPlacement, Category,
  DashboardStats, Id, ParkingLocation, PrivateStatusLog,
  PublicationRequest, PublicReportSummary, RepeatLocation, ResolveReportFields, Team,
} from "../../../types/api";
import type {
  AdminMapQuery, AdminReportMarker, CreateAttendantBody, CreateCardBody, CreateCategoryBody, CreateParkingLocationBody, CreatePlacementBody,
  CreateTeamBody, DashboardStatsQuery, EndPlacementBody, ListAdminReportsQuery, ListAttendantsQuery,
  ListLocationsQuery, RepeatLocationsQuery,
  ReportDecisionBody, ReviewReportBody, StartReportBody, UpdateAttendantBody, UpdateCardBody,
  UpdateCategoryBody, UpdateParkingLocationBody, UpdateTeamBody,
} from "./types";

/**
 * Data access for admin pages. Method signatures and return envelopes follow the
 * backend `docs/openapi.yaml`, so the HTTP adapter (httpGateway.ts) and the mock are
 * interchangeable for the pages.
 *
 * Implementations throw `ApiRequestError`, the same as `apiFetch`: the HTTP status
 * for server failures and status 0 for network failures.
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
  /** GET /parking-locations/{id}. 404 when it does not exist. */
  get(id: Id, options?: RequestOptions): Promise<ApiData<ParkingLocation>>;
  /** POST /parking-locations (ADMIN, X-CSRF-Token). 409 when the code already exists. */
  create(body: CreateParkingLocationBody, options?: RequestOptions): Promise<ApiData<ParkingLocation>>;
  /** PATCH /parking-locations/{id} (ADMIN, X-CSRF-Token). Deactivate with status NONAKTIF. */
  update(id: Id, body: UpdateParkingLocationBody, options?: RequestOptions): Promise<ApiData<ParkingLocation>>;
}

/**
 * Report handling for D3 to D5. Everything except `list` and `duplicateCandidates`
 * must return the ADMIN or PRIVATE view; the HTTP adapter rejects a public view (sent when the session has
 * ended, because GET /reports/{id} also answers anonymous visitors).
 */
export interface ReportsGateway {
  /**
   * GET /reports. An ADMIN session receives `AdminReportSummary` (with `parkingLocationId`,
   * `teamId`, and `publishLocation`); other callers still receive the public summary.
   */
  list(query: ListAdminReportsQuery, options?: RequestOptions): Promise<ApiList<AdminReportSummary>>;
  /** GET /reports/{id} as ADMIN: raw description, private coordinates, evidence URLs. */
  get(id: Id, options?: RequestOptions): Promise<ApiData<AdminReportDetail>>;
  /** GET /reports/{id}/logs as ADMIN: status history with actorId and note. */
  logs(id: Id, options?: RequestOptions): Promise<ApiData<PrivateStatusLog[]>>;
  /**
   * GET /reports/duplicate-candidates (ADMIN). Suggestions only: up to 20 reports that
   * can be canonical (TERVERIFIKASI or later, not a duplicate) with the same category or location.
   */
  duplicateCandidates(reportId: Id, options?: RequestOptions): Promise<ApiData<PublicReportSummary[]>>;
  /** POST /reports/{id}/review: DIAJUKAN → DITINJAU. Otherwise 409 INVALID_STATUS_TRANSITION. */
  review(id: Id, body: ReviewReportBody, options?: RequestOptions): Promise<ApiData<AdminReportDetail>>;
  /**
   * POST /reports/{id}/decision: DITINJAU → TERVERIFIKASI or DITOLAK. Otherwise 409
   * INVALID_STATUS_TRANSITION; an invalid canonical report gives 409 INVALID_CANONICAL_REPORT.
   */
  decide(id: Id, body: ReportDecisionBody, options?: RequestOptions): Promise<ApiData<AdminReportDetail>>;
  /**
   * PATCH /reports/{id}/publication (ADMIN): approve or withdraw the public point and
   * the moderated public text, without a status change. Only for TERVERIFIKASI,
   * DITUGASKAN, DITINDAKLANJUTI, and SELESAI (otherwise 409 INVALID_STATUS_TRANSITION).
   * An omitted field stays as it is; `publicDescription: null` withdraws the text.
   * 409 PUBLICATION_UNCHANGED when nothing would change. The backend also answers
   * 409 CONFLICT on a concurrent change, which the OpenAPI does not describe yet.
   */
  updatePublication(id: Id, body: PublicationRequest, options?: RequestOptions): Promise<ApiData<AdminReportDetail>>;
  /**
   * POST /reports/{id}/assign: TERVERIFIKASI → DITUGASKAN. 409 TEAM_CAPACITY_EXCEEDED,
   * ASSIGNMENT_CONFLICT (already assigned), INVALID_STATUS_TRANSITION, or CONFLICT
   * (inactive team, not described in the OpenAPI). 404 when a team does not exist.
   */
  assign(id: Id, body: AssignRequest, options?: RequestOptions): Promise<ApiData<AdminReportDetail>>;
  /** POST /reports/{id}/start: DITUGASKAN → DITINDAKLANJUTI. Otherwise 409 INVALID_STATUS_TRANSITION. */
  start(id: Id, body: StartReportBody, options?: RequestOptions): Promise<ApiData<AdminReportDetail>>;
  /**
   * POST /reports/{id}/resolve (multipart): DITINDAKLANJUTI → SELESAI with one evidence
   * photo. 413 when the file is over the limit, 422 for a bad file or summary.
   */
  resolve(id: Id, fields: ResolveReportFields, options?: RequestOptions): Promise<ApiData<AdminReportDetail>>;
}

/** D6. Read only; all numbers come from the server and are not recomputed. */
export interface DashboardGateway {
  /** GET /dashboard/stats. `byStatus` and `byCategory` only hold keys with a count above 0. */
  stats(query: DashboardStatsQuery, options?: RequestOptions): Promise<ApiData<DashboardStats>>;
  /** GET /dashboard/repeat-locations. Counted over `windowDays`; duplicates are left out. */
  repeatLocations(query: RepeatLocationsQuery, options?: RequestOptions): Promise<ApiData<RepeatLocation[]>>;
}

/** D8. Read only. */
export interface MapGateway {
  /** GET /map/reports/admin (ADMIN). Precise points of reports that are not archived. */
  markers(query: AdminMapQuery, options?: RequestOptions): Promise<ApiList<AdminReportMarker>>;
}

/**
 * Attendants, cards, and placements (D2). `list` and `get` are the PUBLIC sanitized
 * views (no full card number, no PII); cards and placements are ADMIN-only and include
 * the full card number. Writes require ADMIN and CSRF through the shared client.
 */
export interface AttendantsGateway {
  list(query: ListAttendantsQuery, options?: RequestOptions): Promise<ApiList<Attendant>>;
  get(id: Id, options?: RequestOptions): Promise<ApiData<Attendant>>;
  create(body: CreateAttendantBody, options?: RequestOptions): Promise<ApiData<Attendant>>;
  /** 409 CONFLICT when the code already exists. */
  update(id: Id, body: UpdateAttendantBody, options?: RequestOptions): Promise<ApiData<Attendant>>;
  /** GET /attendants/{id}/cards (ADMIN): every card, newest `validUntil` first. */
  cards(id: Id, options?: RequestOptions): Promise<ApiData<AttendantCard[]>>;
  /** 409 CONFLICT on a duplicate card number. */
  createCard(id: Id, body: CreateCardBody, options?: RequestOptions): Promise<ApiData<AttendantCard>>;
  updateCard(id: Id, cardId: Id, body: UpdateCardBody, options?: RequestOptions): Promise<ApiData<AttendantCard>>;
  /** GET /attendants/{id}/placements (ADMIN): history, never deleted. */
  placements(id: Id, options?: RequestOptions): Promise<ApiData<AttendantPlacement[]>>;
  /** 409 CONFLICT when the attendant, location, card, or interval does not allow it. */
  createPlacement(id: Id, body: CreatePlacementBody, options?: RequestOptions): Promise<ApiData<AttendantPlacement>>;
  /** Idempotent for the same `endAt`; a different `endAt` on a closed placement is 409. */
  endPlacement(id: Id, placementId: Id, body: EndPlacementBody, options?: RequestOptions): Promise<ApiData<AttendantPlacement>>;
}

export interface AdminGateway {
  dashboard: DashboardGateway;
  map: MapGateway;
  categories: CategoriesGateway;
  locations: LocationsGateway;
  teams: TeamsGateway;
  reports: ReportsGateway;
  attendants: AttendantsGateway;
}
