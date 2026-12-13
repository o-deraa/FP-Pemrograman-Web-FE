import { useCallback, useId, useState } from "react";
import type { ReportStatus } from "../../../../constants/domain";
import type { AdminReportDetail, AdminReportSummary, Id, PublicReportSummary } from "../../../../types/api";
/** The queue search returns admin rows; only the public fields are read here. */
/** The queue search returns admin rows; only the public fields are read here. */
type CandidateSummary = PublicReportSummary | AdminReportSummary;
import type { AdminGateway } from "../../api/gateway";
import { ApiErrorState, LoadingState } from "../../components/states";
import { buttonClass, focusRing } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { formatDateTime } from "../../utils/format";
import { ReportStatusBadge } from "./reportText";

/** Statuses a canonical report may have (OpenAPI, POST /reports/{id}/decision). */
export const CANONICAL_STATUSES: readonly ReportStatus[] = ["TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI", "SELESAI"];
const SEARCH_LIMIT = 10;

/**
 * Why a report cannot be the canonical one, or `null` when the contract allows it:
 * not the report itself, an eligible status, and not a duplicate of another report.
 */
export function canonicalProblem(candidate: CandidateSummary, reportId: Id, rejectedIds: ReadonlySet<Id>): string | null {
  if (candidate.id === reportId) return "Laporan ini sendiri";
  if (rejectedIds.has(candidate.id)) return "Ditolak server sebagai laporan kanonis";
  if (!CANONICAL_STATUSES.includes(candidate.status)) return "Status belum terverifikasi";
  if (candidate.duplicateOfReportId) return "Sudah ditandai duplikat laporan lain";
  return null;
}

interface DuplicatePickerProps {
  report: AdminReportDetail;
  gateway: AdminGateway;
  selected: CandidateSummary | null;
  onSelect: (candidate: CandidateSummary) => void;
  /** Ids the server refused with INVALID_CANONICAL_REPORT during this dialog. */
  rejectedIds: ReadonlySet<Id>;
  disabled: boolean;
  error?: string;
}

/**
 * Chooses the canonical report for a DUPLIKAT rejection. Server candidates come
 * first; a search by report code is the fallback. Both are suggestions: the admin
 * decides, and the server checks the choice again.
 */
