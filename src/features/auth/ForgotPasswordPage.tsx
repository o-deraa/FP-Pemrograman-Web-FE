import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiRequestError } from "../../api/client";
import { requestPasswordReset } from "../../api/passwordReset";
import { ROUTES } from "../../constants/routes";
import { Icon } from "../admin/components/icons";
import { linkClass } from "../admin/components/ui";

/**
 * /lupa-kata-sandi - behind FEATURE_PASSWORD_RESET.
 *
 * The success text is identical for a registered and an unregistered address, and the layout does
 * not change either, so the page cannot be used to discover whether an account exists.
 */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      // A 429 is the only failure the UI may distinguish, because it is about this client's request
      // volume and says nothing about the address. Everything else shows the same neutral success
      // text: if a backend or network error produced a different message for a registered address
      // than for an unknown one, the page would become an account-enumeration oracle.
      if (err instanceof ApiRequestError && err.status === 429) {
        setError("Terlalu banyak percobaan. Coba lagi dalam beberapa saat.");
      } else {
        setSent(true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-sm flex-col justify-center px-4 py-10">
      <section className="rounded-card border border-rule bg-surface p-6 shadow-card">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Lupa kata sandi</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat kata sandi baru.
        </p>

        {sent ? (
          <p role="status" className="mt-5 rounded-control border border-mangrove bg-mangrove-tint p-3 text-sm text-mangrove">
            Jika email terdaftar, tautan atur ulang kata sandi akan dikirim. Periksa juga folder spam.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-control border border-bata bg-bata-tint p-3 text-sm text-ink">
                <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}
            <label className="block">
              <span className="block text-xs font-semibold text-ink">Email</span>
              <input
                className="mt-1.5 block w-full rounded-control border border-ink-muted bg-surface px-3 py-2 text-sm text-ink focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center rounded-control border border-marka bg-marka px-4 py-2 text-sm font-medium text-asphalt transition-colors hover:brightness-[0.94] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Memproses…" : "Kirim tautan atur ulang"}
            </button>
          </form>
        )}

        <p className="mt-4 text-center text-sm text-ink-muted">
          <Link to={ROUTES.masuk} className={linkClass}>Kembali ke masuk</Link>
        </p>
      </section>
    </main>
  );
}
