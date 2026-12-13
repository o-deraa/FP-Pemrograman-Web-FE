import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import { ROUTES } from "../../constants/routes";
import type { ApiList, Attendant, ParkingLocation } from "../../types/api";
import { Pager, Status, useApi } from "./useApi";

const field = "rounded-lg border border-slate-300 bg-white p-2";

export function AttendantsPage() {
  const [params, setParams] = useSearchParams();
  const code = params.get("code") ?? "";
  const name = params.get("name") ?? "";
  const locationId = params.get("locationId") ?? "";
  const page = Math.max(Number(params.get("page")) || 1, 1);
  const list = useApi<ApiList<Attendant>>(API_ENDPOINTS.attendants, { code, name, locationId, page, limit: 10 });
  const locations = useApi<ApiList<ParkingLocation>>(API_ENDPOINTS.locations, { limit: 100 });

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => {
      if (String(value).trim()) next.set(key, String(value).trim());
    });
    setParams(next);
  }

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">Juru Parkir</h1>
      <form key={`${params}|${locations.loading}`} onSubmit={search} className="flex flex-wrap gap-2">
        <input name="code" aria-label="Kode juru parkir" placeholder="Kode" defaultValue={code} className={field} />
        <input name="name" aria-label="Nama juru parkir" placeholder="Nama" defaultValue={name} className={field} />
        <select name="locationId" aria-label="Lokasi" defaultValue={locationId} className={field}>
          <option value="">Semua lokasi</option>
          {locations.data?.data.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-white">Cari</button>
      </form>
      <Status {...locations} loading={false} />
      <Status {...list} />
      {list.data && (
        <>
          {list.data.data.length === 0 && <p>Tidak ada data yang cocok. Ini bukan berarti seseorang ilegal.</p>}
          <ul className="grid gap-3 sm:grid-cols-2">
            {list.data.data.map((a) => (
              <li key={a.id} className="rounded-xl border bg-white p-4">
                <Link className="font-semibold underline" to={ROUTES.attendantDetail(a.id)}>{a.name}</Link>
                <p className="text-sm text-slate-600">{a.code} · KTA: {a.cardStatus ?? "belum ada"}</p>
                <p className="text-sm">{a.currentLocations.map((l) => l.name).join(", ") || "Tidak ada penempatan saat ini"}</p>
              </li>
            ))}
          </ul>
          <Pager page={page} totalPages={list.data.meta.pagination.totalPages}
            onPage={(p) => setParams((prev) => { const next = new URLSearchParams(prev); next.set("page", String(p)); return next; })} />
        </>
      )}
    </main>
  );
}
