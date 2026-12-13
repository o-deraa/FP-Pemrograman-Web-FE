import { divIcon, type DivIcon } from "leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { PUBLIC_STATUS_META, type PublicReportStatus } from "../../../constants/publicStatus";
import { Icon } from "../../admin/components/icons";

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const iconCache = new Map<string, DivIcon>();

/** 28 px circle with status icon at centre and mono code label beside it. */
export function publicStatusIcon(status: PublicReportStatus, code: string, dx = 0, dy = 0): DivIcon {
  const key = `${status}|${code}|${dx}|${dy}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const meta = PUBLIC_STATUS_META[status];
  const discClass = `flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-asphalt shadow-card ${
    meta.markerFill === "marka" ? "bg-marka" : "bg-road-white"
  }`;
  const svg = renderToStaticMarkup(
    <Icon
      name={meta.icon}
      size={16}
      strokeWidth={1.75}
      style={{ color: meta.markerInk === "asphalt" ? "var(--asphalt)" : meta.token }}
    />,
  );
  const html = `<span class="relative flex h-11 w-11 items-center justify-center"><span aria-hidden="true" class="${discClass}">${svg}</span><span class="absolute left-[36px] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-sm bg-surface/95 px-1 font-mono text-[10px] leading-tight text-ink border border-rule">${escapeHtml(code)}</span></span>`;

  const icon = divIcon({
    className: "",
    html,
    iconSize: [44, 44],
    iconAnchor: [22 - dx, 22 - dy],
    popupAnchor: [0, -22],
  });
  iconCache.set(key, icon);
  return icon;
}

/** Active parking location marker used on empty-report map state. */
export function publicLocationIcon(code: string): DivIcon {
  const key = `loc|${code}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const svg = renderToStaticMarkup(
    <Icon name="pin" size={16} strokeWidth={1.75} style={{ color: "var(--asphalt)" }} />,
  );
  const html = `<span class="relative flex h-11 w-11 items-center justify-center"><span aria-hidden="true" class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-asphalt bg-road-white shadow-card">${svg}</span><span class="absolute left-[36px] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-sm bg-surface/95 px-1 font-mono text-[10px] leading-tight text-ink border border-rule">${escapeHtml(code)}</span></span>`;

  const icon = divIcon({
    className: "",
    html,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -22],
  });
  iconCache.set(key, icon);
  return icon;
}

export function publicStackIcon(count: number): DivIcon {
  return divIcon({
    className: "",
    html: `<span class="flex h-11 w-11 items-center justify-center"><span aria-hidden="true" class="flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-asphalt bg-marka px-1 text-[11px] font-bold leading-none text-asphalt shadow-card">${count}</span></span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -22],
  });
}
