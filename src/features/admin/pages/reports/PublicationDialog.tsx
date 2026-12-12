import { useId, useRef, useState, type FormEvent } from "react";
import { ApiRequestError } from "../../../../api/client";
import type { AdminReportDetail, PublicationRequest } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import { AdminDialog } from "../../components/AdminDialog";
import { TextAreaField } from "../../components/fields";
import { InlineAlert } from "../../components/InlineAlert";
import { buttonClass, focusRing } from "../../components/ui";
import { PublicationPreview } from "./PublicationPreview";
import {
  initialPublicationForm, publicationChanges, PUBLIC_TEXT_MAX, REASON_MAX, type PublicationChanges,
} from "./publicationRules";

/**
 * 409 codes that mean the form was built on outdated data: the settings already match,
 * they were changed concurrently, or the status no longer allows publication.
 */
const OUTDATED_CODES = ["PUBLICATION_UNCHANGED", "CONFLICT", "INVALID_STATUS_TRANSITION"];

interface PublicationDialogProps {
  open: boolean;
  report: AdminReportDetail;
  gateway: AdminGateway;
  onClose: () => void;
  /** Request succeeded; the page reloads the report and shows `message`. */
  onDone: (message: string) => void;
  /** One of the 409s above; the page closes the dialog, shows `serverMessage`, and reloads. */
  onConflict: (serverMessage: string) => void;
}

/**
 * Public point and public text of one report. Locks against double submission and
 * cannot be closed with Escape while pending.
 */
export function PublicationDialog({ open, report, gateway, onClose, onDone, onConflict }: PublicationDialogProps) {
  const [pending, setPending] = useState(false);
  return (
    <AdminDialog open={open} title="Atur publikasi" onClose={onClose} dismissible={!pending}>
      <PublicationFormBody
        report={report}
        gateway={gateway}
        onPendingChange={setPending}
        onClose={onClose}
        onDone={onDone}
        onConflict={onConflict}
      />
    </AdminDialog>
  );
}

function changeSummary(changes: PublicationChanges, report: AdminReportDetail): string[] {
  const lines: string[] = [];
  if (changes.publishLocation !== undefined) {
    lines.push(changes.publishLocation ? "Titik lokasi: tidak tampil → tampil" : "Titik lokasi: tampil → tidak tampil");
  }
  if (changes.publicDescription !== undefined) {
    lines.push(changes.publicDescription === null ? "Teks publik: ditarik"
      : report.publicDescription ? "Teks publik: diubah" : "Teks publik: ditambahkan");
  }
  return lines;
}

interface FormBodyProps extends Omit<PublicationDialogProps, "open"> {
  onPendingChange: (pending: boolean) => void;
}

