import { ApiRequestError } from "../../../api/client";
import type { ApiData, ApiList, Category, Id, LocationStatus, ParkingLocation, Team } from "../../../types/api";
import { ADDRESS_NOTE_CLEAR_ENABLED } from "./addressNote";
import type { AdminGateway, RequestOptions } from "./gateway";
import { createMockAttendants } from "./mockAttendants";
import { createMockReports } from "./mockReports";
import type {
  CreateCategoryBody, CreateParkingLocationBody, CreateTeamBody, ListLocationsQuery,
  UpdateCategoryBody, UpdateParkingLocationBody, UpdateTeamBody,
} from "./types";

/**
 * In-memory admin gateway for the dev preview. All data is fictional (SIMULASI).
 * It mimics the backend rules that matter to the UI (trim + unique name, 404,
 * 422 for empty or unknown fields, server-side paging of parking locations) and
 * can be told to fail on purpose.
 */

export type MockScenario = "normal" | "empty" | "401" | "403" | "409" | "409-kanonis" | "409-publikasi" | "409-status" | "409-kapasitas" | "409-penugasan" | "413" | "429" | "422" | "503" | "network";
/** Which requests a failure scenario applies to. `empty` always applies to reads only. */
export type MockScope = "read" | "write";

export interface MockControl {
  scenario: MockScenario;
  scope: MockScope;
}

export interface MockGatewayOptions {
  latencyMs?: number;
  /** Read on every request, so the preview can change it at any time. */
  control?: () => MockControl;
}

const FORCED_ERRORS: Partial<Record<MockScenario, [number, string, string]>> = {
  "401": [401, "UNAUTHENTICATED", "Sesi tidak valid (simulasi)."],
  "403": [403, "FORBIDDEN", "Hanya ADMIN (simulasi)."],
  "409": [409, "CONFLICT", "Data bentrok dengan data lain (simulasi)."],
  "409-kanonis": [409, "INVALID_CANONICAL_REPORT", "Laporan rujukan kanonis tidak valid atau belum terverifikasi. (simulasi)"],
  "409-publikasi": [409, "PUBLICATION_UNCHANGED", "Tidak ada perubahan pengaturan publikasi. (simulasi)"],
  "409-status": [409, "INVALID_STATUS_TRANSITION", "Status laporan tidak mengizinkan tindakan ini. (simulasi)"],
  "409-kapasitas": [409, "TEAM_CAPACITY_EXCEEDED", "Tim sudah mencapai batas kapasitas penugasan aktif. (simulasi)"],
  "409-penugasan": [409, "ASSIGNMENT_CONFLICT", "Laporan sudah memiliki penugasan tim aktif. (simulasi)"],
  "413": [413, "PAYLOAD_TOO_LARGE", "Berkas terlalu besar. (simulasi)"],
  "429": [429, "RATE_LIMITED", "Terlalu banyak permintaan (simulasi)."],
  "422": [422, "VALIDATION_ERROR", "Isian ditolak server (simulasi)."],
  "503": [503, "DATABASE_UNAVAILABLE", "Database tidak tersedia (simulasi)."],
};

const RETRY_AFTER_SECONDS = 3;

const SEED_CATEGORIES: readonly Category[] = [
  ["Tarif melebihi ketentuan", true],
  ["Juru parkir tanpa KTA", true],
  ["Tidak memberikan karcis", true],
  ["Parkir di lokasi terlarang", true],
  ["Intimidasi pengguna parkir", true],
  ["Pungutan ganda", true],
  ["Menghalangi akses darurat", true],
  ["Atribut juru parkir tidak lengkap", true],
  ["Kendaraan ditinggal tanpa pengawasan", true],
  ["Lokasi tidak sesuai penempatan", false],
  ["Jam operasional di luar ketentuan", true],
  ["Kategori lama (contoh nonaktif)", false],
].map(([name, isActive], i) => ({
  id: `00000000-0000-4000-8000-1000000000${String(i + 1).padStart(2, "0")}`,
  name: name as string,
  isActive: isActive as boolean,
}));

