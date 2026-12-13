/** Always-visible disclaimer: every admin dataset is SIMULASI, not an official source. */
export function SimulationNotice() {
  return (
    <p className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900 md:px-6">
      <strong className="font-semibold">Data SIMULASI.</strong>{" "}
      Jaga Parkir adalah prototipe akademik, bukan sistem resmi Pemerintah Kota Surabaya atau Dishub.
      Data yang tidak ditemukan tidak berarti seorang juru parkir ilegal.
    </p>
  );
}

/** Shown when the console runs on local mock data instead of the live API. */
export function MockModeNotice() {
  return (
    <p role="note" className="border-b border-fuchsia-300 bg-fuchsia-50 px-4 py-2 text-sm text-fuchsia-900 md:px-6">
      <strong className="font-semibold">MODE MOCK.</strong>{" "}
      Sesi dan data di halaman ini adalah contoh lokal, bukan respons API live.
    </p>
  );
}
