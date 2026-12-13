import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../auth/AuthProvider";
import { SimulationFooter, SimulationPill } from "../admin/components/notices";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-control px-2.5 py-1.5 text-sm transition-colors ${
    isActive ? "bg-asphalt text-road-white" : "text-ink-muted hover:bg-surface hover:text-ink"
  } focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt`;

export function Layout() {
  const { user, logout } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const links: [string, string][] = [
    [ROUTES.home, "Beranda"],
    [ROUTES.attendants, "Juru Parkir"],
    [ROUTES.locations, "Lokasi"],
    [ROUTES.publicReports, "Peta Laporan"],
  ];
  if (user?.role === "MASYARAKAT") links.push([ROUTES.createReport, "Buat Laporan"], [ROUTES.myReports, "Laporan Saya"]);
  if (user?.role === "ADMIN") links.push([ROUTES.adminDashboard, "Admin"]);
  if (!user) links.push([ROUTES.login, "Masuk"]);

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
      <header className="border-b border-rule bg-surface">
        <nav aria-label="Utama" className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 p-3">
          <span className="mr-auto font-display text-sm font-bold tracking-[0.08em] text-ink uppercase">Jaga Parkir</span>
          <SimulationPill />
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end className={linkClass}>{label}</NavLink>
          ))}
          {user && (
            <button
              type="button"
              className="rounded-control px-2.5 py-1.5 text-sm text-ink-muted hover:bg-road-white hover:text-ink focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
              onClick={() => void handleLogout()}
            >
              Keluar
            </button>
          )}
        </nav>
      </header>
      {error && (
        <p role="alert" className="border-b border-bata bg-bata-tint p-3 text-center text-sm text-ink">{error}</p>
      )}
      <div className="flex-1">
        <Outlet />
      </div>
      <SimulationFooter />
    </div>
  );
}
