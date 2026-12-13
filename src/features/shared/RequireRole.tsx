import { Navigate, Outlet } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import type { UserRole } from "../../constants/domain";
import { useAuth } from "../auth/AuthProvider";

/** Hanya untuk UX. Otorisasi sebenarnya tetap ditegakkan backend. */
export function RequireRole({ role }: { role: UserRole }) {
  const { user, loading, error, refresh } = useAuth();
  if (loading) return <main className="p-6" role="status">Memeriksa sesi...</main>;
  if (error) {
    return (
      <main className="p-6" role="alert">
        {error} <button type="button" className="underline" onClick={() => void refresh()}>Coba lagi</button>
      </main>
    );
  }
  if (!user) return <Navigate to={ROUTES.login} replace />;
  if (user.role !== role) return <main className="p-6" role="alert">Anda tidak punya akses ke halaman ini.</main>;
  return <Outlet />;
}
