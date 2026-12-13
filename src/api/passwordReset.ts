/**
 * Password reset API client.
 *
 * The backend contract for these two paths landed in FP-Pemrograman-Web-BE on branch `dewan`
 * (see AUTH_CONTRACT.md and the backend's OpenAPI `/auth/password/forgot` and
 * `/auth/password/reset`). The backend migration is NOT APPLIED yet and the routes are not on
 * `origin/main`, so against the running dev server these calls return 404 until the backend work
 * is merged and migrated. The UI behind FEATURE_PASSWORD_RESET shows a banner in that case rather
 * than pretending to succeed.
 *
 * Request/response shapes are taken from the backend validator, not guessed:
 *   POST /auth/password/forgot  { email }                -> 202 { data: { message } }
 *   POST /auth/password/reset   { token, newPassword }   -> 204
 * Errors: 400 RESET_TOKEN_INVALID, 422 VALIDATION_ERROR, 429 RATE_LIMITED + Retry-After.
 */
import { apiFetch } from "./client";
import { API_ENDPOINTS } from "./endpoints";
import type { ApiData } from "../types/api";

export type ForgotPasswordResult = { message: string };

/** Starts a reset. Resolves for both registered and unknown addresses: the server does not distinguish. */
export async function requestPasswordReset(email: string): Promise<ForgotPasswordResult> {
  const { data } = await apiFetch<ApiData<ForgotPasswordResult>>(API_ENDPOINTS.passwordForgot, {
    method: "POST",
    body: { email },
  });
  return data;
}

/**
 * Completes a reset. The raw token is passed straight through: it is never stored, never logged,
 * and never put back into a URL by this module.
 */
export async function completePasswordReset(token: string, newPassword: string): Promise<void> {
  await apiFetch(API_ENDPOINTS.passwordReset, {
    method: "POST",
    body: { token, newPassword },
  });
}
