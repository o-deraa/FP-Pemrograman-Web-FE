import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ApiRequestError } from "../../api/client";
import { ENV } from "../../config/env";
import { ROUTES } from "../../constants/routes";
import { Icon } from "../admin/components/icons";
import { linkClass } from "../admin/components/ui";
import { useAuth } from "./AuthProvider";
import { rememberSessionExpiry, resolvePostLoginPath } from "./returnTo";

/** Maps an API failure to one visible sentence. Never echoes a server code the UI must hide. */
function messageFor(err: unknown): string {
  if (!(err instanceof ApiRequestError)) return "Terjadi kesalahan. Coba lagi.";
  if (err.status === 429) return "Terlalu banyak percobaan. Coba lagi dalam beberapa saat.";
  if (err.code === "SESSION_ACTIVE") return "Masih ada sesi aktif. Muat ulang halaman lalu keluar dulu.";
  // The backend says "salah"; the UI says "tidak sesuai" so a failed sign-in is not a verdict.
  if (err.status === 401) return "Email atau kata sandi tidak sesuai.";
  if (err.status === 409) return "Email ini sudah terdaftar. Masuk atau gunakan email lain.";
  return err.message;
}

/** Rounds a Retry-After second count up to whole minutes, never below 1. */
function minutesFromRetryAfter(seconds: number | undefined): string {
  if (!seconds || seconds <= 0) return "Coba lagi dalam beberapa saat.";
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `Terlalu banyak pendaftaran dari jaringan ini. Coba lagi dalam ${minutes} menit.`;
}

const inputClass =
  "mt-1.5 block w-full rounded-control border border-ink-muted bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15";
const labelClass = "block text-xs font-semibold text-ink";
const fieldErrorClass = "mt-1 text-xs font-medium text-bata";
const submitClass =
  "inline-flex w-full items-center justify-center rounded-control border border-marka bg-marka px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:brightness-[0.94] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt disabled:cursor-not-allowed disabled:opacity-50";

