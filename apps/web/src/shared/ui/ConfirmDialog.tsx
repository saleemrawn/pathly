import type { ReactNode } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import { ProblemMessage } from './ProblemMessage';

interface ConfirmDialogProps {
  title: string;
  /** What will happen. */
  children: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** True while the action runs: the dialog then stays open. */
  isBusy?: boolean;
  error?: Error | null;
}

/** Asks before something that loses data. The safe choice comes first, so it has the focus. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  isBusy = false,
  error = null,
}: ConfirmDialogProps) {
  return (
    <Modal title={title} description={children} onCancel={onCancel} isBusy={isBusy}>
      <ProblemMessage error={error} className="mt-4" />
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" isBusy={isBusy} onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant="danger" isBusy={isBusy} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
