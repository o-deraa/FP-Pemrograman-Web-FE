import type { ReactNode } from "react";
import { AdminDialog } from "./AdminDialog";
import { InlineAlert } from "./InlineAlert";
import { buttonClass } from "./ui";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  tone?: "default" | "danger";
  pending: boolean;
  /** Error from the last attempt; the dialog stays open so the admin can retry or cancel. */
  error?: unknown;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Last step before any request that changes data. Both buttons lock while pending. */
export function ConfirmDialog({
  open, title, children, confirmLabel, tone = "default", pending, error, onConfirm, onCancel,
}: ConfirmDialogProps) {
  return (
    <AdminDialog open={open} title={title} onClose={onCancel} dismissible={!pending}>
      <div className="text-sm text-slate-700">{children}</div>
      {error !== undefined && error !== null && <InlineAlert error={error} />}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" className={buttonClass.secondary} onClick={onCancel} disabled={pending}>
          Batal
        </button>
        <button
          type="button"
          className={tone === "danger" ? buttonClass.danger : buttonClass.primary}
          onClick={onConfirm}
          disabled={pending}
          aria-busy={pending || undefined}
        >
          {pending ? "Menyimpan…" : confirmLabel}
        </button>
      </div>
    </AdminDialog>
  );
}
