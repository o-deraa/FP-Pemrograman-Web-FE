import "leaflet/dist/leaflet.css";
import { useState } from "react";
import { Link } from "react-router-dom";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { API_ENDPOINTS } from "../../api/endpoints";
import type { ReportStatus } from "../../constants/domain";
import type { ApiData, ApiList, Category } from "../../types/api";
import { formatDate, STATUS_TEXT } from "./reportLabels";
import { Pager, Status, useApi } from "./useApi";

type Marker = {
  id: string; publicCode: string; title: string; status: ReportStatus; categoryId: string;
  occurredAt: string; location: { latitude: number; longitude: number };
};

export function PublicMapPage() {
  const [filter, setFilter] = useState({ categoryId: "", done: false, page: 1 });
  const status = `TERVERIFIKASI,DITUGASKAN,DITINDAKLANJUTI${filter.done ? ",SELESAI" : ""}`;
  const list = useApi<ApiList<Marker>>(API_ENDPOINTS.publicMap, { status, categoryId: filter.categoryId, page: filter.page, limit: 100 });
  const categories = useApi<ApiData<Category[]>>(API_ENDPOINTS.categories);
  const markers = list.data?.data ?? [];

  return (
    <main className="mx-auto max-w-5xl space-y-3 p-4">
      <h1 className="text-2xl font-bold">Peta Laporan Publik</h1>
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Kategori" className="rounded-lg border bg-white p-2" value={filter.categoryId} onChange={(e) => setFilter((f) => ({ ...f, categoryId: e.target.value, page: 1 }))}>
          <option value="">Semua kategori</option>
          {categories.data?.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="flex gap-2"><input type="checkbox" checked={filter.done} onChange={(e) => setFilter((f) => ({ ...f, done: e.target.checked, page: 1 }))} />Tampilkan yang selesai</label>
      </div>
      <Status {...list} />
      <MapContainer center={[-7.2575, 112.7521]} zoom={12} className="z-0 h-[60vh] w-full rounded-lg">
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {markers.map((m) => (
          <CircleMarker key={m.id} center={[m.location.latitude, m.location.longitude]} radius={9}>
            <Popup><Link to={`/laporan/${m.id}`}>{m.title}</Link><br />{STATUS_TEXT[m.status]} · Dugaan pelanggaran</Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      {list.data && markers.length === 0 && <p>Belum ada laporan publik untuk filter ini.</p>}
      {/* Daftar ini juga menjadi akses keyboard untuk isi peta. */}
      <ul className="space-y-1">
        {markers.map((m) => <li key={m.id}><Link className="underline" to={`/laporan/${m.id}`}>{m.title}</Link> · {STATUS_TEXT[m.status]} · {formatDate(m.occurredAt)}</li>)}
      </ul>
      {list.data && <Pager page={filter.page} totalPages={list.data.meta.pagination.totalPages} onPage={(page) => setFilter((f) => ({ ...f, page }))} />}
    </main>
  );
}
