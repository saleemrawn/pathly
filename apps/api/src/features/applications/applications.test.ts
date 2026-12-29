import {
  applicationListSchema,
  applicationSchema,
  jobListSchema,
  jobSchema,
  type Application,
  type ApplicationSummary,
  type CloseReason,
  type JobInput,
} from '@pathly/shared';
import { describe, expect, test } from 'vitest';
import { del, get, post, put } from '../../../test/request.js';
import { prisma } from '../../core/db.js';

const JOB: JobInput = {
  title: 'Full-stack Developer',
  company: 'Acme',
  description: 'Build things.',
  locations: ['Berlin, Germany'],
  remoteEligibility: [],
  workArrangement: null,
  employmentType: null,
  experienceLevel: null,
  salaryMin: 70_000.5,
  salaryMax: null,
  salaryCurrency: 'EUR',
  salaryPeriod: 'year',
  postedOn: '2026-12-20',
  applyUrl: null,
};

const UNKNOWN_ID = '0190a5c0-0000-7000-8000-00000000dead';
const PATH = '/api/applications';

async function addJob(changes: Partial<JobInput> = {}): Promise<string> {
  const response = await post('/api/jobs').send({ ...JOB, ...changes });
  return jobSchema.parse(response.body).id;
}

async function saveJob(jobId: string): Promise<Application> {
  const response = await post(PATH).send({ jobId });
  expect(response.status).toBe(201);
  return applicationSchema.parse(response.body);
}

const addApplication = async (changes: Partial<JobInput> = {}) => saveJob(await addJob(changes));

const move = (id: string, stage: string) => put(`${PATH}/${id}/stage`).send({ stage });
const close = (id: string, reason: string) => post(`${PATH}/${id}/close`).send({ reason });
const reopen = (id: string) => post(`${PATH}/${id}/reopen`);
const remove = (id: string) => del(`${PATH}/${id}`);

async function listApplications(): Promise<ApplicationSummary[]> {
  const response = await get(PATH);
  expect(response.status).toBe(200);
  return applicationListSchema.parse(response.body).applications;
}

/** Every recorded step of an application, oldest first, such as "applied" or "applied/rejected". */
async function historyOf(applicationId: string): Promise<string[]> {
  const events = await prisma.applicationEvent.findMany({
    where: { applicationId },
    orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
  });
  return events.map(({ stage, closedAs }) => (closedAs === null ? stage : `${stage}/${closedAs}`));
}

/** An application in another workspace, as another visitor of the demo would have. */
async function addApplicationElsewhere(closedAs: CloseReason | null = null) {
  const workspaceId = '0190a5c0-0000-7000-8000-000000000002';
  await prisma.workspace.create({ data: { id: workspaceId } });
  const job = await prisma.job.create({
    data: { title: 'Private job', company: 'Elsewhere', workspaceId },
  });
  return prisma.application.create({
    data: {
      workspaceId,
      jobId: job.id,
      closedAs,
      events: { create: { workspaceId, stage: 'saved', closedAs } },
    },
  });
}

describe('POST /api/applications', () => {
  test('saves a job as an application in the first stage', async () => {
    const jobId = await addJob();

    const application = await saveJob(jobId);

    expect(application).toMatchObject({ stage: 'saved', closedAs: null, canRemove: true });
    expect(application.job).toMatchObject({ ...JOB, id: jobId });
    expect(await historyOf(application.id)).toEqual(['saved']);
  });

  test('keeps the same application when the job is saved again', async () => {
    const first = await addApplication();
    await move(first.id, 'applied');

    const second = await saveJob(first.job.id);

    expect(second).toMatchObject({ id: first.id, stage: 'applied' });
    expect(await historyOf(first.id)).toEqual(['saved', 'applied']);
  });

  test('creates one application when several requests arrive together', async () => {
    const jobId = await addJob();

    const saved = await Promise.all(Array.from({ length: 6 }, () => saveJob(jobId)));

    expect(new Set(saved.map(({ id }) => id)).size).toBe(1);
    expect(await prisma.applicationEvent.count()).toBe(1);
  });

  test.each([
    ['is not an id', 'not-an-id', 400],
    ['does not exist', UNKNOWN_ID, 404],
  ])('refuses a job that %s', async (_case, jobId, status) => {
    expect((await post(PATH).send({ jobId })).status).toBe(status);
  });

  test('refuses a deleted job and one in another workspace', async () => {
    const deleted = await addJob();
    await del(`/api/jobs/${deleted}`);
    const { workspaceId } = await addApplicationElsewhere();
    const elsewhere = await prisma.job.create({
      data: { title: 'Private job', company: 'Elsewhere', workspaceId },
    });

    for (const jobId of [deleted, elsewhere.id]) {
      expect((await post(PATH).send({ jobId })).status).toBe(404);
    }
    expect(await prisma.application.count()).toBe(1);
  });
});

