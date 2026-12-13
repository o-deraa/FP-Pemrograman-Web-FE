import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import { ROUTES } from "../../constants/routes";
import type { ApiList, LocationStatus, ParkingLocation } from "../../types/api";
import { Pager, Status, useApi } from "./useApi";

const STATUSES: LocationStatus[] = ["RESMI_AKTIF", "NONAKTIF", "MENUNGGU_VERIFIKASI"];
const field = "rounded-lg border border-slate-300 bg-white p-2";

export function LocationsPage() {
  const [text, setText] = useState("");
  const [filter, setFilter] = useState({ search: "", status: "", page: 1 });
  const list = useApi<ApiList<ParkingLocation>>(API_ENDPOINTS.locations, { ...filter, limit: 10 });

  function search(event: FormEvent) {
    event.preventDefault();
    setFilter((f) => ({ ...f, search: text.trim(), page: 1 }));
  }

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">Lokasi Parkir</h1>
      <form onSubmit={search} className="flex flex-wrap gap-2">
        <input aria-label="Cari lokasi" placeholder="Cari lokasi" value={text} onChange={(e) => setText(e.target.value)} className={field} />
        <select aria-label="Status" value={filter.status} onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value, page: 1 }))} className={field}>
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
        </select>
        <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-white">Cari</button>
      </form>
      <Status {...list} />
      {list.data && (
        <>
          {list.data.data.length === 0 && <p>Tidak ada lokasi yang cocok.</p>}
          <ul className="grid gap-3 sm:grid-cols-2">
            {list.data.data.map((l) => (
              <li key={l.id} className="rounded-xl border bg-white p-4">
                <h2 className="font-semibold">{l.name}</h2>
                <p className="text-sm text-slate-600">{l.code} · {l.status.replaceAll("_", " ")}</p>
                {l.addressNote && <p className="text-sm">{l.addressNote}</p>}
                <Link className="text-sm underline" to={`${ROUTES.attendants}?locationId=${l.id}`}>Lihat juru parkir</Link>
              </li>
            ))}
          </ul>
          <Pager page={filter.page} totalPages={list.data.meta.pagination.totalPages} onPage={(page) => setFilter((f) => ({ ...f, page }))} />
        </>
      )}
    </main>
  );
}
