import { divIcon, type DivIcon } from "leaflet";

const cache = new Map<string, DivIcon>();

/**
 * Parking marker styled after the Indonesian parking sign: a 30 px blue square with a
 * white bold "P". A published-report count rides in a marka badge at the top-right corner.
 */
export function parkingLocationIcon({ count = 0, selected = false }: { count?: number; selected?: boolean }): DivIcon {
  const key = `${count}|${selected}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const ring = selected
    ? "box-shadow: 0 0 0 2px #f5c400, 0 0 0 6px rgba(245, 196, 0, 0.35);"
    : "box-shadow: 0 0 0 1px rgba(28, 30, 33, 0.18);";
  const badge =
    count > 0
      ? `<span style="position:absolute;top:0;right:0;display:flex;min-width:16px;height:16px;align-items:center;justify-content:center;border-radius:999px;background:#f5c400;color:#1c1e21;font-size:10px;font-weight:700;line-height:1;padding:0 3px;border:1px solid #ffffff">${count}</span>`
      : "";

  const html = `<span style="position:relative;display:flex;width:44px;height:44px;align-items:center;justify-content:center">
    <span style="display:flex;width:30px;height:30px;align-items:center;justify-content:center;border-radius:4px;background:#2f5d8a;color:#ffffff;font-weight:700;font-size:15px;line-height:1;${ring}">P</span>
    ${badge}
  </span>`;

  const icon = divIcon({
    className: "",
    html,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -18],
  });
  cache.set(key, icon);
  return icon;
}
