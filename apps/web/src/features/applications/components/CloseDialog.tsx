import { CLOSE_REASONS, type CloseReason } from '@pathly/shared';
import { Button, Modal, ProblemMessage } from '@/shared/ui';
import { CLOSE_REASON_LABELS } from '@/shared/utils/statusLabels';

interface CloseDialogProps {
  onClose: (reason: CloseReason) => void;
  onCancel: () => void;
  isBusy: boolean;
  error: Error | null;
}

/** Asks how an application ended. */
export function CloseDialog({ onClose, onCancel, isBusy, error }: CloseDialogProps) {
  return (
    <Modal
      title="Close this application?"
      description="Choose how it ended. You can reopen it later."
      onCancel={onCancel}
      isBusy={isBusy}
    >
      <ProblemMessage error={error} className="mt-4" />
      <div className="mt-6 flex flex-col gap-3">
        {CLOSE_REASONS.map((reason) => (
          <Button key={reason} variant="secondary" isBusy={isBusy} onClick={() => onClose(reason)}>
            {CLOSE_REASON_LABELS[reason]}
          </Button>
        ))}
      </div>
      <div className="mt-6 flex justify-end">
        <Button variant="secondary" isBusy={isBusy} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </Modal>
  );
}
