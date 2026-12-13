import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiFetch } from "../../api/client";
import { API_ENDPOINTS } from "../../api/endpoints";
import type { ApiData, ApiList, Category, ParkingLocation } from "../../types/api";
import { usePolling } from "../shared/hooks/usePolling";
import { MapFilters } from "../shared/map/MapFilters";
import { MapLegend } from "../shared/map/MapLegend";
import { PUBLIC_STATUS_MARKS } from "../shared/map/markers";
import { isComplete, loadMoreCount, remainingCount } from "../shared/map/pagination";
import { isStale, mergePublicMarkers, nextPageNumber } from "../shared/map/publicMapLoader";
import {
  buildPublicMapQuery, mapFilterKey, PUBLIC_MAP_REFRESH_INTERVAL_MS, PUBLIC_MARKER_STATUSES,
  PUBLIC_STATUS_LABELS, readStatuses, writeStatuses, type PublicMapMarker, type PublicMarkerStatus,
} from "../shared/map/publicMapQuery";
import { ReportMarkersMap, type MapReportItem } from "../shared/map/ReportMarkersMap";
import { formatDate } from "./reportLabels";
import { Status, useApi } from "./useApi";


/** Opsi lokasi berasal dari satu halaman (maksimum API). */
const LOCATION_OPTION_LIMIT = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LEGEND = PUBLIC_MARKER_STATUSES.map((status) => ({
  code: PUBLIC_STATUS_MARKS[status].code,
  label: PUBLIC_STATUS_LABELS[status],
  className: PUBLIC_STATUS_MARKS[status].className,
}));

