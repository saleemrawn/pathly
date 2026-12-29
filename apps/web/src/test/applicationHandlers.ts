import type {
  Application,
  ApplicationStage,
  ApplicationStatus,
  CloseReason,
  Job,
} from '@pathly/shared';
import { http, HttpResponse } from 'msw';
import { notFound } from './responses';

export const APPLICATIONS_PATH = '*/api/applications';
export const APPLICATION_PATH = '*/api/applications/:id';

const NEW_APPLICATION_ID = '0190a5c0-0000-7000-8000-0000000000b9';
const CHANGED_AT = '2026-12-29T12:00:00.000Z';

/** Answers as the API does. An application is kept with its job, so both always agree. */
export function applicationHandlers(getJobs: () => readonly Job[], changeJob: (job: Job) => void) {
  /** The applications that have a history. */
  const moved = new Set<string>();

  const list = (): Application[] =>
    getJobs().flatMap((job) => {
      if (job.application === null) return [];
      const hasMoved = moved.has(job.application.id);
      return {
        ...job.application,
        savedAt: job.createdAt,
        changedAt: hasMoved ? CHANGED_AT : job.createdAt,
        canRemove: job.application.stage === 'saved' && !hasMoved,
        job,
      };
    });
  const find = (id: unknown) => list().find((application) => application.id === id);
  const answer = (id: unknown, init?: { status: number }) => {
    const application = find(id);
    return application ? HttpResponse.json(application, init) : notFound();
  };
  const setStatus = (id: unknown, changes: Partial<ApplicationStatus>) => {
    const application = find(id);
    if (application?.job.application) {
      moved.add(application.id);
      const { job } = application;
      changeJob({ ...job, application: { ...application.job.application, ...changes } });
    }
    return answer(id);
  };

  return [
    http.get(APPLICATIONS_PATH, () => HttpResponse.json({ applications: list() })),
    http.post(APPLICATIONS_PATH, async ({ request }) => {
      const { jobId } = (await request.json()) as { jobId: string };
      const job = getJobs().find(({ id }) => id === jobId);
      if (!job) return notFound();
      changeJob({
        ...job,
        application: { id: NEW_APPLICATION_ID, stage: 'saved', closedAs: null },
      });
      return answer(NEW_APPLICATION_ID, { status: 201 });
    }),
    http.get(APPLICATION_PATH, ({ params }) => answer(params.id)),
    http.put(`${APPLICATION_PATH}/stage`, async ({ params, request }) => {
      const { stage } = (await request.json()) as { stage: ApplicationStage };
      return setStatus(params.id, { stage });
    }),
    http.post(`${APPLICATION_PATH}/close`, async ({ params, request }) => {
      const { reason } = (await request.json()) as { reason: CloseReason };
      return setStatus(params.id, { closedAs: reason });
    }),
    http.post(`${APPLICATION_PATH}/reopen`, ({ params }) =>
      setStatus(params.id, { closedAs: null }),
    ),
    http.delete(APPLICATION_PATH, ({ params }) => {
      const application = find(params.id);
      if (!application) return notFound();
      changeJob({ ...application.job, application: null });
      return new HttpResponse(null, { status: 204 });
    }),
  ];
}
