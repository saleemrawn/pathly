import type { Job, JobInput, JobSummary } from '@pathly/shared';
import { z } from 'zod';
import { prisma } from '../../core/db.js';
import { AppError } from '../../core/errors.js';
import { JOB_INCLUDE, toJob, toJobData, toJobSummary } from './jobs.mapper.js';

/** Every query starts here: only this workspace's jobs, and never a deleted one. */
export const jobsOf = (workspaceId: string) => ({ workspaceId, deletedAt: null });

/** One job. An id that is not a UUID cannot belong to one, and the database would refuse it. */
function oneJobOf(workspaceId: string, id: string) {
  if (!z.uuid().safeParse(id).success) throw jobNotFound();
  return { ...jobsOf(workspaceId), id };
}

/** The same whether the job is missing, deleted or someone else's, so it reveals nothing. */
function jobNotFound(): AppError {
  return new AppError('NOT_FOUND', 'This job does not exist, or it was deleted.');
}

/** All jobs, newest first. The id settles the order of jobs added at the same moment. */
export async function findJobs(workspaceId: string): Promise<JobSummary[]> {
  const rows = await prisma.job.findMany({
    where: jobsOf(workspaceId),
    omit: { description: true },
    include: JOB_INCLUDE,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
  return rows.map(toJobSummary);
}

export async function getJob(workspaceId: string, id: string): Promise<Job> {
  const row = await prisma.job.findFirst({
    where: oneJobOf(workspaceId, id),
    include: JOB_INCLUDE,
  });
  if (!row) throw jobNotFound();
  return toJob(row);
}

export async function createJob(workspaceId: string, input: JobInput): Promise<Job> {
  const row = await prisma.job.create({
    data: { ...toJobData(input), workspaceId },
    include: JOB_INCLUDE,
  });
  return toJob(row);
}

/** Replaces everything the user can enter about a job. */
export async function updateJob(workspaceId: string, id: string, input: JobInput): Promise<Job> {
  await prisma.job.updateMany({ where: oneJobOf(workspaceId, id), data: toJobData(input) });
  // Read separately, because Prisma cannot return the application with the update. It also
  // answers "not found" when there was nothing to update.
  return getJob(workspaceId, id);
}

/** Hides a job everywhere, but keeps its row. */
export async function deleteJob(workspaceId: string, id: string): Promise<void> {
  const { count } = await prisma.job.updateMany({
    where: oneJobOf(workspaceId, id),
    data: { deletedAt: new Date() },
  });
  if (count === 0) throw jobNotFound();
}
