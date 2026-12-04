export function ConfigErrorScreen({ message }: { message: string }) {
  return (
    <main className="fixed inset-0 overflow-y-auto bg-slate-950 px-6 py-16 text-slate-100">
      <section className="mx-auto max-w-xl rounded-2xl border border-red-400/30 bg-slate-900 p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-red-300">Konfigurasi frontend tidak valid</p>
        <h1 className="mt-3 text-2xl font-bold">Aplikasi belum bisa dijalankan</h1>
        <p className="mt-4 text-slate-300">{message}</p>
        <p className="mt-4 text-sm text-slate-400">
          Periksa <code className="rounded bg-slate-800 px-1.5 py-0.5">.env.local</code>, atau hapus variabel tersebut untuk memakai default{" "}
          <code className="rounded bg-slate-800 px-1.5 py-0.5">/api/v1</code>.
        </p>
      </section>
    </main>
  );
}
