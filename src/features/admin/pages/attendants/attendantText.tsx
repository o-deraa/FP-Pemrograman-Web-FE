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

/** Tooltip under the KTA panel: full numbers stay admin-only. */
export const CARD_NUMBER_NOTE = "Nomor lengkap hanya tampil di konsol admin.";

/** Tooltip under the placement panel; the detailed rules live in the dialog. */
export const PLACEMENT_NOTE = "Satu penempatan berjalan per juru parkir.";

export function cardStatusLabel(status: CardStatus | null): string {
  return status ? CARD_STATUS_LABELS[status] : "Belum punya KTA";
}
