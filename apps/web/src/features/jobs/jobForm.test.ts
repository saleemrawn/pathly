import { describe, expect, test } from 'vitest';
import { JOB, SPARSE_JOB } from '@/test/jobsApi';
import { EMPTY_JOB_FORM, jobFormSchema, toFormValues, type JobFormValues } from './jobForm';

const VALID: JobFormValues = { ...EMPTY_JOB_FORM, title: 'Developer', company: 'Acme' };

const salaryMinOf = (salaryMin: string) =>
  jobFormSchema.safeParse({ ...VALID, salaryMin }).data?.salaryMin;

describe('jobFormSchema', () => {
  test('turns empty fields into unknown', () => {
    const job = jobFormSchema.parse(VALID);

    expect(job).toMatchObject({ salaryMin: null, postedOn: null, applyUrl: null, locations: [] });
  });

  test('reads one place a line and skips empty lines', () => {
    const job = jobFormSchema.parse({ ...VALID, locations: ' Berlin, Germany \n\nLondon, UK\n' });

    expect(job.locations).toEqual(['Berlin, Germany', 'London, UK']);
  });

  test.each([
    ['50000', 50_000],
    ['50,000', 50_000],
    ['1 250 000', 1_250_000],
    ['37.5', 37.5],
    ['1,234.56', 1234.56],
  ])('reads the amount %s', (typed, expected) => {
    expect(salaryMinOf(typed)).toBe(expected);
  });

  // Guessing would save a wrong salary: 70.000 is seventy thousand in some countries.
  test.each(['70.000', '70k', '7,00', '€50,000', 'negotiable', '-5', '1e5'])(
    'refuses the unclear amount %s',
    (typed) => {
      expect(salaryMinOf(typed)).toBeUndefined();
    },
  );

  test.each([
    ['every detail', JOB],
    ['few details', SPARSE_JOB],
  ])('gives back the same job after editing nothing, with %s', (_case, job) => {
    const {
      id: _id,
      createdAt: _createdAt,
      updatedAt: _updatedAt,
      application: _application,
      ...input
    } = job;

    expect(jobFormSchema.parse(toFormValues(job))).toEqual(input);
  });
});
