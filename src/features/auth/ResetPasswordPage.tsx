import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiRequestError } from "../../api/client";
import { completePasswordReset } from "../../api/passwordReset";
import { ENV } from "../../config/env";
import { ROUTES } from "../../constants/routes";
import { Icon } from "../admin/components/icons";
import { linkClass } from "../admin/components/ui";

/**
 * /atur-ulang-kata-sandi - behind FEATURE_PASSWORD_RESET.
 *
 * The reset token arrives in the URL fragment (`#token=...`) so it never reaches a server access
 * log or a Referer header. It is read once on mount and the fragment is cleared immediately with
 * history.replaceState, so it is not left in the address bar or in the back-history entry.
 *
 * While mounted the document referrer policy is forced to no-referrer and restored on unmount, so
 * a later navigation from this page cannot leak the URL to a third party.
 */
export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null>(null);
  const [tokenRead, setTokenRead] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirm?: string }>({});
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Force no-referrer for the lifetime of this page.
    const meta = document.createElement("meta");
    meta.setAttribute("name", "referrer");
    meta.setAttribute("content", "no-referrer");
    meta.dataset.resetPage = "true";
    document.head.appendChild(meta);

    const readAndClear = () => {
      // Read from the fragment only. A token in the query string is ignored on purpose.
      const raw = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
      const params = new URLSearchParams(raw);
      const found = params.get("token");
      setToken(found && /^[a-f0-9]{64}$/.test(found) ? found : null);
      setTokenRead(true);

      // Clear the fragment without adding a history entry, and without a page reload.
      if (window.location.hash) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    };

    readAndClear();

    // A navigation that only changes the fragment does not remount this component, so listen for
    // it too. This covers arriving on the page and then having the hash set by another script.
    window.addEventListener("hashchange", readAndClear);
    return () => {
      window.removeEventListener("hashchange", readAndClear);
      meta.remove();
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const next: { password?: string; confirm?: string } = {};
    if (password.length < ENV.passwordMinLength) {
      next.password = `Kata sandi minimal ${ENV.passwordMinLength} karakter.`;
    } else if (password.length > ENV.passwordMaxLength) {
      next.password = `Kata sandi maksimal ${ENV.passwordMaxLength} karakter.`;
    }
    if (confirm !== password) next.confirm = "Ulangi kata sandi tidak cocok.";
    setFieldErrors(next);
    if (Object.keys(next).length > 0) {
      passwordRef.current?.focus();
      return;
    }
    if (!token) return;

    setBusy(true);
    try {
      await completePasswordReset(token, password);
      // No auto sign-in: the backend deliberately does not create a session here.
      navigate(ROUTES.masuk, {
        replace: true,
        state: { banner: "Kata sandi berhasil diubah. Silakan masuk." },
      });
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 400) {
        setError("Tautan tidak valid atau sudah kedaluwarsa.");
        setToken(null);
      } else if (err instanceof ApiRequestError && err.status === 429) {
        setError("Terlalu banyak percobaan. Coba lagi dalam beberapa saat.");
      } else {
        setError("Belum tersedia di backend.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (!tokenRead) {
    return (
      <main className="grid min-h-[70dvh] place-items-center px-4" role="status">
        <p className="text-sm text-ink-muted">Memeriksa tautan…</p>
      </main>
    );
  }

  // Missing or malformed token, or a token the server rejected: one shared invalid state.
  if (!token) {
    return (
      <main className="mx-auto flex min-h-[70dvh] max-w-sm flex-col justify-center px-4 py-10">
        <section className="rounded-card border border-rule bg-surface p-6 shadow-card">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Atur ulang kata sandi</h1>
          <div role="alert" className="mt-5 flex items-start gap-2 rounded-control border border-bata bg-bata-tint p-3 text-sm text-ink">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            <p>Tautan tidak valid atau sudah kedaluwarsa.</p>
          </div>
          <Link
            to={ROUTES.forgotPassword}
            className="mt-4 inline-flex w-full items-center justify-center rounded-control border border-marka bg-marka px-4 py-2 text-sm font-medium text-asphalt"
          >
            Minta tautan baru
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-sm flex-col justify-center px-4 py-10">
      <section className="rounded-card border border-rule bg-surface p-6 shadow-card">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Atur ulang kata sandi</h1>
        <p className="mt-1 text-sm text-ink-muted">Buat kata sandi baru untuk akun Anda.</p>

        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-control border border-bata bg-bata-tint p-3 text-sm text-ink">
              <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}
          <div>
            <label className="block">
              <span className="block text-xs font-semibold text-ink">Kata sandi baru</span>
              <input
                ref={passwordRef}
                className="mt-1.5 block w-full rounded-control border border-ink-muted bg-surface px-3 py-2 text-sm text-ink focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15"
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "err-new-password" : undefined}
                required
              />
            </label>
            {fieldErrors.password && <p id="err-new-password" className="mt-1 text-xs font-medium text-bata">{fieldErrors.password}</p>}
          </div>
          <div>
            <label className="block">
              <span className="block text-xs font-semibold text-ink">Ulangi kata sandi</span>
              <input
                className="mt-1.5 block w-full rounded-control border border-ink-muted bg-surface px-3 py-2 text-sm text-ink focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15"
                type={show ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(fieldErrors.confirm)}
                aria-describedby={fieldErrors.confirm ? "err-confirm-password" : undefined}
                required
              />
            </label>
            {fieldErrors.confirm && <p id="err-confirm-password" className="mt-1 text-xs font-medium text-bata">{fieldErrors.confirm}</p>}
          </div>
          <label className="flex items-center gap-2 text-xs text-ink-muted">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            Tampilkan kata sandi
          </label>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center rounded-control border border-marka bg-marka px-4 py-2 text-sm font-medium text-asphalt transition-colors hover:brightness-[0.94] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Memproses…" : "Atur ulang kata sandi"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-ink-muted">
          <Link to={ROUTES.masuk} className={linkClass}>Kembali ke masuk</Link>
        </p>
      </section>
    </main>
  );
}
