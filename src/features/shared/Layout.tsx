import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../auth/AuthProvider";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded px-2 py-1 ${isActive ? "bg-teal-700 text-white" : "hover:bg-slate-100"}`;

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
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <nav aria-label="Utama" className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 p-3">
          <span className="mr-auto font-bold text-teal-700">Jaga Parkir</span>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end className={linkClass}>{label}</NavLink>
          ))}
          {user && <button type="button" className="rounded px-2 py-1 underline" onClick={() => void handleLogout()}>Keluar</button>}
        </nav>
        <p className="bg-amber-50 p-1 text-center text-xs text-amber-900">DATA SIMULASI, bukan layanan resmi pemerintah.</p>
      </header>
      {error && <p role="alert" className="p-3 text-center text-red-800">{error}</p>}
      <Outlet />
    </div>
  );
}
