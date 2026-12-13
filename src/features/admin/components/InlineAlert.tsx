import { describeAdminError } from "../api/errors";
import { Icon } from "./icons";

/**
 * Error box for a failed mutation, shown next to the action instead of replacing
 * the page. Text comes from `describeAdminError`, so internals are not leaked.
 * Red is reserved for invalid input and failures.
 */
export function InlineAlert({ error }: { error: unknown }) {
  const info = describeAdminError(error);
  return (
    <div role="alert" className="mt-4 flex items-start gap-3 rounded-card border border-marka bg-marka-tint px-4 py-3 text-sm text-ink">
      <Icon name="alert" size={18} className="mt-0.5 shrink-0 text-asphalt" />
      <div>
        <p className="font-semibold">
          {info.title}
          {info.status !== undefined && <span className="font-normal text-ink-muted"> ({info.status})</span>}
        </p>
        <p className="mt-1 text-ink-muted">{info.message}</p>
        {info.details && (
          <ul className="mt-2 list-disc pl-5 text-ink-muted">
            {info.details.map((line, i) => <li key={i}>{line}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}
