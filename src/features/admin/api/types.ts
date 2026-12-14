/**
 * Request bodies for admin master data, copied from the backend `docs/openapi.yaml`.
 * They live here until Mas Mamet adds them to `src/types/api.ts`.
 *
 * TODO(Mamet): move these to src/types/api.ts, then import them from there.
 */
import type { RejectionReason, ReportStatus } from "../../../constants/domain";
import type { Id, CardStatus, LocationStatus } from "../../../types/api";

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
 * cleared, and `""` is never sent.
 */
export interface UpdateParkingLocationBody {
  name?: string;
  status?: LocationStatus;
  addressNote?: string | null;
}

/**
 * Query of GET /reports for the admin queue. Only the parameters the queue uses:
 * `sortBy` and `order` are never sent, so the server default applies (newest
 * `createdAt` first). `mine` is for MASYARAKAT only.
 *
 * TODO(Mamet): `ListReportsQuery.status` in src/types/api.ts takes one status, but
 * the backend accepts several, comma-separated (`status=DIAJUKAN,DITINJAU`).
 */
export interface ListAdminReportsQuery {
  /** Matches title, publicCode, or the moderated publicDescription. */
  search?: string;
  /** One or more statuses, sent comma-separated. Empty or absent means all. */
  status?: ReportStatus[];
  categoryId?: Id;
  locationId?: Id;
  /**
   * Inclusive lower bound on `occurredAt`, ISO 8601 with offset. The queue builds it
   * from a WIB calendar day, so the filter matches the times the page displays.
   */
  occurredFrom?: string;
  /** Inclusive upper bound on `occurredAt`, ISO 8601 with offset. Same WIB day rule. */
  occurredTo?: string;
  /** 1-based, minimum 1. */
  page: number;
  /** 1–100. */
  limit: number;
}

/**
 * POST /reports/{id}/review. Optional note, 1–1000 characters after trimming.
 * TODO(Mamet): no request type for this in src/types/api.ts yet.
 */
export interface ReviewReportBody {
  note?: string;
}

/**
 * GET /dashboard/stats (ADMIN). The date bounds apply to when a report was created
 * (`createdAt`), not when the incident happened.
 * TODO(Mamet): no query types for the dashboard in src/types/api.ts yet.
 */
export interface DashboardStatsQuery {
  categoryId?: Id;
  locationId?: Id;
  /** ISO 8601 with offset, inclusive. */
  from?: string;
  to?: string;
}

/** GET /dashboard/repeat-locations (ADMIN). `windowDays` is 1–365, server default 90. */
export interface RepeatLocationsQuery {
  windowDays?: number;
  locationId?: Id;
}

/**
 * POST /reports/{id}/start. Optional note, 1–1000 characters after trimming.
 * TODO(Mamet): no request type for this in src/types/api.ts yet.
 */
export interface StartReportBody {
  note?: string;
}

/**
 * POST /reports/{id}/decision as sent by D3. Narrower than the shared
 * `DecisionRequest`: TERIMA carries no publication fields, because publishing
 * coordinates or public text belongs to D4 (`PATCH /reports/{id}/publication`).
 */
export type ReportDecisionBody =
  | { decision: "TERIMA" }
  | { decision: "TOLAK"; rejectionReason: Exclude<RejectionReason, "DUPLIKAT">; rejectionNote?: string }
  | { decision: "TOLAK"; rejectionReason: "DUPLIKAT"; duplicateOfReportId: Id; rejectionNote?: string };

/**
 * GET /attendants (public, sanitized `Attendant`). Filters combine. The list order is
 * the server's; there is no status filter in the contract, so `isActive` is not sent.
 */
export interface ListAttendantsQuery {
  /** Exact code ID. */
  code?: string;
  /** Name contains-match. */
  name?: string;
  locationId?: Id;
  /** 1-based, minimum 1. */
  page: number;
  /** 1–100. */
  limit: number;
}

/** POST /attendants (ADMIN). `sourceType` is always the single SourceType value and is not sent. */
export interface CreateAttendantBody {
  code: string;
  name: string;
}

/** PATCH /attendants/{id} (ADMIN). Name and/or deactivation; at least one field. */
export interface UpdateAttendantBody {
  name?: string;
  isActive?: boolean;
}

/**
 * One point of GET /map/reports/admin (`AdminReportMarker`). `location` is the precise
 * incident point: ADMIN only, never log it or put it in a URL or storage.
 * TODO(Mamet): move to src/types/api.ts.
 */
export interface AdminReportMarker {
  id: Id;
  publicCode: string;
  title: string;
  status: ReportStatus;
  categoryId: Id;
  occurredAt: string;
  createdAt: string;
  location: { latitude: number; longitude: number };
  publishLocation: boolean;
  /** Whether `publicLocationApprovedAt` is stored. */
  locationApproved: boolean;
  /** Team of one active assignment, or `null`. A report may have more than one. */
  teamId: Id | null;
  /** `parkingLocationId` of the report, or `null` when it links no parking location. */
  locationId: Id | null;
}

/**
 * Query of GET /map/reports/admin. Without `status` the server sends the five active
 * statuses, or all seven with `includeHistory`. SELESAI and DITOLAK in `status` also
 * need `includeHistory`. The admin UI sends no bbox, `sortBy`, or `order`.
 */
export interface AdminMapQuery {
  status?: ReportStatus[];
  includeHistory?: boolean;
  categoryId?: Id;
  locationId?: Id;
  page: number;
  /** Server default 200, maximum 500. */
  limit: number;
}

/** POST /attendants/{id}/cards (ADMIN). Dates are calendar days (`yyyy-mm-dd`). */
export interface CreateCardBody {
  cardNumber: string;
  validFrom: string;
  validUntil: string;
  status: CardStatus;
}

/** PATCH /attendants/{id}/cards/{cardId} (ADMIN). At least one field. */
export interface UpdateCardBody {
  status?: CardStatus;
  validUntil?: string;
}

/**
 * POST /attendants/{id}/placements (ADMIN). The backend rejects a placement when the
 * attendant is inactive, the location is not RESMI_AKTIF, no ACTIVE card covers
 * `startAt`, or the interval overlaps an existing one (409).
 */
export interface CreatePlacementBody {
  locationId: Id;
  /** ISO 8601 with offset. */
  startAt: string;
}

/** POST /attendants/{id}/placements/{placementId}/end (ADMIN). No history is deleted. */
export interface EndPlacementBody {
  /** Must be later than `startAt`; the interval is half-open. */
  endAt: string;
}
