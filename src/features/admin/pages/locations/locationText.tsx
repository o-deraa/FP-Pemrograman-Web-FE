import type { LocationStatus } from "../../../../types/api";

/** TODO(Mamet): shared status labels for parking locations do not exist in src/constants yet. */
export const LOCATION_STATUS_LABELS: Record<LocationStatus, string> = {
  RESMI_AKTIF: "Resmi aktif",
  MENUNGGU_VERIFIKASI: "Menunggu verifikasi",
  NONAKTIF: "Nonaktif",
};

export const LOCATION_STATUS_OPTIONS = (Object.keys(LOCATION_STATUS_LABELS) as LocationStatus[])
  .map((value) => ({ value, label: LOCATION_STATUS_LABELS[value] }));

/**
 * Helper text under the status select. Follows the backend: only RESMI_AKTIF can
 * receive a placement, and verification at any other location yields LOKASI_TIDAK_AKTIF.
 */
export function LocationStatusHelp() {
  return (
    <>
      <span className="block">
        <strong>{LOCATION_STATUS_LABELS.RESMI_AKTIF}</strong>: lokasi sudah disahkan (dalam data simulasi) dan
        bisa dipakai untuk penempatan juru parkir.
      </span>
      <span className="mt-1 block">
        <strong>{LOCATION_STATUS_LABELS.MENUNGGU_VERIFIKASI}</strong>: lokasi sudah tercatat tetapi belum disahkan.
        Belum bisa dipakai untuk penempatan, dan verifikasi juru parkir di sini menampilkan lokasi tidak aktif.
      </span>
    </>
  );
}

const BADGE_CLASS: Record<LocationStatus, string> = {
  RESMI_AKTIF: "bg-st-selesai-bg text-st-selesai-fg",
  MENUNGGU_VERIFIKASI: "bg-st-ditinjau-bg text-st-ditinjau-fg",
  NONAKTIF: "bg-kapur-200 text-kapur-700",
};

export function LocationStatusBadge({ status }: { status: LocationStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE_CLASS[status]}`}>
      {LOCATION_STATUS_LABELS[status]}
    </span>
  );
}

/** Shown in every confirmation that sets a location to NONAKTIF. */
export function LocationDeactivationNote() {
  return (
    <div className="mt-3 rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-3 text-st-ditinjau-fg">
      <p>
        Lokasi <strong>tidak dihapus</strong>, hanya berstatus Nonaktif. Riwayat laporan dan
        riwayat penempatan juru parkir di lokasi ini tidak terhapus.
      </p>
    </div>
  );
}
