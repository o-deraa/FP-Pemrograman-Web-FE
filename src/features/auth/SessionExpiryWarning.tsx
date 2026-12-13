import { useEffect, useState } from "react";
import { sessionMsRemaining } from "./returnTo";

const WARN_BEFORE_MS = 2 * 60 * 1000;

/**
 * Non-modal session warning.
 *
 * The session is 60 minutes ABSOLUTE with no refresh endpoint (AUTH_CONTRACT.md answer 7), so this
 * never extends anything: it only tells the user that the session is about to end.
 *
 * The expiry is known only in the tab that signed in, because GET /auth/me does not return an
 * expiry field. After a reload `sessionMsRemaining()` is null and no warning is shown; the tab then
 * relies on reacting to a 401 instead. That gap is recorded in the report.
 */
export function SessionExpiryWarning() {
  const [remaining, setRemaining] = useState<number | null>(() => sessionMsRemaining());

  useEffect(() => {
    // Re-read the module value on mount, then poll once a second. Cheap and avoids a timer that
    // drifts past the boundary.
    setRemaining(sessionMsRemaining());
    const id = window.setInterval(() => setRemaining(sessionMsRemaining()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (remaining === null || remaining <= 0 || remaining > WARN_BEFORE_MS) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-road-white px-4 py-2 text-center text-sm text-ink shadow-card"
    >
      Sesi Anda berakhir dalam 2 menit. Simpan perubahan Anda.
    </div>
  );
}
