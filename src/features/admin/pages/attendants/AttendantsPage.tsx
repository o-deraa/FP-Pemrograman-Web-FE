import { useCallback, useId, useState } from "react";
import { Link } from "react-router-dom";
import type { Attendant } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import type { ListAttendantsQuery } from "../../api/types";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { ActiveBadge } from "../../components/badges";
import { FlashMessage } from "../../components/FlashMessage";
import { SelectField } from "../../components/fields";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass, focusRing } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { useListParams } from "../../hooks/useListParams";
import { ADMIN_PATHS } from "../../paths";
import { ATTENDANT_DISCLAIMER, cardStatusLabel } from "./attendantText";
import { AttendantProfileDialog } from "./AttendantDialogs";

const PAGE_SIZE = 10;
const CODE_MAX = 64;
const LOCATION_OPTION_LIMIT = 100;
const EXTRA_KEYS = ["code", "locationId"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PAGE_TITLE = "Juru parkir";
const PAGE_DESCRIPTION = "Data juru parkir simulasi beserta KTA dan penempatannya. Jukir tidak dapat dihapus, hanya dinonaktifkan.";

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
  const codeId = useId();
  const nameId = useId();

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
      title: "Simpan jukir baru?",
      confirmLabel: "Simpan jukir",
      description: (
        <>
          <p>Jukir <strong>{body.name}</strong> dengan kode <strong>{body.code}</strong> akan ditambahkan.</p>
          <p className="mt-2">Jukir baru belum memiliki KTA maupun penempatan. Data ini SIMULASI.</p>
        </>
      ),
      run: async () => {
        const res = await gateway.attendants.create(body);
        return `Jukir "${res.data.name}" ditambahkan.`;
      },
    });
  }

  function renderCard(attendant: Attendant) {
    return (
      <tr key={attendant.id}>
        <th scope="row" className="px-4 py-3 text-left font-normal">
          <Link to={ADMIN_PATHS.attendantDetail(attendant.id)} state={{ queueSearch: "" }} className="font-medium text-laut-700 underline">
            {attendant.name}
          </Link>
          <span className="mt-0.5 block text-xs text-kapur-500">{attendant.code}</span>
        </th>
        <td className="px-4 py-3"><ActiveBadge isActive={attendant.isActive} /></td>
        <td className="px-4 py-3">{cardStatusLabel(attendant.cardStatus)}</td>
        <td className="px-4 py-3">
          {attendant.currentLocations.length === 0
            ? <span className="text-kapur-500">Tidak ada penempatan berjalan</span>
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
            Tambah jukir
          </button>
        )}
      />
      <FlashMessage message={flash} onDismiss={() => setFlash(null)} />

      <form
        role="search"
        aria-label="Cari juru parkir"
        className="mb-4 grid gap-3 rounded-card border border-kapur-200 bg-kapur-0 p-4 md:grid-cols-2 lg:grid-cols-4 lg:items-end"
        onSubmit={(event) => { event.preventDefault(); }}
      >
        <div>
          <label htmlFor={codeId} className="block text-sm font-medium text-kapur-900">Kode jukir</label>
          <input
            id={codeId}
            value={code}
            maxLength={CODE_MAX}
            placeholder="Contoh JKR-001"
            onChange={(event) => setExtra("code", event.target.value)}
            className={`mt-1 block w-full rounded-control border border-kapur-300 bg-kapur-0 px-3 py-2 text-sm ${focusRing}`}
          />
        </div>
        <div>
          <label htmlFor={nameId} className="block text-sm font-medium text-kapur-900">Nama</label>
          <input
            id={nameId}
            value={q}
            placeholder="Sebagian nama"
            onChange={(event) => setSearch(event.target.value)}
            className={`mt-1 block w-full rounded-control border border-kapur-300 bg-kapur-0 px-3 py-2 text-sm ${focusRing}`}
          />
        </div>
        <SelectField
          label="Lokasi penempatan"
          value={locationId}
          onChange={(value) => setExtra("locationId", value)}
          options={[
            { value: "", label: locations.status === "error" ? "Semua (daftar gagal dimuat)" : "Semua lokasi" },
            ...(locations.data?.data ?? []).map((l) => ({ value: l.id, label: `${l.name} (${l.code})` })),
          ]}
          hint={(locations.data?.meta.pagination.total ?? 0) > LOCATION_OPTION_LIMIT
            ? `Hanya ${LOCATION_OPTION_LIMIT} lokasi pertama yang bisa dipilih.` : undefined}
        />
        <div className="flex gap-2">
          {(code || q || locationId) && (
            <button type="button" className={buttonClass.secondary} onClick={reset}>Hapus filter</button>
          )}
        </div>
      </form>

      <p className="mb-4 rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-3 text-sm text-st-ditinjau-fg">{ATTENDANT_DISCLAIMER}</p>

      {list.status === "loading" && <LoadingState label="Memuat jukir…" />}
      {list.status === "error" && <ApiErrorState error={list.error} onRetry={list.reload} />}
      {hasData && list.refreshing && <p role="status" className="mb-2 text-sm text-kapur-500">Memperbarui daftar…</p>}
      {hasData && pagination && pagination.total === 0 && (
        narrowed
          ? (
            <EmptyState
              title="Tidak ada jukir yang cocok"
              actions={<button type="button" className={buttonClass.secondary} onClick={reset}>Hapus filter</button>}
            >
              Tidak ada jukir yang sesuai dengan kode, nama, atau lokasi yang dipilih.
            </EmptyState>
          )
          : <EmptyState title="Belum ada jukir">Tambahkan jukir pertama dengan tombol "Tambah jukir".</EmptyState>
      )}
      {hasData && pagination && pagination.total > 0 && items.length === 0 && (
        <EmptyState
          title="Halaman ini kosong"
          actions={<button type="button" className={buttonClass.secondary} onClick={() => setPage(1)}>Ke halaman 1</button>}
        >
          Tidak ada data di halaman {pagination.page}. Jumlah jukir mungkin sudah berubah.
        </EmptyState>
      )}
      {hasData && pagination && items.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-card border border-kapur-200 bg-kapur-0" aria-busy={list.refreshing || undefined}>
            <table className="min-w-full divide-y divide-kapur-200 text-sm">
              <caption className="sr-only">
                Daftar juru parkir, halaman {pagination.page} dari {Math.max(pagination.totalPages, 1)}
              </caption>
              <thead className="bg-kapur-25 text-left text-kapur-700">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Jukir</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Profil</th>
                  <th scope="col" className="px-4 py-3 font-semibold">KTA terbaru</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Penempatan berjalan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kapur-200">{items.map(renderCard)}</tbody>
            </table>
          </div>
          <Pagination label="Halaman daftar jukir" pagination={pagination} onPageChange={setPage} />
        </>
      )}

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
