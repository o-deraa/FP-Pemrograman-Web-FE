import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { ApiRequestError } from "../../../../api/client";
import { REJECTION_REASONS, REPORT_LABELS, type RejectionReason } from "../../../../constants/domain";
import type { AdminReportDetail, AdminReportSummary, Id, PublicReportSummary } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import type { ReportDecisionBody } from "../../api/types";
import { AdminDialog } from "../../components/AdminDialog";
import { SelectField, TextAreaField } from "../../components/fields";
import { InlineAlert } from "../../components/InlineAlert";
import { buttonClass } from "../../components/ui";
import { DuplicatePicker, canonicalProblem } from "./DuplicatePicker";
import { NEXT_STATUS } from "./reportActions";
import { REJECTION_REASON_LABELS } from "./reportText";

/** Actions this dialog can send. */
export type DialogAction = "review" | "accept" | "reject" | "reject-duplicate" | "start";

/** Note limit from the contract; the backend counts `.length` after trimming. */
const NOTE_MAX = 1000;
/** Every reason except DUPLIKAT, which has its own flow with a canonical report. */
const REJECT_REASONS = REJECTION_REASONS.filter((r): r is Exclude<RejectionReason, "DUPLIKAT"> => r !== "DUPLIKAT");

interface ReportActionDialogProps {
  action: DialogAction | null;
  report: AdminReportDetail;
  gateway: AdminGateway;
  onClose: () => void;
  /** Request succeeded; the page reloads the report and shows `message`. */
  onDone: (message: string) => void;
  /** 409 INVALID_STATUS_TRANSITION: the status changed elsewhere (e.g. another tab). */
  onStale: (serverMessage: string) => void;
}

const TITLES: Record<DialogAction, string> = {
  review: "Mulai tinjau laporan?",
  accept: "Verifikasi laporan?",
  reject: "Tolak laporan?",
  "reject-duplicate": "Tolak sebagai duplikat?",
  start: "Mulai tindak lanjut?",
};

/**
 * Confirmation and form for one status change. Locks against double submission
 * (a ref, before the re-render) and cannot be closed with Escape while pending.
 */
export function ReportActionDialog({ action, report, gateway, onClose, onDone, onStale }: ReportActionDialogProps) {
  const [pending, setPending] = useState(false);
  return (
    <AdminDialog open={action !== null} title={action ? TITLES[action] : ""} onClose={onClose} dismissible={!pending}>
      {action && (
        <ActionForm
          key={action}
          action={action}
          report={report}
          gateway={gateway}
          onPendingChange={setPending}
          onClose={onClose}
          onDone={onDone}
          onStale={onStale}
        />
      )}
    </AdminDialog>
  );
}

/** Trimmed note and its validation error; "" stays out of every request body. */
function checkNote(raw: string): { note?: string; error?: string } {
  const note = raw.trim();
  if (note === "") return {};
  if (note.length > NOTE_MAX) return { error: `Catatan maksimal ${NOTE_MAX} karakter (sekarang ${note.length}).` };
  return { note };
}

interface ActionFormProps extends Omit<ReportActionDialogProps, "action"> {
  action: DialogAction;
  onPendingChange: (pending: boolean) => void;
}

