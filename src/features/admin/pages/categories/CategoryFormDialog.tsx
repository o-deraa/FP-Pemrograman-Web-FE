import { useState, type FormEvent } from "react";
import type { Category } from "../../../../types/api";
import type { CreateCategoryBody, UpdateCategoryBody } from "../../api/types";
import { AdminDialog } from "../../components/AdminDialog";
import { RadioGroupField, TextField } from "../../components/fields";
import { buttonClass } from "../../components/ui";
import { LIMITS, validateRequiredText } from "../../utils/validation";

export type CategoryFormTarget = { mode: "create" } | { mode: "edit"; category: Category };

type ActiveValue = "aktif" | "nonaktif";
const ACTIVE_OPTIONS = [
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Nonaktif" },
] as const satisfies readonly { value: ActiveValue; label: string }[];

interface CategoryFormDialogProps {
  target: CategoryFormTarget | null;
  /** Full category list, used to warn about a duplicate name before asking the backend. */
  existing: readonly Category[];
  onClose: () => void;
  onSubmitCreate: (body: CreateCategoryBody) => void;
  onSubmitUpdate: (category: Category, body: UpdateCategoryBody) => void;
}

/** Only the fields that differ from the stored category; `{}` means nothing changed. */
export function diffCategory(category: Category, name: string, isActive: boolean): UpdateCategoryBody {
  const body: UpdateCategoryBody = {};
  const trimmed = name.trim();
  if (trimmed !== category.name) body.name = trimmed;
  if (isActive !== category.isActive) body.isActive = isActive;
  return body;
}

export function CategoryFormDialog({ target, existing, onClose, onSubmitCreate, onSubmitUpdate }: CategoryFormDialogProps) {
  const title = target?.mode === "edit" ? "Ubah kategori" : "Tambah kategori";
  return (
    <AdminDialog open={target !== null} title={title} onClose={onClose}>
      {target && (
        <CategoryForm
          key={target.mode === "edit" ? target.category.id : "create"}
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

function CategoryForm({
  target, existing, onClose, onSubmitCreate, onSubmitUpdate,
}: Omit<CategoryFormDialogProps, "target"> & { target: CategoryFormTarget }) {
  const original = target.mode === "edit" ? target.category : null;
  const [name, setName] = useState(original?.name ?? "");
  const [active, setActive] = useState<ActiveValue>(original?.isActive === false ? "nonaktif" : "aktif");
  const [nameError, setNameError] = useState<string>();

  const changes = original ? diffCategory(original, name, active === "aktif") : null;
  const unchanged = changes !== null && Object.keys(changes).length === 0;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    let error = validateRequiredText(name, "Nama kategori", LIMITS.categoryName);
    if (!error && existing.some((c) => c.name === trimmed && c.id !== original?.id)) {
      error = "Nama kategori sudah dipakai kategori lain.";
    }
    setNameError(error);
    if (error) return;
    if (original) {
      if (changes && !unchanged) onSubmitUpdate(original, changes);
    } else {
      onSubmitCreate({ name: trimmed });
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <TextField
        label="Nama kategori"
        required
        value={name}
        onChange={(value) => {
          setName(value);
          if (nameError) setNameError(undefined);
        }}
        error={nameError}
        hint={`Wajib unik, maksimal ${LIMITS.categoryName} karakter. Spasi di awal dan akhir dibuang.`}
        autoComplete="off"
      />
      {original ? (
        <RadioGroupField
          legend="Status"
          value={active}
          options={ACTIVE_OPTIONS}
          onChange={setActive}
          hint="Menonaktifkan tidak menghapus kategori dan tidak memutus laporan lama. Kategori nonaktif tidak ditawarkan di form laporan masyarakat."
        />
      ) : (
        <p className="text-xs text-slate-600">Status awal kategori baru ditentukan oleh server.</p>
      )}
      {unchanged && <p className="text-sm text-slate-700">Belum ada perubahan untuk disimpan.</p>}
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" className={buttonClass.secondary} onClick={onClose}>Batal</button>
        <button type="submit" className={buttonClass.primary} disabled={unchanged}>
          {original ? "Tinjau perubahan" : "Tinjau kategori baru"}
        </button>
      </div>
    </form>
  );
}
