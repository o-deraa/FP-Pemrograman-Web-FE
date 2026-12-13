import type { ReactElement, SVGProps } from "react";

/**
 * Hand-drawn icon set for the admin console. One stroke weight (1.75) and one grid (24),
 * so the set reads as one family rather than an imported library. Colour comes from
 * `currentColor`. Icons are decorative by default; the label next to them carries meaning.
 */
export type IconName =
  | "inbox" | "eye" | "shield" | "assign" | "wrench" | "check" | "xCircle"
  | "globe" | "clock" | "alert" | "tag" | "pin" | "pinOff" | "pause"
  | "archive" | "copy" | "menu" | "close" | "chevronDown" | "refresh"
  | "filter" | "lock" | "image" | "search" | "arrowLeft"
  | "grid" | "list" | "store" | "users" | "panelLeft"
  | "info" | "minusCircle"
  | "plus" | "user"
  | "sun";

export const PATHS: Record<IconName, ReactElement> = {
  inbox: <><path d="M4 13h4l1.5 3h5L16 13h4" /><path d="M5 5h14l1 8v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4l1-8Z" /></>,
  eye: <><path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.75" /></>,
  shield: <><path d="M12 3.5 19 6v6c0 4-3 6.9-7 8.5-4-1.6-7-4.5-7-8.5V6l7-2.5Z" /><path d="m8.75 12 2.25 2.25 4.25-4.5" /></>,
  assign: <><circle cx="9" cy="8" r="3.25" /><path d="M3 20c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5" /><path d="M17.5 9.5h4m0 0-2-2m2 2-2 2" /></>,
  wrench: <><path d="M15.5 4.5a4.5 4.5 0 0 0-5.9 5.9L4 16v4h4l5.6-5.6a4.5 4.5 0 0 0 5.9-5.9l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6Z" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  xCircle: <><circle cx="12" cy="12" r="8" /><path d="m9 9 6 6m0-6-6 6" /></>,
  globe: <><circle cx="12" cy="12" r="8" /><path d="M4 12h16" /><path d="M12 4c2.5 2.4 3.6 5 3.6 8s-1.1 5.6-3.6 8c-2.5-2.4-3.6-5-3.6-8S9.5 6.4 12 4Z" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>,
  alert: <><path d="M12 4.5 21 19.5H3l9-15Z" /><path d="M12 10v4.5" /><circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none" /></>,
  tag: <><path d="M4 5.5h7.2L20 14.3 14.3 20 5.5 11.2V5.5Z" /><circle cx="8.5" cy="8.5" r="1.2" /></>,
  pin: <><path d="M12 21s6.5-5.3 6.5-10a6.5 6.5 0 1 0-13 0C5.5 15.7 12 21 12 21Z" /><circle cx="12" cy="11" r="2.4" /></>,
  pinOff: <><path d="M12 21s6.5-5.3 6.5-10a6.5 6.5 0 0 0-9.6-5.7" /><path d="M5.9 6.9A6.4 6.4 0 0 0 5.5 11c0 4.7 6.5 10 6.5 10" /><path d="m4 4 16 16" /></>,
  pause: <><path d="M9 5v14M15 5v14" /></>,
  archive: <><path d="M4 6h16v4H4z" /><path d="M6 10v9h12v-9" /><path d="M10 14h4" /></>,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M15 5H6a2 2 0 0 0-2 2v9" /></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevronDown: <path d="m6 9.5 6 6 6-6" />,
  refresh: <><path d="M19 12a7 7 0 1 1-2.1-5" /><path d="M19 4.5V10h-5.5" /></>,
  filter: <><path d="M4 6h16l-6.2 7.4V19l-3.6-2v-3.6L4 6Z" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>,
  image: <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="m5 16 4.5-4.5 3.5 3.5 2.5-2.5 4 4" /><circle cx="9" cy="9.5" r="1.2" /></>,
  search: <><circle cx="11" cy="11" r="6" /><path d="m15.5 15.5 4 4" /></>,
  arrowLeft: <><path d="M20 12H5" /><path d="m10 6.5-5.5 5.5 5.5 5.5" /></>,
  grid: <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>,
  list: <><path d="M8 6h12M8 12h12M8 18h12" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
  store: <><path d="M4 9.5V19h16V9.5" /><path d="M3 9.5 4.8 5h14.4L21 9.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" /></>,
  users: <><circle cx="9" cy="8" r="3.25" /><path d="M3 20c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5" /><path d="M16 5.2a3.25 3.25 0 0 1 0 6.1" /><path d="M17.5 14.9c2.1.6 3.5 2.4 3.5 5.1" /></>,
  panelLeft: <><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M9.5 4.5v15" /></>,
  info: <><circle cx="12" cy="12" r="8" /><path d="M12 11v5.5" /><circle cx="12" cy="8.2" r=".9" fill="currentColor" stroke="none" /></>,
  minusCircle: <><circle cx="12" cy="12" r="8" /><path d="M8.5 12h7" /></>,
  plus: <><path d="M12 5.5v13M5.5 12h13" /></>,
  user: <><circle cx="12" cy="8" r="3.4" /><path d="M5.2 20c0-3.4 3-5.9 6.8-5.9s6.8 2.5 6.8 5.9" /></>,
  sun: <><circle cx="12" cy="12" r="4.2" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" /></>,
};

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 16, strokeWidth = 1.75, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
