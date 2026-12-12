import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { REPORT_LABELS, REPORT_STATUSES } from "../../../../constants/domain";
import type { Category, DashboardStats, RepeatLocation } from "../../../../types/api";
import { linkClass } from "../../components/ui";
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

function Figure({ id, title, value, note }: { id: string; title: string; value: number | undefined; note: string }) {
  return (
    <Card id={id} title={title} note={note}>
      <p className="text-3xl font-bold tabular-nums text-kapur-900">{value ?? "Tidak tersedia"}</p>
    </Card>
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
      <div className="grid gap-4 sm:grid-cols-3">
        <Figure id="total" title="Total laporan" value={stats.total} note="Laporan dugaan pelanggaran, semua status termasuk yang ditolak." />
        <Figure id="duplikat" title="Ditolak sebagai duplikat" value={stats.duplicateRejected} note="Sudah termasuk dalam total." />
        <Figure
          id="berulang" title="Lokasi berindikasi berulang" value={stats.repeatLocationCount}
          note="Lokasi dengan 2 laporan atau lebih menurut filter di atas, tanpa duplikat."
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card id="status" title="Menurut status penanganan">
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
