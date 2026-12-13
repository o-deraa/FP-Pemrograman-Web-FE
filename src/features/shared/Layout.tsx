import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../auth/AuthProvider";
import { SimulationFooter, SimulationPill } from "../admin/components/notices";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap px-1 py-1 text-sm font-medium transition-colors border-b-[3px] ${
    isActive
      ? "border-dashed border-marka text-road-white"
      : "border-transparent text-road-white/80 hover:text-road-white"
  } focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka`;

export function Layout() {
  const { user, logout } = useAuth();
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
  if (user?.role === "ADMIN") {
    primaryLinks.push([ROUTES.adminDashboard, "Admin"]);
  }

  async function handleLogout() {
    setError(null);
    try {
      await logout();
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
            {!user ? (
              <NavLink
                to={ROUTES.login}
                className={({ isActive }) =>
                  `whitespace-nowrap px-1 py-1 text-sm transition-colors border-b-[3px] ${
                    isActive
                      ? "border-dashed border-marka text-road-white font-medium"
                      : "border-transparent text-road-white/75 hover:text-road-white"
                  } focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka`
                }
              >
                Masuk
              </NavLink>
            ) : (
              <button
                type="button"
                className="whitespace-nowrap px-1 py-1 text-sm text-road-white/80 transition-colors hover:text-road-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka"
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
      </div>

      <SimulationFooter
        rightAction={
          <Link
            to={ROUTES.adminDashboard}
            className="text-xs text-asphalt underline underline-offset-2 transition-colors hover:text-road-blue focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
          >
            Masuk admin
          </Link>
        }
      />
    </div>
  );
}
