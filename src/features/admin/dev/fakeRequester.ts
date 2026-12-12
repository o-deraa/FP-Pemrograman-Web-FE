/**
 * DEV-ONLY stand-in for `apiFetch`, used by the preview to run the HTTP gateway
 * without a backend. It records each request and answers from the in-memory mock.
 * Nothing leaves the browser.
 */
import { ApiRequestError, type ApiOptions } from "../../../api/client";
import type { AdminGateway } from "../api/gateway";
import type { AdminRequest } from "../api/httpGateway";

export interface LoggedRequest {
  method: string;
  path: string;
  query?: ApiOptions["query"];
  body?: unknown;
  /** Multipart fields; a file is recorded as its name, type, and size only. */
  form?: Record<string, unknown>;
}

export function createFakeRequest(backend: AdminGateway, onRequest: (entry: LoggedRequest) => void): AdminRequest {
  async function handle(path: string, options: ApiOptions): Promise<unknown> {
    const method = options.method ?? "GET";
    const signal = options.signal ?? undefined;
    // Same rule as apiFetch: empty query values are not sent.
    const query = options.query
      ? Object.fromEntries(Object.entries(options.query).filter(([, v]) => v !== undefined && v !== null && v !== ""))
      : undefined;
    const raw = options.body ?? undefined;
    // For multipart, the mock receives the fields as an object, as a server would parse them.
    const form = raw instanceof FormData ? [...raw.entries()] : null;
    const body: unknown = form ? Object.fromEntries(form) : raw;
    const described = form && Object.fromEntries(form.map(([key, value]) => [
      key, value instanceof File ? { name: value.name, type: value.type, size: value.size } : value,
    ]));
    onRequest({ method, path, ...(query ? { query } : {}), ...(described ? { form: described } : body ? { body } : {}) });

    const [, resource, id, action] = path.split("/");
    if (resource === "dashboard" && method === "GET") {
      // Query values arrive as given; the mock checks the parameter names.
      return id === "stats" ? backend.dashboard.stats((query ?? {}) as never, { signal })
        : backend.dashboard.repeatLocations((query ?? {}) as never, { signal });
    }
    if (resource === "map" && id === "reports" && action === "admin" && method === "GET") {
      const { status, includeHistory, ...rest } = query ?? {};
      return backend.map.markers({
        ...rest,
        ...(typeof status === "string" ? { status: status.split(",") } : {}),
        ...(includeHistory === "true" ? { includeHistory: true } : {}),
      } as never, { signal });
    }
    if (resource === "reports") return handleReport(method, id && decodeURIComponent(id), action, query, body, signal);
    const target = resource === "report-categories" ? backend.categories
      : resource === "teams" ? backend.teams
        : resource === "parking-locations" ? backend.locations
          : null;
    if (target && method === "GET" && !id) {
      return target === backend.locations
        ? backend.locations.list(query as never, { signal })
        : (target as AdminGateway["categories"]).list({ signal });
    }
    if (resource === "parking-locations" && method === "GET" && id) return backend.locations.get(decodeURIComponent(id), { signal });
    if (target && method === "POST" && !id) return target.create(body as never, { signal });
    if (target && method === "PATCH" && id) return target.update(decodeURIComponent(id), body as never, { signal });
    throw new ApiRequestError(404, "NOT_FOUND", `Route tidak dikenal: ${method} ${path}`);
  }

  function handleReport(
    method: string, id: string | undefined, action: string | undefined,
    query: Record<string, unknown> | undefined, body: unknown, signal: AbortSignal | undefined,
  ): Promise<unknown> {
    const reports = backend.reports;
    if (method === "GET" && !id) {
      // The HTTP gateway sends status comma-separated, like the real request.
      const { status, ...rest } = query ?? {};
      return reports.list({ ...rest, ...(typeof status === "string" ? { status: status.split(",") } : {}) } as never, { signal });
    }
    if (method === "GET" && id === "duplicate-candidates" && !action) return reports.duplicateCandidates(String(query?.reportId), { signal });
    if (method === "GET" && id && !action) return reports.get(id, { signal });
    if (method === "GET" && id && action === "logs") return reports.logs(id, { signal });
    if (method === "POST" && id && action === "review") return reports.review(id, body as never, { signal });
    if (method === "POST" && id && action === "decision") return reports.decide(id, body as never, { signal });
    if (method === "PATCH" && id && action === "publication") return reports.updatePublication(id, body as never, { signal });
    if (method === "POST" && id && action === "assign") return reports.assign(id, body as never, { signal });
    if (method === "POST" && id && action === "start") return reports.start(id, body as never, { signal });
    if (method === "POST" && id && action === "resolve") return reports.resolve(id, body as never, { signal });
    throw new ApiRequestError(404, "NOT_FOUND", `Route tidak dikenal: ${method} /reports/${id ?? ""}`);
  }

  return <T>(path: string, options: ApiOptions = {}) => handle(path, options) as Promise<T>;
}
