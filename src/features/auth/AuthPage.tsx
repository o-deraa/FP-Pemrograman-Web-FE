import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiRequestError } from "../../api/client";
import { ROUTES } from "../../constants/routes";
import { useAuth } from "./AuthProvider";

function messageFor(err: unknown): string {
  if (!(err instanceof ApiRequestError)) return "Terjadi kesalahan. Coba lagi.";
  if (err.status === 429) {
    return `Terlalu banyak percobaan. Coba lagi ${err.retryAfter ? `dalam ${err.retryAfter} detik` : "nanti"}.`;
  }
  if (err.code === "SESSION_ACTIVE") return "Masih ada sesi aktif. Muat ulang halaman lalu keluar dulu.";
  return err.message;
}

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white p-2";
const buttonClass = "w-full rounded-lg bg-teal-700 px-4 py-2 text-white disabled:opacity-50";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { user, loading, error: sessionError, refresh, login, register, logout } = useAuth();
  const navigate = useNavigate();
  const registered = Boolean((useLocation().state as { registered?: boolean } | null)?.registered);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
      }
    });
  }

  if (loading) return <main className="p-6" role="status">Memeriksa sesi...</main>;

  return (
    <main className="mx-auto max-w-sm space-y-4 p-6">
      <h1 className="text-2xl font-bold">{user ? "Akun" : isRegister ? "Daftar" : "Masuk"}</h1>
      {sessionError && (
        <div role="alert" className="rounded-lg bg-amber-50 p-3 text-amber-900">
          {sessionError} <button type="button" className="underline" onClick={() => void refresh()}>Coba lagi</button>
        </div>
      )}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
      {user ? (
        <>
          <p>Masuk sebagai <strong>{user.name}</strong> ({user.role}).</p>
          <button type="button" className={buttonClass} disabled={busy} onClick={() => void run(logout)}>Keluar</button>
        </>
      ) : (
        <>
          {registered && !isRegister && <p role="status" className="text-teal-700">Pendaftaran berhasil. Silakan masuk.</p>}
          <form onSubmit={submit} className="space-y-3">
            {isRegister && (
              <label className="block">Nama
                <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" minLength={2} maxLength={100} required />
              </label>
            )}
            <label className="block">Email
              <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            <label className="block">Kata sandi
              <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 8 : undefined} maxLength={isRegister ? 128 : undefined} required />
            </label>
            <button type="submit" className={buttonClass} disabled={busy}>{busy ? "Memproses..." : isRegister ? "Daftar" : "Masuk"}</button>
          </form>
          <Link className="underline" to={isRegister ? ROUTES.login : ROUTES.register}>
            {isRegister ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar"}
          </Link>
        </>
      )}
    </main>
  );
}
