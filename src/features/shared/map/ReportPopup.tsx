import { Link } from "react-router-dom";
import { PUBLIC_STATUS_META } from "../../../constants/publicStatus";
import { ROUTES } from "../../../constants/routes";
import { Icon } from "../../admin/components/icons";
import { formatWibDate } from "../../admin/utils/format";
import type { PublicMapMarkerItem } from "./PublicReportMap";

const STATUS_FILL: Record<string, string> = {
  TERVERIFIKASI: "bg-status-verified-icon text-on-verified-icon",
  DITANGANI: "bg-status-progress-icon text-on-status-icon",
  SELESAI: "bg-status-done-icon text-on-status-icon",
};

/** Status dot inside a popup row: same icon and colour as the marker it came from. */
export function PopupStatusIcon({ status }: { status: "TERVERIFIKASI" | "DITANGANI" | "SELESAI" }) {
  const meta = PUBLIC_STATUS_META[status];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${STATUS_FILL[status]}`}
    >
      <Icon name={meta.icon} size={12} strokeWidth={2}  />
    </span>
  );
}

/**
 * One popup row: status icon, report code in mono, WIB date. No title, no description,
 * no location name. The whole row links to the report detail page.
 */
export function ReportPopupRow({ item }: { item: PublicMapMarkerItem & { publicStatus: string } }) {
  return (
    <li>
      <Link
        to={ROUTES.reportDetail(item.id)}
        className="flex items-center gap-2 rounded-control px-1 py-1.5 text-sm text-ink transition-colors hover:bg-road-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
      >
        <PopupStatusIcon status={item.publicStatus as "TERVERIFIKASI" | "DITANGANI" | "SELESAI"} />
        <span className="font-mono text-xs text-ink">{item.publicCode}</span>
        <span className="ml-auto whitespace-nowrap text-xs text-ink-muted">
          {formatWibDate(item.occurredAt)}
        </span>
      </Link>
    </li>
  );
}

const MAX_ROWS = 5;

/**
 * Popup body for one report or a stack. A single report gets no header; a stack gets
 * "{n} laporan" and at most five rows plus a link to the filtered list.
 */
export function ReportPopupBody({
  items,
  locationId,
}: {
  items: readonly (PublicMapMarkerItem & { publicStatus: string })[];
  locationId?: string | null;
}) {
  const visible = items.slice(0, MAX_ROWS);
  const rest = items.length - visible.length;
  const filterHref = `${ROUTES.publicReports}${locationId ? `?locationId=${encodeURIComponent(locationId)}` : ""}`;

  return (
    <div className="min-w-[15rem] space-y-1">
      {items.length > 1 && <p className="pb-0.5 text-sm font-semibold text-ink">{items.length} laporan</p>}
      <ul className="space-y-0.5">
        {visible.map((item) => (
          <ReportPopupRow key={item.id} item={item} />
        ))}
      </ul>
      {rest > 0 && (
        <Link
          to={filterHref}
          className="block pt-1.5 text-xs font-medium text-primary underline underline-offset-2 hover:text-road-blue focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
        >
          Lihat semua {items.length} laporan
        </Link>
      )}
    </div>
  );
}
