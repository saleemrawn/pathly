import {
  EMPLOYMENT_TYPES,
  jobInputSchema,
  SALARY_PERIODS,
  EXPERIENCE_LEVELS,
  WORK_ARRANGEMENTS,
  type Job,
  type JobInput,
} from '@pathly/shared';
import { z } from 'zod';

/** The first choice of every list, for a detail the posting does not state. */
const NOT_STATED = z.literal('');

/** What the fields of the form hold: text as it was typed. */
const formValuesSchema = z.object({
  title: z.string(),
  company: z.string(),
  description: z.string(),
  locations: z.string(),
  remoteEligibility: z.string(),
  workArrangement: z.enum(WORK_ARRANGEMENTS).or(NOT_STATED),
  employmentType: z.enum(EMPLOYMENT_TYPES).or(NOT_STATED),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).or(NOT_STATED),
  salaryMin: z.string(),
  salaryMax: z.string(),
  salaryCurrency: z.string(),
  salaryPeriod: z.enum(SALARY_PERIODS).or(NOT_STATED),
  postedOn: z.string(),
  applyUrl: z.string(),
});

export type JobFormValues = z.infer<typeof formValuesSchema>;

export const EMPTY_JOB_FORM: JobFormValues = Object.freeze({
  title: '',
  company: '',
  description: '',
  locations: '',
  remoteEligibility: '',
  workArrangement: '',
  employmentType: '',
  experienceLevel: '',
  salaryMin: '',
  salaryMax: '',
  salaryCurrency: '',
  salaryPeriod: '',
  postedOn: '',
  applyUrl: '',
});

/** Reads the form as a job, then checks it with the same rules as the API. */
export const jobFormSchema = formValuesSchema.transform(toJobInput).pipe(jobInputSchema);

function toJobInput(values: JobFormValues): JobInput {
  return {
    title: values.title,
    company: values.company,
    description: values.description,
    locations: toLines(values.locations),
    remoteEligibility: toLines(values.remoteEligibility),
    workArrangement: values.workArrangement || null,
    employmentType: values.employmentType || null,
    experienceLevel: values.experienceLevel || null,
    salaryMin: toAmount(values.salaryMin),
    salaryMax: toAmount(values.salaryMax),
    salaryCurrency: values.salaryCurrency || null,
    salaryPeriod: values.salaryPeriod || null,
    postedOn: values.postedOn || null,
    applyUrl: values.applyUrl.trim() || null,
  };
}

function toLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

/** Digits, or groups of three separated by commas or spaces, then up to two decimal places. */
const AMOUNT = /^(\d+|\d{1,3}([, ]\d{3})+)(\.\d{1,2})?$/;

/** Anything unclear becomes NaN, which the schema refuses, instead of a guess at the amount. */
function toAmount(text: string): number | null {
  const amount = text.trim();
  if (amount === '') return null;
  return AMOUNT.test(amount) ? Number(amount.replace(/[, ]/g, '')) : NaN;
}

/** Fills the form with a saved job. */
export function toFormValues(job: Job): JobFormValues {
  return {
    title: job.title,
    company: job.company,
    description: job.description ?? '',
    locations: job.locations.join('\n'),
    remoteEligibility: job.remoteEligibility.join('\n'),
    workArrangement: job.workArrangement ?? '',
    employmentType: job.employmentType ?? '',
    experienceLevel: job.experienceLevel ?? '',
    salaryMin: job.salaryMin?.toString() ?? '',
    salaryMax: job.salaryMax?.toString() ?? '',
    salaryCurrency: job.salaryCurrency ?? '',
    salaryPeriod: job.salaryPeriod ?? '',
    postedOn: job.postedOn ?? '',
    applyUrl: job.applyUrl ?? '',
  };
}
