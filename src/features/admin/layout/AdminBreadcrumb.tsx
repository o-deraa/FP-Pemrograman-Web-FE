import { Link, useLocation } from "react-router-dom";
import type { AdminCrumb } from "../navigation";
import { focusRingOnDark } from "../components/ui";
import { ADMIN_PATHS } from "../paths";

/**
 * Ancestors only, so the page name is never printed twice. A page with no ancestor
 * (every list page) renders no trail at all. The queue link keeps the filters the admin
 * came from, so opening a report and coming back does not reset the search.
 */
export function AdminBreadcrumb({ items }: { items: AdminCrumb[] }) {
  const queueSearch = (useLocation().state as { queueSearch?: string } | null)?.queueSearch;
  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-2 text-sm">
        {items.map((crumb) => (
          <li key={`${crumb.label}-${crumb.path ?? "current"}`} className="flex min-w-0 items-center gap-2">
            {crumb.path ? (
              <Link
                to={`${crumb.path}${crumb.path === ADMIN_PATHS.reports && queueSearch ? queueSearch : ""}`}
                className={`truncate text-road-white/70 underline decoration-road-white/30 decoration-1 underline-offset-4 hover:text-road-white hover:decoration-road-white ${focusRingOnDark}`}
              >
                {crumb.label}
              </Link>
            ) : (
              <span className="truncate text-road-white/70">{crumb.label}</span>
            )}
            <span aria-hidden="true" className="text-road-white/30">/</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
