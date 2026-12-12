/**
 * DEV-ONLY preview of the admin shell with mock sessions. Not part of the production
 * build (only the root index.html is bundled). Open with `npm run dev`, then visit
 * http://localhost:5173/src/features/admin/dev/preview.html
 */
import { StrictMode, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Link, MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { ApiRequestError } from "../../../api/client";
import type { User } from "../../../types/api";
import { AdminRoutes, type AdminSession } from "../index";
import { createHttpAdminGateway } from "../api/httpGateway";
import { createMockAdminGateway, type MockControl, type MockScenario, type MockScope } from "../api/mockGateway";
import { createFakeRequest, type LoggedRequest } from "./fakeRequester";
import { ADMIN_PATHS } from "../paths";
import {
  ApiErrorState, EmptyState, ErrorState, ForbiddenState, LoadingState, UnauthenticatedState,
} from "../components/states";
import "../../../index.css";

const MOCK_ADMIN: User = { id: "00000000-0000-4000-8000-000000000001", name: "Admin Simulasi", email: "admin@contoh.invalid", role: "ADMIN" };
const MOCK_CITIZEN: User = { id: "00000000-0000-4000-8000-000000000002", name: "Warga Simulasi", email: "warga@contoh.invalid", role: "MASYARAKAT" };

type Scenario = "admin" | "citizen" | "anonymous" | "loading" | "error" | "gallery";
const SCENARIOS: Record<Scenario, string> = {
  admin: "ADMIN (lolos guard)",
  citizen: "MASYARAKAT (403)",
  anonymous: "Tanpa sesi (401)",
  loading: "Sesi dimuat",
  error: "Gagal cek sesi",
  gallery: "Galeri state",
};

const JUMP_LINKS: [string, string][] = [
  ["Dashboard", ADMIN_PATHS.dashboard],
  ["Laporan", ADMIN_PATHS.reports],
  ["Kategori", ADMIN_PATHS.categories],
  ["Tim", ADMIN_PATHS.teams],
  ["Lokasi", ADMIN_PATHS.locations],
  ["Jukir", ADMIN_PATHS.attendants],
  ["Laporan (ID salah)", ADMIN_PATHS.reportDetail("contoh-id")],
  ["Laporan (tidak ada)", ADMIN_PATHS.reportDetail("00000000-0000-4000-8000-499999999999")],
  ["Detail jukir", ADMIN_PATHS.attendantDetail("contoh-id")],
  ["404 admin", `${ADMIN_PATHS.dashboard}/tidak-ada`],
];

function sessionFor(scenario: Scenario, retry: () => void): AdminSession {
  switch (scenario) {
    case "citizen": return { status: "authenticated", user: MOCK_CITIZEN };
    case "anonymous": return { status: "anonymous" };
    case "loading": return { status: "loading" };
    case "error": return { status: "error", error: new TypeError("Failed to fetch"), retry };
    default: return { status: "authenticated", user: MOCK_ADMIN };
  }
}

function StateGallery() {
  const errors: [string, unknown][] = [
    ["401", new ApiRequestError(401, "UNAUTHENTICATED", "x")],
    ["403", new ApiRequestError(403, "FORBIDDEN", "x")],
    ["403 CSRF", new ApiRequestError(403, "CSRF_INVALID", "x")],
    ["409", new ApiRequestError(409, "CONFLICT", "Nama kategori sudah digunakan.")],
    ["503", new ApiRequestError(503, "DATABASE_UNAVAILABLE", "x")],
    ["Jaringan", new ApiRequestError(0, "NETWORK_ERROR", "x")],
  ];
  return (
    <main className="mx-auto grid max-w-5xl gap-4 p-4 md:grid-cols-2">
      <h1 className="text-xl font-bold md:col-span-2">Galeri state admin (mock)</h1>
      <LoadingState />
      <EmptyState>Belum ada kategori. Tambahkan kategori pertama.</EmptyState>
      <ErrorState onRetry={() => {}} />
      <ForbiddenState />
      <UnauthenticatedState />
      {errors.map(([label, error]) => (
        <div key={label}>
          <p className="mb-1 text-xs font-semibold text-kapur-500">ApiErrorState · {label}</p>
          <ApiErrorState error={error} onRetry={() => {}} />
        </div>
      ))}
    </main>
  );
}

const API_SCENARIOS: Record<MockScenario, string> = {
  normal: "Normal",
  empty: "Daftar kosong",
  "401": "401",
  "403": "403",
  "409": "409",
  "409-kanonis": "409 kanonis tidak sah",
  "409-publikasi": "409 publikasi tidak berubah",
  "409-status": "409 status tidak sah",
  "409-kapasitas": "409 tim penuh",
  "409-penugasan": "409 sudah ditugaskan",
  "413": "413 berkas terlalu besar",
  "429": "429 terlalu banyak",
  "422": "422",
  "503": "503",
  network: "Jaringan putus",
};

/** `none` passes `gateway={null}`, to check the "Adapter API belum tersedia" state. */
type GatewayChoice = "mock" | "http" | "none";
const GATEWAY_CHOICES: Record<GatewayChoice, string> = {
  mock: "Mock",
  http: "HTTP (requester palsu)",
  none: "Tanpa gateway",
};

interface ToolbarProps {
  gatewayChoice: GatewayChoice;
  onGatewayChange: (g: GatewayChoice) => void;
  scenario: Scenario;
  onChange: (s: Scenario) => void;
  api: MockControl;
  onApiChange: (c: MockControl) => void;
}

function Toolbar({ gatewayChoice, onGatewayChange, scenario, onChange, api, onApiChange }: ToolbarProps) {
  const { pathname } = useLocation();
  return (
    <div className="flex flex-wrap items-center gap-2 border-b-4 border-fuchsia-500 bg-fuchsia-950 px-4 py-2 text-xs text-fuchsia-50">
      <strong>PREVIEW DEV · MOCK</strong>
      <label className="flex items-center gap-1">
        Skenario
        <select className="rounded bg-kapur-0 px-1 py-0.5 text-kapur-900" value={scenario} onChange={(e) => onChange(e.target.value as Scenario)}>
          {Object.entries(SCENARIOS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-1">
        Simulasi API
        <select className="rounded bg-kapur-0 px-1 py-0.5 text-kapur-900" value={api.scenario} onChange={(e) => onApiChange({ ...api, scenario: e.target.value as MockScenario })}>
          {Object.entries(API_SCENARIOS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-1">
        pada
        <select className="rounded bg-kapur-0 px-1 py-0.5 text-kapur-900" value={api.scope} onChange={(e) => onApiChange({ ...api, scope: e.target.value as MockScope })}>
          <option value="read">baca (GET)</option>
          <option value="write">ubah (POST/PATCH)</option>
        </select>
      </label>
      <label className="flex items-center gap-1">
        Gateway
        <select data-testid="gateway-choice" className="rounded bg-kapur-0 px-1 py-0.5 text-kapur-900" value={gatewayChoice} onChange={(e) => onGatewayChange(e.target.value as GatewayChoice)}>
          {Object.entries(GATEWAY_CHOICES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <span aria-hidden="true">|</span>
      {JUMP_LINKS.map(([label, to]) => <Link key={to} className="underline" to={to}>{label}</Link>)}
      <span className="ml-auto font-mono">{pathname}</span>
    </div>
  );
}

/** Last requests the HTTP gateway handed to the fake requester. */
function RequestLog({ requests }: { requests: LoggedRequest[] }) {
  return (
    <details className="bg-fuchsia-100 px-4 py-1 text-xs">
      <summary>Request HTTP palsu: {requests.length} (tidak ada yang dikirim ke backend)</summary>
      <ol data-testid="request-log" className="list-decimal break-all pl-5 font-mono">
        {requests.slice(-8).map((entry, i) => <li key={requests.length - i}>{JSON.stringify(entry)}</li>)}
      </ol>
    </details>
  );
}

function Preview() {
  const [scenario, setScenario] = useState<Scenario>("admin");
  const [retries, setRetries] = useState(0);
  const session = useMemo(() => sessionFor(scenario, () => setRetries((n) => n + 1)), [scenario]);
  const [api, setApi] = useState<MockControl>({ scenario: "normal", scope: "read" });
  const apiRef = useRef(api);
  const [mockGateway] = useState(() => createMockAdminGateway({ control: () => apiRef.current }));
  // Lets a test act as a second browser tab on the same in-memory data. Set in an
  // effect: StrictMode runs state initializers twice and keeps only one result.
  useEffect(() => {
    Object.assign(window, { __previewMockGateway: mockGateway });
  }, [mockGateway]);
  const [gatewayChoice, setGatewayChoice] = useState<GatewayChoice>("mock");
  const [requests, setRequests] = useState<LoggedRequest[]>([]);
  const [httpGateway] = useState(() => createHttpAdminGateway(
    createFakeRequest(mockGateway, (entry) => {
      // Full list for tests; the panel only shows the last few.
      const all = ((window as unknown as { __previewRequests?: LoggedRequest[] }).__previewRequests ??= []);
      all.push(entry);
      setRequests((list) => [...list, entry]);
    }),
  ));
  // Always explicit: leaving it out would make AdminRoutes call the real backend.
  const gateway = { mock: mockGateway, http: httpGateway, none: null }[gatewayChoice];
  const changeApi = (next: MockControl) => {
    apiRef.current = next;
    setApi(next);
  };
  return (
    <MemoryRouter initialEntries={[ADMIN_PATHS.dashboard]}>
      <Toolbar
        gatewayChoice={gatewayChoice} onGatewayChange={setGatewayChoice}
        scenario={scenario} onChange={setScenario} api={api} onApiChange={changeApi}
      />
      {gatewayChoice === "http" && <RequestLog requests={requests} />}
      {retries > 0 && <p className="bg-fuchsia-100 px-4 py-1 text-xs">Retry sesi dipanggil {retries}×</p>}
      {scenario === "gallery" ? <StateGallery /> : (
        <Routes>
          <Route path={`${ADMIN_PATHS.dashboard}/*`} element={<AdminRoutes session={session} dataMode="mock" gateway={gateway} />} />
          <Route path="*" element={<p className="p-6">Di luar konsol admin (preview). <Link className="underline" to={ADMIN_PATHS.dashboard}>Kembali ke admin</Link></p>} />
        </Routes>
      )}
    </MemoryRouter>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><Preview /></StrictMode>);