describe('GET /api/applications', () => {
  test('is empty at first', async () => {
    expect(await listApplications()).toEqual([]);
  });

  test('lists each application with its job, without the description', async () => {
    const { id } = await addApplication();
    await close(id, 'rejected');

    const [application, ...others] = await listApplications();

    expect(others).toEqual([]);
    expect(application).toMatchObject({ id, stage: 'saved', closedAs: 'rejected' });
    expect(application?.job).toMatchObject({ title: JOB.title, company: JOB.company });
    expect((await get(PATH)).text).not.toContain('Build things');
  });

  test('says when each application last changed', async () => {
    const { id } = await addApplication();
    await prisma.applicationEvent.updateMany({ data: { occurredAt: new Date('2026-01-01') } });
    expect((await listApplications())[0]?.changedAt).toBe('2026-01-01T00:00:00.000Z');

    const moved = applicationSchema.parse((await move(id, 'applied')).body);

    expect(Date.parse(moved.changedAt)).toBeGreaterThan(Date.parse('2026-01-01'));
    expect((await listApplications())[0]?.changedAt).toBe(moved.changedAt);
  });

  test('leaves out another workspace’s applications and those of deleted jobs', async () => {
    await addApplicationElsewhere();
    const { job } = await addApplication();
    await del(`/api/jobs/${job.id}`);

    expect(await listApplications()).toEqual([]);
  });
});

describe('PUT /api/applications/:id/stage', () => {
  test('moves to any stage, forwards or backwards, and records each move', async () => {
    const { id } = await addApplication();

    for (const stage of ['interviewing', 'preparing', 'accepted']) {
      const response = await move(id, stage);
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ id, stage, closedAs: null, canRemove: false });
    }

    expect((await get(`${PATH}/${id}`)).body).toMatchObject({ stage: 'accepted' });
    expect(await historyOf(id)).toEqual(['saved', 'interviewing', 'preparing', 'accepted']);
  });

  test('records nothing when it is already in that stage', async () => {
    const { id } = await addApplication();

    expect((await move(id, 'saved')).status).toBe(200);

    expect(await historyOf(id)).toEqual(['saved']);
  });

  test('records one move when the same request arrives several times together', async () => {
    const { id } = await addApplication();

    const responses = await Promise.all(Array.from({ length: 5 }, () => move(id, 'applied')));

    expect(responses.map(({ status }) => status)).toEqual(Array(5).fill(200));
    expect(await historyOf(id)).toEqual(['saved', 'applied']);
  });

  test('refuses an unknown stage', async () => {
    const { id } = await addApplication();

    expect((await move(id, 'rejected')).status).toBe(400);
    expect(await historyOf(id)).toEqual(['saved']);
  });

  test.each(['offer', 'applied'])('refuses to move a closed application to %s', async (stage) => {
    const { id } = await addApplication();
    await move(id, 'applied');
    await close(id, 'rejected');

    const response = await move(id, stage);

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ error: { code: 'CONFLICT' } });
    expect(await historyOf(id)).toEqual(['saved', 'applied', 'applied/rejected']);
  });
});

describe('closing and reopening', () => {
  test.each(['rejected', 'withdrawn', 'noResponse'])(
    'closes as %s and reopens in the same stage',
    async (reason) => {
      const { id } = await addApplication();
      await move(id, 'interviewing');

      const closed = await close(id, reason);
      const reopened = await reopen(id);

      expect(closed.body).toMatchObject({ stage: 'interviewing', closedAs: reason });
      expect(reopened.body).toMatchObject({ stage: 'interviewing', closedAs: null });
      expect(await historyOf(id)).toEqual([
        'saved',
        'interviewing',
        `interviewing/${reason}`,
        'interviewing',
      ]);
    },
  );

  test('records nothing when it is already so', async () => {
    const { id } = await addApplication();

    expect((await reopen(id)).status).toBe(200);
    await close(id, 'withdrawn');
    expect((await close(id, 'withdrawn')).status).toBe(200);

    expect(await historyOf(id)).toEqual(['saved', 'saved/withdrawn']);
  });

  test('refuses to replace the reason, which another tab may have chosen', async () => {
    const { id } = await addApplication();
    await close(id, 'withdrawn');

    expect((await close(id, 'rejected')).status).toBe(409);
    expect((await get(`${PATH}/${id}`)).body).toMatchObject({ closedAs: 'withdrawn' });
  });

  test('refuses an unknown reason', async () => {
    const { id } = await addApplication();

    expect((await close(id, 'accepted')).status).toBe(400);
  });
});

