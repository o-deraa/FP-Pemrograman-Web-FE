import type { AdminReportMarker } from "../../api/types";
import { PUBLICATION_LOCKED_TEXT } from "../reports/publicationRules";

/** Names looked up for ids in a marker. A missing name never hides the point. */
export interface MarkerNames {
  categories: ReadonlyMap<string, string>;
  teams: ReadonlyMap<string, string>;
  locations: ReadonlyMap<string, string>;
}

export const categoryText = (marker: AdminReportMarker, names: MarkerNames) =>
  names.categories.get(marker.categoryId) ?? "Nama kategori tidak tersedia";

/** The server names one team even when several are assigned. */
export function teamText(marker: AdminReportMarker, names: MarkerNames): string {
  if (!marker.teamId) return "Tidak ada penugasan aktif";
  return `Salah satu tim: ${names.teams.get(marker.teamId) ?? "nama tidak tersedia"}`;
}

/**
 * The parking location a report links to. A report may link none, and a linked one may be
 * missing from the loaded page of master data; neither hides the point.
 */
export function locationText(marker: AdminReportMarker, names: MarkerNames): string {
  if (!marker.locationId) return "Tidak menautkan lokasi parkir";
  return names.locations.get(marker.locationId) ?? "Nama lokasi tidak tersedia";
}

/** Same rule as the public map: approved, and a status that may be published. */
export function visibilityText(marker: AdminReportMarker): string {
  const published = marker.publishLocation && marker.locationApproved && PUBLICATION_LOCKED_TEXT[marker.status] === null;
  if (!published) return "Titik tidak tampil di peta publik";
  return marker.status === "SELESAI"
    ? "Titik tampil di peta publik bila warga memilih menampilkan yang selesai"
    : "Titik tampil di peta publik";
}
