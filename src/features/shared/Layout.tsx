import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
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
const navLinkClass = (isActive: boolean) =>
  `${navItemClass} ${
    isActive
      ? "border-marka text-road-white"
      : "border-transparent text-road-white hover:border-marka/60"
  } focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka`;

/**
 * Active-tab resolution.
 *
 * NavLink's prefix matching put "Peta Laporan" (`/laporan`) as the active tab while the
 * user sat on the create form (`/laporan/buat`). The report section is two distinct
 * destinations, so the match is resolved explicitly:
 *   - /laporan/buat  -> "Laporan Saya" (the form belongs to the citizen's own reports)
 *   - /laporan/:id   -> "Peta Laporan" (public report detail)
 */
function isNavActive(to: string, pathname: string): boolean {
  if (to === ROUTES.publicReports) {
    if (pathname === ROUTES.createReport) return false;
    return pathname === ROUTES.publicReports || pathname.startsWith(`${ROUTES.publicReports}/`);
  }
  if (to === ROUTES.myReports) {
    return pathname === ROUTES.myReports || pathname === ROUTES.createReport;
  }
  if (to === ROUTES.home) return pathname === ROUTES.home;
  return pathname === to || pathname.startsWith(`${to}/`);
}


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

export function Layout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [error] = useState<string | null>(null);

  /*
   * "Laporan Saya" is in the nav for everyone, signed in or not: a signed-out visitor who
   * taps it gets an explanation and a sign-in button rather than a tab that silently
   * disappears. Admins do not get it; their reports live in the console.
   */
  const primaryLinks: [string, string][] = [
    [ROUTES.home, "Beranda"],
    [ROUTES.publicReports, "Peta Laporan"],
    [ROUTES.myReports, "Laporan Saya"],
    [ROUTES.locations, "Lokasi Parkir"],
    [ROUTES.attendants, "Juru Parkir"],
  ];
  const links = user?.role === "ADMIN" ? primaryLinks.filter(([to]) => to !== ROUTES.myReports) : primaryLinks;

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
            {links.map(([to, label]) => {
              const active = isNavActive(to, pathname);
              return (
                <Link key={to} to={to} aria-current={active ? "page" : undefined} className={navLinkClass(active)}>
                  {label}
                </Link>
              );
            })}
            {user?.role === "ADMIN" && (
              <Link
                to={ROUTES.adminDashboard}
                aria-current={pathname.startsWith(ROUTES.adminDashboard) ? "page" : undefined}
                className={navLinkClass(pathname.startsWith(ROUTES.adminDashboard))}
              >
                Konsol
              </Link>
            )}
            {user ? (
              <ProfileMenu name={user.name} email={user.email} role={user.role} />
            ) : (
              <Link
                to={ROUTES.masuk}
                aria-current={pathname === ROUTES.masuk || pathname === ROUTES.login ? "page" : undefined}
                className={navLinkClass(pathname === ROUTES.masuk || pathname === ROUTES.login)}
              >
                Masuk
              </Link>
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

    </div>
  );
}
