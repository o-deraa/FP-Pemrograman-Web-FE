import type { PublicMapMarker } from "./publicMapQuery";

/**
 * Menggabungkan halaman pertama (yang selalu disegarkan) dengan halaman tambahan yang
 * sudah dimuat. Duplikat dibuang menurut `id` dan urutan pertama dipertahankan, sehingga
 * pergeseran offset setelah laporan baru masuk tidak membuat baris tampil dua kali.
 */
export function mergePublicMarkers(
  first: readonly PublicMapMarker[],
  extraPages: readonly (readonly PublicMapMarker[])[],
): PublicMapMarker[] {
  const seen = new Set<string>();
  const merged: PublicMapMarker[] = [];
  for (const row of [first, ...extraPages].flat()) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    merged.push(row);
  }
  return merged;
}

/**
 * Nomor halaman berikutnya. Halaman 1 selalu dipegang penyegaran otomatis, jadi halaman
 * tambahan mulai dari 2 dan bertambah sesuai jumlah yang sudah dimuat.
 */
export function nextPageNumber(extraPageCount: number): number {
  return extraPageCount + 2;
}

/**
 * Jawaban yang datang setelah filter berganti tidak boleh masuk ke daftar filter baru.
 * Kunci diambil saat request dimulai, lalu dibandingkan dengan kunci saat ini.
 */
export function isStale(requestKey: string, currentKey: string): boolean {
  return requestKey !== currentKey;
}
