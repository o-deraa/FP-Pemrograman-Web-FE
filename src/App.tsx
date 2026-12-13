import { useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "./constants/routes";
import { AdminRoutes, type AdminSession } from "./features/admin";
import { useAuth } from "./features/auth/AuthProvider";
import { AuthPage } from "./features/auth/AuthPage";
import { ForgotPasswordPage } from "./features/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "./features/auth/ResetPasswordPage";
import { PrivacyPage } from "./features/auth/PrivacyPage";
import { SessionExpiryWarning } from "./features/auth/SessionExpiryWarning";
import { ENV } from "./config/env";
import { AttendantDetailPage } from "./features/citizen/AttendantDetailPage";
import { AttendantsPage } from "./features/citizen/AttendantsPage";
import { CreateReportPage } from "./features/citizen/CreateReportPage";
import { LocationsPage } from "./features/citizen/LocationsPage";
import { MyReportsPage } from "./features/citizen/MyReportsPage";
import { PublicHomePage } from "./features/citizen/PublicHomePage";
import { PublicMapPage } from "./features/citizen/PublicMapPage";
import { ReportDetailPage } from "./features/citizen/ReportDetailPage";
import { ConnectionPage } from "./features/shared/ConnectionPage";
import { CreateReportFab } from "./features/shared/CreateReportFab";
import { Layout } from "./features/shared/Layout";
import { LoginRequired } from "./features/shared/LoginRequired";
import { RequireRole } from "./features/shared/RequireRole";

const ENABLE_DEV_CHECK = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV_CHECK === "true";

/** Menjembatani AuthProvider bersama ke AdminGuard milik modul admin. */
function AdminApp() {
  const { user, loading, error, refresh, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [logoutError, setLogoutError] = useState(false);
  // Signing in from a guard screen returns to the route that was asked for.
  const loginPath = `${ROUTES.login}?returnTo=${encodeURIComponent(location.pathname)}`;
  const session: AdminSession = loading ? { status: "loading" }
    : error ? { status: "error", error: new Error(error), retry: () => void refresh() }
    : user ? { status: "authenticated", user }
    : { status: "anonymous" };
  const handleLogout = () => {
    setLogoutError(false);
    // Leaving the console must land on the public home, not back on a guard screen.
    logout().then(() => navigate(ROUTES.home, { replace: true })).catch(() => setLogoutError(true));
  };
  return (
    <AdminRoutes session={session} loginPath={loginPath} headerActions={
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
    <>
      <Routes>
        <Route path={`${ROUTES.adminDashboard}/*`} element={<AdminApp />} />
      <Route element={<Layout />}>
        <Route path={ROUTES.home} element={<PublicHomePage />} />
        <Route path={ROUTES.login} element={<AuthPage key="login" mode="login" />} />
        <Route path={ROUTES.masuk} element={<AuthPage key="masuk" mode="login" />} />
        <Route path={ROUTES.register} element={<AuthPage key="register" mode="register" />} />
        {/* /daftar is an alias of /register, per the route table in constants/routes.ts. */}
        <Route path={ROUTES.daftar} element={<Navigate to={ROUTES.register} replace />} />
        <Route path={ROUTES.privacy} element={<PrivacyPage />} />
        {/* Password reset is flag-gated: the backend routes exist but are not migrated or merged
            yet (AUTH_CONTRACT.md). With the flag off these paths fall through to the 404 route. */}
        {ENV.featurePasswordReset && (
          <>
            <Route path={ROUTES.forgotPassword} element={<ForgotPasswordPage />} />
            <Route path={ROUTES.resetPassword} element={<ResetPasswordPage />} />
          </>
        )}
        <Route path={ROUTES.attendants} element={<AttendantsPage />} />
        <Route path={`${ROUTES.attendants}/:code`} element={<AttendantDetailPage />} />
        <Route path={ROUTES.locations} element={<LocationsPage />} />
        <Route path={ROUTES.publicReports} element={<PublicMapPage />} />
        <Route path="/laporan/:id" element={<ReportDetailPage />} />
        {ENABLE_DEV_CHECK && <Route path={ROUTES.devNeonCheck} element={<ConnectionPage />} />}

        {/*
          "Laporan Saya" explains itself when signed out instead of redirecting, so the tab
          is never a dead end. The create form keeps RequireRole, because opening a form that
          would fail on submit is worse than sending the user straight to sign-in.
        */}
        <Route path={ROUTES.myReports} element={<LoginRequired><MyReportsPage /></LoginRequired>} />
        <Route element={<RequireRole role="MASYARAKAT" />}>
          <Route path={ROUTES.createReport} element={<CreateReportPage />} />
        </Route>

        <Route path="*" element={<main className="mx-auto max-w-6xl px-4 py-8 text-sm text-ink">Halaman tidak ditemukan. <Link className="text-asphalt underline underline-offset-2 hover:text-road-blue" to={ROUTES.home}>Kembali ke beranda</Link></main>} />
      </Route>
      </Routes>
      {/* Mounted once, outside <Routes>, so every page gets it and no new route can forget it. */}
      <CreateReportFab />
    </>
  );
}