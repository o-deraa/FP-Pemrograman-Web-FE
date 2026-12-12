import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { ApiRequestError } from "../../../../api/client";
import { describeAdminError } from "../../api/errors";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { SelectField, TextField } from "../../components/fields";
import { ApiErrorState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { POLL_INTERVAL_MS, usePolling, type PollPause } from "../../hooks/usePolling";
import { formatDateTime, wibDayEnd, wibDayStart } from "../../utils/format";
import { REPORT_DISCLAIMER } from "../reports/reportText";
import { loadDashboard } from "./dashboardData";
import { RepeatLocationsSection, StatsSections } from "./DashboardSections";

const TITLE = "Dasbor";
const DESCRIPTION = `Ringkasan laporan dan operasional dari server. ${REPORT_DISCLAIMER}`;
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
    return `Server meminta jeda${seconds ? ` ${seconds} detik` : ""}; pembaruan otomatis dilanjutkan sesudahnya.`;
  }
  return `Diperbarui otomatis tiap ${POLL_INTERVAL_MS / 1000} detik saat tab aktif.`;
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

  return (
    <>
      <AdminPageHeader title={TITLE} description={DESCRIPTION} />
      <form aria-label="Filter dashboard" className="mb-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-5" onSubmit={(e) => e.preventDefault()}>
        <SelectField
          label="Kategori" value={categoryId} onChange={(v) => set("categoryId", v)}
          options={[{ value: "", label: "Semua kategori" }, ...(categories.data?.data ?? []).map((c) => ({ value: c.id, label: c.isActive ? c.name : `${c.name} (nonaktif)` }))]}
        />
        <SelectField
          label="Lokasi parkir" value={locationId} onChange={(v) => set("locationId", v)}
          options={[{ value: "", label: "Semua lokasi" }, ...(locations.data?.data ?? []).map((l) => ({ value: l.id, label: `${l.name} (${l.code})` }))]}
        />
        <TextField label="Dibuat dari tanggal" type="date" value={from} max={to || undefined} onChange={(v) => set("from", v)} />
        <TextField label="Dibuat sampai tanggal" type="date" value={to} min={from || undefined} error={rangeError} onChange={(v) => set("to", v)} />
        <SelectField
          label="Jendela lokasi berulang" value={windowDays} onChange={(v) => set("windowDays", v)}
          options={WINDOWS.map((w) => ({ value: w, label: `${w} hari` }))}
        />
      </form>
      <p className="mb-4 text-xs text-kapur-500">
        Rentang tanggal mengikuti waktu laporan dibuat, bukan waktu kejadian. Jendela hari hanya untuk daftar lokasi berulang.
      </p>

      {dashboard.status === "idle" && <p role="status" className="text-sm text-kapur-700">Perbaiki rentang tanggal untuk memuat angka.</p>}
      {dashboard.status === "loading" && <LoadingState label="Memuat dashboard…" />}
      {dashboard.status === "error" && (
        <div className="space-y-3">
          {/* While the server asks to wait, a retry button would do nothing. */}
          <ApiErrorState error={dashboard.error} onRetry={waiting ? undefined : dashboard.reload} />
          {dashboard.paused && <p role="status" className="text-center text-sm text-kapur-700">{pauseText(dashboard.paused, dashboard.error)}</p>}
        </div>
      )}
      {dashboard.status === "success" && dashboard.data && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={buttonClass.secondary} onClick={dashboard.reload} disabled={dashboard.running || waiting}>Muat ulang</button>
            <p className="text-sm text-kapur-500">
              {dashboard.updatedAt && <>Terakhir diperbarui {formatDateTime(new Date(dashboard.updatedAt).toISOString())}. </>}
              {pauseText(dashboard.paused, dashboard.error)}
            </p>
            {dashboard.running && <p role="status" className="text-sm text-kapur-500">Memperbarui angka…</p>}
          </div>
          {dashboard.error !== undefined && (
            <p role="alert" className="rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-3 text-sm wrap-anywhere text-st-ditinjau-fg">
              Gagal memperbarui angka: {describeAdminError(dashboard.error).message} Angka di bawah adalah hasil terakhir.
            </p>
          )}
          <StatsSections stats={dashboard.data.stats} categories={categories.data?.data ?? []} />
          <RepeatLocationsSection rows={dashboard.data.repeatLocations} windowDays={Number(windowDays)} />
        </div>
      )}
    </>
  );
}
