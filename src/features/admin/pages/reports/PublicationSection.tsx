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

const PANEL = "rounded-control border border-rule bg-surface p-4";
const LABEL = "text-[11px] font-semibold uppercase tracking-wider text-ink-muted";

/**
 * Three labelled panels following spec 4.3.4: what stays private, what is proposed for the
 * public, and what is live right now. The API stores one public description, so the proposal
 * and the live version show the same field; the live panel states the approval facts.
 */
export function PublicationSection({ report, disabled, onEdit }: PublicationSectionProps) {
  const lockedText = PUBLICATION_LOCKED_TEXT[report.status];
  const live = report.publishLocation && report.publicDescription;

  return (
    <section aria-labelledby="laporan-publikasi" className="rounded-card border border-rule bg-surface shadow-card">
      <div className="flex items-center justify-between gap-4 border-b border-rule px-6 py-4">
        <h2 id="laporan-publikasi" className="flex items-center gap-2 text-base font-semibold text-ink">
          <Icon name="globe" size={16} />
          Publikasi
        </h2>
        {!lockedText && (
          <button type="button" className={buttonClass.secondary} disabled={disabled} onClick={onEdit}>
            Atur publikasi
          </button>
        )}
      </div>

      <div className="grid gap-4 p-6 lg:grid-cols-3">
        <div className={`${PANEL} bg-road-white`}>
          <p className={`${LABEL} flex items-center gap-1.5`}>
            <Icon name="lock" size={12} />
            Data privat (hanya admin)
          </p>
          <p className="mt-2 max-h-24 overflow-hidden whitespace-pre-wrap wrap-anywhere text-sm text-ink">{report.description}</p>
          <p className="mt-2 text-xs text-ink-muted">
            Koordinat presisi · hanya admin, {report.latitude.toFixed(6)}, {report.longitude.toFixed(6)}
          </p>
        </div>

        <div className={PANEL}>
          <p className={LABEL}>Usulan publik</p>
          <p className="mt-2 wrap-anywhere text-sm text-ink">
            {report.publicDescription ? <span className="whitespace-pre-wrap">{report.publicDescription}</span> : "Belum ada teks publik."}
          </p>
          <p className="mt-2 text-xs text-ink-muted">
            {report.publishLocation ? "Titik lokasi parkir ikut ditampilkan." : "Lokasi disembunyikan dari publik."}
          </p>
        </div>

        <div className={PANEL}>
          <p className={LABEL}>Tayang sekarang</p>
          <p className="mt-2 text-sm text-ink">
            {live ? (
              <>
                <span className="inline-flex items-center gap-1.5 text-mangrove">
                  <Icon name="globe" size={13} />
                  Tayang
                </span>
                {report.publicLocationApprovedAt && (
                  <span className="text-ink-muted">
                    {" "}sejak <time dateTime={report.publicLocationApprovedAt}>{formatDateTime(report.publicLocationApprovedAt)}</time>
                  </span>
                )}
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-ink-muted">
                <Icon name="minusCircle" size={13} />
                Belum diterbitkan
              </span>
            )}
          </p>
        </div>
      </div>

      {lockedText && (
        <p className="border-t border-rule px-6 py-3 text-xs text-ink-muted">{lockedText}</p>
      )}
    </section>
  );
}
