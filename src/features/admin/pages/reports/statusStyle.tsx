import { REPORT_LABELS, type ReportStatus } from "../../../../constants/domain";
import { Icon, type IconName } from "../../components/icons";

/**
 * The only place that decides how a report status looks. Each status is ONE element: its
 * icon, coloured. There is no dot and no shape code — the icons already differ in shape,
 * so the seven statuses stay tellable apart in greyscale.
 *
 * Every colour here reaches 3:1 against surface, road-white and the marker fill it sits
 * on. DITOLAK stays #81868B (light) instead of the #8A8F94 in the palette table: that value
 * only reaches 2.91:1 on road-white, so it is darkened rather than falling back to a dot.
 * Every token below is semantic, so the colour also flips with the theme.
 */
interface StatusStyle {
  label: string;
  icon: IconName;
  /** CSS custom property holding the colour. */
  token: string;
  /** Resolved value, for contrast checks and the Leaflet markup. */
  hex: string;
  /** Marker fill: DIAJUKAN is the only one that uses the road-paint yellow. */
  markerFill: "marka" | "road-white";
  /** Icon colour on the marker, which differs from the row colour for DIAJUKAN. */
  markerInk: "asphalt" | "status";
}

export const STATUS_STYLE: Record<ReportStatus, StatusStyle> = {
  DIAJUKAN: { label: REPORT_LABELS.DIAJUKAN, icon: "inbox", token: "var(--accent-ink)", hex: "#A67C00", markerFill: "marka", markerInk: "asphalt" },
  DITINJAU: { label: REPORT_LABELS.DITINJAU, icon: "eye", token: "var(--review-icon)", hex: "#B85C0A", markerFill: "road-white", markerInk: "status" },
  TERVERIFIKASI: { label: REPORT_LABELS.TERVERIFIKASI, icon: "shield", token: "var(--verified-icon)", hex: "#1C1E21", markerFill: "road-white", markerInk: "status" },
  DITUGASKAN: { label: REPORT_LABELS.DITUGASKAN, icon: "assign", token: "var(--assigned-icon)", hex: "#2F5D8A", markerFill: "road-white", markerInk: "status" },
  DITINDAKLANJUTI: { label: REPORT_LABELS.DITINDAKLANJUTI, icon: "wrench", token: "var(--progress-icon)", hex: "#B8402A", markerFill: "road-white", markerInk: "status" },
  SELESAI: { label: REPORT_LABELS.SELESAI, icon: "check", token: "var(--done-icon)", hex: "#2E6B55", markerFill: "road-white", markerInk: "status" },
  DITOLAK: { label: REPORT_LABELS.DITOLAK, icon: "xCircle", token: "var(--rejected-icon)", hex: "#81868B", markerFill: "road-white", markerInk: "status" },
};

/** Icon for a status in lists, chips and the stepper: 16 px, 1.5 stroke. */
export function StatusIcon({ status, size = 16 }: { status: ReportStatus; size?: number }) {
  const { icon, token } = STATUS_STYLE[status];
  return (
    <Icon
      name={icon}
      size={size}
      strokeWidth={1.5}
      className="shrink-0"
      style={{ color: token }}
      // The written label sits beside the icon, so the icon itself stays decorative.
      aria-hidden="true"
    />
  );
}

/**
 * The map marker's disc, at legend size: same fill, same border, same icon colour as the
 * Leaflet marker, so the legend can never show a different marker from the map.
 */
export function StatusMarkerPreview({ status, size = 28, iconSize = 18 }: {
  status: ReportStatus;
  size?: number;
  iconSize?: number;
}) {
  const { icon, markerFill, markerInk, token } = STATUS_STYLE[status];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-asphalt ${
        markerFill === "marka" ? "bg-marka" : "bg-road-white"
      }`}
      style={{ width: size, height: size }}
    >
      <Icon
        name={icon}
        size={iconSize}
        strokeWidth={1.5}
        style={{ color: markerInk === "asphalt" ? "var(--asphalt)" : token }}
      />
    </span>
  );
}
