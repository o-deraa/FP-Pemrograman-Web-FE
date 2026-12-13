import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import {
  PUBLIC_STATUS_LIST,
  type PublicReportStatus,
} from "../../constants/publicStatus";
import { ROUTES } from "../../constants/routes";
import type { ApiData, ApiList, Category, ParkingLocation } from "../../types/api";
import { Icon } from "../admin/components/icons";
import { PublicReportMap, type PublicMapMarkerItem } from "../shared/map/PublicReportMap";
import { Status, useApi } from "./useApi";
import { rankLocations } from "./publicLocationRanking";

const ALL_PUBLIC_STATUSES: readonly PublicReportStatus[] = ["TERVERIFIKASI", "DITANGANI", "SELESAI"];

export function PublicHomePage() {
  const [selectedStatuses, setSelectedStatuses] = useState<PublicReportStatus[]>([...ALL_PUBLIC_STATUSES]);
  const [categoryId, setCategoryId] = useState("");

  const statusQuery = useMemo(() => {
    if (selectedStatuses.length === 0) return "";
    const apiSet = new Set<string>();
    for (const s of selectedStatuses) {
      const meta = PUBLIC_STATUS_LIST.find((m) => m.key === s);
      if (meta) meta.apiStatuses.forEach((apiStatus) => apiSet.add(apiStatus));
    }
    return Array.from(apiSet).join(",");
  }, [selectedStatuses]);

  const mapQuery = useApi<ApiList<PublicMapMarkerItem>>(
    statusQuery ? API_ENDPOINTS.publicMap : null,
    { status: statusQuery, categoryId, page: 1, limit: 100 },
  );
  const categories = useApi<ApiData<Category[]>>(API_ENDPOINTS.categories);
  const locations = useApi<ApiList<ParkingLocation>>(API_ENDPOINTS.locations, {
    status: "RESMI_AKTIF",
    page: 1,
    limit: 100,
  });

  const markers = statusQuery ? (mapQuery.data?.data ?? []) : [];
  const activeLocations = useMemo(
    () => (locations.data?.data ?? []).filter((l) => l.status === "RESMI_AKTIF"),
    [locations.data],
  );
  const totalPublished = statusQuery ? (mapQuery.data?.meta.pagination.total ?? markers.length) : 0;
  const isEmpty = !mapQuery.loading && !mapQuery.error && markers.length === 0;

  // Peringkat dihitung dari lokasi kanonis tiap marker, bukan dari urutan tabel lokasi.
  const locationRanking = useMemo(() => rankLocations(markers), [markers]);
  const topCount = Math.max(locationRanking[0]?.count ?? 1, 1);

  function toggleStatus(key: PublicReportStatus) {
    setSelectedStatuses((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-5">
      <header className="space-y-1">
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight text-ink">
          Peta laporan dugaan parkir di Surabaya
        </h1>
        <p className="text-base text-ink-muted">
          Data simulasi akademik. Laporan di peta telah diterbitkan dan belum membuktikan pelanggaran.
        </p>
      </header>

      <section aria-label="Filter peta" className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          {PUBLIC_STATUS_LIST.map((item) => {
            const active = selectedStatuses.includes(item.key);
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleStatus(item.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt ${
                  active
                    ? "border-asphalt bg-surface text-ink shadow-card"
                    : "border-rule bg-road-white text-ink-muted hover:border-rule-strong hover:text-ink"
                }`}
              >
                <Icon
                  name={item.icon}
                  size={15}
                  strokeWidth={1.75}
                  style={{ color: active ? item.token : "var(--ink-muted)" }}
                />
                <span>{item.label}</span>
              </button>
            );
          })}

          <select
            aria-label="Kategori"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="shrink-0 rounded-control border border-rule bg-surface px-3 py-1.5 text-sm text-ink focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15"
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
        </div>

        <p className="shrink-0 whitespace-nowrap text-sm font-medium text-ink-muted">
          {totalPublished} laporan tayang · {activeLocations.length} lokasi
        </p>
      </section>

      <Status loading={mapQuery.loading} error={mapQuery.error} retry={mapQuery.retry} />

      {isEmpty && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-control border border-rule bg-surface px-3.5 py-2.5 text-sm text-ink"
        >
          <Icon name="info" size={16} className="shrink-0 text-ink-muted" />
          <span>Belum ada laporan yang diterbitkan untuk ditampilkan.</span>
        </div>
      )}

      <PublicReportMap
        markers={markers}
        locations={activeLocations}
        showEmptyLocations={isEmpty}
      />

      <section className="grid gap-6 pt-2 md:grid-cols-2">
        <div className="rounded-card border border-rule bg-surface p-5 shadow-card">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-ink">
              <span className="border-b-2 border-dashed border-marka pb-0.5">Lokasi</span> dengan
              laporan tayang terbanyak
            </h2>
            <Link
              to={ROUTES.locations}
              className="shrink-0 text-sm text-asphalt underline underline-offset-2 hover:text-road-blue"
            >
              Lokasi Parkir
            </Link>
          </div>
          {locationRanking.length > 0 ? (
            <ul className="mt-3 space-y-2.5">
              {locationRanking.map((loc) => (
                <li
                  key={loc.id}
                  className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_2.25rem] items-center gap-3 text-sm"
                >
                  <Link
                    to={`${ROUTES.locations}?search=${encodeURIComponent(loc.name)}`}
                    className="truncate font-medium text-ink underline-offset-2 hover:underline focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
                    title={loc.name || "Lokasi tidak diketahui"}
                  >
                    {loc.name || "Lokasi tidak diketahui"}
                  </Link>
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-full overflow-hidden rounded-full bg-rule/60"
                  >
                    <span
                      className="block h-full rounded-full bg-asphalt"
                      style={{ width: `${Math.max((loc.count / topCount) * 100, 6)}%` }}
                    />
                  </span>
                  <span className="text-right text-xs tabular-nums text-ink-muted">{loc.count}</span>
                </li>
              ))}
            </ul>
          ) : activeLocations.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">Belum ada lokasi parkir aktif.</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-ink-muted">
                Belum ada laporan tayang untuk dihitung per lokasi. Menampilkan titik parkir aktif.
              </p>
              <ul className="mt-3 divide-y divide-rule">
                {activeLocations.slice(0, 5).map((loc) => (
                  <li key={loc.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <Link
                        to={`${ROUTES.locations}?search=${encodeURIComponent(loc.code)}`}
                        className="font-medium text-asphalt underline underline-offset-2 hover:text-road-blue"
                      >
                        {loc.name}
                      </Link>
                      <span className="ml-2 font-mono text-xs text-ink-muted">{loc.code}</span>
                    </div>
                    <span className="shrink-0 text-xs text-ink-muted">0 laporan</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="rounded-card border border-rule bg-surface p-5 shadow-card">
          <h2 className="font-display text-lg font-bold text-ink">Tentang status laporan</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {PUBLIC_STATUS_LIST.map((item) => (
              <li key={item.key} className="flex items-start gap-2.5">
                <Icon
                  name={item.icon}
                  size={16}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0"
                  style={{ color: item.token }}
                />
                <div>
                  <p className="font-semibold text-ink">{item.label}</p>
                  <p className="text-ink-muted">{item.description}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-rule pt-3 text-sm text-ink-muted">
            Laporan di situs ini merupakan dugaan dari masyarakat dan belum merupakan temuan pelanggaran.
          </p>
        </div>
      </section>
    </main>
  );
}
