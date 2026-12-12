import { useCallback, useEffect, useRef, useState } from "react";
import { ApiRequestError } from "../../../api/client";

/** Dashboard refresh interval from PROJECT_SPEC. */
export const POLL_INTERVAL_MS = 30_000;

/**
 * Why automatic refreshing is off: `waiting` for the server's Retry-After, or
 * `stopped` after 401/403 (or a 429 without Retry-After).
 */
export type PollPause = "waiting" | "stopped" | null;

interface PollState<T> {
  /** The loader this state belongs to, so old numbers never show under new filters. */
  loader: unknown;
  data?: T;
  /** Time of the last successful load. */
  updatedAt?: number;
  /** Error of the last attempt; `data` may still hold the previous result. */
  error?: unknown;
  running: boolean;
  paused: PollPause;
}

export interface PollOptions {
  /** Time between two finished and started requests. Defaults to `POLL_INTERVAL_MS`. */
  intervalMs?: number;
}

/**
 * Loads read-only (GET) data now and again every `intervalMs` (default `POLL_INTERVAL_MS`).
 *
 * - The next request is scheduled only after the previous one finished, so requests
 *   never stack up.
 * - Nothing is requested while the tab is hidden; on return an overdue refresh runs.
 * - 401/403 stop refreshing and drop the data. 429 waits for Retry-After, and stops
 *   when there is none. Other errors keep the last data and try again later.
 */
export function usePolling<T>(
  loader: ((signal: AbortSignal) => Promise<T>) | null,
  options: PollOptions = {},
) {
  const intervalMs = options.intervalMs ?? POLL_INTERVAL_MS;
  const [state, setState] = useState<PollState<T>>({ loader, running: false, paused: null });
  // Outlives a loader change, so changing a filter cannot bypass Retry-After.
  const blockedRef = useRef<{ until: number; error: unknown }>({ until: 0, error: null });
  const reloadRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!loader) return;
    const controller = new AbortController();
    let timer: number | undefined;
    let running = false;
    let stopped = false;
    let nextAt = 0;
    setState({ loader, running: false, paused: null });

    const clear = () => window.clearTimeout(timer);
    const schedule = () => {
      clear();
      if (stopped || running || controller.signal.aborted || document.visibilityState === "hidden") return;
      timer = window.setTimeout(() => void run(), Math.max(0, nextAt - Date.now()));
    };

    async function run() {
      if (running || controller.signal.aborted || !loader) return;
      const blocked = blockedRef.current;
      if (blocked.until > Date.now()) {
        nextAt = blocked.until;
        setState((s) => ({ ...s, error: blocked.error, paused: "waiting" }));
        schedule();
        return;
      }
      clear();
      running = true;
      stopped = false;
      setState((s) => ({ ...s, running: true }));
      try {
        const data = await loader(controller.signal);
        if (controller.signal.aborted) return;
        nextAt = Date.now() + intervalMs;
        setState({ loader, data, updatedAt: Date.now(), running: false, paused: null });
      } catch (error) {
        if (controller.signal.aborted) return;
        const status = error instanceof ApiRequestError ? error.status : undefined;
        const retryAfter = error instanceof ApiRequestError ? error.retryAfter : undefined;
        let paused: PollPause = null;
        nextAt = Date.now() + intervalMs;
        if (status === 429 && retryAfter) {
          paused = "waiting";
          blockedRef.current = { until: Date.now() + retryAfter * 1000, error };
          nextAt = blockedRef.current.until;
        } else if (status === 401 || status === 403 || status === 429) {
          paused = "stopped";
          stopped = true;
        }
        // Without a session or permission the old numbers must not stay on screen.
        const keep = status !== 401 && status !== 403;
        setState((s) => ({ ...s, data: keep ? s.data : undefined, error, running: false, paused }));
      }
      running = false;
      schedule();
    }

    const onVisibility = () => {
      if (document.visibilityState === "hidden") clear();
      else schedule();
    };
    document.addEventListener("visibilitychange", onVisibility);
    reloadRef.current = () => {
      if (running || blockedRef.current.until > Date.now()) return;
      nextAt = 0;
      void run();
    };
    schedule();

    return () => {
      controller.abort();
      clear();
      document.removeEventListener("visibilitychange", onVisibility);
      reloadRef.current = () => {};
    };
  }, [loader, intervalMs]);

  const reload = useCallback(() => reloadRef.current(), []);
  const current: PollState<T> = state.loader === loader ? state : { loader, running: false, paused: null };
  const status = !loader ? "idle" : current.data !== undefined ? "success" : current.error ? "error" : "loading";
  return { ...current, status: status as "idle" | "loading" | "success" | "error", reload };
}
