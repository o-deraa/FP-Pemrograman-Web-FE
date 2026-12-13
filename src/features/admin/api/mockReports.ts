import { ApiRequestError } from "../../../api/client";
import { REJECTION_REASONS, REPORT_STATUSES, type LocationSource, type RejectionReason, type ReportStatus } from "../../../constants/domain";
import type {
  AdminReportDetail, AdminReportSummary, ApiData, ApiList, AssignRequest, DashboardStats, Id, PrivateStatusLog, PublicationRequest,
  PublicReportSummary, RepeatLocation, ReportEvidence, ResolveReportFields, Team,
} from "../../../types/api";
import type { DashboardGateway, MapGateway, ReportsGateway, RequestOptions } from "./gateway";
import type {
  AdminMapQuery, AdminReportMarker, DashboardStatsQuery, ListAdminReportsQuery, RepeatLocationsQuery, ReportDecisionBody, ReviewReportBody, StartReportBody,
} from "./types";

/**
 * In-memory reports for the dev preview. All data is fictional (SIMULASI), and the
 * coordinates are generated from the report number, not taken from real places. The rules
 * follow the backend (`src/modules/reports` in the BE repo, read only): list filters
 * and order, the DIAJUKAN → DITINJAU → TERVERIFIKASI/DITOLAK transitions, canonical
 * report checks, duplicate candidates, publication settings, team assignment with
 * capacity, resolution with one evidence photo, and the admin map markers. Body validation is stricter where the
 * admin UI must never send something (publication fields on TERIMA, empty text).
 */

export type MockRespond = <T>(
  kind: "read" | "write", options: RequestOptions | undefined, produce: (empty: boolean) => T,
) => Promise<T>;

export interface MockReportSeedRefs {
  /** Category ids; the last one is used for a report that has no candidates. */
  categoryIds: readonly Id[];
  locationIds: readonly Id[];
  /** Used for the names in the repeat-location list. */
  locations: readonly { id: Id; name: string }[];
  /** The team list of the mock, updated by assign and resolve. */
  teams: Team[];
}

/** Upload limits of the contract (`evidenceFile`). */
const MAX_IMAGE_BYTES = 10_485_760;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** The admin id used by the dev preview session, so logs show "Admin" for its actions. */
export const MOCK_ADMIN_ID = "00000000-0000-4000-8000-000000000001";
const MOCK_ATTENDANT_ID = "00000000-0000-4000-8000-800000000001";
const REPORTER_IDS = ["00000000-0000-4000-8000-000000000002", "00000000-0000-4000-8000-000000000003"];

const ELIGIBLE_CANONICAL: readonly ReportStatus[] = ["TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI", "SELESAI"];
/** Statuses whose publication settings may be changed. */
const PUBLISHABLE: readonly ReportStatus[] = ["TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI", "SELESAI"];
/** Order in which a report reaches each status; used to build seed logs. */
const PATH: readonly ReportStatus[] = ["DIAJUKAN", "DITINJAU", "TERVERIFIKASI", "DITUGASKAN", "DITINDAKLANJUTI", "SELESAI"];
const SOURCES: readonly LocationSource[] = ["CAMERA_GPS", "PHOTO_EXIF", "DEVICE_GPS", "MANUAL"];

interface StoredReport extends Omit<AdminReportDetail, "statusLogs"> {
  logs: PrivateStatusLog[];
}

