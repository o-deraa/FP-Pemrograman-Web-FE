import type { ReactNode } from "react";
import { cardBodyClass, cardHeaderClass, surfaceClass } from "./ui";

interface CardProps {
  /** Used to build the heading id, so panels stay labelled for assistive technology. */
  id?: string;
  title?: ReactNode;
  /** Short helper line under the title; keep it under ten words. */
  note?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Standard surface: white card, hairline border, one header row, one body. */
export function Card({ id, title, note, actions, className = "", children }: CardProps) {
  const headingId = id ? `card-${id}` : undefined;
  return (
    <section aria-labelledby={headingId} className={`${surfaceClass} ${className}`}>
      {(title || actions) && (
        <div className={cardHeaderClass}>
          <div className="min-w-0">
            {title && (
              <h2 id={headingId} className="text-base font-semibold text-ink">
                {title}
              </h2>
            )}
            {note && <p className="mt-0.5 text-xs text-ink-muted">{note}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cardBodyClass}>{children}</div>
    </section>
  );
}

/** Body-only card, for content that brings its own header row. */
export function CardShell({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`${surfaceClass} ${className}`}>{children}</div>;
}
