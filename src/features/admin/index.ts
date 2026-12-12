/** Public surface of the admin feature. `src/App.tsx` mounts `AdminRoutes`; see README "Serah terima". */
export { AdminRoutes, type AdminRoutesProps } from "./routes";
export { AdminGuard, isAdminUser, type AdminSession } from "./guard/AdminGuard";
export type { AdminDataMode } from "./layout/AdminLayout";
export { ADMIN_PATHS } from "./paths";
export type {
  AdminGateway, CategoriesGateway, DashboardGateway, LocationsGateway, MapGateway, ReportsGateway, TeamsGateway,
} from "./api/gateway";
export { createHttpAdminGateway, type AdminRequest } from "./api/httpGateway";
