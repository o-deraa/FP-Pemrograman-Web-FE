import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ApiRequestError } from "../../../../api/client";
import { REPORT_LABELS } from "../../../../constants/domain";
import type { AdminReportDetail } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import { AdminDialog } from "../../components/AdminDialog";
import { TextAreaField } from "../../components/fields";
import { InlineAlert } from "../../components/InlineAlert";
import { buttonClass, focusRing } from "../../components/ui";
import { evidenceFileProblem, EVIDENCE_TYPES, SUMMARY_MAX, SUMMARY_MIN } from "./resolveRules";

interface ResolveDialogProps {
  open: boolean;
  report: AdminReportDetail;
  gateway: AdminGateway;
  onClose: () => void;
  /** Request succeeded; the page reloads the report and shows `message`. */
  onDone: (message: string) => void;
  /** The status changed elsewhere; the page closes the dialog and reloads. */
  onStale: (serverMessage: string) => void;
}

/** Summary and one evidence photo. Locked against double submission and Escape while pending. */
export function ResolveDialog({ open, ...props }: ResolveDialogProps) {
  const [pending, setPending] = useState(false);
  return (
    <AdminDialog open={open} title="Selesaikan laporan?" onClose={props.onClose} dismissible={!pending}>
      <ResolveForm {...props} onPendingChange={setPending} />
    </AdminDialog>
  );
}

/**
 * Local preview of the chosen file. The object URL is revoked when the file is
 * replaced or removed, and when the dialog closes (this component unmounts).
 */
function FilePreview({ file }: { file: File }) {
  const [url, setUrl] = useState<string>();
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    setBroken(false);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return (
    <figure className="mt-2">
      {url && !broken && (
        <img src={url} alt="Pratinjau foto bukti yang dipilih" className="max-h-48 w-full rounded-control border border-kapur-200 bg-kapur-100 object-contain" onError={() => setBroken(true)} />
      )}
      {broken && <p className="rounded-control bg-kapur-100 p-3 text-sm text-kapur-500">Pratinjau tidak dapat ditampilkan.</p>}
      <figcaption className="mt-1 text-xs wrap-anywhere text-kapur-500">
        {file.name} · {(file.size / 1_048_576).toFixed(2)} MiB
      </figcaption>
    </figure>
  );
}

type ResolveFormProps = Omit<ResolveDialogProps, "open"> & { onPendingChange: (pending: boolean) => void };

// AdminDialog renders its content only while open, so the form starts empty each time.
function ResolveForm({ report, gateway, onPendingChange, onClose, onDone, onStale }: ResolveFormProps) {
  const [summary, setSummary] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<{ summary?: string; file?: string }>({});
  const [requestError, setRequestError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const fileId = useId();

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0] ?? null;
    const problem = next ? evidenceFileProblem(next) ?? undefined : undefined;
    setFile(problem ? null : next);
    setErrors((e) => ({ ...e, file: problem }));
    // A refused file is removed from the input too, so it cannot look selected.
    if (problem) event.target.value = "";
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pendingRef.current) return;
    const text = summary.trim();
    const next = {
      summary: text.length < SUMMARY_MIN ? `Ringkasan wajib diisi, minimal ${SUMMARY_MIN} karakter.`
        : text.length > SUMMARY_MAX ? `Ringkasan maksimal ${SUMMARY_MAX} karakter (sekarang ${text.length}).` : undefined,
      file: file ? undefined : errors.file ?? "Pilih satu foto bukti.",
    };
    setErrors(next);
    if (next.summary || !file) return;

    pendingRef.current = true;
    setPending(true);
    onPendingChange(true);
    setRequestError(null);
    try {
      await gateway.reports.resolve(report.id, { summary: text, evidenceFile: file });
      onDone(`Laporan ${report.publicCode} selesai.`);
    } catch (cause) {
      if (cause instanceof ApiRequestError && cause.status === 409 && cause.code === "INVALID_STATUS_TRANSITION") {
        onStale(cause.message);
      } else {
        setRequestError(cause);
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
      onPendingChange(false);
    }
  }

  const errorId = `${fileId}-error`;
  const hintId = `${fileId}-hint`;
  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-3 text-sm text-st-ditinjau-fg">
        <p>
          Status laporan <strong>{report.publicCode}</strong> berubah dari {REPORT_LABELS[report.status]} menjadi{" "}
          <strong>{REPORT_LABELS.SELESAI}</strong>.
        </p>
        <p className="mt-2">
          {REPORT_LABELS.SELESAI} adalah status akhir: tidak dapat dibatalkan, dan penugasan tim yang aktif ditutup.
          Menyelesaikan laporan bukan putusan bahwa juru parkir bersalah atau tidak bersalah.
        </p>
      </div>

      <TextAreaField
        label="Ringkasan hasil"
        required
        rows={5}
        value={summary}
        disabled={pending}
        error={errors.summary}
        hint={`Wajib, ${SUMMARY_MIN}–${SUMMARY_MAX} karakter. Tercatat di riwayat status dan dapat dilihat admin serta pelapor; tidak tampil ke publik.`}
        onChange={(value) => {
          setSummary(value);
          setErrors((e) => ({ ...e, summary: undefined }));
        }}
      />

      <div>
        <label htmlFor={fileId} className="block text-sm font-medium text-kapur-900">
          Foto bukti tindak lanjut<span className="text-st-invalid-fg" aria-hidden="true"> *</span>
        </label>
        <input
          id={fileId}
          type="file"
          accept={EVIDENCE_TYPES.join(",")}
          disabled={pending}
          onChange={chooseFile}
          aria-required="true"
          aria-invalid={errors.file ? true : undefined}
          aria-describedby={errors.file ? `${hintId} ${errorId}` : hintId}
          className={`mt-1 block w-full text-sm text-kapur-900 file:mr-3 file:rounded-control file:border file:border-kapur-300 file:bg-kapur-0 file:px-3 file:py-2 file:text-sm file:font-semibold ${focusRing}`}
        />
        <p id={hintId} className="mt-1 text-xs text-kapur-500">
          Satu foto JPEG, PNG, atau WebP, maksimal 10 MiB. Foto bersifat privat, tidak tampil ke publik.
        </p>
        {errors.file && <p id={errorId} className="mt-1 text-sm font-medium text-st-invalid-fg">{errors.file}</p>}
        {file && <FilePreview file={file} />}
      </div>

      {pending && <p role="status" className="text-sm text-kapur-700">Mengunggah foto dan menyimpan…</p>}
      {requestError !== null && <InlineAlert error={requestError} />}
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" className={buttonClass.secondary} onClick={onClose} disabled={pending}>Batal</button>
        <button type="submit" className={buttonClass.primary} disabled={pending} aria-busy={pending || undefined}>
          {pending ? "Mengunggah…" : "Selesaikan laporan"}
        </button>
      </div>
    </form>
  );
}