/** A small labelled placeholder picture, so the gallery has something to show. */
function placeholderPhoto(label: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="100%" height="100%" fill="#e2e8f0"/>`
    + `<text x="50%" y="50%" font-family="sans-serif" font-size="18" text-anchor="middle" fill="#334155">${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const BROKEN_PHOTO = "data:image/png;base64,AAAA";

const pad = (n: number, width: number) => String(n).padStart(width, "0");
const iso = (ms: number) => new Date(ms).toISOString();

/** [status, title, rejection] per seed report; index + 1 is the report number. */
const SEED: readonly [ReportStatus, string, RejectionReason?][] = [
  ["DIAJUKAN", "Tarif parkir motor diminta dua kali lipat"],
  ["DIAJUKAN", "Juru parkir tidak memberikan karcis"],
  ["DITINJAU", "Pungutan ganda di pintu keluar"],
  ["TERVERIFIKASI", "Tarif parkir mobil melebihi ketentuan"],
  ["DIAJUKAN", "Parkir memakan bahu jalan"],
  ["DITINJAU", "Juru parkir tanpa atribut resmi"],
  ["SELESAI", "Karcis tidak diberikan saat akhir pekan"],
  ["DIAJUKAN", "Pengguna parkir merasa diintimidasi"],
  ["DITOLAK", "Laporan yang sama dengan nomor 4", "DUPLIKAT"],
  ["DITUGASKAN", "Akses ambulans terhalang kendaraan"],
  ["DITINJAU", "Tarif berbeda dengan papan informasi"],
  ["DIAJUKAN", "Kendaraan dibiarkan tanpa pengawasan"],
  ["TERVERIFIKASI", "Juru parkir meminta uang tambahan"],
  ["DITOLAK", "Foto buram tanpa keterangan", "BUKTI_TIDAK_MEMADAI"],
  ["DITINDAKLANJUTI", "Parkir di zona larangan"],
  ["DIAJUKAN", "Karcis bekas dipakai ulang"],
  ["DITINJAU", "Jam operasional melewati ketentuan"],
  ["TERVERIFIKASI", "Pungutan tanpa karcis di pasar"],
  ["DIAJUKAN", "Tarif malam hari tidak wajar"],
  ["SELESAI", "Juru parkir menolak memberi kembalian"],
  ["DITINJAU", "Pungutan di area parkir gratis"],
  ["DITUGASKAN", "Parkir ganda menutup jalan masuk"],
  ["DIAJUKAN", "Tidak ada papan tarif"],
  ["TERVERIFIKASI", "Tarif motor berbeda tiap hari"],
  ["DITOLAK", "Keluhan antrean kasir toko", "DI_LUAR_CAKUPAN"],
  ["DITINJAU", "Laporan dengan kategori lama (tanpa kandidat)"],
  ["DITUGASKAN", "Juru parkir memaksa parkir di trotoar"],
  ["SELESAI", "Karcis palsu"],
  ["DIAJUKAN", "Pungutan di depan sekolah"],
  ["TERVERIFIKASI", "Pungutan berulang di lokasi yang sama"],
];

function seedReports(refs: MockReportSeedRefs): StoredReport[] {
  const start = Date.UTC(2026, 10, 1, 1, 0, 0);
  const lastCategory = refs.categoryIds[refs.categoryIds.length - 1];
  const reports = SEED.map(([status, title, rejection], i): StoredReport => {
    const n = i + 1;
    const id = `00000000-0000-4000-8000-4000000000${pad(n, 2)}`;
    const createdMs = start + n * 7 * 3_600_000;
    const noCandidates = n === 26;
    const reporterId = REPORTER_IDS[n % 2];
    // Odd reports share categories and even ones share locations, so candidates exist.
    const categoryId = noCandidates ? lastCategory : refs.categoryIds[(n % 4)];
    const parkingLocationId = noCandidates || n % 3 === 0 ? null : refs.locationIds[n % 5];
    const reached = status === "DITOLAK" ? ["DIAJUKAN", "DITINJAU", "DITOLAK"] as ReportStatus[]
      : PATH.slice(0, PATH.indexOf(status) + 1);
    const logs = reached.map((to, step): PrivateStatusLog => ({
      view: "PRIVATE",
      id: `00000000-0000-4000-8000-5${pad(n, 3)}${pad(step, 8)}`,
      actorId: step === 0 ? reporterId : MOCK_ADMIN_ID,
      fromStatus: step === 0 ? null : reached[step - 1],
      toStatus: to,
      note: step === 0 ? null
        : to === "DITOLAK" ? `Ditolak: ${rejection}`
          : to === "TERVERIFIKASI" ? "Laporan terverifikasi oleh admin."
            : `Catatan internal simulasi (${to.toLowerCase()}).`,
      createdAt: iso(createdMs + step * 5_400_000),
    }));
    const evidenceCount = (n % 3) + 1;
    const evidence: ReportEvidence[] = Array.from({ length: evidenceCount }, (_, k) => ({
      id: `00000000-0000-4000-8000-6${pad(n, 3)}${pad(k + 1, 8)}`,
      kind: "LAPORAN",
      createdAt: iso(createdMs),
      // Report 2 has no signed URL, as when the viewer may not see the file. The first
      // photo of report 3 is unreadable, as when a signed URL has expired.
      ...(n === 2 ? {} : { url: n === 3 && k === 0 ? BROKEN_PHOTO : placeholderPhoto(`FOTO SIMULASI ${n}.${k + 1}`) }),
    }));
    // Report 10 starts published (point and text), so withdrawing can be tried.
    const published = n === 10;
    return {
      view: "ADMIN",
      id,
      publicCode: `JP-SIM-${pad(n, 4)}`,
      title,
      categoryId,
      status,
      occurredAt: iso(createdMs - 3 * 3_600_000),
      createdAt: iso(createdMs),
      publicationLabel: "DUGAAN_PELANGGARAN",
      rejectionReason: rejection ?? null,
      duplicateOfReportId: rejection === "DUPLIKAT" ? "00000000-0000-4000-8000-400000000004" : null,
      description: `Uraian simulasi laporan nomor ${n}: ${title.toLowerCase()}. Data ini fiktif untuk pengujian antarmuka admin.`,
      reporterId,
      parkingLocationId,
      // A few reports name a (fictional) attendant; one points back to an earlier report.
      attendantId: n % 5 === 0 ? MOCK_ATTENDANT_ID : null,
      latitude: Number((-7.25 - n * 0.0011).toFixed(7)),
      longitude: Number((112.74 + n * 0.0013).toFixed(7)),
      locationSource: SOURCES[n % SOURCES.length],
      locationConfirmed: true,
      locationNote: n % 4 === 0 ? `Dekat pintu masuk (catatan rekaan ${n})` : null,
      rejectionNote: rejection === "BUKTI_TIDAK_MEMADAI" ? "Foto tidak menunjukkan kejadian." : null,
      recurrenceOfReportId: n === 30 ? "00000000-0000-4000-8000-400000000004" : null,
      evidence,
      publishLocation: published,
      publicLocationApprovedAt: published ? iso(createdMs + 86_400_000) : null,
      publicDescription: n === 4 ? "Tarif mobil di lokasi ini dilaporkan melebihi ketentuan (teks publik rekaan)."
        : published ? "Akses darurat di lokasi ini dilaporkan terhalang kendaraan (teks publik rekaan)." : null,
      logs,
    };
  });
  return reports;
}

const badQuery = (message: string) => new ApiRequestError(400, "VALIDATION_ERROR", message);
const badBody = (message: string) => new ApiRequestError(422, "VALIDATION_ERROR", message);
const notFound = () => new ApiRequestError(404, "NOT_FOUND", "Laporan tidak ditemukan.");
const invalidTransition = (message: string) => new ApiRequestError(409, "INVALID_STATUS_TRANSITION", message);
const invalidCanonical = (message: string) => new ApiRequestError(409, "INVALID_CANONICAL_REPORT", message);

function assertQueryKeys(query: object, allowed: readonly string[]) {
  const unknown = Object.keys(query).filter((k) => !allowed.includes(k));
  if (unknown.length > 0) throw badQuery(`Parameter tidak dikenal: ${unknown.join(", ")}.`);
}

function assertKeys(body: unknown, allowed: readonly string[]): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw badBody("Body harus berupa objek JSON.");
  const unknown = Object.keys(body).filter((k) => !allowed.includes(k));
  if (unknown.length > 0) throw badBody(`Field tidak dikenal: ${unknown.join(", ")}.`);
  return body as Record<string, unknown>;
}

/** Stricter than the backend: also rejects "" and whitespace, which the UI never sends. */
function optionalNote(value: unknown, label: string, max: number): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim() === "" || value !== value.trim() || [...value].length > max) {
    throw badBody(`${label} harus teks 1 hingga ${max} karakter tanpa spasi di awal atau akhir.`);
  }
  return value;
}

