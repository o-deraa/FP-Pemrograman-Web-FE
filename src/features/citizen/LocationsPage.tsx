import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import { ROUTES } from "../../constants/routes";
import type { ApiList, ParkingLocation } from "../../types/api";
import { Icon } from "../admin/components/icons";
import { Pager, Status, useApi } from "./useApi";

export function LocationsPage() {
  const [params, setParams] = useSearchParams();
  const urlSearch = params.get("search") ?? "";
  const page = Math.max(Number(params.get("page")) || 1, 1);
  const [text, setText] = useState(urlSearch);

  useEffect(() => {
    setText(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = text.trim();
      if (trimmed === urlSearch) return;
      const next = new URLSearchParams();
      if (trimmed) next.set("search", trimmed);
      setParams(next, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [text, urlSearch, setParams]);

  const list = useApi<ApiList<ParkingLocation>>(API_ENDPOINTS.locations, {
    search: urlSearch,
    status: "RESMI_AKTIF",
    page,
    limit: 10,
  });

  const activeRows = useMemo(
    () => (list.data?.data ?? []).filter((l) => l.status === "RESMI_AKTIF"),
    [list.data],
  );

  function resetSearch() {
    setText("");
    setParams(new URLSearchParams());
  }

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-5">
      <header className="space-y-1">
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight text-ink">
          Lokasi Parkir
        </h1>
        <p className="text-base text-ink-muted">
          Daftar titik lokasi parkir resmi yang aktif pada data simulasi.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Icon
            name="search"
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            aria-label="Cari nama atau kode lokasi"
            placeholder="Cari nama atau kode lokasi"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-control border border-rule bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-asphalt focus:outline-none focus:ring-2 focus:ring-asphalt/15"
          />
        </div>
      </div>

      <Status {...list} />

      {list.data && activeRows.length === 0 && (
        <div className="rounded-card border border-rule bg-surface p-5 text-sm text-ink-muted shadow-card">
          <p>
            {urlSearch
              ? `Tidak ada lokasi yang cocok dengan “${urlSearch}”.`
              : "Belum ada lokasi parkir aktif."}
          </p>
          {urlSearch && (
            <button
              type="button"
              onClick={resetSearch}
              className="mt-3 rounded-control border border-rule bg-road-white px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-asphalt focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt"
            >
              Atur ulang pencarian
            </button>
          )}
        </div>
      )}

      {activeRows.length > 0 && (
        <div className="overflow-x-auto rounded-card border border-rule bg-surface shadow-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-rule bg-road-white text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <th className="px-4 py-2.5">Nama Lokasi</th>
                <th className="px-4 py-2.5">Kode</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Juru Parkir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {activeRows.map((loc) => (
                <tr key={loc.id} className="hover:bg-road-white/50">
                  <td className="px-4 py-3 font-medium text-ink">{loc.name}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink-muted">
                    {loc.code}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 font-medium text-mangrove">
                      <Icon name="check" size={14} strokeWidth={1.75} aria-hidden="true" />
                      <span>Aktif</span>
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link
                      to={`${ROUTES.attendants}?locationId=${encodeURIComponent(loc.id)}`}
                      className="text-asphalt underline underline-offset-2 hover:text-road-blue"
                    >
                      Lihat juru parkir
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {list.data && activeRows.length > 0 && (
        <Pager
          page={page}
          totalPages={list.data.meta.pagination.totalPages}
          onPage={(nextPage) => {
            const next = new URLSearchParams(params);
            next.set("page", String(nextPage));
            setParams(next);
          }}
        />
      )}
    </main>
  );
}
