import { useId, useState, type FormEvent } from "react";
import type { Attendant, AttendantCard, AttendantPlacement, CardStatus, ParkingLocation } from "../../../../types/api";
import type { CreateAttendantBody, CreateCardBody, CreatePlacementBody, UpdateAttendantBody, UpdateCardBody } from "../../api/types";
import { AdminDialog } from "../../components/AdminDialog";
import { SelectField, TextField } from "../../components/fields";
import { buttonClass } from "../../components/ui";
import { formatDateTime, isoToWibInput, todayWib, wibInputToIso } from "../../utils/format";
import { CARD_STATUSES, CARD_STATUS_LABELS, CARD_STATUS_TEXT } from "./attendantText";

const CODE_MAX = 64;
const NAME_MIN = 2;
const NAME_MAX = 120;
const CARD_NUMBER_MAX = 64;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export type ProfileTarget = { mode: "create" } | { mode: "edit"; attendant: Attendant };

/**
 * Create or edit a juru parkir profile. The form is the only place that validates the shape;
 * the confirmation and the request are the caller's job.
 */
export function AttendantProfileDialog({ target, onClose, onCreate, onUpdate }: {
  target: ProfileTarget | null;
  onClose: () => void;
  onCreate: (body: CreateAttendantBody) => void;
  onUpdate: (body: UpdateAttendantBody) => void;
}) {
  return (
    <AdminDialog open={target !== null} title={target?.mode === "edit" ? "Ubah profil juru parkir" : "Tambah juru parkir"} onClose={onClose} variant="drawer">
      {target && <ProfileForm target={target} onCancel={onClose} onCreate={onCreate} onUpdate={onUpdate} />}
    </AdminDialog>
  );
}

function ProfileForm({ target, onCancel, onCreate, onUpdate }: {
  target: ProfileTarget;
  onCancel: () => void;
  onCreate: (body: CreateAttendantBody) => void;
  onUpdate: (body: UpdateAttendantBody) => void;
}) {
  const editing = target.mode === "edit" ? target.attendant : null;
  const [code, setCode] = useState(editing?.code ?? "");
  const [name, setName] = useState(editing?.name ?? "");
  const [isActive, setIsActive] = useState(editing?.isActive ?? true);
  const [errors, setErrors] = useState<{ code?: string; name?: string }>({});
  const activeId = useId();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    const next = {
      code: editing ? undefined
        : code.trim() === "" ? "Kode juru parkir wajib diisi."
          : code.trim().length > CODE_MAX ? `Kode maksimal ${CODE_MAX} karakter.` : undefined,
      name: trimmedName.length < NAME_MIN ? `Nama minimal ${NAME_MIN} karakter.`
        : trimmedName.length > NAME_MAX ? `Nama maksimal ${NAME_MAX} karakter.` : undefined,
    };
    setErrors(next);
    if (next.code || next.name) return;

    if (editing) {
      const body: UpdateAttendantBody = { name: trimmedName, ...(isActive !== editing.isActive ? { isActive } : {}) };
      if (body.isActive === undefined && body.name === editing.name) return;
      onUpdate(body);
    } else {
      onCreate({ code: code.trim().toUpperCase(), name: trimmedName });
    }
  }

  const changed = editing === null || name.trim() !== editing.name || isActive !== editing.isActive;

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {editing && (
        <p className="text-sm text-ink">
          Kode <strong>{editing.code}</strong> tidak dapat diubah. KTA, penempatan, dan riwayat laporan tetap tersimpan saat profil dinonaktifkan.
        </p>
      )}
      {!editing && (
        <TextField
          label="Kode juru parkir"
          required
          value={code}
          maxLength={CODE_MAX}
          error={errors.code}
          hint="Unik, maksimal 64 karakter. Huruf kecil disimpan sebagai huruf besar."
          onChange={(value) => { setCode(value); setErrors((e) => ({ ...e, code: undefined })); }}
        />
      )}
      <TextField
        label="Nama"
        required
        value={name}
        maxLength={NAME_MAX}
        error={errors.name}
        hint={`${NAME_MIN}–${NAME_MAX} karakter, sesuai data simulasi.`}
        onChange={(value) => { setName(value); setErrors((e) => ({ ...e, name: undefined })); }}
      />
      {editing && (
        <div>
          <label htmlFor={activeId} className="flex items-start gap-2 text-sm font-medium text-ink">
            <input
              id={activeId}
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-asphalt"
            />
            Profil aktif
          </label>
          <p className="mt-1 pl-6 text-xs text-ink-muted">
            Menonaktifkan profil tidak menghapus KTA, penempatan, maupun riwayat laporan. Juru parkir nonaktif tidak dapat ditempatkan baru.
          </p>
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" className={buttonClass.secondary} onClick={onCancel}>Batal</button>
        <button type="submit" className={buttonClass.primary} disabled={!changed}>
          {editing ? "Ubah profil" : "Tambah juru parkir"}
        </button>
      </div>
    </form>
  );
}

