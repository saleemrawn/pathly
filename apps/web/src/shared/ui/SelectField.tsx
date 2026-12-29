import type { ComponentPropsWithRef } from 'react';
import { FormField, type FieldProps } from './FormField';

export interface SelectOption {
  value: string;
  label: string;
}

type SelectFieldProps = FieldProps &
  Omit<ComponentPropsWithRef<'select'>, 'id' | 'children' | keyof FieldProps> & {
    options: readonly SelectOption[];
    /** The first choice, for no value. */
    emptyLabel: string;
  };

/** A labelled list to choose one value from, or none. */
export function SelectField({
  label,
  required,
  error,
  hint,
  className,
  options,
  emptyLabel,
  ...selectProps
}: SelectFieldProps) {
  return (
    <FormField {...{ label, required, error, hint, className }}>
      {(control) => (
        <select {...selectProps} {...control}>
          <option value="">{emptyLabel}</option>
          {options.map(({ value, label: optionLabel }) => (
            <option key={value} value={value}>
              {optionLabel}
            </option>
          ))}
        </select>
      )}
    </FormField>
  );
}
