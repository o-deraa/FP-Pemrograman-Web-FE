import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ENV } from "../../../config/env";
import type { User } from "../../../types/api";
import { AdminErrorBoundary } from "../components/AdminErrorBoundary";
import { NeutralChip } from "../components/badges";
import { Icon, type IconName } from "../components/icons";
import { MockModeNotice, SimulationPill, SimulationStrip } from "../components/notices";
import { buttonClass, focusRing } from "../components/ui";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { ADMIN_NAV, getAdminBreadcrumbs } from "../navigation";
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

/** Bottom navigation, spec 3.1: four targets, the fourth opens the rest. */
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
  const pageLabel = breadcrumbs[breadcrumbs.length - 1]?.label ?? "Admin";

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
    <div className="admin-shell min-h-dvh">
      <a
        href={`#${MAIN_ID}`}
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
        className="sr-only z-50 rounded-control bg-kapur-0 px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:shadow-e2"
      >
        Lewati ke konten utama
      </a>

      <header
        inert={contentInert}
        className="sticky top-0 z-20 flex h-[60px] items-center gap-3 border-b border-kapur-200 bg-kapur-0 px-4 md:px-6"
      >
        <button
          ref={toggleRef}
          type="button"
          className={`${buttonClass.ghost} lg:hidden`}
          aria-controls={SIDEBAR_ID}
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(true)}
        >
          <Icon name="menu" size={20} />
          <span className="sr-only">Buka menu admin</span>
        </button>

        <div className="min-w-0 flex-1">
          <AdminBreadcrumb items={breadcrumbs} />
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <SimulationPill />
          <div className="hidden items-center gap-2 sm:flex">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-laut-50 font-display text-xs font-bold text-laut-700">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="hidden max-w-40 truncate text-sm font-medium text-kapur-900 lg:block">{user.name}</span>
            <NeutralChip>ADMIN</NeutralChip>
          </div>
          {headerActions}
        </div>
      </header>

      <div
        className={`lg:grid ${collapsed ? "lg:grid-cols-[72px_minmax(0,1fr)]" : "lg:grid-cols-[248px_minmax(0,1fr)]"}`}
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
          {dataMode === "mock" && <MockModeNotice />}
          <main id={MAIN_ID} ref={mainRef} tabIndex={-1} className="flex-1 p-4 pb-24 outline-none md:p-6 lg:pb-6">
            <div className="mx-auto w-full max-w-[1360px]">
              <AdminErrorBoundary resetKey={pathname}>
                <Outlet />
              </AdminErrorBoundary>
            </div>
          </main>
          <SimulationStrip />
        </div>
      </div>

      {/* Touch navigation below 768 px (spec 3.1). */}
      <nav aria-label="Navigasi cepat admin" className="fixed inset-x-0 bottom-0 z-20 border-t border-kapur-200 bg-kapur-0 md:hidden">
        <ul className="grid grid-cols-4">
          {BOTTOM_NAV.map((item) => (
            <li key={item.id}>
              <NavLink
                to={item.path}
                end={item.path === ADMIN_PATHS.dashboard}
                className={({ isActive }) =>
                  `flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium ${focusRing} ${
                    isActive ? "text-laut-700" : "text-kapur-700"}`}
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
              className={`flex min-h-11 w-full flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium ${focusRing} ${
                moreOpen ? "text-laut-700" : "text-kapur-700"}`}
            >
              <Icon name="chevronDown" size={20} />
              Lainnya
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen && (
        <div className="fixed inset-x-0 bottom-[56px] z-20 border-t border-kapur-200 bg-kapur-0 p-3 shadow-e2 md:hidden">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-kapur-500">Data master</p>
          <ul className="divide-y divide-kapur-200">
            {restOfNav.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.path}
                  onClick={() => setMoreOpen(false)}
                  className={`flex h-11 items-center gap-3 rounded-control px-2 text-sm text-kapur-700 ${focusRing}`}
                >
                  <Icon name={item.icon} size={20} />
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
