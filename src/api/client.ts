import { ENV } from "../config/env";
import type { ApiData, ApiErrorEnvelope, CsrfResult } from "../types/api";
import { API_ENDPOINTS } from "./endpoints";
import { joinApiPath } from "./url";

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>[],
    /** Detik tunggu dari header Retry-After (biasanya pada 429). */
    public readonly retryAfter?: number,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export type ApiOptions = Omit<RequestInit, "body" | "credentials"> & {
  body?: BodyInit | object | null;
  query?: Record<string, string | number | boolean | undefined | null>;
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
/** Endpoint yang mengganti sesi, sehingga token CSRF lama tidak berlaku lagi. */
const SESSION_PATHS = new Set<string>([API_ENDPOINTS.login, API_ENDPOINTS.logout, API_ENDPOINTS.register]);

// Token CSRF hanya disimpan di memori, tidak di localStorage/sessionStorage.
let csrfToken: string | null = null;
let csrfPending: Promise<string> | null = null;
let csrfGeneration = 0;

export function clearCsrfToken(): void {
  csrfToken = null;
  csrfPending = null;
  csrfGeneration += 1;
}

/**
 * Single-flight: setiap GET /auth/csrf merotasi token di server,
 * jadi request yang bersamaan harus berbagi satu pengambilan token.
 */
function getCsrfToken(): Promise<string> {
  if (csrfToken) return Promise.resolve(csrfToken);
  if (csrfPending) return csrfPending;

  const generation = csrfGeneration;
  const pending = send<ApiData<CsrfResult>>(buildUrl(API_ENDPOINTS.csrf), { cache: "no-store" })
    .then((result) => {
      const token = result.data.csrfToken;
      // Abaikan hasil jika sesi sudah berganti selagi menunggu.
      if (generation === csrfGeneration) csrfToken = token;
      return token;
    })
    .finally(() => {
      if (csrfPending === pending) csrfPending = null;
    });
  csrfPending = pending;
  return pending;
}

function buildUrl(path: string, query?: ApiOptions["query"]): string {
  if (ENV.configError) throw new Error(ENV.configError);
  const url = new URL(joinApiPath(ENV.apiBaseUrl, path), window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  return url.toString();
}

/** Satu kali request: kirim cookie, baca JSON/204, ubah kegagalan jadi ApiRequestError. */
async function send<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, credentials: "include" });
  } catch (error) {
    // Pembatalan lewat AbortController diteruskan apa adanya.
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiRequestError(0, "NETWORK_ERROR", "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.");
  }

  if (response.status === 204) return undefined as T;
  const json: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const payload = json as ApiErrorEnvelope | null;
    const retryAfter = Number(response.headers.get("Retry-After"));
    throw new ApiRequestError(
      response.status,
      payload?.error?.code ?? "UNKNOWN_ERROR",
      payload?.error?.message ?? `HTTP ${response.status}`,
      payload?.error?.details,
      retryAfter > 0 ? retryAfter : undefined,
    );
  }
  if (json === null) {
    throw new ApiRequestError(response.status, "INVALID_RESPONSE", "Respons server tidak valid.");
  }
  return json as T;
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { query, body, headers: initHeaders, ...rest } = options;
  const method = (rest.method ?? "GET").toUpperCase();
  const url = buildUrl(path, query);
  const headers = new Headers(initHeaders);

  const isRaw = typeof body === "string" || body instanceof FormData || body instanceof Blob || body instanceof URLSearchParams;
  let finalBody: BodyInit | undefined;
  if (body != null) {
    if (isRaw) {
      finalBody = body as BodyInit; // FormData: browser yang mengatur boundary.
    } else {
      finalBody = JSON.stringify(body);
      if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    }
  }

  const init: RequestInit = { ...rest, method, headers, body: finalBody };
  if (SAFE_METHODS.has(method)) return send<T>(url, init);

  const mutate = async (): Promise<T> => {
    const token = await getCsrfToken();
    headers.set("X-CSRF-Token", token);
    try {
      return await send<T>(url, init);
    } catch (error) {
      // Buang hanya token yang ditolak, bukan token baru milik request lain.
      if (error instanceof ApiRequestError && error.code === "CSRF_INVALID" && csrfToken === token) {
        clearCsrfToken();
      }
      throw error;
    }
  };

  let result: T;
  try {
    result = await mutate();
  } catch (error) {
    // CSRF_INVALID tidak menimbulkan efek di server, jadi aman diulang sekali.
    if (!(error instanceof ApiRequestError && error.code === "CSRF_INVALID")) throw error;
    result = await mutate();
  }
  if (SESSION_PATHS.has(path)) clearCsrfToken();
  return result;
}
