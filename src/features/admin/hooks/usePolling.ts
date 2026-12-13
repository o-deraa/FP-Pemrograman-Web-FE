/**
 * Hook polling dipindah ke `shared/hooks/usePolling` agar peta publik dan peta admin
 * memakai satu implementasi. Berkas ini meneruskan ekspor lama, jadi seluruh import
 * di modul admin tetap berjalan tanpa diubah.
 */
export { POLL_INTERVAL_MS, usePolling } from "../../shared/hooks/usePolling";
export type { PollOptions, PollPause } from "../../shared/hooks/usePolling";
