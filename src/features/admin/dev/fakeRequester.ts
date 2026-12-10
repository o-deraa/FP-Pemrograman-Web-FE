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
}

export function createFakeRequest(backend: AdminGateway, onRequest: (entry: LoggedRequest) => void): AdminRequest {
  async function handle(path: string, options: ApiOptions): Promise<unknown> {
    const method = options.method ?? "GET";
    const signal = options.signal ?? undefined;
    // Same rule as apiFetch: empty query values are not sent.
    const query = options.query
      ? Object.fromEntries(Object.entries(options.query).filter(([, v]) => v !== undefined && v !== null && v !== ""))
      : undefined;
    const body = options.body ?? undefined;
    onRequest({ method, path, ...(query ? { query } : {}), ...(body ? { body } : {}) });

    const [, resource, id] = path.split("/");
    const target = resource === "report-categories" ? backend.categories
      : resource === "teams" ? backend.teams
        : resource === "parking-locations" ? backend.locations
          : null;
    if (target && method === "GET" && !id) {
      return target === backend.locations
        ? backend.locations.list(query as never, { signal })
        : (target as AdminGateway["categories"]).list({ signal });
    }
    if (target && method === "POST" && !id) return target.create(body as never, { signal });
    if (target && method === "PATCH" && id) return target.update(decodeURIComponent(id), body as never, { signal });
    throw new ApiRequestError(404, "NOT_FOUND", `Route tidak dikenal: ${method} ${path}`);
  }

  return <T>(path: string, options: ApiOptions = {}) => handle(path, options) as Promise<T>;
}
