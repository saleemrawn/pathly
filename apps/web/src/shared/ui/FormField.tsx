import { useId, type ReactNode } from 'react';
import { classNames } from '@/shared/utils/classNames';

export interface FieldProps {
  label: string;
  /** Says "required" beside the label, and to screen readers. */
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
}

/** What a control needs to be labelled and described. */
interface ControlProps {
  id: string;
  required: boolean;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
  className: string;
}

interface FormFieldProps extends FieldProps {
  /** Renders the control with the props that tie it to its label. */
  children: (control: ControlProps) => ReactNode;
}

/** A label, a control, and its error or hint, tied together for screen readers. */
export function FormField({
  label,
  required = false,
  error,
  hint,
  className,
  children,
}: FormFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = classNames(error !== undefined && errorId, hint !== undefined && hintId);

  return (
    <div className={classNames('flex min-w-0 flex-col gap-1', className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {required && <span className="font-normal text-ink-muted"> (required)</span>}
      </label>
      {children({
        id,
        required,
        'aria-invalid': error !== undefined,
        'aria-describedby': describedBy || undefined,
        className: classNames(
          // At least 16 px, or phones zoom in when the field is tapped.
          'w-full rounded-lg border bg-surface px-3 py-2 text-base text-ink',
          error === undefined ? 'border-control' : 'border-danger',
        ),
      })}
      {error !== undefined && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
      {hint !== undefined && (
        <p id={hintId} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
