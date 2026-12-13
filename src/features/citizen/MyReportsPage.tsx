import { useState } from "react";
import { Link } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import { ROUTES } from "../../constants/routes";
import type { ApiData, ApiList, Category, OwnerReportSummary } from "../../types/api";
import { Icon } from "../admin/components/icons";
import { StatusIcon } from "../admin/pages/reports/statusStyle";
import { formatDate, STATUS_TEXT } from "./reportLabels";
import { Pager, Status, useApi } from "./useApi";

const createButtonClass =
  "inline-flex items-center gap-2 rounded-control bg-marka px-4 py-2.5 text-sm font-semibold text-asphalt shadow-sm transition-colors hover:brightness-95 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt";

export function MyReportsPage() {
  const [filter, setFilter] = useState({ status: "", page: 1 });
  const list = useApi<ApiList<OwnerReportSummary>>(API_ENDPOINTS.reports, { mine: true, ...filter, limit: 10 });
  const categories = useApi<ApiData<Category[]>>(API_ENDPOINTS.categories);

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Laporan Saya</h1>
          <p className="mt-1 text-sm text-ink-muted">Riwayat laporan yang Anda kirim beserta statusnya.</p>
        </div>
        {/*
          The primary action on this page. It used to be a bare underlined link under the
          list, so it read as a footnote instead of the thing to do here.
        */}
        <Link to={ROUTES.createReport} className={createButtonClass}>
          <Icon name="plus" size={18} strokeWidth={2.5} /> Buat laporan baru
        </Link>
      </div>

      <label className="block text-sm font-medium">
        Status
        <select
          className="ml-2 rounded-control border border-rule bg-surface p-2 text-sm"
          value={filter.status}
          onChange={(e) => setFilter({ status: e.target.value, page: 1 })}
        >
          <option value="">Semua</option>
          {Object.entries(STATUS_TEXT).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      </label>

      <Status {...list} />

      {list.data && (
        <>
          {list.data.data.length === 0 && (
            <div className="rounded-card border border-rule bg-surface p-8 text-center">
              <p className="font-medium text-ink">Belum ada laporan.</p>
              <p className="mt-1 text-sm text-ink-muted">
                Laporan yang Anda kirim akan muncul di sini beserta statusnya.
              </p>
              <Link to={ROUTES.createReport} className={`mt-4 ${createButtonClass}`}>
                <Icon name="plus" size={18} strokeWidth={2.5} /> Buat laporan baru
              </Link>
            </div>
          )}

          <ul className="space-y-3">
            {list.data.data.map((r) => {
              const categoryName = categories.data?.data.find((c) => c.id === r.categoryId)?.name;
              return (
                <li key={r.id} className="rounded-card border border-rule bg-surface p-4">
                  {/*
                    Three levels instead of one run-on line: title + status, then the
                    classification (category, code), then the date. Status keeps its own colour
                    and icon from the shared status style, so the list reads the same way as the
                    admin queue.
                  */}
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      to={ROUTES.reportDetail(r.id)}
                      className="text-base font-semibold leading-snug text-ink underline-offset-2 hover:text-road-blue hover:underline focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
                    >
                      {r.title}
                    </Link>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium">
                      <StatusIcon status={r.status} size={16} />
                      <span>{STATUS_TEXT[r.status]}</span>
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                    {categoryName && (
                      <span className="rounded-control border border-rule px-2 py-0.5 text-xs text-ink-muted">
                        {categoryName}
                      </span>
                    )}
                    <span className="font-mono text-xs text-ink-muted">{r.publicCode}</span>
                  </div>

                  <div className="mt-2 flex items-center gap-1.5 border-t border-rule pt-2 text-xs text-ink-muted">
                    <Icon name="clock" size={13} className="shrink-0" />
                    <span>Kejadian {formatDate(r.occurredAt)}</span>
                  </div>
                </li>
              );
            })}
          </ul>

          <Pager
            page={filter.page}
            totalPages={list.data.meta.pagination.totalPages}
            onPage={(page) => setFilter((f) => ({ ...f, page }))}
          />
        </>
      )}
    </main>
  );
}
