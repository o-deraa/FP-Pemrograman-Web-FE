import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { REPORT_LABELS } from "../../../../constants/domain";
import type { AdminReportDetail } from "../../../../types/api";
import { describeAdminError } from "../../api/errors";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { FlashMessage } from "../../components/FlashMessage";
import { ApiErrorState, GatewayMissingState, LoadingState, StatePanel } from "../../components/states";
import { buttonClass, focusRing, linkClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { ADMIN_PATHS } from "../../paths";
import { formatDateTime } from "../../utils/format";
import { AssignDialog } from "./AssignDialog";
import { EvidenceGallery } from "./EvidenceGallery";
import { PublicationDialog } from "./PublicationDialog";
import { PublicationSection } from "./PublicationSection";
import { StatusStepper } from "./StatusStepper";
import { ReportActionDialog, type DialogAction } from "./ReportActionDialog";
import { availableActions, NO_ACTION_TEXT, type ReportAction } from "./reportActions";
import { ResolveDialog } from "./ResolveDialog";
import {
  LOCATION_SOURCE_LABELS, REJECTION_REASON_LABELS, REPORT_DISCLAIMER, ReportStatusBadge,
} from "./reportText";
import { StatusTimeline } from "./StatusTimeline";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** State the queue passes to detail links, so "back" keeps its filters and page. */
export interface QueueLinkState {
  queueSearch?: string;
}

function useQueuePath(): string {
  const state = useLocation().state as QueueLinkState | null;
  const search = state?.queueSearch;
  return typeof search === "string" && search.startsWith("?") ? `${ADMIN_PATHS.reports}${search}` : ADMIN_PATHS.reports;
}

function BackLink() {
  return <Link to={useQueuePath()} className={linkClass}><span aria-hidden="true">←</span> Kembali ke antrean</Link>;
}


/** Five sections of the detail page (spec 4.3.1). The active one lives in `?tab=`. */
type DetailTab = "ringkasan" | "bukti" | "publikasi" | "penugasan" | "riwayat";
const TABS: readonly { id: DetailTab; label: string }[] = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "bukti", label: "Bukti" },
  { id: "publikasi", label: "Publikasi" },
  { id: "penugasan", label: "Penugasan" },
  { id: "riwayat", label: "Riwayat" },
];

function parseTab(value: string | null): DetailTab {
  return TABS.find((tab) => tab.id === value)?.id ?? "ringkasan";
}

