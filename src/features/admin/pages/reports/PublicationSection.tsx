import type { AdminReportDetail } from "../../../../types/api";
import { buttonClass } from "../../components/ui";
import { formatDateTime } from "../../utils/format";
import { PUBLICATION_LOCKED_TEXT } from "./publicationRules";

interface PublicationSectionProps {
  report: AdminReportDetail;
  disabled: boolean;
  onEdit: () => void;
}

/** Current publication settings, with the edit button only where the status allows it. */
export function PublicationSection({ report, disabled, onEdit }: PublicationSectionProps) {
  const lockedText = PUBLICATION_LOCKED_TEXT[report.status];
  return (
    <section aria-labelledby="laporan-publikasi" className="rounded-card border border-kapur-200 bg-kapur-0 p-4 sm:p-5">
      <h2 id="laporan-publikasi" className="mb-3 text-base font-semibold text-kapur-900">Publikasi</h2>
      <dl className="grid gap-4">
        <div>
          <dt className="text-xs font-medium text-kapur-500">Titik lokasi untuk publik</dt>
          <dd className="mt-0.5 break-words text-sm text-kapur-900">
            {report.publishLocation
              ? <>Disetujui{report.publicLocationApprovedAt && <> sejak <time dateTime={report.publicLocationApprovedAt}>{formatDateTime(report.publicLocationApprovedAt)}</time></>}</>
              : "Belum disetujui"}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-kapur-500">Teks publik</dt>
          <dd className="mt-0.5 wrap-anywhere text-sm text-kapur-900">
            {report.publicDescription ? <span className="whitespace-pre-wrap">{report.publicDescription}</span> : "Belum ada"}
          </dd>
        </div>
      </dl>
      {lockedText ? <p className="mt-3 text-xs text-kapur-500">{lockedText}</p> : (
        <button type="button" className={`${buttonClass.secondary} mt-4`} disabled={disabled} onClick={onEdit}>
          Atur publikasi
        </button>
      )}
    </section>
  );
}