export function DuplicatePicker({ report, gateway, selected, onSelect, rejectedIds, disabled, error }: DuplicatePickerProps) {
  const groupName = useId();
  const errorId = useId();
  const candidates = useAsyncData(useCallback(
    (signal: AbortSignal) => gateway.reports.duplicateCandidates(report.id, { signal }), [gateway, report.id],
  ));
  const [draft, setDraft] = useState("");
  const [searchTerm, setSearchTerm] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const search = useAsyncData(useCallback(
    (signal: AbortSignal) => (searchTerm === null ? Promise.resolve(null) : gateway.reports.list(
      { search: searchTerm, status: [...CANONICAL_STATUSES], page: 1, limit: SEARCH_LIMIT }, { signal },
    )),
    [gateway, searchTerm],
  ));

  // Called from the button and from Enter in the field; never submits the dialog form.
  function submitSearch(event: { preventDefault(): void; stopPropagation(): void }) {
    event.preventDefault();
    event.stopPropagation();
    const term = draft.trim();
    if (term === "") {
      setSearchError("Isi kode atau judul laporan.");
      return;
    }
    setSearchError(null);
    setSearchTerm(term);
  }

  const option = (candidate: CandidateSummary) => {
    const problem = canonicalProblem(candidate, report.id, rejectedIds);
    const sameCategory = candidate.categoryId === report.categoryId;
    const inputId = `${groupName}-${candidate.id}`;
    return (
      <li key={candidate.id} className={`rounded-control border p-3 ${selected?.id === candidate.id ? "border-laut-600 bg-laut-50" : "border-kapur-200 bg-kapur-0"}`}>
        <div className="flex items-start gap-3">
          <input
            id={inputId}
            type="radio"
            name={groupName}
            className={`mt-1 h-4 w-4 shrink-0 accent-laut-600 ${focusRing}`}
            checked={selected?.id === candidate.id}
            disabled={disabled || problem !== null}
            onChange={() => onSelect(candidate)}
          />
          <label htmlFor={inputId} className="min-w-0 flex-1 text-sm">
            <span className="block wrap-anywhere font-medium text-kapur-900">{candidate.title}</span>
            <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-kapur-500">
              <span>{candidate.publicCode}</span>
              <ReportStatusBadge status={candidate.status} />
              <span>Kejadian {formatDateTime(candidate.occurredAt)}</span>
            </span>
            {sameCategory && <span className="mt-1 block text-xs text-kapur-700">Kecocokan: kategori sama</span>}
            {problem && <span className="mt-1 block text-xs font-medium text-st-invalid-fg">Tidak dapat dipilih: {problem}</span>}
          </label>
        </div>
      </li>
    );
  };

  const searchItems = search.data?.data ?? [];

  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="space-y-3">
      <legend className="text-sm font-medium text-kapur-900">
        Laporan kanonis <span className="text-st-invalid-fg" aria-hidden="true">*</span>
      </legend>
      <p className="text-xs text-kapur-500">
        Laporan kanonis adalah laporan pertama yang sudah diverifikasi untuk kejadian yang sama (status Terverifikasi,
        Ditugaskan, Ditindaklanjuti, atau Selesai, dan bukan duplikat). Kandidat di bawah hanya saran dari server; periksa
        bahwa kejadiannya memang sama. Kejadian baru di lokasi yang sama bukan duplikat.
      </p>
      {error && <p id={errorId} className="text-sm font-medium text-st-invalid-fg">{error}</p>}

      <section aria-label="Kandidat dari server">
        <h3 className="mb-2 text-sm font-semibold text-kapur-900">Kandidat dari server</h3>
        {candidates.status === "loading" && <LoadingState label="Memuat kandidat duplikat…" headingLevel={3} />}
        {candidates.status === "error" && <ApiErrorState error={candidates.error} onRetry={candidates.reload} headingLevel={3} />}
        {candidates.status === "success" && candidates.data && (
          candidates.data.data.length === 0 ? (
            <p className="rounded-control border border-dashed border-kapur-300 bg-kapur-25 p-3 text-sm text-kapur-700">
              Server tidak menemukan kandidat laporan kanonis untuk laporan ini. Jika Anda yakin ini duplikat,
              cari laporan kanonisnya dengan kode di bawah. Jika tidak ada, gunakan alasan penolakan lain.
            </p>
          ) : <ul className="space-y-2">{candidates.data.data.map(option)}</ul>
        )}
      </section>

      <section aria-label="Cari laporan kanonis">
        <h3 className="mb-2 text-sm font-semibold text-kapur-900">Cari berdasarkan kode</h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor={`${groupName}-search`}>Kode atau judul laporan kanonis</label>
          <input
            id={`${groupName}-search`}
            type="search"
            value={draft}
            disabled={disabled}
            placeholder="Misalnya JP-SIM-0004"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submitSearch(event);
            }}
            className={`block w-full rounded-control border border-kapur-300 bg-kapur-0 px-3 py-2 text-sm ${focusRing}`}
          />
          <button type="button" className={buttonClass.secondary} disabled={disabled} onClick={submitSearch}>Cari</button>
        </div>
        <p className="mt-1 text-xs text-kapur-500">Hanya laporan berstatus Terverifikasi, Ditugaskan, Ditindaklanjuti, atau Selesai yang dicari.</p>
        {searchError && <p className="mt-1 text-sm font-medium text-st-invalid-fg">{searchError}</p>}
        {searchTerm !== null && (
          <div className="mt-2">
            {/* While a new search runs, the old results are hidden: they belong to the previous term. */}
            {(search.status === "loading" || search.refreshing) && <LoadingState label="Mencari laporan…" headingLevel={3} />}
            {search.status === "error" && <ApiErrorState error={search.error} onRetry={search.reload} headingLevel={3} />}
            {search.status === "success" && !search.refreshing && (
              searchItems.length === 0
                ? <p className="text-sm text-kapur-700">Tidak ada laporan berstatus terverifikasi atau sesudahnya yang cocok dengan "{searchTerm}".</p>
                : (
                  <>
                    <ul className="space-y-2">{searchItems.map(option)}</ul>
                    {(search.data?.meta.pagination.total ?? 0) > SEARCH_LIMIT && (
                      <p className="mt-1 text-xs text-kapur-500">Menampilkan {SEARCH_LIMIT} hasil pertama. Perjelas kode laporan.</p>
                    )}
                  </>
                )
            )}
          </div>
        )}
      </section>
    </fieldset>
  );
}
