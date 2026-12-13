import { describe, expect, it } from "vitest";
import { isStale, mergePublicMarkers, nextPageNumber } from "./publicMapLoader";
import type { PublicMapMarker } from "./publicMapQuery";

const row = (id: string): PublicMapMarker => ({
  id,
  publicCode: `LP-${id}`,
  title: `Laporan ${id}`,
  status: "TERVERIFIKASI",
  categoryId: "cat",
  occurredAt: "2026-02-12T07:12:00.000Z",
  location: { latitude: -7.2575, longitude: 112.7521 },
});

describe("mergePublicMarkers", () => {
  it("menggabungkan halaman pertama dengan halaman tambahan sesuai urutan", () => {
    const merged = mergePublicMarkers([row("a"), row("b")], [[row("c")], [row("d")]]);
    expect(merged.map((m) => m.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("membuang baris yang sama dari halaman berbeda, bukan menampilkannya dua kali", () => {
    // Laporan baru masuk sehingga offset bergeser: "c" muncul di halaman 1 dan halaman 2.
    const merged = mergePublicMarkers([row("a"), row("c")], [[row("c"), row("d")]]);
    expect(merged.map((m) => m.id)).toEqual(["a", "c", "d"]);
  });

  it("tidak mengubah apa pun ketika belum ada halaman tambahan", () => {
    const merged = mergePublicMarkers([row("a")], []);
    expect(merged.map((m) => m.id)).toEqual(["a"]);
  });

  it("tetap benar untuk daftar kosong", () => {
    expect(mergePublicMarkers([], [])).toEqual([]);
  });
});

describe("nextPageNumber", () => {
  it("halaman pertama selalu dipegang penyegaran otomatis, jadi muat lebih banyak mulai dari 2", () => {
    expect(nextPageNumber(0)).toBe(2);
    expect(nextPageNumber(1)).toBe(3);
    expect(nextPageNumber(4)).toBe(6);
  });
});

describe("isStale", () => {
  it("menandai jawaban lama sebagai basi setelah filter berganti", () => {
    expect(isStale("TERVERIFIKASI||", "TERVERIFIKASI|cat-1|")).toBe(true);
    expect(isStale("TERVERIFIKASI||", "TERVERIFIKASI||")).toBe(false);
  });
});
