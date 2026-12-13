import { Link, useLocation } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../auth/AuthProvider";
import { Icon } from "../admin/components/icons";

/*
 * Pages where the button would be wrong rather than convenient: the admin console
 * (a different task surface), the report form itself (the form is the action), and the
 * sign-in/register/reset screens (it would bounce the user back to where they are).
 */
const HIDDEN_ON: readonly string[] = [
  ROUTES.createReport,
  ROUTES.login,
  ROUTES.masuk,
  ROUTES.register,
  ROUTES.daftar,
  ROUTES.forgotPassword,
  ROUTES.resetPassword,
];

/**
 * Report-creation button, fixed to the bottom-right of every page.
 *
 * Mounted once in App, outside <Routes>, so it survives navigation instead of being
 * re-created per page and cannot be forgotten by a new route.
 *
 * Signed out it routes to /masuk with returnTo=/laporan/buat, so the intent survives
 * authentication rather than dropping the user on a generic landing page.
 */
export function CreateReportFab() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (pathname.startsWith(ROUTES.adminDashboard)) return null;
  if (HIDDEN_ON.includes(pathname)) return null;

  const target = user
    ? ROUTES.createReport
    : `${ROUTES.masuk}?returnTo=${encodeURIComponent(ROUTES.createReport)}`;
  const label = user ? "Buat laporan baru" : "Masuk untuk membuat laporan";

  return (
    <Link
      to={target}
      aria-label={label}
      title={label}
      className="fixed bottom-5 right-5 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full border border-marka bg-marka text-on-accent shadow-lg transition-transform hover:scale-105 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt active:scale-95"
    >
      <Icon name="plus" size={26} strokeWidth={2.25} />
    </Link>
  );
}
