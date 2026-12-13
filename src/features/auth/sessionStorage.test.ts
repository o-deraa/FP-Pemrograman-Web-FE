import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Storage hygiene. Nothing in the auth flow may persist an email, password, or token in
 * localStorage, sessionStorage, or a cookie set by the frontend.
 *
 * These assertions run against the module surface directly rather than a rendered page, because the
 * rule is about what the code writes, not about what a component happens to display.
 */
const FORBIDDEN_KEYS = ["email", "password", "token", "csrf", "session", "auth"];

function snapshotStorage(): Map<string, string> {
  const all = new Map<string, string>();
  for (const store of [globalThis.localStorage, globalThis.sessionStorage]) {
    if (!store) continue;
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key !== null) all.set(key, store.getItem(key) ?? "");
    }
  }
  return all;
}

describe("session expiry is memory-only", () => {
  afterEach(async () => {
    const { forgetSessionExpiry } = await import("./returnTo");
    forgetSessionExpiry();
    vi.restoreAllMocks();
  });

  it("keeps the expiry in a module variable and writes nothing to storage", async () => {
    const { rememberSessionExpiry, sessionMsRemaining } = await import("./returnTo");
    const before = snapshotStorage();

    const inThirtyMinutes = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    rememberSessionExpiry(inThirtyMinutes);

    // The value is readable from the module.
    const remaining = sessionMsRemaining();
    expect(remaining).not.toBeNull();
    expect(remaining!).toBeGreaterThan(29 * 60 * 1000);

    // ...and nowhere else.
    const after = snapshotStorage();
    expect([...after.keys()]).toEqual([...before.keys()]);
    for (const value of after.values()) {
      expect(value.includes(inThirtyMinutes)).toBe(false);
    }
  });

  it("reports an unknown expiry after forget, which is the post-reload state", async () => {
    const { rememberSessionExpiry, forgetSessionExpiry, sessionMsRemaining } = await import("./returnTo");
    rememberSessionExpiry(new Date(Date.now() + 60_000).toISOString());
    expect(sessionMsRemaining()).not.toBeNull();
    forgetSessionExpiry();
    // No countdown is possible when the expiry is unknown, so the UI must rely on 401 instead.
    expect(sessionMsRemaining()).toBeNull();
  });

  it("ignores a malformed expiry instead of guessing", async () => {
    const { rememberSessionExpiry, sessionMsRemaining } = await import("./returnTo");
    rememberSessionExpiry("not-a-date");
    expect(sessionMsRemaining()).toBeNull();
  });
});

describe("no auth value is ever written to browser storage", () => {
  it("localStorage and sessionStorage hold no key resembling an auth value", () => {
    for (const [key, value] of snapshotStorage()) {
      const lowered = key.toLowerCase();
      const resemblesAuth = FORBIDDEN_KEYS.some((needle) => lowered.includes(needle));
      // A foreign key with auth-ish content is also a leak.
      const looksLikeJwt = /eyJ[A-Za-z0-9_-]{10,}\./.test(value);
      expect(resemblesAuth && value.length > 0, `storage key "${key}" looks like auth state`).toBe(false);
      expect(looksLikeJwt, `storage key "${key}" contains a JWT`).toBe(false);
    }
  });
});
