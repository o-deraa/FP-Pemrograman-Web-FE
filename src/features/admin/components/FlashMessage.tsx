import { buttonClass } from "./ui";

/**
 * Success message after a confirmed mutation. The `status` region is always in the
 * DOM so screen readers announce new text when it appears.
 */
export function FlashMessage({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  return (
    <div role="status" aria-live="polite">
      {message && (
        <div className="flex items-start justify-between gap-3 rounded-card border border-mangrove bg-mangrove-tint px-4 py-3 text-sm text-mangrove">
          <p><strong className="font-semibold">Berhasil.</strong> {message}</p>
          <button type="button" className={buttonClass.ghost} onClick={onDismiss}>
            Tutup<span className="sr-only"> pesan</span>
          </button>
        </div>
      )}
    </div>
  );
}
