import type { Job, JobInput } from '@pathly/shared';
import { http, HttpResponse } from 'msw';
import { server } from './server';

export const JOBS_PATH = '*/api/jobs';
export const JOB_PATH = '*/api/jobs/:id';

export const JOB: Job = {
  id: '0190a5c0-0000-7000-8000-0000000000a1',
  title: 'Senior Full-stack Developer',
  company: 'Acme',
  description: 'Build things.\n\nWith people.',
  locations: ['Berlin, Germany', 'London, UK'],
  remoteEligibility: ['EU', 'UK'],
  workArrangement: 'hybrid',
  employmentType: 'fullTime',
  experienceLevel: 'senior',
  salaryMin: 70_000,
  salaryMax: 85_000,
  salaryCurrency: 'EUR',
  salaryPeriod: 'year',
  postedOn: '2026-12-20',
  applyUrl: 'https://acme.example/jobs/1',
  createdAt: '2026-12-29T10:00:00.000Z',
  updatedAt: '2026-12-29T10:00:00.000Z',
};

/** A job whose posting states nothing but its title and company. */
export const SPARSE_JOB: Job = {
  ...JOB,
  id: '0190a5c0-0000-7000-8000-0000000000a2',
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

export const NEW_JOB_ID = '0190a5c0-0000-7000-8000-0000000000a3';

const notFound = () =>
  HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'No such job.' } }, { status: 404 });

/** Answers as the API does when it cannot reach its database. */
export const databaseProblem = () =>
  HttpResponse.json(
    { error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is unavailable.' } },
    { status: 503 },
  );

/** Answers as the API does, from memory. Returns what was sent to be saved. */
export function serveJobs(initial: readonly Job[] = []): { saved: JobInput[] } {
  let jobs = [...initial];
  const saved: JobInput[] = [];
  const now = new Date().toISOString();

  server.use(
    http.get(JOBS_PATH, () =>
      HttpResponse.json({ jobs: jobs.map(({ description: _description, ...rest }) => rest) }),
    ),
    http.post(JOBS_PATH, async ({ request }) => {
      const input = (await request.json()) as JobInput;
      saved.push(input);
      const job: Job = { ...input, id: NEW_JOB_ID, createdAt: now, updatedAt: now };
      jobs = [job, ...jobs];
      return HttpResponse.json(job, { status: 201 });
    }),
    http.get(JOB_PATH, ({ params }) => {
      const job = jobs.find(({ id }) => id === params.id);
      return job ? HttpResponse.json(job) : notFound();
    }),
    http.put(JOB_PATH, async ({ params, request }) => {
      const input = (await request.json()) as JobInput;
      const job = jobs.find(({ id }) => id === params.id);
      if (!job) return notFound();
      saved.push(input);
      const changed: Job = { ...job, ...input, updatedAt: now };
      jobs = jobs.map((other) => (other.id === job.id ? changed : other));
      return HttpResponse.json(changed);
    }),
    http.delete(JOB_PATH, ({ params }) => {
      if (!jobs.some(({ id }) => id === params.id)) return notFound();
      jobs = jobs.filter(({ id }) => id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return { saved };
}
