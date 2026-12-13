import { describe, expect, it } from "vitest";
import { toPublicKtaStatus, toPublicStatus } from "./publicStatus";

describe("toPublicStatus", () => {
  it("maps published internal statuses to simplified public statuses", () => {
    expect(toPublicStatus("TERVERIFIKASI")).toBe("TERVERIFIKASI");
    expect(toPublicStatus("DITUGASKAN")).toBe("DITANGANI");
    expect(toPublicStatus("DITINDAKLANJUTI")).toBe("DITANGANI");
    expect(toPublicStatus("SELESAI")).toBe("SELESAI");
  });

  it("hides non-public and rejected statuses", () => {
    expect(toPublicStatus("DIAJUKAN")).toBeNull();
    expect(toPublicStatus("DITINJAU")).toBeNull();
    expect(toPublicStatus("DITOLAK")).toBeNull();
  });
});

describe("toPublicKtaStatus", () => {
  it("maps AKTIF, expired AKTIF, DIBEKUKAN, DICABUT, and DUPLIKAT", () => {
    expect(toPublicKtaStatus("AKTIF", "2099-12-31")).toBe("AKTIF");
    expect(toPublicKtaStatus("AKTIF", "2020-01-01")).toBe("KEDALUWARSA");
    expect(toPublicKtaStatus("DIBEKUKAN")).toBe("TIDAK_VALID");
    expect(toPublicKtaStatus("DICABUT")).toBe("TIDAK_VALID");
    expect(toPublicKtaStatus("DUPLIKAT")).toBe("TIDAK_VALID");
    expect(toPublicKtaStatus(null)).toBeNull();
  });
});
