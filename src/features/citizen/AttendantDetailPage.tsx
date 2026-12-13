import { useState } from "react";
import { useParams } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import type { VerificationResult } from "../../constants/domain";
import type { ApiData, ApiList, Attendant, ParkingLocation, Verification } from "../../types/api";
import { Status, useApi } from "./useApi";

const RESULT_TEXT: Record<VerificationResult, string> = {
  COCOK: "Cocok dengan data",
  TERDAFTAR_LOKASI_LAIN: "Tercatat di lokasi lain",
  KTA_TIDAK_AKTIF: "KTA tidak aktif",
  LOKASI_TIDAK_AKTIF: "Lokasi tidak aktif",
  LOKASI_BELUM_DIPILIH: "Lokasi belum dipilih",
  DATA_TIDAK_MEMADAI: "Data tidak memadai",
  TIDAK_DITEMUKAN: "Tidak ditemukan pada data",
};

export function AttendantDetailPage() {
  const { id = "" } = useParams();
  const [locationId, setLocationId] = useState("");
  const detail = useApi<ApiData<Attendant>>(API_ENDPOINTS.attendant(id));
  const locations = useApi<ApiList<ParkingLocation>>(API_ENDPOINTS.locations, { limit: 100 });
  const check = useApi<ApiData<Verification>>(API_ENDPOINTS.attendantVerify(id), { locationId });
  const attendant = detail.data?.data;
  const result = check.data?.data;

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <Status {...detail} />
      {attendant && (
        <>
          <h1 className="text-2xl font-bold">{attendant.name}</h1>
          <p>{attendant.code} · Profil {attendant.isActive ? "aktif" : "nonaktif"}</p>
          <label className="block">Periksa di lokasi
            <select className="mt-1 block w-full rounded-lg border bg-white p-2" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
              <option value="">Pilih lokasi</option>
              {locations.data?.data.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <Status {...locations} loading={false} />
          <section aria-live="polite" className="space-y-1 rounded-xl border bg-white p-4">
            <h2 className="font-semibold">Hasil verifikasi (DATA SIMULASI)</h2>
            <Status {...check} />
            {result && (
              <>
                <p className="text-lg font-bold">{RESULT_TEXT[result.result]}</p>
                {result.note && <p>{result.note}</p>}
                {result.card && <p>KTA {result.card.cardNumberMasked} · {result.card.status} · {result.card.validFrom} s.d. {result.card.validUntil}</p>}
                <p className="text-sm text-slate-500">Diperiksa {new Date(result.checkedAt).toLocaleString("id-ID")}</p>
                <p className="text-sm text-slate-500">{result.disclaimer ?? "Hasil ini bukan keputusan bahwa seseorang melanggar hukum."}</p>
              </>
            )}
          </section>
        </>
      )}
    </main>
  );
}
