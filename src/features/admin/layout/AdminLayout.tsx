import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ENV } from "../../../config/env";
import type { User } from "../../../types/api";
import { AdminErrorBoundary } from "../components/AdminErrorBoundary";
import { MockModeNotice, SimulationNotice } from "../components/notices";
import { buttonClass } from "../components/ui";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { getAdminBreadcrumbs } from "../navigation";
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

export function AdminLayout({ user, dataMode, headerActions }: AdminLayoutProps) {
  const { pathname } = useLocation();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [drawerOpen, setDrawerOpen] = useState(false);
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
  }

  const closeDrawer = useCallback(() => {
    restoreToggleFocus.current = true;
    setDrawerOpen(false);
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

  const contentInert = drawerOpen && !isDesktop;

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <a
        href={`#${MAIN_ID}`}
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Lewati ke konten utama
      </a>

      <header inert={contentInert} className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 md:px-6">
        <button
          ref={toggleRef}
          type="button"
          className={`${buttonClass.ghost} lg:hidden`}
          aria-controls={SIDEBAR_ID}
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(true)}
        >
          <span aria-hidden="true">☰</span>
          <span className="sr-only">Buka menu admin</span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-slate-900">{ENV.appName}</p>
          <p className="truncate text-xs text-slate-500">Konsol Admin · data simulasi</p>
        </div>
        <div className="flex items-center gap-3">
          <p className="hidden text-right text-sm sm:block">
            <span className="block max-w-48 truncate font-medium">{user.name}</span>
            <span className="text-xs font-semibold text-teal-800">ADMIN</span>
          </p>
          {headerActions}
        </div>
      </header>

      <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <AdminSidebar id={SIDEBAR_ID} open={drawerOpen} isDesktop={isDesktop} onClose={closeDrawer} />
        <div inert={contentInert} className="min-w-0">
          {dataMode === "mock" && <MockModeNotice />}
          <SimulationNotice />
          <main id={MAIN_ID} ref={mainRef} tabIndex={-1} className="p-4 outline-none md:p-6">
            <AdminBreadcrumb items={breadcrumbs} />
            <AdminErrorBoundary resetKey={pathname}>
              <Outlet />
            </AdminErrorBoundary>
          </main>
        </div>
      </div>
    </div>
  );
}