export type CardTarget = { mode: "create" } | { mode: "edit"; card: AttendantCard };

/** One KTA: create with all fields, or change status and `validUntil` only. */
export function AttendantCardDialog({ target, onClose, onCreate, onUpdate }: {
  target: CardTarget | null;
  onClose: () => void;
  onCreate: (body: CreateCardBody) => void;
  onUpdate: (body: UpdateCardBody) => void;
}) {
  return (
    <AdminDialog open={target !== null} title={target?.mode === "edit" ? "Ubah KTA" : "Catat KTA"} onClose={onClose} variant="drawer">
      {target && <CardForm target={target} onCancel={onClose} onCreate={onCreate} onUpdate={onUpdate} />}
    </AdminDialog>
  );
}

function CardForm({ target, onCancel, onCreate, onUpdate }: {
  target: CardTarget;
  onCancel: () => void;
  onCreate: (body: CreateCardBody) => void;
  onUpdate: (body: UpdateCardBody) => void;
}) {
  const editing = target.mode === "edit" ? target.card : null;
  const [cardNumber, setCardNumber] = useState(editing?.cardNumber ?? "");
  const [validFrom, setValidFrom] = useState(editing?.validFrom ?? todayWib());
  const [validUntil, setValidUntil] = useState(editing?.validUntil ?? "");
  const [status, setStatus] = useState<CardStatus>(editing?.status ?? "AKTIF");
  const [errors, setErrors] = useState<{ cardNumber?: string; validFrom?: string; validUntil?: string }>({});

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const next = {
      cardNumber: editing ? undefined
        : cardNumber.trim() === "" ? "Nomor KTA wajib diisi."
          : cardNumber.trim().length > CARD_NUMBER_MAX ? `Nomor KTA maksimal ${CARD_NUMBER_MAX} karakter.` : undefined,
      validFrom: !DATE_ONLY.test(validFrom) ? "Tanggal mulai wajib diisi." : undefined,
      validUntil: !DATE_ONLY.test(validUntil) ? "Tanggal akhir wajib diisi."
        : validUntil < validFrom ? "Tanggal akhir tidak boleh sebelum tanggal mulai." : undefined,
    };
    setErrors(next);
    if (next.cardNumber || next.validFrom || next.validUntil) return;

    if (editing) {
      const body: UpdateCardBody = {
        ...(status !== editing.status ? { status } : {}),
        ...(validUntil !== editing.validUntil ? { validUntil } : {}),
      };
      if (body.status === undefined && body.validUntil === undefined) return;
      onUpdate(body);
    } else {
      onCreate({ cardNumber: cardNumber.trim(), validFrom, validUntil, status });
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {editing ? (
        <p className="text-sm text-ink">
          Nomor <strong>{editing.cardNumber}</strong> dan tanggal mulai tidak dapat diubah. Hanya status dan tanggal akhir yang dapat diperbarui.
        </p>
      ) : (
        <TextField
          label="Nomor KTA"
          required
          value={cardNumber}
          maxLength={CARD_NUMBER_MAX}
          error={errors.cardNumber}
          hint="Unik di seluruh data, maksimal 64 karakter. Hanya admin yang melihat nomor lengkap."
          onChange={(value) => { setCardNumber(value); setErrors((e) => ({ ...e, cardNumber: undefined })); }}
        />
      )}
      <TextField
        label="Berlaku mulai"
        required
        type="date"
        value={validFrom}
        disabled={editing !== null}
        error={errors.validFrom}
        hint="Tanggal kalender, inklusif."
        onChange={(value) => { setValidFrom(value); setErrors((e) => ({ ...e, validFrom: undefined })); }}
      />
      <TextField
        label="Berlaku sampai"
        required
        type="date"
        value={validUntil}
        min={validFrom || undefined}
        error={errors.validUntil}
        hint="Tanggal kalender, inklusif."
        onChange={(value) => { setValidUntil(value); setErrors((e) => ({ ...e, validUntil: undefined })); }}
      />
      <SelectField
        label="Status KTA"
        value={status}
        onChange={(value) => setStatus(value)}
        options={CARD_STATUSES.map((value) => ({ value, label: CARD_STATUS_LABELS[value] }))}
        hint={CARD_STATUS_TEXT[status]}
      />
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" className={buttonClass.secondary} onClick={onCancel}>Batal</button>
        <button type="submit" className={buttonClass.primary}>{editing ? "Simpan KTA" : "Catat KTA"}</button>
      </div>
    </form>
  );
}

