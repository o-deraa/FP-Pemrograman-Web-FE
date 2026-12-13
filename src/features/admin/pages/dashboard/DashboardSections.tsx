import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { REPORT_LABELS, REPORT_STATUSES, type ReportStatus } from "../../../../constants/domain";
import type { AdminReportSummary, Category, DashboardStats, RepeatLocation } from "../../../../types/api";
import { Icon, type IconName } from "../../components/icons";
import {
  cardBodyClass, cardHeaderClass, EMPTY_VALUE, focusRing, hintClass, linkClass, surfaceClass, tdClass, thClass,
} from "../../components/ui";
import { ADMIN_PATHS } from "../../paths";
import { formatDateTime } from "../../utils/format";

/** Workflow order: attention, in progress, done, rejected. */
const STATUS_GROUP: Record<ReportStatus, "tindakan" | "proses" | "selesai" | "ditolak"> = {
  DIAJUKAN: "tindakan",
  DITINJAU: "tindakan",
  TERVERIFIKASI: "proses",
  DITUGASKAN: "proses",
  DITINDAKLANJUTI: "proses",
  SELESAI: "selesai",
  DITOLAK: "ditolak",
};

const GROUP_FILL = {
  tindakan: "bg-marka",
  proses: "bg-asphalt",
  selesai: "bg-mangrove",
  ditolak: "bg-concrete",
} as const;

const GROUP_DOT = {
  tindakan: "bg-marka",
  proses: "bg-asphalt",
  selesai: "bg-mangrove",
  ditolak: "bg-concrete",
} as const;

const STATUS_ICON: Record<ReportStatus, IconName> = {
  DIAJUKAN: "inbox",
  DITINJAU: "eye",
  TERVERIFIKASI: "shield",
  DITUGASKAN: "assign",
  DITINDAKLANJUTI: "wrench",
  SELESAI: "check",
  DITOLAK: "xCircle",
};

interface KpiProps {
  id: string;
  label: string;
  value: number | undefined;
  note: string;
  href: string;
  group: keyof typeof GROUP_FILL;
  icon: IconName;
}