/** `activeAssignmentCount` is optional in the OpenAPI; one seed omits it on purpose. */
const SEED_TEAMS: readonly Team[] = ([
  ["Tim Patroli Utara", true, 5, 2],
  ["Tim Patroli Selatan", true, 5, 5],
  ["Tim Patroli Timur", true, 4, 0],
  ["Tim Patroli Barat", true, 4, 1],
  ["Tim Pusat Kota", true, 8, 3],
  ["Tim Terminal dan Stasiun", true, 3, 0],
  ["Tim Pasar Tradisional", true, 6, 4],
  ["Tim Kawasan Wisata", true, 3, 1],
  ["Tim Pendukung Malam", true, 2, 0],
  ["Tim Cadangan", false, 2, 1],
  ["Tim Lama (contoh nonaktif)", false, 1, 0],
  ["Tim Contoh Tanpa Jumlah Penugasan", true, 3, undefined],
] as const).map(([name, isActive, max, active], i) => ({
  id: `00000000-0000-4000-8000-2000000000${String(i + 1).padStart(2, "0")}`,
  name,
  isActive,
  maxActiveAssignments: max,
  ...(active === undefined ? {} : { activeAssignmentCount: active }),
}));

const INT32_MAX = 2_147_483_647;

const LOCATION_STATUS_VALUES: readonly LocationStatus[] = ["RESMI_AKTIF", "NONAKTIF", "MENUNGGU_VERIFIKASI"];

/** Fictional parking spots. 23 rows so that paging has three pages at limit 10. */
const SEED_LOCATIONS: readonly ParkingLocation[] = [
  "Taman Contoh", "Pasar Rekaan", "Alun-alun Simulasi", "Stasiun Fiktif", "Terminal Contoh",
  "Perpustakaan Rekaan", "Balai Warga Simulasi", "Lapangan Fiktif", "Pusat Kuliner Contoh", "Museum Rekaan",
  "Gedung Seni Simulasi", "Klinik Fiktif", "Kantor Pos Contoh", "Sentra UMKM Rekaan", "Dermaga Simulasi",
  "Hutan Kota Fiktif", "Pasar Malam Contoh", "Gelanggang Rekaan", "Taman Baca Simulasi", "Pertokoan Fiktif",
  "Halte Besar Contoh", "Kampus Rekaan", "Rumah Ibadah Simulasi",
].map((place, i) => {
  const n = i + 1;
  const status: LocationStatus = n % 7 === 0 ? "NONAKTIF" : n % 5 === 0 ? "MENUNGGU_VERIFIKASI" : "RESMI_AKTIF";
  return {
    id: `00000000-0000-4000-8000-3000000000${String(n).padStart(2, "0")}`,
    code: `SIM-LOK-${String(n).padStart(3, "0")}`,
    name: `Parkir ${place}`,
    status,
    latitude: Number((-7.25 - n * 0.0012345).toFixed(7)),
    longitude: Number((112.74 + n * 0.0011111).toFixed(7)),
    addressNote: n % 3 === 0 ? null : `Sisi timur ${place} (alamat rekaan)`,
    sourceType: "SIMULASI",
  };
});

function abortError() {
  return new DOMException("Permintaan dibatalkan", "AbortError");
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(abortError());
    }, { once: true });
  });
}

