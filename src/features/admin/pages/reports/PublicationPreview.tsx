import type { AdminReportDetail } from "../../../../types/api";

/**
 * What the citizen side will show after saving, built only from public fields: the
 * report code, the moderated public text, and whether the exact point is published.
 * Never the raw description, the reporter, evidence, or storage keys.
 */
export function PublicationPreview({ report, publishLocation, publicDescription, hasChanges }: {
  report: AdminReportDetail;
  /** The value the form would save, not the stored one. */
  publishLocation: boolean;
  publicDescription: string | null;
  hasChanges: boolean;
}) {
  return (
    <section aria-labelledby="pratinjau-publik" className="rounded-card border border-dashed border-rule-strong bg-road-white/60 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 id="pratinjau-publik" className="text-sm font-semibold text-ink">Pratinjau publik</h3>
        <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-muted ring-1 ring-inset ring-rule">
          {hasChanges ? "Belum disimpan" : "Sama dengan tersimpan"}
        </span>
      </div>
      <div className="rounded-control border border-rule bg-surface p-4 text-sm text-ink">
        <p className="font-medium text-ink">{report.title}</p>
        <p className="mt-0.5 font-mono text-[11px] text-ink-muted">{report.publicCode} · dugaan pelanggaran</p>
        <p className="mt-2 whitespace-pre-wrap wrap-anywhere">
          {publicDescription ?? <span className="text-ink-muted">Tanpa teks publik. Halaman publik hanya menampilkan judul dan status.</span>}
        </p>
        <p className="mt-3 text-xs text-ink-muted">
          Titik lokasi persis: {publishLocation
            ? "ditampilkan di peta publik"
            : "tidak ditampilkan, hanya area tanpa koordinat persis"}
        </p>
      </div>
      <p className="mt-3 text-xs text-ink-muted">
        Titik persis hanya muncul untuk laporan terverifikasi atau sesudahnya, setelah persetujuan ini.
      </p>
    </section>
  );
}
