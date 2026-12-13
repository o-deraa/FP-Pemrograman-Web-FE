import { useCallback, useEffect, useRef, useState } from "react";
import { ApiRequestError } from "../../../api/client";

/** Peta publik ikut diperbarui otomatis selama tab aktif. */
export const POLL_INTERVAL_MS = 30_000;

/**
 * Kenapa penyegaran otomatis berhenti: `waiting` menunggu Retry-After dari server,
 * `stopped` setelah 401/403 (atau 429 tanpa Retry-After).
 */
export type PollPause = "waiting" | "stopped" | null;

interface PollState<T> {
  /** Loader milik state ini, supaya angka lama tidak tampil di bawah filter baru. */
  loader: unknown;
  data?: T;
  /** Waktu muat terakhir yang berhasil. */
  updatedAt?: number;
  /** Galat percobaan terakhir; `data` boleh masih berisi hasil sebelumnya. */
  error?: unknown;
  running: boolean;
  paused: PollPause;
}

export interface PollOptions {
  /** Jeda antara dua request yang selesai dan dimulai. Default `POLL_INTERVAL_MS`. */
  intervalMs?: number;
}

/**
 * Memuat data baca-saja (GET) sekarang dan lagi setiap `intervalMs`.
 *
 * - Request berikutnya baru dijadwalkan setelah yang sebelumnya selesai, jadi tidak menumpuk.
 * - Tidak ada request saat tab tersembunyi; ketika tab kembali, penyegaran yang terlewat dijalankan.
 * - 401/403 menghentikan penyegaran dan membuang data. 429 menunggu Retry-After, dan berhenti
 *   bila header itu tidak ada. Galat lain menyimpan data terakhir dan mencoba lagi nanti.
 */
export function usePolling<T>(
  loader: ((signal: AbortSignal) => Promise<T>) | null,
  options: PollOptions = {},
) {
  const intervalMs = options.intervalMs ?? POLL_INTERVAL_MS;
  const [state, setState] = useState<PollState<T>>({ loader, running: false, paused: null });
  // Bertahan saat loader berganti, jadi mengganti filter tidak melewati Retry-After.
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
        // Tanpa sesi atau izin, data lama tidak boleh tetap di layar.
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
