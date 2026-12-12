import { useCallback, useMemo, useRef } from "react";
import type { AdminGateway } from "../../api/gateway";
import { describeAdminError } from "../../api/errors";
import { useAdminGateway } from "../../api/GatewayContext";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useListParams } from "../../hooks/useListParams";
import { usePolling, type PollPause } from "../../hooks/usePolling";
import { formatDateTime } from "../../utils/format";
import { REPORT_DISCLAIMER } from "../reports/reportText";
import { MapFilters } from "./MapFilters";
import { MapLegend } from "./MapLegend";
import { ACTIVE_STATUSES, buildMapQuery, readStatuses, writeStatuses } from "./filterQuery";
import { MarkerList } from "./MarkerList";
import type { MarkerNames } from "./markerText";
import { ReportMap } from "./ReportMap";

const TITLE = "Peta laporan";
const DESCRIPTION = `Titik kejadian laporan dugaan pelanggaran. Koordinat presisi hanya untuk admin. ${REPORT_DISCLAIMER}`;

/** Automatic refresh while the tab is visible; "Muat ulang" stays available. */
export const MAP_REFRESH_INTERVAL_MS = 30_000;

/** The shared list hook also keeps `status` and `q`, which this page does not use. */
const NO_FILTER = ["semua"] as const;
const EXTRA_KEYS = ["statuses", "categoryId", "locationId"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Name options come from at most one page of locations (the API maximum). */
const LOCATION_OPTION_LIMIT = 100;

function pauseText(paused: PollPause, error: unknown): string {
  if (paused === "waiting") return "Server meminta jeda. Penyegaran otomatis berlanjut setelah jeda berakhir.";
  if (paused === "stopped") {
    return describeAdminError(error).kind === "rate-limited"
      ? "Penyegaran otomatis berhenti karena terlalu banyak permintaan."
      : "Penyegaran otomatis berhenti karena sesi atau izin tidak memadai.";
  }
  return "";
}

export function AdminMapPage() {
  const gateway = useAdminGateway();
  if (!gateway) {
    return (
      <>
        <AdminPageHeader title={TITLE} description={DESCRIPTION} />
        <GatewayMissingState />
      </>
    );
  }
  return <MapContent gateway={gateway} />;
}

function MapContent({ gateway }: { gateway: AdminGateway }) {
  const { page, extras, setPage, setExtra, reset } =
    useListParams<"semua", (typeof EXTRA_KEYS)[number]>(NO_FILTER, "semua", { extraKeys: EXTRA_KEYS });
  const statusValue = writeStatuses(readStatuses(extras.statuses));
  const statuses = useMemo(() => readStatuses(statusValue), [statusValue]);
  const categoryId = UUID.test(extras.categoryId) ? extras.categoryId : "";
  const locationId = UUID.test(extras.locationId) ? extras.locationId : "";

  // Names for filters, popups, and the list. Failing here does not block the map.
  const categories = useAsyncData(useCallback((signal: AbortSignal) => gateway.categories.list({ signal }), [gateway]));
  const teams = useAsyncData(useCallback((signal: AbortSignal) => gateway.teams.list({ signal }), [gateway]));
  const locations = useAsyncData(useCallback(
    (signal: AbortSignal) => gateway.locations.list({ page: 1, limit: LOCATION_OPTION_LIMIT }, { signal }), [gateway],
  ));
  const names = useMemo<MarkerNames>(() => ({
    categories: new Map((categories.data?.data ?? []).map((c) => [c.id, c.name])),
    teams: new Map((teams.data?.data ?? []).map((t) => [t.id, t.name])),
  }), [categories.data, teams.data]);

  const query = useMemo(
    () => buildMapQuery(statuses, categoryId, locationId, page), [statuses, categoryId, locationId, page],
  );
  // A new loader per filter aborts the old request and drops its points, so an earlier answer
  // is never shown under the current filter.
  const loader = useCallback((signal: AbortSignal) => gateway.map.markers(query, { signal }), [gateway, query]);
  const result = usePolling(loader, { intervalMs: MAP_REFRESH_INTERVAL_MS });

  const markers = result.data?.data ?? [];
  const pagination = result.data?.meta.pagination;
  const waiting = result.paused === "waiting";

  const errorKind = result.error !== undefined ? describeAdminError(result.error).kind : undefined;
  // Without a session or the role, nothing from the console stays on screen.
  const locked = errorKind === "unauthenticated" || errorKind === "forbidden";
  const listHeading = useRef<HTMLHeadingElement>(null);

  return (
    <>
      <AdminPageHeader title={TITLE} description={DESCRIPTION} />
      {!locked && (
        <MapFilters
          statuses={statuses}
          onStatusesChange={(next) => setExtra("statuses", writeStatuses(next.length > 0 ? next : ACTIVE_STATUSES))}
          categoryId={categoryId}
          onCategoryChange={(id) => setExtra("categoryId", id)}
          categoryOptions={[
            { value: "", label: categories.status === "error" ? "Semua (daftar gagal dimuat)" : "Semua kategori" },
            ...(categories.data?.data ?? []).map((c) => ({ value: c.id, label: c.isActive ? c.name : `${c.name} (nonaktif)` })),
          ]}
          locationId={locationId}
          onLocationChange={(id) => setExtra("locationId", id)}
          locationOptions={[
            { value: "", label: locations.status === "error" ? "Semua (daftar gagal dimuat)" : "Semua lokasi" },
            ...(locations.data?.data ?? []).map((l) => ({ value: l.id, label: `${l.name} (${l.code})` })),
          ]}
          locationHint={(locations.data?.meta.pagination.total ?? 0) > LOCATION_OPTION_LIMIT
            ? `Hanya ${LOCATION_OPTION_LIMIT} lokasi pertama yang bisa dipilih.` : undefined}
          onReset={reset}
        />
      )}

      {result.status === "error" && (
        <div className="space-y-3">
          {/* While the server asks to wait, a retry button would do nothing. */}
          <ApiErrorState error={result.error} onRetry={waiting ? undefined : result.reload} />
          {result.paused && <p role="status" className="text-center text-sm text-slate-700">{pauseText(result.paused, result.error)}</p>}
        </div>
      )}
      {result.status === "loading" && <LoadingState label="Memuat titik laporan…" />}
      {result.status === "success" && result.data && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <button type="button" className={buttonClass.secondary} onClick={result.reload} disabled={result.running || waiting}>
              Muat ulang
            </button>
            <p role="status" className="text-sm text-slate-700">
              {markers.length} dari {pagination?.total ?? 0} titik ditampilkan.
              {result.updatedAt ? ` Terakhir diperbarui ${formatDateTime(new Date(result.updatedAt).toISOString())}.` : ""}
              {` ${pauseText(result.paused, result.error)}`}
            </p>
            {result.running && <p role="status" className="text-sm text-slate-600">Memperbarui titik…</p>}
          </div>
          {result.error !== undefined && (
            <p role="alert" className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm wrap-anywhere text-amber-950">
              Gagal memperbarui titik: {describeAdminError(result.error).message} Titik di bawah adalah hasil terakhir.
            </p>
          )}

          {markers.length > 0 && (
            <button
              type="button"
              className={`${buttonClass.secondary} sr-only mb-2 focus:not-sr-only`}
              onClick={() => listHeading.current?.focus()}
            >
              Lewati peta ke daftar titik
            </button>
          )}
          <ReportMap markers={markers} names={names} fitKey={result.data ? JSON.stringify(query) : null} />
          <MapLegend />

          {markers.length === 0 && (
            (pagination?.total ?? 0) > 0 ? (
              <EmptyState
                title="Halaman ini kosong"
                actions={<button type="button" className={buttonClass.secondary} onClick={() => setPage(1)}>Ke halaman 1</button>}
              >
                Ada titik di halaman sebelumnya.
              </EmptyState>
            ) : <EmptyState title="Tidak ada laporan untuk filter ini">Ubah atau atur ulang filter.</EmptyState>
          )}
          {markers.length > 0 && <MarkerList markers={markers} names={names} headingRef={listHeading} />}
          {pagination && <Pagination pagination={pagination} onPageChange={setPage} label="Halaman titik laporan" />}
        </>
      )}
    </>
  );
}
