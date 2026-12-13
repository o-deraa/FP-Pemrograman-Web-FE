import { useCallback, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { REPORT_LABELS, REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import type { ListAdminReportsQuery } from "../../api/types";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { TextField } from "../../components/fields";
import { ListToolbar, type ExtraFilter } from "../../components/ListToolbar";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useListParams } from "../../hooks/useListParams";
import { ADMIN_PATHS } from "../../paths";
import { focusRing } from "../../components/ui";
import { formatDateTime, wibDayEnd, wibDayStart } from "../../utils/format";
import type { QueueLinkState } from "./ReportDetailPage";
import { REJECTION_REASON_LABELS, REPORT_DISCLAIMER, ReportStatusBadge } from "./reportText";

/** "perlu-ditindak" = DIAJUKAN and DITINJAU, sent as one comma-separated `status`. */
type QueueFilter = "perlu-ditindak" | "semua" | ReportStatus;
const ACTION_NEEDED: ReportStatus[] = ["DIAJUKAN", "DITINJAU"];
const FILTERS: readonly QueueFilter[] = ["perlu-ditindak", "semua", ...REPORT_STATUSES];
const FILTER_OPTIONS: readonly { value: QueueFilter; label: string }[] = [
  { value: "perlu-ditindak", label: "Perlu ditindak" },
  { value: "semua", label: "Semua status" },
  ...REPORT_STATUSES.map((status) => ({ value: status, label: REPORT_LABELS[status] })),
];
const EXTRA_KEYS = ["categoryId", "locationId", "occurredFrom", "occurredTo"] as const;

/**
 * The page shows times in WIB, so the date filters are WIB calendar days too. Both
 * bounds are inclusive; the backend rejects a reversed range, which the page never sends.
 */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const PAGE_SIZE = 10;
/** The location filter offers at most one page of locations (the API maximum). */
const LOCATION_OPTION_LIMIT = 100;
const SEARCH_MAX = 100;
/** Ids from the URL are only sent when they look like a UUID; otherwise the filter is ignored. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * `publishLocation` is the stored intent to publish the location, not proof that the point is
 * visible: approval and a publishable status are also required. The label says intent only.
 */
function PublicationIntent({ requested }: { requested: boolean }) {
  return (
    <span
      title="Niat publikasi lokasi, bukan jaminan tampil. Titik tampil setelah disetujui dan berstatus sah."
      className={`inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold ${
        requested ? "bg-st-selesai-bg text-st-selesai-fg" : "bg-kapur-100 text-kapur-700"}`}
    >
      {requested ? "Diminta terbit" : "Tidak diminta"}
    </span>
  );
}

const PAGE_TITLE = "Antrean laporan";
const PAGE_DESCRIPTION = "Laporan dugaan pelanggaran dari masyarakat. Buka laporan untuk meninjau, memverifikasi, atau menolak.";

export function ReportsQueuePage() {
  const gateway = useAdminGateway();
  if (!gateway) {
    return (
      <>
        <AdminPageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
        <GatewayMissingState />
      </>
    );
  }
  return <QueueContent gateway={gateway} />;
}

function QueueContent({ gateway }: { gateway: AdminGateway }) {
  const { q, filter, page, extras, setSearch, setFilter, setPage, setExtra, reset } =
    useListParams<QueueFilter, (typeof EXTRA_KEYS)[number]>(FILTERS, "perlu-ditindak", { extraKeys: EXTRA_KEYS });
  const search = q.slice(0, SEARCH_MAX);
  // Passed to detail links, so "Kembali ke antrean" restores filters and page.
  const linkState: QueueLinkState = { queueSearch: useLocation().search };
  const categoryId = UUID.test(extras.categoryId) ? extras.categoryId : "";
  const locationId = UUID.test(extras.locationId) ? extras.locationId : "";
  // Only real `yyyy-mm-dd` values reach the API; anything else in the URL is ignored.
  const occurredFrom = DATE_ONLY.test(extras.occurredFrom) ? extras.occurredFrom : "";
  const occurredTo = DATE_ONLY.test(extras.occurredTo) ? extras.occurredTo : "";
  const rangeError = occurredFrom !== "" && occurredTo !== "" && occurredFrom > occurredTo
    ? "Tanggal awal tidak boleh setelah tanggal akhir."
    : "";

  // Names for filters and the table. Failing here does not block the queue.
  const categories = useAsyncData(useCallback((signal: AbortSignal) => gateway.categories.list({ signal }), [gateway]));
  const locations = useAsyncData(useCallback(
    (signal: AbortSignal) => gateway.locations.list({ page: 1, limit: LOCATION_OPTION_LIMIT }, { signal }), [gateway],
  ));
  const teams = useAsyncData(useCallback((signal: AbortSignal) => gateway.teams.list({ signal }), [gateway]));
  const categoryNames = useMemo(
    () => new Map((categories.data?.data ?? []).map((c) => [c.id, c.name])), [categories.data],
  );
  const locationNames = useMemo(
    () => new Map((locations.data?.data ?? []).map((l) => [l.id, l.name])), [locations.data],
  );
  const teamNames = useMemo(
    () => new Map((teams.data?.data ?? []).map((t) => [t.id, t.name])), [teams.data],
  );
  /** A linked id with no matching record still renders: the row is never hidden by a lookup miss. */
  const locationLabel = (id: string | null) =>
    id === null ? "Tidak ditautkan" : locationNames.get(id) ?? "Lokasi tidak tersedia";
  const teamLabel = (id: string | null) =>
    id === null ? "Belum ditugaskan" : teamNames.get(id) ?? "Tim tidak tersedia";

  const loader = useCallback(async (signal: AbortSignal) => {
    const query: ListAdminReportsQuery = {
      ...(search ? { search } : {}),
      ...(filter === "perlu-ditindak" ? { status: ACTION_NEEDED } : filter === "semua" ? {} : { status: [filter] }),
      ...(categoryId ? { categoryId } : {}),
      ...(locationId ? { locationId } : {}),
      ...(occurredFrom ? { occurredFrom: wibDayStart(occurredFrom) } : {}),
      ...(occurredTo ? { occurredTo: wibDayEnd(occurredTo) } : {}),
      page,
      limit: PAGE_SIZE,
    };
    return { query, response: await gateway.reports.list(query, { signal }) };
  }, [gateway, search, filter, categoryId, locationId, occurredFrom, occurredTo, page]);
  // A reversed range sends nothing: `null` keeps the list idle until the dates are fixed.
  const list = useAsyncData(rangeError ? null : loader);

  const hasData = list.status === "success" && list.data !== undefined;
  const items = list.data?.response.data ?? [];
  const pagination = list.data?.response.meta.pagination;
  const shownQuery = list.data?.query;
  const narrowed = Boolean(
    shownQuery?.search || shownQuery?.categoryId || shownQuery?.locationId || shownQuery?.occurredFrom || shownQuery?.occurredTo,
  );
  const onlyActionNeeded = shownQuery?.status?.join(",") === ACTION_NEEDED.join(",");
  const allStatuses = shownQuery !== undefined && shownQuery.status === undefined;

  const extraFilters: ExtraFilter[] = [
    {
      label: "Kategori",
      value: categoryId,
      onChange: (value) => setExtra("categoryId", value),
      options: [
        { value: "", label: categories.status === "error" ? "Semua (daftar gagal dimuat)" : "Semua kategori" },
        ...(categories.data?.data ?? []).map((c) => ({ value: c.id, label: c.isActive ? c.name : `${c.name} (nonaktif)` })),
      ],
    },
    {
      label: "Lokasi parkir",
      value: locationId,
      onChange: (value) => setExtra("locationId", value),
      options: [
        { value: "", label: locations.status === "error" ? "Semua (daftar gagal dimuat)" : "Semua lokasi" },
        ...(locations.data?.data ?? []).map((l) => ({ value: l.id, label: `${l.name} (${l.code})` })),
      ],
      hint: (locations.data?.meta.pagination.total ?? 0) > LOCATION_OPTION_LIMIT
        ? `Hanya ${LOCATION_OPTION_LIMIT} lokasi pertama yang bisa dipilih.`
        : undefined,
    },
  ];

  return (
    <>
      <AdminPageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
      <ListToolbar
        searchLabel="Cari laporan"
        searchPlaceholder="Judul atau kode laporan"
        searchMaxLength={SEARCH_MAX}
        query={q}
        onSearch={setSearch}
        filterLabel="Status"
        filter={filter}
        filterOptions={FILTER_OPTIONS}
        onFilterChange={setFilter}
        extraFilters={extraFilters}
        note={(
          <>
            {REPORT_DISCLAIMER} "Perlu ditindak" berarti berstatus Diajukan atau Ditinjau. Pencarian mencakup judul, kode laporan, dan teks publik (bukan uraian asli pelapor).
            Pencarian, filter, dan halaman diproses di server; urutan mengikuti server (laporan terbaru lebih dulu).
          </>
        )}
      />

      <fieldset className="mb-4 rounded-card border border-kapur-200 bg-kapur-0 p-4">
        <legend className="px-1 text-sm font-medium text-kapur-900">Waktu kejadian</legend>
        <div className="grid gap-3 md:grid-cols-2">
          <TextField
            label="Dari tanggal"
            type="date"
            value={occurredFrom}
            max={occurredTo || undefined}
            onChange={(value) => setExtra("occurredFrom", value)}
            hint="WIB, batas awal inklusif."
            error={rangeError || undefined}
          />
          <TextField
            label="Sampai tanggal"
            type="date"
            value={occurredTo}
            min={occurredFrom || undefined}
            onChange={(value) => setExtra("occurredTo", value)}
            hint="WIB, batas akhir inklusif."
            error={rangeError || undefined}
          />
        </div>
        {(occurredFrom || occurredTo) && (
          <button
            type="button"
            className={`mt-3 ${buttonClass.secondary}`}
            onClick={() => {
              setExtra("occurredFrom", "");
              setExtra("occurredTo", "");
            }}
          >
            Hapus filter tanggal
          </button>
        )}
      </fieldset>

      {list.status === "loading" && <LoadingState label="Memuat antrean laporan…" />}
      {list.status === "error" && <ApiErrorState error={list.error} onRetry={list.reload} />}
      {hasData && list.refreshing && <p role="status" className="mb-2 text-sm text-kapur-500">Memperbarui daftar…</p>}
      {hasData && pagination && pagination.total === 0 && (
        !narrowed && allStatuses ? (
          <EmptyState title="Belum ada laporan">Belum ada laporan dari masyarakat.</EmptyState>
        ) : narrowed || !onlyActionNeeded ? (
          <EmptyState
            title="Tidak ada laporan yang cocok"
            actions={<button type="button" className={buttonClass.secondary} onClick={reset}>Kembali ke "Perlu ditindak"</button>}
          >
            Tidak ada laporan yang sesuai dengan pencarian atau filter saat ini.
          </EmptyState>
        ) : (
          <EmptyState
            title="Tidak ada laporan yang perlu ditindak"
            actions={<button type="button" className={buttonClass.secondary} onClick={() => setFilter("semua")}>Tampilkan semua status</button>}
          >
            Belum ada laporan berstatus Diajukan atau Ditinjau.
          </EmptyState>
        )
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
          <ul className="space-y-2 md:hidden">
            {items.map((report) => (
              <li key={report.id} className="rounded-card border border-kapur-200 bg-kapur-0 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={ADMIN_PATHS.reportDetail(report.id)}
                    state={linkState}
                    className={`font-mono text-xs font-medium text-laut-700 underline underline-offset-2 ${focusRing}`}
                  >
                    {report.publicCode}
                  </Link>
                  <ReportStatusBadge status={report.status} />
                </div>
                <Link
                  to={ADMIN_PATHS.reportDetail(report.id)}
                  state={linkState}
                  className="mt-1.5 block font-medium text-kapur-900 hover:text-laut-700"
                >
                  {report.title}
                </Link>
                <p className="mt-1 text-xs text-kapur-500">
                  {categoryNames.get(report.categoryId) ?? "Kategori tidak dikenal"}
                  {report.duplicateOfReportId ? " · Duplikat" : ""}
                </p>
                <p className="mt-1 text-xs text-kapur-500">
                  {locationLabel(report.parkingLocationId)} · {teamLabel(report.teamId)}
                </p>
                <p className="mt-1 text-xs text-kapur-500">
                  Kejadian {formatDateTime(report.occurredAt)} · Diajukan {formatDateTime(report.createdAt)}
                </p>
                <PublicationIntent requested={report.publishLocation} />
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-card border border-kapur-200 bg-kapur-0 md:block" aria-busy={list.refreshing || undefined}>
            <table className="min-w-full divide-y divide-kapur-200 text-sm">
              <caption className="sr-only">
                Antrean laporan dugaan pelanggaran, halaman {pagination.page} dari {Math.max(pagination.totalPages, 1)}
              </caption>
              <thead className="bg-kapur-25 text-left text-kapur-700">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Kode</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Judul dan kategori</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Lokasi</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Penugasan</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Niat publikasi</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Kejadian</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Diajukan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kapur-200">
                {items.map((report) => (
                  <tr key={report.id} className="hover:bg-kapur-100">
                    <th scope="row" className="whitespace-nowrap px-4 py-3 text-left font-normal">
                      <Link
                        to={ADMIN_PATHS.reportDetail(report.id)}
                        state={linkState}
                        className={`font-mono text-xs font-medium text-laut-700 underline underline-offset-2 ${focusRing}`}
                      >
                        {report.publicCode}
                      </Link>
                    </th>
                    <td className="min-w-56 px-4 py-3">
                      <Link to={ADMIN_PATHS.reportDetail(report.id)} state={linkState} className="font-medium text-kapur-900 hover:text-laut-700">
                        {report.title}
                      </Link>
                      <span className="mt-0.5 block text-xs text-kapur-500">
                        {categoryNames.get(report.categoryId) ?? "Kategori tidak dikenal"}
                      </span>
                      {report.duplicateOfReportId && (
                        <span className="mt-1 inline-flex h-5 items-center rounded-full bg-st-ditolak-bg px-2 text-[11px] font-semibold text-st-ditolak-fg">
                          Duplikat
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <ReportStatusBadge status={report.status} />
                      {report.rejectionReason && (
                        <span className="mt-1 block text-xs text-kapur-500">{REJECTION_REASON_LABELS[report.rejectionReason]}</span>
                      )}
                    </td>
                    <td className="min-w-40 px-4 py-3 text-kapur-700">{locationLabel(report.parkingLocationId)}</td>
                    <td className="min-w-40 px-4 py-3 text-kapur-700">{teamLabel(report.teamId)}</td>
                    <td className="px-4 py-3"><PublicationIntent requested={report.publishLocation} /></td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDateTime(report.occurredAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDateTime(report.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-kapur-500">
            Niat publikasi hanya menandai permintaan menampilkan lokasi. Titik baru tampil di peta publik
            setelah disetujui admin dan berstatus yang sah.
          </p>
          <Pagination label="Halaman antrean laporan" pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </>
  );
}
