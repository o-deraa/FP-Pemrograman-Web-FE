const DEFAULT_API_BASE_URL = "/api/v1";

function normalizeApiBaseUrl(value: string | undefined): { apiBaseUrl: string; error: string | null } {
  const trimmed = value?.trim();
  if (!trimmed) return { apiBaseUrl: DEFAULT_API_BASE_URL, error: null };

  const candidate = trimmed.replace(/\/+$/, "");
  if (candidate.includes("?") || candidate.includes("#")) {
    return { apiBaseUrl: DEFAULT_API_BASE_URL, error: "VITE_API_BASE_URL tidak boleh berisi query atau hash." };
  }

  const isAbsolute = /^https?:\/\//i.test(candidate);
  const isRelative = candidate.startsWith("/");
  if (!isAbsolute && !isRelative) {
    return { apiBaseUrl: DEFAULT_API_BASE_URL, error: "VITE_API_BASE_URL harus berupa path /api/v1 atau URL http(s)." };
  }
  if (isAbsolute) {
    try {
      new URL(candidate);
    } catch {
      return { apiBaseUrl: DEFAULT_API_BASE_URL, error: "VITE_API_BASE_URL bukan URL http(s) yang valid." };
    }
  }
  if (candidate.includes("/api/v1/api/v1")) {
    return { apiBaseUrl: DEFAULT_API_BASE_URL, error: "VITE_API_BASE_URL mengandung prefix /api/v1 ganda." };
  }
  if (!candidate.endsWith("/api/v1")) {
    return { apiBaseUrl: DEFAULT_API_BASE_URL, error: "VITE_API_BASE_URL harus berakhir dengan /api/v1." };
  }
  return { apiBaseUrl: candidate, error: null };
}

const api = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL as string | undefined);

/** Only nonsecret VITE_ variables may be exposed to browser bundles. */
export const ENV = {
  apiBaseUrl: api.apiBaseUrl,
  configError: api.error,
  appName: (import.meta.env.VITE_APP_NAME as string | undefined) || "Jaga Parkir",
  demoMode: (import.meta.env.VITE_DEMO_MODE as string | undefined) !== "false",
  /**
   * Password-reset pages. Off unless VITE_FEATURE_PASSWORD_RESET=true, because the backend routes
   * are implemented but not yet migrated or merged (see AUTH_CONTRACT.md). With the flag off, no
   * reset link is rendered and no reset request is ever sent.
   */
  featurePasswordReset: (import.meta.env.VITE_FEATURE_PASSWORD_RESET as string | undefined) === "true",
  /** Minimum password length, mirroring the backend rule (AUTH_CONTRACT.md answer 3). */
  passwordMinLength: 8,
  passwordMaxLength: 128,
} as const;
