import { useCallback, useState } from "react";
import type { LocationStatus, ParkingLocation } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import type { CreateParkingLocationBody, UpdateParkingLocationBody } from "../../api/types";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { FlashMessage } from "../../components/FlashMessage";
import { ListToolbar } from "../../components/ListToolbar";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { useListParams } from "../../hooks/useListParams";
import { LIMITS } from "../../utils/validation";
import { LocationFormDialog, type LocationFormTarget } from "./LocationFormDialog";
import {
  LOCATION_STATUS_LABELS, LOCATION_STATUS_OPTIONS, LocationDeactivationNote, LocationStatusBadge,
} from "./locationText";

type LocationFilter = "semua" | LocationStatus;
const FILTERS: readonly LocationFilter[] = ["semua", ...LOCATION_STATUS_OPTIONS.map((o) => o.value)];
const FILTER_OPTIONS: readonly { value: LocationFilter; label: string }[] = [
  { value: "semua", label: "Semua status" },
  ...LOCATION_STATUS_OPTIONS,
];

const PAGE_SIZE = 10;
const PAGE_TITLE = "Lokasi parkir";
const PAGE_DESCRIPTION = "Kelola titik parkir. Lokasi tidak dapat dihapus, hanya diubah statusnya menjadi Nonaktif.";

export function LocationsPage() {
  const gateway = useAdminGateway();
  if (!gateway) {
    return (
      <>
        <AdminPageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
        <GatewayMissingState />
      </>
    );
  }
  return <LocationsContent gateway={gateway} />;
}

