import "leaflet/dist/leaflet.css";
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { CircleMarker, MapContainer, Marker, TileLayer } from "react-leaflet";
import { API_ENDPOINTS } from "../../api/endpoints";
import {
  PUBLIC_STATUS_META,
  PublicStatusChip,
  toPublicStatus,
} from "../../constants/publicStatus";
import { publicStatusIcon } from "../shared/map/publicMarkers";
import { ROUTES } from "../../constants/routes";
import type {
  ApiData,
  Category,
  OwnerReportDetail,
  PrivateStatusLog,
  PublicReportDetail,
  PublicStatusLog,
} from "../../types/api";
import { Icon } from "../admin/components/icons";
import { formatDateTime } from "../admin/utils/format";
import { STATUS_TEXT } from "./reportLabels";
import { Status, useApi } from "./useApi";

export function ReportDetailPage() {
  const { id = "" } = useParams();
  const detail = useApi<ApiData<OwnerReportDetail | PublicReportDetail>>(API_ENDPOINTS.report(id));
  const logs = useApi<ApiData<(PublicStatusLog | PrivateStatusLog)[]>>(API_ENDPOINTS.logs(id));
  const categories = useApi<ApiData<Category[]>>(API_ENDPOINTS.categories);

  const report = detail.data?.data;
  const categoryName = useMemo(
    () => categories.data?.data.find((c) => c.id === report?.categoryId)?.name,
    [categories.data, report?.categoryId],
  );

  if (report && report.view === "PUBLIC") {
    const pubStatus = toPublicStatus(report.status);
    if (!pubStatus) {
      return (
        <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
            <Link to={ROUTES.publicReports} className="text-asphalt underline underline-offset-2 hover:text-road-blue">
              Peta Laporan
            </Link>
            <span aria-hidden="true"> › </span>
            <span className="font-mono text-xs text-ink">{report.publicCode}</span>
          </nav>
          <p className="rounded-card border border-rule bg-surface p-5 text-sm text-ink-muted shadow-card">
            Laporan ini belum diterbitkan untuk publik.
          </p>
        </main>
      );
    }

    const publicLogs = (logs.data?.data ?? []).filter((log) => toPublicStatus(log.toStatus) !== null);
    const point: [number, number] | null = report.location
      ? [report.location.latitude, report.location.longitude]
      : null;

    return (
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-5">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
          <Link to={ROUTES.publicReports} className="text-asphalt underline underline-offset-2 hover:text-road-blue">
            Peta Laporan
          </Link>
          <span aria-hidden="true"> › </span>
          <span className="font-mono text-xs text-ink">{report.publicCode}</span>
        </nav>

        <header className="space-y-2 border-b border-rule pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs font-medium text-ink-muted">{report.publicCode}</span>
            <PublicStatusChip status={pubStatus} />
            {categoryName && (
              <span className="rounded-control border border-rule bg-surface px-2 py-0.5 text-xs text-ink-muted">
                {categoryName}
              </span>
            )}
          </div>
          <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight text-ink">
            {report.title}
          </h1>
          <p className="text-sm text-ink-muted">
            Lokasi tidak tersedia untuk publik · Waktu kejadian: {formatDateTime(report.occurredAt)}
          </p>
        </header>

        <div
          role="note"
          className="flex items-start gap-2.5 rounded-card border border-rule bg-surface p-4 text-sm text-ink shadow-card"
        >
          <Icon name="info" size={16} className="mt-0.5 shrink-0 text-ink-muted" />
          <p>Ini adalah dugaan dari masyarakat yang telah diterbitkan. Belum merupakan pembuktian pelanggaran.</p>
        </div>

        <section className="rounded-card border border-rule bg-surface p-5 shadow-card">
          {report.publicDescription ? (
            <p className="whitespace-pre-wrap text-base leading-relaxed text-ink">{report.publicDescription}</p>
          ) : (
            <p className="text-sm text-ink-muted">Ringkasan publik laporan belum tersedia.</p>
          )}
        </section>

        {point && (
          <div className="public-map overflow-hidden rounded-card border border-rule bg-surface shadow-card">
            <MapContainer key={point.join()} center={point} zoom={16} className="z-0 h-64 w-full">
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={point} icon={publicStatusIcon(pubStatus, report.publicCode)} />
            </MapContainer>
          </div>
        )}

        <section className="rounded-card border border-rule bg-surface p-5 shadow-card">
          <h2 className="mb-4 font-display text-lg font-bold text-ink">Riwayat status</h2>
          <Status {...logs} />
          {publicLogs.length === 0 && !logs.loading && !logs.error && (
            <p className="text-sm text-ink-muted">Belum ada riwayat status publik.</p>
          )}
          <ol className="space-y-0 border-l-2 border-rule pl-5">
            {publicLogs.map((log) => {
              const stepStatus = toPublicStatus(log.toStatus);
              if (!stepStatus) return null;
              const meta = PUBLIC_STATUS_META[stepStatus];
              return (
                <li key={log.id} className="relative pb-4 last:pb-0">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[29px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-rule bg-surface"
                  >
                    <Icon name={meta.icon} size={12} strokeWidth={1.75} style={{ color: meta.token }} />
                  </span>
                  <p className="text-sm font-medium text-ink">{meta.label}</p>
                  <p className="text-xs text-ink-muted">
                    <time dateTime={log.createdAt}>{formatDateTime(log.createdAt)}</time>
                  </p>
                </li>
              );
            })}
          </ol>
        </section>
      </main>
    );
  }

  // Logged-in OWNER / ADMIN detail view preserved unchanged in data fields.
  const point: [number, number] | null = !report ? null : [report.latitude, report.longitude];
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
      <Status {...detail} />
      {report && (
        <>
          <h1 className="font-display text-[28px] font-bold leading-tight text-ink">{report.title}</h1>
          <p className="text-sm text-ink-muted">
            <span className="font-mono">{report.publicCode}</span> · {STATUS_TEXT[report.status]} · Dugaan pelanggaran
          </p>
          <p className="text-sm text-ink-muted">Waktu kejadian: {formatDateTime(report.occurredAt)}</p>
          {report.description && <p className="whitespace-pre-wrap text-base text-ink">{report.description}</p>}
          {report.rejectionNote && <p className="text-sm text-bata">Catatan penolakan: {report.rejectionNote}</p>}
          {report.locationNote && <p className="text-sm text-ink">Keterangan lokasi: {report.locationNote}</p>}
          <div className="flex flex-wrap gap-2">
            {report.evidence?.map(
              (e, i) =>
                e.url && (
                  <a key={e.id} href={e.url} target="_blank" rel="noreferrer">
                    <img src={e.url} alt={`Bukti ${i + 1}`} className="h-28 w-28 rounded object-cover" />
                  </a>
                ),
            )}
          </div>
          {point && (
            <div className="public-map overflow-hidden rounded-card border border-rule">
              <MapContainer key={point.join()} center={point} zoom={16} className="z-0 h-64 w-full">
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <CircleMarker center={point} radius={9} />
              </MapContainer>
            </div>
          )}
          <section>
            <h2 className="font-display text-lg font-bold text-ink">Riwayat status</h2>
            <Status {...logs} />
            <ol className="mt-2 space-y-2 border-l-2 border-rule pl-4">
              {logs.data?.data.map((log) => (
                <li key={log.id} className="py-1 text-sm">
                  <span className="font-medium text-ink">{STATUS_TEXT[log.toStatus]}</span> ·{" "}
                  <span className="text-xs text-ink-muted">{formatDateTime(log.createdAt)}</span>
                  {log.view === "PRIVATE" && log.note && <p className="mt-1 text-sm text-ink-muted">{log.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
