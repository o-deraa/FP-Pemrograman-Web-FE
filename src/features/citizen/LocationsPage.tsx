import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API_ENDPOINTS } from "../../api/endpoints";
import { ROUTES } from "../../constants/routes";
import type { ApiList, ParkingLocation } from "../../types/api";
import { Icon } from "../admin/components/icons";
import { LocationsMap } from "../shared/map/LocationsMap";
import type { PublicMapMarkerItem } from "../shared/map/PublicReportMap";
import { Status, useApi } from "./useApi";

export function LocationsPage() {
  const [params, setParams] = useSearchParams();
  const urlSearch = params.get("search") ?? "";
  const [text, setText] = useState(urlSearch);
  const [selection, setSelection] = useState<{
    id: string;
    focusPopup: boolean;
    nonce: number;
  } | null>(null);
  const selectedId = selection?.id ?? null;
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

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

  useEffect(() => {
    setSelection(null);
  }, [urlSearch]);

  const list = useApi<ApiList<ParkingLocation>>(API_ENDPOINTS.locations, {
    search: urlSearch,
    status: "RESMI_AKTIF",
    page: 1,
    limit: 100,
  });
  // Published report totals per location drive the marker badge; nothing else is counted.
  const reports = useApi<ApiList<PublicMapMarkerItem>>(API_ENDPOINTS.publicMap, {
    status: "TERVERIFIKASI,DITUGASKAN,DITINDAKLANJUTI,SELESAI",
    page: 1,
    limit: 500,
  });

  const locations = useMemo(
    () => (list.data?.data ?? []).filter((l) => l.status === "RESMI_AKTIF"),
    [list.data],
  );

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const marker of reports.data?.data ?? []) {
      if (!marker.parkingLocationId) continue;
      map.set(marker.parkingLocationId, (map.get(marker.parkingLocationId) ?? 0) + 1);
    }
    return map;
  }, [reports.data]);

  function resetSearch() {
    setText("");
    setParams(new URLSearchParams());
  }

  function select(id: string, options?: { focusPopup?: boolean }) {
    setSelection({ id, focusPopup: Boolean(options?.focusPopup), nonce: Date.now() });
    cardRefs.current[id]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <header className="space-y-1">
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight text-ink">
          Lokasi Parkir
        </h1>
        <p className="text-base text-ink-muted">Titik parkir terdaftar pada data simulasi.</p>
      </header>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)] lg:items-start">
        <div className="order-2 space-y-3 lg:order-1">
          <div className="relative w-full">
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

          <Status {...list} />

          <ul className="space-y-2 lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto lg:pr-1">
            {locations.map((loc) => {
              const count = counts.get(loc.id) ?? 0;
              const selected = selectedId === loc.id;
              return (
                <li key={loc.id}>
                  <button
                    type="button"
                    ref={(node) => {
                      cardRefs.current[loc.id] = node;
                    }}
                    aria-pressed={selected}
                    onClick={() => select(loc.id, { focusPopup: true })}
                    className={`group flex w-full items-start justify-between gap-3 rounded-card border bg-surface p-3 text-left transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-asphalt ${
                      selected
                        ? "border-marka ring-1 ring-marka"
                        : "border-rule hover:border-rule-strong"
                    }`}
                  >
                    <span className="min-w-0 space-y-1">
                      <span className="block truncate font-semibold text-ink">{loc.name}</span>
                      <span className="block font-mono text-xs text-ink-muted">{loc.code}</span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-mangrove">
                          <Icon name="check" size={13} strokeWidth={1.75} aria-hidden="true" />
                          <span>Aktif</span>
                        </span>
                        {count > 0 && (
                          <Link
                            to={`${ROUTES.publicReports}?locationId=${encodeURIComponent(loc.id)}`}
                            onClick={(event) => event.stopPropagation()}
                            className="text-xs font-medium text-asphalt underline underline-offset-2 hover:text-road-blue"
                          >
                            {count} laporan tayang
                          </Link>
                        )}
                      </span>
                    </span>
                    <Icon
                      name="chevronDown"
                      size={16}
                      className="-rotate-90 shrink-0 text-ink-muted transition-colors group-hover:text-ink"
                    />
                  </button>
                </li>
              );
            })}
          </ul>

          {list.data && locations.length === 0 && (
            <div className="rounded-card border border-rule bg-surface p-4 text-sm text-ink-muted">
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
        </div>

        <div className="order-1 lg:order-2 lg:sticky lg:top-4">
          <LocationsMap
            locations={locations}
            counts={counts}
            selectedId={selectedId}
            focusPopup={selection?.focusPopup ?? false}
            selectionNonce={selection?.nonce ?? 0}
            onSelect={select}
          />
        </div>
      </div>
    </main>
  );
}