export type PlacementTarget =
  | { mode: "create"; locations: readonly ParkingLocation[] }
  | { mode: "end"; placement: AttendantPlacement; locationName: string };

/** Place a juru parkir at a location, or close a running placement without deleting history. */
export function AttendantPlacementDialog({ target, onClose, onCreate, onEnd }: {
  target: PlacementTarget | null;
  onClose: () => void;
  onCreate: (body: CreatePlacementBody) => void;
  onEnd: (placementId: string, endAt: string) => void;
}) {
  return (
    <AdminDialog
      open={target !== null}
      title={target?.mode === "end" ? "Akhiri penempatan" : "Tempatkan juru parkir"}
      onClose={onClose}
    >
      {target && <PlacementForm target={target} onCancel={onClose} onCreate={onCreate} onEnd={onEnd} />}
    </AdminDialog>
  );
}

function PlacementForm({ target, onCancel, onCreate, onEnd }: {
  target: PlacementTarget;
  onCancel: () => void;
  onCreate: (body: CreatePlacementBody) => void;
  onEnd: (placementId: string, endAt: string) => void;
}) {
  const ending = target.mode === "end" ? target : null;
  const [locationId, setLocationId] = useState("");
  const [startAt, setStartAt] = useState(isoToWibInput(new Date().toISOString()));
  const [endAt, setEndAt] = useState(ending ? isoToWibInput(new Date().toISOString()) : "");
  const [errors, setErrors] = useState<{ locationId?: string; startAt?: string; endAt?: string }>({});

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (ending) {
      const next = {
        endAt: endAt === "" ? "Tanggal akhir wajib diisi."
          : new Date(wibInputToIso(endAt)) <= new Date(ending.placement.startAt)
            ? "Tanggal akhir harus setelah tanggal mulai penempatan." : undefined,
      };
      setErrors(next);
      if (next.endAt) return;
      onEnd(ending.placement.id, wibInputToIso(endAt));
      return;
    }

    const next = {
      locationId: locationId === "" ? "Lokasi wajib dipilih." : undefined,
      startAt: startAt === "" ? "Tanggal mulai wajib diisi." : undefined,
    };
    setErrors(next);
    if (next.locationId || next.startAt) return;
    onCreate({ locationId, startAt: wibInputToIso(startAt) });
  }

  if (target.mode === "end") {
    const ending = target;
    return (
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-ink">
          Penempatan di <strong>{ending.locationName}</strong> sejak <strong>{formatDateTime(ending.placement.startAt)}</strong>{" "}
          akan ditutup. Riwayat tidak dihapus.
        </p>
        <TextField
          label="Berakhir pada"
          required
          type="datetime-local"
          value={endAt}
          min={isoToWibInput(ending.placement.startAt)}
          error={errors.endAt}
          hint="WIB. Harus setelah tanggal mulai."
          onChange={(value) => { setEndAt(value); setErrors((e) => ({ ...e, endAt: undefined })); }}
        />
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" className={buttonClass.secondary} onClick={onCancel}>Batal</button>
          <button type="submit" className={buttonClass.primary}>Akhiri penempatan</button>
        </div>
      </form>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-ink">
        Penempatan baru dibuat terbuka. Server memeriksa juru parkir aktif, lokasi RESMI AKTIF, KTA aktif pada tanggal mulai, dan rentang yang tidak bertumpang tindih.
      </p>
      <SelectField
        label="Lokasi parkir"
        value={locationId}
        onChange={(value) => { setLocationId(value); setErrors((e) => ({ ...e, locationId: undefined })); }}
        options={[
          { value: "", label: "Pilih lokasi" },
          ...target.locations.map((l) => ({
            value: l.id,
            label: `${l.name} (${l.code})${l.status === "RESMI_AKTIF" ? "" : " · tidak aktif"}`,
          })),
        ]}
        error={errors.locationId}
      />
      <TextField
        label="Mulai pada"
        required
        type="datetime-local"
        value={startAt}
        error={errors.startAt}
        hint="WIB. KTA harus berlaku pada tanggal kalender ini."
        onChange={(value) => { setStartAt(value); setErrors((e) => ({ ...e, startAt: undefined })); }}
      />
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" className={buttonClass.secondary} onClick={onCancel}>Batal</button>
        <button type="submit" className={buttonClass.primary}>Tempatkan</button>
      </div>
    </form>
  );
}
