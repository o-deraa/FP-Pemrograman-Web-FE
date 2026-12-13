import type { LocationSource, ReportStatus, RejectionReason, VerificationResult, UserRole } from "../constants/domain";

/** Planned P2 DTO snapshot of backend/docs/openapi.yaml; runtime endpoints are not implemented yet. */
export type Id = string; // UUID string
export interface ApiData<T> { data: T }
export interface Pagination { page: number; limit: number; total: number; totalPages: number }
export interface ApiList<T> { data: T[]; meta: { pagination: Pagination } }
export interface ApiErrorEnvelope {
  error: { code: string; message: string; details?: Record<string, unknown>[] };
}
export interface User { id: Id; name: string; email: string; role: UserRole }
export interface CsrfResult { csrfToken: string }
export interface LoginResult { user: User; expiresAt: string }

export type LocationStatus = "RESMI_AKTIF" | "NONAKTIF" | "MENUNGGU_VERIFIKASI";
export type CardStatus = "AKTIF" | "DIBEKUKAN" | "DICABUT";
export type SourceType = "SIMULASI";
export interface ParkingLocation {
  id: Id; code: string; name: string; status: LocationStatus;
  latitude: number; longitude: number; addressNote?: string | null;
  sourceType: SourceType;
}
export interface AttendantLocationSummary {
  id: Id; name: string; status: LocationStatus;
}
export interface Attendant {
  id: Id; code: string; name: string; isActive: boolean;
  cardStatus: CardStatus | null;
  currentLocations: AttendantLocationSummary[];
  sourceType: SourceType;
  /** Nomor KTA penuh dari kartu terbaru; kontrak publik menyetujuinya tanpa masking. */
  ktaNumber?: string | null;
  validFrom?: string | null;
  validUntil?: string | null;
}
export interface AttendantCard {
  id: Id; cardNumber: string; status: CardStatus;
  validFrom: string; validUntil: string;
}
/** KTA pada respons publik: nomor selalu dimasking. */
export interface PublicAttendantCard {
  cardNumberMasked: string; status: CardStatus;
  validFrom: string; validUntil: string;
}
export interface AttendantPlacement {
  id: Id; attendantId: Id; locationId: Id; startAt: string; endAt?: string | null;
}
export interface Verification {
  attendantId: Id; locationId?: Id | null; result: VerificationResult;
  checkedAt: string; sourceType: SourceType; note?: string;
  card?: PublicAttendantCard | null; disclaimer?: string; placement?: AttendantPlacement | null;
}
export interface Category { id: Id; name: string; isActive: boolean; isPublic?: boolean }
export interface Team {
  id: Id; name: string; isActive: boolean; maxActiveAssignments: number;
  activeAssignmentCount?: number;
}
export interface PublicReportSummary {
  view: "PUBLIC"; publicationLabel: "DUGAAN_PELANGGARAN";
  id: Id; publicCode: string; title: string; categoryId: Id;
  status: ReportStatus; occurredAt: string; createdAt: string;
  rejectionReason?: RejectionReason | null;
  duplicateOfReportId?: Id | null;
  /** Precise incident point, present only after backend publication approval. */
  location?: { latitude: number; longitude: number };
  /** Nama lokasi parkir terdaftar; null ketika titik tidak tertaut ke lokasi resmi. */
  parkingLocationName?: string | null;
}
export interface OwnerReportSummary extends Omit<PublicReportSummary, "view"> {
  view: "OWNER";
}
/**
 * ADMIN list row: the public fields plus the three admin-only ones the queue shows.
 * `publishLocation` is the stored intent to publish the location, not confirmation that the
 * point is visible; visibility also needs an approval timestamp and a publishable status.
 */
