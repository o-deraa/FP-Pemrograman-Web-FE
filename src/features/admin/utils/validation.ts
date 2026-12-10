/**
 * Client-side checks that mirror the backend OpenAPI limits. They only give faster
 * feedback; the backend stays authoritative.
 */
export const LIMITS = {
  categoryName: 120,
  teamName: 120,
} as const;

/** Upper bound of a 32-bit signed integer, the backend limit for team capacity. */
export const INT32_MAX = 2_147_483_647;

/** Length in Unicode code points, matching JSON Schema `maxLength`. */
export function charLength(value: string): number {
  return [...value].length;
}

/** Required text, checked after trimming like the backend does. */
export function validateRequiredText(value: string, label: string, max: number): string | undefined {
  const trimmed = value.trim();
  if (trimmed === "") return `${label} wajib diisi.`;
  if (charLength(trimmed) > max) return `${label} maksimal ${max} karakter (sekarang ${charLength(trimmed)}).`;
  return undefined;
}

export interface ParsedInteger {
  value?: number;
  error?: string;
}

/**
 * Team capacity from the raw input string. Checked as text first (digits only,
 * at most 10 significant digits) so values like "1e3", "2.0", "+5", or numbers
 * past int32 are rejected before `Number()` can round or reinterpret them.
 *
 * @param minActive current number of AKTIF assignments, when the backend sent it.
 */
export function parseCapacity(raw: string, minActive?: number): ParsedInteger {
  const text = raw.trim();
  if (text === "") return { error: "Kapasitas wajib diisi." };
  if (!/^[0-9]+$/.test(text)) {
    return { error: "Kapasitas harus bilangan bulat (hanya angka 0–9, tanpa titik, koma, atau tanda)." };
  }
  const digits = text.replace(/^0+(?=[0-9])/, "");
  if (digits.length > 10 || Number(digits) > INT32_MAX) {
    return { error: `Kapasitas maksimal ${INT32_MAX.toLocaleString("id-ID")}.` };
  }
  const value = Number(digits);
  if (value < 1) return { error: "Kapasitas minimal 1." };
  if (minActive !== undefined && value < minActive) {
    return { error: `Kapasitas tidak boleh di bawah jumlah penugasan aktif saat ini (${minActive}).` };
  }
  return { value };
}
