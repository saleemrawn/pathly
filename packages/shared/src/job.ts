import { z } from 'zod';
import { applicationStatusSchema } from './applicationStatus.js';

export const WORK_ARRANGEMENTS = ['remote', 'hybrid', 'onsite'] as const;
export const EMPLOYMENT_TYPES = [
  'fullTime',
  'partTime',
  'contract',
  'temporary',
  'internship',
] as const;
export const EXPERIENCE_LEVELS = [
  'intern',
  'junior',
  'mid',
  'senior',
  'lead',
  'manager',
  'executive',
] as const;
export const SALARY_PERIODS = ['hour', 'day', 'week', 'month', 'year'] as const;

export type WorkArrangement = (typeof WORK_ARRANGEMENTS)[number];
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];
export type SalaryPeriod = (typeof SALARY_PERIODS)[number];

export const JOB_LIMITS = Object.freeze({
  /** Characters in a title, a company or one place. */
  name: 200,
  description: 50_000,
  /** Lines in a list of places. */
  places: 20,
  applyUrl: 2000,
  /** The largest amount the database column holds. */
  salary: 9_999_999_999.99,
});

const DAY_MS = 24 * 60 * 60 * 1000;
/** Catches a year typed with two digits, which a date field turns into the year 26. */
const EARLIEST_POSTED_ON = '2000-01-01';
const HTTP_URL = { protocol: /^https?$/ };

/** PostgreSQL cannot store this character, and would fail with an error nobody could act on. */
const NUL = '\u0000';
const hasNoNul = (text: string) => !text.includes(NUL);
const NUL_MESSAGE = 'Remove the invisible character that came with the pasted text.';

const tooLong = (limit: number) => `Use at most ${limit.toLocaleString('en')} characters.`;

const requiredText = (missing: string) =>
  z
    .string(missing)
    .trim()
    .min(1, missing)
    .max(JOB_LIMITS.name, tooLong(JOB_LIMITS.name))
    .refine(hasNoNul, NUL_MESSAGE);

/** Checked as a whole, so that a form can show one message for the list. */
const placesSchema = z
  .array(z.string().trim())
  .max(JOB_LIMITS.places, `Add at most ${JOB_LIMITS.places} places.`)
  .refine((places) => places.every((place) => place !== ''), 'Remove the empty lines.')
  .refine(
    (places) => places.every((place) => place.length <= JOB_LIMITS.name),
    `Use at most ${JOB_LIMITS.name} characters for each place.`,
  )
  .refine((places) => places.every(hasNoNul), NUL_MESSAGE);

/** In "https://acme.example@evil.example", the part before the @ is only a user name. */
function hasNoUserName(url: string): boolean {
  if (!URL.canParse(url)) return true; // Already refused for not being an address.
  const { username, password } = new URL(url);
  return username === '' && password === '';
}

const salarySchema = z
  .number('Enter a number, such as 50000.')
  .positive('Enter an amount above 0.')
  .max(JOB_LIMITS.salary, 'This amount is too large.')
  .multipleOf(0.01, 'Use at most two decimal places.')
  .nullable();

const isNotInTheFuture = (date: string) =>
  // A day of margin: it can already be tomorrow where the user is, and the server may use UTC.
  date <= new Date(Date.now() + DAY_MS).toISOString().slice(0, EARLIEST_POSTED_ON.length);

/** Null, or an empty list, means the posting does not say. It is never guessed. */
const jobFieldsSchema = z.object({
  title: requiredText('Enter the job title.'),
  company: requiredText('Enter the company.'),
  description: z
    .string()
    .trim()
    .max(JOB_LIMITS.description, tooLong(JOB_LIMITS.description))
    .refine(hasNoNul, NUL_MESSAGE)
    .transform((text) => text || null)
    .nullable(),
  /** Where the job is based. */
  locations: placesSchema,
  /** Where a remote worker may live. */
  remoteEligibility: placesSchema,
  workArrangement: z.enum(WORK_ARRANGEMENTS).nullable(),
  employmentType: z.enum(EMPLOYMENT_TYPES).nullable(),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).nullable(),
  salaryMin: salarySchema,
  salaryMax: salarySchema,
  salaryCurrency: z
    .string()
    .regex(/^[A-Z]{3}$/, 'Use a three-letter code, such as EUR.')
    .nullable(),
  salaryPeriod: z.enum(SALARY_PERIODS).nullable(),
  /** A calendar date without a time, so it is the same day in every time zone. */
  postedOn: z.iso
    .date('Enter the whole date, or clear it.')
    .refine((date) => date >= EARLIEST_POSTED_ON, 'Check the year.')
    .refine(isNotInTheFuture, 'This date is in the future.')
    .nullable(),
  /** Shown as a link, so anything but a web address, such as `javascript:`, is refused. */
  applyUrl: z
    .url({ ...HTTP_URL, error: 'Enter a full web address that starts with https://.' })
    .max(JOB_LIMITS.applyUrl, tooLong(JOB_LIMITS.applyUrl))
    .refine(hasNoUserName, 'Remove the user name before the @ in this address.')
    .refine(hasNoNul, NUL_MESSAGE)
    .nullable(),
});

const salaryRangeSchema = jobFieldsSchema.pick({ salaryMin: true, salaryMax: true });

/** What the user can enter about a job. Every field must be present, because saving replaces all. */
export const jobInputSchema = jobFieldsSchema.refine(
  ({ salaryMin, salaryMax }) => salaryMin === null || salaryMax === null || salaryMin <= salaryMax,
  {
    path: ['salaryMax'],
    error: 'The maximum is lower than the minimum.',
    // Runs even when another field is wrong, so the user sees every problem at once.
    when: ({ value }) => salaryRangeSchema.safeParse(value).success,
  },
);

export type JobInput = z.infer<typeof jobInputSchema>;

/** One vacancy, as the API returns it. */
export const jobSchema = jobFieldsSchema.extend({
  id: z.uuid(),
  // Not checked against today: a computer with a wrong clock must not hide saved jobs.
  postedOn: z.iso.date().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  /** Null until the user saves the job, which starts an application. */
  application: applicationStatusSchema.extend({ id: z.uuid() }).nullable(),
});

export type Job = z.infer<typeof jobSchema>;

/** A job in a list, without its long description. */
export const jobSummarySchema = jobSchema.omit({ description: true });

export type JobSummary = z.infer<typeof jobSummarySchema>;

export const jobListSchema = z.object({ jobs: z.array(jobSummarySchema) });

export type JobList = z.infer<typeof jobListSchema>;
