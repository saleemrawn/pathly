import {
  APPLICATION_STAGES,
  type ApplicationStage,
  type ApplicationSummary,
  type CloseReason,
} from '@pathly/shared';
import { z } from 'zod';
import { filterApplications, sortApplications } from './tableView';

const layoutSchema = z.enum(['board', 'table']).catch('board');

export type Layout = z.infer<typeof layoutSchema>;

/** Reads from the page's address whether to show the board or the table. */
export function readLayout(params: URLSearchParams): Layout {
  return layoutSchema.parse(params.get('view'));
}

export type StatusChange =
  | { type: 'move'; stage: ApplicationStage }
  | { type: 'close'; reason: CloseReason }
  | { type: 'reopen' };

/** A change that the server has not answered yet. */
export interface PendingChange {
  id: string;
  change: StatusChange;
  /** When it was made, in milliseconds. */
  submittedAt: number;
}

/**
 * Shows cards where they were moved to, before the server has answered. A move that fails is no
 * longer pending, which puts the card back. Closing waits for the answer.
 */
export function applyChanges(
  applications: readonly ApplicationSummary[],
  changes: readonly PendingChange[],
): ApplicationSummary[] {
  return applications.map((application) =>
    changes.reduce<ApplicationSummary>((shown, { id, change, submittedAt }) => {
      if (id !== shown.id || change.type !== 'move') return shown;
      return { ...shown, stage: change.stage, changedAt: new Date(submittedAt).toISOString() };
    }, application),
  );
}

/** Names an application, also where two have the same job title. */
export const nameApplication = ({ job }: Pick<ApplicationSummary, 'job'>) =>
  `${job.title} at ${job.company}`;

export interface StageColumn {
  stage: ApplicationStage;
  applications: ApplicationSummary[];
}

/** The open applications in each stage, the latest change first. */
export function groupByStage(applications: readonly ApplicationSummary[]): StageColumn[] {
  const open = sortApplications(filterApplications(applications, 'open'), {
    sort: 'changed',
    direction: 'desc',
  });
  return APPLICATION_STAGES.map((stage) => ({
    stage,
    applications: open.filter((application) => application.stage === stage),
  }));
}

/** The stage after or before this one, or null at either end. */
export function nextStage(stage: ApplicationStage, step: 1 | -1): ApplicationStage | null {
  const index = APPLICATION_STAGES.indexOf(stage) + step;
  return index < 0 ? null : (APPLICATION_STAGES[index] ?? null);
}
