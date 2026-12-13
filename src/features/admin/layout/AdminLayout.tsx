import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ENV } from "../../../config/env";
import type { User } from "../../../types/api";
import { AdminErrorBoundary } from "../components/AdminErrorBoundary";
import { NeutralChip } from "../components/badges";
import { Icon, type IconName } from "../components/icons";
import { MockBadge, SimulationFooter, SimulationPill } from "../components/notices";
import { focusRing, focusRingOnDark } from "../components/ui";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { ADMIN_NAV, getAdminBreadcrumbs, getAdminPageLabel } from "../navigation";
import { ADMIN_PATHS } from "../paths";
import { AdminBreadcrumb } from "./AdminBreadcrumb";
import { AdminSidebar } from "./AdminSidebar";

export type AdminDataMode = "live" | "mock";

interface AdminLayoutProps {
  user: User;
  dataMode: AdminDataMode;
  /** Slot for shared controls such as logout (owned by Anggota 03). */
  headerActions?: ReactNode;
}

const SIDEBAR_ID = "admin-sidebar";
const MAIN_ID = "admin-main";
const COLLAPSE_KEY = "jp.admin.sidebarCollapsed";

/** Bottom navigation, spec 3.1: three targets, the fourth opens the rest. */
const BOTTOM_NAV: readonly { id: string; label: string; path: string; icon: IconName }[] = [
  { id: "dashboard", label: "Dasbor", path: ADMIN_PATHS.dashboard, icon: "grid" },
  { id: "reports", label: "Antrean", path: ADMIN_PATHS.reports, icon: "list" },
  { id: "map", label: "Peta", path: ADMIN_PATHS.map, icon: "pin" },
];

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Road-sign wordmark: display font, wide tracking, dashed road-paint rule beneath. */
function Wordmark() {
  return (
    <Link
      to={ADMIN_PATHS.dashboard}
      className={`group flex shrink-0 flex-col rounded-control ${focusRingOnDark}`}
      aria-label={`${ENV.appName} — konsol admin`}
    >
      <span className="font-display text-sm font-bold tracking-[0.08em] text-road-white uppercase">
        {ENV.appName}
      </span>
      <span aria-hidden="true" className="mt-1 block h-0 w-full border-t-[3px] border-dashed border-marka transition-colors group-hover:border-road-white" />
    </Link>
  );
}

