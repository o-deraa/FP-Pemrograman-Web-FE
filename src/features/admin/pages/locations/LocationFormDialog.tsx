import { useState, type FormEvent } from "react";
import type { LocationStatus, ParkingLocation } from "../../../../types/api";
import { ADDRESS_NOTE_CLEAR_ENABLED, toAddressNotePatch } from "../../api/addressNote";
import type { CreateParkingLocationBody, UpdateParkingLocationBody } from "../../api/types";
import { AdminDialog } from "../../components/AdminDialog";
import { SelectField, TextAreaField, TextField } from "../../components/fields";
import { buttonClass } from "../../components/ui";
import { LIMITS, charLength, parseCoordinate, validateRequiredText } from "../../utils/validation";
import { LOCATION_STATUS_OPTIONS, LocationStatusHelp } from "./locationText";

export type LocationFormTarget = { mode: "create" } | { mode: "edit"; location: ParkingLocation };

interface LocationFormDialogProps {
  target: LocationFormTarget | null;
  onClose: () => void;
  onSubmitCreate: (body: CreateParkingLocationBody) => void;
  onSubmitUpdate: (location: ParkingLocation, body: UpdateParkingLocationBody) => void;
}

/**
 * Only the fields that differ from the stored location; `{}` means nothing changed.
 * An emptied address note is sent as `null` to clear it (see api/addressNote.ts).
 * It is never sent as `""`.
 */
export function diffLocation(
  location: ParkingLocation, name: string, status: LocationStatus, addressNote: string,
  clearEnabled = ADDRESS_NOTE_CLEAR_ENABLED,
): UpdateParkingLocationBody {
  const body: UpdateParkingLocationBody = {};
  const trimmedName = name.trim();
  if (trimmedName !== location.name) body.name = trimmedName;
  if (status !== location.status) body.status = status;
  if (addressNote.trim() !== (location.addressNote ?? "").trim()) {
    const note = toAddressNotePatch(addressNote, clearEnabled);
    if (note !== undefined) body.addressNote = note;
  }
  return body;
}

export function LocationFormDialog({ target, onClose, onSubmitCreate, onSubmitUpdate }: LocationFormDialogProps) {
  const title = target?.mode === "edit" ? "Ubah lokasi parkir" : "Tambah lokasi parkir";
  return (
    <AdminDialog open={target !== null} title={title} onClose={onClose} variant="drawer">
      {target?.mode === "create" && <CreateForm onClose={onClose} onSubmit={onSubmitCreate} />}
      {target?.mode === "edit" && (
        <EditForm key={target.location.id} location={target.location} onClose={onClose} onSubmit={onSubmitUpdate} />
      )}
    </AdminDialog>
  );
}

function FormButtons({ onClose, submitLabel, disabled }: { onClose: () => void; submitLabel: string; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap justify-end gap-2 pt-2">
      <button type="button" className={buttonClass.secondary} onClick={onClose}>Batal</button>
      <button type="submit" className={buttonClass.primary} disabled={disabled}>{submitLabel}</button>
    </div>
  );
}

type CreateField = "code" | "name" | "latitude" | "longitude";

