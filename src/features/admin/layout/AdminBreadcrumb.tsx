import { Link } from "react-router-dom";
import type { AdminCrumb } from "../navigation";
import { focusRing } from "../components/ui";

export function AdminBreadcrumb({ items }: { items: AdminCrumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm">
      <ol className="flex flex-wrap items-center gap-1 text-slate-600">
        {items.map((crumb, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${index}-${crumb.label}`} className="flex items-center gap-1">
              {index > 0 && <span aria-hidden="true" className="text-slate-400">/</span>}
              {isLast || !crumb.path ? (
                <span aria-current={isLast ? "page" : undefined} className="font-medium text-slate-900">
                  {crumb.label}
                </span>
              ) : (
                <Link to={crumb.path} className={`rounded underline-offset-2 hover:text-slate-900 hover:underline ${focusRing}`}>
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
