import exifr from "exifr";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiRequestError, apiFetch } from "../../api/client";
import { API_ENDPOINTS } from "../../api/endpoints";
import type { LocationSource } from "../../constants/domain";
import { ROUTES } from "../../constants/routes";
import type { ApiData, ApiList, Category, OwnerReportDetail, ParkingLocation } from "../../types/api";
import { LocationPicker, type Point } from "../shared/map/LocationPicker";
import { Status, useApi } from "./useApi";

const MAX_FILES = 3;
const MAX_SIZE = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
// Tokens, not raw palette classes: bg-white with no text colour left the field white-on-white in dark mode.
const field =
  "mt-1 block w-full rounded-control border border-border-strong bg-surface p-2 text-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

export function CreateReportPage() {
  const categories = useApi<ApiData<Category[]>>(API_ENDPOINTS.categories);
  const locations = useApi<ApiList<ParkingLocation>>(API_ENDPOINTS.locations, { limit: 100 });
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [point, setPoint] = useState<Point | null>(null);
  const [source, setSource] = useState<LocationSource>("MANUAL");
  const [latText, setLatText] = useState("");
  const [lngText, setLngText] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const manual = useRef(false);
  const submitting = useRef(false);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  function apply(p: Point, from: LocationSource) {
    // Hasil GPS/EXIF yang terlambat tidak boleh menimpa pilihan manual.
    if (from !== "MANUAL" && manual.current) return;
    manual.current = from === "MANUAL";
    setPoint(p);
    setLatText(p.lat.toFixed(6));
    setLngText(p.lng.toFixed(6));
    setSource(from);
    setConfirmed(false);
    setNotice("");
  }

  function useDevice(from: LocationSource) {
    const fail = () => setNotice("Lokasi perangkat tidak tersedia. Pilih titik di peta atau isi koordinat.");
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(
      (pos) => apply({ lat: pos.coords.latitude, lng: pos.coords.longitude }, from),
      fail,
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function addFiles(event: ChangeEvent<HTMLInputElement>, fromCamera: boolean) {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!picked.length) return;
    if (files.length + picked.length > MAX_FILES) return setError("Maksimal 3 foto.");
    if (picked.some((f) => !TYPES.includes(f.type))) return setError("Format foto harus JPEG, PNG, atau WebP.");
    if (picked.some((f) => f.size > MAX_SIZE)) return setError("Ukuran tiap foto maksimal 10 MiB.");
    setError("");
    setFiles([...files, ...picked]);
    if (fromCamera) return useDevice("CAMERA_GPS");
    for (const file of picked) {
      const gps = await exifr.gps(file).catch(() => undefined);
      if (gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)) {
        apply({ lat: gps.latitude, lng: gps.longitude }, "PHOTO_EXIF");
        return;
      }
    }
    setNotice("Foto tidak memiliki data lokasi. Gunakan lokasi perangkat atau peta.");
  }

  function typeCoordinate(lat: string, lng: string) {
    manual.current = true;
    setLatText(lat);
    setLngText(lng);
    setSource("MANUAL");
    setConfirmed(false);
    const valid = lat.trim() !== "" && lng.trim() !== "" && Math.abs(Number(lat)) <= 90 && Math.abs(Number(lng)) <= 180;
    setPoint(valid ? { lat: Number(lat), lng: Number(lng) } : null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (!files.length) return setError("Tambahkan minimal 1 foto.");
    if (!point || !confirmed) return setError("Tentukan dan konfirmasi titik lokasi.");
    const form = new FormData(event.currentTarget);
    form.set("occurredAt", new Date(String(form.get("occurredAt"))).toISOString());
    for (const key of ["parkingLocationId", "locationNote"]) if (!form.get(key)) form.delete(key);
    // Backend menolak lebih dari 7 angka desimal.
    form.set("latitude", String(Number(point.lat.toFixed(6))));
    form.set("longitude", String(Number(point.lng.toFixed(6))));
    form.set("locationSource", source);
    form.set("locationConfirmed", "true");
    files.forEach((f) => form.append("evidenceFiles", f));
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const { data } = await apiFetch<ApiData<OwnerReportDetail>>(API_ENDPOINTS.reports, { method: "POST", body: form });
      setCode(data.publicCode);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 413) setError("Ukuran foto terlalu besar.");
      else if (err instanceof ApiRequestError && err.status === 401) setError("Sesi berakhir. Muat ulang halaman lalu masuk lagi.");
      else if (err instanceof ApiRequestError && err.status === 422 && err.details?.length) {
        const details = err.details.map((d) => [d.field, d.message].filter((v) => typeof v === "string").join(": ")).filter(Boolean);
        setError([err.message, ...details].join(" • "));
      } else setError(err instanceof Error ? err.message : "Laporan gagal dikirim.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (code) {
    return (
      <main className="mx-auto max-w-2xl space-y-2 p-4" role="status">
        <h1 className="text-2xl font-bold">Laporan terkirim</h1>
        <p>Kode laporan: <strong>{code}</strong></p>
        <Link className="underline" to={ROUTES.myReports}>Lihat laporan saya</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 text-2xl font-bold">Buat Laporan Dugaan Pelanggaran</h1>
      <form onSubmit={submit} className="space-y-4">
        <Status {...categories} />
        <label className="block">Judul<input name="title" minLength={5} maxLength={150} required className={field} /></label>
        <label className="block">Kategori
          <select name="categoryId" required defaultValue="" className={field}>
            <option value="" disabled>Pilih kategori</option>
            {categories.data?.data.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="block">Waktu kejadian<input type="datetime-local" name="occurredAt" required className={field} /></label>
        <label className="block">Uraian (minimal 20 karakter)<textarea name="description" minLength={20} maxLength={4000} rows={4} required className={field} /></label>
        <label className="block">Lokasi parkir (opsional)
          <select name="parkingLocationId" defaultValue="" className={field}>
            <option value="">Tidak dipilih</option>
            {locations.data?.data.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>

        <fieldset className="space-y-2">
          <legend className="font-semibold">Foto bukti ({files.length}/3)</legend>
          <label className="block">Ambil dari kamera<input type="file" accept={TYPES.join()} capture="environment" onChange={(e) => void addFiles(e, true)} className={field} /></label>
          <label className="block">Pilih dari galeri<input type="file" accept={TYPES.join()} multiple onChange={(e) => void addFiles(e, false)} className={field} /></label>
          <div className="flex gap-2">
            {previews.map((src, i) => (
              <figure key={src}>
                <img src={src} alt={`Foto bukti ${i + 1}`} className="h-24 w-24 rounded object-cover" />
                <button type="button" className="text-sm underline" onClick={() => setFiles(files.filter((_, n) => n !== i))}>Hapus</button>
              </figure>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="font-semibold">Titik kejadian</legend>
          <button type="button" className="rounded border px-3 py-1" onClick={() => { manual.current = false; useDevice("DEVICE_GPS"); }}>Pakai lokasi saya</button>
          {notice && <p role="status" className="text-amber-800">{notice}</p>}
          <LocationPicker value={point} onPick={(p) => apply(p, "MANUAL")} />
          <div className="grid grid-cols-2 gap-2">
            <label>Latitude<input type="number" step="any" value={latText} onChange={(e) => typeCoordinate(e.target.value, lngText)} className={field} /></label>
            <label>Longitude<input type="number" step="any" value={lngText} onChange={(e) => typeCoordinate(latText, e.target.value)} className={field} /></label>
          </div>
          <label className="block">Keterangan tempat (opsional)<input name="locationNote" maxLength={1000} className={field} /></label>
          <label className="flex gap-2"><input type="checkbox" checked={confirmed} disabled={!point} onChange={(e) => setConfirmed(e.target.checked)} />Saya sudah memeriksa titik ini dan benar.</label>
        </fieldset>

        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
        <button type="submit" disabled={busy} className="rounded-control bg-accent px-4 py-2 font-semibold text-on-accent transition-colors hover:brightness-95 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Mengirim..." : "Kirim laporan"}</button>
      </form>
    </main>
  );
}
