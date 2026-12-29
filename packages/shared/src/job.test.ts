import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { JOB_LIMITS, jobInputSchema, jobSchema, jobSummarySchema, type JobInput } from './job.js';

const MINIMAL: JobInput = {
  title: 'Full-stack Developer',
  company: 'Acme',
  description: null,
  locations: [],
  remoteEligibility: [],
  workArrangement: null,
  employmentType: null,
  experienceLevel: null,
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: null,
  salaryPeriod: null,
  postedOn: null,
  applyUrl: null,
};

const FULL: JobInput = {
  ...MINIMAL,
  description: 'Build things.\n\nWith people.',
  locations: ['Berlin, Germany', 'London, UK'],
  remoteEligibility: ['EU'],
  workArrangement: 'hybrid',
  employmentType: 'fullTime',
  experienceLevel: 'senior',
  salaryMin: 70_000,
  salaryMax: 85_000.5,
  salaryCurrency: 'EUR',
  salaryPeriod: 'year',
  postedOn: '2026-12-20',
  applyUrl: 'https://acme.example/jobs/1',
};

/** The fields that were refused, or an empty list when the input is valid. */
function refusedFields(changes: Record<string, unknown>): PropertyKey[] {
  const result = jobInputSchema.safeParse({ ...FULL, ...changes });
  return result.success ? [] : result.error.issues.map(({ path }) => path[0] ?? '(whole job)');
}

describe('jobInputSchema', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-29T20:00:00Z') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('needs only a title and a company; everything else can be unknown', () => {
    expect(jobInputSchema.parse(MINIMAL)).toEqual(MINIMAL);
  });

  test('accepts a job with every detail', () => {
    expect(jobInputSchema.parse(FULL)).toEqual(FULL);
  });

  test('trims text and stores an empty description as unknown', () => {
    const job = jobInputSchema.parse({
      ...FULL,
      title: '  Developer ',
      description: ' \n ',
      locations: [' Berlin '],
    });

    expect(job).toMatchObject({ title: 'Developer', description: null, locations: ['Berlin'] });
  });

  test('keeps the line breaks inside a description', () => {
    expect(jobInputSchema.parse(FULL).description).toBe('Build things.\n\nWith people.');
  });

  test('drops fields it does not know, such as the workspace', () => {
    expect(jobInputSchema.parse({ ...MINIMAL, workspaceId: 'another' })).toEqual(MINIMAL);
  });

  test.each([
    ['an empty title', { title: '' }, 'title'],
    ['a title of spaces', { title: '   ' }, 'title'],
    ['a title that is too long', { title: 'a'.repeat(JOB_LIMITS.name + 1) }, 'title'],
    ['no company', { company: undefined }, 'company'],
    [
      'a description that is too long',
      { description: 'a'.repeat(JOB_LIMITS.description + 1) },
      'description',
    ],
    ['too many locations', { locations: Array(JOB_LIMITS.places + 1).fill('Rome') }, 'locations'],
    ['a location that is too long', { locations: ['a'.repeat(201)] }, 'locations'],
    ['an empty location', { locations: ['Rome', ' '] }, 'locations'],
    ['an unknown work arrangement', { workArrangement: 'sometimes' }, 'workArrangement'],
    ['a salary of zero', { salaryMin: 0 }, 'salaryMin'],
    ['a negative salary', { salaryMin: -1 }, 'salaryMin'],
    ['a salary with three decimal places', { salaryMin: 10.005 }, 'salaryMin'],
    ['a salary too large to store', { salaryMax: 10_000_000_000 }, 'salaryMax'],
    ['a currency that is not a code', { salaryCurrency: 'euro' }, 'salaryCurrency'],
    ['a date that does not exist', { postedOn: '2026-02-30' }, 'postedOn'],
    ['a year typed with two digits', { postedOn: '0026-12-20' }, 'postedOn'],
    ['a link without https', { applyUrl: 'acme.example/jobs' }, 'applyUrl'],
    ['a link that runs code', { applyUrl: 'javascript:alert(1)' }, 'applyUrl'],
    [
      'a link that hides its real address',
      { applyUrl: 'https://acme.example@evil.example' },
      'applyUrl',
    ],
    ['a data link', { applyUrl: 'data:text/html,<p>hi' }, 'applyUrl'],
    // PostgreSQL cannot store this character.
    ['a NUL character in the title', { title: 'a\u0000b' }, 'title'],
    ['a NUL character in the description', { description: 'a\u0000b' }, 'description'],
    ['a NUL character in a location', { locations: ['a\u0000b'] }, 'locations'],
    ['a NUL character in a link', { applyUrl: 'https://a.example/\u0000' }, 'applyUrl'],
  ])('refuses %s', (_case, changes, field) => {
    expect(refusedFields(changes)).toEqual([field]);
  });

  describe('salary', () => {
    test('refuses a minimum above the maximum', () => {
      expect(refusedFields({ salaryMin: 90_000, salaryMax: 80_000 })).toEqual(['salaryMax']);
    });

    test('says so even when another field is wrong too', () => {
      expect(refusedFields({ title: '', salaryMin: 90_000, salaryMax: 80_000 })).toEqual([
        'title',
        'salaryMax',
      ]);
    });

    test.each([
      ['the same minimum and maximum', { salaryMin: 80_000, salaryMax: 80_000 }],
      ['only a minimum', { salaryMax: null }],
      ['only a maximum', { salaryMin: null }],
      ['an amount without a currency or period', { salaryCurrency: null, salaryPeriod: null }],
      ['cents', { salaryMin: 19.99, salaryMax: 37.55 }],
    ])('accepts %s', (_case, changes) => {
      expect(refusedFields(changes)).toEqual([]);
    });
  });

  describe('date posted', () => {
    test('accepts tomorrow, which is already today further east', () => {
      expect(refusedFields({ postedOn: '2026-12-30' })).toEqual([]);
    });

    test('refuses a later date', () => {
      expect(refusedFields({ postedOn: '2026-12-31' })).toEqual(['postedOn']);
    });
  });
});

describe('what the API returns', () => {
  const SAVED = {
    ...FULL,
    id: '0190a5c0-0000-7000-8000-000000000001',
    createdAt: '2026-12-29T10:00:00.000Z',
    updatedAt: '2026-12-29T10:00:00.000Z',
    application: null,
  };

  test('is a job with its id and dates', () => {
    expect(jobSchema.parse(SAVED)).toEqual(SAVED);
  });

  test('says where the application stands once the job is saved', () => {
    const application = {
      id: '0190a5c0-0000-7000-8000-0000000000b1',
      stage: 'interviewing',
      closedAs: 'rejected',
    };

    expect(jobSchema.parse({ ...SAVED, application }).application).toEqual(application);
  });

  test('has no description in a summary', () => {
    expect(jobSummarySchema.parse(SAVED)).not.toHaveProperty('description');
  });

  test('never has a link that runs code', () => {
    expect(jobSchema.safeParse({ ...SAVED, applyUrl: 'javascript:alert(1)' }).success).toBe(false);
  });
});
