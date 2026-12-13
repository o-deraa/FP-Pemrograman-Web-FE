import type { Point } from "./MapView";

/**
 * Laporan pada satu titik. Leaflet menggambar marker dengan koordinat sama tepat
 * bertumpuk, sehingga hanya yang terakhir bisa diklik; kelompok lebih dari satu
 * ditampilkan sebagai tumpukan.
 */
export interface MarkerGroup<T> {
  /** Koordinat, sekaligus React key kelompok. */
  key: string;
  point: Point;
  markers: T[];
}

/** Desimal yang dipertahankan: dua laporan beberapa sentimeter terpisah tetap satu titik di layar. */
const DECIMALS = 7;

/** Jarak layar dari titik asli ke marker yang dipisahkan, dalam piksel. */
export const SPREAD_RADIUS_PX = 22;

/** Tambahan ruang per marker ketika lingkaran enam mulai sesak. */
const SPREAD_RADIUS_STEP_PX = 6;

function pointKey(point: Point): string {
  return `${point.lat.toFixed(DECIMALS)},${point.lng.toFixed(DECIMALS)}`;
}

/** Mengelompokkan per koordinat, mempertahankan urutan dari server. */
export function groupByPoint<T extends { point: Point }>(items: readonly T[]): MarkerGroup<T>[] {
  const groups = new Map<string, MarkerGroup<T>>();
  for (const item of items) {
    const key = pointKey(item.point);
    const group = groups.get(key);
    if (group) {
      group.markers.push(item);
    } else {
      groups.set(key, { key, point: item.point, markers: [item] });
    }
  }
  return [...groups.values()];
}

/**
 * Satu offset layar per marker dalam satu kelompok, tersebar merata pada lingkaran mulai
 * dari atas. Dalam ruang layar, jadi sebaran tampak sama di setiap zoom dan koordinat
 * yang tersimpan tidak pernah diubah.
 */
export function spreadOffsets(count: number): { dx: number; dy: number }[] {
  if (count <= 1) return [{ dx: 0, dy: 0 }];
  const radius = SPREAD_RADIUS_PX + Math.max(0, count - 6) * SPREAD_RADIUS_STEP_PX;
  return Array.from({ length: count }, (_, index) => {
    const angle = (2 * Math.PI * index) / count - Math.PI / 2;
    return { dx: Math.round(Math.cos(angle) * radius), dy: Math.round(Math.sin(angle) * radius) };
  });
}
