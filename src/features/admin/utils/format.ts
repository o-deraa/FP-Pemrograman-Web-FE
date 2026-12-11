const DATE_TIME = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
});

/** Date and time in WIB, e.g. "12 Nov 2026, 08.00 WIB". Invalid input is shown as given. */
export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? isoString : `${DATE_TIME.format(date)} WIB`;
}
