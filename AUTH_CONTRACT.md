# AUTH_CONTRACT - frontend against backend source of truth

Backend: `FP-Pemrograman-Web-BE` (read-only, unmodified). Frontend: `FP-Pemrograman-Web-FE`.
Verified 2026-12-13 against backend `main` @ `582451d`, OpenAPI `info.version` 0.2.0.
Nothing in the backend repository was changed. No account was created, no password changed, no
token issued against the shared dev branch.

---

## STOP - read this before building any auth UI

### 1. Password reset does not exist in the backend

`GET/POST /auth/forgot-password`, `/auth/reset-password`, `/auth/password-reset`, and every
Indonesian variant (`lupa`, `sandi`, `atur-ulang`) return **nothing**. The search that came up empty:

| Search | Result |
|---|---|
| `grep -niE 'forgot\|reset\|lupa\|sandi\|mailer\|smtp\|nodemailer' src/modules/auth/routes.ts` | One hit only, on line 191, and it is the word "salah" in the wrong-password message - not an endpoint |
| `grep -n 'router.get\|router.post\|router.use' src/modules/auth/routes.ts` | 6 registrations: `/csrf`, `/register`, `/login`, `/logout`, `/me`, plus the `Cache-Control` middleware. **No reset routes.** |
| `grep -nE '^  /auth' docs/openapi.yaml` | 5 paths: `/auth/csrf`, `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me`. **No reset paths documented either.** |
| `grep -niE 'consent\|reset\|token' prisma/schema.prisma` | 2 hits, both unrelated: `PreAuthCsrf.tokenHash` (line 89) and `AuthSession.csrfTokenHash` (line 99). **No password-reset token model.** |
| `grep -rni 'forgot\|reset\|lupa\|passwordReset' src/ --include=*.ts` (excl. generated) | 1 hit: `src/modules/master/errors.ts:39` `"ECONNRESET"` - a Postgres socket error code, not a feature |

So reset is **MISSING on both sides**: not in the handler, not in the OpenAPI, not in the schema.
It is not an `OPENAPI_ONLY` documentation gap - the spec does not mention it either.

**Consequence:** `/lupa-kata-sandi` and `/atur-ulang-kata-sandi` must be built behind the
`FEATURE_PASSWORD_RESET` flag and must **not** send requests to any URL. There is no contract to
build against, and a guessed URL would be a 404 at best.

### 2. No mailer is configured, so reset could not work even if the routes existed

| Check | Result |
|---|---|
| Mail dependencies in `package.json` (`nodemailer\|mail\|smtp\|sendgrid\|resend\|postmark`) | **none** |
| Mail env var names in `.env.example` (`mail\|smtp\|email\|sendgrid\|resend\|postmark`) | **none** |
| Env var names present in `.env` (names only) | `DATABASE_URL`, `DATABASE_URL_POOLED`, `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_BUCKET`, `JWT_SECRET`, `DEMO_SEED_PASSWORD` |

No transport of any kind. This is a **backend blocker**, not a frontend problem: a reset link can
never be delivered in dev, CI, or production as the code stands. The reset UI can be built and
unit-tested, but the flow **cannot be tested end to end** - not with a mock, not by hand.

### 3. Register does not record consent

`User` model is 7 columns, no consent field of any kind:

```
model User {                             # prisma/schema.prisma:72-85
  id, name, email, passwordHash, role, createdAt, updatedAt
}
```

`grep -rni consent tests/ src/ prisma/` (excl. generated) -> **no match anywhere in the repo**.
No migration adds one: the 5 migrations are `20261205_p3_initial`, `20261205_p4_auth_rate_limit`,
`20261205_p4_auth_state`, `20261213_p6_public_visibility`, `20261213_p6b_category_visibility`.

**Consequence:** per the gate, do **not** show a consent checkbox. Show the neutral notice. This is
a **UU PDP gap** (no lawful-basis evidence, no consent version, no withdrawal record) and belongs in
the report, not in the UI.

### 4. Two routes the brief assumes do not exist in the frontend

- `/lapor/baru` (brief sections 7 and 9) - the real route is `/laporan/buat`
  (`src/constants/routes.ts:15` `createReport: "/laporan/buat"`). Also `/daftar` does not exist:
  the register route is `/register` (`routes.ts:8`), with `/login` and `/masuk` both mapping to
  `AuthPage` (`src/App.tsx:57-59`).
