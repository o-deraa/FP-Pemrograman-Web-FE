/**
 * `AdminGateway` over HTTP. It does not create an API client: the caller injects the
 * request function, normally the shared `apiFetch` once it handles the session
 * cookie and `X-CSRF-Token`. Errors thrown by that function are passed through
 * untouched, so pages map them with `describeAdminError`.
 *
 * Not mounted by default; see the handover steps in the admin README.
 */
import type { apiFetch } from "../../../api/client";
import { API_ENDPOINTS } from "../../../api/endpoints";
import type { ApiData, ApiList, Category, Id, ParkingLocation, Team } from "../../../types/api";
import { toLocationPatch } from "./addressNote";
import type { AdminGateway } from "./gateway";

/** Same shape as the shared `apiFetch`: `(path, options) => Promise<T>`. */
export type AdminRequest = typeof apiFetch;

/**
 * TODO(Mamet): add `category(id)` and `team(id)` to src/api/endpoints.ts, then use
 * `API_ENDPOINTS` directly and delete this object.
 */
const ENDPOINTS = {
  categories: API_ENDPOINTS.categories,
  category: (id: Id) => `${API_ENDPOINTS.categories}/${encodeURIComponent(id)}`,
  teams: API_ENDPOINTS.teams,
  team: (id: Id) => `${API_ENDPOINTS.teams}/${encodeURIComponent(id)}`,
  locations: API_ENDPOINTS.locations,
  location: API_ENDPOINTS.location,
};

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

export function createHttpAdminGateway(request: AdminRequest): AdminGateway {
  return {
    categories: {
      list: async (options) => expectArray(await request<ApiData<Category[]>>(
        ENDPOINTS.categories, { method: "GET", signal: options?.signal },
      )),
      create: async (body, options) => expectItem(await request<ApiData<Category>>(
        ENDPOINTS.categories, { method: "POST", body: defined({ name: body.name }), signal: options?.signal },
      )),
      update: async (id, body, options) => expectItem(await request<ApiData<Category>>(
        ENDPOINTS.category(id),
        { method: "PATCH", body: defined({ name: body.name, isActive: body.isActive }), signal: options?.signal },
      )),
    },

    locations: {
      list: async (query, options) => expectPage(await request<ApiList<ParkingLocation>>(
        ENDPOINTS.locations,
        {
          method: "GET",
          // Listed one by one: the endpoint gets these four parameters and never `sort`.
          query: { search: query.search, status: query.status, page: query.page, limit: query.limit },
          signal: options?.signal,
        },
      )),
      create: async (body, options) => expectItem(await request<ApiData<ParkingLocation>>(
        ENDPOINTS.locations,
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
        ENDPOINTS.location(id),
        { method: "PATCH", body: { ...toLocationPatch(body) }, signal: options?.signal },
      )),
    },

    teams: {
      list: async (options) => expectArray(await request<ApiData<Team[]>>(
        ENDPOINTS.teams, { method: "GET", signal: options?.signal },
      )),
      create: async (body, options) => expectItem(await request<ApiData<Team>>(
        ENDPOINTS.teams,
        {
          method: "POST",
          body: defined({ name: body.name, maxActiveAssignments: body.maxActiveAssignments }),
          signal: options?.signal,
        },
      )),
      update: async (id, body, options) => expectItem(await request<ApiData<Team>>(
        ENDPOINTS.team(id),
        {
          method: "PATCH",
          body: defined({ name: body.name, isActive: body.isActive, maxActiveAssignments: body.maxActiveAssignments }),
          signal: options?.signal,
        },
      )),
    },
  };
}
