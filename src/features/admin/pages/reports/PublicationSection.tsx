import type { AdminReportDetail } from "../../../../types/api";
import { Icon } from "../../components/icons";
import { buttonClass } from "../../components/ui";
import { formatDateTime } from "../../utils/format";
import { PUBLICATION_LOCKED_TEXT } from "./publicationRules";

interface PublicationSectionProps {
  report: AdminReportDetail;
  disabled: boolean;
  onEdit: () => void;
}

const PANEL = "rounded-control border border-kapur-200 bg-kapur-0 p-3";
const LABEL = "text-xs font-semibold uppercase tracking-wide text-kapur-500";

/**
 * Three labelled panels following spec 4.3.4: what stays private, what is proposed for the
 * public, and what is live right now. The API stores one public description, so the proposal
 * and the live version show the same field; the live panel states the approval facts.
 */
export function PublicationSection({ report, disabled, onEdit }: PublicationSectionProps) {
  const lockedText = PUBLICATION_LOCKED_TEXT[report.status];
  const live = report.publishLocation && report.publicDescription;

  return (
    <section aria-labelledby="laporan-publikasi" className="rounded-card border border-kapur-200 bg-kapur-0 p-4 sm:p-5">
      <h2 id="laporan-publikasi" className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-kapur-900">
        <Icon name="globe" size={16} />
        Publikasi
      </h2>

      <div className="grid gap-3">
        <div className={`${PANEL} bg-kapur-25`}>
          <p className={`${LABEL} flex items-center gap-1.5`}>
            <Icon name="lock" size={12} />
            Data privat, hanya admin
          </p>
          <p className="mt-2 max-h-24 overflow-hidden whitespace-pre-wrap wrap-anywhere text-sm text-kapur-900">{report.description}</p>
          <p className="mt-2 text-xs text-kapur-500">
            Koordinat presisi {report.latitude.toFixed(6)}, {report.longitude.toFixed(6)} · tidak pernah dipublikasikan.
          </p>
        </div>

        <div className={PANEL}>
          <p className={LABEL}>Usulan publik</p>
          <p className="mt-2 wrap-anywhere text-sm text-kapur-900">
            {report.publicDescription ? <span className="whitespace-pre-wrap">{report.publicDescription}</span> : "Belum ada teks publik."}
          </p>
          <p className="mt-1 text-xs text-kapur-500">
            {report.publishLocation ? "Titik lokasi parkir ikut ditampilkan." : "Lokasi disembunyikan dari publik."}
          </p>
        </div>

        <div className={PANEL}>
          <p className={LABEL}>Tayang sekarang</p>
          <p className="mt-2 text-sm text-kapur-900">
            {live ? (
              <>
                Tayang
                {report.publicLocationApprovedAt && (
                  <> sejak <time dateTime={report.publicLocationApprovedAt}>{formatDateTime(report.publicLocationApprovedAt)}</time></>
                )}
              </>
            ) : "Belum ada yang ditayangkan."}
          </p>
        </div>
      </div>

      {lockedText ? (
        <p className="mt-3 text-xs text-kapur-500">{lockedText}</p>
      ) : (
        <button type="button" className={`${buttonClass.secondary} mt-4`} disabled={disabled} onClick={onEdit}>
          Atur publikasi
        </button>
      )}
    </section>
  );
}
