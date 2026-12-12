import type { ReactNode } from "react";

interface AdminPageHeaderProps {
  title: string;
  description?: ReactNode;
  /** Primary and secondary actions for this page, right aligned from 768 px up. */
  actions?: ReactNode;
}

/** Page-level heading. Each admin page renders exactly one h1 through this component. */
export function AdminPageHeader({ title, description, actions }: AdminPageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-kapur-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold wrap-anywhere text-kapur-900">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-base text-kapur-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
    </div>
  );
}
