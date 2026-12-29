import type { JobInput } from '@pathly/shared';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { SelectField, TextAreaField, TextField, type SelectOption } from '@/shared/ui';
import type { JobFormValues } from '../jobForm';
import {
  EMPLOYMENT_TYPE_LABELS,
  SALARY_PERIOD_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  WORK_ARRANGEMENT_LABELS,
} from '../labels';

const NOT_STATED = 'Not stated';
const PLACES_ROWS = 2;
const DESCRIPTION_ROWS = 12;

const toOptions = (labels: Readonly<Record<string, string>>): SelectOption[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const currencyNames = new Intl.DisplayNames('en', { type: 'currency' });
const CURRENCY_OPTIONS: readonly SelectOption[] = Intl.supportedValuesOf('currency').map(
  (code) => ({ value: code, label: `${code} – ${currencyNames.of(code) ?? code}` }),
);

type JobFormApi = UseFormReturn<JobFormValues, unknown, JobInput>;

/** Connects a field to the form. `deps` are other fields to check again when this one changes. */
function useField({ register, formState: { errors } }: JobFormApi) {
  return (name: keyof JobFormValues, deps: (keyof JobFormValues)[] = []) => ({
    ...register(name, { deps }),
    error: errors[name]?.message,
  });
}

function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-lg font-semibold">{title}</legend>
      <div className="mt-3 grid items-start gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function BasicFields({ form }: { form: JobFormApi }) {
  const field = useField(form);
  return (
    <FieldGroup title="The job">
      <TextField label="Job title" required autoComplete="off" {...field('title')} />
      <TextField label="Company" required autoComplete="off" {...field('company')} />
      <TextField label="Link to the posting" type="url" autoComplete="off" {...field('applyUrl')} />
      <TextField label="Date posted" type="date" {...field('postedOn')} />
      <SelectField
        label="Employment type"
        emptyLabel={NOT_STATED}
        options={toOptions(EMPLOYMENT_TYPE_LABELS)}
        {...field('employmentType')}
      />
      <SelectField
        label="Experience level"
        emptyLabel={NOT_STATED}
        options={toOptions(EXPERIENCE_LEVEL_LABELS)}
        {...field('experienceLevel')}
      />
    </FieldGroup>
  );
}

function PlaceFields({ form }: { form: JobFormApi }) {
  const field = useField(form);
  return (
    <FieldGroup title="Place">
      <SelectField
        label="Work arrangement"
        emptyLabel={NOT_STATED}
        options={toOptions(WORK_ARRANGEMENT_LABELS)}
        className="sm:col-span-2"
        {...field('workArrangement')}
      />
      <TextAreaField
        label="Locations"
        hint="One on each line, such as Berlin, Germany"
        rows={PLACES_ROWS}
        {...field('locations')}
      />
      <TextAreaField
        label="Remote workers can live in"
        hint="One on each line, such as EU"
        rows={PLACES_ROWS}
        {...field('remoteEligibility')}
      />
    </FieldGroup>
  );
}

function SalaryFields({ form }: { form: JobFormApi }) {
  const field = useField(form);
  return (
    <FieldGroup title="Salary">
      <TextField
        label="Minimum"
        inputMode="decimal"
        autoComplete="off"
        {...field('salaryMin', ['salaryMax'])}
      />
      <TextField label="Maximum" inputMode="decimal" autoComplete="off" {...field('salaryMax')} />
      <SelectField
        label="Currency"
        emptyLabel={NOT_STATED}
        options={CURRENCY_OPTIONS}
        {...field('salaryCurrency')}
      />
      <SelectField
        label="Per"
        emptyLabel={NOT_STATED}
        options={toOptions(SALARY_PERIOD_LABELS)}
        {...field('salaryPeriod')}
      />
    </FieldGroup>
  );
}

/** The fields of a job. Their order here is also the order in which errors get the focus. */
export function JobFields({ form }: { form: JobFormApi }) {
  const field = useField(form);
  return (
    <>
      <BasicFields form={form} />
      <PlaceFields form={form} />
      <SalaryFields form={form} />
      <TextAreaField label="Description" rows={DESCRIPTION_ROWS} {...field('description')} />
    </>
  );
}
