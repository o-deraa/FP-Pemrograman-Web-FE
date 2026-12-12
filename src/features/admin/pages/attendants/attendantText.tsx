import type { CardStatus } from "../../../../types/api";

/** Card states from the contract, with a sentence each so the meaning is not guessed. */
export const CARD_STATUSES: readonly CardStatus[] = ["AKTIF", "DIBEKUKAN", "DICABUT"];

export const CARD_STATUS_LABELS: Record<CardStatus, string> = {
  AKTIF: "Aktif",
  DIBEKUKAN: "Dibekukan",
  DICABUT: "Dicabut",
};

export const CARD_STATUS_TEXT: Record<CardStatus, string> = {
  AKTIF: "KTA berlaku pada rentang tanggalnya.",
  DIBEKUKAN: "KTA sementara tidak berlaku sampai diaktifkan lagi.",
  DICABUT: "KTA tidak berlaku permanen; riwayat tetap disimpan.",
};

/** Shown wherever attendant data appears, because all of it is fictional. */
export const ATTENDANT_DISCLAIMER =
  "Semua data juru parkir, KTA, dan penempatan di sini bersifat SIMULASI. Data tidak ditemukan bukan berarti jukir ilegal.";

export const PLACEMENT_RULES_TEXT =
  "Penempatan baru selalu dibuat terbuka (tanpa tanggal akhir). Server menolak penempatan bila jukir nonaktif, lokasi tidak berstatus RESMI AKTIF, tidak ada KTA aktif pada tanggal mulai, atau rentangnya bertumpang tindih.";

export function cardStatusLabel(status: CardStatus | null): string {
  return status ? CARD_STATUS_LABELS[status] : "Belum punya KTA";
}
