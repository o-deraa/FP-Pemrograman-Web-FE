import { useCallback, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ApiRequestError } from "../../../../api/client";
import type { AttendantCard, AttendantPlacement } from "../../../../types/api";
import type { AdminGateway } from "../../api/gateway";
import { useAdminGateway } from "../../api/GatewayContext";
import type { CreateCardBody, CreatePlacementBody, UpdateAttendantBody, UpdateCardBody } from "../../api/types";
import { AdminPageHeader } from "../../components/AdminPageHeader";
import { ActiveBadge, CardStatusBadge } from "../../components/badges";
import { Card, CardShell } from "../../components/cards";
import { FlashMessage } from "../../components/FlashMessage";
import { ApiErrorState, EmptyState, GatewayMissingState, LoadingState } from "../../components/states";
import { buttonClass, cardHeaderClass, codeClass, tdClass, thClass } from "../../components/ui";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { ADMIN_PATHS } from "../../paths";
import { formatDateTime, formatDay } from "../../utils/format";
import { AttendantCardDialog, AttendantPlacementDialog, AttendantProfileDialog, type CardTarget, type PlacementTarget, type ProfileTarget } from "./AttendantDialogs";
import { CARD_NUMBER_NOTE, CARD_STATUS_LABELS, CARD_STATUS_TEXT, PLACEMENT_NOTE } from "./attendantText";

