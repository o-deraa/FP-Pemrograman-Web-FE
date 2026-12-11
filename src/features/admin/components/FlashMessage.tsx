import { buttonClass } from "./ui";

/**
 * Success message after a confirmed mutation. The `status` region is always in the
 * DOM so screen readers announce new text when it appears.
 */
export function FlashMessage({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  return (
    <div role="status" aria-live="polite">
      {message && (
        <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
          <p><strong className="font-semibold">Berhasil.</strong> {message}</p>
          <button type="button" className={buttonClass.ghost} onClick={onDismiss}>
            Tutup<span className="sr-only"> pesan</span>
          </button>
        </div>
      )}
    </div>
  );
}
