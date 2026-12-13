import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { ApiRequestError } from "../../../../api/client";
import { describeAdminError } from "../../api/errors";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { SelectField, TextField } from "../../components/fields";
import { Icon } from "../../components/icons";
import { ApiErrorState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass, hintClass, surfaceClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { POLL_INTERVAL_MS, usePolling, type PollPause } from "../../hooks/usePolling";
import { formatDateTime, wibDayEnd, wibDayStart } from "../../utils/format";
import { loadDashboard } from "./dashboardData";
import { RepeatLocationsSection, StatsSections } from "./DashboardSections";

const TITLE = "Dashboard";
const DESCRIPTION = "Ringkasan laporan dan operasional.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const WINDOWS = ["30", "90", "180", "365"] as const;
const DEFAULT_WINDOW = "90";

export function DashboardPage() {
  const gateway = useAdminGateway();
  if (!gateway) {
    return (
      <>
        <AdminPageHeader title={TITLE} description={DESCRIPTION} />
        <GatewayMissingState />
      </>
    );
  }
  return <DashboardContent gateway={gateway} />;
}

function pauseText(paused: PollPause, error: unknown): string {
  if (paused === "stopped") return "Pembaruan otomatis dihentikan.";
  if (paused === "waiting") {
    const seconds = error instanceof ApiRequestError ? error.retryAfter : undefined;
    return `Server meminta jeda${seconds ? ` ${seconds} detik` : ""}.`;
  }
  return `Otomatis tiap ${POLL_INTERVAL_MS / 1000} detik.`;
}

/** Filters kept in the URL; anything malformed there is ignored. */
function useDashboardFilters() {
  const [params, setParams] = useSearchParams();
  const read = (key: string, pattern: RegExp) => {
    const value = params.get(key) ?? "";
    return pattern.test(value) ? value : "";
  };
  const windowParam = params.get("windowDays");
  const filters = {
    categoryId: read("categoryId", UUID),
    locationId: read("locationId", UUID),
    from: read("from", DATE_ONLY),
    to: read("to", DATE_ONLY),
    windowDays: WINDOWS.find((w) => w === windowParam) ?? DEFAULT_WINDOW,
  };
  const set = (key: keyof typeof filters, value: string) => setParams((previous) => {
    const next = new URLSearchParams(previous);
    if (value === "" || (key === "windowDays" && value === DEFAULT_WINDOW)) next.delete(key);
    else next.set(key, value);
    return next;
  }, { replace: true });
  return { filters, set };
}

function DashboardContent({ gateway }: { gateway: AdminGateway }) {
  const { filters, set } = useDashboardFilters();
  const { categoryId, locationId, from, to, windowDays } = filters;
  const rangeError = from !== "" && to !== "" && from > to ? "Tanggal akhir tidak boleh sebelum tanggal awal." : undefined;

  const categories = useAsyncData(useCallback((signal: AbortSignal) => gateway.categories.list({ signal }), [gateway]));
  const locations = useAsyncData(useCallback(
    (signal: AbortSignal) => gateway.locations.list({ page: 1, limit: 100 }, { signal }), [gateway],
  ));

  const loader = useCallback((signal: AbortSignal) => loadDashboard(
    gateway,
    {
      ...(categoryId ? { categoryId } : {}),
      ...(locationId ? { locationId } : {}),
      ...(from ? { from: wibDayStart(from) } : {}),
      ...(to ? { to: wibDayEnd(to) } : {}),
    },
    { windowDays: Number(windowDays), ...(locationId ? { locationId } : {}) },
    { signal },
  ), [gateway, categoryId, locationId, from, to, windowDays]);
  // A reversed range sends nothing until the dates are fixed.
  const dashboard = usePolling(rangeError ? null : loader);
  const waiting = dashboard.paused === "waiting";
  const activeFilters = [categoryId, locationId, from, to].filter(Boolean).length;

  return (
    <>
      <AdminPageHeader
        title={TITLE}
        description={DESCRIPTION}
        meta={(
          <p role="status" className="tabular-nums">
            {dashboard.updatedAt
              ? `Diperbarui ${formatDateTime(new Date(dashboard.updatedAt).toISOString())}`
              : "Belum dimuat"}
            {" · "}
            {pauseText(dashboard.paused, dashboard.error)}
            {dashboard.running ? " · Memperbarui…" : ""}
          </p>
        )}
        actions={(
          <button
            type="button"
            className={buttonClass.secondary}
            onClick={dashboard.reload}
            disabled={dashboard.running || waiting || dashboard.status === "idle"}
          >
            <Icon name="refresh" />
            Muat ulang
          </button>
        )}
      />

      <details className={`${surfaceClass} group`} open={activeFilters > 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
          <Icon name="filter" size={16} className="text-ink-muted" />
          Filter
          {activeFilters > 0 && (
            <span className="rounded-full bg-marka px-2 py-0.5 text-xs font-semibold tabular-nums text-on-accent">
              {activeFilters}
            </span>
          )}
          <Icon name="chevronDown" size={16} className="ml-auto text-ink-muted transition-transform group-open:rotate-180" />
        </summary>
        <form
          className="grid grid-cols-1 gap-3 border-t border-rule p-5 sm:grid-cols-2 lg:grid-cols-5"
          onSubmit={(e) => e.preventDefault()}
        >
          <SelectField
            label="Kategori" value={categoryId} onChange={(v) => set("categoryId", v)}
            options={[{ value: "", label: "Semua kategori" }, ...(categories.data?.data ?? []).map((c) => ({ value: c.id, label: c.isActive ? c.name : `${c.name} (nonaktif)` }))]}
          />
          <SelectField
            label="Lokasi parkir" value={locationId} onChange={(v) => set("locationId", v)}
            options={[{ value: "", label: "Semua lokasi" }, ...(locations.data?.data ?? []).map((l) => ({ value: l.id, label: `${l.name} (${l.code})` }))]}
          />
          <TextField label="Dari tanggal" type="date" value={from} max={to || undefined} onChange={(v) => set("from", v)} />
          <TextField label="Sampai tanggal" type="date" value={to} min={from || undefined} error={rangeError} onChange={(v) => set("to", v)} />
          <SelectField
            label="Lokasi berulang" value={windowDays} onChange={(v) => set("windowDays", v)}
            options={WINDOWS.map((w) => ({ value: w, label: `${w} hari terakhir` }))}
          />
        </form>
      </details>

      {dashboard.status === "idle" && (
        <p role="status" className={`${hintClass} px-1`}>Perbaiki rentang tanggal untuk memuat angka.</p>
      )}
      {dashboard.status === "loading" && <LoadingState label="Memuat dasbor…" />}
      {dashboard.status === "error" && (
        <div className="space-y-3">
          {/* While the server asks to wait, a retry button would do nothing. */}
          <ApiErrorState error={dashboard.error} onRetry={waiting ? undefined : dashboard.reload} />
          {dashboard.paused && <p role="status" className={`${hintClass} text-center`}>{pauseText(dashboard.paused, dashboard.error)}</p>}
        </div>
      )}
      {dashboard.status === "success" && dashboard.data && (
        <>
          {dashboard.error !== undefined && (
            <p role="alert" className="rounded-card border border-marka bg-marka-tint p-4 text-sm wrap-anywhere text-accent-ink-text">
              Gagal memperbarui angka: {describeAdminError(dashboard.error).message} Angka di bawah adalah hasil terakhir.
            </p>
          )}
          <StatsSections
            stats={dashboard.data.stats}
            categories={categories.data?.data ?? []}
            pending={dashboard.data.pending}
          />
          <RepeatLocationsSection rows={dashboard.data.repeatLocations} windowDays={Number(windowDays)} />
        </>
      )}
    </>
  );
}
