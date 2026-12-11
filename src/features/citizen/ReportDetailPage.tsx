import "leaflet/dist/leaflet.css";
import { useParams } from "react-router-dom";
import { CircleMarker, MapContainer, TileLayer } from "react-leaflet";
import { API_ENDPOINTS } from "../../api/endpoints";
import type { ApiData, OwnerReportDetail, PrivateStatusLog, PublicReportDetail, PublicStatusLog } from "../../types/api";
import { formatDate, STATUS_TEXT } from "./reportLabels";
import { Status, useApi } from "./useApi";

export function ReportDetailPage() {
  const { id = "" } = useParams();
  const detail = useApi<ApiData<OwnerReportDetail | PublicReportDetail>>(API_ENDPOINTS.report(id));
  const logs = useApi<ApiData<(PublicStatusLog | PrivateStatusLog)[]>>(API_ENDPOINTS.logs(id));
  const report = detail.data?.data;
  // Pemilik/admin menerima koordinat asli; publik hanya lokasi yang disetujui.
  const point: [number, number] | null = !report ? null
    : report.view !== "PUBLIC" ? [report.latitude, report.longitude]
    : report.location ? [report.location.latitude, report.location.longitude] : null;
  const text = report && (report.view === "PUBLIC" ? report.publicDescription : report.description);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <Status {...detail} />
      {report && (
        <>
          <h1 className="text-2xl font-bold">{report.title}</h1>
          <p>{report.publicCode} · {STATUS_TEXT[report.status]} · Dugaan pelanggaran</p>
          <p className="text-sm">Waktu kejadian: {formatDate(report.occurredAt)}</p>
          {text && <p className="whitespace-pre-wrap">{text}</p>}
          {report.view !== "PUBLIC" && (
            <>
              {report.rejectionNote && <p className="text-red-800">Catatan penolakan: {report.rejectionNote}</p>}
              {report.locationNote && <p>Keterangan lokasi: {report.locationNote}</p>}
              <div className="flex flex-wrap gap-2">
                {report.evidence?.map((e, i) => e.url && <a key={e.id} href={e.url} target="_blank" rel="noreferrer"><img src={e.url} alt={`Bukti ${i + 1}`} className="h-28 w-28 rounded object-cover" /></a>)}
              </div>
            </>
          )}
          {point && (
            <MapContainer key={point.join()} center={point} zoom={16} className="z-0 h-64 w-full rounded-lg">
              <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <CircleMarker center={point} radius={9} />
            </MapContainer>
          )}
          <section>
            <h2 className="font-semibold">Riwayat status</h2>
            <Status {...logs} />
            <ol className="border-l-2 border-teal-700 pl-4">
              {logs.data?.data.map((log) => (
                <li key={log.id} className="py-1">
                  <strong>{STATUS_TEXT[log.toStatus]}</strong> · <span className="text-sm">{formatDate(log.createdAt)}</span>
                  {log.view === "PRIVATE" && log.note && <p className="text-sm">{log.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
