import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import { PublicStatusChip, toPublicStatus } from "../../constants/publicStatus";
import { ROUTES } from "../../constants/routes";
import type { ApiData, ApiList, Category, ParkingLocation } from "../../types/api";
import { Icon } from "../admin/components/icons";
import { formatDateTime } from "../admin/utils/format";
import { PublicReportMap, type PublicMapMarkerItem } from "../shared/map/PublicReportMap";
import { Pager, Status, useApi } from "./useApi";

export function PublicMapPage() {
  const [params] = useSearchParams();
  // `?locationId=` comes from the "Lihat laporan" link on the location map.
  const locationId = params.get("locationId") ?? "";
  const [filter, setFilter] = useState({ categoryId: "", done: false, page: 1 });
  const status = `TERVERIFIKASI,DITUGASKAN,DITINDAKLANJUTI${filter.done ? ",SELESAI" : ""}`;

  const list = useApi<ApiList<PublicMapMarkerItem>>(API_ENDPOINTS.publicMap, {
    status,
    categoryId: filter.categoryId,
    locationId,
    page: filter.page,
    limit: 50,
  });
  const categories = useApi<ApiData<Category[]>>(API_ENDPOINTS.categories);
  const locations = useApi<ApiList<ParkingLocation>>(API_ENDPOINTS.locations, {
    status: "RESMI_AKTIF",
    page: 1,
    limit: 100,
  });

  const markers = useMemo(
    () => (list.data?.data ?? []).filter((m) => toPublicStatus(m.status) !== null),
    [list.data],
  );
  const activeLocations = useMemo(
    () => (locations.data?.data ?? []).filter((l) => l.status === "RESMI_AKTIF"),
    [locations.data],
  );

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-5">
      <header className="space-y-1">
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight text-ink">
          Peta Laporan Publik
        </h1>
        <p className="text-base text-ink-muted">
          Daftar dan sebaran laporan dugaan parkir yang telah diterbitkan.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Kategori"
          className="rounded-control border border-rule bg-surface px-3 py-1.5 text-sm text-ink focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15"
          value={filter.categoryId}
          onChange={(e) => setFilter((f) => ({ ...f, categoryId: e.target.value, page: 1 }))}
        >
          <option value="">Semua kategori</option>
          {categories.data?.data
            .filter((c) => c.isActive)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>

        <button
          type="button"
          aria-pressed={filter.done}
          onClick={() => setFilter((f) => ({ ...f, done: !f.done, page: 1 }))}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt ${
            filter.done
              ? "border-asphalt bg-surface text-ink shadow-card"
              : "border-rule bg-road-white text-ink-muted hover:border-rule-strong hover:text-ink"
          }`}
        >
          <Icon
            name="check"
            size={15}
            strokeWidth={1.75}
            style={{ color: filter.done ? "var(--mangrove)" : "var(--ink-muted)" }}
          />
          <span>Tampilkan laporan selesai</span>
        </button>
      </div>

      <Status {...list} />

      <PublicReportMap
        markers={markers}
        locations={activeLocations}
        showEmptyLocations={!list.loading && !list.error && markers.length === 0}
        heightClass="h-[clamp(420px,60vh,640px)] w-full"
      />

      {list.data && markers.length === 0 && (
        <p className="rounded-control border border-rule bg-surface p-4 text-sm text-ink-muted">
          Belum ada laporan yang diterbitkan untuk filter ini.
        </p>
      )}

      {/* Keyboard-accessible list equivalent of the map markers. */}
      {markers.length > 0 && (
        <ul className="divide-y divide-rule rounded-card border border-rule bg-surface shadow-card">
          {markers.map((m) => {
            const pubStatus = toPublicStatus(m.status);
            if (!pubStatus) return null;
            const meta = [m.parkingLocationName, formatDateTime(m.occurredAt)]
              .filter(Boolean)
              .join(" · ");
            return (
              <li
                key={m.id}
                className="flex min-h-[56px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors hover:bg-road-white"
              >
                <div className="min-w-0 space-y-0.5">
                  <span className="block font-mono text-xs text-ink-muted">{m.publicCode}</span>
                  <Link
                    className="font-semibold text-ink underline-offset-2 hover:text-primary hover:underline focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
                    to={ROUTES.reportDetail(m.id)}
                  >
                    {m.title}
                  </Link>
                  <p className="text-xs text-ink-muted">{meta}</p>
                </div>
                <PublicStatusChip status={pubStatus} />
              </li>
            );
          })}
        </ul>
      )}

      {list.data && markers.length > 0 && (
        <Pager
          page={filter.page}
          totalPages={list.data.meta.pagination.totalPages}
          onPage={(page) => setFilter((f) => ({ ...f, page }))}
        />
      )}
    </main>
  );
}
