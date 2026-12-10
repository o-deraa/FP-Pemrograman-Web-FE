import { Link, Route, Routes } from "react-router-dom";
import { ROUTES } from "./constants/routes";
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

function Soon({ title }: { title: string }) {
  return <main className="p-6"><h1 className="text-2xl font-bold">{title}</h1><p>Halaman sedang dikerjakan.</p></main>;
}

export default function App() {
  return (
    <Routes>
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

        {/* Ganti Soon dengan <AdminRoutes /> dari src/features/admin (milik Dian). */}
        <Route element={<RequireRole role="ADMIN" />}>
          <Route path={`${ROUTES.adminDashboard}/*`} element={<Soon title="Admin" />} />
        </Route>

        <Route path="*" element={<main className="p-6">Halaman tidak ditemukan. <Link className="underline" to={ROUTES.home}>Kembali</Link></main>} />
      </Route>
    </Routes>
  );
}
