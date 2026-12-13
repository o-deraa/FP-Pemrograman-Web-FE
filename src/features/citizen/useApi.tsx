import { useEffect, useState } from "react";
import { ApiRequestError, apiFetch, type ApiOptions } from "../../api/client";
import { Icon } from "../admin/components/icons";

/** GET dengan loading, error, coba lagi, dan pembatalan request lama. */
export function useApi<T>(path: string | null, query?: ApiOptions["query"]) {
  const [attempt, setAttempt] = useState(0);
  const key = path ? JSON.stringify([path, query, attempt]) : "";
  const [state, setState] = useState<{ key: string; data?: T; error?: Error }>({ key: "" });

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    apiFetch<T>(path, { query, signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setState({ key, data }); })
      .catch((error: Error) => { if (!controller.signal.aborted) setState({ key, error }); });
    return () => controller.abort();
  }, [key]); // key sudah mewakili path dan query

  if (!path) {
    return { data: undefined, error: undefined, loading: false, retry: () => setAttempt((n) => n + 1) };
  }

  const current = state.key === key ? state : undefined;
  return { data: current?.data, error: current?.error, loading: !current, retry: () => setAttempt((n) => n + 1) };
}

export function Status({ loading, error, retry }: { loading: boolean; error?: Error; retry: () => void }) {
  if (loading) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Memuat...
      </p>
    );
  }
  if (!error) return null;
  const message =
    error instanceof ApiRequestError && error.status === 429
      ? "Terlalu banyak pencarian. Coba lagi dalam beberapa saat."
      : error.message;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-bata bg-bata-tint p-3 text-sm text-ink"
    >
      <span className="flex items-center gap-2">
        <Icon name="alert" size={16} className="shrink-0 text-bata" />
        <span>{message}</span>
      </span>
      <button
        type="button"
        className="font-medium text-primary underline underline-offset-2 hover:text-road-blue focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
        onClick={retry}
      >
        Coba lagi
      </button>
    </div>
  );
}

export function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  const safeTotal = Math.max(totalPages, 1);
  return (
    <div className="flex items-center gap-3 pt-1">
      <button
        type="button"
        className="rounded-control border border-rule bg-surface px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-asphalt disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Sebelumnya
      </button>
      <span className="whitespace-nowrap text-sm text-ink-muted">
        Halaman {page} dari {safeTotal}
      </span>
      <button
        type="button"
        className="rounded-control border border-rule bg-surface px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-asphalt disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
        disabled={page >= safeTotal}
        onClick={() => onPage(page + 1)}
      >
        Berikutnya
      </button>
    </div>
  );
}
