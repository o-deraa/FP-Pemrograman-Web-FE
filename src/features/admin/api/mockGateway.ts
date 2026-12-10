import { ApiRequestError } from "../../../api/client";
import type { ApiData, Category, Id, Team } from "../../../types/api";
import type { AdminGateway, RequestOptions } from "./gateway";
import type { CreateCategoryBody, CreateTeamBody, UpdateCategoryBody, UpdateTeamBody } from "./types";

/**
 * In-memory admin gateway for the dev preview. All data is fictional (SIMULASI).
 * It mimics the backend rules that matter to the UI (trim + unique name, 404,
 * 422 for empty or unknown fields) and can be told to fail on purpose.
 */

export type MockScenario = "normal" | "empty" | "401" | "403" | "409" | "422" | "503" | "network";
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
  "422": [422, "VALIDATION_ERROR", "Isian ditolak server (simulasi)."],
  "503": [503, "DATABASE_UNAVAILABLE", "Database tidak tersedia (simulasi)."],
};

const SEED_CATEGORIES: readonly Category[] = [
  ["Tarif melebihi ketentuan", true],
  ["Jukir tanpa KTA", true],
  ["Tidak memberikan karcis", true],
  ["Parkir di lokasi terlarang", true],
  ["Intimidasi pengguna parkir", true],
  ["Pungutan ganda", true],
  ["Menghalangi akses darurat", true],
  ["Atribut jukir tidak lengkap", true],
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

function requireName(value: unknown, max: number): string {
  if (typeof value !== "string") throw validation("Nama wajib berupa teks.");
  const name = value.trim();
  if (name.length === 0) throw validation("Nama wajib diisi.");
  if ([...name].length > max) throw validation(`Nama maksimal ${max} karakter.`);
  return name;
}

export function createMockAdminGateway(options: MockGatewayOptions = {}): AdminGateway {
  const latency = options.latencyMs ?? 450;
  const control = options.control ?? (() => ({ scenario: "normal", scope: "read" }) as MockControl);
  const categories: Category[] = SEED_CATEGORIES.map((c) => ({ ...c }));
  const teams: Team[] = SEED_TEAMS.map((t) => ({ ...t }));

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
      if (scenario === "network") throw new TypeError("Failed to fetch");
      const forced = FORCED_ERRORS[scenario];
      if (forced) throw new ApiRequestError(...forced);
    }
    return produce(kind === "read" && scenario === "empty");
  }

  return {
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
