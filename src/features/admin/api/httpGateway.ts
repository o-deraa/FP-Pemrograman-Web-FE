/**
 * `AdminGateway` over HTTP. It does not create an API client: the caller injects the
 * request function. `AdminRoutes` passes the shared `apiFetch`, which handles the
 * session cookie and `X-CSRF-Token`. Errors thrown by that function are passed
 * through untouched, so pages map them with `describeAdminError`.
 */
import { ApiRequestError, type apiFetch } from "../../../api/client";
import { API_ENDPOINTS } from "../../../api/endpoints";
import type {
  AdminReportDetail, AdminReportSummary, ApiData, ApiList, AssignRequest, Attendant, AttendantCard, AttendantPlacement, Category,
  DashboardStats, ParkingLocation, PrivateStatusLog,
  PublicationRequest, PublicReportSummary, RepeatLocation, ResolveReportFields, Team,
} from "../../../types/api";
import { toLocationPatch } from "./addressNote";
import type { AdminGateway } from "./gateway";
import type { AdminReportMarker, ReportDecisionBody, ReviewReportBody, StartReportBody } from "./types";

/** Same shape as the shared `apiFetch`: `(path, options) => Promise<T>`. */
export type AdminRequest = typeof apiFetch;

/** Drops `undefined` values, so a body only holds the fields that are really sent. */
function defined(body: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined));
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A 2xx response without the expected envelope must not reach a page as data. */
function invalidResponse(): Error {
  return new Error("Respons server tidak sesuai kontrak API.");
}

function expectItem<T>(response: ApiData<T>): ApiData<T> {
  if (!isObject(response) || !isObject(response.data)) throw invalidResponse();
  return response;
}

function expectArray<T>(response: ApiData<T[]>): ApiData<T[]> {
  if (!isObject(response) || !Array.isArray(response.data)) throw invalidResponse();
  return response;
}

function expectPage<T>(response: ApiList<T>): ApiList<T> {
  if (!isObject(response) || !Array.isArray(response.data) || !isObject(response.meta?.pagination)) {
    throw invalidResponse();
  }
  return response;
}

/**
 * A point that is not a pair of numbers would make Leaflet throw with the values in the
 * message, so it is rejected here with a message that holds no coordinates.
 */
function expectMarkers(response: ApiList<AdminReportMarker>): ApiList<AdminReportMarker> {
  expectPage(response);
  const valid = response.data.every((marker) => isObject(marker) && isObject(marker.location)
    && Number.isFinite(marker.location.latitude) && Number.isFinite(marker.location.longitude));
  if (!valid) throw invalidResponse();
  return response;
}

/**
 * GET /reports/{id} and /logs also answer visitors without a session, with the PUBLIC
 * view. For the admin console that means the session is gone, so it is reported as
 * 401 (shown as "Sesi berakhir") instead of rendering a stripped-down report.
 */
function notAdminView(): ApiRequestError {
  return new ApiRequestError(401, "ADMIN_VIEW_REQUIRED",
    "Server tidak mengirim data admin. Sesi Anda mungkin sudah berakhir; silakan masuk kembali.");
}

function expectAdminReport(response: ApiData<AdminReportDetail>): ApiData<AdminReportDetail> {
  expectItem(response);
  if (response.data.view !== "ADMIN") throw notAdminView();
  return response;
}

function expectPrivateLogs(response: ApiData<PrivateStatusLog[]>): ApiData<PrivateStatusLog[]> {
  expectArray(response);
  if (response.data.some((log) => !isObject(log) || log.view !== "PRIVATE")) throw notAdminView();
  return response;
}

/** Trimmed text, or `undefined` when empty, so `""` is never sent. */
function optionalText(value: string | undefined): string | undefined {
  const text = value?.trim();
  return text ? text : undefined;
}

/** Builds the decision body field by field, so nothing outside the D3 contract is sent. */
function decisionBody(body: ReportDecisionBody): Record<string, unknown> {
  if (body.decision === "TERIMA") return { decision: "TERIMA" };
  return defined({
    decision: "TOLAK",
    rejectionReason: body.rejectionReason,
    rejectionNote: optionalText(body.rejectionNote),
    duplicateOfReportId: body.rejectionReason === "DUPLIKAT" ? body.duplicateOfReportId : undefined,
  });
}

/** Review and start share this: the body is optional, so without a note nothing is sent. */
function noteBody(body: ReviewReportBody | StartReportBody): Record<string, unknown> | undefined {
  const note = optionalText(body.note);
  return note ? { note } : undefined;
}

/**
 * Only the three contract fields. `null` is kept (it withdraws the public text), while
 * an empty string is left out, so it can neither be sent nor withdraw anything.
 */
function publicationBody(body: PublicationRequest): Record<string, unknown> {
  return defined({
    publishLocation: body.publishLocation,
    publicDescription: body.publicDescription === null ? null : optionalText(body.publicDescription),
    reason: optionalText(body.reason),
  });
}

