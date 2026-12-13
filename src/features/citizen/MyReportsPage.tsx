import { useState } from "react";
import { Link } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import { ROUTES } from "../../constants/routes";
import type { ApiData, ApiList, Category, OwnerReportSummary } from "../../types/api";
import { Icon } from "../admin/components/icons";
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
            {list.data.data.map((r) => (
              <li key={r.id} className="rounded-card border border-rule bg-surface p-4">
                <Link className="font-semibold underline underline-offset-2 hover:text-road-blue" to={`/laporan/${r.id}`}>
                  {r.title}
                </Link>
                <p className="text-sm text-ink-muted">
                  {r.publicCode} · {STATUS_TEXT[r.status]} · {categories.data?.data.find((c) => c.id === r.categoryId)?.name}
                </p>
                <p className="text-sm">{formatDate(r.occurredAt)}</p>
              </li>
            ))}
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
