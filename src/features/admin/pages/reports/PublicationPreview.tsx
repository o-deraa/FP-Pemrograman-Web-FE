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
    <section aria-labelledby="pratinjau-publik" className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 id="pratinjau-publik" className="text-sm font-semibold text-slate-900">Pratinjau publik</h3>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
          {hasChanges ? "Pratinjau perubahan, belum disimpan" : "Sama dengan data tersimpan"}
        </span>
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800">
        <p className="font-medium text-slate-900">{report.title}</p>
        <p className="mt-0.5 text-xs text-slate-600">{report.publicCode} · dugaan pelanggaran</p>
        <p className="mt-2 whitespace-pre-wrap wrap-anywhere">
          {publicDescription ?? <span className="text-slate-600">Tanpa teks publik. Halaman publik hanya menampilkan judul dan status.</span>}
        </p>
        <p className="mt-2 text-xs text-slate-600">
          Titik lokasi persis: {publishLocation
            ? "ditampilkan di peta publik"
            : "tidak ditampilkan, hanya area/lokasi tanpa koordinat persis"}
        </p>
      </div>
      <p className="mt-2 text-xs text-slate-600">
        Titik persis hanya muncul untuk laporan berstatus TERVERIFIKASI, DITUGASKAN, DITINDAKLANJUTI, atau SELESAI dan setelah persetujuan ini.
        Pratinjau ini tidak memuat uraian asli pelapor, identitas pelapor, maupun foto bukti.
      </p>
    </section>
  );
}
