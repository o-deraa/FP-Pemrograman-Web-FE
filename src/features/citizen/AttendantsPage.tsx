import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import { PublicKtaChip } from "../../constants/publicStatus";
import { ROUTES } from "../../constants/routes";
import type { ApiList, Attendant } from "../../types/api";
import { Icon } from "../admin/components/icons";
import { Pager, Status, useApi } from "./useApi";

const MIN_QUERY_LENGTH = 3;

function useNoIndexMeta() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => {
      meta.remove();
    };
  }, []);
}

export function AttendantsPage() {
  useNoIndexMeta();
  const [params, setParams] = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const locationId = params.get("locationId") ?? "";
  const page = Math.max(Number(params.get("page")) || 1, 1);
  const [text, setText] = useState(urlQuery);

  useEffect(() => {
    setText(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = text.trim();
      if (trimmed === urlQuery) return;
      const next = new URLSearchParams(params);
      if (trimmed) next.set("q", trimmed);
      else next.delete("q");
      next.delete("page");
      setParams(next, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [text, urlQuery, params, setParams]);

  const hasSearch = urlQuery.length >= MIN_QUERY_LENGTH;
  const shouldFetch = hasSearch || Boolean(locationId);
  const looksLikeCode = /^[A-Za-z]{2,}-\S+$/.test(urlQuery);

  const list = useApi<ApiList<Attendant>>(
    shouldFetch ? API_ENDPOINTS.attendants : null,
    {
      ...(hasSearch ? (looksLikeCode ? { code: urlQuery } : { name: urlQuery }) : {}),
      ...(locationId ? { locationId } : {}),
      page,
      limit: 20,
    },
  );

  const attendants = list.data?.data ?? [];

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-5">
      <header className="space-y-1">
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight text-ink">
          Juru Parkir
        </h1>
        <p className="text-base text-ink-muted">
          Periksa status juru parkir berdasarkan nama atau kode petugas pada data simulasi.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-md">
          <Icon
            name="search"
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            aria-label="Cari nama atau kode juru parkir"
            placeholder="Cari nama atau kode juru parkir (min. 3 karakter)"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-control border border-rule bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15"
          />
        </div>
        {locationId && (
          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams(params);
              next.delete("locationId");
              next.delete("page");
              setParams(next);
            }}
            className="rounded-control border border-rule bg-surface px-3 py-2 text-sm text-ink hover:border-asphalt"
          >
            Hapus filter lokasi
          </button>
        )}
      </div>

      {!shouldFetch && (
        <div className="rounded-card border border-rule bg-surface p-5 text-sm text-ink-muted shadow-card">
          <p>Cari juru parkir dengan nama atau nomor KTA untuk memastikan statusnya.</p>
          {text.trim().length > 0 && text.trim().length < MIN_QUERY_LENGTH && (
            <p className="mt-1 text-xs text-ink-muted">Masukkan minimal 3 karakter untuk memulai pencarian.</p>
          )}
        </div>
      )}

      {shouldFetch && <Status {...list} />}

      {shouldFetch && list.data && attendants.length === 0 && (
        <div className="rounded-card border border-rule bg-surface p-5 text-sm text-ink-muted shadow-card">
          <p>Tidak ada data yang cocok. Ini bukan berarti seseorang melanggar aturan.</p>
        </div>
      )}

      {shouldFetch && attendants.length > 0 && (
        <>
          <ul className="divide-y divide-rule rounded-card border border-rule bg-surface shadow-card">
            {attendants.map((a) => {
              const activeLocs = a.currentLocations.filter((l) => l.status === "RESMI_AKTIF");
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">{a.name}</span>
                      <span className="font-mono text-xs text-ink-muted">{a.code}</span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      {activeLocs.length > 0
                        ? activeLocs.map((l) => l.name).join(", ")
                        : "Lokasi penempatan tidak tersedia untuk publik"}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <PublicKtaChip status={a.cardStatus} />
                    <Link
                      className="whitespace-nowrap font-medium text-asphalt underline underline-offset-2 hover:text-road-blue"
                      to={ROUTES.attendantDetail(a.code)}
                    >
                      Lihat detail
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pager
            page={page}
            totalPages={list.data?.meta.pagination.totalPages ?? 1}
            onPage={(p) => {
              const next = new URLSearchParams(params);
              next.set("page", String(p));
              setParams(next);
            }}
          />
        </>
      )}
    </main>
  );
}
