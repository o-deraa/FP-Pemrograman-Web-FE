import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import type { ListAdminReportsQuery } from "../../api/types";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { CardShell } from "../../components/cards";
import { SelectField, TextField } from "../../components/fields";
import { Icon } from "../../components/icons";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { surfaceClass, buttonClass, codeClass, focusRing, hintClass, tdClass, thClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useListParams } from "../../hooks/useListParams";
import { ADMIN_PATHS } from "../../paths";
import { formatDateTime, wibDayEnd, wibDayStart } from "../../utils/format";
import type { QueueLinkState } from "./ReportDetailPage";
import { DEFAULT_QUEUE_FILTER, QUEUE_FILTERS, QUEUE_TABS, statusesForFilter, tabForFilter } from "./queueFilters";
import { REJECTION_REASON_LABELS, ReportStatusBadge } from "./reportText";

const EXTRA_KEYS = ["categoryId", "locationId", "occurredFrom", "occurredTo"] as const;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE_SIZE = 10;
const LOCATION_OPTION_LIMIT = 100;
const SEARCH_MAX = 100;
/** Queued reports at or past verification may be published, so the chip appears there. */
const PUBLISHABLE: readonly string[] = ["TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI", "SELESAI"];

const PAGE_TITLE = "Antrean laporan";

export function ReportsQueuePage() {
  const gateway = useAdminGateway();
  if (!gateway) {
    return (
      <>
        <AdminPageHeader title={PAGE_TITLE} />
        <GatewayMissingState />
      </>
    );
  }
  return <QueueContent gateway={gateway} />;
}

/** Counts for the tabs, so the admin can see where the work is without opening each one. */
type TabCounts = Partial<Record<string, number>>;

