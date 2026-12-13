import { ApiRequestError } from "../../../api/client";
import type {
  ApiData, ApiList, Attendant, AttendantCard, AttendantPlacement, CardStatus, ParkingLocation,
} from "../../../types/api";
import type { AttendantsGateway, RequestOptions } from "./gateway";
import type {
  CreateAttendantBody, CreateCardBody, CreatePlacementBody, EndPlacementBody, ListAttendantsQuery,
  UpdateAttendantBody, UpdateCardBody,
} from "./types";

/**
 * In-memory attendants, cards, and placements for the dev preview. Rules follow the
 * backend (`src/modules/attendants` in the BE repo, read only): unique code, unique
 * card number, placement eligibility (active attendant, RESMI_AKTIF location, ACTIVE
 * card covering `startAt`), half-open intervals without overlap, and an end request
 * that never deletes history. All data is fictional (SIMULASI).
 */

export type MockRespond = <T>(
  kind: "read" | "write", options: RequestOptions | undefined, produce: (empty: boolean) => T,
) => Promise<T>;

export interface MockAttendantRefs {
  locations: readonly ParkingLocation[];
}

const CARD_STATUSES: readonly CardStatus[] = ["AKTIF", "DIBEKUKAN", "DICABUT"];
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function invalid(field: string, message: string): ApiRequestError {
  return new ApiRequestError(422, "VALIDATION_ERROR", message, [{ field }]);
}

function conflict(message: string): ApiRequestError {
  return new ApiRequestError(409, "CONFLICT", message);
}

function notFound(message: string): ApiRequestError {
  return new ApiRequestError(404, "NOT_FOUND", message);
}

const SEED_ATTENDANTS: readonly Attendant[] = [
  {
    id: "11111111-1111-4111-8111-111111111111", code: "JKR-001", name: "Sutrisno Hadi", isActive: true,
    cardStatus: "AKTIF", currentLocations: [], sourceType: "SIMULASI",
  },
  {
    id: "22222222-2222-4222-8222-222222222222", code: "JKR-002", name: "Rahmat Hidayat", isActive: true,
    cardStatus: "AKTIF", currentLocations: [], sourceType: "SIMULASI",
  },
  {
    id: "33333333-3333-4333-8333-333333333333", code: "JKR-003", name: "Bambang Setiawan", isActive: false,
    cardStatus: "DICABUT", currentLocations: [], sourceType: "SIMULASI",
  },
];

const SEED_CARDS: readonly (AttendantCard & { attendantId: string })[] = [
  {
    attendantId: "11111111-1111-4111-8111-111111111111", id: "c1111111-1111-4111-8111-111111111111",
    cardNumber: "KTA-2026-0001", status: "AKTIF", validFrom: "2026-01-01", validUntil: "2026-12-31",
  },
  {
    attendantId: "22222222-2222-4222-8222-222222222222", id: "c2222222-2222-4222-8222-222222222222",
    cardNumber: "KTA-2026-0002", status: "AKTIF", validFrom: "2026-02-01", validUntil: "2027-01-31",
  },
  {
    attendantId: "33333333-3333-4333-8333-333333333333", id: "c3333333-3333-4333-8333-333333333333",
    cardNumber: "KTA-2025-0003", status: "DICABUT", validFrom: "2025-01-01", validUntil: "2025-12-31",
  },
];

const SEED_PLACEMENTS: readonly AttendantPlacement[] = [
  {
    attendantId: "11111111-1111-4111-8111-111111111111", id: "p1111111-1111-4111-8111-111111111111",
    locationId: "00000000-0000-4000-8000-300000000001", startAt: "2026-01-01T00:00:00+07:00", endAt: null,
  },
];

