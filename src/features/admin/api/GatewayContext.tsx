import { createContext, useContext, type ReactNode } from "react";
import type { AdminGateway } from "./gateway";

/**
 * Injects the admin data gateway into admin pages. This is not an auth or session
 * provider: it only decides where admin data comes from (mock or real adapter).
 */
const AdminGatewayContext = createContext<AdminGateway | null>(null);

export function AdminGatewayProvider({ gateway, children }: { gateway: AdminGateway | null; children: ReactNode }) {
  return <AdminGatewayContext.Provider value={gateway}>{children}</AdminGatewayContext.Provider>;
}

/** `null` means no adapter was provided; pages must say so instead of falling back to mock data. */
export function useAdminGateway(): AdminGateway | null {
  return useContext(AdminGatewayContext);
}
