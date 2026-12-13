import { useEffect, useId, useRef, type ReactNode } from "react";

interface AdminDialogProps {
  open: boolean;
  title: string;
  /** Called on Escape when `dismissible`, and by the dialog's own close controls. */
  onClose: () => void;
  /** Set to false while a request is pending, so Escape cannot close the dialog. */
  dismissible?: boolean;
  /**
   * `drawer` slides the same native dialog in from the right, for the master data forms.
   * `wide` is a centred split-view dialog for the publication editor.
   */
  variant?: "dialog" | "drawer" | "wide";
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
    ? "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(560px,100vw)] rounded-none border-l border-rule shadow-card"
    : variant === "wide"
      ? "m-auto w-[min(48rem,calc(100vw-2rem))] max-w-3xl rounded-dialog border border-rule p-0 shadow-card"
      : "m-auto max-h-[90vh] w-[min(34rem,calc(100vw-2rem))] rounded-dialog border border-rule p-0 shadow-card";

  const body = variant === "wide" ? children : (
    <div className="p-6">
      <h2 id={titleId} className="font-display text-lg font-semibold text-ink">{title}</h2>
      <div className="mt-3 break-words">{children}</div>
    </div>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onClose();
      }}
      className={`${shell} bg-surface p-0 text-ink backdrop:bg-asphalt/60 ${variant === "wide" ? "overflow-hidden" : "overflow-y-auto"}`}
    >
      {open && (
        <>
          {variant === "wide" && (
            <h2 id={titleId} className="sr-only">{title}</h2>
          )}
          {body}
        </>
      )}
    </dialog>
  );
}
