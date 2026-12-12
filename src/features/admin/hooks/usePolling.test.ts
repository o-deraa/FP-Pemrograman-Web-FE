// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePolling } from "./usePolling";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const INTERVAL_MS = 1000;

type Loader = (signal: AbortSignal) => Promise<unknown>;
type Polled = ReturnType<typeof usePolling<unknown>>;

/** Minimal harness: React 19 `createRoot` plus a swappable loader, no test library. */
function mount(initialLoader: Loader) {
  const holder = { current: initialLoader };
  const out: { current: Polled | null } = { current: null };
  const root = createRoot(document.createElement("div"));

  function Probe() {
    out.current = usePolling(holder.current, { intervalMs: INTERVAL_MS });
    return null;
  }
  const render = () => act(() => { root.render(createElement(Probe)); });

  render();
  return {
    result(): Polled {
      if (!out.current) throw new Error("hook not mounted");
      return out.current;
    },
    useLoader(next: Loader) {
      holder.current = next;
      render();
    },
    unmount() {
      act(() => root.unmount());
    },
  };
}

/** Lets the 0 ms first-run timer and its promise settle. */
const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(0); });
const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("usePolling", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibility("visible");
  });
  afterEach(() => {
    vi.useRealTimers();
    setVisibility("visible");
  });

  it("loads at once and again after every interval", async () => {
    const loader = vi.fn(async () => "x");
    const view = mount(loader);

    await flush();
    expect(loader).toHaveBeenCalledTimes(1);
    expect(view.result().data).toBe("x");

    await tick(INTERVAL_MS);
    expect(loader).toHaveBeenCalledTimes(2);
    await tick(INTERVAL_MS);
    expect(loader).toHaveBeenCalledTimes(3);

    view.unmount();
  });

  it("does not ask again while a request is still running", async () => {
    let release: (value: unknown) => void = () => {};
    const loader = vi.fn(() => new Promise<unknown>((resolve) => { release = resolve; }));
    const view = mount(loader);

    await flush();
    expect(loader).toHaveBeenCalledTimes(1);

    await tick(INTERVAL_MS * 5);
    expect(loader).toHaveBeenCalledTimes(1);

    await act(async () => { release("slow"); await Promise.resolve(); });
    expect(view.result().data).toBe("slow");

    await tick(INTERVAL_MS);
    expect(loader).toHaveBeenCalledTimes(2);

    view.unmount();
  });

  it("stops sending requests while the tab is hidden and refreshes on return", async () => {
    const loader = vi.fn(async () => "x");
    const view = mount(loader);
    await flush();
    expect(loader).toHaveBeenCalledTimes(1);

    setVisibility("hidden");
    await tick(INTERVAL_MS * 10);
    expect(loader).toHaveBeenCalledTimes(1);

    setVisibility("visible");
    await flush();
    expect(loader).toHaveBeenCalledTimes(2);

    view.unmount();
  });

  it("aborts the request and the timer when it unmounts", async () => {
    let signal: AbortSignal | undefined;
    const loader = vi.fn(async (request: AbortSignal) => { signal = request; return "x"; });
    const view = mount(loader);

    await flush();
    expect(signal?.aborted).toBe(false);

    view.unmount();
    expect(signal?.aborted).toBe(true);

    await tick(INTERVAL_MS * 5);
    setVisibility("hidden");
    setVisibility("visible");
    await flush();
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("ignores the answer of a request that a filter change replaced", async () => {
    let releaseOld: (value: unknown) => void = () => {};
    const oldLoader = vi.fn(() => new Promise<unknown>((resolve) => { releaseOld = resolve; }));
    const newLoader = vi.fn(async () => "new");
    const view = mount(oldLoader);

    await flush();
    expect(oldLoader).toHaveBeenCalledTimes(1);

    view.useLoader(newLoader);
    await flush();
    expect(view.result().data).toBe("new");

    // The old request finishes late; it must not replace the new points.
    await act(async () => { releaseOld("old"); await Promise.resolve(); });
    expect(view.result().data).toBe("new");

    view.unmount();
  });
});
