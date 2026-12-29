import { Button, ConfirmDialog, Modal } from '@/shared/ui';

interface LeaveDialogProps {
  /** Changes that are already on their way to the server can no longer be discarded. */
  isSaving: boolean;
  onStay: () => void;
  onLeave: () => void;
}

/** Shown when the user tries to leave a form whose changes are not saved yet. */
export function LeaveDialog({ isSaving, onStay, onLeave }: LeaveDialogProps) {
  if (isSaving) {
    return (
      <Modal
        title="Still saving…"
        description="Pathly will leave this page as soon as the job is saved."
        onCancel={onStay}
      >
        <div className="mt-6 flex justify-end">
          <Button variant="secondary" onClick={onStay}>
            Stay here
          </Button>
        </div>
      </Modal>
    );
  }
  return (
    <ConfirmDialog
      title="Discard your changes?"
      confirmLabel="Discard"
      cancelLabel="Keep editing"
      onConfirm={onLeave}
      onCancel={onStay}
    >
      What you typed on this page has not been saved.
    </ConfirmDialog>
  );
}
