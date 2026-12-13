import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AdminGateway } from "../../api/gateway";
import { describeAdminError } from "../../api/errors";
import { useAdminGateway } from "../../api/GatewayContext";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { CardShell } from "../../components/cards";
import { Icon } from "../../components/icons";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass, focusRing } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useDocumentVisible } from "../../hooks/useDocumentVisible";
import { useListParams } from "../../hooks/useListParams";
import { usePolling, type PollPause } from "../../hooks/usePolling";
import { formatDateTime } from "../../utils/format";
import { ACTIVE_STATUSES, buildMapQuery, readStatuses, writeStatuses } from "./filterQuery";
import { MapFilters } from "./MapFilters";
import { MapLegend } from "./MapLegend";
import { groupMarkers } from "./markerGroups";
import { MarkerList } from "./MarkerList";
import type { MarkerNames } from "./markerText";
import { ReportMap } from "./ReportMap";

const TITLE = "Peta laporan";
const DESCRIPTION = "Sebaran titik laporan dugaan. Koordinat presisi hanya untuk admin.";

/** Automatic refresh while the tab is visible; "Muat ulang" stays available. */
export const MAP_REFRESH_INTERVAL_MS = 30_000;

const NO_FILTER = ["semua"] as const;
const EXTRA_KEYS = ["statuses", "categoryId", "locationId", "view"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Name options come from at most one page of locations (the API maximum). */
const LOCATION_OPTION_LIMIT = 100;

type ViewMode = "peta" | "daftar";

function pauseText(paused: PollPause, error: unknown): string {
  if (paused === "waiting") return "Pembaruan dijeda sementara karena batas permintaan.";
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
  // "Skip the map" switches to the list and puts the keyboard focus on it.
  const [focusList, setFocusList] = useState(false);
  useEffect(() => {
    if (view === "daftar" && focusList) {
      listHeading.current?.focus();
      setFocusList(false);
    }
  }, [view, focusList]);

  const emptyForFilter = markers.length === 0 && (pagination?.total ?? 0) === 0;
  const emptyPage = markers.length === 0 && (pagination?.total ?? 0) > 0;

  return (
    <>
      <AdminPageHeader
        title={TITLE}
        description={DESCRIPTION}
        meta={result.status === "success" && result.data ? (
          <span role="status" className="tabular-nums">
            <span className="font-semibold text-ink">{markers.length}</span> dari {pagination?.total ?? 0} laporan
            {stacked > 0 ? ` · ${stacked} titik bertumpuk` : ""}
            {result.updatedAt ? ` · diperbarui ${formatDateTime(new Date(result.updatedAt).toISOString())}` : ""}
            {result.running ? " · memperbarui…" : ""}
          </span>
        ) : undefined}
        actions={(
          <button
            type="button"
            className={buttonClass.secondary}
            onClick={result.reload}
            disabled={result.running || waiting || result.status !== "success"}
          >
            <Icon name="refresh" size={14} />
            Muat ulang
          </button>
        )}
      />

      <CardShell>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div role="group" aria-label="Tampilan peta" className="inline-flex rounded-control border border-rule bg-road-white p-0.5">
            {(["peta", "daftar"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={view === mode}
                onClick={() => setExtra("view", mode === "peta" ? "" : "daftar")}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-[5px] px-3 text-sm font-medium transition-colors motion-reduce:transition-none ${focusRing} ${
                  view === mode ? "bg-surface text-ink shadow-card" : "text-ink-muted hover:text-ink"}`}
              >
                <Icon name={mode === "peta" ? "pin" : "list"} size={14} />
                {mode === "peta" ? "Peta" : "Daftar"}
              </button>
            ))}
          </div>
          {pauseText(result.paused, result.error) !== "" && (
            <p role="status" className="text-xs text-ink-muted">{pauseText(result.paused, result.error)}</p>
          )}
        </div>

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
              ? `Hanya ${LOCATION_OPTION_LIMIT} lokasi pertama dapat dipilih.` : undefined}
            onReset={reset}
          />
        )}

        {!tabVisible && (
          <p className="border-t border-rule px-4 py-1.5 text-[11px] text-ink-muted">Pembaruan dijeda saat tab tidak aktif.</p>
        )}
      </CardShell>

      {result.status === "error" && (
        <div className="space-y-3">
          {/* While the server asks to wait, a retry button would do nothing. */}
          <ApiErrorState error={result.error} onRetry={waiting ? undefined : result.reload} />
          {result.paused && <p role="status" className="text-center text-sm text-ink-muted">{pauseText(result.paused, result.error)}</p>}
        </div>
      )}
      {result.status === "loading" && <LoadingState label="Memuat titik laporan…" />}

      {result.status === "success" && result.data && (
        <>
          {result.error !== undefined && (
            <p role="alert" className="wrap-anywhere rounded-card border border-marka bg-marka-tint p-3 text-sm text-ink">
              Gagal memperbarui data. Data terakhir ditampilkan. {describeAdminError(result.error).message}
            </p>
          )}

          {view === "peta" && markers.length > 0 && (
            <button
              type="button"
              className={`${buttonClass.secondary} sr-only focus:not-sr-only`}
              onClick={() => { setExtra("view", "daftar"); setFocusList(true); }}
            >
              Lewati peta ke daftar titik
            </button>
          )}

          {view === "peta" && (
            <div className="relative">
              <ReportMap markers={markers} names={names} fitKey={result.data ? JSON.stringify(query) : null} />
              <div className="absolute bottom-4 left-4 z-[400]">
                <MapLegend />
              </div>
            </div>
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

          {view === "daftar" && markers.length > 0 && <MarkerList markers={markers} names={names} headingRef={listHeading} />}
          {pagination && <Pagination pagination={pagination} onPageChange={setPage} label="Halaman titik laporan" />}
        </>
      )}
    </>
  );
}
