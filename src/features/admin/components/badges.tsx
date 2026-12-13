import { REPORT_LABELS, type ReportStatus } from "../../../constants/domain";
import type { CardStatus } from "../../../types/api";
import { Icon, type IconName } from "./icons";

/**
 * One chip shape for every status: icon + label + colour. Colour never carries the
 * meaning alone, and the three handling stages differ by icon and label, not hue.
 */
const CHIP_BASE =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium leading-none";

const STATUS_STYLE: Record<ReportStatus, { chip: string; icon: IconName }> = {
  // Perlu tindakan: road-paint tint.
  DIAJUKAN: { chip: "border-marka bg-marka-tint text-asphalt", icon: "inbox" },
  DITINJAU: { chip: "border-marka bg-marka-tint text-asphalt", icon: "eye" },
  // Dalam penanganan: solid asphalt.
  TERVERIFIKASI: { chip: "border-asphalt bg-asphalt text-road-white", icon: "shield" },
  DITUGASKAN: { chip: "border-asphalt bg-asphalt text-road-white", icon: "assign" },
  DITINDAKLANJUTI: { chip: "border-asphalt bg-asphalt text-road-white", icon: "wrench" },
  // Selesai: mangrove.
  SELESAI: { chip: "border-mangrove bg-mangrove-tint text-mangrove", icon: "check" },
  // Ditolak: outline only.
  DITOLAK: { chip: "border-concrete bg-transparent text-asphalt", icon: "xCircle" },
};

/** Handling stage of a report. A stage, not a legal finding. */
export function StatusBadge({ status }: { status: ReportStatus }) {
  const { chip, icon } = STATUS_STYLE[status];
  return (
    <span className={`${CHIP_BASE} ${chip}`}>
      <Icon name={icon} size={13} className="shrink-0" />
      {REPORT_LABELS[status]}
    </span>
  );
}

/** Active or inactive record. Neutral chips; only invalid data uses the red token. */
export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return isActive ? (
    <span className={`${CHIP_BASE} border-mangrove bg-mangrove-tint text-mangrove`}>
      <Icon name="check" size={13} className="shrink-0" />
      Aktif
    </span>
  ) : (
    <span className={`${CHIP_BASE} border-concrete bg-transparent text-asphalt`}>
      <Icon name="pause" size={13} className="shrink-0" />
      Nonaktif
    </span>
  );
}

/** KTA state. Only a revoked/suspended card uses the red token, and only as a label. */
export function CardStatusBadge({ status }: { status: CardStatus | null }) {
  if (!status) {
    return <span className={`${CHIP_BASE} border-dashed border-rule-strong text-ink-muted`}>Belum punya KTA</span>;
  }
  if (status === "AKTIF") {
    return (
      <span className={`${CHIP_BASE} border-mangrove bg-mangrove-tint text-mangrove`}>
        <Icon name="check" size={13} className="shrink-0" />
        Aktif
      </span>
    );
  }
  const label = status === "DIBEKUKAN" ? "Dibekukan" : "Dicabut";
  return (
    <span className={`${CHIP_BASE} border-bata bg-bata-tint text-ink`}>
      <Icon name="alert" size={13} className="shrink-0 text-bata" />
      {label}
    </span>
  );
}

/** Neutral label for a value that is not a domain status, e.g. a role name. */export function NeutralChip({ children, onDark = false }: { children: string; onDark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-control border px-1.5 py-0.5 font-mono text-[11px] font-medium tracking-wide uppercase ${
        onDark ? "border-road-white/30 text-road-white/80" : "border-rule text-ink-muted"
      }`}
    >
      {children}
    </span>
  );
}