- `/privasi` (brief section 3, consent link) - **no such route**. `grep -rn "privasi\|privacy" src/`
  returns nothing and `src/App.tsx` has no such `<Route>`. A consent link to `/privasi` would hit
  the `path="*"` not-found page. Because consent is not accepted by the API either, this link is
  not needed - but the page does not exist and must not be linked.

---

## Endpoint table

Status legend: VERIFIED_IN_CODE / VERIFIED_BY_TEST / OPENAPI_ONLY / MISSING / DISAGREES.

| # | Method + path | Status | Handler | Validator (inline) | CSRF | Sets session cookie | Rate limit |
|---|---|---|---|---|---|---|---|
| 1 | `GET /api/v1/auth/csrf` | VERIFIED_IN_CODE | `src/modules/auth/routes.ts:106-129` | n/a | no | yes, `jp_csrf` (pre-auth) or rotates session csrf | 60 / IP / 60 s (`routes.ts:107`) |
| 2 | `POST /api/v1/auth/register` | VERIFIED_BY_TEST | `routes.ts:143-162` | `routes.ts:148-152` | **yes** | no | 5 / IP / 3 600 000 ms (`routes.ts:144`) |
| 3 | `POST /api/v1/auth/login` | VERIFIED_BY_TEST | `routes.ts:163-197` | `routes.ts:169-170` | **yes** | yes, `jp_session` | 30 / IP / 15 min (`routes.ts:164`, `domain.ts:62`) + 10 failures / account / 15 min (`routes.ts:174`) |
| 4 | `GET /api/v1/auth/me` | VERIFIED_BY_TEST | `routes.ts:207-214` | n/a | no | no | none |
| 5 | `POST /api/v1/auth/logout` | VERIFIED_BY_TEST | `routes.ts:198-206` | n/a | **yes** | clears both cookies | none |
| 6 | `POST /api/v1/auth/forgot-password` | **MISSING** | none | none | - | - | - |
| 7 | `POST /api/v1/auth/reset-password` | **MISSING** | none | none | - | - | - |
| 8 | any email-verification route | **MISSING** | none | none | - | - | - |

Row 6/7/8 evidence is section 1 above. Email verification: `grep -rni 'verifyEmail\|verification.*token\|confirm.*email' src/` (excl. generated) -> no match. The only `/verification` route in the codebase is `GET /attendants/{id}/verification` (`src/modules/master/attendants.ts:191`), which is jukir card verification and unrelated to accounts.

### Request fields and constraints

**`GET /auth/csrf`** - no body, no params. Response `200 {"data":{"csrfToken":"<64 hex>"}}`,
`Cache-Control: no-store`. Sets `jp_csrf=<opaque id>; HttpOnly; Path=/api/v1; SameSite=Lax; Max-Age=3600`.
Rotates the token on every call (`routes.ts:111-128`); the previous token is invalidated immediately.

**`POST /auth/register`** - JSON body, exactly three fields:

