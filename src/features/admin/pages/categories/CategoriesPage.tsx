import { useCallback, useMemo, useState } from "react";
import type { Category } from "../../../../types/api";
import { useAdminGateway } from "../../api/GatewayContext";
import type { CreateCategoryBody, UpdateCategoryBody } from "../../api/types";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { ActiveBadge } from "../../components/badges";
import { FlashMessage } from "../../components/FlashMessage";
import { ListToolbar } from "../../components/ListToolbar";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { useListParams } from "../../hooks/useListParams";
import { matchesSearch, paginateClient } from "../../utils/clientList";
import {
  ACTIVE_FILTER_OPTIONS, ACTIVE_FILTERS, CLIENT_FILTER_NOTE, activeLabel, matchesActiveFilter, type ActiveFilter,
} from "../shared/activeFilter";
import { CategoryFormDialog, type CategoryFormTarget } from "./CategoryFormDialog";

const PAGE_TITLE = "Kategori laporan";
const PAGE_DESCRIPTION = "Kelola kategori yang dipilih masyarakat saat melapor. Kategori tidak dapat dihapus, hanya dinonaktifkan.";

export function CategoriesPage() {
  const gateway = useAdminGateway();
  if (!gateway) {
    return (
      <>
        <AdminPageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
        <GatewayMissingState />
      </>
    );
  }
  return <CategoriesContent gateway={gateway} />;
}

