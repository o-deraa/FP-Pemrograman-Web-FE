import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import type { VerificationResult } from "../../constants/domain";
import { PublicKtaChip } from "../../constants/publicStatus";
import { ROUTES } from "../../constants/routes";
import type { ApiData, ApiList, Attendant, ParkingLocation, Verification } from "../../types/api";
import { formatDateTime, formatDay } from "../admin/utils/format";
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
  // Rute publik memakai kode jukir; UUID internal tidak pernah muncul di URL.
  const { code = "" } = useParams();
  const [locationId, setLocationId] = useState("");

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => {
      meta.remove();
    };
  }, []);

  const detail = useApi<ApiData<Attendant>>(API_ENDPOINTS.attendantByCode(code));
  const locations = useApi<ApiList<ParkingLocation>>(API_ENDPOINTS.locations, {
    status: "RESMI_AKTIF",
    limit: 100,
  });

  const attendant = detail.data?.data;
  // Verifikasi memakai id jukir dari hasil lookup kode, bukan parameter URL.
  const check = useApi<ApiData<Verification>>(
    attendant ? API_ENDPOINTS.attendantVerify(attendant.id) : null,
    { locationId },
  );
  const result = check.data?.data;
  const activeLocations = useMemo(
    () => (locations.data?.data ?? []).filter((l) => l.status === "RESMI_AKTIF"),
    [locations.data],
  );
  const currentActiveLocations = useMemo(
    () => (attendant?.currentLocations ?? []).filter((l) => l.status === "RESMI_AKTIF"),
    [attendant],
  );

  return (
    <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
      <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
        <Link to={ROUTES.attendants} className="text-asphalt underline underline-offset-2 hover:text-road-blue">
          Juru Parkir
        </Link>
        {attendant && (
          <>
            <span aria-hidden="true"> › </span>
            <span className="font-mono text-xs text-ink">{attendant.code}</span>
          </>
        )}
      </nav>

      <Status {...detail} />

      {attendant && (
        <>
          <header className="space-y-1">
            <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight text-ink">
              {attendant.name}
            </h1>
            <p className="font-mono text-sm text-ink-muted">{attendant.code}</p>
          </header>

          <label className="block text-sm font-medium text-ink">
            Periksa penempatan di lokasi aktif
            <select
              className="mt-1.5 block w-full rounded-control border border-rule bg-surface px-3 py-2 text-sm text-ink focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
            >
              <option value="">Pilih lokasi</option>
              {activeLocations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>

          <section
            aria-live="polite"
            className="space-y-3 rounded-card border border-rule bg-surface p-5 shadow-card"
          >
            <h2 className="font-display text-lg font-bold text-ink">Hasil verifikasi</h2>
            <Status {...check} />

            {result && (
              <div className="space-y-2.5 text-sm">
                <p className="text-base font-bold text-ink">{RESULT_TEXT[result.result]}</p>
                {result.note && <p className="text-ink-muted">{result.note}</p>}

                {/* KTA dari DTO publik: nomor penuh dan masa berlaku, sesuai spesifikasi verifikasi publik. */}
                {attendant?.ktaNumber ? (
                  <dl className="grid gap-2 border-t border-rule pt-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-ink-muted">Nomor KTA</dt>
                      <dd className="font-mono text-sm font-medium text-ink">{attendant.ktaNumber}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-muted">Status KTA</dt>
                      <dd className="mt-0.5">
                        <PublicKtaChip
                          status={attendant.cardStatus}
                          validUntil={attendant.validUntil ?? undefined}
                        />
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-ink-muted">Masa berlaku (WIB)</dt>
                      <dd className="text-sm text-ink">
                        {attendant.validFrom ? formatDay(attendant.validFrom) : "Tidak diketahui"} s.d.{" "}
                        {attendant.validUntil ? formatDay(attendant.validUntil) : "Tidak diketahui"}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-sm text-ink-muted">Belum ada KTA aktif yang tercatat.</p>
                )}

                <div className="border-t border-rule pt-3">
                  <p className="text-xs text-ink-muted">Lokasi penempatan saat ini</p>
                  {currentActiveLocations.length > 0 ? (
                    <ul className="mt-1 flex flex-wrap gap-2">
                      {currentActiveLocations.map((loc) => (
                        <li key={loc.id}>
                          <Link
                            to={`${ROUTES.locations}?search=${encodeURIComponent(loc.name)}`}
                            className="text-sm text-asphalt underline underline-offset-2 hover:text-road-blue"
                          >
                            {loc.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-0.5 text-sm text-ink-muted">Lokasi tidak tersedia untuk publik</p>
                  )}
                </div>

                <p className="text-xs text-ink-muted">
                  Diperiksa {formatDateTime(result.checkedAt)}
                </p>
              </div>
            )}
          </section>

          <p className="rounded-control border border-rule bg-surface px-4 py-3 text-xs text-ink-muted">
            Hasil ini berdasarkan data simulasi akademik dan tidak menggantikan pemeriksaan resmi.
          </p>
        </>
      )}
    </main>
  );
}
