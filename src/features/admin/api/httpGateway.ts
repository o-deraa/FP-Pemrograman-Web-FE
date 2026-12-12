/**
 * `AdminGateway` over HTTP. It does not create an API client: the caller injects the
 * request function. `AdminRoutes` passes the shared `apiFetch`, which handles the
 * session cookie and `X-CSRF-Token`. Errors thrown by that function are passed
 * through untouched, so pages map them with `describeAdminError`.
 */
import { ApiRequestError, type apiFetch } from "../../../api/client";
import { API_ENDPOINTS } from "../../../api/endpoints";
import type {
  AdminReportDetail, ApiData, ApiList, Category, ParkingLocation, PrivateStatusLog, PublicationRequest,
  PublicReportSummary, Team,
} from "../../../types/api";
import { toLocationPatch } from "./addressNote";
import type { AdminGateway } from "./gateway";
import type { ReportDecisionBody, ReviewReportBody } from "./types";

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

function reviewBody(body: ReviewReportBody): Record<string, unknown> | undefined {
  const note = optionalText(body.note);
  // The body is optional; without a note nothing is sent.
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

export function createHttpAdminGateway(request: AdminRequest): AdminGateway {
  return {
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
      list: async (query, options) => expectPage(await request<ApiList<PublicReportSummary>>(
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
        API_ENDPOINTS.review(id), { method: "POST", body: reviewBody(body), signal: options?.signal },
      )),
      decide: async (id, body, options) => expectAdminReport(await request<ApiData<AdminReportDetail>>(
        API_ENDPOINTS.decision(id), { method: "POST", body: decisionBody(body), signal: options?.signal },
      )),
      updatePublication: async (id, body, options) => expectAdminReport(await request<ApiData<AdminReportDetail>>(
        API_ENDPOINTS.publication(id), { method: "PATCH", body: publicationBody(body), signal: options?.signal },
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
