import { useCallback, useEffect, useState } from "react";

export interface AsyncDataState<T> {
  status: "idle" | "loading" | "success" | "error";
  data?: T;
  error?: unknown;
  /** True while reloading over data that is already shown. */
  refreshing: boolean;
}

/**
 * Runs `loader` and re-runs it whenever `loader` changes (wrap it in `useCallback`)
 * or `reload()` is called. Earlier requests are aborted, so a slow response can
 * never overwrite a newer one. A `null` loader leaves the state idle.
 */
export function useAsyncData<T>(loader: ((signal: AbortSignal) => Promise<T>) | null) {
  const [state, setState] = useState<AsyncDataState<T>>({ status: loader ? "loading" : "idle", refreshing: false });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!loader) {
      setState({ status: "idle", refreshing: false });
      return;
    }
    const controller = new AbortController();
    setState((prev) => prev.status === "success"
      ? { ...prev, refreshing: true }
      : { status: "loading", refreshing: false });
    loader(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ status: "success", data, refreshing: false });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setState({ status: "error", error, refreshing: false });
      },
    );
    return () => controller.abort();
  }, [loader, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}
