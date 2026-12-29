import type {
  Application,
  ApplicationStage,
  ApplicationStatus,
  ApplicationSummary,
  CloseReason,
} from '@pathly/shared';
import { z } from 'zod';
import { prisma } from '../../core/db.js';
import { AppError } from '../../core/errors.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { getJob, jobsOf } from '../jobs/index.js';
import {
  APPLICATION_INCLUDE,
  JUST_SAVED,
  SUMMARY_INCLUDE,
  toApplication,
  toApplicationSummary,
} from './applications.mapper.js';

/** Every query starts here: only this workspace's applications, and never for a deleted job. */
const applicationsOf = (workspaceId: string) => ({ workspaceId, job: jobsOf(workspaceId) });

/** One application. An id that is not a UUID cannot belong to one. */
function oneApplicationOf(workspaceId: string, id: string) {
  if (!z.uuid().safeParse(id).success) throw applicationNotFound();
  return { ...applicationsOf(workspaceId), id };
}

/** The same whether it is missing, deleted or someone else's, so it reveals nothing. */
function applicationNotFound(): AppError {
  return new AppError('NOT_FOUND', 'This application does not exist, or it was removed.');
}

export async function findApplications(workspaceId: string): Promise<ApplicationSummary[]> {
  const rows = await prisma.application.findMany({
    where: applicationsOf(workspaceId),
    include: SUMMARY_INCLUDE,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
  return rows.map(toApplicationSummary);
}

export async function getApplication(workspaceId: string, id: string): Promise<Application> {
  return findOne(oneApplicationOf(workspaceId, id));
}

async function findOne(where: Prisma.ApplicationWhereInput): Promise<Application> {
  const row = await prisma.application.findFirst({ where, include: APPLICATION_INCLUDE });
  if (!row) throw applicationNotFound();
  return toApplication(row);
}

/** Saves a job. One that is already saved, perhaps in another tab, keeps its application. */
export async function startApplication(workspaceId: string, jobId: string): Promise<Application> {
  await getJob(workspaceId, jobId); // Refuses a job that is not this workspace's.

  await prisma.$transaction(async (tx) => {
    // Requests can arrive together: whichever is second skips both inserts.
    const [created] = await tx.application.createManyAndReturn({
      data: { workspaceId, jobId, ...JUST_SAVED },
      skipDuplicates: true,
    });
    if (created) await recordEvent(tx, created);
  });
  return findOne({ ...applicationsOf(workspaceId), jobId });
}

export async function moveApplication(
  workspaceId: string,
  id: string,
  stage: ApplicationStage,
): Promise<Application> {
  return changeStatus(workspaceId, id, {
    from: { closedAs: null, stage: { not: stage } },
    to: { closedAs: null, stage },
    refusal: 'This application is closed. Reopen it to change its stage.',
  });
}

export async function closeApplication(
  workspaceId: string,
  id: string,
  reason: CloseReason,
): Promise<Application> {
  return changeStatus(workspaceId, id, {
    from: { closedAs: null },
    to: { closedAs: reason },
    refusal: 'This application was already closed for another reason.',
  });
}

/** Returns a closed application to the stage it was in. */
export async function reopenApplication(workspaceId: string, id: string): Promise<Application> {
  return changeStatus(workspaceId, id, {
    from: { closedAs: { not: null } },
    to: { closedAs: null },
    refusal: 'This application could not be reopened.',
  });
}

/** Undoes a save. Anything that has moved on has a history, which is never deleted. */
export async function removeApplication(workspaceId: string, id: string): Promise<void> {
  const where = { ...oneApplicationOf(workspaceId, id), ...JUST_SAVED };
  const isRemoved = await prisma.$transaction(async (tx) => {
    // Changes nothing, but locks the row. The next statement then sees every event recorded so
    // far, and no other tab can add one before the application is gone.
    await tx.application.updateMany({ where, data: JUST_SAVED });
    const { count } = await tx.application.deleteMany({
      where: { ...where, events: { every: JUST_SAVED } },
    });
    return count > 0;
  });
  if (isRemoved) return;
  await getApplication(workspaceId, id); // Answers "not found" if that is the reason.
  throw new AppError('CONFLICT', 'This application has a history, so it can only be closed.');
}

interface StatusChange {
  /** What the application must be like for the change to be allowed. */
  from: Prisma.ApplicationWhereInput;
  to: Partial<ApplicationStatus>;
  /** Tells the user why it was not allowed. */
  refusal: string;
}

/**
 * Changes where an application stands and records it. The database checks `from` as it updates, so
 * two tabs cannot undo each other's changes. Asking for what is already so changes nothing.
 */
async function changeStatus(
  workspaceId: string,
  id: string,
  { from, to, refusal }: StatusChange,
): Promise<Application> {
  const where = { ...oneApplicationOf(workspaceId, id), ...from };
  const isChanged = await prisma.$transaction(async (tx) => {
    const [changed] = await tx.application.updateManyAndReturn({ where, data: to });
    if (changed) await recordEvent(tx, changed);
    return changed !== undefined;
  });

  const current = await getApplication(workspaceId, id);
  if (!isChanged && !isAlready(current, to)) throw new AppError('CONFLICT', refusal);
  return current;
}

function isAlready(current: ApplicationStatus, wanted: Partial<ApplicationStatus>): boolean {
  const { stage, closedAs } = { ...current, ...wanted };
  return current.stage === stage && current.closedAs === closedAs;
}

async function recordEvent(
  tx: Prisma.TransactionClient,
  application: ApplicationStatus & { id: string; workspaceId: string },
): Promise<void> {
  const { id, workspaceId, stage, closedAs } = application;
  await tx.applicationEvent.create({
    data: { workspaceId, applicationId: id, stage, closedAs },
  });
}
