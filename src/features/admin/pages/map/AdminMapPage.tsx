import { useCallback, useMemo, useRef } from "react";
import type { AdminGateway } from "../../api/gateway";
import { describeAdminError } from "../../api/errors";
import { useAdminGateway } from "../../api/GatewayContext";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { Icon } from "../../components/icons";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass, focusRing } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useDocumentVisible } from "../../hooks/useDocumentVisible";
import { useListParams } from "../../hooks/useListParams";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { usePolling, type PollPause } from "../../hooks/usePolling";
import { formatDateTime } from "../../utils/format";
import { REPORT_DISCLAIMER } from "../reports/reportText";
import { ACTIVE_STATUSES, buildMapQuery, readStatuses, writeStatuses } from "./filterQuery";
import { MapFilters } from "./MapFilters";
import { MapLegend } from "./MapLegend";
import { groupMarkers } from "./markerGroups";
import { MarkerList } from "./MarkerList";
import type { MarkerNames } from "./markerText";
import { ReportMap } from "./ReportMap";

const TITLE = "Peta laporan";
const DESCRIPTION = `Sebaran titik laporan dugaan pelanggaran. Koordinat presisi hanya untuk admin. ${REPORT_DISCLAIMER}`;

/** Automatic refresh while the tab is visible; "Muat ulang" stays available. */
export const MAP_REFRESH_INTERVAL_MS = 30_000;

