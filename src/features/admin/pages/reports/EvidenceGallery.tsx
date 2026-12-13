import { useState } from "react";
import type { ReportEvidence } from "../../../../types/api";
import { buttonClass } from "../../components/ui";
import { formatDateTime } from "../../utils/format";

const KIND_LABELS: Record<ReportEvidence["kind"], string> = {
  LAPORAN: "Bukti dari pelapor",
  TINDAK_LANJUT: "Bukti tindak lanjut",
};

interface EvidenceGalleryProps {
  evidence: readonly ReportEvidence[];
  /** Fetches the report again, which returns fresh signed URLs. */
  onReload: () => void;
  reloading: boolean;
}

/**
 * Private evidence photos. URLs are short-lived signed links from the server: they
 * are shown as given, never stored, and never built from anything else. When one
 * fails to load (usually expired), the admin can fetch the report again.
 */
export function EvidenceGallery({ evidence, onReload, reloading }: EvidenceGalleryProps) {
  // Keyed by URL, so a reload that returns new URLs clears the failures by itself.
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  if (evidence.length === 0) return <p className="text-sm text-ink-muted">Tidak ada bukti foto.</p>;
  const anyFailed = evidence.some((item) => item.url && failed.has(item.url));

  return (
    <div>
      <p className="mb-4 text-xs text-ink-muted">
        Foto privat, hanya untuk peninjauan admin. Tautan bersifat sementara.
      </p>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {evidence.map((item, index) => {
          const label = `${KIND_LABELS[item.kind]} ${index + 1} dari ${evidence.length}`;
          const broken = item.url !== undefined && failed.has(item.url);
          return (
            <li key={item.id} className="overflow-hidden rounded-card border border-rule bg-surface">
              {item.url && !broken ? (
                <img
                  src={item.url}
                  alt={label}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="aspect-video w-full bg-road-white object-contain"
                  onError={() => setFailed((prev) => new Set(prev).add(item.url!))}
                />
              ) : (
                <div
                  role="img"
                  aria-label={`${label}: foto tidak dapat ditampilkan`}
                  className="flex aspect-video items-center justify-center bg-road-white p-4 text-center text-sm text-ink-muted"
                >
                  {broken ? "Foto gagal dimuat. Tautannya mungkin sudah kedaluwarsa." : "Tautan foto tidak tersedia untuk akun ini."}
                </div>
              )}
              <p className="border-t border-rule px-4 py-2 text-xs text-ink-muted">
                {KIND_LABELS[item.kind]} · <time dateTime={item.createdAt}>{formatDateTime(item.createdAt)}</time>
              </p>
            </li>
          );
        })}
      </ul>
      {anyFailed && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-control border border-marka bg-marka-tint p-3 text-sm text-accent-ink-text">
          <span>Sebagian foto gagal dimuat. Muat ulang untuk meminta tautan baru.</span>
          <button type="button" className={buttonClass.secondary} onClick={onReload} disabled={reloading}>
            {reloading ? "Memuat ulang…" : "Muat ulang bukti"}
          </button>
        </div>
      )}
    </div>
  );
}