export function AttendantDetailPage() {
  const gateway = useAdminGateway();
  const { id = "" } = useParams();
  if (!gateway) {
    return (
      <>
        <AdminPageHeader title="Detail juru parkir" description="Profil, KTA, dan penempatan juru parkir simulasi." />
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
  const latestCard = cardRows[0] ?? null;

  function askProfileUpdate(body: UpdateAttendantBody) {
    if (!report) return;
    confirmAction.ask({
      title: "Simpan perubahan profil?",
      confirmLabel: body.isActive === false ? "Simpan dan nonaktifkan" : "Simpan perubahan",
      tone: body.isActive === false ? "danger" : "default",
      description: (
        <>
          <p>Perubahan pada juru parkir <strong>{report.name}</strong>:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {body.name !== undefined && <li>Nama: {report.name} → <strong>{body.name}</strong></li>}
            {body.isActive !== undefined && (
              <li>Status profil: {report.isActive ? "Aktif" : "Nonaktif"} → <strong>{body.isActive ? "Aktif" : "Nonaktif"}</strong></li>
            )}
          </ul>
          {body.isActive === false && (
            <p className="mt-2">KTA, penempatan, dan riwayat laporan tetap tersimpan. Juru parkir nonaktif tidak dapat ditempatkan baru.</p>
          )}
        </>
      ),
      run: async () => {
        const res = await gateway.attendants.update(report.id, body);
        return `Juru parkir "${res.data.name}" diperbarui.`;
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
      title: "Tempatkan juru parkir?",
      confirmLabel: "Tempatkan",
      description: (
        <>
          <p><strong>{report.name}</strong> akan ditempatkan di <strong>{location?.name ?? "lokasi terpilih"}</strong>.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Mulai: {formatDateTime(body.startAt)}</li>
            <li>Penempatan dibuat terbuka, tanpa tanggal akhir.</li>
          </ul>
          <p className="mt-2">Penempatan dibuat terbuka, tanpa tanggal akhir. Juru parkir nonaktif, lokasi tidak resmi aktif, atau KTA tidak berlaku akan ditolak server.</p>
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
        title={report ? report.name : "Detail juru parkir"}
        description={report ? report.code : "Profil, KTA, dan penempatan juru parkir simulasi."}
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
        <div className="grid gap-6 lg:grid-cols-3">
          <Card
            id="profil-jukir"
            title="Profil"
            className="lg:col-span-2"
            actions={(
              <button
                type="button"
                className={buttonClass.secondary}
                onClick={() => { setFlash(null); setProfileTarget({ mode: "edit", attendant: report }); }}
              >
                Ubah profil
              </button>
            )}
          >
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-ink-muted">Kode juru parkir</dt>
                <dd className="mt-1"><span className={codeClass}>{report.code}</span></dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">Status</dt>
                <dd className="mt-1"><ActiveBadge isActive={report.isActive} /></dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">KTA terbaru</dt>
                <dd className="mt-1">
                  <CardStatusBadge status={report.cardStatus} />
                  {latestCard && (
                    <p className="mt-1.5 text-xs tabular-nums text-ink-muted">
                      Berlaku sampai {formatDay(latestCard.validUntil)} WIB
                    </p>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">Sumber data</dt>
                <dd className="mt-1 text-sm text-ink">{report.sourceType}</dd>
              </div>
            </dl>
          </Card>

          <Card id="penempatan-berjalan" title="Penempatan berjalan">
            {openPlacement ? (
              <>
                <p className="text-sm font-medium text-ink">{locationName(openPlacement.locationId)}</p>
                <p className="mt-1 text-xs text-ink-muted">Mulai {formatDateTime(openPlacement.startAt)}</p>
              </>
            ) : (
              <p className="text-sm text-ink-muted">Belum ada penempatan berjalan.</p>
            )}
          </Card>

          <CardShell className="lg:col-span-3">
            <div className={cardHeaderClass}>
              <div className="min-w-0">
                <h2 id="kta-jukir" className="text-base font-semibold text-ink">KTA</h2>
                <p className="mt-0.5 text-xs text-ink-muted">{CARD_NUMBER_NOTE}</p>
              </div>
              <button
                type="button"
                className={buttonClass.secondary}
                disabled={cards.status !== "success"}
                onClick={() => { setFlash(null); setCardTarget({ mode: "create" }); }}
              >
                Catat KTA
              </button>
            </div>
            <div className="px-5 py-4">
              {cards.status === "loading" && <LoadingState label="Memuat KTA…" headingLevel={3} />}
              {cards.status === "error" && <ApiErrorState error={cards.error} onRetry={cards.reload} headingLevel={3} />}
              {cards.status === "success" && cardRows.length === 0 && (
                <EmptyState title="Belum ada KTA">Catat KTA pertama dengan tombol "Catat KTA".</EmptyState>
              )}
              {cards.status === "success" && cardRows.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-rule text-sm">
                    <caption className="sr-only">Riwayat KTA juru parkir, terbaru lebih dulu</caption>
                    <thead>
                      <tr>
                        <th scope="col" className={thClass}>Nomor</th>
                        <th scope="col" className={thClass}>Status</th>
                        <th scope="col" className={thClass}>Berlaku</th>
                        <th scope="col" className={thClass}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule">
                      {cardRows.map((card) => (
                        <tr key={card.id} className="hover:bg-road-white/60">
                          <th scope="row" className="px-4 py-3.5 text-left align-middle">
                            <span className="font-mono text-xs font-medium text-ink">{card.cardNumber}</span>
                          </th>
                          <td className={tdClass}>
                            {CARD_STATUS_LABELS[card.status]}
                            <span className="mt-0.5 block text-xs text-ink-muted">{CARD_STATUS_TEXT[card.status]}</span>
                          </td>
                          <td className={`${tdClass} whitespace-nowrap`}>{formatDay(card.validFrom)} – {formatDay(card.validUntil)}</td>
                          <td className={tdClass}>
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
            </div>
          </CardShell>

          <CardShell className="lg:col-span-3">
            <div className={cardHeaderClass}>
              <div className="min-w-0">
                <h2 id="penempatan-jukir" className="text-base font-semibold text-ink">Penempatan</h2>
                <p className="mt-0.5 text-xs text-ink-muted">{PLACEMENT_NOTE}</p>
              </div>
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
            <div className="px-5 py-4">
              {report.isActive === false && (
                <p className="mb-3 rounded-control border border-marka bg-marka-tint px-3 py-2 text-xs text-asphalt">
                  Profil nonaktif, jadi penempatan baru tidak dapat dibuat sampai profil diaktifkan.
                </p>
              )}
              {openPlacement && (
                <p className="mb-3 text-xs text-ink-muted">
                  Satu penempatan masih berjalan. Akhiri dulu sebelum membuat penempatan baru.
                </p>
              )}
              {placements.status === "loading" && <LoadingState label="Memuat penempatan…" headingLevel={3} />}
              {placements.status === "error" && <ApiErrorState error={placements.error} onRetry={placements.reload} headingLevel={3} />}
              {placements.status === "success" && placementRows.length === 0 && (
                <EmptyState title="Belum ada penempatan">Juru parkir ini belum pernah ditempatkan.</EmptyState>
              )}
              {placements.status === "success" && placementRows.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-rule text-sm">
                    <caption className="sr-only">Riwayat penempatan juru parkir</caption>
                    <thead>
                      <tr>
                        <th scope="col" className={thClass}>Lokasi</th>
                        <th scope="col" className={thClass}>Mulai</th>
                        <th scope="col" className={thClass}>Berakhir</th>
                        <th scope="col" className={thClass}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule">
                      {placementRows.map((placement) => (
                        <tr key={placement.id} className="hover:bg-road-white/60">
                          <th scope="row" className="px-4 py-3.5 text-left align-middle text-sm font-medium text-ink">
                            {locationName(placement.locationId)}
                          </th>
                          <td className={`${tdClass} whitespace-nowrap`}>{formatDateTime(placement.startAt)}</td>
                          <td className={`${tdClass} whitespace-nowrap`}>
                            {placement.endAt ? formatDateTime(placement.endAt) : (
                              <span className="font-medium text-mangrove">Masih berjalan</span>
                            )}
                          </td>
                          <td className={tdClass}>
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
            </div>
          </CardShell>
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
