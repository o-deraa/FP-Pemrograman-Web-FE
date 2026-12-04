import type { ReportStatus, RejectionReason, VerificationResult, UserRole } from "../constants/domain";

/** Bootstrap TypeScript DTO snapshot — canonical version: backend/docs/openapi.yaml v0.1.0. */
export type Id = string; // UUID string
export interface ApiData<T> { data: T }
export interface Pagination { page: number; limit: number; total: number; totalPages: number }
export interface ApiList<T> { data: T[]; meta: { pagination: Pagination } }
export interface ApiErrorEnvelope {
  error: { code: string; message: string; details?: Record<string, unknown>[] };
}
export interface User { id: Id; name: string; email: string; role: UserRole }
export interface LoginResult { accessToken: string; tokenType: "Bearer"; user: User }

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
}
export interface AttendantCard {
  id: Id; cardNumber: string; status: CardStatus;
  validFrom: string; validUntil: string;
}
export interface AttendantPlacement {
  id: Id; attendantId: Id; locationId: Id; startAt: string; endAt?: string | null;
}
export interface Verification {
  attendantId: Id; locationId?: Id | null; result: VerificationResult;
  checkedAt: string; sourceType: SourceType; note?: string;
  card?: AttendantCard | null; placement?: AttendantPlacement | null;
}
export interface Category { id: Id; name: string; isActive: boolean }
export interface Team {
  id: Id; name: string; isActive: boolean; maxActiveAssignments: number;
  activeAssignmentCount?: number;
}
export interface ReportSummary {
  id: Id; publicCode: string; title: string; categoryId: Id;
  parkingLocationId?: Id | null; status: ReportStatus;
  occurredAt: string; createdAt: string;
  rejectionReason?: RejectionReason | null;
  duplicateOfReportId?: Id | null;
}
export interface ReportEvidence {
  id: Id; kind: "LAPORAN" | "TINDAK_LANJUT";
  createdAt: string; url?: string;
}
export interface StatusLog {
  id: Id; actorId: Id; fromStatus?: ReportStatus | null;
  toStatus: ReportStatus; createdAt: string; note?: string | null;
}
/** Sensitive fields are role/ownership-dependent. Public DTO must be sanitized by backend. */
export interface ReportDetail extends ReportSummary {
  description: string;
  reporterId?: Id; attendantId?: Id | null;
  latitude?: number; longitude?: number;
  recurrenceOfReportId?: Id | null;
  rejectionNote?: string | null;
  evidence?: ReportEvidence[]; statusLogs?: StatusLog[];
}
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
  mine?: boolean; sortBy?: "createdAt" | "updatedAt" | "occurredAt";
  order?: "asc" | "desc"; page?: number; limit?: number;
}
export interface ListAttendantsQuery {
  code?: string; name?: string; locationId?: Id; page?: number; limit?: number;
}
export interface DecisionRequest {
  decision: "TERIMA" | "TOLAK";
  rejectionReason?: RejectionReason;
  rejectionNote?: string;
  duplicateOfReportId?: Id;
}
export interface AssignRequest { teamIds: Id[]; note: string }
