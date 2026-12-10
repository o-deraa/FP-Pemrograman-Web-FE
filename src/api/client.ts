import { ENV } from "../config/env";
import type { ApiErrorEnvelope } from "../types/api";
import { joinApiPath } from "./url";

export class ApiRequestError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export type ApiOptions = Omit<RequestInit, "body"> & {
  /** Supply auth token from memory/context; do not hard-code it. */
  token?: string;
  body?: BodyInit | Record<string, unknown> | null;
  query?: Record<string, string | number | boolean | undefined | null>;
};

function buildUrl(path: string, query: ApiOptions["query"]): string {
  if (ENV.configError) throw new Error(ENV.configError);
  const url = new URL(joinApiPath(ENV.apiBaseUrl, path), window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  return url.toString();
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { token, query, body, ...rest } = options;
  const url = buildUrl(path, query);
  const isForm = body instanceof FormData;
  const headers = new Headers(rest.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body && !isForm && typeof body === "object" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const finalBody = body == null ? undefined : isForm || typeof body === "string" || body instanceof Blob || body instanceof URLSearchParams
    ? body as BodyInit : JSON.stringify(body);
  const response = await fetch(url, { ...rest, headers, body: finalBody });
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const payload = json as ApiErrorEnvelope | null;
    throw new ApiRequestError(response.status, payload?.error?.code ?? "UNKNOWN_ERROR", payload?.error?.message ?? `HTTP ${response.status}`);
  }
  return json as T;
}
