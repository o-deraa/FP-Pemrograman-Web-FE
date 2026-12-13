import { REPORT_LABELS } from "../../../../constants/domain";
import type { Id, PrivateStatusLog } from "../../../../types/api";
import { formatDateTime } from "../../utils/format";

interface StatusTimelineProps {
  logs: readonly PrivateStatusLog[];
  /** Used to tell the reporter's own entries from admin entries; logs carry no names. */
  reporterId: Id;
}

/** Status history in the order the server sends it (oldest first). */
export function StatusTimeline({ logs, reporterId }: StatusTimelineProps) {
  if (logs.length === 0) return <p className="text-sm text-ink-muted">Belum ada riwayat status.</p>;
  return (
    <>
      <p className="mb-4 text-xs text-ink-muted">Riwayat terlihat oleh admin dan pelapor, tidak tampil ke publik.</p>
      <ol className="space-y-0">
        {logs.map((log) => (
          <li key={log.id} className="relative flex gap-4 pb-5 last:pb-0">
            <span aria-hidden="true" className="relative flex w-4 shrink-0 justify-center">
              <span className="absolute inset-y-0 w-px bg-rule" />
              <span className="relative mt-1.5 h-2 w-2 rounded-full bg-concrete ring-4 ring-white" />
            </span>
            <div className="min-w-0 flex-1 -mt-0.5">
              <p className="text-sm font-medium text-ink">
                {log.fromStatus
                  ? <>{REPORT_LABELS[log.fromStatus]} <span aria-hidden="true">→</span><span className="sr-only">menjadi</span> {REPORT_LABELS[log.toStatus]}</>
                  : <>Laporan {REPORT_LABELS[log.toStatus].toLowerCase()}</>}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                <time dateTime={log.createdAt}>{formatDateTime(log.createdAt)}</time>
                {" · "}oleh {log.actorId === reporterId ? "pelapor" : "admin"}
              </p>
              {log.note && (
                <p className="mt-2 wrap-anywhere rounded-control bg-road-white px-3 py-2 text-sm text-ink">
                  <span className="font-medium text-ink">Catatan:</span> {log.note}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
