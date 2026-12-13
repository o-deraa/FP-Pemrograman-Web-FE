import { useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { ROUTES } from "./constants/routes";
import { AdminRoutes, type AdminSession } from "./features/admin";
import { useAuth } from "./features/auth/AuthProvider";
import { AuthPage } from "./features/auth/AuthPage";
import { AttendantDetailPage } from "./features/citizen/AttendantDetailPage";
import { AttendantsPage } from "./features/citizen/AttendantsPage";
import { CreateReportPage } from "./features/citizen/CreateReportPage";
import { LocationsPage } from "./features/citizen/LocationsPage";
import { MyReportsPage } from "./features/citizen/MyReportsPage";
import { PublicMapPage } from "./features/citizen/PublicMapPage";
import { ReportDetailPage } from "./features/citizen/ReportDetailPage";
import { ConnectionPage } from "./features/shared/ConnectionPage";
import { Layout } from "./features/shared/Layout";
import { RequireRole } from "./features/shared/RequireRole";

/** Menjembatani AuthProvider bersama ke AdminGuard milik modul admin. */
function AdminApp() {
  const { user, loading, error, refresh, logout } = useAuth();
  const [logoutError, setLogoutError] = useState(false);
  const session: AdminSession = loading ? { status: "loading" }
    : error ? { status: "error", error: new Error(error), retry: () => void refresh() }
    : user ? { status: "authenticated", user }
    : { status: "anonymous" };
  const handleLogout = () => { setLogoutError(false); logout().catch(() => setLogoutError(true)); };
  return (
    <AdminRoutes session={session} headerActions={
      <button
        type="button"
        className="inline-flex items-center justify-center rounded-control border border-road-white/30 px-3.5 py-2 text-sm font-medium text-road-white transition-colors hover:bg-asphalt-2 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka"
        onClick={handleLogout}
      >
        {logoutError ? "Gagal, coba lagi" : "Keluar"}
      </button>
    } />
  );
}

export default function App() {
  return (
    <Routes>
      <Route path={`${ROUTES.adminDashboard}/*`} element={<AdminApp />} />
      <Route element={<Layout />}>
        <Route path={ROUTES.home} element={<ConnectionPage />} />
        <Route path={ROUTES.login} element={<AuthPage key="login" mode="login" />} />
        <Route path={ROUTES.register} element={<AuthPage key="register" mode="register" />} />
        <Route path={ROUTES.attendants} element={<AttendantsPage />} />
        <Route path={`${ROUTES.attendants}/:id`} element={<AttendantDetailPage />} />
        <Route path={ROUTES.locations} element={<LocationsPage />} />
        <Route path={ROUTES.publicReports} element={<PublicMapPage />} />
        <Route path="/laporan/:id" element={<ReportDetailPage />} />

        <Route element={<RequireRole role="MASYARAKAT" />}>
          <Route path={ROUTES.createReport} element={<CreateReportPage />} />
          <Route path={ROUTES.myReports} element={<MyReportsPage />} />
        </Route>

        <Route path="*" element={<main className="p-6">Halaman tidak ditemukan. <Link className="underline" to={ROUTES.home}>Kembali</Link></main>} />
      </Route>
    </Routes>
  );
}