export function AdminLayout({ user, dataMode, headerActions }: AdminLayoutProps) {
  const { pathname } = useLocation();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const restoreToggleFocus = useRef(false);
  const focusedPath = useRef(pathname);
  const [renderedPath, setRenderedPath] = useState(pathname);
  const breadcrumbs = getAdminBreadcrumbs(pathname);
  const pageLabel = getAdminPageLabel(pathname);

  // Close the drawer in the same render as a route change, so the content is no
  // longer `inert` by the time the effect below moves focus to it.
  if (renderedPath !== pathname) {
    setRenderedPath(pathname);
    setDrawerOpen(false);
    setMoreOpen(false);
  }

  const closeDrawer = useCallback(() => {
    restoreToggleFocus.current = true;
    setDrawerOpen(false);
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        // A private window may refuse storage; the rail still works for this visit.
      }
      return next;
    });
  }, []);

  // The toggle sits in the `inert` header until the drawer has closed, so focus it afterwards.
  useEffect(() => {
    if (drawerOpen || !restoreToggleFocus.current) return;
    restoreToggleFocus.current = false;
    toggleRef.current?.focus();
  }, [drawerOpen]);

  // Route change: move focus to the new content for screen-reader users.
  // Declared after the toggle effect so that it wins when both run.
  useEffect(() => {
    if (focusedPath.current === pathname) return;
    focusedPath.current = pathname;
    mainRef.current?.focus();
  }, [pathname]);

  useEffect(() => {
    document.title = `${pageLabel} · Admin · ${ENV.appName}`;
  }, [pageLabel]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  const contentInert = drawerOpen && !isDesktop;
  const restOfNav = ADMIN_NAV.filter((item) => item.id !== "dashboard" && item.id !== "reports" && item.id !== "map");

  return (
    <div className="admin-shell flex min-h-dvh flex-col bg-road-white text-ink antialiased">
      <a
        href={`#${MAIN_ID}`}
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
        className={`sr-only z-50 rounded-control bg-marka px-4 py-2 font-semibold text-asphalt ${focusRing} focus:not-sr-only focus:fixed focus:top-4 focus:left-4`}
      >
        Lewati ke konten utama
      </a>

      <header
        inert={contentInert}
        className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-asphalt-2 bg-asphalt px-4 text-road-white md:px-6"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            ref={toggleRef}
            type="button"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-control text-road-white/80 hover:bg-asphalt-2 hover:text-road-white lg:hidden ${focusRingOnDark}`}
            aria-controls={SIDEBAR_ID}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Icon name="menu" size={20} />
            <span className="sr-only">Buka menu admin</span>
          </button>
          <Wordmark />
          <span aria-hidden="true" className="hidden h-6 w-px bg-road-white/20 sm:block" />
          <AdminBreadcrumb items={breadcrumbs} />
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden sm:block">
            <SimulationPill onDark />
          </div>
          <div className="hidden items-center gap-2.5 md:flex">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-marka font-display text-xs font-semibold text-asphalt">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="hidden max-w-40 truncate text-sm font-medium text-road-white lg:block">{user.name}</span>
            <NeutralChip onDark>ADMIN</NeutralChip>
          </div>
          {dataMode === "mock" && <MockBadge />}
          {headerActions}
        </div>
      </header>

      <div
        className={`flex-1 lg:grid ${collapsed ? "lg:grid-cols-[72px_minmax(0,1fr)]" : "lg:grid-cols-[16rem_minmax(0,1fr)]"}`}
      >
        <AdminSidebar
          id={SIDEBAR_ID}
          open={drawerOpen}
          isDesktop={isDesktop}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          onClose={closeDrawer}
        />
        <div inert={contentInert} className="flex min-w-0 flex-col">
          <main id={MAIN_ID} ref={mainRef} tabIndex={-1} className="flex-1 px-4 py-6 pb-24 outline-none md:px-6 lg:pb-8">
            <div className="mx-auto w-full max-w-[1440px] space-y-5">
              <AdminErrorBoundary resetKey={pathname}>
                <Outlet />
              </AdminErrorBoundary>
            </div>
          </main>
        </div>
      </div>

      <SimulationFooter />

      {/* Touch navigation below 768 px (spec 3.1). */}
      <nav aria-label="Navigasi cepat admin" className="fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-surface md:hidden">
        <ul className="grid grid-cols-4">
          {BOTTOM_NAV.map((item) => (
            <li key={item.id}>
              <NavLink
                to={item.path}
                end={item.path === ADMIN_PATHS.dashboard}
                className={({ isActive }) =>
                  `flex min-h-11 flex-col items-center justify-center gap-0.5 border-t-2 px-1 py-1.5 text-[11px] font-medium ${focusRing} ${
                    isActive ? "border-marka text-ink" : "border-transparent text-ink-muted"}`}
              >
                <Icon name={item.icon} size={20} />
                {item.label}
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((open) => !open)}
              className={`flex min-h-11 w-full flex-col items-center justify-center gap-0.5 border-t-2 px-1 py-1.5 text-[11px] font-medium ${focusRing} ${
                moreOpen ? "border-marka text-ink" : "border-transparent text-ink-muted"}`}
            >
              <Icon name="chevronDown" size={20} />
              Lainnya
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen && (
        <div className="fixed inset-x-0 bottom-[56px] z-20 border-t border-rule bg-surface p-3 shadow-card md:hidden">
          <p className="px-2 pb-2 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Data master</p>
          <ul className="divide-y divide-rule">
            {restOfNav.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.path}
                  onClick={() => setMoreOpen(false)}
                  className={`flex h-11 items-center gap-3 rounded-control px-2 text-sm text-ink ${focusRing}`}
                >
                  <Icon name={item.icon} size={18} />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
