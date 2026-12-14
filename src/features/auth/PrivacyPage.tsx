import { Link } from "react-router-dom";
import { ROUTES } from "../../constants/routes";
import { linkClass } from "../admin/components/ui";

/**
 * Static privacy notice. Two sections are deliberately left as visible placeholders: retention and
 * a deletion contact are product-owner decisions this repository cannot invent. They must stay
 * visible rather than be hidden behind plausible-sounding text.
 */
export function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-ink">
      <h1 className="font-display text-2xl font-semibold tracking-tight">Kebijakan privasi</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Jaga Parkir adalah aplikasi pelaporan warga untuk keperluan pembelajaran, bukan layanan resmi Dishub. Halaman ini menjelaskan data
        apa yang disimpan dan siapa yang dapat melihatnya.
      </p>

      <section className="mt-8 space-y-2">
        <h2 className="font-display text-lg font-semibold">Data yang dikumpulkan</h2>
        <p className="text-sm leading-relaxed text-ink">
          Nama, email, laporan, foto bukti, dan titik lokasi yang Anda tandai.
        </p>
      </section>

      <section className="mt-6 space-y-2">
        <h2 className="font-display text-lg font-semibold">Siapa yang dapat melihat</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink">
          <li>Admin dapat melihat data pelapor untuk keperluan penanganan laporan.</li>
          <li>Pelapor dapat melihat riwayat laporan miliknya sendiri.</li>
          <li>
            Publik hanya dapat melihat laporan yang sudah diterbitkan, tanpa data pribadi pelapor.
          </li>
        </ul>
      </section>

      <section className="mt-6 space-y-2">
        <h2 className="font-display text-lg font-semibold">Tujuan</h2>
        <p className="text-sm leading-relaxed text-ink">Pembelajaran dan pemantauan parkir.</p>
      </section>

      <section className="mt-6 space-y-2">
        <h2 className="font-display text-lg font-semibold">Masa simpan</h2>
        <p className="rounded-control border border-dashed border-rule-strong bg-road-white p-3 text-sm text-ink-muted">
          [PLACEHOLDER: menunggu keputusan pengelola]
        </p>
      </section>

      <section className="mt-6 space-y-2">
        <h2 className="font-display text-lg font-semibold">Permintaan penghapusan data</h2>
        <p className="rounded-control border border-dashed border-rule-strong bg-road-white p-3 text-sm text-ink-muted">
          [PLACEHOLDER: kontak, menunggu keputusan pengelola]
        </p>
        <p className="text-xs leading-relaxed text-ink-muted">
          Saat ini belum ada alur penghapusan akun di aplikasi. Permintaan penghapusan belum dapat
          diproses sampai pengelola menetapkan kontak dan prosedurnya.
        </p>
      </section>

      <p className="mt-10 text-sm">
        <Link to={ROUTES.masuk} className={linkClass}>Kembali ke masuk</Link>
      </p>
    </main>
  );
}
