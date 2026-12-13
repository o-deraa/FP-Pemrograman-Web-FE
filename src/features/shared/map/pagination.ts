import { PUBLIC_MAP_PAGE_SIZE } from "./publicMapQuery";

/** Sisa laporan yang belum dimuat. */
export function remainingCount(total: number, loaded: number): number {
  return Math.max(0, total - loaded);
}

/** Berapa laporan berikutnya yang bisa dimuat, dibatasi satu halaman server. */
export function loadMoreCount(total: number, loaded: number, pageSize = PUBLIC_MAP_PAGE_SIZE): number {
  return Math.min(pageSize, remainingCount(total, loaded));
}

/** Semua laporan sudah terlihat, tidak ada yang disembunyikan diam-diam. */
export function isComplete(total: number, loaded: number): boolean {
  return remainingCount(total, loaded) === 0;
}
