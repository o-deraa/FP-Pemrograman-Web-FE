import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { ADMIN_NAV, ADMIN_NAV_GROUPS, type AdminNavItem } from "../navigation";
import { ADMIN_PATHS } from "../paths";
import { focusRingOnDark } from "../components/ui";
import { Icon } from "../components/icons";

interface AdminSidebarProps {
  id: string;
  /** Drawer state; ignored on desktop where the sidebar is always visible. */
  open: boolean;
  isDesktop: boolean;
  /** Icon rail instead of the full 256 px sidebar. Desktop only. */
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onClose: () => void;
}

/**
 * One navigation row on asphalt. The active row is a road marking: lighter block,
 * road-paint text, and a dashed rule along the bottom edge.
 */
function NavRow({ item, collapsed, onNavigate }: { item: AdminNavItem; collapsed: boolean; onNavigate?: () => void }) {
  return (
    <li>
      <NavLink
        to={item.path}
        end={item.path === ADMIN_PATHS.dashboard}
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          `flex h-10 items-center gap-3 rounded-control border-b-2 px-3 text-sm transition-colors motion-reduce:transition-none ${focusRingOnDark} ${
            collapsed ? "justify-center" : ""
          } ${isActive
            ? "border-dashed border-marka bg-asphalt-2 font-medium text-marka"
            : "border-transparent text-road-white/70 hover:bg-asphalt-2 hover:text-road-white"}`}
      >
        <Icon name={item.icon} size={18} className="shrink-0" />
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
      {isDrawerOpen && <div aria-hidden="true" className="fixed inset-0 z-30 bg-asphalt/60" onClick={onClose} />}
      <aside
        id={id}
        inert={!isDesktop && !open}
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-hidden border-r border-asphalt-2 bg-asphalt text-road-white transition-transform motion-reduce:transition-none lg:sticky lg:top-16 lg:z-auto lg:h-[calc(100dvh-5.75rem)] lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        } ${rail ? "lg:w-[72px]" : "lg:w-64"}`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-asphalt-2 px-4 py-3 lg:hidden">
          <span className="text-sm font-semibold text-road-white">Menu admin</span>
          <button
            ref={closeRef}
            type="button"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-control text-road-white/80 hover:bg-asphalt-2 hover:text-road-white ${focusRingOnDark}`}
            onClick={onClose}
          >
            <Icon name="close" />
            <span className="sr-only">Tutup menu</span>
          </button>
        </div>

        <nav
          aria-label="Navigasi admin"
          className={`min-h-0 flex-1 space-y-1 overflow-y-auto pb-3 ${rail ? "px-2" : "px-3"}`}
        >
          <ul className="space-y-1 pt-3">
            {ADMIN_NAV.filter((item) => item.group === null).map((item) => (
              <NavRow key={item.id} item={item} collapsed={rail} onNavigate={isDrawerOpen ? onClose : undefined} />
            ))}
          </ul>

          {ADMIN_NAV_GROUPS.map((group) => {
            const headingId = `${id}-${group.replace(/\s+/g, "-").toLowerCase()}`;
            return (
              <div key={group}>
                {rail ? (
                  <hr className="mx-1 mt-3 mb-2 border-asphalt-2" />
                ) : (
                  <h2
                    id={headingId}
                    className="px-3 pt-5 pb-1.5 text-[11px] font-semibold tracking-wider text-road-white/45 uppercase"
                  >
                    {group}
                  </h2>
                )}
                <ul
                  aria-labelledby={rail ? undefined : headingId}
                  aria-label={rail ? group : undefined}
                  className="space-y-1"
                >
                  {ADMIN_NAV.filter((item) => item.group === group).map((item) => (
                    <NavRow key={item.id} item={item} collapsed={rail} onNavigate={isDrawerOpen ? onClose : undefined} />
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Pinned to the sidebar floor; `shrink-0` keeps it off the clipped edge. */}
        <div className="hidden shrink-0 border-t border-asphalt-2 p-3 lg:block">
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            className={`flex h-9 w-full items-center gap-2 rounded-control text-sm text-road-white/70 hover:bg-asphalt-2 hover:text-road-white ${focusRingOnDark} ${
              rail ? "justify-center px-0" : "justify-start px-2"}`}
          >
            <Icon name="panelLeft" size={18} />
            <span className={rail ? "sr-only" : "truncate"}>{collapsed ? "Bentangkan menu" : "Ciutkan menu"}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
