import { useCallback, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog } from "../components/ConfirmDialog";

export interface ConfirmActionRequest {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  tone?: "default" | "danger";
  /** Performs the request and resolves to the success message. Only called after confirmation. */
  run: () => Promise<string>;
}

/**
 * Confirmation flow shared by every mutation: ask → confirm → run once → report.
 * A ref blocks double submission even before the pending state re-renders.
 * Success is reported only after the request resolves.
 */
export function useConfirmAction(onSuccess: (message: string) => void) {
  const [request, setRequest] = useState<ConfirmActionRequest | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const pendingRef = useRef(false);

  const ask = useCallback((next: ConfirmActionRequest) => {
    if (pendingRef.current) return;
    setError(null);
    setRequest(next);
  }, []);

  const cancel = useCallback(() => {
    if (pendingRef.current) return;
    setRequest(null);
    setError(null);
  }, []);

  const confirm = useCallback(async () => {
    if (!request || pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const message = await request.run();
      setRequest(null);
      onSuccess(message);
    } catch (err) {
      setError(err);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }, [request, onSuccess]);

  const dialog = (
    <ConfirmDialog
      open={request !== null}
      title={request?.title ?? ""}
      confirmLabel={request?.confirmLabel ?? "Lanjutkan"}
      tone={request?.tone}
      pending={pending}
      error={error}
      onConfirm={() => void confirm()}
      onCancel={cancel}
    >
      {request?.description}
    </ConfirmDialog>
  );

  return { ask, dialog, pending };
}
