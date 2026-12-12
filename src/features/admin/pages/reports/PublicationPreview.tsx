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
    <section aria-labelledby="pratinjau-publik" className="rounded-control border border-dashed border-kapur-300 bg-kapur-25 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 id="pratinjau-publik" className="text-sm font-semibold text-kapur-900">Pratinjau publik</h3>
        <span className="rounded-full bg-st-ditinjau-bg px-2 py-0.5 text-xs font-semibold text-st-ditinjau-fg">
          {hasChanges ? "Pratinjau perubahan, belum disimpan" : "Sama dengan data tersimpan"}
        </span>
      </div>
      <div className="rounded-control border border-kapur-200 bg-kapur-0 p-3 text-sm text-kapur-900">
        <p className="font-medium text-kapur-900">{report.title}</p>
        <p className="mt-0.5 text-xs text-kapur-500">{report.publicCode} · dugaan pelanggaran</p>
        <p className="mt-2 whitespace-pre-wrap wrap-anywhere">
          {publicDescription ?? <span className="text-kapur-500">Tanpa teks publik. Halaman publik hanya menampilkan judul dan status.</span>}
        </p>
        <p className="mt-2 text-xs text-kapur-500">
          Titik lokasi persis: {publishLocation
            ? "ditampilkan di peta publik"
            : "tidak ditampilkan, hanya area/lokasi tanpa koordinat persis"}
        </p>
      </div>
      <p className="mt-2 text-xs text-kapur-500">
        Titik persis hanya muncul untuk laporan berstatus TERVERIFIKASI, DITUGASKAN, DITINDAKLANJUTI, atau SELESAI dan setelah persetujuan ini.
        Pratinjau ini tidak memuat uraian asli pelapor, identitas pelapor, maupun foto bukti.
      </p>
    </section>
  );
}
