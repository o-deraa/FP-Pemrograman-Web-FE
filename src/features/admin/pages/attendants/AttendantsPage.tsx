import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import type { Attendant } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import type { ListAttendantsQuery } from "../../api/types";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { ActiveBadge, CardStatusBadge } from "../../components/badges";
import { CardShell } from "../../components/cards";
import { FlashMessage } from "../../components/FlashMessage";
import { SelectField, TextField } from "../../components/fields";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass, codeClass, linkClass, tdClass, thClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { useListParams } from "../../hooks/useListParams";
import { ADMIN_PATHS } from "../../paths";
import { cardStatusLabel } from "./attendantText";
import { AttendantProfileDialog } from "./AttendantDialogs";

const PAGE_SIZE = 10;
const CODE_MAX = 64;
const LOCATION_OPTION_LIMIT = 100;
const EXTRA_KEYS = ["code", "locationId"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PAGE_TITLE = "Juru parkir";
const PAGE_DESCRIPTION = "Data juru parkir simulasi beserta KTA dan penempatannya.";

export function AttendantsPage() {
  const gateway = useAdminGateway();
  if (!gateway) {
    return (
      <>
        <AdminPageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
        <GatewayMissingState />
      </>
    );
  }
  return <AttendantsContent gateway={gateway} />;
}

function AttendantsContent({ gateway }: { gateway: AdminGateway }) {
  const { q, page, extras, setSearch, setPage, setExtra, reset } = useListParams<"semua", (typeof EXTRA_KEYS)[number]>(
    ["semua"], "semua", { extraKeys: EXTRA_KEYS },
  );
  const code = extras.code.slice(0, CODE_MAX);
  const locationId = UUID.test(extras.locationId) ? extras.locationId : "";
  const [creating, setCreating] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  const locations = useAsyncData(useCallback(
    (signal: AbortSignal) => gateway.locations.list({ page: 1, limit: LOCATION_OPTION_LIMIT }, { signal }), [gateway],
  ));

  const loader = useCallback(async (signal: AbortSignal) => {
    const query: ListAttendantsQuery = {
      ...(code ? { code } : {}),
      ...(q ? { name: q } : {}),
      ...(locationId ? { locationId } : {}),
      page,
      limit: PAGE_SIZE,
    };
    return { query, response: await gateway.attendants.list(query, { signal }) };
  }, [gateway, code, q, locationId, page]);
  const list = useAsyncData(loader);

  const { reload } = list;
  const onSuccess = useCallback((message: string) => {
    setCreating(false);
    setFlash(message);
    reload();
  }, [reload]);
  const confirmAction = useConfirmAction(onSuccess);

  const items = list.data?.response.data ?? [];
  const pagination = list.data?.response.meta.pagination;
  const shownQuery = list.data?.query;
  const narrowed = Boolean(shownQuery?.code || shownQuery?.name || shownQuery?.locationId);
  const hasData = list.status === "success" && list.data !== undefined;

  function askCreate(body: { code: string; name: string }) {
    confirmAction.ask({
      title: "Simpan juru parkir baru?",
      confirmLabel: "Simpan juru parkir",
      description: (
        <>
          <p>Juru parkir <strong>{body.name}</strong> dengan kode <strong>{body.code}</strong> akan ditambahkan.</p>
          <p className="mt-2">Juru parkir baru belum memiliki KTA maupun penempatan. Data ini simulasi.</p>
        </>
      ),
      run: async () => {
        const res = await gateway.attendants.create(body);
        return `Juru parkir "${res.data.name}" ditambahkan.`;
      },
    });
  }

  function renderCard(attendant: Attendant) {
    return (
      <tr key={attendant.id} className="hover:bg-road-white/60">
        <th scope="row" className="px-4 py-3.5 text-left align-middle">
          <Link
            to={ADMIN_PATHS.attendantDetail(attendant.id)}
            state={{ queueSearch: "" }}
            className={`${linkClass} text-sm`}
          >
            {attendant.name}
          </Link>
          <span className={`${codeClass} mt-1 block w-fit`}>{attendant.code}</span>
        </th>
        <td className={tdClass}><ActiveBadge isActive={attendant.isActive} /></td>
        <td className={tdClass}><CardStatusBadge status={attendant.cardStatus} /></td>
        <td className={tdClass}>
          {attendant.currentLocations.length === 0
            ? <span className="text-ink-muted">—</span>
            : attendant.currentLocations.map((location) => location.name).join(", ")}
        </td>
      </tr>
    );
  }

  return (
    <>
      <AdminPageHeader
        title={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        actions={(
          <button type="button" className={buttonClass.primary} disabled={!hasData} onClick={() => setCreating(true)}>
            Tambah juru parkir
          </button>
        )}
      />
      <FlashMessage message={flash} onDismiss={() => setFlash(null)} />

      <CardShell>
        <form
          role="search"
          aria-label="Cari juru parkir"
          className="grid gap-3 border-b border-rule p-5 md:grid-cols-2 lg:grid-cols-4 lg:items-end"
          onSubmit={(event) => { event.preventDefault(); }}
        >
          <TextField
            label="Kode juru parkir"
            value={code}
            maxLength={CODE_MAX}
            placeholder="Contoh JKR-001"
            onChange={(value) => setExtra("code", value)}
          />
          <TextField
            label="Nama"
            value={q}
            placeholder="Sebagian nama"
            onChange={(value) => setSearch(value)}
          />
          <SelectField
            label="Lokasi penempatan"
            value={locationId}
            onChange={(value) => setExtra("locationId", value)}
            options={[
              { value: "", label: locations.status === "error" ? "Semua (daftar gagal dimuat)" : "Semua lokasi" },
              ...(locations.data?.data ?? []).map((l) => ({ value: l.id, label: `${l.name} (${l.code})` })),
            ]}
            hint={(locations.data?.meta.pagination.total ?? 0) > LOCATION_OPTION_LIMIT
              ? `Hanya ${LOCATION_OPTION_LIMIT} lokasi pertama dapat dipilih.` : undefined}
          />
          <div className="flex gap-2 lg:justify-end">
            {(code || q || locationId) && (
              <button type="button" className={buttonClass.secondary} onClick={reset}>Hapus filter</button>
            )}
          </div>
        </form>

        {list.status === "loading" && <div className="p-5"><LoadingState label="Memuat jukir…" /></div>}
        {list.status === "error" && <div className="p-5"><ApiErrorState error={list.error} onRetry={list.reload} /></div>}
        {hasData && list.refreshing && (
          <p role="status" className="px-5 pt-4 text-xs text-ink-muted">Memperbarui daftar…</p>
        )}
        {hasData && pagination && pagination.total === 0 && (
          <div className="p-5">
            {narrowed
              ? (
                <EmptyState
                  title="Tidak ada juru parkir yang cocok"
                  actions={<button type="button" className={buttonClass.secondary} onClick={reset}>Hapus filter</button>}
                >
                  Tidak ada juru parkir yang sesuai dengan kode, nama, atau lokasi yang dipilih.
                </EmptyState>
              )
              : <EmptyState title="Belum ada juru parkir">Tambahkan juru parkir pertama dengan tombol "Tambah juru parkir".</EmptyState>}
          </div>
        )}
        {hasData && pagination && pagination.total > 0 && items.length === 0 && (
          <div className="p-5">
            <EmptyState
              title="Halaman ini kosong"
              actions={<button type="button" className={buttonClass.secondary} onClick={() => setPage(1)}>Ke halaman 1</button>}
            >
              Tidak ada data di halaman {pagination.page}. Jumlah juru parkir mungkin sudah berubah.
            </EmptyState>
          </div>
        )}
        {hasData && pagination && items.length > 0 && (
          <>
            <ul className="divide-y divide-rule lg:hidden">
              {items.map((attendant) => (
                <li key={attendant.id} className="p-4">
                  <Link
                    to={ADMIN_PATHS.attendantDetail(attendant.id)}
                    state={{ queueSearch: "" }}
                    className={`${linkClass} text-sm`}
                  >
                    {attendant.name}
                  </Link>
                  <span className={`${codeClass} mt-1 block w-fit`}>{attendant.code}</span>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <ActiveBadge isActive={attendant.isActive} />
                    <CardStatusBadge status={attendant.cardStatus} />
                  </div>
                  <p className="mt-2 text-xs text-ink-muted">
                    {attendant.currentLocations.length === 0
                      ? "—"
                      : attendant.currentLocations.map((location) => location.name).join(", ")}
                  </p>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto lg:block" aria-busy={list.refreshing || undefined}>
              <table className="min-w-full divide-y divide-rule text-sm">
                <caption className="sr-only">
                  Daftar juru parkir, halaman {pagination.page} dari {Math.max(pagination.totalPages, 1)}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={thClass}>Juru parkir</th>
                    <th scope="col" className={thClass}>Status</th>
                    <th scope="col" className={thClass}>KTA terbaru</th>
                    <th scope="col" className={thClass}>Penempatan berjalan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">{items.map(renderCard)}</tbody>
              </table>
            </div>
            <div className="border-t border-rule px-5 py-4">
              <Pagination label="Halaman daftar juru parkir" pagination={pagination} onPageChange={setPage} />
            </div>
          </>
        )}
      </CardShell>

      <AttendantProfileDialog
        target={creating ? { mode: "create" } : null}
        onClose={() => setCreating(false)}
        onCreate={askCreate}
        onUpdate={() => undefined}
      />
      {confirmAction.dialog}
    </>
  );
}