export function PublicMapPage() {
  const [params, setParams] = useSearchParams();
  const statusValue = writeStatuses(readStatuses(params.get("status")));
  const statuses = useMemo(() => readStatuses(statusValue), [statusValue]);
  const categoryId = UUID.test(params.get("categoryId") ?? "") ? (params.get("categoryId") as string) : "";
  const locationId = UUID.test(params.get("locationId") ?? "") ? (params.get("locationId") as string) : "";

  /** Kunci filter saja. Berubah saat filter berganti, bukan saat data disegarkan. */
  const queryKey = mapFilterKey(statuses, categoryId, locationId);

  /** Dinaikkan hanya oleh aksi pengguna, untuk menyesuaikan tampilan secara eksplisit. */
  const [fitNonce, setFitNonce] = useState(0);
  /** Halaman 2 dan seterusnya yang sudah dimuat; halaman 1 dipegang penyegaran otomatis. */
  const [extraPages, setExtraPages] = useState<PublicMapMarker[][]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<Error | null>(null);
  /** Server menyatakan total lebih besar dari yang bisa dikirim; berhenti menawarkan muat lagi. */
  const [endReached, setEndReached] = useState(false);

  // Kunci filter terbaru, dibaca request muat-lebih yang mungkin masih berjalan.
  const queryKeyRef = useRef(queryKey);
  queryKeyRef.current = queryKey;

  const categories = useApi<ApiData<Category[]>>(API_ENDPOINTS.categories);
  const locations = useApi<ApiList<ParkingLocation>>(API_ENDPOINTS.locations, { page: 1, limit: LOCATION_OPTION_LIMIT });

  // Filter baru: halaman tambahan lama tidak berlaku lagi.
  useEffect(() => {
    setExtraPages([]);
    setMoreError(null);
    setEndReached(false);
  }, [queryKey]);

  /**
   * Penyegaran otomatis hanya meminta halaman pertama, yang berisi tipe paling baru.
   * Halaman tambahan tidak diminta ulang, jadi biayanya tetap satu request per jeda.
   */
  const loader = useCallback(async (signal: AbortSignal) => {
    const answer = await apiFetch<ApiList<PublicMapMarker>>(API_ENDPOINTS.publicMap, {
      query: buildPublicMapQuery(statuses, categoryId, locationId, 1),
      signal,
    });
    return { markers: answer.data, total: answer.meta.pagination.total };
  }, [statuses, categoryId, locationId]);

  const result = usePolling(loader, { intervalMs: PUBLIC_MAP_REFRESH_INTERVAL_MS });

  /** Halaman tambahan tetap tampil sampai ada jawaban baru, jadi tidak ada kedipan. */
  const markers = useMemo(
    () => mergePublicMarkers(result.data?.markers ?? [], extraPages),
    [result.data, extraPages],
  );
  const total = result.data?.total ?? 0;

  /** Hanya titik yang koordinatnya sudah layak publik. */
  const reports: MapReportItem[] = useMemo(
    () => markers.flatMap((m) => (m.location ? [{
      id: m.id,
      point: { lat: m.location.latitude, lng: m.location.longitude },
      status: m.status as PublicMarkerStatus,
      publicCode: m.publicCode,
      title: m.title,
      href: `/laporan/${m.id}`,
      occurredAt: formatDate(m.occurredAt),
    }] : [])),
    [markers],
  );

  // Kunci tampilan berubah pada filter dan aksi eksplisit, tidak pada penyegaran atau muat lebih.
  const fitKey = result.status === "loading" ? null : `${queryKey}#${fitNonce}`;

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const toggleStatus = (status: PublicMarkerStatus) => {
    const next = statuses.includes(status) ? statuses.filter((s) => s !== status) : [...statuses, status];
    // Minimal satu status: server menolak himpunan kosong.
    updateParam("status", next.length > 0 ? writeStatuses(next) : writeStatuses(statuses));
  };

  /**
   * Memuat satu halaman berikutnya saja. Hasil yang tiba setelah filter berganti dibuang,
   * dan penanda lama tetap tampil selama request berjalan.
   */
  const loadMore = useCallback(async () => {
    const requestKey = queryKey;
    const page = nextPageNumber(extraPages.length);
    setLoadingMore(true);
    setMoreError(null);
    try {
      const answer = await apiFetch<ApiList<PublicMapMarker>>(API_ENDPOINTS.publicMap, {
        query: buildPublicMapQuery(statuses, categoryId, locationId, page),
      });
      if (isStale(requestKey, queryKeyRef.current)) return;
      if (answer.data.length === 0) setEndReached(true);
      setExtraPages((previous) => [...previous, answer.data]);
    } catch (error) {
      if (!isStale(requestKey, queryKeyRef.current)) setMoreError(error as Error);
    } finally {
      setLoadingMore(false);
    }
  }, [queryKey, extraPages.length, statuses, categoryId, locationId]);

  const reset = () => {
    setParams(new URLSearchParams(), { replace: true });
    setFitNonce((n) => n + 1);
  };

  const remaining = remainingCount(total, markers.length);
  const more = loadMoreCount(total, markers.length);
  const complete = isComplete(total, markers.length) || endReached;

  return (
    <main className="mx-auto max-w-5xl space-y-3 p-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Peta Laporan Publik</h1>
        <p className="text-sm text-slate-700">
          Titik laporan dugaan pelanggaran yang sudah disetujui untuk tampil. Koordinat presisi hanya terlihat
          setelah admin menyetujui publikasi lokasi; identitas pelapor tidak pernah ditampilkan.
        </p>
      </header>

      <MapFilters
        statuses={statuses}
        onToggleStatus={toggleStatus}
        categoryId={categoryId}
        onCategoryChange={(id) => updateParam("categoryId", id)}
        categoryOptions={(categories.data?.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
        locationId={locationId}
        onLocationChange={(id) => updateParam("locationId", id)}
        locationOptions={(locations.data?.data ?? []).map((l) => ({ value: l.id, label: l.name }))}
        onReset={reset}
      />
      {locations.error && (
        <p className="text-sm text-amber-900">Daftar lokasi parkir gagal dimuat. Filter lokasi dibiarkan kosong.</p>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <button
          type="button"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 hover:bg-slate-50 disabled:opacity-40"
          onClick={result.reload}
          disabled={result.running}
        >
          Muat ulang
        </button>
        <button
          type="button"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 hover:bg-slate-50"
          onClick={() => setFitNonce((n) => n + 1)}
        >
          Sesuaikan tampilan ke semua titik
        </button>
        <p className="text-xs text-slate-600">
          Diperbarui otomatis tiap {PUBLIC_MAP_REFRESH_INTERVAL_MS / 1000} detik saat tab aktif dan dijeda saat tab
          disembunyikan.
        </p>
        <p className="text-xs text-slate-600" role="status">
          {result.updatedAt
            ? `Terakhir diperbarui ${formatDate(new Date(result.updatedAt).toISOString())}`
            : "Belum ada data."}
        </p>
      </div>

      {result.paused === "waiting" && (
        <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          Server meminta jeda. Penyegaran otomatis berlanjut setelah jeda berakhir.
        </p>
      )}
      {result.paused === "stopped" && (
        <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          Penyegaran otomatis berhenti karena terlalu banyak permintaan atau sesi berakhir. Muat ulang secara manual.
        </p>
      )}

      <Status loading={result.status === "loading"} error={result.error as Error | undefined} retry={result.reload} />

      <ReportMarkersMap reports={reports} fitKey={fitKey} />
      <MapLegend items={LEGEND} />

      <p role="status" className="text-sm text-slate-700">
        Menampilkan {markers.length} dari {total} laporan{remaining > 0 ? `, ${remaining} belum dimuat` : ""}.
      </p>
      {!complete && (
        <button
          type="button"
          className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
          onClick={loadMore}
          disabled={loadingMore}
        >
          {loadingMore ? "Memuat laporan tambahan..." : `Muat ${more} laporan lagi`}
        </button>
      )}
      {loadingMore && (
        <p role="status" className="text-xs text-slate-600">
          Laporan yang sudah tampil tetap bisa dipakai selama halaman berikutnya dimuat.
        </p>
      )}
      {moreError && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          Gagal memuat laporan tambahan. Laporan yang sudah tampil tidak berubah.
          <button type="button" className="ml-2 underline" onClick={loadMore}>Coba lagi</button>
        </p>
      )}

      {result.status === "success" && reports.length === 0 && (
        <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">
          Belum ada laporan publik untuk filter ini. Coba perluas status atau hapus filter kategori dan lokasi.
        </p>
      )}

      {/* Daftar ini juga menjadi akses keyboard untuk isi peta. */}
      <section aria-label="Daftar laporan pada peta" className="space-y-1">
        <h2 className="text-lg font-semibold">Daftar laporan</h2>
        {markers.length === 0 ? (
          <p className="text-sm text-slate-700">Tidak ada laporan untuk ditampilkan.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {markers.map((m) => (
              <li key={m.id}>
                <Link className="underline" to={`/laporan/${m.id}`}>{m.publicCode} · {m.title}</Link>
                {" · "}{PUBLIC_STATUS_LABELS[m.status as PublicMarkerStatus] ?? m.status}
                {" · "}{formatDate(m.occurredAt)}
                {!m.location && " · Lokasi presisi belum dipublikasikan"}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
