import { REPORT_LABELS, type ReportStatus } from "../../../constants/domain";
import { Icon, type IconName } from "./icons";

/**
 * One family per status: colour, icon, and label together (spec 1.4 and 5.2). The icon is
 * the same everywhere the status appears, so it is recognisable before the text is read.
 */
const STATUS_CHIP: Record<ReportStatus, { icon: IconName; className: string }> = {
  DIAJUKAN: { icon: "inbox", className: "bg-st-diajukan-bg text-st-diajukan-fg" },
  DITINJAU: { icon: "eye", className: "bg-st-ditinjau-bg text-st-ditinjau-fg" },
  TERVERIFIKASI: { icon: "shield", className: "bg-st-teverifikasi-bg text-st-teverifikasi-fg" },
  DITUGASKAN: { icon: "assign", className: "bg-st-ditugaskan-bg text-st-ditugaskan-fg" },
  DITINDAKLANJUTI: { icon: "wrench", className: "bg-st-ditindaklanjuti-bg text-st-ditindaklanjuti-fg" },
  SELESAI: { icon: "check", className: "bg-st-selesai-bg text-st-selesai-fg" },
  DITOLAK: { icon: "xCircle", className: "bg-st-ditolak-bg text-st-ditolak-fg" },
};

export function StatusChip({ status }: { status: ReportStatus }) {
  const { icon, className } = STATUS_CHIP[status];
  return (
    <span className={`inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2 text-xs font-semibold ${className}`}>
      <Icon name={icon} size={14} />
      {REPORT_LABELS[status]}
    </span>
  );
}

/** Active or inactive record. Text plus icon, never colour alone. */
export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return isActive ? (
    <span className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full bg-st-selesai-bg px-2 text-xs font-semibold text-st-selesai-fg">
      <Icon name="pin" size={14} /> Aktif
    </span>
  ) : (
    <span className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full bg-st-ditolak-bg px-2 text-xs font-semibold text-st-ditolak-fg">
      <Icon name="pinOff" size={14} /> Nonaktif
    </span>
  );
}

/** Neutral label for a value that is not a domain status, e.g. a role name. */
export function NeutralChip({ children }: { children: string }) {
  return (
    <span className="inline-flex h-6 items-center rounded-full border border-kapur-300 px-2 text-xs font-semibold text-kapur-700">
      {children}
    </span>
  );
}