function LocationsContent({ gateway }: { gateway: AdminGateway }) {
  const { q, filter, page, setSearch, setFilter, setPage, reset } = useListParams<LocationFilter>(FILTERS, "semua");
  const search = q.slice(0, LIMITS.locationSearch);
  // The query is returned with the response, so empty-state messages always
  // describe the data on screen, not a newer request that is still loading.
  const loader = useCallback(
    async (signal: AbortSignal) => {
      const query = {
        ...(search ? { search } : {}),
        ...(filter !== "semua" ? { status: filter } : {}),
        page,
        limit: PAGE_SIZE,
      };
      return { query, response: await gateway.locations.list(query, { signal }) };
    },
    [gateway, search, filter, page],
  );
  const list = useAsyncData(loader);
  const [formTarget, setFormTarget] = useState<LocationFormTarget | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const { reload } = list;
  const onSuccess = useCallback((message: string) => {
    setFormTarget(null);
    setFlash(message);
    reload();
  }, [reload]);
  const confirmAction = useConfirmAction(onSuccess);

  const hasData = list.status === "success" && list.data !== undefined;
  const items = list.data?.response.data ?? [];
  const pagination = list.data?.response.meta.pagination;
  const filtered = Boolean(list.data?.query.search || list.data?.query.status);

  function askCreate(body: CreateParkingLocationBody) {
    confirmAction.ask({
      title: "Simpan lokasi baru?",
      confirmLabel: "Simpan lokasi",
      description: (
        <>
          <p>Lokasi berikut akan ditambahkan. Kode dan koordinat tidak dapat diubah setelahnya.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Kode: <strong>{body.code}</strong></li>
            <li>Nama: <strong>{body.name}</strong></li>
            <li>Koordinat: <strong>{body.latitude}, {body.longitude}</strong></li>
            <li>Status: <strong>{LOCATION_STATUS_LABELS[body.status]}</strong></li>
          </ul>
        </>
      ),
      run: async () => {
        const res = await gateway.locations.create(body);
        return `Lokasi "${res.data.name}" (${res.data.code}) ditambahkan.`;
      },
    });
  }

  function askUpdate(location: ParkingLocation, body: UpdateParkingLocationBody) {
    const deactivating = body.status === "NONAKTIF";
    confirmAction.ask({
      title: "Simpan perubahan lokasi?",
      confirmLabel: deactivating ? "Simpan dan nonaktifkan" : "Simpan perubahan",
      tone: deactivating ? "danger" : "default",
      description: (
        <>
          <p>Perubahan pada lokasi <strong>{location.name}</strong> ({location.code}):</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {body.name !== undefined && <li>Nama: {location.name} → <strong>{body.name}</strong></li>}
            {body.status !== undefined && (
              <li>Status: {LOCATION_STATUS_LABELS[location.status]} → <strong>{LOCATION_STATUS_LABELS[body.status]}</strong></li>
            )}
            {body.addressNote !== undefined && (
              <li className="break-words">Catatan alamat: <strong>{body.addressNote ?? "dikosongkan"}</strong></li>
            )}
          </ul>
          {deactivating && <LocationDeactivationNote />}
        </>
      ),
      run: async () => {
        const res = await gateway.locations.update(location.id, body);
        return `Lokasi "${res.data.name}" diperbarui.`;
      },
    });
  }

  function askDeactivate(location: ParkingLocation) {
    confirmAction.ask({
      title: "Nonaktifkan lokasi?",
      confirmLabel: "Nonaktifkan",
      tone: "danger",
      description: (
        <>
          <p>Status lokasi <strong>{location.name}</strong> ({location.code}) akan menjadi Nonaktif.</p>
          <LocationDeactivationNote />
        </>
      ),
      run: async () => {
        const res = await gateway.locations.update(location.id, { status: "NONAKTIF" });
        return `Lokasi "${res.data.name}" dinonaktifkan.`;
      },
    });
  }

  return (
    <>
      <AdminPageHeader
        title={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        actions={(
          <button type="button" className={buttonClass.primary} disabled={!hasData} onClick={() => setFormTarget({ mode: "create" })}>
            Tambah lokasi
          </button>
        )}
      />
      <FlashMessage message={flash} onDismiss={() => setFlash(null)} />
      <ListToolbar
        searchLabel="Cari lokasi"
        searchPlaceholder="Nama atau kode lokasi"
        searchMaxLength={LIMITS.locationSearch}
        query={q}
        onSearch={setSearch}
        filterLabel="Status"
        filter={filter}
        filterOptions={FILTER_OPTIONS}
        onFilterChange={setFilter}
        note="Semua data lokasi bersumber SIMULASI, bukan data resmi. Pencarian, filter, dan halaman diproses di server; urutan mengikuti server."
      />

      {list.status === "loading" && <LoadingState label="Memuat lokasi…" />}
      {list.status === "error" && <ApiErrorState error={list.error} onRetry={list.reload} />}
      {hasData && list.refreshing && <p role="status" className="mb-2 text-sm text-kapur-500">Memperbarui daftar…</p>}
      {hasData && pagination && pagination.total === 0 && !filtered && (
        <EmptyState title="Belum ada lokasi">Tambahkan lokasi pertama dengan tombol "Tambah lokasi".</EmptyState>
      )}
      {hasData && pagination && pagination.total === 0 && filtered && (
        <EmptyState
          title="Tidak ada lokasi yang cocok"
          actions={<button type="button" className={buttonClass.secondary} onClick={reset}>Tampilkan semua lokasi</button>}
        >
          Tidak ada lokasi yang sesuai dengan pencarian atau filter saat ini.
        </EmptyState>
      )}
      {hasData && pagination && pagination.total > 0 && items.length === 0 && (
        <EmptyState
          title="Halaman ini kosong"
          actions={<button type="button" className={buttonClass.secondary} onClick={() => setPage(1)}>Ke halaman 1</button>}
        >
          Tidak ada data di halaman {pagination.page}. Jumlah data mungkin sudah berubah.
        </EmptyState>
      )}
      {hasData && pagination && items.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-card border border-kapur-200 bg-kapur-0" aria-busy={list.refreshing || undefined}>
            <table className="min-w-full divide-y divide-kapur-200 text-sm">
              <caption className="sr-only">
                Daftar lokasi parkir simulasi, halaman {pagination.page} dari {Math.max(pagination.totalPages, 1)}
              </caption>
              <thead className="bg-kapur-25 text-left text-kapur-700">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Nama</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Kode</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Koordinat</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Sumber</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kapur-200">
                {items.map((location) => (
                  <tr key={location.id}>
                    <th scope="row" className="min-w-48 px-4 py-3 text-left font-medium text-kapur-900">
                      {location.name}
                    </th>
                    <td className="whitespace-nowrap px-4 py-3">{location.code}</td>
                    <td className="px-4 py-3"><LocationStatusBadge status={location.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">{location.latitude}, {location.longitude}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-st-ditinjau-fg">{location.sourceType}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className={buttonClass.row}
                          aria-label={`Ubah lokasi ${location.name}`}
                          onClick={() => setFormTarget({ mode: "edit", location })}
                        >
                          Ubah
                        </button>
                        {location.status !== "NONAKTIF" && (
                          <button
                            type="button"
                            className={buttonClass.row}
                            aria-label={`Nonaktifkan lokasi ${location.name}`}
                            onClick={() => askDeactivate(location)}
                          >
                            Nonaktifkan
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination label="Halaman daftar lokasi" pagination={pagination} onPageChange={setPage} />
        </>
      )}

      <LocationFormDialog
        target={formTarget}
        onClose={() => setFormTarget(null)}
        onSubmitCreate={askCreate}
        onSubmitUpdate={askUpdate}
      />
      {confirmAction.dialog}
    </>
  );
}
