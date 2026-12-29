import { describe, expect, test } from 'vitest';
import {
  applicationSchema,
  applicationSummarySchema,
  closeInputSchema,
  moveInputSchema,
  saveJobInputSchema,
} from './application.js';

const JOB = {
  id: '0190a5c0-0000-7000-8000-0000000000a1',
  title: 'Full-stack Developer',
  company: 'Acme',
  description: 'Build things.',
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
  createdAt: '2026-12-29T10:00:00.000Z',
  updatedAt: '2026-12-29T10:00:00.000Z',
  application: { id: '0190a5c0-0000-7000-8000-0000000000b1', stage: 'applied', closedAs: null },
};

const APPLICATION = {
  id: '0190a5c0-0000-7000-8000-0000000000b1',
  stage: 'applied',
  closedAs: null,
  savedAt: '2026-12-29T10:00:00.000Z',
  changedAt: '2026-12-29T11:00:00.000Z',
  canRemove: false,
  job: JOB,
};

describe('applicationSchema', () => {
  test('accepts an open application and a closed one that keeps its stage', () => {
    expect(applicationSchema.parse(APPLICATION)).toEqual(APPLICATION);
    const closed = { ...APPLICATION, closedAs: 'noResponse' };
    expect(applicationSchema.parse(closed)).toEqual(closed);
  });

  test('refuses a stage it does not know', () => {
    expect(applicationSchema.safeParse({ ...APPLICATION, stage: 'rejected' }).success).toBe(false);
  });
});

test('a listed application leaves out the long description', () => {
  expect(applicationSummarySchema.parse(APPLICATION).job).not.toHaveProperty('description');
});

describe('what the user can ask for', () => {
  test.each([
    ['saving a job', saveJobInputSchema, { jobId: JOB.id }, { jobId: 'not-an-id' }],
    ['moving', moveInputSchema, { stage: 'offer' }, { stage: 'rejected' }],
    ['closing', closeInputSchema, { reason: 'withdrawn' }, { reason: 'accepted' }],
  ])('%s is checked', (_case, schema, valid, invalid) => {
    expect(schema.safeParse(valid).success).toBe(true);
    expect(schema.safeParse(invalid).success).toBe(false);
    expect(schema.safeParse({}).success).toBe(false);
  });
});