// AdminDialog renders its content only while open, so the form starts from the
// current report each time.
function PublicationFormBody({ report, gateway, onPendingChange, onClose, onDone, onConflict }: FormBodyProps) {
  const [form, setForm] = useState(() => initialPublicationForm(report));
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<{ text?: string; reason?: string }>({});
  const [requestError, setRequestError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const pointId = useId();
  const changes = publicationChanges(report, form);
  const summary = changeSummary(changes, report);
  const textLength = form.text.trim().length;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pendingRef.current || summary.length === 0) return;
    const trimmedReason = reason.trim();
    const next = {
      text: changes.publicDescription && changes.publicDescription.length > PUBLIC_TEXT_MAX
        ? `Teks publik maksimal ${PUBLIC_TEXT_MAX} karakter (sekarang ${changes.publicDescription.length}).` : undefined,
      reason: trimmedReason === "" ? "Alasan perubahan wajib diisi."
        : trimmedReason.length > REASON_MAX ? `Alasan maksimal ${REASON_MAX} karakter (sekarang ${trimmedReason.length}).` : undefined,
    };
    setErrors(next);
    if (next.text || next.reason) return;

    pendingRef.current = true;
    setPending(true);
    onPendingChange(true);
    setRequestError(null);
    try {
      // `changes` holds at least one of the two fields, as PublicationRequest requires.
      await gateway.reports.updatePublication(report.id, { ...changes, reason: trimmedReason } as PublicationRequest);
      onDone(`Pengaturan publikasi laporan ${report.publicCode} disimpan.`);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 409 && OUTDATED_CODES.includes(error.code)) {
        onConflict(error.message);
      } else {
        // Everything else (422, 401, 403, network, …) stays here, with the input kept.
        setRequestError(error);
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
      onPendingChange(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-kapur-700">
        Laporan <strong>{report.publicCode}</strong>. Perubahan publikasi tidak mengubah status laporan.
      </p>

      <div>
        <label className="flex items-start gap-2 text-sm font-medium text-kapur-900">
          <input
            type="checkbox"
            checked={form.publishLocation}
            disabled={pending}
            aria-describedby={`${pointId}-hint`}
            onChange={(event) => setForm((f) => ({ ...f, publishLocation: event.target.checked }))}
            className={`mt-0.5 h-4 w-4 shrink-0 accent-laut-600 ${focusRing}`}
          />
          Tampilkan titik lokasi persis ke publik
        </label>
        <p id={`${pointId}-hint`} className="mt-1 pl-6 text-xs text-kapur-500">
          Koordinat kejadian: <span className="tabular-nums">{report.latitude}, {report.longitude}</span>
        </p>
        {report.publishLocation && !form.publishLocation && (
          <p className="mt-2 rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-2 text-sm text-st-ditinjau-fg">
            Titik lokasi akan ditarik dari tampilan publik setelah disimpan. Koordinat asli tidak berubah.
          </p>
        )}
      </div>

      <div>
        <p className="mb-2 rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-3 text-sm text-st-ditinjau-fg">
          Teks ini tampil ke publik. Tulis hasil suntingan Anda, jangan menyalin uraian asli. Jangan memuat identitas
          pelapor, NIK, alamat rumah, nomor pribadi, atau riwayat tuduhan terhadap seseorang. Laporan tetap berlabel
          dugaan pelanggaran.
        </p>
        <TextAreaField
          label="Teks publik"
          rows={6}
          value={form.text}
          disabled={pending}
          error={errors.text}
          hint={`Opsional, maksimal ${PUBLIC_TEXT_MAX} karakter (sekarang ${textLength}). Kosongkan untuk tidak menampilkan teks.`}
          onChange={(text) => {
            setForm((f) => ({ ...f, text }));
            setErrors((e) => ({ ...e, text: undefined }));
          }}
        />
        {changes.publicDescription === null && (
          <p className="mt-2 rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-2 text-sm text-st-ditinjau-fg">
            Teks publik akan ditarik setelah disimpan.
          </p>
        )}
      </div>

      <TextAreaField
        label="Alasan perubahan"
        required
        value={reason}
        disabled={pending}
        error={errors.reason}
        hint={`Wajib, maksimal ${REASON_MAX} karakter. Dicatat di audit log, tidak tampil ke publik.`}
        onChange={(value) => {
          setReason(value);
          setErrors((e) => ({ ...e, reason: undefined }));
        }}
      />

      <PublicationPreview
        report={report}
        publishLocation={form.publishLocation}
        publicDescription={changes.publicDescription !== undefined ? changes.publicDescription : (report.publicDescription ?? null)}
        hasChanges={summary.length > 0}
      />

      <div role="status" className="rounded-control bg-kapur-25 p-3 text-sm text-kapur-900">
        {summary.length === 0 ? "Belum ada perubahan." : (
          <>
            <p className="font-semibold">Yang akan disimpan:</p>
            <ul className="mt-1 list-disc pl-5">
              {summary.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </>
        )}
      </div>

      {requestError !== null && <InlineAlert error={requestError} />}
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" className={buttonClass.secondary} onClick={onClose} disabled={pending}>Batal</button>
        <button
          type="submit"
          className={buttonClass.primary}
          disabled={pending || summary.length === 0}
          aria-busy={pending || undefined}
        >
          {pending ? "Menyimpan…" : "Simpan publikasi"}
        </button>
      </div>
    </form>
  );
}
