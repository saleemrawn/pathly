import type { Application, ApplicationSummary } from '@pathly/shared';
import type { Prisma } from '../../generated/prisma/client.js';
import { JOB_INCLUDE, toJob, toJobSummary } from '../jobs/index.js';

/** How an application stands when it is saved. */
export const JUST_SAVED = { stage: 'saved', closedAs: null } as const;

const LATEST_EVENT = {
  select: { occurredAt: true },
  orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
  take: 1,
} as const satisfies Prisma.Application$eventsArgs;

/** What to fetch for a list. */
export const SUMMARY_INCLUDE = {
  job: { omit: { description: true }, include: JOB_INCLUDE },
  events: LATEST_EVENT,
} as const satisfies Prisma.ApplicationInclude;

/** What to fetch for one application, with the number of events in which it had moved on. */
export const APPLICATION_INCLUDE = {
  job: { include: JOB_INCLUDE },
  events: LATEST_EVENT,
  _count: { select: { events: { where: { NOT: JUST_SAVED } } } },
} as const satisfies Prisma.ApplicationInclude;

type SummaryRow = Prisma.ApplicationGetPayload<{ include: typeof SUMMARY_INCLUDE }>;
type ApplicationRow = Prisma.ApplicationGetPayload<{ include: typeof APPLICATION_INCLUDE }>;

function toFields(row: Omit<SummaryRow, 'job'>) {
  return {
    id: row.id,
    stage: row.stage,
    closedAs: row.closedAs,
    savedAt: row.createdAt.toISOString(),
    changedAt: (row.events[0]?.occurredAt ?? row.createdAt).toISOString(),
  };
}

export function toApplicationSummary(row: SummaryRow): ApplicationSummary {
  return { ...toFields(row), job: toJobSummary(row.job) };
}

export function toApplication(row: ApplicationRow): Application {
  return { ...toFields(row), job: toJob(row.job), canRemove: row._count.events === 0 };
}
