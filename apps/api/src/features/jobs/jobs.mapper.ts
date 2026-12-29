import type { Job, JobInput, JobSummary } from '@pathly/shared';
import type { Prisma } from '../../generated/prisma/client.js';

/** What to fetch with a job, so that the mappers below can describe it. */
export const JOB_INCLUDE = {
  application: { select: { id: true, stage: true, closedAs: true } },
} as const satisfies Prisma.JobInclude;

type JobRow = Prisma.JobGetPayload<{ include: typeof JOB_INCLUDE }>;

const DATE_LENGTH = 'YYYY-MM-DD'.length;

/** The columns for what the user entered. Named one by one, so nothing else can be set. */
export function toJobData(input: JobInput) {
  return {
    title: input.title,
    company: input.company,
    description: input.description,
    locations: input.locations,
    remoteEligibility: input.remoteEligibility,
    workArrangement: input.workArrangement,
    employmentType: input.employmentType,
    experienceLevel: input.experienceLevel,
    salaryMin: input.salaryMin,
    salaryMax: input.salaryMax,
    salaryCurrency: input.salaryCurrency,
    salaryPeriod: input.salaryPeriod,
    // Prisma reads and writes a date without a time as midnight UTC.
    postedOn: input.postedOn === null ? null : new Date(input.postedOn),
    applyUrl: input.applyUrl,
  };
}

export function toJobSummary(row: Omit<JobRow, 'description'>): JobSummary {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    locations: row.locations,
    remoteEligibility: row.remoteEligibility,
    workArrangement: row.workArrangement,
    employmentType: row.employmentType,
    experienceLevel: row.experienceLevel,
    salaryMin: row.salaryMin?.toNumber() ?? null,
    salaryMax: row.salaryMax?.toNumber() ?? null,
    salaryCurrency: row.salaryCurrency,
    salaryPeriod: row.salaryPeriod,
    postedOn: row.postedOn?.toISOString().slice(0, DATE_LENGTH) ?? null,
    applyUrl: row.applyUrl,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    application: row.application,
  };
}

export function toJob(row: JobRow): Job {
  return { ...toJobSummary(row), description: row.description };
}