function ActionForm({ action, report, gateway, onPendingChange, onClose, onDone, onStale }: ActionFormProps) {
  const [noteInput, setNoteInput] = useState("");
  const [reason, setReason] = useState<Exclude<RejectionReason, "DUPLIKAT"> | "">("");
  const [errors, setErrors] = useState<{ note?: string; reason?: string; canonical?: string }>({});
  const [canonical, setCanonical] = useState<PublicReportSummary | AdminReportSummary | null>(null);
  // Canonical reports the server refused in this dialog; they cannot be picked again.
  const [rejectedIds, setRejectedIds] = useState<ReadonlySet<Id>>(new Set());
  const [requestError, setRequestError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const from = REPORT_LABELS[report.status];
  const to = REPORT_LABELS[NEXT_STATUS[action]];

  async function send(run: () => Promise<unknown>, message: string) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    onPendingChange(true);
    setRequestError(null);
    try {
      await run();
      onDone(message);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 409 && error.code === "INVALID_STATUS_TRANSITION") {
        onStale(error.message);
      } else if (error instanceof ApiRequestError && error.status === 409 && error.code === "INVALID_CANONICAL_REPORT" && canonical) {
        // Stay in the dialog: the admin picks another canonical report.
        const refused = canonical.id;
        setRejectedIds((prev) => new Set(prev).add(refused));
        setCanonical(null);
        setRequestError(error);
      } else {
        setRequestError(error);
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
      onPendingChange(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pendingRef.current) return;
    const { note, error: noteError } = action === "accept" ? {} : checkNote(noteInput);
    const reasonError = action === "reject" && reason === "" ? "Pilih alasan penolakan." : undefined;
    const canonicalError = action !== "reject-duplicate" ? undefined
      : !canonical ? "Pilih laporan kanonis terlebih dahulu."
        : canonicalProblem(canonical, report.id, rejectedIds) ?? undefined;
    setErrors({ note: noteError, reason: reasonError, canonical: canonicalError });
    if (noteError || reasonError || canonicalError) return;

    if (action === "start") {
      void send(() => gateway.reports.start(report.id, note ? { note } : {}), `Laporan ${report.publicCode} sekarang berstatus ${to}.`);
    } else if (action === "review") {
      void send(() => gateway.reports.review(report.id, note ? { note } : {}), `Laporan ${report.publicCode} sekarang berstatus ${to}.`);
    } else if (action === "accept") {
      const body: ReportDecisionBody = { decision: "TERIMA" };
      void send(() => gateway.reports.decide(report.id, body), `Laporan ${report.publicCode} terverifikasi.`);
    } else if (action === "reject-duplicate" && canonical) {
      const body: ReportDecisionBody = {
        decision: "TOLAK", rejectionReason: "DUPLIKAT", duplicateOfReportId: canonical.id, ...(note ? { rejectionNote: note } : {}),
      };
      void send(() => gateway.reports.decide(report.id, body), `Laporan ${report.publicCode} ditolak sebagai duplikat dari ${canonical.publicCode}.`);
    } else if (action === "reject" && reason !== "") {
      const body: ReportDecisionBody = { decision: "TOLAK", rejectionReason: reason, ...(note ? { rejectionNote: note } : {}) };
      void send(() => gateway.reports.decide(report.id, body), `Laporan ${report.publicCode} ditolak (${REJECTION_REASON_LABELS[reason]}).`);
    }
  }

  const consequence: Record<DialogAction, ReactNode> = {
    start: (
      <>
        <p>Status laporan <strong>{report.publicCode}</strong> berubah dari {from} menjadi <strong>{to}</strong>.</p>
        <p className="mt-2">
          Alur status tidak menyediakan jalan kembali ke {from}. Tahap berikutnya adalah mencatat hasil beserta foto bukti.
          Laporan tetap berlabel dugaan pelanggaran.
        </p>
      </>
    ),
    review: (
      <>
        <p>Status laporan <strong>{report.publicCode}</strong> berubah dari {from} menjadi <strong>{to}</strong>.</p>
        <p className="mt-2">
          Alur status tidak menyediakan jalan kembali ke {from}. Setelah ditinjau, laporan dapat diverifikasi atau ditolak.
        </p>
      </>
    ),
    accept: (
      <>
        <p>Status laporan <strong>{report.publicCode}</strong> berubah dari {from} menjadi <strong>{to}</strong>.</p>
        <p className="mt-2">
          Tahap berikutnya dalam alur adalah penugasan tim. Alur status tidak menyediakan jalan kembali ke {from}.
          Laporan tetap berlabel dugaan pelanggaran.
        </p>
        <p className="mt-2">Verifikasi ini tidak menyetujui publikasi titik lokasi maupun teks publik.</p>
      </>
    ),
    reject: (
      <>
        <p>Status laporan <strong>{report.publicCode}</strong> berubah dari {from} menjadi <strong>{to}</strong>.</p>
        <p className="mt-2">
          {to} adalah status akhir dalam alur laporan: tidak ada tahap lanjutan dan tidak ada jalan kembali ke {from}.
        </p>
        <p className="mt-2">
          Menolak berarti laporan tidak ditindaklanjuti. Ini bukan putusan bahwa juru parkir bersalah atau tidak bersalah.
        </p>
        <p className="mt-2">Untuk laporan duplikat, gunakan "Tolak sebagai duplikat".</p>
      </>
    ),
    "reject-duplicate": (
      <>
        <p>Status laporan <strong>{report.publicCode}</strong> berubah dari {from} menjadi <strong>{to}</strong> dengan alasan Duplikat.</p>
        <p className="mt-2">
          Laporan ini ditautkan langsung ke laporan kanonis yang Anda pilih. {to} adalah status akhir dalam alur laporan:
          tidak ada tahap lanjutan dan tidak ada jalan kembali ke {from}.
        </p>
        <p className="mt-2">
          Menolak sebagai duplikat berarti kejadiannya sudah ditangani lewat laporan kanonis. Ini bukan putusan bahwa juru
          parkir bersalah atau tidak bersalah.
        </p>
      </>
    ),
  };

  const noteHint = `Opsional, maksimal ${NOTE_MAX} karakter. Tercatat di riwayat status dan dapat dilihat admin serta pelapor; tidak tampil ke publik.`;
  const rejecting = action === "reject" || action === "reject-duplicate";
  const confirmLabel = {
    review: "Mulai tinjau", accept: "Verifikasi", reject: "Tolak laporan", "reject-duplicate": "Tolak sebagai duplikat",
    start: "Mulai tindak lanjut",
  }[action];
  const noteLabel = rejecting ? "Catatan penolakan" : action === "start" ? "Catatan tindak lanjut" : "Catatan peninjauan";

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <div className={`rounded-control border p-3 text-sm ${rejecting ? "border-st-ditinjau-fg bg-st-ditinjau-bg text-st-ditinjau-fg" : "border-kapur-200 bg-kapur-25 text-kapur-900"}`}>
        {consequence[action]}
      </div>
      {action === "reject" && (
        <SelectField
          label="Alasan penolakan"
          required
          value={reason}
          disabled={pending}
          error={errors.reason}
          onChange={(value) => {
            setReason(value);
            setErrors((e) => ({ ...e, reason: undefined }));
          }}
          options={[
            { value: "", label: "Pilih alasan" },
            ...REJECT_REASONS.map((r) => ({ value: r, label: REJECTION_REASON_LABELS[r] })),
          ]}
        />
      )}
      {action === "reject-duplicate" && (
        <>
          <DuplicatePicker
            report={report}
            gateway={gateway}
            selected={canonical}
            rejectedIds={rejectedIds}
            disabled={pending}
            error={errors.canonical}
            onSelect={(next) => {
              setCanonical(next);
              setErrors((e) => ({ ...e, canonical: undefined }));
            }}
          />
          <p role="status" className="rounded-control bg-kapur-25 p-3 text-sm text-kapur-900">
            {canonical
              ? <>Laporan kanonis terpilih: <strong>{canonical.publicCode}</strong> ({canonical.title})</>
              : "Belum ada laporan kanonis yang dipilih."}
          </p>
        </>
      )}
      {action !== "accept" && (
        <TextAreaField
          label={noteLabel}
          value={noteInput}
          disabled={pending}
          error={errors.note}
          hint={noteHint}
          onChange={(value) => {
            setNoteInput(value);
            setErrors((e) => ({ ...e, note: undefined }));
          }}
        />
      )}
      {requestError !== null && <InlineAlert error={requestError} />}
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" className={buttonClass.secondary} onClick={onClose} disabled={pending}>Batal</button>
        <button
          type="submit"
          className={rejecting ? buttonClass.danger : buttonClass.primary}
          disabled={pending || (action === "reject-duplicate" && !canonical)}
          aria-busy={pending || undefined}
        >
          {pending ? "Menyimpan…" : confirmLabel}
        </button>
      </div>
    </form>
  );
}
