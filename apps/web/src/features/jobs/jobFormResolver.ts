import { zodResolver } from '@hookform/resolvers/zod';
import type { JobInput } from '@pathly/shared';
import type { Resolver } from 'react-hook-form';
import { jobFormSchema, type JobFormValues } from './jobForm';

type JobFormResolver = Resolver<JobFormValues, unknown, JobInput>;

/** Not a date, so the schema refuses it. */
const HALF_TYPED = 'half typed';

const checkValues: JobFormResolver = zodResolver(jobFormSchema);

/**
 * Checks the form. A date field that is only half filled in reports no value at all, so without
 * this the date would be dropped without a word.
 */
export const jobFormResolver: JobFormResolver = (values, context, options) => {
  const dateField = options.fields.postedOn?.ref;
  const isHalfTyped = dateField instanceof HTMLInputElement && dateField.validity.badInput;
  const checked = isHalfTyped ? { ...values, postedOn: HALF_TYPED } : values;
  return checkValues(checked, context, options);
};