export function createMockAttendants(respond: MockRespond, refs: MockAttendantRefs): AttendantsGateway {
  const attendants: Attendant[] = SEED_ATTENDANTS.map((a) => ({ ...a, currentLocations: [] }));
  const cards = SEED_CARDS.map((c) => ({ ...c }));
  const placements = SEED_PLACEMENTS.map((p) => ({ ...p }));

  const locationName = (id: string) => refs.locations.find((l) => l.id === id)?.name ?? "Lokasi tidak dikenal";

  /** Rebuilds `cardStatus` and `currentLocations`, which the backend derives. */
  function refreshDerived() {
    for (const attendant of attendants) {
      const own = cards.filter((c) => c.attendantId === attendant.id);
      const newest = own.sort((a, b) => b.validUntil.localeCompare(a.validUntil))[0];
      attendant.cardStatus = newest ? newest.status : null;
      attendant.currentLocations = placements
        .filter((p) => p.attendantId === attendant.id && p.endAt === null)
        .map((p) => {
          const location = refs.locations.find((l) => l.id === p.locationId);
          return { id: p.locationId, name: locationName(p.locationId), status: location?.status ?? "NONAKTIF" };
        });
    }
  }
  refreshDerived();

  function requireAttendant(id: string): Attendant {
    const found = attendants.find((a) => a.id === id);
    if (!found) throw notFound("Juru parkir tidak ditemukan.");
    return found;
  }

  function assertDate(value: string, field: string): string {
    if (!DATE_ONLY.test(value)) throw invalid(field, `${field} harus berupa tanggal yyyy-mm-dd.`);
    const parsed = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      throw invalid(field, `${field} bukan tanggal yang valid.`);
    }
    return value;
  }

  function assertDateTime(value: string, field: string): string {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) throw invalid(field, `${field} harus berupa tanggal-waktu ISO 8601.`);
    return value;
  }

  return {
    list: async (query: ListAttendantsQuery, options) => respond("read", options, (empty): ApiList<Attendant> => {
      const { page, limit } = query;
      if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw invalid("page", "Parameter page atau limit tidak valid.");
      }
      const code = query.code?.trim().toUpperCase() ?? "";
      const name = query.name?.trim().toLowerCase() ?? "";
      const rows = attendants
        .filter((a) => (code === "" || a.code.toUpperCase().includes(code)))
        .filter((a) => (name === "" || a.name.toLowerCase().includes(name)))
        .filter((a) => (query.locationId ? a.currentLocations.some((l) => l.id === query.locationId) : true))
        .sort((a, b) => a.code.localeCompare(b.code));
      const total = rows.length;
      const totalPages = Math.ceil(total / limit);
      const start = (page - 1) * limit;
      return {
        data: empty ? [] : rows.slice(start, start + limit).map((a) => ({ ...a, currentLocations: [...a.currentLocations] })),
        meta: { pagination: { page, limit, total: empty ? 0 : total, totalPages: empty ? 0 : totalPages } },
      };
    }),

    get: async (id, options) => respond("read", options, (): ApiData<Attendant> => ({ data: { ...requireAttendant(id) } })),

    create: async (body: CreateAttendantBody, options) => respond("write", options, () => {
      const code = body.code.trim().toUpperCase();
      const name = body.name.trim();
      if (code === "") throw invalid("code", "Kode juru parkir wajib diisi.");
      if (code.length > 64) throw invalid("code", "Kode maksimal 64 karakter.");
      if (name.length < 2) throw invalid("name", "Nama minimal 2 karakter.");
      if (name.length > 120) throw invalid("name", "Nama maksimal 120 karakter.");
      if (attendants.some((a) => a.code === code)) throw conflict(`Kode juru parkir ${code} sudah dipakai.`);
      const created: Attendant = {
        id: crypto.randomUUID(), code, name, isActive: true, cardStatus: null, currentLocations: [], sourceType: "SIMULASI",
      };
      attendants.push(created);
      return { data: { ...created } };
    }),

    update: async (id, body: UpdateAttendantBody, options) => respond("write", options, () => {
      const attendant = requireAttendant(id);
      if (body.name === undefined && body.isActive === undefined) {
        throw invalid("name", "Minimal satu field harus diisi.");
      }
      if (body.name !== undefined) {
        const name = body.name.trim();
        if (name.length < 2) throw invalid("name", "Nama minimal 2 karakter.");
        if (name.length > 120) throw invalid("name", "Nama maksimal 120 karakter.");
        attendant.name = name;
      }
      if (body.isActive !== undefined) attendant.isActive = body.isActive;
      return { data: { ...attendant } };
    }),

    cards: async (id, options) => respond("read", options, (empty): ApiData<AttendantCard[]> => {
      requireAttendant(id);
      const rows = cards
        .filter((c) => c.attendantId === id)
        .sort((a, b) => b.validUntil.localeCompare(a.validUntil))
        .map(({ attendantId: _ignored, ...card }) => ({ ...card }));
      return { data: empty ? [] : rows };
    }),

    createCard: async (id, body: CreateCardBody, options) => respond("write", options, () => {
      requireAttendant(id);
      const cardNumber = body.cardNumber.trim();
      if (cardNumber === "") throw invalid("cardNumber", "Nomor KTA wajib diisi.");
      if (cardNumber.length > 64) throw invalid("cardNumber", "Nomor KTA maksimal 64 karakter.");
      assertDate(body.validFrom, "validFrom");
      assertDate(body.validUntil, "validUntil");
      if (body.validUntil < body.validFrom) throw invalid("validUntil", "validUntil tidak boleh sebelum validFrom.");
      if (!CARD_STATUSES.includes(body.status)) throw invalid("status", "Status KTA tidak dikenal.");
      if (cards.some((c) => c.cardNumber === cardNumber)) throw conflict(`Nomor KTA ${cardNumber} sudah dipakai.`);
      const created = {
        attendantId: id, id: crypto.randomUUID(), cardNumber,
        status: body.status, validFrom: body.validFrom, validUntil: body.validUntil,
      };
      cards.push(created);
      refreshDerived();
      const { attendantId: _ignored, ...card } = created;
      return { data: { ...card } };
    }),

    updateCard: async (id, cardId, body: UpdateCardBody, options) => respond("write", options, () => {
      requireAttendant(id);
      const card = cards.find((c) => c.id === cardId && c.attendantId === id);
      if (!card) throw notFound("KTA tidak ditemukan.");
      if (body.status === undefined && body.validUntil === undefined) {
        throw invalid("status", "Minimal satu field harus diisi.");
      }
      if (body.status !== undefined && !CARD_STATUSES.includes(body.status)) {
        throw invalid("status", "Status KTA tidak dikenal.");
      }
      if (body.validUntil !== undefined) {
        assertDate(body.validUntil, "validUntil");
        if (body.validUntil < card.validFrom) throw invalid("validUntil", "validUntil tidak boleh sebelum validFrom.");
        card.validUntil = body.validUntil;
      }
      if (body.status !== undefined) card.status = body.status;
      refreshDerived();
      const { attendantId: _ignored, ...rest } = card;
      return { data: { ...rest } };
    }),

    placements: async (id, options) => respond("read", options, (empty): ApiData<AttendantPlacement[]> => {
      requireAttendant(id);
      const rows = placements.filter((p) => p.attendantId === id).map((p) => ({ ...p }));
      return { data: empty ? [] : rows };
    }),

    createPlacement: async (id, body: CreatePlacementBody, options) => respond("write", options, () => {
      const attendant = requireAttendant(id);
      if (!attendant.isActive) throw conflict("Juru parkir nonaktif tidak dapat ditempatkan.");
      const location = refs.locations.find((l) => l.id === body.locationId);
      if (!location) throw notFound("Lokasi tidak ditemukan.");
      if (location.status !== "RESMI_AKTIF") throw conflict("Lokasi tidak berstatus RESMI_AKTIF.");
      assertDateTime(body.startAt, "startAt");
      const day = body.startAt.slice(0, 10);
      const covers = cards.some((c) => c.attendantId === id && c.status === "AKTIF"
        && c.validFrom <= day && day <= c.validUntil);
      if (!covers) throw conflict("Juru parkir tidak memiliki KTA aktif yang berlaku pada startAt.");
      const overlaps = placements.some((p) => p.attendantId === id
        && (p.endAt == null || new Date(p.endAt) > new Date(body.startAt)));
      if (overlaps) throw conflict("Penempatan bertumpang tindih dengan penempatan lain.");
      const created: AttendantPlacement = {
        id: crypto.randomUUID(), attendantId: id, locationId: body.locationId, startAt: body.startAt, endAt: null,
      };
      placements.push(created);
      refreshDerived();
      return { data: { ...created } };
    }),

    endPlacement: async (id, placementId, body: EndPlacementBody, options) => respond("write", options, () => {
      requireAttendant(id);
      const placement = placements.find((p) => p.id === placementId && p.attendantId === id);
      if (!placement) throw notFound("Penempatan tidak ditemukan.");
      assertDateTime(body.endAt, "endAt");
      if (new Date(body.endAt) <= new Date(placement.startAt)) {
        throw invalid("endAt", "endAt harus lebih akhir dari startAt.");
      }
      if (placement.endAt !== null) {
        if (placement.endAt === body.endAt) return { data: { ...placement } };
        throw conflict("Penempatan sudah berakhir dan riwayatnya tidak dapat diubah.");
      }
      const overlaps = placements.some((p) => p.id !== placement.id && p.attendantId === id
        && new Date(p.startAt) < new Date(body.endAt)
        && (p.endAt == null || new Date(p.endAt) > new Date(placement.startAt)));
      if (overlaps) throw conflict("Rentang penempatan bertabrakan dengan penempatan lain.");
      placement.endAt = body.endAt;
      refreshDerived();
      return { data: { ...placement } };
    }),
  };
}
