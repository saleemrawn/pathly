import { useId, useLayoutEffect, useRef, type ReactNode, type SyntheticEvent } from 'react';

interface ModalProps {
  title: string;
  /** Read out together with the title. */
  description: ReactNode;
  /** The buttons. The first one gets the focus. */
  children: ReactNode;
  /** Called when the user presses Escape. */
  onCancel: () => void;
  /** Keeps the dialog open while something runs that cannot be stopped. */
  isBusy?: boolean;
}

/**
 * A dialog that is open while it is rendered. It is a native one, so the browser keeps the focus
 * inside, starts on the first button, and returns the focus afterwards.
 */
export function Modal({ title, description, children, onCancel, isBusy = false }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();

  // A layout effect, because its cleanup runs while the dialog is still on the page. Closing it
  // then is what returns the focus.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const handleEscape = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!isBusy) onCancel();
  };

  // Some browsers close it on a second Escape without asking.
  const handleClose = ({ currentTarget: dialog }: SyntheticEvent<HTMLDialogElement>) => {
    if (dialog.open) return;
    if (isBusy) dialog.showModal();
    else onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={handleEscape}
      onClose={handleClose}
      className="m-auto w-[calc(100%-2.5rem)] max-w-md rounded-xl border border-line bg-surface p-6 text-ink backdrop:bg-black/50"
    >
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        {title}
      </h2>
      <div id={`${id}-description`} className="mt-2 wrap-anywhere text-ink-muted">
        {description}
      </div>
      {children}
    </dialog>
  );
}
