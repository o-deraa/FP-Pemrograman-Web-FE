import { useState, type FormEvent } from "react";
import type { Team } from "../../../../types/api";
import type { CreateTeamBody, UpdateTeamBody } from "../../api/types";
import { AdminDialog } from "../../components/AdminDialog";
import { RadioGroupField, TextField } from "../../components/fields";
import { buttonClass } from "../../components/ui";
import { LIMITS, parseCapacity, validateRequiredText } from "../../utils/validation";
import { ACTIVE_RADIO_OPTIONS, type ActiveValue } from "../shared/activeFilter";

export type TeamFormTarget = { mode: "create" } | { mode: "edit"; team: Team };

interface TeamFormDialogProps {
  target: TeamFormTarget | null;
  /** Full team list, used to warn about a duplicate name before asking the backend. */
  existing: readonly Team[];
  onClose: () => void;
  onSubmitCreate: (body: CreateTeamBody) => void;
  onSubmitUpdate: (team: Team, body: UpdateTeamBody) => void;
}

/** Only the fields that differ from the stored team; `{}` means nothing changed. */
export function diffTeam(team: Team, name: string, isActive: boolean, capacity: number | undefined): UpdateTeamBody {
  const body: UpdateTeamBody = {};
  const trimmed = name.trim();
  if (trimmed !== team.name) body.name = trimmed;
  if (isActive !== team.isActive) body.isActive = isActive;
  if (capacity !== undefined && capacity !== team.maxActiveAssignments) body.maxActiveAssignments = capacity;
  return body;
}

export function TeamFormDialog({ target, existing, onClose, onSubmitCreate, onSubmitUpdate }: TeamFormDialogProps) {
  const title = target?.mode === "edit" ? "Ubah tim" : "Tambah tim";
  return (
    <AdminDialog open={target !== null} title={title} onClose={onClose} variant="drawer">
      {target && (
        <TeamForm
          key={target.mode === "edit" ? target.team.id : "create"}
          target={target}
          existing={existing}
          onClose={onClose}
          onSubmitCreate={onSubmitCreate}
          onSubmitUpdate={onSubmitUpdate}
        />
      )}
    </AdminDialog>
  );
}

function capacityHint(team: Team | null): string {
  if (!team) return "Jumlah maksimal penugasan aktif sekaligus. Bilangan bulat, minimal 1.";
  const active = team.activeAssignmentCount;
  if (active === undefined) {
    return "Bilangan bulat, minimal 1. Jumlah penugasan aktif tidak dikirim server; server akan menolak (409) jika kapasitas di bawah jumlah itu.";
  }
  return `Bilangan bulat. Tim ini sedang memiliki ${active} penugasan aktif, jadi kapasitas minimal ${Math.max(1, active)}.`;
}

function TeamForm({
  target, existing, onClose, onSubmitCreate, onSubmitUpdate,
}: Omit<TeamFormDialogProps, "target"> & { target: TeamFormTarget }) {
  const original = target.mode === "edit" ? target.team : null;
  const [name, setName] = useState(original?.name ?? "");
  const [capacity, setCapacity] = useState(original ? String(original.maxActiveAssignments) : "");
  const [active, setActive] = useState<ActiveValue>(original?.isActive === false ? "nonaktif" : "aktif");
  const [errors, setErrors] = useState<{ name?: string; capacity?: string }>({});

  const parsed = parseCapacity(capacity, original?.activeAssignmentCount);
  const changes = original ? diffTeam(original, name, active === "aktif", parsed.value) : null;
  // Only "unchanged" when the capacity input is valid and equal; an invalid input must still show its error on submit.
  const unchanged = changes !== null && parsed.error === undefined && Object.keys(changes).length === 0;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    let nameError = validateRequiredText(name, "Nama tim", LIMITS.teamName);
    if (!nameError && existing.some((t) => t.name === trimmed && t.id !== original?.id)) {
      nameError = "Nama tim sudah dipakai tim lain.";
    }
    setErrors({ name: nameError, capacity: parsed.error });
    if (nameError || parsed.value === undefined) return;
    if (original) {
      if (changes && !unchanged) onSubmitUpdate(original, changes);
    } else {
      onSubmitCreate({ name: trimmed, maxActiveAssignments: parsed.value });
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <TextField
        label="Nama tim"
        required
        value={name}
        onChange={(value) => {
          setName(value);
          if (errors.name) setErrors((e) => ({ ...e, name: undefined }));
        }}
        error={errors.name}
        hint={`Wajib unik, maksimal ${LIMITS.teamName} karakter. Spasi di awal dan akhir dibuang.`}
        autoComplete="off"
      />
      <TextField
        label="Kapasitas penugasan aktif"
        required
        inputMode="numeric"
        value={capacity}
        onChange={(value) => {
          setCapacity(value);
          if (errors.capacity) setErrors((e) => ({ ...e, capacity: undefined }));
        }}
        error={errors.capacity}
        hint={capacityHint(original)}
        autoComplete="off"
        className="max-w-xs"
      />
      {original ? (
        <RadioGroupField
          legend="Status"
          value={active}
          options={ACTIVE_RADIO_OPTIONS}
          onChange={setActive}
          hint="Tim nonaktif tidak menerima penugasan baru. Menonaktifkan tetap boleh walau tim masih memiliki penugasan aktif; penugasan itu tetap dapat diselesaikan."
        />
      ) : (
        <p className="text-xs text-kapur-500">Status awal tim baru ditentukan oleh server.</p>
      )}
      {unchanged && <p className="text-sm text-kapur-700">Belum ada perubahan untuk disimpan.</p>}
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" className={buttonClass.secondary} onClick={onClose}>Batal</button>
        <button type="submit" className={buttonClass.primary} disabled={unchanged}>
          {original ? "Tinjau perubahan" : "Tinjau tim baru"}
        </button>
      </div>
    </form>
  );
}
