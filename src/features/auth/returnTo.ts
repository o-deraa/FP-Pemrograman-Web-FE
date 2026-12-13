import { ROUTES } from "../../constants/routes";
import type { User } from "../../types/api";

type UserRole = User["role"];

/**
 * Where a signed-in user lands when no usable `returnTo` is supplied.
 * ADMIN -> the console. MASYARAKAT -> the report-creation page, which is the destination the
 * "+ Buat laporan" header link promises.
 */
export const homeFor = (role: UserRole): string =>
  role === "ADMIN" ? ROUTES.adminDashboard : ROUTES.createReport;

/**
 * Validates a `returnTo` query value. Returns null when the value must be ignored.
 *
 * Rejection rules, each closing an open-redirect vector:
 * - empty, or not a string
 * - does not start with "/" (allows only same-origin absolute paths)
 * - starts with "//" (protocol-relative, e.g. //example.com)
 * - contains "://" (any embedded scheme)
 * - contains a backslash, which some browsers normalise to "/" ("/\\example.com" -> "//example.com")
 * - contains an ASCII control character (0x00-0x1F, 0x7F), which can hide the real target
 * - contains whitespace around a scheme or a tab/newline inside the path
 */
export function sanitizeReturnTo(raw: string | null | undefined): string | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 2048) return null;
  if (!raw.startsWith("/")) return null;
  if (raw.startsWith("//")) return null;
  if (raw.includes("://")) return null;
  if (raw.includes("\\")) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F]/.test(raw)) return null;
  // A space after the leading slash is never a real route and is a common bypass trick.
  if (/^\/(\s)/.test(raw)) return null;
  return raw;
}

/**
 * Chooses the post-sign-in destination for a role.
 *
 * ADMIN: honour returnTo only when it is a valid /admin path, else the console.
 * MASYARAKAT: honour returnTo unless it points under /admin, in which case fall back to the
 * citizen home. A MASYARAKAT user must never be sent into the admin surface by a URL.
 */
export function resolvePostLoginPath(role: UserRole, rawReturnTo: string | null | undefined): string {
  const target = sanitizeReturnTo(rawReturnTo);
  if (role === "ADMIN") {
    if (target && (target === ROUTES.adminDashboard || target.startsWith(`${ROUTES.adminDashboard}/`))) {
      return target;
    }
    return ROUTES.adminDashboard;
  }
  if (target && !(target === ROUTES.adminDashboard || target.startsWith(`${ROUTES.adminDashboard}/`))) {
    return target;
  }
  return homeFor(role);
}

/**
 * Absolute session expiry, in memory only.
 *
 * GET /auth/me does NOT return an expiry field (verified: the backend returns
 * `{data:{id,name,email,role}}`), so after a page reload the expiry is unknown and no countdown
 * can run. This module therefore holds the value only for the tab that signed in, and every other
 * tab falls back to reacting to a 401. Nothing here is written to storage or to a cookie.
 */
let sessionExpiresAt: string | null = null;

export function rememberSessionExpiry(expiresAt: string | null | undefined): void {
  sessionExpiresAt = typeof expiresAt === "string" && expiresAt.length > 0 ? expiresAt : null;
}

export function forgetSessionExpiry(): void {
  sessionExpiresAt = null;
}

/** Milliseconds remaining, or null when the expiry is unknown (for example after a reload). */
export function sessionMsRemaining(now: number = Date.now()): number | null {
  if (!sessionExpiresAt) return null;
  const at = Date.parse(sessionExpiresAt);
  if (Number.isNaN(at)) return null;
  return at - now;
}
