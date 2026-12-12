import { useCallback, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ApiRequestError } from "../../../../api/client";
import type { AttendantCard, AttendantPlacement } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import type { CreateCardBody, CreatePlacementBody, UpdateAttendantBody, UpdateCardBody } from "../../api/types";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { ActiveBadge } from "../../components/badges";
import { FlashMessage } from "../../components/FlashMessage";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { ADMIN_PATHS } from "../../paths";
import { formatDateTime, formatDay } from "../../utils/format";
import { AttendantCardDialog, AttendantPlacementDialog, AttendantProfileDialog, type CardTarget, type PlacementTarget, type ProfileTarget } from "./AttendantDialogs";
import { ATTENDANT_DISCLAIMER, CARD_STATUS_LABELS, CARD_STATUS_TEXT, PLACEMENT_RULES_TEXT, cardStatusLabel } from "./attendantText";

export function AttendantDetailPage() {
  const gateway = useAdminGateway();
  const { id = "" } = useParams();
  if (!gateway) {
    return (
      <>
        <AdminPageHeader title="Detail jukir" description="Profil, KTA, dan penempatan juru parkir simulasi." />
        <GatewayMissingState />
      </>
    );
  }
  return <DetailContent gateway={gateway} id={id} />;
}

function DetailContent({ gateway, id }: { gateway: AdminGateway; id: string }) {
  const attendant = useAsyncData(useCallback((signal: AbortSignal) => gateway.attendants.get(id, { signal }), [gateway, id]));
  const cards = useAsyncData(useCallback((signal: AbortSignal) => gateway.attendants.cards(id, { signal }), [gateway, id]));
  const placements = useAsyncData(useCallback((signal: AbortSignal) => gateway.attendants.placements(id, { signal }), [gateway, id]));
  const locations = useAsyncData(useCallback(
    (signal: AbortSignal) => gateway.locations.list({ page: 1, limit: 100 }, { signal }), [gateway],
  ));
  const [profileTarget, setProfileTarget] = useState<ProfileTarget | null>(null);
  const [cardTarget, setCardTarget] = useState<CardTarget | null>(null);
  const [placementTarget, setPlacementTarget] = useState<PlacementTarget | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const fromQueue = (useLocation().state as { queueSearch?: string } | null)?.queueSearch ?? "";
  const backTo = fromQueue === "" ? ADMIN_PATHS.attendants : `${ADMIN_PATHS.attendants}${fromQueue}`;

  const reloadAll = useCallback(() => {
    attendant.reload();
    cards.reload();
    placements.reload();
  }, [attendant, cards, placements]);

  const onSuccess = useCallback((message: string) => {
    setProfileTarget(null);
    setCardTarget(null);
    setPlacementTarget(null);
    setFlash(message);
    reloadAll();
  }, [reloadAll]);
  const confirmAction = useConfirmAction(onSuccess);

  const locationNames = useMemo(
    () => new Map((locations.data?.data ?? []).map((l) => [l.id, l])), [locations.data],
  );
  const locationName = useCallback(
    (locationId: string) => locationNames.get(locationId)?.name ?? "Lokasi tidak dikenal",
    [locationNames],
  );

  const report = attendant.data?.data;
  const cardRows = cards.data?.data ?? [];
  const placementRows = placements.data?.data ?? [];
  const openPlacement = placementRows.find((p) => !p.endAt) ?? null;

  function askProfileUpdate(body: UpdateAttendantBody) {
    if (!report) return;
    confirmAction.ask({
      title: "Simpan perubahan profil?",
      confirmLabel: body.isActive === false ? "Simpan dan nonaktifkan" : "Simpan perubahan",
      tone: body.isActive === false ? "danger" : "default",
      description: (
        <>
          <p>Perubahan pada jukir <strong>{report.name}</strong>:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {body.name !== undefined && <li>Nama: {report.name} → <strong>{body.name}</strong></li>}
            {body.isActive !== undefined && (
              <li>Status profil: {report.isActive ? "Aktif" : "Nonaktif"} → <strong>{body.isActive ? "Aktif" : "Nonaktif"}</strong></li>
            )}
          </ul>
          {body.isActive === false && (
            <p className="mt-2">KTA, penempatan, dan riwayat laporan tetap tersimpan. Jukir nonaktif tidak dapat ditempatkan baru.</p>
          )}
        </>
      ),
      run: async () => {
        const res = await gateway.attendants.update(report.id, body);
        return `Jukir "${res.data.name}" diperbarui.`;
      },
    });
  }

  function askCardCreate(body: CreateCardBody) {
    if (!report) return;
    confirmAction.ask({
      title: "Catat KTA ini?",
      confirmLabel: "Catat KTA",
      description: (
        <>
          <p>KTA <strong>{body.cardNumber}</strong> untuk <strong>{report.name}</strong> akan dicatat.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Berlaku {formatDay(body.validFrom)} sampai {formatDay(body.validUntil)}</li>
            <li>Status: <strong>{CARD_STATUS_LABELS[body.status]}</strong></li>
          </ul>
          <p className="mt-2">Nomor KTA harus unik. Duplikat ditolak server.</p>
        </>
      ),
      run: async () => {
        const res = await gateway.attendants.createCard(report.id, body);
        return `${res.data.cardNumber} dicatat.`;
      },
    });
  }

  function askCardUpdate(card: AttendantCard, body: UpdateCardBody) {
    if (!report) return;
    confirmAction.ask({
      title: "Simpan perubahan KTA?",
      confirmLabel: "Simpan KTA",
      description: (
        <>
          <p>Perubahan pada KTA <strong>{card.cardNumber}</strong>:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {body.status !== undefined && (
              <li>Status: {CARD_STATUS_LABELS[card.status]} → <strong>{CARD_STATUS_LABELS[body.status]}</strong></li>
            )}
            {body.validUntil !== undefined && (
              <li>Berlaku sampai: {formatDay(card.validUntil)} → <strong>{formatDay(body.validUntil)}</strong></li>
            )}
          </ul>
        </>
      ),
      run: async () => {
        await gateway.attendants.updateCard(report.id, card.id, body);
        return `${card.cardNumber} diperbarui.`;
      },
    });
  }

  function askPlacementCreate(body: CreatePlacementBody) {
    if (!report) return;
    const location = locationNames.get(body.locationId);
    confirmAction.ask({
      title: "Tempatkan jukir?",
      confirmLabel: "Tempatkan",
      description: (
        <>
          <p><strong>{report.name}</strong> akan ditempatkan di <strong>{location?.name ?? "lokasi terpilih"}</strong>.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Mulai: {formatDateTime(body.startAt)}</li>
            <li>Penempatan dibuat terbuka, tanpa tanggal akhir.</li>
          </ul>
          <p className="mt-2">{PLACEMENT_RULES_TEXT}</p>
        </>
      ),
      run: async () => {
        await gateway.attendants.createPlacement(report.id, body);
        return `${report.name} ditempatkan di ${location?.name ?? "lokasi terpilih"}.`;
      },
    });
  }

  function askPlacementEnd(placement: AttendantPlacement, endAt: string) {
    if (!report) return;
    confirmAction.ask({
      title: "Akhiri penempatan?",
      confirmLabel: "Akhiri penempatan",
      tone: "danger",
      description: (
        <>
          <p>Penempatan di <strong>{locationName(placement.locationId)}</strong> akan ditutup pada {formatDateTime(endAt)}.</p>
          <p className="mt-2">Riwayat penempatan tidak dihapus.</p>
        </>
      ),
      run: async () => {
        await gateway.attendants.endPlacement(report.id, placement.id, { endAt });
        return "Penempatan diakhiri.";
      },
    });
  }

  return (
    <>
      <AdminPageHeader
        title={report ? `${report.name} (${report.code})` : "Detail jukir"}
        description="Profil, KTA, dan penempatan juru parkir simulasi. Data ini bukan penilaian status hukum seseorang."
        actions={<Link to={backTo} className={buttonClass.secondary}>Kembali ke daftar</Link>}
      />
      <FlashMessage message={flash} onDismiss={() => setFlash(null)} />

      {attendant.status === "loading" && <LoadingState label="Memuat jukir…" />}
      {attendant.status === "error" && (
        <ApiErrorState
          error={attendant.error}
          onRetry={attendant.reload}
          loginPath="/login"
        />
      )}

      {report && (
        <div className="space-y-6">
          <section aria-labelledby="profil-jukir" className="rounded-card border border-kapur-200 bg-kapur-0 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 id="profil-jukir" className="text-base font-semibold text-kapur-900">Profil</h2>
              <button type="button" className={buttonClass.secondary} onClick={() => { setFlash(null); setProfileTarget({ mode: "edit", attendant: report }); }}>
                Ubah profil
              </button>
            </div>
            <dl className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs font-medium text-kapur-500">Kode jukir</dt>
                <dd className="mt-0.5 text-sm text-kapur-900">{report.code}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-kapur-500">Profil</dt>
                <dd className="mt-0.5"><ActiveBadge isActive={report.isActive} /></dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-kapur-500">KTA terbaru</dt>
                <dd className="mt-0.5 text-sm text-kapur-900">{cardStatusLabel(report.cardStatus)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-kapur-500">Sumber data</dt>
                <dd className="mt-0.5 text-sm text-kapur-900">{report.sourceType}</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-control border border-st-ditinjau-fg bg-st-ditinjau-bg p-3 text-sm text-st-ditinjau-fg">{ATTENDANT_DISCLAIMER}</p>
          </section>

          <section aria-labelledby="kta-jukir" className="rounded-card border border-kapur-200 bg-kapur-0 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 id="kta-jukir" className="text-base font-semibold text-kapur-900">KTA</h2>
              <button
                type="button"
                className={buttonClass.secondary}
                disabled={cards.status !== "success"}
                onClick={() => { setFlash(null); setCardTarget({ mode: "create" }); }}
              >
                Catat KTA
              </button>
            </div>
            <p className="mt-2 text-xs text-kapur-500">
              Nomor lengkap hanya terlihat di konsol admin. Endpoint verifikasi publik tetap memakai nomor bertopeng.
            </p>
            {cards.status === "loading" && <LoadingState label="Memuat KTA…" headingLevel={3} />}
            {cards.status === "error" && <ApiErrorState error={cards.error} onRetry={cards.reload} headingLevel={3} />}
            {cards.status === "success" && cardRows.length === 0 && (
              <EmptyState title="Belum ada KTA">Catat KTA pertama dengan tombol "Catat KTA".</EmptyState>
            )}
            {cards.status === "success" && cardRows.length > 0 && (
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full divide-y divide-kapur-200 text-sm">
                  <caption className="sr-only">Riwayat KTA jukir, terbaru lebih dulu</caption>
                  <thead className="bg-kapur-25 text-left text-kapur-700">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Nomor</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Berlaku</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-kapur-200">
                    {cardRows.map((card) => (
                      <tr key={card.id}>
                        <th scope="row" className="px-4 py-3 text-left font-medium text-kapur-900">{card.cardNumber}</th>
                        <td className="px-4 py-3">
                          {CARD_STATUS_LABELS[card.status]}
                          <span className="mt-0.5 block text-xs text-kapur-500">{CARD_STATUS_TEXT[card.status]}</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">{formatDay(card.validFrom)} – {formatDay(card.validUntil)}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            className={buttonClass.row}
                            aria-label={`Ubah KTA ${card.cardNumber}`}
                            onClick={() => { setFlash(null); setCardTarget({ mode: "edit", card }); }}
                          >
                            Ubah
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="penempatan-jukir" className="rounded-card border border-kapur-200 bg-kapur-0 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 id="penempatan-jukir" className="text-base font-semibold text-kapur-900">Penempatan</h2>
              <button
                type="button"
                className={buttonClass.secondary}
                disabled={locations.status !== "success" || report.isActive === false || openPlacement !== null}
                onClick={() => {
                  setFlash(null);
                  setPlacementTarget({ mode: "create", locations: locations.data?.data ?? [] });
                }}
              >
                Tempatkan
              </button>
            </div>
            <p className="mt-2 text-xs text-kapur-500">{PLACEMENT_RULES_TEXT}</p>
            {report.isActive === false && (
              <p className="mt-2 text-xs text-st-ditinjau-fg">Profil nonaktif, jadi penempatan baru tidak dapat dibuat sampai profil diaktifkan.</p>
            )}
            {openPlacement && (
              <p className="mt-2 text-xs text-kapur-500">
                Satu penempatan masih berjalan. Akhiri dulu sebelum membuat penempatan baru.
              </p>
            )}
            {placements.status === "loading" && <LoadingState label="Memuat penempatan…" headingLevel={3} />}
            {placements.status === "error" && <ApiErrorState error={placements.error} onRetry={placements.reload} headingLevel={3} />}
            {placements.status === "success" && placementRows.length === 0 && (
              <EmptyState title="Belum ada penempatan">Jukir ini belum pernah ditempatkan.</EmptyState>
            )}
            {placements.status === "success" && placementRows.length > 0 && (
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full divide-y divide-kapur-200 text-sm">
                  <caption className="sr-only">Riwayat penempatan jukir</caption>
                  <thead className="bg-kapur-25 text-left text-kapur-700">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Lokasi</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Mulai</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Berakhir</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-kapur-200">
                    {placementRows.map((placement) => (
                      <tr key={placement.id}>
                        <th scope="row" className="px-4 py-3 text-left font-medium text-kapur-900">
                          {locationName(placement.locationId)}
                        </th>
                        <td className="whitespace-nowrap px-4 py-3">{formatDateTime(placement.startAt)}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {placement.endAt ? formatDateTime(placement.endAt) : (
                            <span className="font-medium text-st-selesai-fg">Masih berjalan</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {!placement.endAt && (
                            <button
                              type="button"
                              className={buttonClass.row}
                              aria-label={`Akhiri penempatan di ${locationName(placement.locationId)}`}
                              onClick={() => {
                                setFlash(null);
                                setPlacementTarget({ mode: "end", placement, locationName: locationName(placement.locationId) });
                              }}
                            >
                              Akhiri
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      <AttendantProfileDialog
        target={profileTarget}
        onClose={() => setProfileTarget(null)}
        onCreate={() => undefined}
        onUpdate={askProfileUpdate}
      />
      <AttendantCardDialog
        target={cardTarget}
        onClose={() => setCardTarget(null)}
        onCreate={askCardCreate}
        onUpdate={(body) => {
          const card = cardTarget?.mode === "edit" ? cardTarget.card : null;
          if (card) askCardUpdate(card, body);
        }}
      />
      <AttendantPlacementDialog
        target={placementTarget}
        onClose={() => setPlacementTarget(null)}
        onCreate={askPlacementCreate}
        onEnd={(placementId, endAt) => {
          const placement = placementTarget?.mode === "end" ? placementTarget.placement : null;
          if (placement && placement.id === placementId) askPlacementEnd(placement, endAt);
        }}
      />
      {confirmAction.dialog}
    </>
  );
}
