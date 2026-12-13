import { useCallback, useMemo, useState } from "react";
import type { Team } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import type { CreateTeamBody, UpdateTeamBody } from "../../api/types";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { ActiveBadge } from "../../components/badges";
import { CardShell } from "../../components/cards";
import { FlashMessage } from "../../components/FlashMessage";
import { ListToolbar } from "../../components/ListToolbar";
import { Pagination } from "../../components/Pagination";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass, tdClass, thClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { useListParams } from "../../hooks/useListParams";
import { matchesSearch, paginateClient } from "../../utils/clientList";
import {
  ACTIVE_FILTER_OPTIONS, ACTIVE_FILTERS, activeLabel, matchesActiveFilter, type ActiveFilter,
} from "../shared/activeFilter";
import { TeamFormDialog, type TeamFormTarget } from "./TeamFormDialog";
import { TeamDeactivationNote, TeamLoad } from "./teamText";

const PAGE_TITLE = "Tim lapangan";
const PAGE_DESCRIPTION = "Tim penanganan lapangan. Tim dinonaktifkan, tidak dihapus.";

export function TeamsPage() {
  const gateway = useAdminGateway();
  if (!gateway) {
    return (
      <>
        <AdminPageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
        <GatewayMissingState />
      </>
    );
  }
  return <TeamsContent gateway={gateway} />;
}

