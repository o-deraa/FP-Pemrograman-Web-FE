import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { ADMIN_NAV, ADMIN_NAV_GROUPS, type AdminNavItem } from "../navigation";
import { ADMIN_PATHS } from "../paths";
import { buttonClass, focusRing } from "../components/ui";
import { Icon } from "../components/icons";

interface AdminSidebarProps {
  id: string;
  /** Drawer state; ignored on desktop where the sidebar is always visible. */
  open: boolean;
  isDesktop: boolean;
  /** Icon rail instead of the full 248 px sidebar. Desktop only. */
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onClose: () => void;
}

/** One navigation row. Icon, label, and an active state that is more than a colour. */
function NavRow({ item, collapsed, onNavigate }: { item: AdminNavItem; collapsed: boolean; onNavigate?: () => void }) {
  return (
    <li>
      <NavLink
        to={item.path}
        end={item.path === ADMIN_PATHS.dashboard}
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          `relative flex h-10 items-center gap-3 rounded-control px-3 text-sm transition-colors motion-reduce:transition-none ${focusRing} ${
            collapsed ? "justify-center" : ""
          } ${isActive
            ? "border-l-[3px] border-laut-600 bg-laut-50 pl-2.5 font-semibold text-laut-700"
            : "border-l-[3px] border-transparent text-kapur-700 hover:bg-kapur-100 hover:text-kapur-900"}`}
      >
        <Icon name={item.icon} size={20} />
        <span className={collapsed ? "sr-only" : "truncate"}>{item.label}</span>
      </NavLink>
    </li>
  );
}

export function AdminSidebar({ id, open, isDesktop, collapsed, onToggleCollapsed, onClose }: AdminSidebarProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const isDrawerOpen = open && !isDesktop;
  // The rail is a desktop state; the drawer always shows full labels.
  const rail = collapsed && isDesktop;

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
      {isDrawerOpen && <div aria-hidden="true" className="fixed inset-0 z-30 bg-kapur-900/40" onClick={onClose} />}
      <aside
        id={id}
        inert={!isDesktop && !open}
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-kapur-200 bg-kapur-0 transition-transform motion-reduce:transition-none lg:sticky lg:top-[60px] lg:z-auto lg:h-[calc(100dvh-60px)] lg:w-full lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-kapur-200 px-4 py-3 lg:hidden">
          <span className="font-display text-sm font-semibold text-kapur-900">Menu admin</span>
          <button ref={closeRef} type="button" className={buttonClass.ghost} onClick={onClose}>
            <Icon name="close" />
            <span className="sr-only">Tutup menu</span>
          </button>
        </div>

        <nav aria-label="Navigasi admin" className={`flex-1 space-y-6 overflow-y-auto p-3 ${rail ? "px-2" : ""}`}>
          <ul className="space-y-1">
            {ADMIN_NAV.filter((item) => item.group === null).map((item) => (
              <NavRow key={item.id} item={item} collapsed={rail} onNavigate={isDrawerOpen ? onClose : undefined} />
            ))}
          </ul>

          {ADMIN_NAV_GROUPS.map((group) => {
            const headingId = `${id}-${group.replace(/\s+/g, "-").toLowerCase()}`;
            return (
              <div key={group}>
                {rail ? (
                  <hr className="mx-2 border-kapur-200" />
                ) : (
                  <h2 id={headingId} className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-kapur-500">
                    {group}
                  </h2>
                )}
                <ul aria-labelledby={rail ? undefined : headingId} aria-label={rail ? group : undefined} className="mt-1 space-y-1">
                  {ADMIN_NAV.filter((item) => item.group === group).map((item) => (
                    <NavRow key={item.id} item={item} collapsed={rail} onNavigate={isDrawerOpen ? onClose : undefined} />
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="hidden border-t border-kapur-200 p-3 lg:block">
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            className={`${buttonClass.ghost} w-full ${rail ? "justify-center px-0" : "justify-start"}`}
          >
            <Icon name="panelLeft" />
            <span className={rail ? "sr-only" : ""}>{collapsed ? "Bentangkan menu" : "Ciutkan menu"}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