function QueueContent({ gateway }: { gateway: AdminGateway }) {
  const { q, filter, page, extras, setSearch, setFilter, setPage, setExtra, reset } =
    useListParams<string, (typeof EXTRA_KEYS)[number]>(QUEUE_FILTERS, DEFAULT_QUEUE_FILTER, { extraKeys: EXTRA_KEYS });
  const activeTab = tabForFilter(filter);
  const linkState: QueueLinkState = { queueSearch: useLocation().search };

  const [searchDraft, setSearchDraft] = useState(q);
  useEffect(() => setSearchDraft(q), [q]);

  const categoryId = UUID.test(extras.categoryId) ? extras.categoryId : "";
  const locationId = UUID.test(extras.locationId) ? extras.locationId : "";
  const occurredFrom = DATE_ONLY.test(extras.occurredFrom) ? extras.occurredFrom : "";
  const occurredTo = DATE_ONLY.test(extras.occurredTo) ? extras.occurredTo : "";
  const rangeError = occurredFrom !== "" && occurredTo !== "" && occurredFrom > occurredTo
    ? "Tanggal awal tidak boleh setelah tanggal akhir."
    : "";

  const categories = useAsyncData(useCallback((signal: AbortSignal) => gateway.categories.list({ signal }), [gateway]));
  const locations = useAsyncData(useCallback(
    (signal: AbortSignal) => gateway.locations.list({ page: 1, limit: LOCATION_OPTION_LIMIT }, { signal }), [gateway],
  ));
  const categoryNames = useMemo(
    () => new Map((categories.data?.data ?? []).map((c) => [c.id, c.name])), [categories.data],
  );
  const locationNames = useMemo(
    () => new Map((locations.data?.data ?? []).map((l) => [l.id, l.name])), [locations.data],
  );

  const search = q.slice(0, SEARCH_MAX);
  const common = useMemo<Omit<ListAdminReportsQuery, "page" | "limit">>(() => ({
    ...(search ? { search } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(locationId ? { locationId } : {}),
    ...(occurredFrom ? { occurredFrom: wibDayStart(occurredFrom) } : {}),
    ...(occurredTo ? { occurredTo: wibDayEnd(occurredTo) } : {}),
  }), [search, categoryId, locationId, occurredFrom, occurredTo]);

  const loader = useCallback(async (signal: AbortSignal) => {
    const statuses = statusesForFilter(filter);
    const query: ListAdminReportsQuery = { ...common, ...(statuses ? { status: [...statuses] } : {}), page, limit: PAGE_SIZE };
    return { query, response: await gateway.reports.list(query, { signal }) };
  }, [gateway, common, filter, page]);
  const list = useAsyncData(rangeError ? null : loader);

  // One `limit=1` request per tab: the total is all the tabs need.
  const countLoader = useCallback(async (signal: AbortSignal): Promise<TabCounts> => {
    const totals = await Promise.all(QUEUE_TABS.map(async (tab) => {
      const statuses = statusesForFilter(tab.id);
      const query: ListAdminReportsQuery = { ...common, ...(statuses ? { status: [...statuses] } : {}), page: 1, limit: 1 };
      const response = await gateway.reports.list(query, { signal });
      return [tab.id, response.meta.pagination.total] as const;
    }));
    return Object.fromEntries(totals);
  }, [gateway, common]);
  const counts = useAsyncData(rangeError ? null : countLoader);

  const hasData = list.status === "success" && list.data !== undefined;
  const items = list.data?.response.data ?? [];
  const pagination = list.data?.response.meta.pagination;
  const total = pagination?.total;
  const narrowed = Object.keys(common).length > 0;
  const advancedActive = [categoryId, locationId, occurredFrom, occurredTo].filter(Boolean).length;
  const sectionRef = useRef<HTMLElement>(null);

  return (
    <>
      <AdminPageHeader
        title={PAGE_TITLE}
        meta={total !== undefined ? (
          <span className="tabular-nums">
            {items.length} dari {total} laporan
            {list.refreshing ? " · memperbarui…" : ""}
          </span>
        ) : undefined}
      />

      <div className={`${surfaceClass} divide-y divide-rule`}>
        <div className="flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
          <form
            className="flex flex-1 items-center gap-2"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchDraft);
            }}
          >
            <label htmlFor="queue-search" className="sr-only">Cari laporan</label>
            <div className="relative flex-1">
              <Icon name="search" size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" />
              <input
                id="queue-search"
                type="search"
                value={searchDraft}
                maxLength={SEARCH_MAX}
                placeholder="Judul atau kode laporan"
                onChange={(event) => setSearchDraft(event.target.value)}
                className={`block w-full rounded-control border border-ink-muted bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted/70 focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15 ${focusRing}`}
              />
            </div>
            <button type="submit" className={buttonClass.secondary}>Cari</button>
            {search && (
              <button
                type="button"
                className={buttonClass.ghost}
                onClick={() => { setSearchDraft(""); setSearch(""); }}
              >
                Hapus
                <span className="sr-only"> pencarian</span>
              </button>
            )}
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-1 px-3 py-2" role="tablist" aria-label="Status laporan">
          {QUEUE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const count = counts.data?.[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`inline-flex min-h-9 items-center gap-2 rounded-control border px-3 text-sm whitespace-nowrap transition-colors ${focusRing} ${
                  active
                    ? "border-asphalt bg-asphalt font-medium text-on-chrome"
                    : "border-transparent text-ink-muted hover:border-rule hover:bg-road-white hover:text-ink"}`}
              >
                {tab.label}
                {count !== undefined && (
                  <span className={`text-xs tabular-nums ${active ? "text-on-chrome/70" : "text-ink-muted"}`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>

        <details className="group" open={advancedActive > 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
            <Icon name="filter" size={15} className="text-ink-muted" />
            Filter lanjutan
            {advancedActive > 0 && (
              <span className="rounded-full bg-marka px-2 py-0.5 text-xs font-semibold tabular-nums text-on-accent">{advancedActive}</span>
            )}
            <Icon name="chevronDown" size={15} className="ml-auto text-ink-muted transition-transform group-open:rotate-180" />
          </summary>
          <div className="grid grid-cols-1 gap-3 border-t border-rule p-4 sm:grid-cols-2 lg:grid-cols-4">
            <SelectField
              label="Kategori"
              value={categoryId}
              onChange={(value) => setExtra("categoryId", value)}
              options={[
                { value: "", label: categories.status === "error" ? "Semua (daftar gagal dimuat)" : "Semua kategori" },
                ...(categories.data?.data ?? []).map((c) => ({ value: c.id, label: c.isActive ? c.name : `${c.name} (nonaktif)` })),
              ]}
            />
            <SelectField
              label="Lokasi parkir"
              value={locationId}
              onChange={(value) => setExtra("locationId", value)}
              options={[
                { value: "", label: locations.status === "error" ? "Semua (daftar gagal dimuat)" : "Semua lokasi" },
                ...(locations.data?.data ?? []).map((l) => ({ value: l.id, label: `${l.name} (${l.code})` })),
              ]}
              hint={(locations.data?.meta.pagination.total ?? 0) > LOCATION_OPTION_LIMIT
                ? `Hanya ${LOCATION_OPTION_LIMIT} lokasi pertama yang bisa dipilih.`
                : undefined}
            />
            <TextField
              label="Kejadian dari tanggal (WIB)"
              type="date"
              value={occurredFrom}
              max={occurredTo || undefined}
              onChange={(value) => setExtra("occurredFrom", value)}
              error={rangeError || undefined}
            />
            <TextField
              label="Kejadian sampai tanggal (WIB)"
              type="date"
              value={occurredTo}
              min={occurredFrom || undefined}
              onChange={(value) => setExtra("occurredTo", value)}
              error={rangeError || undefined}
            />
            {advancedActive > 0 && (
              <div className="sm:col-span-2 lg:col-span-4">
                <button
                  type="button"
                  className={buttonClass.secondary}
                  onClick={() => EXTRA_KEYS.forEach((key) => setExtra(key, ""))}
                >
                  Hapus filter lanjutan
                </button>
              </div>
            )}
          </div>
        </details>
      </div>

      <section ref={sectionRef}>
        {list.status === "idle" && (
          <p role="status" className={`${hintClass} px-1`}>{rangeError}</p>
        )}
        {list.status === "loading" && <LoadingState label="Memuat antrean laporan…" />}
        {list.status === "error" && <ApiErrorState error={list.error} onRetry={list.reload} />}
        {hasData && pagination && pagination.total === 0 && (
          <EmptyState
            title="Tidak ada laporan yang cocok"
            actions={<button type="button" className={buttonClass.secondary} onClick={reset}>Atur ulang filter</button>}
          >
            {narrowed
              ? "Tidak ada laporan yang sesuai dengan pencarian atau filter saat ini."
              : "Belum ada laporan berstatus ini."}
          </EmptyState>
        )}
        {hasData && pagination && pagination.total > 0 && items.length === 0 && (
          <EmptyState
            title="Halaman ini kosong"
            actions={<button type="button" className={buttonClass.secondary} onClick={() => setPage(1)}>Ke halaman 1</button>}
          >
            Tidak ada data di halaman {pagination.page}. Jumlah laporan mungkin sudah berubah.
          </EmptyState>
        )}
        {hasData && pagination && items.length > 0 && (
          <>
            <ul className="space-y-3 xl:hidden">
              {items.map((report) => {
                const category = categoryNames.get(report.categoryId);
                const location = report.parkingLocationId ? locationNames.get(report.parkingLocationId) : null;
                return (
                  <li key={report.id} className={`${surfaceClass} p-4`}>
                    <div className="flex items-center justify-between gap-2">
                      <Link to={ADMIN_PATHS.reportDetail(report.id)} state={linkState} className={`${codeClass} ${focusRing}`}>
                        {report.publicCode}
                      </Link>
                      <ReportStatusBadge status={report.status} />
                    </div>
                    <Link
                      to={ADMIN_PATHS.reportDetail(report.id)}
                      state={linkState}
                      className={`mt-2 block rounded-control text-sm font-medium text-ink hover:underline ${focusRing}`}
                    >
                      {report.title}
                    </Link>
                    <p className="mt-1 text-xs text-ink-muted">
                      {category ?? "—"}
                      {report.duplicateOfReportId ? " · Duplikat" : ""}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">{location ?? "—"}</p>
                    <p className="mt-1 text-xs tabular-nums text-ink-muted">
                      Kejadian {formatDateTime(report.occurredAt)} · Diajukan {formatDateTime(report.createdAt)}
                    </p>
                    {PUBLISHABLE.includes(report.status) && report.publishLocation && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-mangrove">
                        <Icon name="globe" size={13} />
                        Diminta terbit
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>

            <CardShell className="hidden xl:block">
              <div className="overflow-x-auto" aria-busy={list.refreshing || undefined}>
                <table className="min-w-full divide-y divide-rule text-sm">
                  <caption className="sr-only">
                    Antrean laporan dugaan, halaman {pagination.page} dari {Math.max(pagination.totalPages, 1)}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col" className={`${thClass} whitespace-nowrap`}>Kode</th>
                      <th scope="col" className={thClass}>Judul</th>
                      <th scope="col" className={thClass}>Status</th>
                      <th scope="col" className={thClass}>Lokasi</th>
                      <th scope="col" className={`${thClass} whitespace-nowrap`}>Kejadian</th>
                      <th scope="col" className={`${thClass} whitespace-nowrap`}>Diajukan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {items.map((report) => {
                      const category = categoryNames.get(report.categoryId);
                      const location = report.parkingLocationId ? locationNames.get(report.parkingLocationId) : null;
                      return (
                        <tr key={report.id} className="hover:bg-road-white/60">
                          <th scope="row" className="px-4 py-3 text-left align-middle font-normal whitespace-nowrap">
                            <Link to={ADMIN_PATHS.reportDetail(report.id)} state={linkState} className={`${codeClass} ${focusRing}`}>
                              {report.publicCode}
                            </Link>
                          </th>
                          <td className="px-4 py-3 align-middle">
                            <Link
                              to={ADMIN_PATHS.reportDetail(report.id)}
                              state={linkState}
                              className={`rounded-control font-medium text-ink hover:underline ${focusRing}`}
                            >
                              {report.title}
                            </Link>
                            <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                              {category ?? "—"}
                              {report.duplicateOfReportId && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-marka bg-marka-tint px-2 py-0.5 text-[11px] font-medium text-accent-ink-text">
                                  <Icon name="alert" size={11} />
                                  Duplikat
                                </span>
                              )}
                              {PUBLISHABLE.includes(report.status) && report.publishLocation && (
                                <span className="inline-flex items-center gap-1 text-mangrove">
                                  <Icon name="globe" size={12} />
                                  Diminta terbit
                                </span>
                              )}
                            </span>
                          </td>
                          <td className={tdClass}>
                            <ReportStatusBadge status={report.status} />
                            {report.rejectionReason && (
                              <span className="mt-1 block text-xs text-ink-muted">{REJECTION_REASON_LABELS[report.rejectionReason]}</span>
                            )}
                          </td>
                          <td className={`${tdClass} max-w-56 truncate`}>{location ?? "—"}</td>
                          <td className={`${tdClass} whitespace-nowrap tabular-nums`}>{formatDateTime(report.occurredAt)}</td>
                          <td className={`${tdClass} whitespace-nowrap tabular-nums`}>{formatDateTime(report.createdAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardShell>
            <Pagination label="Halaman antrean laporan" pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </section>
      <span className="sr-only" aria-live="polite">
        {hasData && total !== undefined ? `${items.length} dari ${total} laporan ditampilkan.` : ""}
      </span>
    </>
  );
}
