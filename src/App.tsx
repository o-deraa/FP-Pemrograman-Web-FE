import { useEffect, useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { ApiRequestError, apiFetch } from "./api/client";
import type { Attendant, ParkingLocation } from "./types/api";
import { AuthPage } from "./features/auth/AuthPage";
import { ROUTES } from "./constants/routes";

type Health = {data:{status:string;timestamp:string}};
type NeonStatus = {data:{database:string;storageCredentialsConfigured:boolean;note:string}};
type Envelope<T> = {data:T};

function ConnectionPage() {
  const [health, setHealth] = useState<string>("Memuat...");
  const [database, setDatabase] = useState<string>("Memuat...");
  const [storage, setStorage] = useState<string>("Memuat...");
  const [locations,setLocations] = useState<ParkingLocation[]>([]);
  const [attendants,setAttendants] = useState<Attendant[]>([]);
  const [error,setError] = useState<string|null>(null);
  const [loading,setLoading] = useState(false);
  async function refresh() {
    setLoading(true);setError(null);
    const [h,n,l,a] = await Promise.allSettled([
      apiFetch<Health>("/health"),apiFetch<NeonStatus>("/dev/neon-status"),
      apiFetch<Envelope<ParkingLocation[]>>("/parking-locations"),apiFetch<Envelope<Attendant[]>>("/attendants"),
    ]);
    const devDisabled = n.status === "rejected" && n.reason instanceof ApiRequestError && n.reason.status === 404;
    setHealth(h.status==="fulfilled"?h.value.data.status:"Tidak terhubung");
    setDatabase(n.status==="fulfilled"?n.value.data.database:devDisabled?"Endpoint dev nonaktif":"Belum terhubung");
    setStorage(n.status==="fulfilled"?(n.value.data.storageCredentialsConfigured?"Kredensial terisi (belum dites)":"Belum dikonfigurasi"):devDisabled?"Tidak diperiksa (endpoint dev nonaktif)":"Belum bisa diperiksa");
    setLocations(l.status==="fulfilled"?l.value.data:[]);
    setAttendants(a.status==="fulfilled"?a.value.data:[]);
    if (h.status==="rejected" || (n.status==="rejected" && !devDisabled)) setError("Koneksi belum lengkap. Pastikan Express aktif, .env backend terisi, Prisma sudah dimigrasi, dan izin CORS benar.");
    setLoading(false);
  }
  useEffect(()=>{ void refresh(); },[]);
  return <main className="mx-auto max-w-4xl p-6 md:p-10 space-y-6">
    <header className="space-y-2"><div className="text-sm font-semibold tracking-widest text-teal-700 uppercase">Jaga Parkir · Data Simulasi</div><h1 className="text-3xl font-bold">Neon Connection Check</h1><p className="text-slate-600">Halaman bootstrap untuk memastikan dua repository tersambung. Belum merupakan aplikasi pelaporan lengkap.</p></header>
    <div className="grid gap-3 sm:grid-cols-3">{[["Express API",health],["Neon PostgreSQL",database],["Object Storage",storage]].map(([k,v])=><section key={k} className="rounded-xl border border-slate-200 bg-white p-4"><h2 className="text-sm text-slate-500">{k}</h2><p className="font-semibold mt-1">{v}</p></section>)}</div>
    <button type="button" disabled={loading} onClick={()=>void refresh()} className="rounded-lg bg-teal-700 px-4 py-2 text-white disabled:opacity-50">{loading?"Memeriksa...":"Periksa Ulang"}</button>
    {error && <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900">{error}</p>}
    <section className="rounded-xl border bg-white p-5"><h2 className="text-xl font-bold">Lokasi parkir dari Neon (halaman pertama: {locations.length})</h2>{locations.length===0?<p className="mt-2 text-slate-500">Belum ada data atau database belum terhubung. Jalankan seed.</p>:<ul className="mt-3 grid gap-2 sm:grid-cols-2">{locations.map(x=><li className="rounded-lg border p-3" key={x.id}>{x.name}<div className="text-xs text-slate-500">{x.code} · {x.status}</div></li>)}</ul>}</section>
    <section className="rounded-xl border bg-white p-5"><h2 className="text-xl font-bold">Juru parkir fiktif (halaman pertama: {attendants.length})</h2>{attendants.length===0?<p className="mt-2 text-slate-500">Belum ada data. Jalankan seed setelah migrasi.</p>:<ul className="mt-3 grid gap-2 sm:grid-cols-2">{attendants.slice(0,12).map(x=><li className="rounded-lg border p-3" key={x.id}>{x.name}<div className="text-xs text-slate-500">{x.code} · {x.cardStatus ?? "Tidak ada KTA"}</div></li>)}</ul>}</section>
    <footer className="text-sm text-slate-500">Object Storage diuji dari terminal backend: <code className="rounded bg-slate-100 p-1">npm run neon:smoke</code>. Jangan letakkan kredensial Neon dalam frontend. <Link className="underline" to="/">Beranda</Link>.</footer>
  </main>;
}
export default function App(){return <Routes><Route path="/" element={<ConnectionPage/>}/><Route path={ROUTES.login} element={<AuthPage key="login" mode="login"/>}/><Route path={ROUTES.register} element={<AuthPage key="register" mode="register"/>}/><Route path="*" element={<main className="p-6">Halaman belum tersedia. <Link className="underline" to="/">Kembali</Link></main>}/></Routes>}
