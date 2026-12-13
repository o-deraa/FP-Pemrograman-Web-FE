import { useCallback, useState } from "react";
import type { LocationStatus, ParkingLocation } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import type { CreateParkingLocationBody, UpdateParkingLocationBody } from "../../api/types";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { CardShell } from "../../components/cards";
import { FlashMessage } from "../../components/FlashMessage";
import { ListToolbar } from "../../components/ListToolbar";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass, codeClass, tdClass, thClass } from "../../components/ui";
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
const PAGE_DESCRIPTION = "Lokasi dinonaktifkan, tidak dihapus.";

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
      />

      {list.status === "loading" && <LoadingState label="Memuat lokasi…" />}
      {list.status === "error" && <ApiErrorState error={list.error} onRetry={list.reload} />}
      {hasData && list.refreshing && <p role="status" className="text-xs text-ink-muted">Memperbarui daftar…</p>}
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
        <CardShell>
          <ul className="divide-y divide-rule lg:hidden">
            {items.map((location) => (
              <li key={location.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-sm font-medium text-ink">{location.name}</p>
                  <LocationStatusBadge status={location.status} />
                </div>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                  <span className={codeClass}>{location.code}</span>
                  <span className="tabular-nums">{location.latitude}, {location.longitude}</span>
                  <span className="font-medium">{location.sourceType}</span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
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
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto lg:block" aria-busy={list.refreshing || undefined}>
            <table className="min-w-full divide-y divide-rule text-sm">
              <caption className="sr-only">
                Daftar lokasi parkir simulasi, halaman {pagination.page} dari {Math.max(pagination.totalPages, 1)}
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={thClass}>Nama</th>
                  <th scope="col" className={thClass}>Kode</th>
                  <th scope="col" className={thClass}>Status</th>
                  <th scope="col" className={thClass}>Koordinat</th>
                  <th scope="col" className={thClass}>Sumber</th>
                  <th scope="col" className={thClass}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {items.map((location) => (
                  <tr key={location.id} className="hover:bg-road-white/60">
                    <th scope="row" className="min-w-48 px-4 py-3.5 text-left align-middle text-sm font-medium text-ink">
                      {location.name}
                    </th>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      <span className={codeClass}>{location.code}</span>
                    </td>
                    <td className={tdClass}><LocationStatusBadge status={location.status} /></td>
                    <td className={`${tdClass} whitespace-nowrap tabular-nums`}>{location.latitude}, {location.longitude}</td>
                    <td className={`${tdClass} text-xs font-medium text-ink-muted`}>{location.sourceType}</td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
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
          <div className="border-t border-rule px-5 py-4">
            <Pagination label="Halaman daftar lokasi" pagination={pagination} onPageChange={setPage} />
          </div>
        </CardShell>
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
