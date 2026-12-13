import { Link, useLocation } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../auth/AuthProvider";
import { Icon } from "../admin/components/icons";

/**
 * Gate for pages that need a session but should explain *why* rather than redirect.
 *
 * RequireRole navigates straight to /login, which is correct for a deep link into a form
 * but wrong for a tab: tapping "Laporan Saya" and landing on a sign-in page with no
 * explanation reads as a broken tab. This renders the reason, the consequence and a
 * button, and carries returnTo so signing in comes back to the page that was asked for.
 *
 * UX only. The backend still enforces authorization on every request.
 */
export function LoginRequired({ children }: { children: React.ReactNode }) {
  const { user, loading, error, refresh } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="mx-auto max-w-lg p-6" role="status">
        Memeriksa sesi...
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-lg space-y-3 p-6" role="alert">
        <p>{error}</p>
        <button type="button" className="underline" onClick={() => void refresh()}>
          Coba lagi
        </button>
      </main>
    );
  }

  if (!user) {
    const loginHref = `${ROUTES.masuk}?returnTo=${encodeURIComponent(location.pathname)}`;
    return (
      <main className="mx-auto max-w-lg p-6">
        <div className="rounded-card border border-rule bg-surface p-6 text-center">
          <span
            aria-hidden="true"
            className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-road-white text-ink-muted"
          >
            <Icon name="lock" size={22} />
          </span>
          <h1 className="text-xl font-bold text-ink">Masuk untuk melihat laporan Anda</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Laporan saya hanya dapat dibuka setelah Anda masuk. Laporan berisi data pribadi
            sehingga tidak ditampilkan tanpa akun.
          </p>
          <Link
            to={loginHref}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-control bg-asphalt px-5 py-2.5 text-sm font-semibold text-road-white transition-colors hover:bg-asphalt-2 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
          >
            <Icon name="lock" size={16} /> Masuk
          </Link>
          <p className="mt-4 text-xs text-ink-muted">
            Belum punya akun?{" "}
            <Link to={ROUTES.register} className="underline underline-offset-2 hover:text-road-blue">
              Daftar
            </Link>
          </p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
