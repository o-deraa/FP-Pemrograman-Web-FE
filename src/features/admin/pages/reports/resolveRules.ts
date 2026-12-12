/** Limits of POST /reports/{id}/resolve. The backend also checks the file signature. */
export const SUMMARY_MIN = 10;
export const SUMMARY_MAX = 4000;
export const EVIDENCE_MAX_BYTES = 10_485_760;
export const EVIDENCE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Why a chosen file cannot be uploaded; `null` when it passes the local checks. */
export function evidenceFileProblem(file: File): string | null {
  if (!EVIDENCE_TYPES.includes(file.type)) return "Format foto harus JPEG, PNG, atau WebP.";
  if (file.size === 0) return "Berkas foto kosong.";
  if (file.size > EVIDENCE_MAX_BYTES) return "Ukuran foto melebihi 10 MiB (10.485.760 byte).";
  return null;
}