/** Stricter than the backend: the text must already be trimmed. Length as the backend counts it. */
function requiredText(value: unknown, label: string, max: number): string {
  if (typeof value !== "string" || value === "" || value !== value.trim() || value.length > max) {
    throw badBody(`${label} harus teks 1 hingga ${max} karakter tanpa spasi di awal atau akhir.`);
  }
  return value;
}

function toSummary(report: StoredReport): PublicReportSummary {
  const showLocation = report.publishLocation && !["DIAJUKAN", "DITINJAU", "DITOLAK"].includes(report.status);
  return {
    view: "PUBLIC",
    id: report.id,
    publicCode: report.publicCode,
    title: report.title,
    categoryId: report.categoryId,
    status: report.status,
    occurredAt: report.occurredAt,
    createdAt: report.createdAt,
    publicationLabel: report.publicationLabel,
    rejectionReason: report.rejectionReason ?? null,
    duplicateOfReportId: report.duplicateOfReportId ?? null,
    ...(showLocation ? { location: { latitude: report.latitude, longitude: report.longitude } } : {}),
  };
}

/** The ADMIN list row: public fields plus the three admin-only ones. */
function toAdminSummary(report: StoredReport, teamId: Id | null): AdminReportSummary {
  return {
    view: "ADMIN",
    id: report.id,
    publicCode: report.publicCode,
    title: report.title,
    categoryId: report.categoryId,
    status: report.status,
    occurredAt: report.occurredAt,
    createdAt: report.createdAt,
    publicationLabel: report.publicationLabel,
    rejectionReason: report.rejectionReason ?? null,
    duplicateOfReportId: report.duplicateOfReportId ?? null,
    parkingLocationId: report.parkingLocationId ?? null,
    teamId,
    publishLocation: report.publishLocation,
  };
}