type FieldErrors = { name?: string; email?: string; password?: string; confirm?: string };

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { user, loading, error: sessionError, refresh, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const registered = Boolean((location.state as { registered?: boolean } | null)?.registered);
  const banner = (location.state as { banner?: string } | null)?.banner ?? null;
  const rawReturnTo = params.get("returnTo");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const passwordRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  // An already signed-in visitor should not sit on the sign-in or register page.
  useEffect(() => {
    if (loading || !user) return;
    navigate(resolvePostLoginPath(user.role, rawReturnTo), { replace: true });
  }, [loading, user, navigate, rawReturnTo]);

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (isRegister) {
      const trimmed = name.trim();
      if (trimmed.length < 3) next.name = "Nama lengkap minimal 3 karakter.";
      else if (trimmed.length > 100) next.name = "Nama lengkap maksimal 100 karakter.";
    }
    if (!email.trim()) next.email = "Email wajib diisi.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Format email tidak valid.";
    if (!password) next.password = "Kata sandi wajib diisi.";
    else if (isRegister && password.length < ENV.passwordMinLength) {
      next.password = `Kata sandi minimal ${ENV.passwordMinLength} karakter.`;
    } else if (isRegister && password.length > ENV.passwordMaxLength) {
      next.password = `Kata sandi maksimal ${ENV.passwordMaxLength} karakter.`;
    }
    if (isRegister && confirm !== password) next.confirm = "Ulangi kata sandi tidak cocok.";
    return next;
  }

  /** Focuses the first invalid field in visual order. */
  function focusFirstInvalid(errors: FieldErrors) {
    if (errors.name) nameRef.current?.focus();
    else if (errors.email) emailRef.current?.focus();
    else if (errors.password) passwordRef.current?.focus();
    else if (errors.confirm) confirmRef.current?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusFirstInvalid(errors);
      return;
    }

    setBusy(true);
    try {
      if (isRegister) {
        // Never sends role or consent: the backend accepts only name, email, password and has no
        // consent column (AUTH_CONTRACT.md answers 1 and 2).
        await register(name.trim(), email.trim(), password);
        setPassword("");
        setConfirm("");
        // Registration does not create a session, so send the user to sign in.
        navigate(ROUTES.masuk, { replace: true, state: { banner: "Akun dibuat. Silakan masuk." } });
        return;
      }

      const result = await login(email.trim(), password);
      setPassword("");
      // Absolute expiry from the server, held in memory only. /auth/me does not return it, so this
      // is the only moment the value is knowable; after a reload there is no countdown.
      rememberSessionExpiry(result.expiresAt);
      const target = resolvePostLoginPath(result.user.role, rawReturnTo);
      navigate(target, { replace: true });
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 429 && isRegister) {
        setError(minutesFromRetryAfter(err.retryAfter));
      } else {
        setError(messageFor(err));
      }
      // A failed sign-in returns focus to the password field.
      if (!isRegister) passwordRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="grid min-h-dvh place-items-center bg-road-white text-ink" role="status">
        <p className="text-sm text-ink-muted">Memeriksa sesi…</p>
      </main>
    );
  }

  if (user) {
    // The effect above navigates away; this is the frame before that happens.
    return (
      <main className="grid min-h-dvh place-items-center bg-road-white text-ink" role="status">
        <p className="text-sm text-ink-muted">Mengalihkan…</p>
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
          {isRegister ? "Daftar akun" : "Masuk"}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {isRegister
            ? "Akun dipakai untuk menyimpan riwayat laporan Anda."
            : "Masuk untuk melanjutkan ke akun Anda."}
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
        {banner && (
          <p role="status" className="mt-4 rounded-control border border-mangrove bg-mangrove-tint p-3 text-sm text-mangrove">
            {banner}
          </p>
        )}
        {registered && !isRegister && !banner && (
          <p role="status" className="mt-4 rounded-control border border-mangrove bg-mangrove-tint p-3 text-sm text-mangrove">
            Akun dibuat. Silakan masuk.
          </p>
        )}
        {error && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-control border border-bata bg-bata-tint p-3 text-sm font-medium text-ink">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          {isRegister && (
            <div>
              <label className="block">
                <span className={labelClass}>Nama lengkap</span>
                <input
                  ref={nameRef}
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  maxLength={100}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? "err-name" : undefined}
                  required
                />
              </label>
              {fieldErrors.name && <p id="err-name" className={fieldErrorClass}>{fieldErrors.name}</p>}
            </div>
          )}

          <div>
            <label className="block">
              <span className={labelClass}>Email</span>
              <input
                ref={emailRef}
                className={inputClass}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "err-email" : undefined}
                required
              />
            </label>
            {fieldErrors.email && <p id="err-email" className={fieldErrorClass}>{fieldErrors.email}</p>}
          </div>

          <div>
            <label className="block">
              <span className={labelClass}>Kata sandi</span>
              <div className="relative">
                <input
                  ref={passwordRef}
                  className={`${inputClass} pr-20`}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  minLength={isRegister ? ENV.passwordMinLength : undefined}
                  maxLength={isRegister ? ENV.passwordMaxLength : undefined}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "err-password" : undefined}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-ink-muted underline-offset-2 hover:text-ink hover:underline focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
                >
                  {showPassword ? "Sembunyikan" : "Tampilkan"}
                </button>
              </div>
            </label>
            {fieldErrors.password && <p id="err-password" className={fieldErrorClass}>{fieldErrors.password}</p>}
          </div>

          {isRegister && (
            <div>
              <label className="block">
                <span className={labelClass}>Ulangi kata sandi</span>
                <input
                  ref={confirmRef}
                  className={inputClass}
                  type={showPassword ? "text" : "password"}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="new-password"
                  aria-invalid={Boolean(fieldErrors.confirm)}
                  aria-describedby={fieldErrors.confirm ? "err-confirm" : undefined}
                  required
                />
              </label>
              {fieldErrors.confirm && <p id="err-confirm" className={fieldErrorClass}>{fieldErrors.confirm}</p>}
            </div>
          )}

          {isRegister && (
            <p className="text-xs leading-relaxed text-ink-muted">
              Dengan mendaftar, data Anda digunakan untuk keperluan pelaporan pada aplikasi ini.{" "}
              <Link to={ROUTES.privacy} className={linkClass}>Baca kebijakan privasi.</Link>
            </p>
          )}

          <button type="submit" className={submitClass} disabled={busy}>
            {busy ? "Memproses…" : isRegister ? "Daftar" : "Masuk"}
          </button>
        </form>

        {isRegister ? (
          <p className="mt-4 text-center text-sm text-ink-muted">
            Sudah punya akun? <Link to={ROUTES.masuk} className={linkClass}>Masuk</Link>
          </p>
        ) : (
          <div className="mt-4 space-y-2 text-center text-sm text-ink-muted">
            {ENV.featurePasswordReset && (
              <p>
                <Link to={ROUTES.forgotPassword} className={linkClass}>Lupa kata sandi?</Link>
              </p>
            )}
            <p>
              Belum punya akun? <Link to={ROUTES.register} className={linkClass}>Daftar</Link>
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
