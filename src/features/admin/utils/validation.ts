/**
 * Client-side checks that mirror the backend OpenAPI limits. They only give faster
 * feedback; the backend stays authoritative.
 */
export const LIMITS = {
  categoryName: 120,
  teamName: 120,
  locationName: 120,
  locationCode: 64,
  addressNote: 500,
  /** The backend truncates `search` on GET /parking-locations to this length. */
  locationSearch: 80,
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

export interface ParsedCoordinate {
  value?: number;
  error?: string;
}

const COORDINATE_FORMAT = /^-?([0-9]+)(?:\.([0-9]+))?$/;

/**
 * Latitude/longitude from the raw input string. The decimal places are counted on
 * the text itself: counting after `Number()` would miss digits that floating point
 * has already rounded away (e.g. "1.00000000000000001" becomes 1).
 *
 * @param bound 90 for latitude, 180 for longitude.
 */
export function parseCoordinate(raw: string, label: string, bound: number): ParsedCoordinate {
  const text = raw.trim();
  if (text === "") return { error: `${label} wajib diisi.` };
  const match = COORDINATE_FORMAT.exec(text);
  if (!match) {
    return { error: `${label} harus angka desimal dengan titik sebagai pemisah, contoh -7.2574719.` };
  }
  const [, whole = "", fraction = ""] = match;
  if (fraction.length > 7) {
    return { error: `${label} maksimal 7 angka di belakang titik (sekarang ${fraction.length}).` };
  }
  const wholeValue = Number(whole);
  if (wholeValue > bound || (wholeValue === bound && /[1-9]/.test(fraction))) {
    return { error: `${label} harus antara -${bound} dan ${bound}.` };
  }
  return { value: Number(text) };
}
