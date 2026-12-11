import { ApiRequestError } from "../../../api/client";

export type AdminErrorKind =
  | "unauthenticated" | "forbidden" | "csrf" | "not-found" | "conflict"
  | "validation" | "too-large" | "rate-limited" | "unavailable" | "server"
  | "network" | "unknown";

export interface AdminErrorInfo {
  kind: AdminErrorKind;
  title: string;
  message: string;
  /** Whether repeating the same request may succeed without changing input. */
  retryable: boolean;
  status?: number;
  code?: string;
  /** Readable lines from `error.details`, only for 400/409/422. */
  details?: string[];
}

/**
 * The contract only says `details` is a list of free-form objects, so this keeps
 * entries with a text `message` (prefixed by `field` or `path` when present) and
 * skips everything else instead of showing raw objects.
 */
function detailLines(details: ApiRequestError["details"]): string[] | undefined {
  if (!Array.isArray(details)) return undefined;
  const lines = details.flatMap((item) => {
    const message = typeof item?.message === "string" ? item.message : "";
    if (!message) return [];
    const where = Array.isArray(item.path) ? item.path.join(".") : item.field ?? item.path;
    return [typeof where === "string" && where ? `${where}: ${message}` : message];
  });
  return lines.length > 0 ? lines : undefined;
}

const NETWORK_ERROR: AdminErrorInfo = {
  kind: "network", retryable: true, title: "Tidak dapat terhubung",
  message: "Tidak dapat terhubung ke server. Periksa koneksi atau pastikan backend berjalan.",
};

/**
 * Maps an error thrown by `apiFetch` (or fetch itself) to text that is safe to show.
 * Server messages are only shown for 400/409/422, where the backend returns
 * domain messages; other statuses use generic text so no internals leak.
 */
export function describeAdminError(error: unknown): AdminErrorInfo {
  if (error instanceof ApiRequestError) {
    // apiFetch reports an unreachable server as status 0 (NETWORK_ERROR). There is
    // no HTTP status to show, so none is returned.
    if (error.status === 0) return { ...NETWORK_ERROR, code: error.code };
    const { status, code } = error;
    const base = { status, code };
    if (status === 401) {
      return { ...base, kind: "unauthenticated", retryable: false, title: "Sesi berakhir",
        message: "Sesi Anda sudah berakhir atau belum masuk. Silakan masuk kembali sebagai admin." };
    }
    if (status === 403 && code === "CSRF_INVALID") {
      return { ...base, kind: "csrf", retryable: true, title: "Token keamanan kedaluwarsa",
        message: "Permintaan ditolak karena token keamanan tidak valid. Coba lagi." };
    }
    if (status === 403) {
      return { ...base, kind: "forbidden", retryable: false, title: "Akses ditolak",
        message: "Akun Anda tidak memiliki izin untuk tindakan atau data ini." };
    }
    if (status === 404) {
      return { ...base, kind: "not-found", retryable: false, title: "Data tidak ditemukan",
        message: "Data yang diminta tidak ada atau sudah tidak dapat diakses." };
    }
    if (status === 409) {
      return { ...base, kind: "conflict", retryable: false, title: "Terjadi konflik data", details: detailLines(error.details),
        message: error.message || "Permintaan bertentangan dengan data terbaru. Muat ulang lalu coba lagi." };
    }
    if (status === 400 || status === 422) {
      return { ...base, kind: "validation", retryable: false, title: "Data belum valid", details: detailLines(error.details),
        message: error.message || "Periksa kembali isian Anda." };
    }
    if (status === 413) {
      return { ...base, kind: "too-large", retryable: false, title: "Berkas terlalu besar",
        message: "Ukuran berkas melebihi batas yang diizinkan (maksimal 10 MiB per foto)." };
    }
    if (status === 429) {
      return { ...base, kind: "rate-limited", retryable: true, title: "Terlalu banyak permintaan",
        message: "Tunggu sebentar sebelum mencoba lagi." };
    }
    if (status === 503) {
      return { ...base, kind: "unavailable", retryable: true, title: "Layanan sedang tidak tersedia",
        message: "Server atau database sedang tidak dapat dihubungi. Coba lagi beberapa saat lagi." };
    }
    if (status >= 500) {
      return { ...base, kind: "server", retryable: true, title: "Kesalahan server",
        message: "Terjadi kesalahan di server. Coba lagi beberapa saat lagi." };
    }
    return { ...base, kind: "unknown", retryable: true, title: "Permintaan gagal",
      message: "Permintaan tidak dapat diproses. Coba lagi." };
  }
  // A plain fetch() rejects with TypeError when the network or proxy is unreachable.
  if (error instanceof TypeError) return NETWORK_ERROR;
  return { kind: "unknown", retryable: true, title: "Terjadi kesalahan",
    message: "Terjadi kesalahan yang tidak terduga. Coba lagi." };
}
