import { useState } from "react";
import { Link } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import { ROUTES } from "../../constants/routes";
import type { ApiData, ApiList, Category, OwnerReportSummary } from "../../types/api";
import { formatDate, STATUS_TEXT } from "./reportLabels";
import { Pager, Status, useApi } from "./useApi";

export function MyReportsPage() {
  const [filter, setFilter] = useState({ status: "", page: 1 });
  const list = useApi<ApiList<OwnerReportSummary>>(API_ENDPOINTS.reports, { mine: true, ...filter, limit: 10 });
  const categories = useApi<ApiData<Category[]>>(API_ENDPOINTS.categories);

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">Laporan Saya</h1>
      <label className="block">Status
        <select className="ml-2 rounded-lg border bg-white p-2" value={filter.status} onChange={(e) => setFilter({ status: e.target.value, page: 1 })}>
          <option value="">Semua</option>
          {Object.entries(STATUS_TEXT).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      </label>
      <Status {...list} />
      {list.data && (
        <>
          {list.data.data.length === 0 && <p>Belum ada laporan.</p>}
          <ul className="space-y-3">
            {list.data.data.map((r) => (
              <li key={r.id} className="rounded-xl border bg-white p-4">
                <Link className="font-semibold underline" to={`/laporan/${r.id}`}>{r.title}</Link>
                <p className="text-sm text-slate-600">{r.publicCode} · {STATUS_TEXT[r.status]} · {categories.data?.data.find((c) => c.id === r.categoryId)?.name}</p>
                <p className="text-sm">{formatDate(r.occurredAt)}</p>
              </li>
            ))}
          </ul>
          <Pager page={filter.page} totalPages={list.data.meta.pagination.totalPages} onPage={(page) => setFilter((f) => ({ ...f, page }))} />
        </>
      )}
      <Link className="underline" to={ROUTES.createReport}>Buat laporan baru</Link>
    </main>
  );
}