function toDetail(report: StoredReport): AdminReportDetail {
  const { logs, ...rest } = report;
  return {
    ...structuredClone(rest),
    statusLogs: structuredClone(logs),
  };
}

export function createMockReports(
  respond: MockRespond, refs: MockReportSeedRefs,
): { reports: ReportsGateway; dashboard: DashboardGateway; map: MapGateway } {
  const reports = seedReports(refs);
  let logCounter = 0;
  /** Teams assigned in this session, per report. Seeded reports have none recorded. */
  const assignments = new Map<Id, Id[]>();

  const find = (id: Id) => {
    const report = reports.find((r) => r.id === id);
    if (!report) throw notFound();
    return report;
  };

  function addLog(report: StoredReport, to: ReportStatus, note: string | null) {
    logCounter += 1;
    report.logs.push({
      view: "PRIVATE",
      id: `00000000-0000-4000-8000-7${pad(logCounter, 11)}`,
      actorId: MOCK_ADMIN_ID,
      fromStatus: report.status,
      toStatus: to,
      note,
      createdAt: new Date().toISOString(),
    });
    report.status = to;
  }

  function list(query: ListAdminReportsQuery, empty: boolean): ApiList<AdminReportSummary> {
    const unknown = Object.keys(query).filter((k) => !["search", "status", "categoryId", "locationId", "occurredFrom", "occurredTo", "page", "limit"].includes(k));
    if (unknown.length > 0) throw badQuery(`Parameter tidak dikenal: ${unknown.join(", ")}.`);
    const { page, limit } = query;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw badQuery("Parameter page atau limit tidak valid.");
    }
    const statuses = query.status ?? [];
    if (statuses.length > 7 || new Set(statuses).size !== statuses.length || statuses.some((s) => !REPORT_STATUSES.includes(s))) {
      throw badQuery("Parameter status tidak valid.");
    }
    const search = (query.search ?? "").trim().toLowerCase();
    const [from, to] = [query.occurredFrom, query.occurredTo].map((value) => {
      if (value === undefined) return undefined;
      const time = Date.parse(value);
      if (Number.isNaN(time)) throw badQuery("Parameter occurredFrom atau occurredTo bukan waktu ISO 8601.");
      return time;
    });
    if (from !== undefined && to !== undefined && from > to) throw badQuery("occurredFrom tidak boleh sesudah occurredTo.");
    const matches = empty ? [] : reports
      .filter((r) => statuses.length === 0 || statuses.includes(r.status))
      .filter((r) => !query.categoryId || r.categoryId === query.categoryId)
      .filter((r) => !query.locationId || r.parkingLocationId === query.locationId)
      // Both bounds are inclusive, as in the backend.
      .filter((r) => from === undefined || Date.parse(r.occurredAt) >= from)
      .filter((r) => to === undefined || Date.parse(r.occurredAt) <= to)
      .filter((r) => !search || [r.title, r.publicCode, r.publicDescription ?? ""].some((t) => t.toLowerCase().includes(search)))
      // Same order as the backend default: createdAt desc, then id asc.
      .sort((a, b) => (a.createdAt === b.createdAt ? (a.id < b.id ? -1 : 1) : a.createdAt < b.createdAt ? 1 : -1));
    const offset = (page - 1) * limit;
    return {
      data: matches.slice(offset, offset + limit).map((report) => toAdminSummary(report, markerTeam(report))),
      meta: { pagination: { page, limit, total: matches.length, totalPages: Math.ceil(matches.length / limit) } },
    };
  }

  function review(id: Id, raw: ReviewReportBody | undefined): ApiData<AdminReportDetail> {
    const body = raw === undefined ? {} : assertKeys(raw, ["note"]);
    const note = optionalNote(body.note, "note", 1000);
    const report = find(id);
    if (report.status !== "DIAJUKAN") {
      throw invalidTransition("Hanya laporan berstatus DIAJUKAN yang dapat dipindahkan ke DITINJAU.");
    }
    addLog(report, "DITINJAU", note ?? null);
    return { data: toDetail(report) };
  }

  function decide(id: Id, raw: ReportDecisionBody): ApiData<AdminReportDetail> {
    // publishLocation/publicDescription are valid on TERIMA for the backend, but D3
    // never sends them; the mock rejects them so a regression shows up in the preview.
    const body = assertKeys(raw, ["decision", "rejectionReason", "rejectionNote", "duplicateOfReportId"]);
    if (body.decision !== "TERIMA" && body.decision !== "TOLAK") throw badBody('decision wajib bernilai "TERIMA" atau "TOLAK".');
    const report = find(id);

    if (body.decision === "TERIMA") {
      if ("rejectionReason" in body || "rejectionNote" in body || "duplicateOfReportId" in body) {
        throw badBody("Keputusan TERIMA tidak boleh menyertakan field penolakan.");
      }
      if (report.status !== "DITINJAU") throw invalidTransition("Keputusan hanya dapat diambil pada laporan berstatus DITINJAU.");
      addLog(report, "TERVERIFIKASI", "Laporan terverifikasi oleh admin.");
      return { data: toDetail(report) };
    }

    const reason = body.rejectionReason as RejectionReason;
    if (!REJECTION_REASONS.includes(reason)) throw badBody("rejectionReason wajib diisi untuk keputusan TOLAK.");
    const rejectionNote = optionalNote(body.rejectionNote, "rejectionNote", 1000);
    let duplicateOf: Id | null = null;
    if (reason === "DUPLIKAT") {
      if (typeof body.duplicateOfReportId !== "string" || body.duplicateOfReportId === "") {
        throw badBody("Penolakan DUPLIKAT wajib menyertakan duplicateOfReportId.");
      }
      // Same order as the backend: the canonical report is checked before the status.
      if (body.duplicateOfReportId === id) {
        throw invalidCanonical("Laporan tidak boleh merujuk dirinya sendiri sebagai duplikat.");
      }
      const canonical = reports.find((r) => r.id === body.duplicateOfReportId);
      if (!canonical || !ELIGIBLE_CANONICAL.includes(canonical.status) || canonical.duplicateOfReportId) {
        throw invalidCanonical("Laporan rujukan kanonis tidak valid atau belum terverifikasi.");
      }
      duplicateOf = canonical.id;
    } else if ("duplicateOfReportId" in body) {
      throw badBody("duplicateOfReportId hanya diizinkan jika rejectionReason=DUPLIKAT.");
    }
    if (report.status !== "DITINJAU") throw invalidTransition("Keputusan hanya dapat diambil pada laporan berstatus DITINJAU.");
    report.rejectionReason = reason;
    report.rejectionNote = rejectionNote ?? null;
    report.duplicateOfReportId = duplicateOf;
    report.publishLocation = false;
    report.publicLocationApprovedAt = null;
    addLog(report, "DITOLAK", rejectionNote ?? `Ditolak: ${reason}`);
    return { data: toDetail(report) };
  }

  /** Same checks and order as the backend: body, report, status, then "nothing changed". */
  function updatePublication(id: Id, raw: PublicationRequest): ApiData<AdminReportDetail> {
    const body = assertKeys(raw, ["publishLocation", "publicDescription", "reason"]);
    requiredText(body.reason, "reason", 1000);
    const publish = body.publishLocation;
    const text = body.publicDescription;
    if (publish === undefined && text === undefined) {
      throw badBody("Minimal salah satu dari publishLocation atau publicDescription wajib diisi.");
    }
    if (publish !== undefined && typeof publish !== "boolean") throw badBody("publishLocation harus berupa boolean.");
    const nextText = text === undefined || text === null ? text : requiredText(text, "publicDescription", 4000);

    const report = find(id);
    if (!PUBLISHABLE.includes(report.status)) {
      throw invalidTransition("Publikasi hanya dapat diatur setelah laporan terverifikasi.");
    }
    const publishLocation = publish ?? report.publishLocation;
    const publicDescription = nextText === undefined ? report.publicDescription ?? null : nextText;
    if (publishLocation === report.publishLocation && publicDescription === (report.publicDescription ?? null)) {
      throw new ApiRequestError(409, "PUBLICATION_UNCHANGED", "Tidak ada perubahan pengaturan publikasi.");
    }
    report.publishLocation = publishLocation;
    // The approval time is kept while the point stays published, and cleared on withdrawal.
    report.publicLocationApprovedAt = publishLocation
      ? report.publicLocationApprovedAt ?? new Date().toISOString()
      : null;
    report.publicDescription = publicDescription;
    return { data: toDetail(report) };
  }

  function assign(id: Id, raw: AssignRequest): ApiData<AdminReportDetail> {
    const body = assertKeys(raw, ["teamIds", "note"]);
    const teamIds = body.teamIds;
    if (!Array.isArray(teamIds) || teamIds.length === 0) throw badBody("teamIds wajib berupa array berisi minimal 1 ID tim.");
    if (new Set(teamIds).size !== teamIds.length) throw badBody("teamIds tidak boleh memuat ID duplikat.");
    const note = requiredText(body.note, "note", 1000);
    // Same order as the backend: teams exist, report, status, then each team.
    const teams = [...(teamIds as Id[])].sort().map((teamId) => {
      const team = refs.teams.find((t) => t.id === teamId);
      if (!team) throw new ApiRequestError(404, "NOT_FOUND", "Salah satu tim yang dipilih tidak ditemukan.");
      return team;
    });
    const report = find(id);
    if (report.status === "DITUGASKAN") {
      throw new ApiRequestError(409, "ASSIGNMENT_CONFLICT", "Laporan sudah memiliki penugasan tim aktif.");
    }
    if (report.status !== "TERVERIFIKASI") {
      throw invalidTransition("Penugasan tim hanya dapat dilakukan pada laporan berstatus TERVERIFIKASI.");
    }
    for (const team of teams) {
      if (!team.isActive) throw new ApiRequestError(409, "CONFLICT", `Tim "${team.name}" tidak aktif.`);
      if ((team.activeAssignmentCount ?? 0) >= team.maxActiveAssignments) {
        throw new ApiRequestError(409, "TEAM_CAPACITY_EXCEEDED",
          `Tim "${team.name}" sudah mencapai batas kapasitas penugasan aktif.`);
      }
    }
    for (const team of teams) team.activeAssignmentCount = (team.activeAssignmentCount ?? 0) + 1;
    assignments.set(id, teams.map((t) => t.id));
    addLog(report, "DITUGASKAN", note);
    return { data: toDetail(report) };
  }

  function start(id: Id, raw: StartReportBody | undefined): ApiData<AdminReportDetail> {
    const body = raw === undefined ? {} : assertKeys(raw, ["note"]);
    const note = optionalNote(body.note, "note", 1000);
    const report = find(id);
    if (report.status !== "DITUGASKAN") throw invalidTransition("Tindak lanjut hanya dapat dimulai dari status DITUGASKAN.");
    addLog(report, "DITINDAKLANJUTI", note ?? null);
    return { data: toDetail(report) };
  }

  function resolve(id: Id, raw: ResolveReportFields): ApiData<AdminReportDetail> {
    const body = assertKeys(raw, ["summary", "evidenceFile"]);
    const file = body.evidenceFile;
    if (!(file instanceof Blob) || file.size === 0) {
      throw badBody("Wajib melampirkan tepat 1 foto bukti tindak lanjut (evidenceFile).");
    }
    if (file.size > MAX_IMAGE_BYTES) throw new ApiRequestError(413, "PAYLOAD_TOO_LARGE", "Berkas terlalu besar.");
    if (!IMAGE_TYPES.includes(file.type)) throw badBody("Format foto harus JPEG, PNG, atau WebP yang valid.");
    const summary = requiredText(body.summary, "summary", 4000);
    if (summary.length < 10) throw badBody("summary harus 10 hingga 4000 karakter setelah trim.");
    const report = find(id);
    if (report.status !== "DITINDAKLANJUTI") {
      throw invalidTransition("Penyelesaian hanya dapat dilakukan dari status DITINDAKLANJUTI.");
    }
    for (const teamId of assignments.get(id) ?? []) {
      const team = refs.teams.find((t) => t.id === teamId);
      if (team?.activeAssignmentCount) team.activeAssignmentCount -= 1;
    }
    assignments.delete(id);
    report.evidence = [...(report.evidence ?? []), {
      id: `00000000-0000-4000-8000-8${pad(logCounter + 1, 11)}`,
      kind: "TINDAK_LANJUT",
      createdAt: new Date().toISOString(),
      url: placeholderPhoto("BUKTI TINDAK LANJUT"),
    }];
    addLog(report, "SELESAI", summary);
    return { data: toDetail(report) };
  }

  function candidates(reportId: Id, empty: boolean): ApiData<PublicReportSummary[]> {
    const target = find(reportId);
    if (empty) return { data: [] };
    const rows = reports
      .filter((r) => r.id !== target.id && ELIGIBLE_CANONICAL.includes(r.status) && !r.duplicateOfReportId)
      .filter((r) => (target.parkingLocationId && r.parkingLocationId === target.parkingLocationId) || r.categoryId === target.categoryId)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 20);
    return { data: rows.map(toSummary) };
  }

  const isDuplicate = (r: StoredReport) => r.status === "DITOLAK" && r.rejectionReason === "DUPLIKAT";
  const countBy = <K extends string>(rows: readonly StoredReport[], key: (r: StoredReport) => K) =>
    rows.reduce<Record<string, number>>((acc, r) => ({ ...acc, [key(r)]: (acc[key(r)] ?? 0) + 1 }), {});

  /** Plays the part of the backend aggregation; the admin UI itself never counts. */
  function stats(query: DashboardStatsQuery, empty: boolean): ApiData<DashboardStats> {
    assertQueryKeys(query, ["categoryId", "locationId", "from", "to"]);
    const [from, to] = [query.from, query.to].map((value) => (value === undefined ? undefined : Date.parse(value)));
    if (Number.isNaN(from) || Number.isNaN(to)) throw badQuery("Parameter from atau to bukan waktu ISO 8601.");
    const rows = empty ? [] : reports
      .filter((r) => !query.categoryId || r.categoryId === query.categoryId)
      .filter((r) => !query.locationId || r.parkingLocationId === query.locationId)
      .filter((r) => from === undefined || Date.parse(r.createdAt) >= from)
      .filter((r) => to === undefined || Date.parse(r.createdAt) <= to);
    const perLocation = countBy(rows.filter((r) => r.parkingLocationId && !isDuplicate(r)), (r) => r.parkingLocationId!);
    return {
      data: {
        total: rows.length,
        byStatus: countBy(rows, (r) => r.status),
        byCategory: countBy(rows, (r) => r.categoryId),
        duplicateRejected: rows.filter(isDuplicate).length,
        repeatLocationCount: Object.values(perLocation).filter((n) => n >= 2).length,
      },
    };
  }

  function repeatLocations(query: RepeatLocationsQuery, empty: boolean): ApiData<RepeatLocation[]> {
    assertQueryKeys(query, ["windowDays", "locationId"]);
    const windowDays = query.windowDays ?? 90;
    if (!Number.isInteger(windowDays) || windowDays < 1 || windowDays > 365) {
      throw badQuery('Parameter "windowDays" harus bernilai antara 1 dan 365.');
    }
    const cutoff = Date.now() - windowDays * 86_400_000;
    const rows = empty ? [] : reports.filter((r) => r.parkingLocationId && !isDuplicate(r)
      && (!query.locationId || r.parkingLocationId === query.locationId) && Date.parse(r.occurredAt) >= cutoff);
    const counts = countBy(rows, (r) => r.parkingLocationId!);
    return {
      data: Object.entries(counts).filter(([, n]) => n >= 2).map(([locationId, reportCount]) => ({
        locationId,
        name: refs.locations.find((l) => l.id === locationId)?.name ?? locationId,
        reportCount,
        lastIncidentAt: rows.filter((r) => r.parkingLocationId === locationId).map((r) => r.occurredAt).reduce((a, b) => (a > b ? a : b)),
        isSuspectedRepeat: true,
      })),
    };
  }

  /** Team shown on the map: the one assigned in this session, else a fictional seed one. */
  function markerTeam(report: StoredReport): Id | null {
    if (report.status !== "DITUGASKAN" && report.status !== "DITINDAKLANJUTI") return null;
    return assignments.get(report.id)?.[0] ?? refs.teams[reports.indexOf(report) % 3]?.id ?? null;
  }

  function markers(query: AdminMapQuery, empty: boolean): ApiList<AdminReportMarker> {
    assertQueryKeys(query, ["status", "includeHistory", "categoryId", "locationId", "page", "limit"]);
    const { page, limit } = query;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 500) {
      throw badQuery("Parameter page atau limit tidak valid.");
    }
    if (query.status && (query.status.length === 0 || query.status.some((s) => !REPORT_STATUSES.includes(s)))) {
      throw badQuery("Parameter status tidak valid.");
    }
    if (query.status && !query.includeHistory && query.status.some((s) => s === "SELESAI" || s === "DITOLAK")) {
      throw badQuery('Status historis "SELESAI" atau "DITOLAK" memerlukan includeHistory=true.');
    }
    const statuses: readonly ReportStatus[] = query.status
      ?? (query.includeHistory ? REPORT_STATUSES : REPORT_STATUSES.filter((s) => s !== "SELESAI" && s !== "DITOLAK"));
    const matches = empty ? [] : reports
      .filter((r) => statuses.includes(r.status))
      .filter((r) => !query.categoryId || r.categoryId === query.categoryId)
      .filter((r) => !query.locationId || r.parkingLocationId === query.locationId)
      // Backend default: occurredAt desc, then id asc.
      .sort((a, b) => (a.occurredAt === b.occurredAt ? (a.id < b.id ? -1 : 1) : a.occurredAt < b.occurredAt ? 1 : -1));
    const offset = (page - 1) * limit;
    return {
      data: matches.slice(offset, offset + limit).map((r): AdminReportMarker => ({
        id: r.id,
        publicCode: r.publicCode,
        title: r.title,
        status: r.status,
        categoryId: r.categoryId,
        occurredAt: r.occurredAt,
        createdAt: r.createdAt,
        location: { latitude: r.latitude, longitude: r.longitude },
        publishLocation: r.publishLocation,
        locationApproved: r.publicLocationApprovedAt !== null,
        teamId: markerTeam(r),
        locationId: r.parkingLocationId ?? null,
      })),
      meta: { pagination: { page, limit, total: matches.length, totalPages: Math.ceil(matches.length / limit) } },
    };
  }

  const reportsGateway: ReportsGateway = {
    list: (query, opts) => respond("read", opts, (empty) => list(query, empty)),
    get: (id, opts) => respond("read", opts, () => ({ data: toDetail(find(id)) })),
    logs: (id, opts) => respond("read", opts, (empty) => ({ data: empty ? [] : structuredClone(find(id).logs) })),
    duplicateCandidates: (reportId, opts) => respond("read", opts, (empty) => candidates(reportId, empty)),
    review: (id, body, opts) => respond("write", opts, () => review(id, body)),
    decide: (id, body, opts) => respond("write", opts, () => decide(id, body)),
    updatePublication: (id, body, opts) => respond("write", opts, () => updatePublication(id, body)),
    assign: (id, body, opts) => respond("write", opts, () => assign(id, body)),
    start: (id, body, opts) => respond("write", opts, () => start(id, body)),
    resolve: (id, fields, opts) => respond("write", opts, () => resolve(id, fields)),
  };
  const dashboard: DashboardGateway = {
    stats: (query, opts) => respond("read", opts, (empty) => stats(query, empty)),
    repeatLocations: (query, opts) => respond("read", opts, (empty) => repeatLocations(query, empty)),
  };
  const map: MapGateway = {
    markers: (query, opts) => respond("read", opts, (empty) => markers(query, empty)),
  };
  return { reports: reportsGateway, dashboard, map };
}
