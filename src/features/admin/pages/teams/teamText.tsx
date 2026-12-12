import type { Team } from "../../../../types/api";

/**
 * Explains what deactivating a team means (PATCH /teams/{id} contract): allowed even
 * with active assignments, which stay recorded and can still be finished; the team
 * only stops receiving new assignments. Nothing is deleted.
 */
export function TeamDeactivationNote({ team }: { team: Team }) {
  const active = team.activeAssignmentCount;
  return (
    <div className="mt-3 rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-3 text-st-ditinjau-fg">
      {active !== undefined && active > 0 ? (
        <p>
          Tim ini masih memiliki <strong>{active} penugasan aktif</strong>. Menonaktifkan tetap
          diperbolehkan: penugasan aktif itu tetap tercatat dan tetap dapat diselesaikan sesuai
          alur kerja, tetapi tim tidak akan menerima penugasan baru.
        </p>
      ) : active === 0 ? (
        <p>Tim ini tidak memiliki penugasan aktif. Setelah dinonaktifkan, tim tidak menerima penugasan baru.</p>
      ) : (
        <p>
          Jumlah penugasan aktif tim ini tidak dikirim server. Menonaktifkan tetap diperbolehkan:
          penugasan aktif yang ada (jika ada) tetap tercatat dan dapat diselesaikan, tetapi tim tidak
          menerima penugasan baru.
        </p>
      )}
      <p className="mt-1">Data dan riwayat tim tidak dihapus.</p>
    </div>
  );
}

/** "2 / 5" with a spoken equivalent; "–" when the backend omitted the active count. */
export function TeamLoad({ team }: { team: Team }) {
  const active = team.activeAssignmentCount;
  const full = active !== undefined && active >= team.maxActiveAssignments;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span aria-hidden="true" className="tabular-nums">
        {active ?? "–"} / {team.maxActiveAssignments}
      </span>
      <span className="sr-only">
        {active === undefined
          ? `Jumlah penugasan aktif tidak tersedia, kapasitas ${team.maxActiveAssignments}`
          : `${active} penugasan aktif dari kapasitas ${team.maxActiveAssignments}`}
      </span>
      {full && (
        <span className="rounded-full bg-st-ditinjau-bg px-2 py-0.5 text-xs font-semibold text-st-ditinjau-fg">Penuh</span>
      )}
    </span>
  );
}
