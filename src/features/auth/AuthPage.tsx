import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiRequestError } from "../../api/client";
import { ROUTES } from "../../constants/routes";
import { Icon } from "../admin/components/icons";
import { linkClass } from "../admin/components/ui";
import { useAuth } from "./AuthProvider";

function messageFor(err: unknown): string {
  if (!(err instanceof ApiRequestError)) return "Terjadi kesalahan. Coba lagi.";
  if (err.status === 429) {
    return `Terlalu banyak percobaan. Coba lagi ${err.retryAfter ? `dalam ${err.retryAfter} detik` : "nanti"}.`;
  }
  if (err.code === "SESSION_ACTIVE") return "Masih ada sesi aktif. Muat ulang halaman lalu keluar dulu.";
  // The backend says "salah"; the console says "tidak sesuai" so a failed sign-in is not a verdict.
  if (err.status === 401) return "Email atau kata sandi tidak sesuai.";
  return err.message;
}

const inputClass =
  "mt-1.5 block w-full rounded-control border border-ink-muted bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15";
const labelClass = "block text-xs font-semibold text-ink";
const submitClass =
  "inline-flex w-full items-center justify-center rounded-control border border-marka bg-marka px-4 py-2 text-sm font-medium text-asphalt transition-colors hover:brightness-[0.94] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Only a same-origin admin path may be used as a post-sign-in destination. Anything with
 * a protocol, a protocol-relative `//host`, or a non-admin path falls back to the console.
 * This is what stops `?returnTo=https://example.com` becoming an open redirect.
 */
export function safeAdminReturnTo(raw: string | null): string {
  if (!raw) return ROUTES.adminDashboard;
  if (!raw.startsWith("/") || raw.startsWith("//")) return ROUTES.adminDashboard;
  if (/[a-z][a-z0-9+.-]*:/i.test(raw)) return ROUTES.adminDashboard;
  if (raw !== ROUTES.adminDashboard && !raw.startsWith(`${ROUTES.adminDashboard}/`)) {
    return ROUTES.adminDashboard;
  }
  return raw;
}

/** Minimal sign-in: wordmark, simulation pill, one card. No links into admin areas. */
export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { user, loading, error: sessionError, refresh, login, register, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const registered = Boolean((location.state as { registered?: boolean } | null)?.registered);
  const returnTo = safeAdminReturnTo(new URLSearchParams(location.search).get("returnTo"));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // An already signed-in ADMIN should not sit on the sign-in page.
  useEffect(() => {
    if (loading || isRegister) return;
    if (user?.role === "ADMIN") navigate(returnTo, { replace: true });
  }, [loading, isRegister, user, navigate, returnTo]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(messageFor(err));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      if (isRegister) {
        await register(name.trim(), email.trim(), password);
        setPassword("");
        navigate(ROUTES.login, { state: { registered: true } });
      } else {
        await login(email.trim(), password);
        setPassword("");
        // `login` resolves with the session applied, so the role is readable from the
        // context on the next render; the effect above performs the replace-navigate.
      }
    });
  }

  if (loading) {
    return (
      <main className="grid min-h-dvh place-items-center bg-road-white text-ink" role="status">
        <p className="text-sm text-ink-muted">Memeriksa sesi…</p>
      </main>
    );
  }

  return (
    <div className="flex min-h-[70dvh] flex-col justify-center px-4 py-10">
      <section
        aria-labelledby="auth-title"
        className="mx-auto w-full max-w-sm rounded-card border border-rule bg-surface p-6 shadow-card"
      >
          <h1 id="auth-title" className="font-display text-2xl font-semibold tracking-tight text-ink">
            {user ? "Akun" : isRegister ? "Daftar" : "Masuk ke ruang admin"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {user ? "Anda sudah masuk." : isRegister ? "Buat akun masyarakat." : "Gunakan akun yang sudah terdaftar."}
          </p>

          {sessionError && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-control border border-bata bg-bata-tint p-3 text-sm text-ink">
              <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
              <p>
                {sessionError}{" "}
                <button type="button" className="underline" onClick={() => void refresh()}>Coba lagi</button>
              </p>
            </div>
          )}
          {error && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-control border border-bata bg-bata-tint p-3 text-sm font-medium text-ink">
              <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {user ? (
            <div className="mt-5 space-y-4">
              <p className="text-sm text-ink">
                Masuk sebagai <strong className="font-semibold">{user.name}</strong>
                <span className="text-ink-muted"> ({user.role})</span>
              </p>
              {user.role === "ADMIN" && (
                <Link to={ROUTES.adminDashboard} className={submitClass}>
                  Buka konsol
                </Link>
              )}
              <button type="button" className={submitClass} disabled={busy} onClick={() => void run(logout)}>
                {busy ? "Memproses…" : "Keluar"}
              </button>
            </div>
          ) : (
            <>
              {registered && !isRegister && (
                <p role="status" className="mt-4 rounded-control border border-mangrove bg-mangrove-tint p-3 text-sm text-mangrove">
                  Pendaftaran berhasil. Silakan masuk.
                </p>
              )}
              <form onSubmit={submit} className="mt-5 space-y-4">
                {isRegister && (
                  <label className="block">
                    <span className={labelClass}>Nama</span>
                    <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" minLength={2} maxLength={100} required />
                  </label>
                )}
                <label className="block">
                  <span className={labelClass}>Email</span>
                  <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
                </label>
                <label className="block">
                  <span className={labelClass}>Kata sandi</span>
                  <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 8 : undefined} maxLength={isRegister ? 128 : undefined} required />
                </label>
                <button type="submit" className={submitClass} disabled={busy}>
                  {busy ? "Memproses…" : isRegister ? "Daftar" : "Masuk"}
                </button>
              </form>
              {isRegister && (
                <p className="mt-4 text-center text-sm text-ink-muted">
                  Sudah punya akun? <Link to={ROUTES.login} className={linkClass}>Masuk</Link>
                </p>
              )}
            </>
          )}
        </section>
    </div>
  );
}
