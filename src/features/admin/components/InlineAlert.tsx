import { describeAdminError } from "../api/errors";

/**
 * Error box for a failed mutation, shown next to the action instead of replacing
 * the page. Text comes from `describeAdminError`, so internals are not leaked.
 */
export function InlineAlert({ error }: { error: unknown }) {
  const info = describeAdminError(error);
  return (
    <div role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
      <p className="font-semibold">
        {info.title}
        {info.status !== undefined && <span className="font-normal"> ({info.status})</span>}
      </p>
      <p className="mt-1">{info.message}</p>
      {info.details && (
        <ul className="mt-2 list-disc pl-5">
          {info.details.map((line, i) => <li key={i}>{line}</li>)}
        </ul>
      )}
    </div>
  );
}
