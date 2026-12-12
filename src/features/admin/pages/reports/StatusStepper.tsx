import type { ReportStatus } from "../../../../constants/domain";
import { REPORT_LABELS } from "../../../../constants/domain";
import type { PrivateStatusLog } from "../../../../types/api";
import { Icon } from "../../components/icons";
import { formatDateTime } from "../../utils/format";

const STEPS: ReportStatus[] = ["TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI", "SELESAI"];

/**
 * Four step tracker for the handling stage (spec 4.3.5). Text first: each step keeps its
 * label, completed steps carry the time they were reached, and the current step is marked
 * for assistive technology as well as visually.
 */
export function StatusStepper({ status, logs }: { status: ReportStatus; logs?: readonly PrivateStatusLog[] }) {
  const index = STEPS.indexOf(status);
  const rejected = status === "DITOLAK";

  if (index === -1) {
    return (
      <p className="mb-4 text-sm text-kapur-500">
        {rejected
          ? "Laporan ditolak sebelum masuk tahap penugasan."
          : `Laporan belum masuk tahap penugasan. Tahap berikutnya: ${REPORT_LABELS.TERVERIFIKASI}.`}
      </p>
    );
  }

  return (
    <section aria-labelledby="stepper-title" className="mb-4">
      <h2 id="stepper-title" className="sr-only">Tahap penanganan</h2>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((step, stepIndex) => {
          const done = stepIndex < index;
          const current = stepIndex === index;
          const reached = logs?.find((log) => log.toStatus === step)?.createdAt;
          return (
            <li
              key={step}
              aria-current={current ? "step" : undefined}
              className={`rounded-control border p-2.5 text-sm ${
                current
                  ? "border-laut-600 bg-laut-50"
                  : done
                    ? "border-kapur-200 bg-kapur-0"
                    : "border-kapur-200 bg-kapur-25"}`}
            >
              <span className={`flex items-center gap-1.5 font-semibold ${current ? "text-laut-700" : done ? "text-kapur-900" : "text-kapur-500"}`}>
                {done ? <Icon name="check" size={14} /> : <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
                {REPORT_LABELS[step]}
              </span>
              {reached && <span className="mt-1 block text-xs text-kapur-500">{formatDateTime(reached)}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