/** One neutral card: label, big number, quiet note. Colour appears only as a dot. */
function Kpi({ id, label, value, note, href, group, icon }: KpiProps) {
  return (
    <Link
      id={id}
      to={href}
      className={`group flex flex-col rounded-card border border-rule bg-surface p-5 shadow-card transition-colors hover:border-rule-strong ${focusRing}`}
    >
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${GROUP_DOT[group]}`} />
        <p className="truncate text-sm text-ink-muted">{label}</p>
        <Icon name={icon} size={15} className="ml-auto shrink-0 text-ink-muted" />
      </div>
      <p className="mt-2 font-display text-[32px] leading-none font-semibold tabular-nums text-ink">{value ?? EMPTY_VALUE}</p>
      <p className="mt-2 text-xs text-ink-muted">{note}</p>
    </Link>
  );
}

function Panel({ id, title, note, actions, children }: {
  id: string; title: string; note?: ReactNode; actions?: ReactNode; children: ReactNode;
}) {
  const headingId = `dashboard-${id}`;
  return (
    <section aria-labelledby={headingId} className={surfaceClass}>
      <div className={cardHeaderClass}>
        <div className="min-w-0">
          <h2 id={headingId} className="text-base font-semibold text-ink">{title}</h2>
          {note && <p className="mt-0.5 text-xs text-ink-muted">{note}</p>}
        </div>
        {actions}
      </div>
      <div className={cardBodyClass}>{children}</div>
    </section>
  );
}

/** Decorative bar: the same numbers are written out in the legend below it. */
function StatusBar({ byStatus }: { byStatus: Partial<Record<ReportStatus, number>> }) {
  const groups = (["tindakan", "proses", "selesai", "ditolak"] as const).map((group) => ({
    group,
    value: REPORT_STATUSES.filter((s) => STATUS_GROUP[s] === group).reduce((sum, s) => sum + (byStatus[s] ?? 0), 0),
  }));
  const total = groups.reduce((sum, g) => sum + g.value, 0);
  if (total === 0) return null;
  return (
    <div aria-hidden="true" className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full">
      {groups.map(({ group, value }) => value === 0 ? null : (
        <span
          key={group}
          title={`${value} laporan`}
          className={`${GROUP_FILL[group]} block h-full`}
          style={{ width: `${Math.round((value / total) * 1000) / 10}%` }}
        />
      ))}
    </div>
  );
}

/** Totals exactly as the server sends them; nothing is added up or derived here. */
export function StatsSections({ stats, categories, pending }: {
  stats: DashboardStats; categories: readonly Category[]; pending: readonly AdminReportSummary[];
}) {
  // Names come from the category list; only categories the server counted are shown.
  const known = categories
    .filter((c) => stats.byCategory[c.id] !== undefined)
    .map((c) => ({ key: c.id, label: c.name, value: stats.byCategory[c.id] }));
  const unknown = Object.entries(stats.byCategory)
    .filter(([id]) => !categories.some((c) => c.id === id))
    .map(([id, value]) => ({ key: id, label: "Kategori tidak dikenal", value }));
  const byCategory = [...known, ...unknown].sort((a, b) => b.value - a.value);
  const maxCategory = byCategory.reduce((max, row) => Math.max(max, row.value), 0);
  const categoryTotal = byCategory.reduce((sum, row) => sum + row.value, 0);

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          id="menunggu-tinjauan"
          label="Menunggu tinjauan"
          value={(stats.byStatus.DIAJUKAN ?? 0) + (stats.byStatus.DITINJAU ?? 0)}
          note={`Diajukan ${stats.byStatus.DIAJUKAN ?? 0} · Ditinjau ${stats.byStatus.DITINJAU ?? 0}`}
          href={`${ADMIN_PATHS.reports}?status=perlu-ditindak`}
          group="tindakan"
          icon="inbox"
        />
        <Kpi
          id="menunggu-penugasan"
          label="Menunggu penugasan"
          value={stats.byStatus.TERVERIFIKASI ?? 0}
          note="Terverifikasi, belum ditugaskan"
          href={`${ADMIN_PATHS.reports}?status=TERVERIFIKASI`}
          group="proses"
          icon="shield"
        />
        <Kpi
          id="dalam-penanganan"
          label="Dalam penanganan"
          value={(stats.byStatus.DITUGASKAN ?? 0) + (stats.byStatus.DITINDAKLANJUTI ?? 0)}
          note={`Ditugaskan ${stats.byStatus.DITUGASKAN ?? 0} · Ditindaklanjuti ${stats.byStatus.DITINDAKLANJUTI ?? 0}`}
          href={`${ADMIN_PATHS.reports}?status=DITUGASKAN`}
          group="proses"
          icon="wrench"
        />
        <Kpi
          id="selesai"
          label="Selesai"
          value={stats.byStatus.SELESAI ?? 0}
          note="Penanganan selesai"
          href={`${ADMIN_PATHS.reports}?status=SELESAI`}
          group="selesai"
          icon="check"
        />
      </div>

      <PendingSection rows={pending} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel id="status" title="Menurut status penanganan" note="Tahap penanganan, bukan putusan hukum.">
          <StatusBar byStatus={stats.byStatus} />
          <dl className="mt-4">
            {REPORT_STATUSES.map((status) => (
              <div key={status} className="flex items-center justify-between gap-3 border-b border-rule py-2 last:border-0">
                <dt className="flex min-w-0 items-center gap-2 text-sm text-ink-muted">
                  <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${GROUP_DOT[STATUS_GROUP[status]]}`} />
                  <Icon name={STATUS_ICON[status]} size={14} className="shrink-0" />
                  <span className="truncate">{REPORT_LABELS[status]}</span>
                </dt>
                <dd className="text-sm font-semibold tabular-nums text-ink">{stats.byStatus[status] ?? 0}</dd>
              </div>
            ))}
          </dl>
          <Link
            to={`${ADMIN_PATHS.reports}?status=DITOLAK`}
            className={`mt-4 inline-flex items-center gap-1.5 rounded-full border border-concrete px-2.5 py-1 text-xs font-medium text-ink hover:bg-road-white ${focusRing}`}
          >
            <Icon name="xCircle" size={13} />
            Ditolak: {stats.byStatus.DITOLAK ?? 0} laporan
          </Link>
        </Panel>

        <Panel id="kategori" title="Menurut kategori">
          {byCategory.length === 0 ? (
            <p className={`${hintClass} py-2`}>Tidak ada laporan untuk filter ini.</p>
          ) : (
            <ul>
              {byCategory.map((row) => {
                const share = categoryTotal > 0 ? Math.round((row.value / categoryTotal) * 100) : 0;
                return (
                  <li key={row.key} className="border-b border-rule py-2.5 last:border-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate text-sm text-ink">{row.label}</p>
                      <p className="shrink-0 text-sm tabular-nums text-ink">
                        <span className="font-semibold">{row.value}</span>
                        <span className="ml-1.5 text-xs text-ink-muted">{share}%</span>
                      </p>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-road-white">
                      <div
                        className="h-full rounded-full bg-marka"
                        style={{ width: `${maxCategory > 0 ? Math.round((row.value / maxCategory) * 100) : 0}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

/** The work that has waited longest. Oldest first, so it cannot be ignored. */
export function PendingSection({ rows }: { rows: readonly AdminReportSummary[] }) {
  return (
    <section aria-labelledby="dashboard-perlu-tindakan" className={surfaceClass}>
      <div className={cardHeaderClass}>
        <div className="min-w-0">
          <h2 id="dashboard-perlu-tindakan" className="flex items-center gap-2 text-base font-semibold text-ink">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-marka" />
            Perlu tindakan
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">Laporan diajukan yang paling lama menunggu.</p>
        </div>
        <Link to={ADMIN_PATHS.reports} className={`shrink-0 text-xs ${linkClass}`}>
          Buka antrean
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className={`${hintClass} p-5`}>Tidak ada laporan yang menunggu tinjauan.</p>
      ) : (
        <ul className="divide-y divide-rule">
          {rows.map((report) => (
            <li key={report.id}>
              <Link
                to={`${ADMIN_PATHS.reports}/${report.id}`}
                className={`flex flex-wrap items-baseline gap-x-3 gap-y-1 px-5 py-3 hover:bg-road-white/70 ${focusRing}`}
              >
                <span className="font-mono text-xs text-ink-muted">{report.publicCode}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-ink">{report.title}</span>
                <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                  <time dateTime={report.createdAt}>{formatDateTime(report.createdAt)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function RepeatLocationsSection({ rows, windowDays }: { rows: readonly RepeatLocation[]; windowDays: number }) {
  return (
    <section aria-labelledby="dashboard-lokasi-berulang" className={surfaceClass}>
      <div className={cardHeaderClass}>
        <div className="min-w-0">
          <h2 id="dashboard-lokasi-berulang" className="text-base font-semibold text-ink">
            Indikasi lokasi berulang
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Kejadian dalam {windowDays} hari terakhir, tanpa duplikat.
          </p>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className={`${hintClass} p-5`}>Tidak ada lokasi dengan laporan berulang pada rentang ini.</p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="min-w-full">
            <caption className="sr-only">Lokasi parkir dengan laporan dugaan berulang</caption>
            <thead>
              <tr>
                <th scope="col" className={thClass}>Lokasi parkir</th>
                <th scope="col" className={`${thClass} text-right`}>Jumlah dugaan</th>
                <th scope="col" className={thClass}>Kejadian terakhir</th>
                <th scope="col" className={`${thClass} text-right`}>
                  <span className="sr-only">Tautan</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {rows.map((row) => (
                <tr key={row.locationId} className="hover:bg-road-white/70">
                  <td className={tdClass}>
                    <span className="font-medium text-ink">{row.name ?? EMPTY_VALUE}</span>
                  </td>
                  <td className={`${tdClass} text-right font-semibold tabular-nums text-ink`}>{row.reportCount}</td>
                  <td className={`${tdClass} whitespace-nowrap tabular-nums`}>
                    <time dateTime={row.lastIncidentAt}>{formatDateTime(row.lastIncidentAt)}</time>
                  </td>
                  <td className={`${tdClass} text-right`}>
                    <Link
                      className={`text-xs ${linkClass}`}
                      to={`${ADMIN_PATHS.reports}?status=semua&locationId=${encodeURIComponent(row.locationId)}`}
                    >
                      Lihat semua laporan lokasi ini
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
