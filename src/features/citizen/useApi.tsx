import { useEffect, useState } from "react";
import { apiFetch, type ApiOptions } from "../../api/client";

/** GET dengan loading, error, coba lagi, dan pembatalan request lama. */
export function useApi<T>(path: string, query?: ApiOptions["query"]) {
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([path, query, attempt]);
  const [state, setState] = useState<{ key: string; data?: T; error?: Error }>({ key: "" });

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<T>(path, { query, signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setState({ key, data }); })
      .catch((error: Error) => { if (!controller.signal.aborted) setState({ key, error }); });
    return () => controller.abort();
  }, [key]); // key sudah mewakili path dan query

  const current = state.key === key ? state : undefined;
  return { data: current?.data, error: current?.error, loading: !current, retry: () => setAttempt((n) => n + 1) };
}

export function Status({ loading, error, retry }: { loading: boolean; error?: Error; retry: () => void }) {
  if (loading) return <p role="status">Memuat...</p>;
  if (!error) return null;
  return (
    <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
      {error.message} <button type="button" className="underline" onClick={retry}>Coba lagi</button>
    </p>
  );
}

export function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  return (
    <div className="flex items-center gap-3">
      <button type="button" className="rounded border px-3 py-1 disabled:opacity-40" disabled={page <= 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
      <span>Halaman {page} dari {Math.max(totalPages, 1)}</span>
      <button type="button" className="rounded border px-3 py-1 disabled:opacity-40" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Berikutnya</button>
    </div>
  );
}
