import type { ReactNode } from "react";
import { ROUTES } from "../../../constants/routes";
import type { User } from "../../../types/api";
import { describeAdminError } from "../api/errors";
import { ErrorState, ForbiddenState, LoadingState, UnauthenticatedState } from "../components/states";

/**
 * Session snapshot supplied by the shared auth context (owned by Anggota 03).
 * The admin feature never fetches, stores or refreshes the session itself.
 */
export type AdminSession =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "authenticated"; user: User }
  | { status: "error"; error: unknown; retry?: () => void };

export function isAdminUser(user: User): boolean {
  return user.role === "ADMIN";
}

interface AdminGuardProps {
  session: AdminSession;
  loginPath?: string;
  homePath?: string;
  /** Rendered only for an authenticated ADMIN. */
  children: (user: User) => ReactNode;
}

function GuardFrame({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-road-white p-6">
      <div className="w-full max-w-lg">{children}</div>
    </main>
  );
}

/**
 * UX-only gate for the admin console. Authorization is enforced by the backend;
 * every admin API call must still handle 401/403 (see `ApiErrorState`).
 */
export function AdminGuard({ session, loginPath = ROUTES.login, homePath = ROUTES.home, children }: AdminGuardProps) {
  switch (session.status) {
    case "loading":
      return <GuardFrame><LoadingState label="Memeriksa sesi admin…" headingLevel={1} /></GuardFrame>;
    case "anonymous":
      return <GuardFrame><UnauthenticatedState loginPath={loginPath} headingLevel={1} /></GuardFrame>;
    case "error": {
      const info = describeAdminError(session.error);
      return (
        <GuardFrame>
          <ErrorState
            title="Sesi tidak dapat diperiksa"
            message={info.message}
            onRetry={session.retry}
            headingLevel={1}
          />
        </GuardFrame>
      );
    }
    case "authenticated":
      if (!isAdminUser(session.user)) {
        return <GuardFrame><ForbiddenState homePath={homePath} headingLevel={1} /></GuardFrame>;
      }
      return <>{children(session.user)}</>;
  }
}
