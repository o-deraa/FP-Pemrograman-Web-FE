import type { ReportStatus } from "../../../../constants/domain";
import { REPORT_LABELS } from "../../../../constants/domain";
import type { PrivateStatusLog } from "../../../../types/api";
import { Icon } from "../../components/icons";
import { formatDateTime } from "../../utils/format";

const STEPS: ReportStatus[] = [
  "DIAJUKAN", "DITINJAU", "TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI", "SELESAI",
];

/** WIB time only: the day is in the header, so the rail stays one line per step. */
function timeOnly(value: string): string {
  return formatDateTime(value).replace(/^[^,]*,\s*/, "");
}

/**
 * Handling progress, read left to right. Completed steps keep the time they were reached,
 * the current step is the only solid one, and future steps stay visible but dimmed: the
 * admin can always see where this report sits and what comes next.
 */
export function StatusStepper({ status, logs }: { status: ReportStatus; logs?: readonly PrivateStatusLog[] }) {
  const index = STEPS.indexOf(status);
  const rejected = status === "DITOLAK";

  if (index === -1) {
    return (
      <p className="rounded-control border border-rule bg-road-white px-3 py-2 text-sm text-ink-muted">
        {rejected
          ? "Laporan ditolak sebelum masuk tahap penanganan."
          : `Laporan belum masuk tahap penanganan. Tahap berikutnya: ${REPORT_LABELS.TERVERIFIKASI}.`}
      </p>
    );
  }

  return (
    <section aria-labelledby="stepper-title">
      <h2 id="stepper-title" className="sr-only">Tahap penanganan</h2>
      <ol className="flex flex-wrap items-start gap-y-4">
        {STEPS.map((step, stepIndex) => {
          const done = stepIndex < index;
          const current = stepIndex === index;
          const reached = logs?.find((log) => log.toStatus === step)?.createdAt;
          return (
            <li
              key={step}
              aria-current={current ? "step" : undefined}
              className="flex min-w-[45%] flex-1 items-start gap-2 sm:min-w-0"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[11px] font-semibold ${
                      current
                        ? "border-asphalt bg-asphalt text-road-white"
                        : done
                          ? "border-mangrove bg-mangrove-tint text-mangrove"
                          : "border-concrete bg-surface text-ink-muted"}`}
                  >
                    {done ? <Icon name="check" size={12} /> : stepIndex + 1}
                  </span>
                  {stepIndex < STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`h-0.5 flex-1 rounded-full ${done ? "bg-mangrove" : "bg-rule"}`}
                    />
                  )}
                </div>
                <span
                  className={`text-xs leading-tight ${
                    current ? "font-semibold text-ink" : done ? "text-ink" : "text-ink-muted"}`}
                >
                  {REPORT_LABELS[step]}
                </span>
                {reached && (
                  <time dateTime={reached} className="text-[11px] tabular-nums text-ink-muted">
                    {timeOnly(reached)}
                  </time>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
