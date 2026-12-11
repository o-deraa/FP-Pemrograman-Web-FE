import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { ADMIN_NAV, ADMIN_NAV_GROUPS } from "../navigation";
import { ADMIN_PATHS } from "../paths";
import { buttonClass, focusRing } from "../components/ui";

interface AdminSidebarProps {
  id: string;
  /** Drawer state; ignored on desktop where the sidebar is always visible. */
  open: boolean;
  isDesktop: boolean;
  onClose: () => void;
}

export function AdminSidebar({ id, open, isDesktop, onClose }: AdminSidebarProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const isDrawerOpen = open && !isDesktop;

  useEffect(() => {
    if (!isDrawerOpen) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen, onClose]);

  return (
    <>
      {isDrawerOpen && (
        <div aria-hidden="true" className="fixed inset-0 z-30 bg-slate-900/40" onClick={onClose} />
      )}
      <aside
        id={id}
        inert={!isDesktop && !open}
        className={`fixed inset-y-0 left-0 z-40 w-72 overflow-y-auto border-r border-slate-200 bg-white transition-transform motion-reduce:transition-none lg:sticky lg:top-16 lg:z-auto lg:h-[calc(100dvh-4rem)] lg:w-auto lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 lg:hidden">
          <span className="font-semibold text-slate-900">Menu admin</span>
          <button ref={closeRef} type="button" className={buttonClass.ghost} onClick={onClose}>
            <span aria-hidden="true">✕</span>
            <span className="sr-only">Tutup menu</span>
          </button>
        </div>
        <nav aria-label="Navigasi admin" className="space-y-6 p-4">
          {ADMIN_NAV_GROUPS.map((group) => {
            const headingId = `${id}-${group.replace(/\s+/g, "-").toLowerCase()}`;
            return (
              <div key={group}>
                <h2 id={headingId} className="px-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{group}</h2>
                <ul aria-labelledby={headingId} className="mt-2 space-y-1">
                  {ADMIN_NAV.filter((item) => item.group === group).map((item) => (
                    <li key={item.id}>
                      <NavLink
                        to={item.path}
                        end={item.path === ADMIN_PATHS.dashboard}
                        onClick={isDrawerOpen ? onClose : undefined}
                        className={({ isActive }) =>
                          `block rounded-lg px-3 py-2 text-sm ${focusRing} ${isActive
                            ? "bg-teal-50 font-semibold text-teal-900"
                            : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"}`}
                      >
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