| Field | Constraint | Line |
|---|---|---|
| `name` | string, trimmed, 2-100 chars | `routes.ts:148,150` |
| `email` | matching `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, trimmed, lowercased, <= 254 | `routes.ts:149,150` |
| `password` | string, **8-128 chars** | `routes.ts:150` |

OpenAPI agrees: `minLength: 2/maxLength: 100` for name, `minLength: 8/maxLength: 128` for password
(`docs/openapi.yaml:99-112`).

**`POST /auth/login`** - `email` (validated same regex + <=254) and `password` (string, **1**-128
chars - deliberately looser than register, so an old short password still produces 401 not 422)
(`routes.ts:170`).

**`GET /auth/me`** - no input. `200 {"data":{"id","name","email","role"}}`; `401 UNAUTHENTICATED`.

**`POST /auth/logout`** - no body required. `204` with `Set-Cookie` clearing `jp_session` and
`jp_csrf`. Accepts either a session CSRF token or a pre-auth one.

### Response and error shapes

Register `201` -> `{"data":{"id","name","email","role"}}` (`publicUser`, `routes.ts:17`). Note:
**no `expiresAt`, no cookie** - registration does not create a session.

Login `200` -> `{"data":{"user":{"id","name","email","role"},"expiresAt":"<ISO>"}}` plus
`Set-Cookie: jp_session=...` (`routes.ts:194-195`).

Error envelope is uniformly `{"error":{"code","message"}}`.

| Situation | Status | Code |
|---|---|---|
| register invalid input | 422 | `VALIDATION_ERROR` |
| register duplicate email | **409** | **`CONFLICT`** |
| register with active session | 409 | `SESSION_ACTIVE` |
| login wrong password | 401 | `UNAUTHENTICATED` |
| login rate limited | 429 | `RATE_LIMITED` + `Retry-After` |
| any mutation, bad/missing CSRF or Origin | 403 | `CSRF_INVALID` |
| session expired / absent on protected route | 401 | `UNAUTHENTICATED` |
| unexpected server error | 500 | `INTERNAL_ERROR` |

---

## Answers to section 0.3

**1. Consent field.** No. Register reads only `name`, `email`, `password` (`routes.ts:148-150`);
there is no consent column, no consent migration, no `consent` string anywhere in the repo. If a
client sent `consent: true` it would be silently ignored, not rejected (the validator whitelists by
reading named fields rather than rejecting unknown ones). Gap = UU PDP.

**2. Role field.** **Silently ignored, not rejected.** Two independent defences:
- The handler builds the user from three named fields only (`routes.ts:148-150`); `body.role` is never read.
- The store hard-codes the role at insert: `tx.user.create({ data: { ...user, role: "MASYARAKAT" } })` (`src/modules/auth/store.ts:41`).

Proven without creating an account, from the test harness: `tests/auth.test.ts:40` implements
`register()` as `{ ...value, role: "MASYARAKAT" }` and `tests/auth.test.ts:93` asserts
`data.role === "MASYARAKAT"` after a normal register. The role cannot be influenced by the body.
Still: the frontend must never send a `role` field.

**3. Minimum password length.** **8**, enforced at `src/modules/auth/routes.ts:150`:

```
if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || email.length > 254 || typeof body?.password !== "string"
    || body.password.length < 8 || body.password.length > 128) {
```

OpenAPI matches at `docs/openapi.yaml:110-112` (`minLength: 8`, `maxLength: 128`). The frontend must
source this from the schema, not hard-code it. There is **no maximum-length UI need** but 128 is the
ceiling and a longer password returns 422, not truncation.

**4. Duplicate email.** Status **409**, code **`CONFLICT`**, message `"Email sudah terdaftar."`
(`routes.ts:159`), triggered by Prisma unique violation `P2002`. **This does reveal existence.** The
UI cannot hide it: the server tells the caller plainly that the address is taken. That is normal for
registration (and unavoidable if registration is to be usable), but it is an account-enumeration
oracle, mitigated only by the 5/hour/IP register limit. The frontend shows the message from section
3 and should not add further detail.

**5. Register rate limit.** Confirmed **5 per IP per hour**:
`reserveIp(req, res, "register-ip", 3_600_000, 5)` (`routes.ts:144`). `3_600_000` ms = 1 hour, limit 5.
**Yes, `Retry-After` is sent**: `res.setHeader("Retry-After", ...)` in `limited()` (`routes.ts:93`),
value in seconds, clamped to >= 1. The frontend already surfaces it (`src/api/client.ts` reads the
header into `ApiRequestError.retryAfter`). Note this cap is shared across everyone behind one NAT -
a campus wifi will exhaust 5/hour for the whole room.

**6. Login returns the role - yes.** Exact field path: `data.user.role`
(`routes.ts:17` `publicUser` and `routes.ts:195`). Also returns `data.expiresAt` as an **absolute
ISO-8601 UTC timestamp**, not a relative duration: `outcome.expiresAt.toISOString()`
(`routes.ts:195`), where `expiresAt = new Date(Date.now() + SESSION_TTL_MS)` (`routes.ts:183`).
Frontend must not do `Date.now() + 60min`; it must use `expiresAt` as-is.

**7. Session lifetime - DISAGREES with the brief. 60 minutes, absolute, no refresh.**

| Source | Says | Where |
|---|---|---|
| Code (authoritative) | 60 min absolute | `src/constants/domain.ts:57` `SESSION_TTL_MS = 60 * 60 * 1000` |
| Code, cookie | `Max-Age=3600` | `domain.ts:58` -> `cookieHeader(..., SESSION_COOKIE_MAX_AGE_SECONDS)` `routes.ts:55-57` |
| Code, JWT verify | `maxTokenAge: "60m"` | `routes.ts:61`; and a literal `"60m"` at `src/modules/reports/routes.ts:79` |
| Code, guard | `JWT_EXPIRES_IN` must equal `"60m"` or boot throws | `src/config/env.ts:99` |
| OpenAPI | "Expires setelah 60 menit" | `docs/openapi.yaml:176` |
| OpenAPI info block | session 60m | `docs/openapi.yaml:5` |
| Brief section 9.1 | 15 minutes | PROJECT.md / brief |

The code and the OpenAPI agree with each other and both contradict the brief. Measured live in the
previous task: `expiresAt` 3601 s ahead, `Max-Age=3600`, JWT `exp-iat` = 3600. **Flagged for the
ketua** - see the closing note. `PROJECT.md` was not edited.

**8. Forgot password: no handler, so the question is unanswerable.** There is no code path to quote
for either branch - not a same-response branch, not a leaked one. Nothing to compare for timing.
The neutral "if the email is registered..." copy in section 4 is still the right frontend behaviour
for whenever a handler appears, but today it would be copy over a 404.

**9. Reset token: nothing to describe.** No token is generated, stored, or expired anywhere. The two
`tokenHash` columns that exist belong to CSRF, not reset:
- `PreAuthCsrf.tokenHash` (`schema.prisma:89`) - sha256 hex of the pre-auth CSRF token, bound to an opaque `idHash`, `expiresAt` = 60 min, **single use** (deleted on login/register use, `store.ts:49,67`).
- `AuthSession.csrfTokenHash` (`schema.prisma:99`) - sha256 hex of the session CSRF token, rotated per `GET /auth/csrf`, cleared on logout.

Both are stored **hashed** and compared in constant time (`routes.ts:14-16` `matches()`), which is the
pattern a future reset token should reuse - but the reset token itself does not exist.

**10. Email delivery: none configured.** No mail dependency, no mail env var name (see section 2).
Blocker, not a frontend problem.

**11. CSRF: every mutation needs `X-CSRF-Token`, including pre-auth ones.** The full list of
mutating routes is register, login, logout, plus every report/master/admin mutation. Read-only
routes (`/csrf`, `/me`, all public GETs) need no header.

Pre-login flow, confirmed from code:
1. `GET /api/v1/auth/csrf` - no session needed. Server mints an opaque pre-session id, stores
   `sha256(csrfToken)` against it in `PreAuthCsrf` with a 60-minute expiry, sets the id in the
   HttpOnly `jp_csrf` cookie, and returns the raw token in JSON only (`routes.ts:116-128`).
2. `POST /auth/register` or `/auth/login` - send `X-CSRF-Token: <raw token>` **and** the `jp_csrf`
   cookie. `context()` requires: not malformed, `trustedOrigin`, a token that hashes to the stored
   hash, unexpired (`routes.ts:130-142`).
3. On login success the pre-session row is deleted and `jp_csrf` is cleared; a session-bound CSRF
   token must be fetched again for subsequent mutations (`routes.ts:184`, `:194`).

The frontend already implements this correctly, including single-flight token fetch and retry-once
on `CSRF_INVALID` (`src/api/client.ts:38-58, 130-160`).

**12. Logs: no password or reset token is ever logged.** The auth module has exactly **one**
`console` call in the entire module:

```
src/modules/auth/cleanup.ts:30
  if (results.some(result => result.status === "rejected")) console.error("[auth] Cleanup state kedaluwarsa gagal.");
```

A static string, no interpolation, no request data. No request logger, `morgan`, or `pino` exists
anywhere in `src/` (excl. generated). `src/server.ts:14,16` log the local URL only. Nothing logs
`email`, `password`, `csrfToken`, or a cookie value.

---

## Section 0.4 - frontend against backend

### 4.1 Paths

Frontend client paths are relative to `ENV.apiBaseUrl` which defaults to `/api/v1`
(`src/config/env.ts:1`, and the file actively rejects a doubled prefix at `env.ts` -
`candidate.includes("/api/v1/api/v1")` -> config error).

| FE constant | FE path | Backend route | Match |
|---|---|---|---|
| `csrf` | `/auth/csrf` | `GET /auth/csrf` | OK |
| `register` | `/auth/register` | `POST /auth/register` | OK |
| `login` | `/auth/login` | `POST /auth/login` | OK |
| `logout` | `/auth/logout` | `POST /auth/logout` | OK |
| `me` | `/auth/me` | `GET /auth/me` | OK |
| (none) | - | `forgot-password` | absent on both sides - consistent gap |
| (none) | - | `reset-password` | absent on both sides - consistent gap |

`src/api/endpoints.ts:3-10`. **No path mismatch, no prefix mismatch, no method mismatch.** No FE
code calls a refresh endpoint or a guessed reset URL - verified by
`grep -rniE "refresh|forgot|lupa|atur-ulang" src/`, whose only `refresh` hits are
`AuthProvider.refresh` (an in-memory `GET /auth/me` re-read) and unrelated admin polling hooks.

### 4.2 Request bodies

| Call | FE sends | Backend accepts | Verdict |
|---|---|---|---|
| register | `{ name, email, password }` (`AuthProvider.tsx:50`) | `name`, `email`, `password` only | **exact match**, no extra field, no missing field, no `role` |
| login | `{ email, password }` (`AuthProvider.tsx:44`) | `email`, `password` | exact match |
| logout | no body (`AuthProvider.tsx:55`) | no body | match |

There is no field the backend would reject and no required field the frontend omits. The frontend
correctly never sends `role`, `consent`, or `isActive`.

One **response-shape observation**, not a break: `AuthProvider.tsx:29` types `/auth/me` as
`ApiData<User | { user: User }>` and normalises either shape, but the backend always returns the
flat `{data: User}` (`routes.ts:213`). Harmless tolerance for a shape that does not occur; could be
narrowed to `ApiData<User>` but that is not a contract violation.

### 4.3 Base path and proxy

- FE default base: `/api/v1` (`src/config/env.ts:1`), then `joinApiPath` appends the endpoint
  (`src/api/url.ts`).
- Vite proxy: `server.proxy["/api"] -> http://localhost:3000`, `changeOrigin: true`
  (`vite.config.ts`). It forwards the path untouched - **no rewrite, so no second prefix**.
- Backend mounts at `/api/v1` (`src/app.ts:55-61`) and OpenAPI `servers: - url: /api/v1`.

All three agree: exactly one `/api/v1`.

**Operational note (blocks local dev, not a contract bug):** the backend's `trustedOrigin` compares
the request `Origin` to `APP_ORIGIN`, which defaults to `http://localhost:5173` when unset
(`src/config/env.ts:100`). `APP_ORIGIN` is **not** in `.env` (names checked: only `DATABASE_URL*`,
`AWS_*`, `S3_BUCKET`, `JWT_SECRET`, `DEMO_SEED_PASSWORD`). So if the FE is served on any port other
than 5173, every mutation returns `403 CSRF_INVALID` before the password is even checked. Start the
backend with `APP_ORIGIN=http://localhost:<fe-port>` and `CORS_ORIGIN` set to the same value.

---

## Mismatches recorded (do not resolve silently)

| # | Source A | Source B | Consequence |
|---|---|---|---|
| M1 | Brief 9.1: session 15 min | Code + OpenAPI: 60 min absolute (`domain.ts:57`, `openapi.yaml:5,176`) | Frontend uses 60 min. **For the ketua.** |
| M2 | Brief: `PROJECT.md` implies a refresh/long session story | No refresh endpoint exists (`POST /auth/refresh` -> 404; no handler) | Session copy must say no extension; remove any "Perpanjang sesi" |
| M3 | Brief section 3: link to `/privasi` | No `/privasi` route in FE (`src/App.tsx` has no such path) | Do not link; consent is not collected anyway |
| M4 | Brief 7/9: `/lapor/baru` | FE route is `/laporan/buat` (`routes.ts:15`) | Use the real route |
| M5 | Brief 3/4: `/daftar` | FE register route is `/register` (`routes.ts:8`); `/masuk` aliases `AuthPage` | Alias `/daftar` -> `/register`, or use `/register` |
| M6 | OpenAPI register: `409` described generically | Handler returns `409 CONFLICT` for duplicate email | UI keys on status 409 + code `CONFLICT` |
| M7 | Brief: "Masuk ke ruang admin" exists (section 1 implies rename) | Present at `src/features/auth/AuthPage.tsx:104` and `src/features/shared/Layout.tsx:110` ("Masuk admin") | Both must be renamed as section 1 specifies |

---

## What this means for the UI work

Proceed, with these constraints:

1. `/masuk`, `/daftar`, copy changes, session copy - fully specifiable and safe to build.
2. `/lupa-kata-sandi`, `/atur-ulang-kata-sandi` - build **behind `FEATURE_PASSWORD_RESET`**, no
   network calls, dev-only placeholder explaining the backend has no such route. Do not invent a
   contract.
3. No consent checkbox. Neutral notice only. Report the UU PDP gap.
4. Password minimum must be read from the OpenAPI schema value (8), not retyped.
5. Session expiry must use the absolute `expiresAt` from the login response.
6. Do not add `/privasi`; do not use `/lapor/baru`.

No frontend client change is required by this audit: every path and body already matches.
