import type { ReportStatus } from "./domain";
import type { CardStatus } from "../types/api";
import { Icon, type IconName } from "../features/admin/components/icons";

export type PublicReportStatus = "TERVERIFIKASI" | "DITANGANI" | "SELESAI";

export interface PublicStatusMeta {
  key: PublicReportStatus;
  label: string;
  description: string;
  icon: IconName;
  token: string;
  markerFill: "marka" | "road-white";
  markerInk: "asphalt" | "status";
  apiStatuses: readonly ReportStatus[];
}

export const PUBLIC_STATUS_META: Record<PublicReportStatus, PublicStatusMeta> = {
  TERVERIFIKASI: {
    key: "TERVERIFIKASI",
    label: "Terverifikasi",
    description: "Laporan telah diperiksa dan dinyatakan memenuhi syarat untuk ditindaklanjuti.",
    icon: "shield",
    token: "var(--asphalt)",
    markerFill: "marka",
    markerInk: "asphalt",
    apiStatuses: ["TERVERIFIKASI"],
  },
  DITANGANI: {
    key: "DITANGANI",
    label: "Sedang ditangani",
    description: "Laporan sedang dalam proses penugasan atau pemeriksaan lapangan.",
    icon: "wrench",
    token: "var(--bata)",
    markerFill: "road-white",
    markerInk: "status",
    apiStatuses: ["DITUGASKAN", "DITINDAKLANJUTI"],
  },
  SELESAI: {
    key: "SELESAI",
    label: "Selesai",
    description: "Penanganan laporan telah diselesaikan.",
    icon: "check",
    token: "var(--mangrove)",
    markerFill: "road-white",
    markerInk: "status",
    apiStatuses: ["SELESAI"],
  },
};

export const PUBLIC_STATUS_LIST: readonly PublicStatusMeta[] = [
  PUBLIC_STATUS_META.TERVERIFIKASI,
  PUBLIC_STATUS_META.DITANGANI,
  PUBLIC_STATUS_META.SELESAI,
];

/** Maps internal API ReportStatus to simplified public status; returns null for private/rejected statuses. */
export function toPublicStatus(status: ReportStatus): PublicReportStatus | null {
  if (status === "TERVERIFIKASI") return "TERVERIFIKASI";
  if (status === "DITUGASKAN" || status === "DITINDAKLANJUTI") return "DITANGANI";
  if (status === "SELESAI") return "SELESAI";
  return null;
}

export function PublicStatusChip({ status, size = 15 }: { status: PublicReportStatus; size?: number }) {
  const meta = PUBLIC_STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
      <Icon name={meta.icon} size={size} strokeWidth={1.75} style={{ color: meta.token }} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

/** Marker preview matching the Leaflet 28 px circle exactly. */
export function PublicMarkerPreview({ status, size = 28 }: { status: PublicReportStatus; size?: number }) {
  const meta = PUBLIC_STATUS_META[status];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-asphalt ${
        meta.markerFill === "marka" ? "bg-marka" : "bg-road-white"
      }`}
      style={{ width: size, height: size }}
    >
      <Icon
        name={meta.icon}
        size={16}
        strokeWidth={1.75}
        style={{ color: meta.markerInk === "asphalt" ? "var(--asphalt)" : meta.token }}
      />
    </span>
  );
}

export type PublicKtaStatus = "AKTIF" | "KEDALUWARSA" | "TIDAK_VALID";

export function toPublicKtaStatus(status: CardStatus | string | null | undefined, validUntil?: string): PublicKtaStatus | null {
  if (!status) return null;
  if (status === "AKTIF") {
    if (validUntil && !Number.isNaN(Date.parse(validUntil)) && Date.parse(validUntil) < Date.now()) {
      return "KEDALUWARSA";
    }
    return "AKTIF";
  }
  return "TIDAK_VALID";
}

const KTA_STYLE: Record<PublicKtaStatus, { label: string; icon: IconName; className: string }> = {
  AKTIF: { label: "Aktif", icon: "check", className: "text-mangrove" },
  KEDALUWARSA: { label: "Kedaluwarsa", icon: "clock", className: "text-ochre-ink" },
  TIDAK_VALID: { label: "Tidak valid", icon: "alert", className: "rounded-control bg-bata-tint px-2 py-0.5 text-bata" },
};

export function PublicKtaChip({ status, validUntil }: { status: CardStatus | string | null | undefined; validUntil?: string }) {
  const mapped = toPublicKtaStatus(status, validUntil);
  if (!mapped) {
    return <span className="text-sm text-ink-muted">Belum ada KTA aktif yang tercatat.</span>;
  }
  const style = KTA_STYLE[mapped];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${style.className}`}>
      <Icon name={style.icon} size={15} strokeWidth={1.75} aria-hidden="true" />
      <span>{style.label}</span>
    </span>
  );
}
