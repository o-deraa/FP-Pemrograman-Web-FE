import { useEffect, useId, useRef, type ReactNode } from "react";

interface AdminDialogProps {
  open: boolean;
  title: string;
  /** Called on Escape when `dismissible`, and by the dialog's own close controls. */
  onClose: () => void;
  /** Set to false while a request is pending, so Escape cannot close the dialog. */
  dismissible?: boolean;
  /**
   * `drawer` slides the same native dialog in from the right, for the master data forms
   * (spec 5.1). Confirmation and workflow dialogs stay centred.
   */
  variant?: "dialog" | "drawer";
  children: ReactNode;
}

/**
 * Modal built on native `<dialog>`: focus is trapped, the page behind is inert, and
 * the browser returns focus to the element that opened it. Content is only
 * rendered while open, so forms start fresh each time.
 */
export function AdminDialog({ open, title, onClose, dismissible = true, variant = "dialog", children }: AdminDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    }
    if (!open && dialog.open) {
      dialog.close();
      // Content is unmounted before close(), so the browser's own focus restore
      // does not run reliably; return focus to the opener ourselves.
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener?.isConnected) opener.focus();
    }
  }, [open]);

  const shell = variant === "drawer"
    ? "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(560px,100vw)] rounded-none border-l border-kapur-200 shadow-e3"
    : "m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] rounded-dialog shadow-e3";

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onClose();
      }}
      className={`${shell} overflow-y-auto bg-kapur-0 p-0 text-kapur-900 backdrop:bg-kapur-900/40`}
    >
      {open && (
        <div className="p-5 sm:p-6">
          <h2 id={titleId} className="text-lg font-semibold text-kapur-900">{title}</h2>
          <div className="mt-3 break-words">{children}</div>
        </div>
      )}
    </dialog>
  );
}
