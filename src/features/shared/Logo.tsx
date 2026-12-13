import { Link } from "react-router-dom";

/**
 * App mark plus wordmark, shared by the public and admin headers.
 *
 * The PNG is transparent, so nothing is drawn behind it. The wordmark stays as real text rather
 * than living inside the image: it stays crisp at any size and the accessible name comes from the
 * link, not from pixels.
 */
export function Logo({
  to,
  label,
  height = "h-9",
  textClass = "text-road-white",
  className = "",
}: {
  to: string;
  label: string;
  height?: string;
  textClass?: string;
  className?: string;
}) {
  return (
    <Link
      to={to}
      aria-label={label}
      className={`inline-flex shrink-0 items-center gap-2 rounded-control transition-opacity hover:opacity-90 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marka ${className}`}
    >
      <img src="/logo.png" alt="" width={110} height={128} className={`${height} w-auto`} />
      <span
        className={`whitespace-nowrap border-b-[3px] border-dashed border-marka pb-0.5 font-display text-sm font-bold tracking-[0.08em] uppercase ${textClass}`}
      >
        Jaga Parkir
      </span>
    </Link>
  );
}