function newId(): Id {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `mock-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const validation = (message: string) => new ApiRequestError(422, "VALIDATION_ERROR", message);
const conflict = (message: string) => new ApiRequestError(409, "CONFLICT", message);
const notFound = () => new ApiRequestError(404, "NOT_FOUND", "Data tidak ditemukan.");

function assertKnownKeys(body: object, allowed: readonly string[], requireOne: boolean) {
  const keys = Object.keys(body);
  const unknown = keys.filter((k) => !allowed.includes(k));
  if (unknown.length > 0) throw validation(`Field tidak dikenal: ${unknown.join(", ")}.`);
  if (requireOne && keys.length === 0) throw validation("Body tidak boleh kosong.");
}

function requireText(value: unknown, label: string, max: number): string {
  if (typeof value !== "string") throw validation(`${label} wajib berupa teks.`);
  const text = value.trim();
  if (text.length === 0) throw validation(`${label} wajib diisi.`);
  if ([...text].length > max) throw validation(`${label} maksimal ${max} karakter.`);
  return text;
}

const requireName = (value: unknown, max: number) => requireText(value, "Nama", max);

export function createMockAdminGateway(options: MockGatewayOptions = {}): AdminGateway {
  const latency = options.latencyMs ?? 450;
  const control = options.control ?? (() => ({ scenario: "normal", scope: "read" }) as MockControl);
  const categories: Category[] = SEED_CATEGORIES.map((c) => ({ ...c }));
  const teams: Team[] = SEED_TEAMS.map((t) => ({ ...t }));
  const locations: ParkingLocation[] = SEED_LOCATIONS.map((l) => ({ ...l }));

  function requireStatus(value: unknown): LocationStatus {
    if (!LOCATION_STATUS_VALUES.includes(value as LocationStatus)) throw validation("status tidak dikenal.");
    return value as LocationStatus;
  }

  function requireCoordinate(value: unknown, label: string, bound: number): number {
    if (typeof value !== "number" || !Number.isFinite(value) || value < -bound || value > bound) {
      throw validation(`${label} harus angka antara -${bound} dan ${bound}.`);
    }
    if (Number(value.toFixed(7)) !== value) throw validation(`${label} maksimal 7 angka di belakang koma.`);
    return value;
  }

  /** Mirrors GET /parking-locations: 400 on bad paging, filter, order by code, then slice. */
  function listLocationPage(query: ListLocationsQuery, empty: boolean): ApiList<ParkingLocation> {
    assertKnownKeys(query, ["search", "status", "page", "limit"], true);
    const { page, limit } = query;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new ApiRequestError(400, "VALIDATION_ERROR", "Parameter page atau limit tidak valid.");
    }
    const search = (query.search ?? "").trim().slice(0, 80).toLowerCase();
    const matches = empty ? [] : locations
      .filter((l) => !query.status || l.status === query.status)
      .filter((l) => !search || l.name.toLowerCase().includes(search) || l.code.toLowerCase().includes(search))
      .sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
    const start = (page - 1) * limit;
    return {
      data: matches.slice(start, start + limit).map((l) => ({ ...l })),
      meta: { pagination: { page, limit, total: matches.length, totalPages: Math.ceil(matches.length / limit) } },
    };
  }

  function requireCapacity(value: unknown): number {
    if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > INT32_MAX) {
      throw validation(`maxActiveAssignments wajib bilangan bulat 1–${INT32_MAX}.`);
    }
    return value;
  }

  async function respond<T>(kind: MockScope, requestOptions: RequestOptions | undefined, produce: (empty: boolean) => T): Promise<T> {
    await wait(latency, requestOptions?.signal);
    const { scenario, scope } = control();
    if (scope === kind) {
      if (scenario === "network") throw new ApiRequestError(0, "NETWORK_ERROR", "Tidak dapat terhubung (simulasi).");
      const forced = FORCED_ERRORS[scenario];
      // 429 carries a short Retry-After, as apiFetch reads it from the header.
      if (forced) throw new ApiRequestError(...forced, undefined, forced[0] === 429 ? RETRY_AFTER_SECONDS : undefined);
    }
    return produce(kind === "read" && scenario === "empty");
  }

  const reportModule = createMockReports(respond, {
    categoryIds: SEED_CATEGORIES.map((c) => c.id),
    locationIds: SEED_LOCATIONS.map((l) => l.id),
    locations: SEED_LOCATIONS,
    teams,
  });
  const attendantModule = createMockAttendants(respond, { locations });

  return {
    dashboard: reportModule.dashboard,
    map: reportModule.map,
    attendants: attendantModule,

    categories: {
      list: (opts) => respond("read", opts, (empty): ApiData<Category[]> => ({
        data: empty ? [] : categories.map((c) => ({ ...c })),
      })),

      create: (body: CreateCategoryBody, opts) => respond("write", opts, () => {
        assertKnownKeys(body, ["name"], true);
        const name = requireName(body.name, 120);
        if (categories.some((c) => c.name === name)) throw conflict(`Kategori "${name}" sudah ada.`);
        const created: Category = { id: newId(), name, isActive: true };
        categories.push(created);
        return { data: { ...created } };
      }),

      update: (id: Id, body: UpdateCategoryBody, opts) => respond("write", opts, () => {
        assertKnownKeys(body, ["name", "isActive"], true);
        const target = categories.find((c) => c.id === id);
        if (!target) throw notFound();
        if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
          throw validation("isActive wajib boolean.");
        }
        if (body.name !== undefined) {
          const name = requireName(body.name, 120);
          if (categories.some((c) => c.id !== id && c.name === name)) throw conflict(`Kategori "${name}" sudah ada.`);
          target.name = name;
        }
        if (body.isActive !== undefined) target.isActive = body.isActive;
        return { data: { ...target } };
      }),
    },

    locations: {
      list: (query, opts) => respond("read", opts, (empty) => listLocationPage(query, empty)),

      get: (id: Id, opts) => respond("read", opts, () => {
        const found = locations.find((l) => l.id === id);
        if (!found) throw new ApiRequestError(404, "NOT_FOUND", "Lokasi parkir tidak ditemukan.");
        return { data: { ...found } };
      }),

      create: (body: CreateParkingLocationBody, opts) => respond("write", opts, () => {
        assertKnownKeys(body, ["code", "name", "latitude", "longitude", "status"], true);
        const code = requireText(body.code, "Kode", 64);
        const name = requireName(body.name, 120);
        const latitude = requireCoordinate(body.latitude, "Latitude", 90);
        const longitude = requireCoordinate(body.longitude, "Longitude", 180);
        const status = requireStatus(body.status);
        if (locations.some((l) => l.code === code)) throw conflict("Nilai sudah digunakan pada field: code.");
        const created: ParkingLocation = {
          id: newId(), code, name, status, latitude, longitude, addressNote: null, sourceType: "SIMULASI",
        };
        locations.push(created);
        return { data: { ...created } };
      }),

      update: (id: Id, body: UpdateParkingLocationBody, opts) => respond("write", opts, () => {
        assertKnownKeys(body, ["name", "status", "addressNote"], true);
        const target = locations.find((l) => l.id === id);
        if (!target) throw notFound();
        const name = body.name === undefined ? undefined : requireName(body.name, 120);
        const status = body.status === undefined ? undefined : requireStatus(body.status);
        // Stricter than the backend so the preview fails loudly if the admin UI ever
        // sends "", or sends null while clearing is still disabled.
        const addressNote = body.addressNote === undefined ? undefined
          : body.addressNote === null && ADDRESS_NOTE_CLEAR_ENABLED ? null
            : requireText(body.addressNote, "Catatan alamat", 500);
        if (name !== undefined) target.name = name;
        if (status !== undefined) target.status = status;
        if (addressNote !== undefined) target.addressNote = addressNote;
        return { data: { ...target } };
      }),
    },

    reports: reportModule.reports,

    teams: {
      list: (opts) => respond("read", opts, (empty): ApiData<Team[]> => ({
        data: empty ? [] : teams.map((t) => ({ ...t })),
      })),

      create: (body: CreateTeamBody, opts) => respond("write", opts, () => {
        assertKnownKeys(body, ["name", "maxActiveAssignments"], true);
        const name = requireName(body.name, 120);
        const max = requireCapacity(body.maxActiveAssignments);
        if (teams.some((t) => t.name === name)) throw conflict(`Tim "${name}" sudah ada.`);
        const created: Team = { id: newId(), name, isActive: true, maxActiveAssignments: max, activeAssignmentCount: 0 };
        teams.push(created);
        return { data: { ...created } };
      }),

      update: (id: Id, body: UpdateTeamBody, opts) => respond("write", opts, () => {
        assertKnownKeys(body, ["name", "isActive", "maxActiveAssignments"], true);
        const target = teams.find((t) => t.id === id);
        if (!target) throw notFound();
        if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
          throw validation("isActive wajib boolean.");
        }
        const name = body.name === undefined ? undefined : requireName(body.name, 120);
        if (name !== undefined && teams.some((t) => t.id !== id && t.name === name)) {
          throw conflict(`Tim "${name}" sudah ada.`);
        }
        const max = body.maxActiveAssignments === undefined ? undefined : requireCapacity(body.maxActiveAssignments);
        const active = target.activeAssignmentCount ?? 0;
        if (max !== undefined && max < active) {
          throw new ApiRequestError(409, "TEAM_AT_CAPACITY",
            `Kapasitas tim tidak boleh lebih kecil dari jumlah penugasan aktif saat ini (${active}).`);
        }
        if (name !== undefined) target.name = name;
        if (body.isActive !== undefined) target.isActive = body.isActive;
        if (max !== undefined) target.maxActiveAssignments = max;
        return { data: { ...target } };
      }),
    },
  };
}