const NO_FILTER = ["semua"] as const;
const EXTRA_KEYS = ["statuses", "categoryId", "locationId", "view"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Name options come from at most one page of locations (the API maximum). */
const LOCATION_OPTION_LIMIT = 100;

type ViewMode = "peta" | "daftar";

function pauseText(paused: PollPause, error: unknown): string {
  if (paused === "waiting") return "Pembaruan dijeda sementara karena batas permintaan. Mencoba lagi setelah jeda berakhir.";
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
  const view: ViewMode = extras.view === "daftar" ? "daftar" : "peta";

  const wide = useMediaQuery("(min-width: 1024px)");
  const tabVisible = useDocumentVisible();

  // Names for filters, popups, and the list. Failing here does not block the map.
  const categories = useAsyncData(useCallback((signal: AbortSignal) => gateway.categories.list({ signal }), [gateway]));
  const teams = useAsyncData(useCallback((signal: AbortSignal) => gateway.teams.list({ signal }), [gateway]));
  const locations = useAsyncData(useCallback(
    (signal: AbortSignal) => gateway.locations.list({ page: 1, limit: LOCATION_OPTION_LIMIT }, { signal }), [gateway],
  ));
  const names = useMemo<MarkerNames>(() => ({
    categories: new Map((categories.data?.data ?? []).map((c) => [c.id, c.name])),
    teams: new Map((teams.data?.data ?? []).map((t) => [t.id, t.name])),
    locations: new Map((locations.data?.data ?? []).map((l) => [l.id, l.name])),
  }), [categories.data, teams.data, locations.data]);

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
  const stacked = useMemo(() => groupMarkers(markers).filter((group) => group.markers.length > 1).length, [markers]);

  const errorKind = result.error !== undefined ? describeAdminError(result.error).kind : undefined;
  // Without a session or the role, nothing from the console stays on screen.
  const locked = errorKind === "unauthenticated" || errorKind === "forbidden";
  const listHeading = useRef<HTMLHeadingElement>(null);

  const emptyForFilter = markers.length === 0 && (pagination?.total ?? 0) === 0;
  const emptyPage = markers.length === 0 && (pagination?.total ?? 0) > 0;

  return (
    <>
      <AdminPageHeader
        title={TITLE}
        description={DESCRIPTION}
        actions={(
          <button
            type="button"
            className={buttonClass.secondary}
            onClick={result.reload}
            disabled={result.running || waiting || result.status !== "success"}
          >
            <Icon name="refresh" />
            Muat ulang
          </button>
        )}
      />

      <div className="lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-4">
        <div className={`${locked ? "hidden" : "lg:sticky lg:top-[72px]"}`}>
          <MapFilters
            variant={wide ? "panel" : "disclosure"}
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
        </div>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Tampilan peta" className="inline-flex rounded-control border border-kapur-300 p-0.5">
              {(["peta", "daftar"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={view === mode}
                  onClick={() => setExtra("view", mode === "peta" ? "" : "daftar")}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-[4px] px-3 text-sm font-medium transition-colors motion-reduce:transition-none ${focusRing} ${
                    view === mode ? "bg-laut-50 text-laut-700" : "text-kapur-700 hover:bg-kapur-100"}`}
                >
                  <Icon name={mode === "peta" ? "pin" : "list"} size={14} />
                  {mode === "peta" ? "Peta" : "Daftar"}
                </button>
              ))}
            </div>

            {result.status === "success" && result.data && (
              <p role="status" className="text-sm text-kapur-700">
                {markers.length} dari {pagination?.total ?? 0} laporan ditampilkan.
                {stacked > 0 ? ` ${stacked} titik bertumpuk.` : ""}
              </p>
            )}
          </div>

          {result.status === "success" && result.data && (
            <p className="mb-3 text-xs text-kapur-500">
              {result.updatedAt ? `Diperbarui ${formatDateTime(new Date(result.updatedAt).toISOString())} · otomatis setiap 30 detik.` : ""}
              {` ${pauseText(result.paused, result.error)}`}
              {!tabVisible ? " Pembaruan otomatis dijeda saat tab tidak aktif." : ""}
              {result.running ? " Memperbarui titik…" : ""}
            </p>
          )}

          {result.status === "error" && (
            <div className="space-y-3">
              {/* While the server asks to wait, a retry button would do nothing. */}
              <ApiErrorState error={result.error} onRetry={waiting ? undefined : result.reload} />
              {result.paused && <p role="status" className="text-center text-sm text-kapur-700">{pauseText(result.paused, result.error)}</p>}
            </div>
          )}
          {result.status === "loading" && <LoadingState label="Memuat titik laporan…" />}

          {result.status === "success" && result.data && (
            <>
              {result.error !== undefined && (
                <p role="alert" className="mb-3 rounded-card border border-st-invalid-fg/30 bg-st-invalid-bg p-3 text-sm wrap-anywhere text-st-invalid-fg">
                  Gagal memperbarui data. Data terakhir ditampilkan. {describeAdminError(result.error).message}
                </p>
              )}

              {markers.length > 0 && view === "peta" && (
                <button
                  type="button"
                  className={`${buttonClass.secondary} sr-only mb-2 focus:not-sr-only`}
                  onClick={() => listHeading.current?.focus()}
                >
                  Lewati peta ke daftar titik
                </button>
              )}

              {view === "peta" && (
                <>
                  <ReportMap markers={markers} names={names} fitKey={result.data ? JSON.stringify(query) : null} />
                  <MapLegend />
                </>
              )}

              {emptyForFilter && (
                <EmptyState
                  title="Tidak ada laporan dengan filter ini"
                  actions={<button type="button" className={buttonClass.secondary} onClick={reset}>Atur ulang filter</button>}
                >
                  Ubah status, kategori, atau lokasi untuk melihat titik lain.
                </EmptyState>
              )}
              {emptyPage && (
                <EmptyState
                  title="Halaman ini kosong"
                  actions={<button type="button" className={buttonClass.secondary} onClick={() => setPage(1)}>Ke halaman 1</button>}
                >
                  Ada titik di halaman sebelumnya.
                </EmptyState>
              )}

              {markers.length > 0 && <MarkerList markers={markers} names={names} headingRef={listHeading} />}
              {pagination && <Pagination pagination={pagination} onPageChange={setPage} label="Halaman titik laporan" />}
            </>
          )}
        </div>
      </div>
    </>
  );
}