function assignBody(body: AssignRequest): Record<string, unknown> {
  return defined({ teamIds: [...body.teamIds], note: optionalText(body.note) });
}

/**
 * Multipart body with the exact contract field names. No Content-Type is set here or
 * by `apiFetch` for `FormData`, so the browser adds it with the boundary.
 */
function resolveForm(fields: ResolveReportFields): FormData {
  const form = new FormData();
  const summary = optionalText(fields.summary);
  if (summary) form.append("summary", summary);
  form.append("evidenceFile", fields.evidenceFile);
  return form;
}

export function createHttpAdminGateway(request: AdminRequest): AdminGateway {
  return {
    dashboard: {
      stats: async (query, options) => expectItem(await request<ApiData<DashboardStats>>(
        API_ENDPOINTS.dashboardStats,
        {
          method: "GET",
          query: { categoryId: query.categoryId, locationId: query.locationId, from: query.from, to: query.to },
          signal: options?.signal,
        },
      )),
      repeatLocations: async (query, options) => expectArray(await request<ApiData<RepeatLocation[]>>(
        API_ENDPOINTS.repeatLocations,
        { method: "GET", query: { windowDays: query.windowDays, locationId: query.locationId }, signal: options?.signal },
      )),
    },

    map: {
      markers: async (query, options) => expectMarkers(await request<ApiList<AdminReportMarker>>(
        API_ENDPOINTS.mapReportsAdmin,
        {
          method: "GET",
          // Listed one by one: no bbox, sortBy, or order.
          query: {
            status: query.status && query.status.length > 0 ? query.status.join(",") : undefined,
            includeHistory: query.includeHistory ? "true" : undefined,
            categoryId: query.categoryId,
            locationId: query.locationId,
            page: query.page,
            limit: query.limit,
          },
          signal: options?.signal,
        },
      )),
    },

    categories: {
      list: async (options) => expectArray(await request<ApiData<Category[]>>(
        API_ENDPOINTS.categories, { method: "GET", signal: options?.signal },
      )),
      create: async (body, options) => expectItem(await request<ApiData<Category>>(
        API_ENDPOINTS.categories, { method: "POST", body: defined({ name: body.name }), signal: options?.signal },
      )),
      update: async (id, body, options) => expectItem(await request<ApiData<Category>>(
        API_ENDPOINTS.category(id),
        { method: "PATCH", body: defined({ name: body.name, isActive: body.isActive }), signal: options?.signal },
      )),
    },

    locations: {
      list: async (query, options) => expectPage(await request<ApiList<ParkingLocation>>(
        API_ENDPOINTS.locations,
        {
          method: "GET",
          // Listed one by one: the endpoint gets these four parameters and never `sort`.
          query: { search: query.search, status: query.status, page: query.page, limit: query.limit },
          signal: options?.signal,
        },
      )),
      get: async (id, options) => expectItem(await request<ApiData<ParkingLocation>>(
        API_ENDPOINTS.location(id), { method: "GET", signal: options?.signal },
      )),
      create: async (body, options) => expectItem(await request<ApiData<ParkingLocation>>(
        API_ENDPOINTS.locations,
        {
          method: "POST",
          // No addressNote and no sourceType: POST does not accept them.
          body: defined({
            code: body.code, name: body.name, latitude: body.latitude, longitude: body.longitude, status: body.status,
          }),
          signal: options?.signal,
        },
      )),
      update: async (id, body, options) => expectItem(await request<ApiData<ParkingLocation>>(
        API_ENDPOINTS.location(id),
        { method: "PATCH", body: { ...toLocationPatch(body) }, signal: options?.signal },
      )),
    },

    reports: {
      list: async (query, options) => expectPage(await request<ApiList<AdminReportSummary>>(
        API_ENDPOINTS.reports,
        {
          method: "GET",
          // No sortBy/order (server default) and no mine (MASYARAKAT only).
          query: {
            search: query.search,
            status: query.status && query.status.length > 0 ? query.status.join(",") : undefined,
            categoryId: query.categoryId,
            locationId: query.locationId,
            occurredFrom: query.occurredFrom,
            occurredTo: query.occurredTo,
            page: query.page,
            limit: query.limit,
          },
          signal: options?.signal,
        },
      )),
      get: async (id, options) => expectAdminReport(await request<ApiData<AdminReportDetail>>(
        API_ENDPOINTS.report(id), { method: "GET", signal: options?.signal },
      )),
      logs: async (id, options) => expectPrivateLogs(await request<ApiData<PrivateStatusLog[]>>(
        API_ENDPOINTS.logs(id), { method: "GET", signal: options?.signal },
      )),
      duplicateCandidates: async (reportId, options) => expectArray(await request<ApiData<PublicReportSummary[]>>(
        API_ENDPOINTS.duplicateCandidates, { method: "GET", query: { reportId }, signal: options?.signal },
      )),
      review: async (id, body, options) => expectAdminReport(await request<ApiData<AdminReportDetail>>(
        API_ENDPOINTS.review(id), { method: "POST", body: noteBody(body), signal: options?.signal },
      )),
      decide: async (id, body, options) => expectAdminReport(await request<ApiData<AdminReportDetail>>(
        API_ENDPOINTS.decision(id), { method: "POST", body: decisionBody(body), signal: options?.signal },
      )),
      updatePublication: async (id, body, options) => expectAdminReport(await request<ApiData<AdminReportDetail>>(
        API_ENDPOINTS.publication(id), { method: "PATCH", body: publicationBody(body), signal: options?.signal },
      )),
      assign: async (id, body, options) => expectAdminReport(await request<ApiData<AdminReportDetail>>(
        API_ENDPOINTS.assign(id), { method: "POST", body: assignBody(body), signal: options?.signal },
      )),
      start: async (id, body, options) => expectAdminReport(await request<ApiData<AdminReportDetail>>(
        API_ENDPOINTS.start(id), { method: "POST", body: noteBody(body), signal: options?.signal },
      )),
      resolve: async (id, fields, options) => expectAdminReport(await request<ApiData<AdminReportDetail>>(
        API_ENDPOINTS.resolve(id), { method: "POST", body: resolveForm(fields), signal: options?.signal },
      )),
    },

    attendants: {
      list: async (query, options) => expectPage(await request<ApiList<Attendant>>(
        API_ENDPOINTS.attendants,
        {
          method: "GET",
          query: {
            code: query.code,
            name: query.name,
            locationId: query.locationId,
            page: query.page,
            limit: query.limit,
          },
          signal: options?.signal,
        },
      )),
      get: async (id, options) => expectItem(await request<ApiData<Attendant>>(
        API_ENDPOINTS.attendant(id), { method: "GET", signal: options?.signal },
      )),
      create: async (body, options) => expectItem(await request<ApiData<Attendant>>(
        API_ENDPOINTS.attendants,
        {
          method: "POST",
          // No sourceType: the backend always stores the single SourceType value.
          body: defined({ code: body.code, name: body.name }),
          signal: options?.signal,
        },
      )),
      update: async (id, body, options) => expectItem(await request<ApiData<Attendant>>(
        API_ENDPOINTS.attendant(id),
        { method: "PATCH", body: defined({ name: body.name, isActive: body.isActive }), signal: options?.signal },
      )),
      cards: async (id, options) => expectArray(await request<ApiData<AttendantCard[]>>(
        API_ENDPOINTS.attendantCards(id), { method: "GET", signal: options?.signal },
      )),
      createCard: async (id, body, options) => expectItem(await request<ApiData<AttendantCard>>(
        API_ENDPOINTS.attendantCards(id),
        {
          method: "POST",
          body: defined({
            cardNumber: body.cardNumber, validFrom: body.validFrom, validUntil: body.validUntil, status: body.status,
          }),
          signal: options?.signal,
        },
      )),
      updateCard: async (id, cardId, body, options) => expectItem(await request<ApiData<AttendantCard>>(
        API_ENDPOINTS.attendantCard(id, cardId),
        { method: "PATCH", body: defined({ status: body.status, validUntil: body.validUntil }), signal: options?.signal },
      )),
      placements: async (id, options) => expectArray(await request<ApiData<AttendantPlacement[]>>(
        API_ENDPOINTS.attendantPlacements(id), { method: "GET", signal: options?.signal },
      )),
      createPlacement: async (id, body, options) => expectItem(await request<ApiData<AttendantPlacement>>(
        API_ENDPOINTS.attendantPlacements(id),
        { method: "POST", body: defined({ locationId: body.locationId, startAt: body.startAt }), signal: options?.signal },
      )),
      endPlacement: async (id, placementId, body, options) => expectItem(await request<ApiData<AttendantPlacement>>(
        API_ENDPOINTS.attendantPlacementEnd(id, placementId),
        { method: "POST", body: { endAt: body.endAt }, signal: options?.signal },
      )),
    },

    teams: {
      list: async (options) => expectArray(await request<ApiData<Team[]>>(
        API_ENDPOINTS.teams, { method: "GET", signal: options?.signal },
      )),
      create: async (body, options) => expectItem(await request<ApiData<Team>>(
        API_ENDPOINTS.teams,
        {
          method: "POST",
          body: defined({ name: body.name, maxActiveAssignments: body.maxActiveAssignments }),
          signal: options?.signal,
        },
      )),
      update: async (id, body, options) => expectItem(await request<ApiData<Team>>(
        API_ENDPOINTS.team(id),
        {
          method: "PATCH",
          body: defined({ name: body.name, isActive: body.isActive, maxActiveAssignments: body.maxActiveAssignments }),
          signal: options?.signal,
        },
      )),
    },
  };
}