export interface AdminReportSummary extends Omit<PublicReportSummary, "view"> {
  view: "ADMIN";
  parkingLocationId: Id | null;
  teamId: Id | null;
  publishLocation: boolean;
}
export interface PublicStatusLog {
  view: "PUBLIC";
  id: Id; fromStatus?: ReportStatus | null;
  toStatus: ReportStatus; createdAt: string;
}
export interface PublicReportDetail extends PublicReportSummary {
  /** Absent until an admin approves redacted public text. */
  publicDescription?: string;
}
export interface ReportEvidence {
  id: Id; kind: "LAPORAN" | "TINDAK_LANJUT";
  createdAt: string; url?: string;
}
export interface PrivateStatusLog extends Omit<PublicStatusLog, "view"> {
  view: "PRIVATE"; actorId: Id; note?: string | null;
}
export type StatusLog = PrivateStatusLog;
/** Full detail is returned only to the report owner or an admin. */
interface PrivateReportFields extends Omit<PublicReportSummary, "view"> {
  description: string; reporterId: Id; parkingLocationId?: Id | null;
  attendantId?: Id | null; latitude: number; longitude: number;
  locationSource: LocationSource; locationNote?: string | null;
  locationConfirmed: true; recurrenceOfReportId?: Id | null;
  rejectionNote?: string | null; evidence?: ReportEvidence[];
  statusLogs?: PrivateStatusLog[];
}
export interface OwnerReportDetail extends PrivateReportFields { view: "OWNER" }
export interface AdminReportDetail extends PrivateReportFields {
  view: "ADMIN"; publishLocation: boolean;
  publicLocationApprovedAt?: string | null; publicDescription?: string | null;
}
export type ReportDetail = OwnerReportDetail | AdminReportDetail;
export type ReportResponseDetail = PublicReportDetail | ReportDetail;
export type ReportSummary = PublicReportSummary | OwnerReportSummary | AdminReportSummary;
export interface CreateReportFields {
  title: string; description: string; categoryId: Id;
  parkingLocationId?: Id; attendantId?: Id;
  occurredAt: string; latitude: number; longitude: number;
  locationSource: LocationSource; locationNote?: string;
  locationConfirmed: true; evidenceFiles: File[];
}
export interface ResolveReportFields { summary: string; evidenceFile: File }
export interface DashboardStats {
  total: number; byStatus: Partial<Record<ReportStatus, number>>;
  byCategory: Record<string, number>; duplicateRejected?: number;
  repeatLocationCount?: number;
}
export interface RepeatLocation {
  locationId: Id; name?: string; reportCount: number;
  lastIncidentAt: string; isSuspectedRepeat?: boolean;
}
export interface ListReportsQuery {
  search?: string; status?: ReportStatus; categoryId?: Id; locationId?: Id;
  mine?: boolean; occurredFrom?: string; occurredTo?: string;
  sortBy?: "createdAt" | "updatedAt" | "occurredAt";
  order?: "asc" | "desc"; page?: number; limit?: number;
}
export interface ListAttendantsQuery {
  code?: string; name?: string; locationId?: Id; page?: number; limit?: number;
}
export type DecisionRequest =
  | { decision: "TERIMA"; publishLocation?: boolean; publicDescription?: string }
  | { decision: "TOLAK"; rejectionReason: "DUPLIKAT"; rejectionNote?: string; duplicateOfReportId: Id }
  | { decision: "TOLAK"; rejectionReason: Exclude<RejectionReason, "DUPLIKAT">; rejectionNote?: string };
export type PublicationRequest =
  | { reason: string; publishLocation: boolean; publicDescription?: string | null }
  | { reason: string; publicDescription: string | null; publishLocation?: boolean };
export interface AssignRequest { teamIds: Id[]; note: string }

export interface CreateCategoryRequest { name: string }
export interface UpdateCategoryRequest { name?: string; isActive?: boolean }
export interface CreateTeamRequest { name: string; maxActiveAssignments: number }
export interface UpdateTeamRequest { name?: string; isActive?: boolean; maxActiveAssignments?: number }
export interface CreateParkingLocationRequest {
  code: string; name: string; latitude: number; longitude: number; status: LocationStatus;
}
export interface UpdateParkingLocationRequest { name?: string; status?: LocationStatus; addressNote?: string }
