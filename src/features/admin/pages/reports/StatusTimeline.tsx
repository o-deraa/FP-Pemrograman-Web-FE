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
  if (logs.length === 0) return <p className="text-sm text-slate-600">Belum ada riwayat status.</p>;
  return (
    <>
    <p className="mb-3 text-xs text-slate-600">Catatan riwayat dapat dilihat admin dan pelapor, tetapi tidak tampil ke publik.</p>
    <ol className="space-y-3">
      {logs.map((log) => (
        <li key={log.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
          <p className="font-medium text-slate-900">
            {log.fromStatus
              ? <>{REPORT_LABELS[log.fromStatus]} <span aria-hidden="true">→</span><span className="sr-only">menjadi</span> {REPORT_LABELS[log.toStatus]}</>
              : <>Laporan {REPORT_LABELS[log.toStatus].toLowerCase()}</>}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            <time dateTime={log.createdAt}>{formatDateTime(log.createdAt)}</time>
            {" · "}oleh {log.actorId === reporterId ? "pelapor" : "admin"}
          </p>
          {log.note && (
            <p className="mt-2 wrap-anywhere rounded bg-slate-50 p-2 text-slate-800">
              <span className="font-medium">Catatan:</span> {log.note}
            </p>
          )}
        </li>
      ))}
    </ol>
    </>
  );
}
