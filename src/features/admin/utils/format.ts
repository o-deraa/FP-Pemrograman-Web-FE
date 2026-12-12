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
