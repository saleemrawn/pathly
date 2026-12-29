import type { ComponentPropsWithRef } from 'react';
import { FormField, type FieldProps } from './FormField';

type TextAreaFieldProps = FieldProps &
  Omit<ComponentPropsWithRef<'textarea'>, 'id' | keyof FieldProps>;

/** A labelled text box with several lines. */
export function TextAreaField({
  label,
  required,
  error,
  hint,
  className,
  ...textAreaProps
}: TextAreaFieldProps) {
  return (
    <FormField {...{ label, required, error, hint, className }}>
      {(control) => <textarea {...textAreaProps} {...control} />}
    </FormField>
  );
}
