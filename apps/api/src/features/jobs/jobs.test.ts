import {
  JOB_LIMITS,
  jobListSchema,
  jobSchema,
  type Job,
  type JobInput,
  type JobList,
} from '@pathly/shared';
import { describe, expect, test } from 'vitest';
import { del, get, post, put } from '../../../test/request.js';
import { prisma } from '../../core/db.js';

const MINIMAL: JobInput = {
  title: 'Node.js Developer',
  company: 'Initech',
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
  title: 'Senior Full-stack Developer',
  company: 'Acme',
  description: 'Build things.\n\nWith people.',
  locations: ['Berlin, Germany', 'London, UK'],
  remoteEligibility: ['EU'],
  workArrangement: 'hybrid',
  employmentType: 'fullTime',
  experienceLevel: 'senior',
  salaryMin: 37.55,
  salaryMax: 9_999_999_999.99,
  salaryCurrency: 'EUR',
  salaryPeriod: 'hour',
  postedOn: '2026-12-20',
  applyUrl: 'https://acme.example/jobs/1',
};

const UNKNOWN_ID = '0190a5c0-0000-7000-8000-00000000dead';

async function addJob(input: JobInput = FULL): Promise<Job> {
  const response = await post('/api/jobs').send(input);
  expect(response.status).toBe(201);
  return jobSchema.parse(response.body);
}

async function listJobs(): Promise<JobList['jobs']> {
  const response = await get('/api/jobs');
  expect(response.status).toBe(200);
  return jobListSchema.parse(response.body).jobs;
}

/** A job in another workspace, as another visitor of the demo would have. */
async function addJobElsewhere() {
  return prisma.job.create({
    data: {
      title: 'Private job',
      company: 'Elsewhere',
      workspace: { create: { id: '0190a5c0-0000-7000-8000-000000000002' } },
    },
  });
}

describe('POST /api/jobs', () => {
  test('saves every detail exactly as entered', async () => {
    const job = await addJob(FULL);

    expect(job).toMatchObject(FULL);
    expect((await get(`/api/jobs/${job.id}`)).body).toEqual(job);
  });

  test('keeps details the posting does not state as unknown', async () => {
    expect(await addJob(MINIMAL)).toMatchObject(MINIMAL);
  });

  test('saves the longest description allowed', async () => {
    // Three bytes a character, so the request is well over Express's own limit.
    const description = '求'.repeat(JOB_LIMITS.description);

    expect((await addJob({ ...FULL, description })).description).toBe(description);
  });

  test('refuses a job without a title, and saves nothing', async () => {
    const response = await post('/api/jobs').send({ ...FULL, title: '' });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'BAD_REQUEST' } });
    expect(await prisma.job.count()).toBe(0);
  });

  test('refuses a link that would run code', async () => {
    const response = await post('/api/jobs').send({ ...FULL, applyUrl: 'javascript:alert(1)' });

    expect(response.status).toBe(400);
  });

  test('ignores fields the user may not set', async () => {
    const elsewhere = await addJobElsewhere();
    const forged = {
      ...MINIMAL,
      id: UNKNOWN_ID,
      workspaceId: elsewhere.workspaceId,
      deletedAt: '2026-01-01T00:00:00.000Z',
    };

    const response = await post('/api/jobs').send(forged);

    const { id } = jobSchema.parse(response.body);
    expect(id).not.toBe(UNKNOWN_ID);
    const saved = await prisma.job.findUniqueOrThrow({ where: { id } });
    expect(saved.workspaceId).not.toBe(elsewhere.workspaceId);
    expect(saved.deletedAt).toBeNull();
  });
});

describe('GET /api/jobs', () => {
  test('is empty at first', async () => {
    expect(await listJobs()).toEqual([]);
  });

  test('lists the newest first, without descriptions', async () => {
    const first = await addJob(FULL);
    const second = await addJob(MINIMAL);

    const jobs = await listJobs();

    expect(jobs.map(({ id }) => id)).toEqual([second.id, first.id]);
    expect((await get('/api/jobs')).text).not.toContain('Build things');
  });

  test('leaves out jobs of another workspace', async () => {
    await addJobElsewhere();

    expect(await listJobs()).toEqual([]);
  });
});

describe('PUT /api/jobs/:id', () => {
  test('replaces every detail, including with unknown', async () => {
    const job = await addJob(FULL);

    const response = await put(`/api/jobs/${job.id}`).send(MINIMAL);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ ...MINIMAL, id: job.id, createdAt: job.createdAt });
    expect((await get(`/api/jobs/${job.id}`)).body).toEqual(response.body);
  });

  test('ignores fields the user may not set', async () => {
    const elsewhere = await addJobElsewhere();
    const job = await addJob(FULL);
    const before = await prisma.job.findUniqueOrThrow({ where: { id: job.id } });
    const forged = {
      ...FULL,
      id: UNKNOWN_ID,
      workspaceId: elsewhere.workspaceId,
      createdAt: '2020-01-01T00:00:00.000Z',
      deletedAt: '2026-01-01T00:00:00.000Z',
    };

    const response = await put(`/api/jobs/${job.id}`).send(forged);

    expect(response.status).toBe(200);
    const after = await prisma.job.findUniqueOrThrow({ where: { id: job.id } });
    expect(after).toEqual({ ...before, updatedAt: after.updatedAt });
  });

  test('refuses wrong details and changes nothing', async () => {
    const job = await addJob(FULL);

    const response = await put(`/api/jobs/${job.id}`).send({ ...FULL, salaryMin: -5 });

    expect(response.status).toBe(400);
    expect((await get(`/api/jobs/${job.id}`)).body).toEqual(job);
  });
});

describe('DELETE /api/jobs/:id', () => {
  test('hides the job but keeps it in the database', async () => {
    const job = await addJob(FULL);
    const other = await addJob(MINIMAL);

    const response = await del(`/api/jobs/${job.id}`);

    expect(response.status).toBe(204);
    expect((await listJobs()).map(({ id }) => id)).toEqual([other.id]);
    const kept = await prisma.job.findUniqueOrThrow({ where: { id: job.id } });
    expect(kept.deletedAt).toBeInstanceOf(Date);
    expect(kept.title).toBe(FULL.title);
  });
});

/** Every request about one job, to show that none of them reaches a job it should not. */
const REQUESTS = [
  ['GET', (id: string) => get(`/api/jobs/${id}`)],
  ['PUT', (id: string) => put(`/api/jobs/${id}`).send(MINIMAL)],
  ['DELETE', (id: string) => del(`/api/jobs/${id}`)],
] as const;

describe.each(REQUESTS)('%s of a job that is out of reach', (_method, send) => {
  test.each([
    ['does not exist', UNKNOWN_ID],
    ['has a malformed id', 'not-an-id'],
  ])('answers 404 when it %s', async (_case, id) => {
    const response = await send(id);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  test('answers 404 and changes nothing when it is in another workspace', async () => {
    const elsewhere = await addJobElsewhere();

    const response = await send(elsewhere.id);

    expect(response.status).toBe(404);
    expect(response.text).not.toContain('Private job');
    expect(await prisma.job.findUnique({ where: { id: elsewhere.id } })).toEqual(elsewhere);
  });

  test('answers 404 and changes nothing when it was deleted', async () => {
    const job = await addJob(FULL);
    await del(`/api/jobs/${job.id}`);
    const deleted = await prisma.job.findUnique({ where: { id: job.id } });

    const response = await send(job.id);

    expect(response.status).toBe(404);
    expect(await prisma.job.findUnique({ where: { id: job.id } })).toEqual(deleted);
  });
});
