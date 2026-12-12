import { useCallback, useId, useRef, useState, type FormEvent } from "react";
import { ApiRequestError } from "../../../../api/client";
import { REPORT_LABELS } from "../../../../constants/domain";
import type { AdminReportDetail, Id, Team } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import { AdminDialog } from "../../components/AdminDialog";
import { TextAreaField } from "../../components/fields";
import { InlineAlert } from "../../components/InlineAlert";
import { ApiErrorState, LoadingState } from "../../components/states";
import { buttonClass, focusRing } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";

/** Note limit from the contract; the backend counts `.length` after trimming. */
const NOTE_MAX = 1000;
/** 409 codes that mean the report itself changed, so the page has to reload. */
const OUTDATED_CODES = ["ASSIGNMENT_CONFLICT", "INVALID_STATUS_TRANSITION"];

interface AssignDialogProps {
  open: boolean;
  report: AdminReportDetail;
  gateway: AdminGateway;
  onClose: () => void;
  /** Request succeeded; the page reloads the report and shows `message`. */
  onDone: (message: string) => void;
  /** The report was changed elsewhere; the page closes the dialog and reloads. */
  onStale: (serverMessage: string) => void;
}

/** Assigns one or more teams. Locked against double submission and Escape while pending. */
export function AssignDialog({ open, ...props }: AssignDialogProps) {
  const [pending, setPending] = useState(false);
  return (
    <AdminDialog open={open} title="Tugaskan tim?" onClose={props.onClose} dismissible={!pending}>
      <AssignForm {...props} onPendingChange={setPending} />
    </AdminDialog>
  );
}

/** Why a team cannot take another report; `null` means it can. */
function unavailableReason(team: Team): string | null {
  if (!team.isActive) return "Nonaktif";
  if (team.activeAssignmentCount !== undefined && team.activeAssignmentCount >= team.maxActiveAssignments) return "Penuh";
  return null;
}

type AssignFormProps = Omit<AssignDialogProps, "open"> & { onPendingChange: (pending: boolean) => void };

// AdminDialog renders its content only while open, so teams are fetched on each opening.
function AssignForm({ report, gateway, onPendingChange, onClose, onDone, onStale }: AssignFormProps) {
  const teams = useAsyncData(useCallback((signal: AbortSignal) => gateway.teams.list({ signal }), [gateway]));
  const [selected, setSelected] = useState<ReadonlySet<Id>>(new Set());
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string>();
  const [requestError, setRequestError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const listId = useId();

  const list = teams.data?.data ?? [];
  // A team that became full or inactive after a reload drops out of the selection.
  const chosen = list.filter((team) => selected.has(team.id) && unavailableReason(team) === null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pendingRef.current || chosen.length === 0) return;
    const text = note.trim();
    const error = text === "" ? "Catatan penugasan wajib diisi."
      : text.length > NOTE_MAX ? `Catatan maksimal ${NOTE_MAX} karakter (sekarang ${text.length}).` : undefined;
    setNoteError(error);
    if (error) return;

    pendingRef.current = true;
    setPending(true);
    onPendingChange(true);
    setRequestError(null);
    try {
      await gateway.reports.assign(report.id, { teamIds: chosen.map((team) => team.id), note: text });
      onDone(`Tim ditugaskan pada laporan ${report.publicCode}.`);
    } catch (cause) {
      if (cause instanceof ApiRequestError && cause.status === 409 && OUTDATED_CODES.includes(cause.code)) {
        onStale(cause.message);
      } else {
        setRequestError(cause);
        // Full, inactive, or removed team: show the current numbers again.
        if (cause instanceof ApiRequestError && (cause.status === 409 || cause.status === 404)) teams.reload();
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
      onPendingChange(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-control border border-kapur-200 bg-kapur-25 p-3 text-sm text-kapur-900">
        <p>
          Status laporan <strong>{report.publicCode}</strong> berubah dari {REPORT_LABELS[report.status]} menjadi{" "}
          <strong>{REPORT_LABELS.DITUGASKAN}</strong>.
        </p>
        <p className="mt-2">
          Alur status tidak menyediakan jalan kembali, dan konsol ini tidak dapat mengganti tim sesudahnya.
          Laporan tetap berlabel dugaan pelanggaran.
        </p>
      </div>

      <fieldset aria-describedby={`${listId}-hint`}>
        <legend className="text-sm font-medium text-kapur-900">Tim lapangan<span className="text-st-invalid-fg" aria-hidden="true"> *</span></legend>
        <p id={`${listId}-hint`} className="mt-1 text-xs text-kapur-500">
          Pilih satu atau lebih. Tim nonaktif atau penuh tidak dapat dipilih; server memeriksa kapasitas saat disimpan.
        </p>
        {teams.status === "loading" && <LoadingState label="Memuat tim…" headingLevel={3} />}
        {teams.status === "error" && <ApiErrorState error={teams.error} onRetry={teams.reload} headingLevel={3} />}
        {teams.status === "success" && list.length === 0 && <p className="mt-2 text-sm text-kapur-700">Belum ada tim.</p>}
        {teams.status === "success" && list.length > 0 && (
          <>
            {teams.refreshing && <p role="status" className="mt-2 text-xs text-kapur-500">Memperbarui daftar tim…</p>}
            <ul className="mt-2 max-h-56 space-y-2 overflow-y-auto">
              {list.map((team) => {
                const reason = unavailableReason(team);
                return (
                  <li key={team.id}>
                    <label className={`flex items-start gap-2 rounded-control border p-2 text-sm ${reason ? "border-kapur-200 bg-kapur-25 text-kapur-500" : "border-kapur-200 bg-kapur-0 text-kapur-900"}`}>
                      <input
                        type="checkbox"
                        className={`mt-0.5 h-4 w-4 shrink-0 accent-laut-600 ${focusRing}`}
                        checked={reason === null && selected.has(team.id)}
                        disabled={pending || reason !== null}
                        onChange={(event) => {
                          const { checked } = event.target;
                          setSelected((previous) => {
                            const next = new Set(previous);
                            if (checked) next.add(team.id);
                            else next.delete(team.id);
                            return next;
                          });
                        }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium wrap-anywhere">{team.name}</span>
                        <span className="block text-xs tabular-nums">
                          {team.activeAssignmentCount === undefined
                            ? `Maksimal ${team.maxActiveAssignments} penugasan (jumlah aktif tidak tersedia)`
                            : `Penugasan aktif ${team.activeAssignmentCount}/${team.maxActiveAssignments}`}
                          {reason && ` · ${reason}`}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </fieldset>
      <p role="status" className="text-sm text-kapur-700">
        {chosen.length === 0 ? "Belum ada tim yang dipilih." : `${chosen.length} tim dipilih.`}
      </p>

      <TextAreaField
        label="Catatan penugasan"
        required
        value={note}
        disabled={pending}
        error={noteError}
        hint={`Wajib, maksimal ${NOTE_MAX} karakter. Tercatat di riwayat status dan dapat dilihat admin serta pelapor; tidak tampil ke publik.`}
        onChange={(value) => {
          setNote(value);
          setNoteError(undefined);
        }}
      />

      {requestError !== null && <InlineAlert error={requestError} />}
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" className={buttonClass.secondary} onClick={onClose} disabled={pending}>Batal</button>
        <button type="submit" className={buttonClass.primary} disabled={pending || chosen.length === 0} aria-busy={pending || undefined}>
          {pending ? "Menyimpan…" : "Tugaskan"}
        </button>
      </div>
    </form>
  );
}
