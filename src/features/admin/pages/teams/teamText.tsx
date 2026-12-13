import type { Team } from "../../../../types/api";

/**
 * Explains what deactivating a team means (PATCH /teams/{id} contract): allowed even
 * with active assignments, which stay recorded and can still be finished; the team
 * only stops receiving new assignments. Nothing is deleted.
 */
export function TeamDeactivationNote({ team }: { team: Team }) {
  const active = team.activeAssignmentCount;
  return (
    <div className="mt-3 rounded-control border border-marka bg-marka-tint p-3 text-sm text-accent-ink-text">
      {active !== undefined && active > 0 ? (
        <p>
          Tim ini masih memiliki <strong>{active} penugasan aktif</strong>. Penugasan tetap tercatat dan
          tetap dapat diselesaikan, tetapi tim tidak menerima penugasan baru.
        </p>
      ) : active === 0 ? (
        <p>Tim ini tidak memiliki penugasan aktif. Setelah dinonaktifkan, tim tidak menerima penugasan baru.</p>
      ) : (
        <p>
          Jumlah penugasan aktif tidak tersedia. Penugasan yang ada tetap tercatat dan dapat
          diselesaikan, tetapi tim tidak menerima penugasan baru.
        </p>
      )}
      <p className="mt-1">Data dan riwayat tim tidak dihapus.</p>
    </div>
  );
}

/** "2 / 5" with a capacity bar and a spoken equivalent; "–" when the backend omitted the active count. */
export function TeamLoad({ team }: { team: Team }) {
  const active = team.activeAssignmentCount;
  const full = active !== undefined && active >= team.maxActiveAssignments;
  const percent = active === undefined || team.maxActiveAssignments <= 0
    ? 0
    : Math.min(100, Math.round((active / team.maxActiveAssignments) * 100));
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <span aria-hidden="true" className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-road-white">
        <span
          className={`block h-full rounded-full ${full ? "bg-marka" : "bg-asphalt"}`}
          style={{ width: `${percent}%` }}
        />
      </span>
      <span aria-hidden="true" className="text-sm tabular-nums text-ink">
        {active ?? "–"} / {team.maxActiveAssignments}
      </span>
      <span className="sr-only">
        {active === undefined
          ? `Jumlah penugasan aktif tidak tersedia, kapasitas ${team.maxActiveAssignments}`
          : `${active} penugasan aktif dari kapasitas ${team.maxActiveAssignments}`}
      </span>
      {full && (
        <span className="rounded-full border border-asphalt px-2 py-0.5 text-xs font-medium text-ink">
          Penuh
        </span>
      )}
    </span>
  );
}
