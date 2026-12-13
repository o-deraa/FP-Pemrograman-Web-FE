import type { ReportStatus } from "../../../../constants/domain";
import type { IconName } from "../../components/icons";

/**
 * One place that decides how a report status looks: colour, dot shape and icon.
 * The dashboard list, queue chips, detail stepper, map markers and legends all read
 * from here, so they cannot drift apart again.
 *
 * Shape carries meaning as much as colour does, so the seven statuses stay tellable
 * apart in greyscale.
 */
export type DotShape = "ring" | "half" | "square" | "triangle" | "diamond" | "dot" | "x";

interface StatusStyle {
  /** CSS custom property holding the colour. */
  token: string;
  /** Resolved value, for contrast checks and documentation. */
  hex: string;
  shape: DotShape;
  icon: IconName;
  /** Chip surface for the queue and the detail header. */
  chip: string;
}

export const STATUS_STYLE: Record<ReportStatus, StatusStyle> = {
  DIAJUKAN: { token: "var(--marka)", hex: "#F5C400", shape: "ring", icon: "inbox", chip: "border-marka bg-marka-tint text-asphalt" },
  DITINJAU: { token: "var(--ochre)", hex: "#D9730D", shape: "half", icon: "eye", chip: "border-ochre bg-surface text-asphalt" },
  TERVERIFIKASI: { token: "var(--asphalt)", hex: "#1C1E21", shape: "square", icon: "shield", chip: "border-asphalt bg-asphalt text-road-white" },
  DITUGASKAN: { token: "var(--road-blue)", hex: "#2F5D8A", shape: "triangle", icon: "assign", chip: "border-road-blue bg-surface text-asphalt" },
  DITINDAKLANJUTI: { token: "var(--bata)", hex: "#B8402A", shape: "diamond", icon: "wrench", chip: "border-bata bg-surface text-asphalt" },
  SELESAI: { token: "var(--mangrove)", hex: "#2E6B55", shape: "dot", icon: "check", chip: "border-mangrove bg-mangrove-tint text-mangrove" },
  DITOLAK: { token: "var(--concrete)", hex: "#8A8F94", shape: "x", icon: "xCircle", chip: "border-concrete bg-transparent text-asphalt" },
};

/**
 * Geometry for each shape on a 24-unit grid. A constant table, never server data, so the
 * markup below is safe to hand to React and to Leaflet alike.
 */
const SHAPE_SVG: Record<DotShape, string> = {
  ring: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="4"/>',
  half: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor"/>',
  square: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5" fill="currentColor"/>',
  triangle: '<path d="M12 3 22 20.5H2Z" fill="currentColor"/>',
  diamond: '<path d="M12 2 22 12 12 22 2 12Z" fill="currentColor"/>',
  dot: '<circle cx="12" cy="12" r="9" fill="currentColor"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
};

export function dotMarkup(status: ReportStatus, size: number): string {
  const { token, shape } = STATUS_STYLE[status];
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="color:${token}" aria-hidden="true" focusable="false">${SHAPE_SVG[shape]}</svg>`;
}

/** Dot for lists and legends: 12 px unless told otherwise. */
export function StatusDot({ status, size = 12 }: { status: ReportStatus; size?: number }) {
  // The markup is a lookup in the constant table above, with no interpolated input.
  return <span className="inline-flex shrink-0" dangerouslySetInnerHTML={{ __html: dotMarkup(status, size) }} />;
}
