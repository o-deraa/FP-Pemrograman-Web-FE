import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { SessionExpiryWarning } from "../auth/SessionExpiryWarning";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "../auth/AuthProvider";
import { Icon } from "../admin/components/icons";
import { SimulationFooter, SimulationPill } from "../admin/components/notices";

/*
 * Layout-neutral nav state: every item keeps the same weight, size and 2 px bottom
 * border, so activating a route only changes colour, never geometry.
 */
const navItemClass = "whitespace-nowrap border-b-2 px-1 py-1 text-sm font-medium transition-colors";
const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `${navItemClass} ${
    isActive
      ? "border-marka text-road-white"
      : "border-transparent text-road-white hover:border-marka/60"
  } focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka`;

/**
 * Account menu for a signed-in user. Mirrors the admin header's identity block
 * (initial avatar + name + role chip) so the two shells read the same, and adds the
 * destinations a citizen actually needs. Closes on Escape and on an outside click.
 */
function ProfileMenu({ name, email, role }: { name: string; email: string; role: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onClick(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const roleLabel = role === "ADMIN" ? "Admin" : "Masyarakat";
  const menuItem =
    "flex items-center gap-2 rounded-control px-2.5 py-2 text-sm text-ink hover:bg-road-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt";

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Menu akun ${name}`}
        className="flex items-center gap-2 rounded-control px-1 py-1 transition-colors hover:bg-asphalt-2 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka"
      >
        <span
          aria-hidden="true"
          className="grid h-8 w-8 place-items-center rounded-full bg-marka font-display text-xs font-semibold text-asphalt"
        >
          {name.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden max-w-32 truncate text-sm font-medium text-road-white sm:block">{name}</span>
        <Icon name="chevronDown" size={12} className="shrink-0 text-road-white/70" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-[1000] mt-2 w-60 rounded-card border border-rule bg-surface p-1.5 text-ink shadow-card"
        >
          <div className="border-b border-rule px-2.5 py-2">
            <p className="truncate text-sm font-semibold text-ink">{name}</p>
            <p className="truncate text-xs text-ink-muted">{email}</p>
            <span className="mt-1.5 inline-flex items-center rounded-full border border-rule px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
              {roleLabel}
            </span>
          </div>

          {role !== "ADMIN" && (
            <>
              <Link role="menuitem" to={ROUTES.myReports} onClick={() => setOpen(false)} className={`mt-1 ${menuItem}`}>
                <Icon name="inbox" size={15} /> Laporan saya
              </Link>
              <Link role="menuitem" to={ROUTES.createReport} onClick={() => setOpen(false)} className={menuItem}>
                <Icon name="plus" size={15} /> Buat laporan
              </Link>
            </>
          )}

          {role === "ADMIN" && (
            <Link role="menuitem" to={ROUTES.adminDashboard} onClick={() => setOpen(false)} className={`mt-1 ${menuItem}`}>
              <Icon name="grid" size={15} /> Konsol admin
            </Link>
          )}

          <button
            role="menuitem"
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setOpen(false);
              try {
                await logout();
                navigate(ROUTES.home, { replace: true });
              } finally {
                setBusy(false);
              }
            }}
            className={`mt-1 w-full text-left disabled:opacity-60 ${menuItem}`}
          >
            <Icon name="arrowLeft" size={15} /> {busy ? "Keluar…" : "Keluar"}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Floating action button for creating a report. Fixed bottom-right, so a phone user can reach it
 * with a thumb without scrolling to a link.
 *
 * Signed out it routes to /masuk with returnTo=/laporan/buat, so the intent survives sign-in
 * instead of dropping the user on a generic landing page.
 */
function CreateReportFab() {
  const { user } = useAuth();
  const target = user
    ? ROUTES.createReport
    : `${ROUTES.masuk}?returnTo=${encodeURIComponent(ROUTES.createReport)}`;

  return (
    <Link
      to={target}
      aria-label={user ? "Buat laporan baru" : "Masuk untuk membuat laporan"}
      title={user ? "Buat laporan baru" : "Masuk untuk membuat laporan"}
      className="fixed bottom-5 right-5 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full border border-marka bg-marka text-asphalt shadow-lg transition-transform hover:scale-105 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt active:scale-95"
    >
      <Icon name="plus" size={26} strokeWidth={2.25} />
    </Link>
  );
}

export function Layout() {
  const { user } = useAuth();
  const [error] = useState<string | null>(null);

  const primaryLinks: [string, string][] = [
    [ROUTES.home, "Beranda"],
    [ROUTES.publicReports, "Peta Laporan"],
    [ROUTES.locations, "Lokasi Parkir"],
    [ROUTES.attendants, "Juru Parkir"],
  ];
  if (user?.role === "MASYARAKAT") {
    primaryLinks.push([ROUTES.myReports, "Laporan Saya"]);
  }

  return (
    <div className="flex min-h-screen flex-col bg-road-white text-ink">
      <header className="border-b border-asphalt-2 bg-asphalt text-road-white">
        <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              to={ROUTES.home}
              className="inline-block border-b-[3px] border-dashed border-marka pb-0.5 font-display text-base font-bold tracking-[0.08em] text-road-white uppercase focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marka"
            >
              JAGA PARKIR
            </Link>
            <SimulationPill onDark />
          </div>

          <nav aria-label="Utama" className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            {primaryLinks.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === ROUTES.home} className={navLinkClass}>
                {label}
              </NavLink>
            ))}
            {user?.role === "ADMIN" && (
              <NavLink to={ROUTES.adminDashboard} className={navLinkClass}>
                Konsol
              </NavLink>
            )}
            {user ? (
              <ProfileMenu name={user.name} email={user.email} role={user.role} />
            ) : (
              <NavLink to={ROUTES.masuk} className={navLinkClass}>
                Masuk
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      {error && (
        <p role="alert" className="border-b border-bata bg-bata-tint p-3 text-center text-sm text-ink">
          {error}
        </p>
      )}

      <div className="flex-1">
        <Outlet />
        <SessionExpiryWarning />
      </div>

      {/*
        The footer login link is signed-out only. It used to render unconditionally, so a
        signed-in user kept seeing "Masuk" after authenticating.
      */}
      <SimulationFooter
        rightAction={
          user ? undefined : (
            <Link
              to={ROUTES.masuk}
              className="text-xs text-asphalt underline underline-offset-2 transition-colors hover:text-road-blue focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
            >
              Masuk
            </Link>
          )
        }
      />

      <CreateReportFab />
    </div>
  );
}
