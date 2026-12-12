import { Link } from "react-router-dom";
import type { AdminCrumb } from "../navigation";
import { focusRing } from "../components/ui";
import { Icon } from "../components/icons";

/**
 * Full trail from 768 px up. On a phone it becomes the back arrow plus the parent's name,
 * because three crumbs do not fit in a 56 px bar.
 */
export function AdminBreadcrumb({ items }: { items: AdminCrumb[] }) {
  const parent = items.length > 1 ? items[items.length - 2] : null;
  const current = items[items.length - 1];

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="hidden flex-wrap items-center gap-1 text-sm md:flex">
        {items.map((crumb, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${index}-${crumb.label}`} className="flex min-w-0 items-center gap-1">
              {index > 0 && <span aria-hidden="true" className="mx-1 text-kapur-300">›</span>}
              {isLast || !crumb.path ? (
                <span aria-current={isLast ? "page" : undefined} className="truncate font-medium text-kapur-900">
                  {crumb.label}
                </span>
              ) : (
                <Link to={crumb.path} className={`truncate rounded-control text-kapur-500 hover:text-kapur-900 hover:underline ${focusRing}`}>
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>

      <div className="flex min-w-0 items-center gap-1 md:hidden">
        {parent?.path ? (
          <Link
            to={parent.path}
            aria-label={`Kembali ke ${parent.label}`}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-control text-kapur-700 hover:bg-kapur-100 ${focusRing}`}
          >
            <Icon name="arrowLeft" size={20} />
          </Link>
        ) : null}
        <span aria-current="page" className="truncate text-sm font-medium text-kapur-900">
          {parent?.path ? parent.label : (current?.label ?? "")}
        </span>
      </div>
    </nav>
  );
}
