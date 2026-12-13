const DATE_TIME = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
});

/** Date and time in WIB, e.g. "12 Nov 2026, 08.00 WIB". Invalid input is shown as given. */
export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? isoString : `${DATE_TIME.format(date)} WIB`;
}

/**
 * WIB calendar day as an inclusive ISO 8601 instant, for the `occurredFrom` /
 * `occurredTo` filters. The same WIB days the table shows, so the filter and the
 * displayed times agree. Input is a `yyyy-mm-dd` value from a date input.
 */
export const wibDayStart = (day: string) => `${day}T00:00:00.000+07:00`;
export const wibDayEnd = (day: string) => `${day}T23:59:59.999+07:00`;

const DAY = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });

/** ISO instant as a WIB calendar date only, e.g. "27 Nov 2026". */
export function formatWibDate(isoString: string): string {
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? isoString : DAY.format(date);
}

/** A `yyyy-mm-dd` calendar day (card validity) shown as a WIB date. Invalid input is shown as given. */
export function formatDay(day: string): string {
  const date = new Date(`${day}T00:00:00+07:00`);
  return Number.isNaN(date.getTime()) ? day : DAY.format(date);
}

/**
 * `datetime-local` value ("2026-12-12T14:30") ↔ ISO 8601 in WIB. The placement form and
 * every timestamp on the page are WIB, so an entered time means the same instant the
 * admin sees after saving.
 */
export const wibInputToIso = (input: string) => `${input}:00+07:00`;

export function isoToWibInput(iso: string): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";
  // Shift to WIB wall-clock time, then keep minutes; UTC methods avoid the local zone.
  const shifted = new Date(time + 7 * 3_600_000);
  return shifted.toISOString().slice(0, 16);
}

/** Today's WIB calendar day, for `min`/`max` on date and datetime inputs. */
export const todayWib = () => isoToWibInput(new Date().toISOString()).slice(0, 10);
