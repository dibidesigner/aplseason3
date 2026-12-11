import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Display";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ open, title, description, confirmLabel = "Confirm", cancelLabel = "Cancel", onConfirm, onCancel }: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="ui-dialog-backdrop">
      <Card aria-labelledby="confirm-dialog-title" aria-modal="true" className="ui-dialog" role="dialog">
        <h2 id="confirm-dialog-title">{title}</h2>
        <p>{description}</p>
        <div className="ui-dialog__actions">
          <Button onClick={onCancel} variant="outline">{cancelLabel}</Button>
          <Button onClick={onConfirm} variant="danger">{confirmLabel}</Button>
        </div>
      </Card>
    </div>
  );
}

interface AlertDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  closeLabel?: string;
  onClose: () => void;
}

export function AlertDialog({ open, title, children, closeLabel = "Close", onClose }: AlertDialogProps) {
  if (!open) return null;

  return (
    <div className="ui-dialog-backdrop">
      <Card aria-labelledby="alert-dialog-title" aria-modal="true" className="ui-dialog" role="alertdialog">
        <h2 id="alert-dialog-title">{title}</h2>
        <div>{children}</div>
        <div className="ui-dialog__actions"><Button onClick={onClose}>{closeLabel}</Button></div>
      </Card>
    </div>
  );
}