function CreateForm({ onClose, onSubmit }: { onClose: () => void; onSubmit: (body: CreateParkingLocationBody) => void }) {
  const [values, setValues] = useState<Record<CreateField, string>>({ code: "", name: "", latitude: "", longitude: "" });
  const [status, setStatus] = useState<LocationStatus>("MENUNGGU_VERIFIKASI");
  const [errors, setErrors] = useState<Partial<Record<CreateField, string>>>({});

  const set = (field: CreateField) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const latitude = parseCoordinate(values.latitude, "Latitude", 90);
    const longitude = parseCoordinate(values.longitude, "Longitude", 180);
    const next = {
      code: validateRequiredText(values.code, "Kode lokasi", LIMITS.locationCode),
      name: validateRequiredText(values.name, "Nama lokasi", LIMITS.locationName),
      latitude: latitude.error,
      longitude: longitude.error,
    };
    setErrors(next);
    if (next.code || next.name || latitude.value === undefined || longitude.value === undefined) return;
    // Exactly the fields POST accepts: no addressNote, no sourceType.
    onSubmit({
      code: values.code.trim(),
      name: values.name.trim(),
      latitude: latitude.value,
      longitude: longitude.value,
      status,
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <TextField
        label="Kode lokasi" required value={values.code} onChange={set("code")} error={errors.code} autoComplete="off"
        hint={`Wajib unik, maksimal ${LIMITS.locationCode} karakter. Tidak dapat diubah setelah disimpan.`}
      />
      <TextField
        label="Nama lokasi" required value={values.name} onChange={set("name")} error={errors.name} autoComplete="off"
        hint={`Maksimal ${LIMITS.locationName} karakter.`}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Latitude" required inputMode="text" value={values.latitude} onChange={set("latitude")}
          error={errors.latitude} placeholder="-7.2574719" autoComplete="off"
          hint="-90 sampai 90, maksimal 7 desimal."
        />
        <TextField
          label="Longitude" required inputMode="text" value={values.longitude} onChange={set("longitude")}
          error={errors.longitude} placeholder="112.7520883" autoComplete="off"
          hint="-180 sampai 180, maksimal 7 desimal."
        />
      </div>
      <SelectField label="Status" value={status} options={LOCATION_STATUS_OPTIONS} onChange={setStatus} hint={<LocationStatusHelp />} />
      <p className="text-xs text-kapur-500">
        Koordinat tidak dapat diubah setelah disimpan. Sumber data ditetapkan server sebagai SIMULASI.
        Catatan alamat dapat ditambahkan lewat "Ubah" setelah lokasi tersimpan.
      </p>
      <FormButtons onClose={onClose} submitLabel="Tinjau lokasi baru" />
    </form>
  );
}

interface EditFormProps {
  location: ParkingLocation;
  onClose: () => void;
  onSubmit: (location: ParkingLocation, body: UpdateParkingLocationBody) => void;
}

function EditForm({ location, onClose, onSubmit }: EditFormProps) {
  const [name, setName] = useState(location.name);
  const [status, setStatus] = useState<LocationStatus>(location.status);
  const [note, setNote] = useState(location.addressNote ?? "");
  const [errors, setErrors] = useState<{ name?: string; note?: string }>({});

  const changes = diffLocation(location, name, status, note);
  const unchanged = Object.keys(changes).length === 0;
  const noteEmptied = note.trim() === "" && (location.addressNote ?? "").trim() !== "";

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const next = {
      name: validateRequiredText(name, "Nama lokasi", LIMITS.locationName),
      note: charLength(note.trim()) > LIMITS.addressNote
        ? `Catatan alamat maksimal ${LIMITS.addressNote} karakter (sekarang ${charLength(note.trim())}).`
        : undefined,
    };
    setErrors(next);
    if (next.name || next.note || unchanged) return;
    onSubmit(location, changes);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <dl className="grid gap-x-4 gap-y-2 rounded-control bg-kapur-25 p-3 text-sm sm:grid-cols-2">
        <div><dt className="text-kapur-500">Kode</dt><dd className="font-medium break-all">{location.code}</dd></div>
        <div><dt className="text-kapur-500">Sumber data</dt><dd className="font-medium">{location.sourceType}</dd></div>
        <div><dt className="text-kapur-500">Latitude</dt><dd className="font-medium tabular-nums">{location.latitude}</dd></div>
        <div><dt className="text-kapur-500">Longitude</dt><dd className="font-medium tabular-nums">{location.longitude}</dd></div>
        <p className="text-xs text-kapur-500 sm:col-span-2">Kode dan koordinat tidak dapat diubah.</p>
      </dl>
      <TextField
        label="Nama lokasi" required value={name} autoComplete="off" error={errors.name}
        onChange={(value) => {
          setName(value);
          setErrors((e) => ({ ...e, name: undefined }));
        }}
        hint={`Maksimal ${LIMITS.locationName} karakter.`}
      />
      <SelectField label="Status" value={status} options={LOCATION_STATUS_OPTIONS} onChange={setStatus} hint={<LocationStatusHelp />} />
      <TextAreaField
        label="Catatan alamat" value={note} error={errors.note}
        onChange={(value) => {
          setNote(value);
          setErrors((e) => ({ ...e, note: undefined }));
        }}
        hint={`Maksimal ${LIMITS.addressNote} karakter. Kosongkan kolom ini untuk menghapus catatan alamat.`}
      />
      {noteEmptied && (
        <p role="status" className="text-sm font-medium text-st-ditinjau-fg">
          Catatan alamat akan dihapus setelah disimpan.
        </p>
      )}
      {unchanged && <p className="text-sm text-kapur-700">Belum ada perubahan untuk disimpan.</p>}
      <FormButtons onClose={onClose} submitLabel="Tinjau perubahan" disabled={unchanged} />
    </form>
  );
}
