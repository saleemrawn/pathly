import type { ComponentPropsWithRef } from 'react';
import { FormField, type FieldProps } from './FormField';

type TextFieldProps = FieldProps & Omit<ComponentPropsWithRef<'input'>, 'id' | keyof FieldProps>;

/** A labelled input on one line. */
export function TextField({
  label,
  required,
  error,
  hint,
  className,
  ...inputProps
}: TextFieldProps) {
  return (
    <FormField {...{ label, required, error, hint, className }}>
      {(control) => <input {...inputProps} {...control} />}
    </FormField>
  );
}
