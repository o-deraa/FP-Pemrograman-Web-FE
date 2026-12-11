import type { ReportStatus } from "../../../../constants/domain";
import type { AdminReportDetail } from "../../../../types/api";

/** Limits from the contract; the backend counts `.length` after trimming. */
export const PUBLIC_TEXT_MAX = 4000;
export const REASON_MAX = 1000;

/** Why publication cannot be changed in a status; `null` means it can. */
export const PUBLICATION_LOCKED_TEXT: Record<ReportStatus, string | null> = {
  DIAJUKAN: "Publikasi dapat diatur setelah laporan terverifikasi.",
  DITINJAU: "Publikasi dapat diatur setelah laporan terverifikasi.",
  TERVERIFIKASI: null,
  DITUGASKAN: null,
  DITINDAKLANJUTI: null,
  SELESAI: null,
  DITOLAK: "Laporan yang ditolak tidak dapat dipublikasikan.",
};

export interface PublicationForm {
  publishLocation: boolean;
  /** Textarea content. Empty means: no public text. */
  text: string;
}

export interface PublicationChanges {
  publishLocation?: boolean;
  /** `null` withdraws the public text. */
  publicDescription?: string | null;
}

/** Same normalisation for the stored text and the typed one, so opening the form is not a change. */
const cleanText = (value: string | null | undefined) => value?.replace(/\r\n/g, "\n").trim() || null;

export function initialPublicationForm(report: AdminReportDetail): PublicationForm {
  return { publishLocation: report.publishLocation, text: cleanText(report.publicDescription) ?? "" };
}

/** Only the fields that differ from the report, which is all that gets sent. */
export function publicationChanges(report: AdminReportDetail, form: PublicationForm): PublicationChanges {
  const text = cleanText(form.text);
  return {
    ...(form.publishLocation !== report.publishLocation ? { publishLocation: form.publishLocation } : {}),
    ...(text !== cleanText(report.publicDescription) ? { publicDescription: text } : {}),
  };
}
