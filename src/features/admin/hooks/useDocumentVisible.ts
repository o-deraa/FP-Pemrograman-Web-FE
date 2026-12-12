import { useSyncExternalStore } from "react";

/** Tracks `document.visibilityState`, so a page can say when auto refresh is paused. */
export function useDocumentVisible(): boolean {
  const subscribe = (onChange: () => void) => {
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  };
  const getSnapshot = () => document.visibilityState !== "hidden";
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}
