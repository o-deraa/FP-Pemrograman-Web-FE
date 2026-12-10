/**
 * Client-side checks that mirror the backend OpenAPI limits. They only give faster
 * feedback; the backend stays authoritative.
 */
export const LIMITS = {
  categoryName: 120,
} as const;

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
