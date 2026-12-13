// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePolling } from "./usePolling";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const INTERVAL_MS = 1000;
type Loader = (signal: AbortSignal) => Promise<unknown>;
type Polled = ReturnType<typeof usePolling<unknown>>;

/** Harness minimal: React 19 `createRoot`, tanpa pustaka pengujian. */
function mount(initialLoader: Loader) {
  const holder = { current: initialLoader };
  const out: { current: Polled | null } = { current: null };
  const root = createRoot(document.createElement("div"));
  function Probe() {
    out.current = usePolling(holder.current, { intervalMs: INTERVAL_MS });
    return null;
  }
  act(() => { root.render(createElement(Probe)); });
  return {
    result(): Polled {
      if (!out.current) throw new Error("hook not mounted");
      return out.current;
    },
    unmount() { act(() => root.unmount()); },
  };
}

const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(0); });
const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("usePolling (peta publik)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibility("visible");
  });
  afterEach(() => {
    vi.useRealTimers();
    setVisibility("visible");
  });

  it("memuat sekarang lalu menyegarkan setiap interval", async () => {
    const loader = vi.fn<Loader>(async () => ({ markers: [] }));
    mount(loader);
    await flush();
    expect(loader).toHaveBeenCalledTimes(1);
    await tick(INTERVAL_MS);
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("berhenti menyegarkan saat tab disembunyikan dan menyegarkan lagi saat tab kembali", async () => {
    const loader = vi.fn<Loader>(async () => ({ markers: [] }));
    mount(loader);
    await flush();
    expect(loader).toHaveBeenCalledTimes(1);

    setVisibility("hidden");
    await tick(INTERVAL_MS * 3);
    expect(loader).toHaveBeenCalledTimes(1);

    setVisibility("visible");
    await tick(0);
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("tidak menumpuk request ketika satu request lambat", async () => {
    let release: (() => void) | null = null;
    const loader = vi.fn<Loader>(() => new Promise((resolve) => {
      release = () => resolve({ markers: [] });
    }));
    mount(loader);
    await flush();
    expect(loader).toHaveBeenCalledTimes(1);

    // Tiga interval lewat selama request pertama belum selesai.
    await tick(INTERVAL_MS * 3);
    expect(loader).toHaveBeenCalledTimes(1);

    await act(async () => { release?.(); await Promise.resolve(); });
    await tick(INTERVAL_MS);
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("membuang timer saat komponen dilepas", async () => {
    const loader = vi.fn<Loader>(async () => ({ markers: [] }));
    const harness = mount(loader);
    await flush();
    harness.unmount();
    await tick(INTERVAL_MS * 5);
    expect(loader).toHaveBeenCalledTimes(1);
  });
});
