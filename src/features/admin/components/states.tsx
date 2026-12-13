import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../../constants/routes";
import { describeAdminError } from "../api/errors";
import { Icon, type IconName } from "./icons";
import { buttonClass, surfaceClass } from "./ui";

type Tone = "neutral" | "warning" | "danger";
type HeadingLevel = 1 | 2 | 3;

const TONE_CLASS: Record<Tone, string> = {
  neutral: "border-rule",
  warning: "border-marka",
  danger: "border-marka",
};

const TONE_ICON_CLASS: Record<Tone, string> = {
  neutral: "bg-road-white text-ink-muted",
  warning: "bg-marka-tint text-accent-ink-text",
  danger: "bg-marka-tint text-accent-ink-text",
};

const TONE_ICON: Record<Tone, IconName> = { neutral: "inbox", warning: "clock", danger: "alert" };

interface StatePanelProps {
  title: string;
  children?: ReactNode;
  tone?: Tone;
  /** `status` for polite announcements (loading/empty), `alert` for failures. */
  role?: "status" | "alert";
  busy?: boolean;
  icon?: IconName;
  actions?: ReactNode;
  headingLevel?: HeadingLevel;
}

export function StatePanel({
  title, children, tone = "neutral", role, busy, icon, actions, headingLevel = 2,
}: StatePanelProps) {
  const Heading = `h${headingLevel}` as "h1" | "h2" | "h3";
  return (
    <section
      role={role}
      aria-live={role === "status" ? "polite" : undefined}
      aria-busy={busy || undefined}
      className={`rounded-card border bg-surface p-8 text-center shadow-card ${TONE_CLASS[tone]}`}
    >
      {icon && (
        <div aria-hidden="true" className={`mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full ${TONE_ICON_CLASS[tone]}`}>
          <Icon name={icon} size={22} />
        </div>
      )}
      <Heading className="font-display text-base font-semibold text-ink">{title}</Heading>
      {children && <div className="mx-auto mt-1.5 max-w-prose text-sm text-ink-muted">{children}</div>}
      {actions && <div className="mt-5 flex flex-wrap justify-center gap-2">{actions}</div>}
    </section>
  );
}

/** Bars that stand in for the rows about to arrive. */
function SkeletonLines() {
  return (
    <div aria-hidden="true" className="mx-auto mt-4 w-full max-w-md space-y-2">
      {[0, 1, 2].map((row) => (
        <div key={row} className="h-2.5 rounded-full bg-road-white" style={{ width: `${100 - row * 18}%` }} />
      ))}
    </div>
  );
}

export function LoadingState({ label = "Memuat data…", headingLevel }: { label?: string; headingLevel?: HeadingLevel }) {
  return (
    <StatePanel role="status" busy title={label} headingLevel={headingLevel}>
      <SkeletonLines />
    </StatePanel>
  );
}

export function EmptyState({ title = "Belum ada data", children, actions }: { title?: string; children?: ReactNode; actions?: ReactNode }) {
  return <StatePanel role="status" title={title} actions={actions}>{children}</StatePanel>;
}

interface ErrorStateProps {
  title?: string;
  message?: ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
  headingLevel?: HeadingLevel;
}

export function ErrorState({ title = "Gagal memuat data", message, onRetry, retrying, headingLevel }: ErrorStateProps) {
  return (
    <StatePanel
      role="alert"
      tone="danger"
      title={title}
      icon="alert"
      headingLevel={headingLevel}
      actions={onRetry && (
        <button type="button" className={buttonClass.primary} onClick={onRetry} disabled={retrying}>
          {retrying ? "Mencoba lagi…" : "Coba lagi"}
        </button>
      )}
    >
      {message ?? "Terjadi kesalahan. Coba lagi beberapa saat lagi."}
    </StatePanel>
  );
}

export function ForbiddenState({ headingLevel, homePath = ROUTES.home, message }: { headingLevel?: HeadingLevel; homePath?: string; message?: ReactNode }) {
  return (
    <StatePanel
      role="alert"
      tone="warning"
      title="Akses khusus admin"
      icon="lock"
      headingLevel={headingLevel}
      actions={<Link to={homePath} className={buttonClass.secondary}>Kembali ke beranda</Link>}
    >
      {message ?? "Akun Anda tidak memiliki izin untuk membuka halaman ini."}
    </StatePanel>
  );
}

export function UnauthenticatedState({ headingLevel, loginPath = ROUTES.login, message }: { headingLevel?: HeadingLevel; loginPath?: string; message?: ReactNode }) {
  return (
    <StatePanel
      role="alert"
      icon="lock"
      headingLevel={headingLevel}
      actions={<Link to={loginPath} className={buttonClass.primary}>Masuk</Link>}
      title="Perlu masuk untuk melanjutkan."
    >
      {message ?? "Sesi Anda belum ada atau sudah berakhir. Masuk dengan akun admin untuk melanjutkan."}
    </StatePanel>
  );
}

export function NotFoundState({ backPath, headingLevel }: { backPath: string; headingLevel?: HeadingLevel }) {
  return (
    <StatePanel
      title="Data tidak ditemukan"
      icon="search"
      headingLevel={headingLevel}
      actions={<Link to={backPath} className={buttonClass.secondary}>Kembali ke dasbor</Link>}
    >
      Alamat yang Anda buka tidak tersedia, atau datanya sudah tidak ada.
    </StatePanel>
  );
}

/** Shown when <AdminRoutes/> received no data gateway. Never falls back to mock data. */
export function GatewayMissingState() {
  return (
    <StatePanel role="status" tone="warning" title="Sumber data belum tersedia" icon="alert">
      Halaman ini belum disambungkan ke sumber data, jadi tidak ada data yang ditampilkan.
    </StatePanel>
  );
}

interface ApiErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  loginPath?: string;
  headingLevel?: HeadingLevel;
}

/** Picks the right state for an API failure: 401 → login, 403 → forbidden, others → error + retry. */
export function ApiErrorState({ error, onRetry, retrying, loginPath, headingLevel }: ApiErrorStateProps) {
  const info = describeAdminError(error);
  if (info.kind === "unauthenticated") {
    return <UnauthenticatedState loginPath={loginPath} headingLevel={headingLevel} message={info.message} />;
  }
  if (info.kind === "forbidden") {
    return <ForbiddenState headingLevel={headingLevel} message={info.message} />;
  }
  return (
    <ErrorState
      title={info.title}
      message={info.message}
      onRetry={info.retryable ? onRetry : undefined}
      retrying={retrying}
      headingLevel={headingLevel}
    />
  );
}
