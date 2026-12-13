import type { Pagination as PaginationMeta } from "../../../types/api";
import { buttonClass } from "./ui";

interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  /** Accessible name of the navigation landmark. */
  label: string;
}

/** Previous/next pager driven by `meta.pagination` (server) or `paginateClient` (browser). */
export function Pagination({ pagination, onPageChange, label }: PaginationProps) {
  const { page, limit, total, totalPages } = pagination;
  if (total === 0) return null;
  const from = Math.min((page - 1) * limit + 1, total);
  const to = Math.min(page * limit, total);
  const lastPage = Math.max(totalPages, 1);
  return (
    <nav aria-label={label} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs tabular-nums text-ink-muted">
        Menampilkan <span className="font-medium text-ink">{from}–{to}</span> dari{" "}
        <span className="font-medium text-ink">{total}</span> data · Halaman {page} dari {lastPage}
      </p>
      <div className="flex gap-2">
        <button type="button" className={buttonClass.secondary} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <span aria-hidden="true">←</span> Sebelumnya
        </button>
        <button type="button" className={buttonClass.secondary} disabled={page >= lastPage} onClick={() => onPageChange(page + 1)}>
          Berikutnya <span aria-hidden="true">→</span>
        </button>
      </div>
    </nav>
  );
}