function TeamsContent({ gateway }: { gateway: AdminGateway }) {
  const { q, filter, page, setSearch, setFilter, setPage, reset } = useListParams<ActiveFilter>(ACTIVE_FILTERS, "semua");
  const loader = useCallback(
    (signal: AbortSignal) => gateway.teams.list({ signal }).then((res) => res.data),
    [gateway],
  );
  const list = useAsyncData(loader);
  const [formTarget, setFormTarget] = useState<TeamFormTarget | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const { reload } = list;
  const onSuccess = useCallback((message: string) => {
    setFormTarget(null);
    setFlash(message);
    reload();
  }, [reload]);
  const confirmAction = useConfirmAction(onSuccess);

  const all = useMemo(() => list.data ?? [], [list.data]);
  const filtered = useMemo(() => all.filter((t) =>
    matchesActiveFilter(t.isActive, filter) && matchesSearch([t.name], q),
  ), [all, filter, q]);
  const { items, pagination } = paginateClient(filtered, page);

  function askCreate(body: CreateTeamBody) {
    confirmAction.ask({
      title: "Simpan tim baru?",
      confirmLabel: "Simpan tim",
      description: (
        <p>
          Tim <strong>{body.name}</strong> akan ditambahkan dengan kapasitas{" "}
          <strong>{body.maxActiveAssignments}</strong> penugasan aktif.
        </p>
      ),
      run: async () => {
        const res = await gateway.teams.create(body);
        return `Tim "${res.data.name}" ditambahkan.`;
      },
    });
  }

  function askUpdate(team: Team, body: UpdateTeamBody) {
    const deactivating = body.isActive === false;
    confirmAction.ask({
      title: "Simpan perubahan tim?",
      confirmLabel: deactivating ? "Simpan dan nonaktifkan" : "Simpan perubahan",
      tone: deactivating ? "danger" : "default",
      description: (
        <>
          <p>Perubahan pada tim <strong>{team.name}</strong>:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {body.name !== undefined && <li>Nama: {team.name} → <strong>{body.name}</strong></li>}
            {body.maxActiveAssignments !== undefined && (
              <li>Kapasitas: {team.maxActiveAssignments} → <strong>{body.maxActiveAssignments}</strong></li>
            )}
            {body.isActive !== undefined && (
              <li>Status: {activeLabel(team.isActive)} → <strong>{activeLabel(body.isActive)}</strong></li>
            )}
          </ul>
          {deactivating && <TeamDeactivationNote team={team} />}
        </>
      ),
      run: async () => {
        const res = await gateway.teams.update(team.id, body);
        return `Tim "${res.data.name}" diperbarui.`;
      },
    });
  }

  function askToggle(team: Team) {
    const next = !team.isActive;
    confirmAction.ask({
      title: next ? "Aktifkan tim?" : "Nonaktifkan tim?",
      confirmLabel: next ? "Aktifkan" : "Nonaktifkan",
      tone: next ? "default" : "danger",
      description: next
        ? <p>Tim <strong>{team.name}</strong> akan kembali dapat menerima penugasan baru, sesuai kapasitasnya.</p>
        : (
          <>
            <p>Tim <strong>{team.name}</strong> akan dinonaktifkan.</p>
            <TeamDeactivationNote team={team} />
          </>
        ),
      run: async () => {
        const res = await gateway.teams.update(team.id, { isActive: next });
        return `Tim "${res.data.name}" ${res.data.isActive ? "diaktifkan" : "dinonaktifkan"}.`;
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
            Tambah tim
          </button>
        )}
      />
      <FlashMessage message={flash} onDismiss={() => setFlash(null)} />
      <ListToolbar
        searchLabel="Cari tim"
        searchPlaceholder="Nama tim"
        query={q}
        onSearch={setSearch}
        filterLabel="Status"
        filter={filter}
        filterOptions={ACTIVE_FILTER_OPTIONS}
        onFilterChange={setFilter}
      />

      {list.status === "loading" && <LoadingState label="Memuat tim…" />}
      {list.status === "error" && <ApiErrorState error={list.error} onRetry={list.reload} />}
      {hasData && all.length === 0 && (
        <EmptyState title="Belum ada tim">Tambahkan tim pertama dengan tombol "Tambah tim".</EmptyState>
      )}
      {hasData && all.length > 0 && filtered.length === 0 && (
        <EmptyState
          title="Tidak ada tim yang cocok"
          actions={<button type="button" className={buttonClass.secondary} onClick={reset}>Tampilkan semua tim</button>}
        >
          Tidak ada tim yang sesuai dengan pencarian atau filter saat ini.
        </EmptyState>
      )}
      {hasData && filtered.length > 0 && (
        <CardShell>
          {list.refreshing && <p role="status" className="px-5 pt-4 text-xs text-ink-muted">Memperbarui daftar…</p>}
          <ul className="divide-y divide-rule lg:hidden">
            {items.map((team) => (
              <li key={team.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-sm font-medium text-ink">{team.name}</p>
                  <ActiveBadge isActive={team.isActive} />
                </div>
                <div className="mt-2">
                  <TeamLoad team={team} />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={buttonClass.row}
                    aria-label={`Ubah tim ${team.name}`}
                    onClick={() => setFormTarget({ mode: "edit", team })}
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    className={buttonClass.row}
                    aria-label={`${team.isActive ? "Nonaktifkan" : "Aktifkan"} tim ${team.name}`}
                    onClick={() => askToggle(team)}
                  >
                    {team.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto lg:block" aria-busy={list.refreshing || undefined}>
            <table className="min-w-full divide-y divide-rule text-sm">
              <caption className="sr-only">
                Daftar tim lapangan, halaman {pagination.page} dari {Math.max(pagination.totalPages, 1)}
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={thClass}>Nama</th>
                  <th scope="col" className={thClass}>Status</th>
                  <th scope="col" className={thClass}>Penugasan aktif / kapasitas</th>
                  <th scope="col" className={thClass}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {items.map((team) => (
                  <tr key={team.id} className="hover:bg-road-white/60">
                    <th scope="row" className="px-4 py-3.5 text-left align-middle text-sm font-medium text-ink">
                      {team.name}
                    </th>
                    <td className={tdClass}><ActiveBadge isActive={team.isActive} /></td>
                    <td className={tdClass}><TeamLoad team={team} /></td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={buttonClass.row}
                          aria-label={`Ubah tim ${team.name}`}
                          onClick={() => setFormTarget({ mode: "edit", team })}
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          className={buttonClass.row}
                          aria-label={`${team.isActive ? "Nonaktifkan" : "Aktifkan"} tim ${team.name}`}
                          onClick={() => askToggle(team)}
                        >
                          {team.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-rule px-5 py-4">
            <Pagination label="Halaman daftar tim" pagination={pagination} onPageChange={setPage} />
          </div>
        </CardShell>
      )}

      <TeamFormDialog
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
