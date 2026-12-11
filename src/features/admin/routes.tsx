import type { ReactNode } from "react";
import { Route, Routes } from "react-router-dom";
import { apiFetch } from "../../api/client";
import { ROUTES } from "../../constants/routes";
import type { AdminGateway } from "./api/gateway";
import { AdminGatewayProvider } from "./api/GatewayContext";
import { createHttpAdminGateway } from "./api/httpGateway";
import { NotFoundState } from "./components/states";
import { AdminGuard, type AdminSession } from "./guard/AdminGuard";
import { AdminLayout, type AdminDataMode } from "./layout/AdminLayout";
import { CategoriesPage } from "./pages/categories/CategoriesPage";
import { LocationsPage } from "./pages/locations/LocationsPage";
import { ModulePlaceholderPage } from "./pages/ModulePlaceholderPage";
import { TeamsPage } from "./pages/teams/TeamsPage";
import { ADMIN_PATHS, ADMIN_PATTERNS, toAdminRelative } from "./paths";

export interface AdminRoutesProps {
  /** Current session from the shared auth context (Anggota 03). */
  session: AdminSession;
  /** `mock` shows a persistent MODE MOCK banner. Defaults to `live`. */
  dataMode?: AdminDataMode;
  /**
   * Data source for admin pages. Omit it to use the real backend through the shared
   * `apiFetch`. Pass the mock only together with `dataMode="mock"`; `null` (or mock
   * mode without a gateway) makes D2 pages show "Adapter API belum tersedia".
   */
  gateway?: AdminGateway | null;
  loginPath?: string;
  homePath?: string;
  /** Extra header controls, e.g. the shared logout button. */
  headerActions?: ReactNode;
}

const rel = toAdminRelative;

/** Created once: pages reload whenever the gateway's identity changes. */
const httpAdminGateway = createHttpAdminGateway(apiFetch);

/**
 * Admin console routes. Mount once in the root router at
 * `${ROUTES.adminDashboard}/*` (currently `/admin/*`), e.g.
 * `<Route path="/admin/*" element={<AdminRoutes session={session} />} />`.
 */
export function AdminRoutes({
  session, dataMode = "live", gateway, loginPath = ROUTES.login, homePath = ROUTES.home, headerActions,
}: AdminRoutesProps) {
  // Mock mode never falls back to the real backend.
  const activeGateway = gateway !== undefined ? gateway : dataMode === "mock" ? null : httpAdminGateway;
  return (
    <AdminGuard session={session} loginPath={loginPath} homePath={homePath}>
      {(user) => (
        <AdminGatewayProvider gateway={activeGateway}>
          <Routes>
            <Route element={<AdminLayout user={user} dataMode={dataMode} headerActions={headerActions} />}>
              {/* D6 */}
              <Route index element={<ModulePlaceholderPage title="Dashboard" description="Ringkasan laporan dari API agregasi." />} />
              {/* D3–D5 */}
              <Route path={rel(ADMIN_PATHS.reports)} element={<ModulePlaceholderPage title="Antrean laporan" description="Tinjau, verifikasi, tolak, tugaskan, dan selesaikan laporan dugaan pelanggaran." />} />
              <Route path={rel(ADMIN_PATTERNS.reportDetail)} element={<ModulePlaceholderPage title="Detail laporan" description="Detail laporan, riwayat status, publikasi, dan tindak lanjut." />} />
              {/* D8 */}
              <Route path={rel(ADMIN_PATHS.map)} element={<ModulePlaceholderPage title="Peta laporan" description="Peta titik laporan untuk admin dengan filter status dan kategori." />} />
              {/* D2 */}
              <Route path={rel(ADMIN_PATHS.categories)} element={<CategoriesPage />} />
              <Route path={rel(ADMIN_PATHS.locations)} element={<LocationsPage />} />
              <Route path={rel(ADMIN_PATHS.attendants)} element={<ModulePlaceholderPage title="Juru parkir" description="Kelola data juru parkir simulasi." />} />
              <Route path={rel(ADMIN_PATTERNS.attendantDetail)} element={<ModulePlaceholderPage title="Detail juru parkir" description="Riwayat KTA dan penempatan juru parkir." />} />
              <Route path={rel(ADMIN_PATHS.teams)} element={<TeamsPage />} />
              <Route path="*" element={<NotFoundState backPath={ADMIN_PATHS.dashboard} headingLevel={1} />} />
            </Route>
          </Routes>
        </AdminGatewayProvider>
      )}
    </AdminGuard>
  );
}
