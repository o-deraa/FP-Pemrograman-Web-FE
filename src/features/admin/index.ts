/** Public surface of the admin feature. Root router integration is done by Anggota 03 (D7). */
export { AdminRoutes, type AdminRoutesProps } from "./routes";
export { AdminGuard, isAdminUser, type AdminSession } from "./guard/AdminGuard";
export type { AdminDataMode } from "./layout/AdminLayout";
export { ADMIN_PATHS } from "./paths";
export type {
  AdminGateway, CategoriesGateway, DashboardGateway, LocationsGateway, ReportsGateway, TeamsGateway,
} from "./api/gateway";
export { createHttpAdminGateway, type AdminRequest } from "./api/httpGateway";
