import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { REPORT_LABELS, REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";
import type { Category, DashboardStats, RepeatLocation } from "../../../../types/api";
import { focusRing, linkClass } from "../../components/ui";
import { ADMIN_PATHS } from "../../paths";
import { formatDateTime } from "../../utils/format";

function Card({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  const headingId = `dashboard-${id}`;
  return (
    <section aria-labelledby={headingId} className="rounded-card border border-kapur-200 bg-kapur-0 p-4 sm:p-5">
      <h2 id={headingId} className="text-base font-semibold text-kapur-900">{title}</h2>
      {note && <p className="mt-1 text-xs text-kapur-500">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

/**
 * One status tile (spec 4.1): the count is the number an admin acts on, so it is the link
 * into the queue with that status already filtered.
 */
function Tile({ id, label, value, note, href }: {
  id: string;
  label: string;
  value: number | undefined;
  note?: string;
  href: string;
}) {
  return (
    <Link
      id={id}
      to={href}
      className={`block rounded-card border border-kapur-200 bg-kapur-0 p-4 transition-colors hover:border-laut-600 hover:bg-laut-50 motion-reduce:transition-none ${focusRing}`}
    >
      <span className="block text-sm font-medium text-kapur-700">{label}</span>
      <span className="mt-1 block font-display text-[32px] font-bold leading-none tabular-nums text-kapur-900">
        {value ?? "Tidak tersedia"}
      </span>
      {note && <span className="mt-1 block text-xs text-kapur-500">{note}</span>}
    </Link>
  );
}

function CountList({ rows }: { rows: readonly { key: string; label: string; value: number }[] }) {
  return (
    <dl className="divide-y divide-kapur-200 text-sm">
      {rows.map((row) => (
        <div key={row.key} className="flex items-start justify-between gap-3 py-1.5">
          <dt className="min-w-0 wrap-anywhere text-kapur-700">{row.label}</dt>
          <dd className="font-semibold tabular-nums text-kapur-900">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}


/** Status family colour per bar segment; the table under it carries the same numbers. */
const BAR_CLASS: Record<ReportStatus, string> = {
  DIAJUKAN: "bg-st-diajukan-fg",
  DITINJAU: "bg-st-ditinjau-fg",
  TERVERIFIKASI: "bg-st-teverifikasi-fg",
  DITUGASKAN: "bg-st-ditugaskan-fg",
  DITINDAKLANJUTI: "bg-st-ditindaklanjuti-fg",
  SELESAI: "bg-st-selesai-fg",
  DITOLAK: "bg-st-ditolak-fg",
};

/**
 * Distribution bar (spec 4.1). Decorative for assistive technology because the table below
 * lists every status with its count, so the bar is never the only reading of the data.
 */
function StatusBar({ byStatus }: { byStatus: Partial<Record<ReportStatus, number>> }) {
  const total = REPORT_STATUSES.reduce((sum, status) => sum + (byStatus[status] ?? 0), 0);
  if (total === 0) return null;
  return (
    <div aria-hidden="true" className="mb-4 flex h-3 w-full overflow-hidden rounded-full bg-kapur-100">
      {REPORT_STATUSES.map((status) => {
        const value = byStatus[status] ?? 0;
        if (value === 0) return null;
        return (
          <span
            key={status}
            title={`${REPORT_LABELS[status]}: ${value}`}
            className={`${BAR_CLASS[status]} block h-full`}
            style={{ width: `${Math.round((value / total) * 1000) / 10}%` }}
          />
        );
      })}
    </div>
  );
}

/** Totals exactly as the server sends them; nothing is added up or derived here. */
export function StatsSections({ stats, categories }: { stats: DashboardStats; categories: readonly Category[] }) {
  // Names come from the category list; only categories the server counted are shown.
  const known = categories
    .filter((c) => stats.byCategory[c.id] !== undefined)
    .map((c) => ({ key: c.id, label: c.name, value: stats.byCategory[c.id] }));
  const unknown = Object.entries(stats.byCategory)
    .filter(([id]) => !categories.some((c) => c.id === id))
    .map(([id, value]) => ({ key: id, label: "Kategori tidak dikenal", value }));
  const byCategory = [...known, ...unknown];
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile
          id="menunggu-tinjauan"
          label="Menunggu tinjauan"
          value={(stats.byStatus.DIAJUKAN ?? 0) + (stats.byStatus.DITINJAU ?? 0)}
          note={`Diajukan ${stats.byStatus.DIAJUKAN ?? 0} · Ditinjau ${stats.byStatus.DITINJAU ?? 0}`}
          href={`${ADMIN_PATHS.reports}?status=perlu-ditindak`}
        />
        <Tile
          id="menunggu-penugasan"
          label="Menunggu penugasan"
          value={stats.byStatus.TERVERIFIKASI ?? 0}
          note="Terverifikasi, belum ditugaskan"
          href={`${ADMIN_PATHS.reports}?status=TERVERIFIKASI`}
        />
        <Tile
          id="dalam-penanganan"
          label="Dalam penanganan"
          value={(stats.byStatus.DITUGASKAN ?? 0) + (stats.byStatus.DITINDAKLANJUTI ?? 0)}
          note={`Ditugaskan ${stats.byStatus.DITUGASKAN ?? 0} · Ditindaklanjuti ${stats.byStatus.DITINDAKLANJUTI ?? 0}`}
          href={`${ADMIN_PATHS.reports}?status=DITUGASKAN`}
        />
        <Tile
          id="selesai"
          label="Selesai"
          value={stats.byStatus.SELESAI ?? 0}
          note="Penanganan selesai"
          href={`${ADMIN_PATHS.reports}?status=SELESAI`}
        />
      </div>
      <p className="text-sm text-kapur-700">
        <Link to={`${ADMIN_PATHS.reports}?status=DITOLAK`} className={linkClass}>
          Ditolak: {stats.byStatus.DITOLAK ?? 0} laporan
        </Link>
        <span className="text-kapur-500"> · termasuk duplikat ({stats.duplicateRejected ?? 0}) dan {stats.repeatLocationCount ?? 0} lokasi berindikasi berulang.</span>
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card id="status" title="Menurut status penanganan">
          <StatusBar byStatus={stats.byStatus} />
          <CountList
            rows={REPORT_STATUSES.map((status) => ({ key: status, label: REPORT_LABELS[status], value: stats.byStatus[status] ?? 0 }))}
          />
        </Card>
        <Card id="kategori" title="Menurut kategori" note="Kategori tanpa laporan tidak dikirim server.">
          {byCategory.length === 0 ? <p className="text-sm text-kapur-700">Tidak ada laporan untuk filter ini.</p> : <CountList rows={byCategory} />}
        </Card>
      </div>
    </>
  );
}

export function RepeatLocationsSection({ rows, windowDays }: { rows: readonly RepeatLocation[]; windowDays: number }) {
  return (
    <Card
      id="lokasi-berulang"
      title="Indikasi lokasi berulang"
      note={`Kejadian dalam ${windowDays} hari terakhir, tanpa duplikat. Hanya mengikuti filter lokasi, bukan kategori atau tanggal. Ini indikasi dari jumlah laporan, bukan kesimpulan pelanggaran.`}
    >
      {rows.length === 0 ? <p className="text-sm text-kapur-700">Tidak ada lokasi dengan laporan berulang pada rentang ini.</p> : (
        <ul className="divide-y divide-kapur-200">
          {rows.map((row) => (
            <li key={row.locationId} className="py-2 text-sm">
              <p className="font-medium wrap-anywhere text-kapur-900">{row.name ?? "Lokasi tanpa nama"}</p>
              <p className="text-kapur-700">
                <span className="font-semibold tabular-nums">{row.reportCount}</span> laporan dugaan pelanggaran · kejadian terakhir{" "}
                <time dateTime={row.lastIncidentAt}>{formatDateTime(row.lastIncidentAt)}</time>
              </p>
              <Link className={linkClass} to={`${ADMIN_PATHS.reports}?status=semua&locationId=${encodeURIComponent(row.locationId)}`}>
                Lihat semua laporan lokasi ini
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