function CategoriesContent({ gateway }: { gateway: NonNullable<ReturnType<typeof useAdminGateway>> }) {
  const { q, filter, page, setSearch, setFilter, setPage, reset } = useListParams<ActiveFilter>(ACTIVE_FILTERS, "semua");
  const loader = useCallback(
    (signal: AbortSignal) => gateway.categories.list({ signal }).then((res) => res.data),
    [gateway],
  );
  const list = useAsyncData(loader);
  const [formTarget, setFormTarget] = useState<CategoryFormTarget | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const { reload } = list;
  const onSuccess = useCallback((message: string) => {
    setFormTarget(null);
    setFlash(message);
    reload();
  }, [reload]);
  const confirmAction = useConfirmAction(onSuccess);

  const all = useMemo(() => list.data ?? [], [list.data]);
  const filtered = useMemo(() => all.filter((c) =>
    matchesActiveFilter(c.isActive, filter) && matchesSearch([c.name], q),
  ), [all, filter, q]);
  const { items, pagination } = paginateClient(filtered, page);

  function askCreate(body: CreateCategoryBody) {
    confirmAction.ask({
      title: "Simpan kategori baru?",
      confirmLabel: "Simpan kategori",
      description: <p>Kategori <strong>{body.name}</strong> akan ditambahkan.</p>,
      run: async () => {
        const res = await gateway.categories.create(body);
        return `Kategori "${res.data.name}" ditambahkan.`;
      },
    });
  }

  function askUpdate(category: Category, body: UpdateCategoryBody) {
    const deactivating = body.isActive === false;
    confirmAction.ask({
      title: "Simpan perubahan kategori?",
      confirmLabel: deactivating ? "Simpan dan nonaktifkan" : "Simpan perubahan",
      tone: deactivating ? "danger" : "default",
      description: (
        <>
          <p>Perubahan pada kategori <strong>{category.name}</strong>:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {body.name !== undefined && <li>Nama: {category.name} → <strong>{body.name}</strong></li>}
            {body.isActive !== undefined && (
              <li>Status: {activeLabel(category.isActive)} → <strong>{activeLabel(body.isActive)}</strong></li>
            )}
          </ul>
          {deactivating && <p className="mt-2">Kategori tidak dihapus dan laporan lama tetap merujuk ke kategori ini.</p>}
        </>
      ),
      run: async () => {
        const res = await gateway.categories.update(category.id, body);
        return `Kategori "${res.data.name}" diperbarui.`;
      },
    });
  }

  function askToggle(category: Category) {
    const next = !category.isActive;
    confirmAction.ask({
      title: next ? "Aktifkan kategori?" : "Nonaktifkan kategori?",
      confirmLabel: next ? "Aktifkan" : "Nonaktifkan",
      tone: next ? "default" : "danger",
      description: next
        ? <p>Kategori <strong>{category.name}</strong> akan kembali ditawarkan di form laporan masyarakat.</p>
        : <p>Kategori <strong>{category.name}</strong> tidak lagi ditawarkan di form laporan masyarakat. Kategori tidak dihapus dan laporan lama tetap merujuk ke kategori ini.</p>,
      run: async () => {
        const res = await gateway.categories.update(category.id, { isActive: next });
        return `Kategori "${res.data.name}" ${res.data.isActive ? "diaktifkan" : "dinonaktifkan"}.`;
      },
    });
  }

  const hasData = list.status === "success";

  return (
    <>
      <AdminPageHeader
        title={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        actions={(
          <button type="button" className={buttonClass.primary} disabled={!hasData} onClick={() => setFormTarget({ mode: "create" })}>
            Tambah kategori
          </button>
        )}
      />
      <FlashMessage message={flash} onDismiss={() => setFlash(null)} />
      <ListToolbar
        searchLabel="Cari kategori"
        searchPlaceholder="Nama kategori"
        query={q}
        onSearch={setSearch}
        filterLabel="Status"
        filter={filter}
        filterOptions={ACTIVE_FILTER_OPTIONS}
        onFilterChange={setFilter}
        note={CLIENT_FILTER_NOTE}
      />

      {list.status === "loading" && <LoadingState label="Memuat kategori…" />}
      {list.status === "error" && <ApiErrorState error={list.error} onRetry={list.reload} />}
      {hasData && all.length === 0 && (
        <EmptyState title="Belum ada kategori">Tambahkan kategori pertama dengan tombol "Tambah kategori".</EmptyState>
      )}
      {hasData && all.length > 0 && filtered.length === 0 && (
        <EmptyState
          title="Tidak ada kategori yang cocok"
          actions={<button type="button" className={buttonClass.secondary} onClick={reset}>Tampilkan semua kategori</button>}
        >
          Tidak ada kategori yang sesuai dengan pencarian atau filter saat ini.
        </EmptyState>
      )}
      {hasData && filtered.length > 0 && (
        <>
          {list.refreshing && <p role="status" className="mb-2 text-sm text-kapur-500">Memperbarui daftar…</p>}
          <div className="overflow-x-auto rounded-card border border-kapur-200 bg-kapur-0" aria-busy={list.refreshing || undefined}>
            <table className="min-w-full divide-y divide-kapur-200 text-sm">
              <caption className="sr-only">
                Daftar kategori laporan, halaman {pagination.page} dari {Math.max(pagination.totalPages, 1)}
              </caption>
              <thead className="bg-kapur-25 text-left text-kapur-700">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Nama</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kapur-200">
                {items.map((category) => (
                  <tr key={category.id}>
                    <th scope="row" className="px-4 py-3 font-medium text-kapur-900">{category.name}</th>
                    <td className="px-4 py-3"><ActiveBadge isActive={category.isActive} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className={buttonClass.row}
                          aria-label={`Ubah kategori ${category.name}`}
                          onClick={() => setFormTarget({ mode: "edit", category })}
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          className={buttonClass.row}
                          aria-label={`${category.isActive ? "Nonaktifkan" : "Aktifkan"} kategori ${category.name}`}
                          onClick={() => askToggle(category)}
                        >
                          {category.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination label="Halaman daftar kategori" pagination={pagination} onPageChange={setPage} />
        </>
      )}

      <CategoryFormDialog
        target={formTarget}
        existing={all}
        onClose={() => setFormTarget(null)}
        onSubmitCreate={askCreate}
        onSubmitUpdate={askUpdate}
      />
      {confirmAction.dialog}
    </>
  );
}