/** Tabs with the ARIA pattern: one tab stop, arrow keys move between sections. */
function TabBar({ active, evidenceCount, onSelect }: {
  active: DetailTab;
  evidenceCount: number;
  onSelect: (tab: DetailTab) => void;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
    refs.current[next]?.focus();
    onSelect(TABS[next].id);
  };
  return (
    <div role="tablist" aria-label="Bagian laporan" className="mb-6 flex gap-1 overflow-x-auto border-b border-kapur-200">
      {TABS.map((tab, index) => (
        <button
          key={tab.id}
          ref={(element) => { refs.current[index] = element; }}
          type="button"
          role="tab"
          id={`tab-${tab.id}`}
          aria-selected={active === tab.id}
          aria-controls={`panel-${tab.id}`}
          tabIndex={active === tab.id ? 0 : -1}
          onClick={() => onSelect(tab.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
          className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors motion-reduce:transition-none ${focusRing} ${
            active === tab.id ? "border-laut-600 text-laut-700" : "border-transparent text-kapur-700 hover:bg-kapur-100"}`}
        >
          {tab.label}
          {tab.id === "bukti" && evidenceCount > 0 ? ` (${evidenceCount})` : ""}
        </button>
      ))}
    </div>
  );
}

export function ReportDetailPage() {
  const gateway = useAdminGateway();
  const { id = "" } = useParams();
  if (!gateway || !UUID.test(id)) {
    return (
      <>
        <AdminPageHeader title="Detail laporan" description={REPORT_DISCLAIMER} />
        {!gateway ? <GatewayMissingState /> : (
          <StatePanel title="ID laporan tidak valid" icon="search" actions={<BackLink />}>
            Alamat ini tidak memuat ID laporan yang benar. Buka laporan dari antrean.
          </StatePanel>
        )}
      </>
    );
  }
  // Remount per report, so nothing from the previous report stays on screen.
  return <DetailContent key={id} gateway={gateway} id={id} />;
}

function DetailContent({ gateway, id }: { gateway: AdminGateway; id: string }) {
  const detail = useAsyncData(useCallback((signal: AbortSignal) => gateway.reports.get(id, { signal }), [gateway, id]));
  const logs = useAsyncData(useCallback((signal: AbortSignal) => gateway.reports.logs(id, { signal }), [gateway, id]));
  const [action, setAction] = useState<ReportAction | null>(null);
  const [publicationOpen, setPublicationOpen] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [staleMessage, setStaleMessage] = useState<string | null>(null);
  // Server message of a publication 409, shown exactly as sent.
  const [publicationConflict, setPublicationConflict] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const tab = parseTab(params.get("tab"));
  const selectTab = useCallback((next: DetailTab) => {
    setParams((current) => {
      const copy = new URLSearchParams(current);
      copy.set("tab", next);
      return copy;
    }, { replace: true });
  }, [setParams]);
  const { reload: reloadDetail } = detail;
  const { reload: reloadLogs } = logs;
  const refresh = useCallback(() => {
    reloadDetail();
    reloadLogs();
  }, [reloadDetail, reloadLogs]);

  if (detail.status === "loading" || detail.status === "idle") {
    return (
      <>
        <AdminPageHeader title="Detail laporan" description={REPORT_DISCLAIMER} />
        <LoadingState label="Memuat detail laporan…" />
      </>
    );
  }
  if (detail.status === "error" || !detail.data) {
    const notFound = describeAdminError(detail.error).kind === "not-found";
    return (
      <>
        <AdminPageHeader title="Detail laporan" description={REPORT_DISCLAIMER} />
        {notFound ? (
          <StatePanel title="Laporan tidak ditemukan" icon="search" actions={<BackLink />}>
            Laporan ini tidak ada atau sudah diarsipkan oleh pelapor.
          </StatePanel>
        ) : <ApiErrorState error={detail.error} onRetry={detail.reload} />}
      </>
    );
  }

  const report = detail.data.data;
  return (
    <>
      <div className="mb-3"><BackLink /></div>
      <AdminPageHeader title={report.title} description={`${report.publicCode} · Dugaan pelanggaran. ${REPORT_DISCLAIMER}`} />
      {detail.refreshing && <p role="status" className="mb-3 text-sm text-kapur-500">Memperbarui laporan…</p>}
      <FlashMessage message={flash} onDismiss={() => setFlash(null)} />
      {staleMessage && (
        <div role="alert" className="mb-4 rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-3 text-sm text-st-ditinjau-fg">
          <p className="font-semibold">Status laporan sudah berubah (409)</p>
          <p className="mt-1">{staleMessage}</p>
          <p className="mt-1">Data laporan sudah dimuat ulang. Periksa status terbaru sebelum mengambil tindakan.</p>
        </div>
      )}
      {publicationConflict && (
        <div role="alert" className="mb-4 rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-3 text-sm wrap-anywhere text-st-ditinjau-fg">
          {publicationConflict}
        </div>
      )}
      <ActionsSection
        report={report}
        disabled={detail.refreshing}
        onAction={(next) => {
          setFlash(null);
          setStaleMessage(null);
          setPublicationConflict(null);
          setAction(next);
        }}
      />
      <TabBar active={tab} evidenceCount={report.evidence?.length ?? 0} onSelect={selectTab} />

      {tab === "ringkasan" && (
        <div role="tabpanel" id="panel-ringkasan" aria-labelledby="tab-ringkasan" className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <SummarySection gateway={gateway} report={report} />
            {report.status === "DITOLAK" && <RejectionSection report={report} />}
            <Section id="uraian" title="Uraian pelapor">
              <p className="whitespace-pre-wrap wrap-anywhere text-sm text-kapur-900">{report.description}</p>
              <p className="mt-2 text-xs text-kapur-500">Uraian asli ini privat dan tidak ditampilkan ke publik.</p>
            </Section>
          </div>
          <div className="space-y-6">
            <LocationSection gateway={gateway} report={report} />
          </div>
        </div>
      )}

      {tab === "bukti" && (
        <div role="tabpanel" id="panel-bukti" aria-labelledby="tab-bukti">
          <Section id="bukti" title="Bukti foto">
            <EvidenceGallery evidence={report.evidence ?? []} onReload={detail.reload} reloading={detail.refreshing} />
          </Section>
        </div>
      )}

      {tab === "publikasi" && (
        <div role="tabpanel" id="panel-publikasi" aria-labelledby="tab-publikasi">
          <PublicationSection
            report={report}
            disabled={detail.refreshing}
            onEdit={() => {
              setFlash(null);
              setStaleMessage(null);
              setPublicationConflict(null);
              setPublicationOpen(true);
            }}
          />
        </div>
      )}

      {tab === "penugasan" && (
        <div role="tabpanel" id="panel-penugasan" aria-labelledby="tab-penugasan" className="space-y-4">
          <StatusStepper status={report.status} logs={logs.data?.data} />
          <Section id="penugasan" title="Penugasan dan tindak lanjut">
            <p className="text-sm text-kapur-700">
              Status saat ini: {REPORT_LABELS[report.status]}. Tombol tindakan yang sah untuk status ini ada di
              bar tindakan di atas tab, supaya konteksnya tetap terlihat di semua bagian.
            </p>
          </Section>
        </div>
      )}

      {tab === "riwayat" && (
        <div role="tabpanel" id="panel-riwayat" aria-labelledby="tab-riwayat">
          <Section id="riwayat" title="Riwayat status">
            {logs.status === "loading" && <LoadingState label="Memuat riwayat status…" headingLevel={3} />}
            {logs.status === "error" && <ApiErrorState error={logs.error} onRetry={logs.reload} headingLevel={3} />}
            {logs.status === "success" && logs.data && <StatusTimeline logs={logs.data.data} reporterId={report.reporterId} />}
          </Section>
        </div>
      )}

      <PublicationDialog
        open={publicationOpen}
        report={report}
        gateway={gateway}
        onClose={() => setPublicationOpen(false)}
        onDone={(message) => {
          setPublicationOpen(false);
          setFlash(message);
          refresh();
        }}
        onConflict={(message) => {
          setPublicationOpen(false);
          setPublicationConflict(message);
          refresh();
        }}
      />
      <AssignDialog
        open={action === "assign"}
        report={report}
        gateway={gateway}
        onClose={() => setAction(null)}
        onDone={(message) => {
          setAction(null);
          setFlash(message);
          refresh();
        }}
        onStale={(message) => {
          setAction(null);
          setStaleMessage(message);
          refresh();
        }}
      />
      <ResolveDialog
        open={action === "resolve"}
        report={report}
        gateway={gateway}
        onClose={() => setAction(null)}
        onDone={(message) => {
          setAction(null);
          setFlash(message);
          refresh();
        }}
        onStale={(message) => {
          setAction(null);
          setStaleMessage(message);
          refresh();
        }}
      />
      <ReportActionDialog
        action={isDialogAction(action) ? action : null}
        report={report}
        gateway={gateway}
        onClose={() => setAction(null)}
        onDone={(message) => {
          setAction(null);
          setFlash(message);
          refresh();
        }}
        onStale={(message) => {
          setAction(null);
          setStaleMessage(message);
          refresh();
        }}
      />
    </>
  );
}

/** Actions handled by ReportActionDialog; the others have their own dialog. */
const isDialogAction = (action: ReportAction | null): action is DialogAction =>
  action === "review" || action === "accept" || action === "reject" || action === "reject-duplicate" || action === "start";

function ActionsSection({ report, disabled, onAction }: {
  report: AdminReportDetail; disabled: boolean; onAction: (action: ReportAction) => void;
}) {
  const actions = availableActions(report.status);
  return (
    <Section id="tindakan" title="Tindakan">
      {actions.length === 0 ? <p className="text-sm text-kapur-700">{NO_ACTION_TEXT[report.status]}</p> : (
        <>
          <div className="flex flex-wrap gap-2">
            {actions.includes("assign") && (
              <button type="button" className={buttonClass.primary} disabled={disabled} onClick={() => onAction("assign")}>Tugaskan tim</button>
            )}
            {actions.includes("start") && (
              <button type="button" className={buttonClass.primary} disabled={disabled} onClick={() => onAction("start")}>Mulai tindak lanjut</button>
            )}
            {actions.includes("resolve") && (
              <button type="button" className={buttonClass.primary} disabled={disabled} onClick={() => onAction("resolve")}>Selesaikan</button>
            )}
            {actions.includes("review") && (
              <button type="button" className={buttonClass.primary} disabled={disabled} onClick={() => onAction("review")}>Mulai tinjau</button>
            )}
            {actions.includes("accept") && (
              <button type="button" className={buttonClass.primary} disabled={disabled} onClick={() => onAction("accept")}>Verifikasi</button>
            )}
            {actions.includes("reject") && (
              <button type="button" className={buttonClass.danger} disabled={disabled} onClick={() => onAction("reject")}>Tolak</button>
            )}
            {actions.includes("reject-duplicate") && (
              <button type="button" className={buttonClass.secondary} disabled={disabled} onClick={() => onAction("reject-duplicate")}>Tolak sebagai duplikat</button>
            )}
          </div>
          <p className="mt-2 text-xs text-kapur-500">
            Hanya tindakan yang sah untuk status {REPORT_LABELS[report.status]} yang ditampilkan. Server tetap memeriksa setiap perubahan status.
          </p>
        </>
      )}
    </Section>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const headingId = `laporan-${id}`;
  return (
    <section aria-labelledby={headingId} className="rounded-card border border-kapur-200 bg-kapur-0 p-4 sm:p-5">
      <h2 id={headingId} className="mb-3 text-base font-semibold text-kapur-900">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-kapur-500">{label}</dt>
      <dd className="mt-0.5 wrap-anywhere text-sm text-kapur-900">{children}</dd>
    </div>
  );
}

function SummarySection({ gateway, report }: { gateway: AdminGateway; report: AdminReportDetail }) {
  const categories = useAsyncData(useCallback((signal: AbortSignal) => gateway.categories.list({ signal }), [gateway]));
  const category = categories.data?.data.find((c) => c.id === report.categoryId);
  return (
    <Section id="ringkasan" title="Ringkasan">
      <dl className="grid gap-4 sm:grid-cols-2">
        <Field label="Kode laporan">{report.publicCode}</Field>
        <Field label="Status penanganan"><ReportStatusBadge status={report.status} /></Field>
        <Field label="Kategori">
          {category ? category.name
            : categories.status === "loading" ? "Memuat…"
              : categories.status === "error" ? "Nama kategori gagal dimuat" : "Kategori tidak dikenal"}
        </Field>
        <Field label="Label publik">Dugaan pelanggaran</Field>
        <Field label="Waktu kejadian"><time dateTime={report.occurredAt}>{formatDateTime(report.occurredAt)}</time></Field>
        <Field label="Diterima"><time dateTime={report.createdAt}>{formatDateTime(report.createdAt)}</time></Field>
        <Field label="Juru parkir yang disebut">
          {report.attendantId
            ? <Link className={linkClass} to={ADMIN_PATHS.attendantDetail(report.attendantId)}>Lihat data juru parkir</Link>
            : "Tidak disebutkan pelapor"}
        </Field>
        {report.recurrenceOfReportId && (
          <Field label="Indikasi berulang">
            <Link className={linkClass} to={ADMIN_PATHS.reportDetail(report.recurrenceOfReportId)}>Buka laporan sebelumnya</Link>
          </Field>
        )}
      </dl>
    </Section>
  );
}

function RejectionSection({ report }: { report: AdminReportDetail }) {
  return (
    <Section id="penolakan" title="Penolakan">
      <dl className="grid gap-4 sm:grid-cols-2">
        <Field label="Alasan">{report.rejectionReason ? REJECTION_REASON_LABELS[report.rejectionReason] : "Tidak tercatat"}</Field>
        <Field label="Catatan penolakan">{report.rejectionNote ?? "Tidak ada"}</Field>
        {report.rejectionReason === "DUPLIKAT" && (
          <Field label="Laporan kanonis">
            {report.duplicateOfReportId
              ? <Link className={linkClass} to={ADMIN_PATHS.reportDetail(report.duplicateOfReportId)}>Buka laporan kanonis</Link>
              : "Tidak tercatat"}
          </Field>
        )}
      </dl>
      <p className="mt-3 text-xs text-kapur-500">
        Ditolak berarti laporan tidak diproses lebih lanjut, bukan bahwa juru parkir dinyatakan bersalah atau tidak.
      </p>
    </Section>
  );
}

function LocationSection({ gateway, report }: { gateway: AdminGateway; report: AdminReportDetail }) {
  const locationId = report.parkingLocationId ?? null;
  // No request when the reporter picked no parking location.
  const location = useAsyncData(useMemo(
    () => (locationId ? (signal: AbortSignal) => gateway.locations.get(locationId, { signal }) : null),
    [gateway, locationId],
  ));
  return (
    <Section id="lokasi" title="Lokasi kejadian">
      <dl className="grid gap-4">
        <Field label="Lokasi parkir">
          {!locationId ? "Tidak dipilih pelapor"
            : location.status === "success" && location.data
              ? `${location.data.data.name} (${location.data.data.code})`
              : location.status === "error" ? "Data lokasi gagal dimuat" : "Memuat…"}
        </Field>
        <Field label="Koordinat kejadian (privat)">
          <span className="tabular-nums">{report.latitude}, {report.longitude}</span>
        </Field>
        <Field label="Sumber koordinat">{LOCATION_SOURCE_LABELS[report.locationSource]}</Field>
        <Field label="Konfirmasi pelapor">{report.locationConfirmed ? "Titik sudah dikonfirmasi pelapor" : "Belum dikonfirmasi"}</Field>
        <Field label="Catatan lokasi">{report.locationNote ?? "Tidak ada"}</Field>
      </dl>
      <p className="mt-3 text-xs text-kapur-500">Koordinat ini privat. Publik hanya melihat titik bila publikasinya disetujui.</p>
    </Section>
  );
}