describe('DELETE /api/applications/:id', () => {
  test('removes an application that never left Saved, but keeps the job', async () => {
    const { id, job } = await addApplication();

    expect((await remove(id)).status).toBe(204);

    expect(await listApplications()).toEqual([]);
    expect((await get(`/api/jobs/${job.id}`)).body).toMatchObject({ application: null });
    expect(await saveJob(job.id)).toMatchObject({ stage: 'saved', canRemove: true });
  });

  test.each([
    ['is in a later stage', (id: string) => [move(id, 'applied')]],
    ['returned to Saved', (id: string) => [move(id, 'applied'), move(id, 'saved')]],
    ['is closed', (id: string) => [close(id, 'withdrawn')]],
    ['was reopened', (id: string) => [close(id, 'withdrawn'), reopen(id)]],
  ])('refuses one that %s', async (_case, steps) => {
    const { id } = await addApplication();
    // A request is only sent when it is awaited, so these run in order.
    for (const step of steps(id)) expect((await step).status).toBe(200);
    const before = (await get(`${PATH}/${id}`)).body as unknown;

    const response = await remove(id);

    expect(before).toMatchObject({ canRemove: false });
    expect(response.status).toBe(409);
    expect((await get(`${PATH}/${id}`)).body).toEqual(before);
  });
});

describe('the application in what the API says about a job', () => {
  test('is missing until the job is saved, and then says where it stands', async () => {
    const jobId = await addJob();
    expect((await get(`/api/jobs/${jobId}`)).body).toMatchObject({ application: null });

    const { id } = await saveJob(jobId);
    await move(id, 'offer');

    const expected = { id, stage: 'offer', closedAs: null };
    expect(jobSchema.parse((await get(`/api/jobs/${jobId}`)).body).application).toEqual(expected);
    const { jobs } = jobListSchema.parse((await get('/api/jobs')).body);
    expect(jobs[0]?.application).toEqual(expected);
    const edited = await put(`/api/jobs/${jobId}`).send({ ...JOB, title: 'Lead Developer' });
    expect(edited.body).toMatchObject({ title: 'Lead Developer', application: expected });
  });
});

/**
 * Every request about one application, to show that none reaches one it should not. Each comes with
 * how the application stands, so that the request would change it if it did reach it.
 */
const REQUESTS = [
  ['showing', null, (id: string) => get(`${PATH}/${id}`)],
  ['moving', null, (id: string) => move(id, 'applied')],
  ['closing', null, (id: string) => close(id, 'rejected')],
  ['reopening', 'rejected', (id: string) => reopen(id)],
  ['removing', null, (id: string) => remove(id)],
] as const;

describe.each(REQUESTS)('%s an application that is out of reach', (_action, closedAs, send) => {
  test.each([
    ['does not exist', UNKNOWN_ID],
    ['has a malformed id', 'not-an-id'],
  ])('answers 404 when it %s', async (_case, id) => {
    const response = await send(id);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  test('answers 404 and changes nothing when it is in another workspace', async () => {
    const elsewhere = await addApplicationElsewhere(closedAs);
    const history = await historyOf(elsewhere.id);

    const response = await send(elsewhere.id);

    expect(response.status).toBe(404);
    expect(response.text).not.toContain('Private job');
    expect(await prisma.application.findUnique({ where: { id: elsewhere.id } })).toEqual(elsewhere);
    expect(await historyOf(elsewhere.id)).toEqual(history);
  });

  test('answers 404 and changes nothing when its job was deleted', async () => {
    const { id, job } = await addApplication();
    if (closedAs !== null) await close(id, closedAs);
    await del(`/api/jobs/${job.id}`);
    const history = await historyOf(id);
    const before = await prisma.application.findUnique({ where: { id } });

    const response = await send(id);

    expect(response.status).toBe(404);
    expect(await prisma.application.findUnique({ where: { id } })).toEqual(before);
    expect(await historyOf(id)).toEqual(history);
  });
});
