import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { SessionExpiryWarning } from "../auth/SessionExpiryWarning";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../auth/AuthProvider";
import { SimulationFooter, SimulationPill } from "../admin/components/notices";

/*
 * Layout-neutral nav state: every item keeps the same weight, size and 2 px bottom
 * border, so activating a route only changes colour, never geometry.
 */
const navItemClass = "whitespace-nowrap border-b-2 px-1 py-1 text-sm font-medium transition-colors";
const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `${navItemClass} ${
    isActive
      ? "border-marka text-road-white"
      : "border-transparent text-road-white hover:border-marka/60"
  } focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka`;

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const primaryLinks: [string, string][] = [
    [ROUTES.home, "Beranda"],
    [ROUTES.publicReports, "Peta Laporan"],
    [ROUTES.locations, "Lokasi Parkir"],
    [ROUTES.attendants, "Juru Parkir"],
  ];
  if (user?.role === "MASYARAKAT") {
    primaryLinks.push([ROUTES.createReport, "Buat Laporan"], [ROUTES.myReports, "Laporan Saya"]);
  }
  // The admin console is a separate shell, so it is a labelled action, not a nav tab.

  async function handleLogout() {
    setError(null);
    try {
      await logout();
      // Signing out leaves the console entirely, so land on the public home.
      navigate(ROUTES.home, { replace: true });
    } catch {
      setError("Gagal keluar. Coba lagi.");
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-road-white text-ink">
      <header className="border-b border-asphalt-2 bg-asphalt text-road-white">
        <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              to={ROUTES.home}
              className="inline-block border-b-[3px] border-dashed border-marka pb-0.5 font-display text-base font-bold tracking-[0.08em] text-road-white uppercase focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marka"
            >
              JAGA PARKIR
            </Link>
            <SimulationPill onDark />
          </div>

          <nav aria-label="Utama" className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            {primaryLinks.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === ROUTES.home} className={navLinkClass}>
                {label}
              </NavLink>
            ))}
            {user?.role === "ADMIN" && (
              <NavLink
                to={ROUTES.adminDashboard}
                className={navLinkClass}
              >
                Konsol
              </NavLink>
            )}
            {!user ? (
              <>
                <NavLink
                  to={`${ROUTES.masuk}?returnTo=${encodeURIComponent(ROUTES.createReport)}`}
                  className={navLinkClass}
                  title="Masuk untuk membuat laporan. Laporan akan tersimpan di riwayat akun Anda."
                >
                  + Buat laporan
                </NavLink>
                <NavLink
                  to={ROUTES.masuk}
                  className={navLinkClass}
                >
                  Masuk
                </NavLink>
              </>
            ) : (
              <button
                type="button"
                className={`${navItemClass} border-transparent text-road-white hover:border-marka/60 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka`}
                onClick={() => void handleLogout()}
              >
                Keluar
              </button>
            )}
          </nav>
        </div>
      </header>

      {error && (
        <p role="alert" className="border-b border-bata bg-bata-tint p-3 text-center text-sm text-ink">
          {error}
        </p>
      )}

      <div className="flex-1">
        <Outlet />
        <SessionExpiryWarning />
      </div>

      <SimulationFooter
        rightAction={
          <Link
            to={ROUTES.masuk}
            className="text-xs text-asphalt underline underline-offset-2 transition-colors hover:text-road-blue focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
          >
            Masuk
          </Link>
        }
      />
    </div>
  );
}
